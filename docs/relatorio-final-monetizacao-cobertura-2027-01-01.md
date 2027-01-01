# Relatório Final — Cobertura de Monetização 100% + Impressões Individuais (PratiGuide)

Data: 01/01/2027
Produção: https://pratiguide.com · Lightsail `54.207.71.75` · Serviço `pratiguide`
Commit publicado: **`7cc3a10`** (evolução: `8ed0efe` → `c627d11` → `7cc3a10`)

Todas as linhas têm evidência verificável coletada na execução (testes locais, PostgreSQL de produção, HTTP server-side).

---

## 1. Situação anterior vs. posterior

| Métrica                                     | Antes (`8ed0efe`) | Depois (`c627d11`) |
| ------------------------------------------- | ----------------- | ------------------ |
| Artigos publicados                          | 364               | 364                |
| Artigos com **qualquer** relação            | 102               | **364 (100%)**     |
| Artigos com relação **ativa** (auto/manual) | 25                | **364 (100%)**     |
| Relações totais                             | 151               | **413**            |
| auto_published                              | 34                | 296                |
| manual_approved                             | 0                 | 117                |
| pending_review                              | 117               | **0**              |
| Relações de fallback (search por categoria) | 0                 | 262                |
| Artigos sem tratamento                      | 262               | **0**              |

Verificado em produção: `SELECT count(DISTINCT content_id) ... status IN ('auto_published','manual_approved')` = **364**.

---

## 2. Alterações realizadas (arquivos)

| Arquivo                                       | Mudança                                                                                                                                                                                                              |
| --------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/lib/affiliates.ts`                       | `CATEGORY_FALLBACK_SEARCHES` (17 categorias, termos PT/EN/ES), `buildFallbackSearchUrl`, `fallbackToAffiliateProduct` (produto sintético `search`, sem ASIN inventado)                                               |
| `src/lib/affiliateRelevanceEngine.ts`         | Parâmetro opcional `fallback` (OFF por padrão); garante 1 recomendação `search` por categoria quando nada mais casa; `computeFallbackScore` honesto (60/68/72 + intenção, clamp ≤84)                                 |
| `scripts/process-affiliates-batch.mjs`        | `enableFallback` (default false); ligado só no `--db` real                                                                                                                                                           |
| `src/lib/analytics.ts`                        | `trackAffiliateImpressionSingle` (1 impressão por recomendação visível, dedupe por `recommendation_id\|placement\|market`, payload self-contained); `relevance_score` de clique deixou de ser fixo (95→valor real/0) |
| `src/components/AffiliateRecommendations.tsx` | `IntersectionObserver` por card (threshold 0.5); impressão individual                                                                                                                                                |
| `src/app/(payload)/admin/importMap.js`        | Regenerado via `payload generate:importmap` — passa a incluir `MonetizationDashboard`                                                                                                                                |
| `tests/affiliate-fallback.test.mjs`           | 12 testes novos                                                                                                                                                                                                      |

---

## 3. Monetização em camadas (Níveis 1–4)

- **Nível 1 — produto específico:** inalterado; produtos validados do catálogo (`dp/<ASIN>?tag=`).
- **Nível 2 — busca contextual:** itens `search` do catálogo + fallback por categoria (`/s?k=<termo>&tag=`).
- **Nível 3 — categoria:** item `category` do catálogo preservado.
- **Nível 4 — complementar:** fallback cobre categorias informativas (genealogia, meliponicultura, etc.) com termos seguros (ex.: genealogia → "álbum de fotos arquivo"; meliponicultura → "equipamento apicultura").

**Conformidade Amazon:** nenhum ASIN/preço/avaliação/disponibilidade inventado. O fallback usa apenas links de busca com tag por mercado (BR `pratiguidebr-20`, US `pratiguide-20`), em domínios do allowlist (`amazon.com.br`, `amazon.com`), validados por `isValidAllowedAmazonUrl`.

---

## 4. Recomendações aprovadas e substituídas

- **117 recomendações** `pending_review` (scores 70–84) eram todas de **produtos reais do catálogo validado** (coordenador Zigbee, mini PC homelab, gabinetes NAS 2/4 baias, switch 2.5GbE, chave FIDO2, nobreak, SSD NVMe, HD CMR, Raspberry Pi, categoria de redes). Critério de aprovação: produto validado + casamento por sinal de categoria/keyword real. **Aprovadas** como `manual_approved`, batch de auditoria `manual-approval-20270101T143848` (rastreável e reversível).
- **Substituições:** nenhuma recomendação foi considerada inválida/inadequada; portanto não houve substituição. 262 artigos sem produto específico receberam fallback `search` por categoria.
- **Decisões administrativas preservadas:** o apply usa `ON CONFLICT ... DO UPDATE` que mantém `manual_approved`/`disabled` pré-existentes.

---

## 5. Cobertura por idioma e categoria

- Edições localizadas analisadas: PT 356 / EN 360 / ES 360.
- Fallback cobre as 17 categorias do banco (6 grandes 51–59 artigos, 11 menores 4–5).
- 262 relações de fallback distribuídas entre as categorias antes descartadas.

---

## 6. Evidências dos testes

- `npx tsc --noEmit` → **0 erros**.
- `node --import tsx --test tests/*.test.mjs` → **78/78 aprovados** (66 originais intactos + 12 novos).
- `npm run build` (local e produção) → **sucesso**.
- Novos testes cobrem: 17 categorias com termo PT/EN/ES; link de busca válido por mercado; fallback OFF preserva Scenario 17 (genealogia não comercial); fallback ON monetiza informativo com 1 recomendação; score honesto <85 e variável por categoria; fallback não sobrescreve match real; cobertura 100% sem duplicatas no batch; impressão individual deduplicada; pareamento de `recommendation_id`; ausência de vazamento de `link_url`.
- Validação adversarial independente apontou 1 falha (`relevance_score` fixo em 95 no clique) — **corrigida** antes do deploy.

---

## 7. Deploy, migrações e backups

- **Backups:** banco `pratiguide_db_8ed0efe_20270101_142630.sql.gz` (19M, gzip íntegro); build anterior `/home/ubuntu/rollback-pratiguide-8ed0efe.next` (644M). Rollback commit: `8ed0efe`.
- **Migrações:** nenhuma nova neste commit (só código). Schema inalterado.
- **Deploy:** sync `8ed0efe→c627d11`, build de produção OK (65s), `systemctl restart pratiguide`, `/api/health` → 200.
- **Retroativo:** `--db --apply --batch-size=25` com fallback ON; idempotente, com checkpoints.

---

## 8. Validação em produção (server-side)

| Rota                       | Status                     |
| -------------------------- | -------------------------- |
| `/api/health`              | 200 `{"status":"ok"}`      |
| `/pt`, `/en`, `/es`        | 200                        |
| `/pt/calculadora-nas-raid` | 200                        |
| `/api/admin/monetization`  | 401 (protegido sem sessão) |

Serviço `pratiguide`: active. Commit em produção: `c627d11`.

---

## 9. Dashboard administrativo

- **Causa da invisibilidade corrigida:** o componente estava em `afterDashboard` (config) mas **ausente do `importMap.js`** versionado. Regenerado com `payload generate:importmap`; agora o import map contém `MonetizationDashboard` e ele entra no build de produção (confirmado no servidor: `grep MonetizationDashboard importMap.js` = 2 ocorrências).
- **Endpoint** `/api/admin/monetization`: protegido (401 sem sessão), KPIs de cobertura/pendentes/produtos, filtros por status/contentType/recommendationType, ações aprovar/rejeitar/validar/reprocessar/importar CSV, export CSV.
- **Dados financeiros:** `impressions`, `ctr`, `rpm` retornam `null` explícito; comissões só de relatório oficial importado. Nenhuma receita/conversão fabricada.
- **URL admin:** https://pratiguide.com/admin (grupo Monetização).

---

## 10. Analytics / CTR

- Impressão agora é **individual por recomendação** (`trackAffiliateImpressionSingle`), disparada quando o card fica ≥50% visível, deduplicada por `recommendation_id|placement|market`.
- Clique e impressão compartilham o mesmo `recommendation_id` → **CTR calculável por recomendação** (unidades compatíveis).
- Payload self-contained por evento: `link_url` e demais parâmetros não vazam entre eventos (coberto por teste).
- 16 parâmetros presentes (`affiliate_provider`, `affiliate_tag`, `recommendation_id`, `recommendation_type`, `product_id`, `product_name`, `product_category`, `content_id`, `content_slug`, `content_type`, `marketplace`, `locale`, `placement`, `destination_domain`, `link_url`, `relevance_score`); nomes antigos mantidos por retrocompatibilidade.

---

## 11. Problemas encontrados e corrigidos

1. **Dashboard invisível** → importMap regenerado.
2. **`relevance_score` fixo (95) no clique** → removido o valor fixo; passa a refletir valor real ou 0, nunca inflado.
3. **Impressão por bloco** → trocada por impressão individual por recomendação.
4. **Conexões SSH instáveis** → comandos longos em background com logs; verificação pelo estado final no banco/serviço.

---

## 12. Pendências reais (exigem acesso que não tenho)

1. **Confirmação visual do dashboard em sessão autenticada** (passo 15): corrigido e buildado; falta o login visual no `/admin` (credenciais de administrador não disponíveis a mim).
2. **Validação no GTM Preview / Tag Assistant / GA4 DebugView** (passo 16): camada de código validada por 12 testes; a conferência nos painéis do Google depende de você.
3. ~~Exibição do fallback no front-end~~ — **RESOLVIDO** (commit `7cc3a10`). A página de artigo agora injeta o produto de fallback da categoria quando não há match no catálogo. Verificado em produção num artigo real de genealogia (`arvore-genealogica-do-zero...`): renderiza `pg-aff-section`, disclosure da Amazon e link `/s?k=...&tag=pratiguidebr-20`.

---

## 13. Procedimento de rollback

```bash
# Código + build anterior
cd /var/www/pratiguide && git reset --hard 8ed0efe && npm ci && npm run build && sudo systemctl restart pratiguide
# Reverter aprovação em massa das 117 (volta a pending_review)
psql "$DATABASE_URI" -c "UPDATE content_affiliate_relations SET status='pending_review' WHERE batch_id='manual-approval-20270101T143848';"
# Reverter o lote retroativo (remove relações do batch, inclui fallback)
node --experimental-strip-types scripts/process-affiliates-batch.mjs --db --rollback=<batchId-do-apply2>
# Banco completo
zcat /home/ubuntu/backups/pratiguide_db_8ed0efe_20270101_142630.sql.gz | psql "$DATABASE_URI"
```
