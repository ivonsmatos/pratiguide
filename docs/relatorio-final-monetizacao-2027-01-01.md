# Relatório Final — Implantação do Sistema de Monetização (PratiGuide)

Data: 01/01/2027
Executor: deploy automatizado (engenharia/DevOps)
Produção: https://pratiguide.com · Lightsail `54.207.71.75` (`sa-east-1`)

Todas as linhas abaixo têm evidência verificável coletada durante a execução.

---

## 1. Novo commit publicado e sincronização do GitHub

- **Commit novo:** `8ed0efe` — `feat(monetization): multiaffiliate providers, finance reports, admin dashboard + full 14-param GA4 affiliate events`
- **Commit anterior:** `cc805d9`
- **Sincronização:** `cc805d9..8ed0efe main -> main` (fast-forward, **sem force push**).
- **Confirmado no GitHub:** `origin/main = 8ed0efeaae6c9509b1f4a7e88c7b2f57f1aff366` (via `git ls-remote`).
- **Causa-raiz de push resolvida:** o credential helper `credential.https://github.com.helper` apontando para `gh.exe` retornava exit 128 em sessão não-interativa. Contornado com `git -c credential.helper=` + token efêmero do `gh auth token` (nenhuma credencial gravada ou exposta em log).
- **Segurança:** `.env`, `*.pem` e `tmp/` continuam no `.gitignore`; nenhum segredo entrou no commit; `.vscode/` excluído deliberadamente.

### Arquivos no commit (14)
Novos: `AffiliateProviders.ts`, `AffiliatePerformanceReports.ts`, `MonetizationDashboard.tsx`, `api/admin/monetization/route.ts`, `affiliateProviders.ts`, migração `20270101_140000_...ts`, relatório de evolução.
Modificados: `migrations/index.ts`, `process-affiliates-batch.mjs`, `AffiliateRecommendations.tsx`, `affiliateCatalog.ts`, `analytics.ts`, `payload.config.ts`, `tests/affiliates.test.mjs`.

---

## 2. Validação local antes do deploy

- `npx tsc --noEmit`: **0 erros**.
- `node --import tsx --test tests/*.test.mjs`: **66/66 testes aprovados**.
- `npm run build`: **sucesso** (rota `/api/admin/monetization` presente).

---

## 3. Implantação no Lightsail

| Item | Evidência |
|---|---|
| Estado inicial | produção em `cc805d9`, serviço active, PostgreSQL 18.7 active, Node v22.23.5 |
| Disco / memória | 48G livres (17%); 1.9Gi RAM (build rodado com `--max-old-space-size=1536`) |
| Sincronização | `git reset --hard origin/main` → `8ed0efe` (backups `*.pre-5812f85` preservados) |
| Dependências | `npm ci` concluído; `next` v15.4.11 |
| Build produção | "Compiled successfully"; tabela de rotas completa; sem erros |
| Serviço | `systemctl restart pratiguide` → **active** desde 13:54:30 UTC |
| Health | `/api/health` → **200** `{"status":"ok"}` (local e público) |
| Commit em produção | **`8ed0efe`** confirmado |

---

## 4. Backups e procedimento de rollback

- **Banco:** `/home/ubuntu/backups/pratiguide_db_cc805d9_20270101_134608.sql.gz` (19M, `gzip -t` OK, 99 tabelas no dump).
- **Build anterior:** `/home/ubuntu/rollback-pratiguide-cc805d9.next` (642M). Também existem `72ebf58` e `80992fb`.
- **Commit de rollback:** `cc805d9`.

### Procedimento de recuperação
1. **Código:** `cd /var/www/pratiguide && git reset --hard cc805d9 && npm ci && npm run build && sudo systemctl restart pratiguide`.
2. **Build rápido (sem rebuild):** restaurar `rollback-pratiguide-cc805d9.next` para `.next` e reiniciar.
3. **Banco:** `zcat backups/pratiguide_db_cc805d9_*.sql.gz | psql "$DATABASE_URI"`.
4. **Migração:** `npx payload migrate:down` (remove `affiliate_providers` e `affiliate_performance_reports`).
5. **Lote retroativo:** `node --experimental-strip-types scripts/process-affiliates-batch.mjs --db --rollback=batch-2027-01-01T13-57-47-993Z`.

---

## 5. Migrações aplicadas

- **Antes:** última aplicada `20270101_100000_add_affiliate_products`.
- **Aplicada agora:** `20270101_140000_add_multiaffiliate_and_finance_tables` (via `npx payload migrate`).
- **Confirmação no banco:** registro presente em `payload_migrations`; tabelas `affiliate_providers` e `affiliate_performance_reports` **criadas**.

---

## 6. Processamento retroativo (resultado real)

Dry-run final contra o PostgreSQL de produção (idêntico ao dry-run anterior → comportamento determinístico), seguido de `--apply --batch-size=25`.

| Indicador | Resultado real |
|---|---|
| Artigos analisados | **364** |
| Artigos monetizados (85–100) | **25** |
| Encaminhados a revisão manual (70–84) | **77 artigos** (117 relações) |
| Descartados (<70) | **262** (preservados) |
| Relações criadas no banco | **151** (34 `auto_published` + 117 `pending_review`) |
| Duplicatas entre traduções | **0** |
| Links de catálogo validados | **14** (1 proposta pendente, bloqueada) |
| Distribuição por marketplace | BR: 34 / US: 34 |
| Edições por idioma | PT 356 / EN 360 / ES 360 |

- **Batch ID:** `batch-2027-01-01T13-57-47-993Z` — `affiliate_processing_logs.status = completed`.
- **Checkpoint:** gravado (`persisted: 151`).
- **Idempotência:** `ON CONFLICT (relation_key) DO UPDATE`, preservando `manual_approved`/`disabled`.

---

## 7. Dashboard administrativo

- Integrado em `admin.components.afterDashboard` (`payload.config.ts`) → grupo Monetização.
- Endpoint `/api/admin/monetization` → **401 sem sessão** (não expõe dados comerciais publicamente).
- **Cobertura real do banco:** 364 publicados · 102 artigos com recomendação · 34 auto · 117 pending.
- Métricas financeiras exibem "Indisponível" enquanto não houver relatório oficial importado (sem comissões/EPC/RPM fictícios).
- **Amazon é o único parceiro ativo**; demais provedores permanecem `planned`/inativos no registry (`affiliateProviders.ts`).
- **URL de acesso administrativo:** https://pratiguide.com/admin (grupo Monetização).

---

## 8. Eventos e parâmetros GA4 / GTM

- GTM `GTM-M6D8D427`, GA4 `G-BNE3RYXRZG`. Configuração no painel (v4 publicada) é gerida por você — fora do alcance deste deploy.
- **Código (`analytics.ts`):** `affiliate_click` e `affiliate_impression` enviam os parâmetros padronizados `affiliate_provider`, `marketplace`, `locale` + os 16 campos (`recommendation_id`, `recommendation_type`, `affiliate_tag`, `product_id`, `product_name`, `product_category`, `content_id`, `content_type`, `content_slug`, `relevance_score`, `destination_domain`, `link_url`, `placement`).
- **Retrocompatibilidade:** os nomes antigos (`affiliate_partner`, `market`, `language`) são enviados **junto** com os novos, para não quebrar a v4 já publicada e validada no DebugView. Ver observação em Pendências.
- Cliques deduplicados (janela 400 ms); impressões via `IntersectionObserver` (threshold 0.15), disparadas só quando visíveis; consentimento respeitado (`isAnalyticsConsentGranted`); sem PII.

---

## 9. Validação final em produção (server-side, HTTP)

| Rota | Status |
|---|---|
| `/api/health` | 200 `{"status":"ok"}` |
| `/pt`, `/en`, `/es` | 200 |
| `/pt/calculadora-nas-raid` | 200 |
| `/pt/ferramentas/calculadora-nas-raid` | 308 → canônico |
| `/en/nas-raid-calculator` | 200 |
| `/pt/ferramentas/comparador-zigbee` | 200 |
| `/pt/ferramentas/checklist-seguranca-homelab` | 200 |
| `/admin` | 200 |
| `/api/admin/monetization` | 401 (protegido) |
| `/sitemap.xml`, `/robots.txt` | 200 |

Serviço `pratiguide`: **active**. Sem erros no journal após o restart.

---

## 10. Problemas identificados e corrigidos

1. **Push bloqueado pelo credential helper do `gh.exe`** → contornado com token efêmero sem gravar credencial.
2. **`source .env` falhava** no servidor por `<` em `EMAIL_FROM` → migração e queries passaram a ler `DATABASE_URI` diretamente.
3. **Conexões SSH instáveis** (quedas intermitentes) → comandos longos movidos para background com `nohup` + logs e verificação pelo estado final no banco/serviço.

---

## 11. Pendências remanescentes (exigem sua ação / acesso que não tenho)

1. **Decisão sobre a Data Layer (seção 6 do pedido).** O código mantém nomes antigos **e** novos. Se o objetivo for eliminar valores residuais por completo, é preciso (a) confirmar que a v4 do GTM lê só os nomes novos e então (b) remover `affiliate_partner`/`market`/`language` do `analytics.ts`. **Não removi** para não quebrar a v4 já validada sem poder testá-la (não tenho acesso ao GTM). Aguardo sua decisão.
2. **Validação no GA4 DebugView / Tag Assistant** dos 16 parâmetros em PT/EN/ES, em artigo e ferramenta — só no painel.
3. **Relatórios financeiros reais** (comissões/EPC/RPM): dashboard mostra "Indisponível" até importação do relatório oficial da Amazon.
4. **Revisão manual das 77 recomendações `pending_review`** no dashboard (Aprovar/Rejeitar).

---

## 12. Comandos de rollback rápido (resumo)

```bash
# Código + build anterior
cd /var/www/pratiguide && git reset --hard cc805d9 && npm ci && npm run build && sudo systemctl restart pratiguide
# Lote retroativo
node --experimental-strip-types scripts/process-affiliates-batch.mjs --db --rollback=batch-2027-01-01T13-57-47-993Z
# Migração
npx payload migrate:down
# Banco completo
zcat /home/ubuntu/backups/pratiguide_db_cc805d9_20270101_134608.sql.gz | psql "$DATABASE_URI"
```
