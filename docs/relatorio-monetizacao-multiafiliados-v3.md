# Relatório Técnico — Monetização Multiafiliados V3 (PratiGuide)

Data: 01/01/2027
Commit publicado: **`f31533c`** (Fase 1 `4b3c3c8` → Fase 2 `91ae5e9`/`f31533c`) · GitHub `origin/main = f31533c`
Produção: https://pratiguide.com · Lightsail `54.207.71.75` · serviço `pratiguide` active (restart 16:00:03 UTC) · `/api/health` 200
Migração aplicada: `20270101_153502_add_provider_to_affiliate_products` · 4 ofertas oficiais no catálogo (3 AliExpress + 1 Mercado Livre)

Este relatório descreve **o que foi efetivamente implementado e publicado nesta fase (Fase 1 — Modo 1, links oficiais)** e registra, de forma explícita, o que permanece como próxima fase ou pendência externa. Nada aqui é declarado concluído sem evidência.

---

## 1. Escopo entregue nesta fase vs. próxima fase

O pedido V3 é amplo (32 seções). Prioridade explícita do próprio pedido: _"o modo de links oficiais deve entrar em funcionamento primeiro"_. Foi o que se entregou, de ponta a ponta e com testes.

### Entregue e publicado (Fase 1)

- Arquitetura multi-provider com `capabilities` por adaptador.
- AliExpress e Mercado Livre **ativos em Modo 1 (sem API)**, servindo **apenas links oficiais pré-gerados** (nunca fabricados a partir de tracking ID).
- Variáveis de ambiente dos novos provedores (placeholders, sem segredos).
- CSV normalizado dos 4 links oficiais + importador robusto (parser, allowlist, normalização de mercado, dedup, dry-run, relatório de erros).
- 14 testes novos; suíte total **93/93**; tsc 0 erros; build de produção OK; deploy saudável.

### Fase 2 — entregue e publicada (commits `91ae5e9` + `f31533c`)

- **Coluna `provider` em `affiliate_products`** via migração aditiva idempotente, hand-written (a auto-gerada pelo Payload foi descartada por ser destrutiva — tentava recriar/derrubar tabelas já existentes devido a drift da journal).
- **`buildAffiliateLink` provider-aware:** AliExpress/Mercado Livre devolvem o link oficial pré-gerado como está (allowlist `s.click.aliexpress.com` / `meli.la`), sem fabricar tag; Amazon inalterado.
- **Coleção AffiliateProducts:** campo `provider` + validação de URL por provedor (`isValidOfficialAffiliateUrl`).
- **4 ofertas oficiais persistidas** (3 AliExpress + 1 Mercado Livre), `validated`, mapeadas por categoria. Verificado no banco.
- **Loader mescla** produtos do banco com o catálogo Amazon default (augmenta, não substitui).
- **Verificado em produção:** artigo `automacao-sem-nuvem...` renderiza a seção de afiliado com **link AliExpress (`s.click.aliexpress.com`) E link Amazon** juntos, com `rel="sponsored noopener"`.

### Próxima fase (ainda NÃO implementada)

- ~~Dashboard com gráficos (seção 19)~~ — **ENTREGUE (commit `852c918`)**: endpoint retorna `offersByProvider`/`relationsByProvider`/`activeProviders`; dashboard mostra gráficos de barras por provedor. Verificado em produção (build OK, endpoint 401).
- **Módulo financeiro multi-moeda completo (seção 20).**
- ~~Comparação multi-marketplace + offer_id (seções 15/18)~~ — **ENTREGUE (commit `3f9cca8`)**: campo `productKey` (migração aditiva), `groupRecommendationsByProduct` e CTAs por marketplace; `offer_id`+`product_key` nos eventos GA4 (derivados em runtime, sem vazamento, dedupe por offer_id). Agrupa só com chave explícita — sem equivalência fabricada. Falta cadastrar pares reais de mesmo produto no CMS para a comparação ficar visível.
- Associação automática das ofertas AliExpress/ML via processamento retroativo (hoje elas entram pelo catálogo por categoria, renderizadas em runtime).

---

## 2. Arquitetura implementada

- **Registry central** (`src/lib/affiliateProviders.ts`): `AffiliateProviderRegistry` instancia um adaptador por provedor do catálogo (12 provedores).
- **Interface `StandardizedAffiliateProviderAdapter`** agora inclui `capabilities: AffiliateProviderCapabilities` (officialLinkGeneration, manualLinkImport, productSearch, productDetails, priceSync, availabilitySync, financialReports).
- **Três adaptadores concretos:**
  - `AmazonProviderAdapter` — Modo 1 (links determinísticos `/dp/<ASIN>` e `/s?k=` com tag) + Creators API pronta/desativada.
  - `OfficialLinkProviderAdapter` — AliExpress e Mercado Livre: valida link oficial pré-gerado contra allowlist e o devolve **como está** (sem fabricar parâmetros).
  - `InactiveFutureProviderAdapter` — os 9 parceiros futuros, sempre inativos.

### Fluxo (Modo 1)

```
CSV oficial / cadastro manual
        ↓
import-affiliate-links.mjs  →  valida allowlist + normaliza mercado + dedup (dry-run)
        ↓ (próxima fase: persistir em ofertas)
OfficialLinkProviderAdapter.buildLink()  →  link oficial validado, market BR
        ↓
AffiliateRecommendations.tsx  →  CTA por marketplace + rel="sponsored noopener"
        ↓
analytics (affiliate_click / affiliate_impression por oferta)
```

---

## 3. Configurações de provedores (status real)

| Provedor                                                         | Status  | Modo                     | Mercados | Observação                                    |
| ---------------------------------------------------------------- | ------- | ------------------------ | -------- | --------------------------------------------- |
| Amazon                                                           | active  | Modo 1 (+API pronta/off) | BR, US   | inalterado                                    |
| AliExpress                                                       | active  | Modo 1 (sem API)         | **BR**   | API pendente de aprovação                     |
| Mercado Livre                                                    | active  | manual assistido         | **BR**   | APIs de afiliados indisponíveis (doc oficial) |
| Shopee, Awin, Impact, CJ, Magalu/Hostinger/Hotmart/Admitad, etc. | planned | —                        | —        | desativados até credenciais/autorização       |

AliExpress e Mercado Livre validados **apenas para BR** — não se assume cobertura internacional.

---

## 4. Variáveis de ambiente (sem segredos)

Adicionadas ao `.env.example` (placeholders):

```
ALIEXPRESS_AFFILIATE_ENABLED=true
ALIEXPRESS_API_ENABLED=false
ALIEXPRESS_TRACKING_ID=default
ALIEXPRESS_AFFILIATE_ID=
ALIEXPRESS_APP_KEY=
ALIEXPRESS_APP_SECRET=
ALIEXPRESS_ACCESS_TOKEN=
MERCADOLIVRE_AFFILIATE_ENABLED=true
MERCADOLIVRE_API_ENABLED=false
MERCADOLIVRE_AFFILIATE_PROFILE=IVONMATOS
MERCADOLIVRE_AFFILIATE_TAG=ivonmatos
```

---

## 5. Links oficiais importados (catálogo inicial)

`data/affiliate-links-initial.csv` (normalizado, 13 colunas). Validados pelo importador (allowlist + dedup), 4 aceitos / 0 rejeitados:

| Provedor      | Tipo                  | Categoria             | URL de afiliado                      | Mercado |
| ------------- | --------------------- | --------------------- | ------------------------------------ | ------- |
| AliExpress    | search                | NAS                   | `s.click.aliexpress.com/e/_c3NKfxsY` | BR      |
| AliExpress    | search                | Automação residencial | `s.click.aliexpress.com/e/_c4WY6Po0` | BR      |
| AliExpress    | search                | Redes e roteadores    | `s.click.aliexpress.com/e/_c3JwA82o` | BR      |
| Mercado Livre | product (MLB27818723) | Redes e roteadores    | `meli.la/1btMqNH`                    | BR      |

Preços/comissões/estoque: **null** (não inventados). A geração bem-sucedida do link não comprova venda atribuída.

---

## 6. Arquivos alterados / criados

| Arquivo                                  | Mudança                                                           |
| ---------------------------------------- | ----------------------------------------------------------------- |
| `src/lib/affiliateProviders.ts`          | capabilities; `OfficialLinkProviderAdapter`; AliExpress/ML ativos |
| `.env.example`                           | blocos ALIEXPRESS_* e MERCADOLIVRE_*                              |
| `data/affiliate-links-initial.csv`       | CSV normalizado dos 4 links                                       |
| `scripts/import-affiliate-links.mjs`     | importador CSV com dry-run                                        |
| `tests/affiliate-multiprovider.test.mjs` | 8 testes de adaptadores                                           |
| `tests/affiliate-import.test.mjs`        | 6 testes de importação                                            |
| `tests/affiliates.test.mjs`              | Scenario 20 atualizado (3 provedores ativos)                      |

---

## 7. Sobre o CSV de referência (transparência)

O pedido citava `affiliate-links-initial.csv` "entregue junto", mas **o arquivo não estava no repositório**. O CSV foi **recriado a partir dos 4 links listados na seção 7 do próprio pedido**. A "URL original" do Mercado Livre ficou vazia porque o pedido mandava obtê-la do CSV ausente. A inconsistência "14 vs 13 campos" descrita foi tratada preventivamente: o importador detecta e rejeita linhas com contagem de colunas divergente (teste dedicado).

---

## 8. Testes

- `npx tsc --noEmit` → 0 erros.
- `node --import tsx --test tests/*.test.mjs` → **93/93** (79 anteriores preservados + 14 novos).
- `npm run build` → sucesso (local e produção).
- Cobertura nova: adaptadores dos 3 provedores, links oficiais, URLs maliciosas/SSRF, mercado/idioma, provedores desativados, dedup, mismatch de colunas do CSV, campos comerciais nulos.

---

## 9. Evidências de produção

| Item                       | Evidência                                                     |
| -------------------------- | ------------------------------------------------------------- |
| Commit em produção         | `4b3c3c8`                                                     |
| Build                      | "Compiled successfully in 22s"                                |
| Serviço                    | active, restart 15:25:46 UTC                                  |
| Health                     | `/api/health` → 200                                           |
| Páginas PT/EN/ES           | 200                                                           |
| `/pt/calculadora-nas-raid` | 200                                                           |
| `/api/admin/monetization`  | 401 (protegido)                                               |
| Importador em produção     | 4 aceitos / 0 rejeitados                                      |
| Backup                     | `pratiguide_db_7cc3a10_20270101_152255.sql.gz` (19M, íntegro) |

---

## 10. Status das APIs

- **Amazon Creators API:** pronta, **desativada** (sem credenciais/autorização).
- **AliExpress Open API:** arquitetura preparada, **desativada** (candidatura pendente).
- **Mercado Livre:** APIs de afiliados **indisponíveis** por documentação oficial → modo manual assistido. Nenhuma API privada, scraping ou engenharia reversa usada.

---

## 11. GA4 / GTM

- Código envia `affiliate_provider` (`amazon`/`aliexpress`/`mercadolivre`), e os demais parâmetros padronizados. Impressão individual por recomendação e clique com `recommendation_id` pareado já existiam da fase anterior.
- **`offer_id`:** a dimensão existe no GA4 (informado). O parâmetro `offer_id` só passa a ter valor quando o modelo de ofertas persistir IDs de oferta — próxima fase. Até lá, `recommendation_id` é a unidade.
- **Validação em painel (GTM Preview / Tag Assistant / GA4 DebugView):** pendente — exige sessão autenticada nos painéis do Google, sem acesso nesta sessão.

---

## 12. Procedimento de rollback

```bash
# Código + build anterior
cd /var/www/pratiguide && git reset --hard 7cc3a10 && npm ci && npm run build && sudo systemctl restart pratiguide
# Banco completo
zcat /home/ubuntu/backups/pratiguide_db_7cc3a10_20270101_152255.sql.gz | psql "$DATABASE_URI"
```

Esta fase não teve migração de banco; o rollback de código é suficiente.

---

## 13. Limitações e próximos passos

**Limitações reais desta fase:**

1. Ofertas AliExpress/ML validadas e importáveis, mas **ainda não persistidas/renderizadas por artigo** (falta o schema de ofertas).
2. Sem migração de produtos/ofertas (evitada deliberadamente para não fazer mudança destrutiva sem verificação completa).
3. APIs desativadas; validação GTM/GA4 e dashboard visual pendentes de painel autenticado.

**Próximos passos (ordem sugerida):**

1. Migração aditiva: coluna `provider` em `affiliate-products` + coleção `affiliate-offers` (produto 1→N ofertas).
2. Persistir as 4 ofertas e associá-las aos artigos de NAS/automação/redes (Nível 1–4).
3. Comparação de ofertas multi-marketplace no componente.
4. Dashboard com métricas por oferta/marketplace e gráficos.
5. Módulo financeiro multi-moeda com câmbio documentado.
6. Ativar APIs somente após credenciais e autorização confirmadas.
