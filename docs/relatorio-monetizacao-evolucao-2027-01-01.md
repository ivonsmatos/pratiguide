# Relatório de Finalização e Evolução: Sistema Inteligente de Monetização (PratiGuide)

Data: 01/01/2027  
Status: **P0 concluído e sincronizado no GitHub; P1 (código dos 14 parâmetros), P2 (dry-run real sobre os 364 artigos) e P3 (Dashboard CMS + Multiafiliados + Relatórios Financeiros) implementados e validados localmente. Aguardando sua autorização para deploy da evolução em produção e execução do `--apply` retroativo.**

---

## 1. P0 - Sincronização do GitHub (`origin/main`)

- **Causa raiz identificada:** o `~/.gitconfig` configurava `credential.https://github.com.helper` apontando para `'C:\Program Files\GitHub CLI\gh.exe' auth git-credential`, que retornava saída 128 em sessões não interativas do Git no Windows, embora o token do `gh` (`ivonsmatos`, permissão `ADMIN`) estivesse válido.
- **Correção aplicada sem `force push`:** sincronização fast-forward `72ebf58..cc805d9` via cabeçalho de autenticação efêmero derivado do `gh auth token` (zero credenciais gravadas no `.git/config` ou expostas em logs).
- **Validação dos três ambientes (antes das novas alterações locais de P1-P3):**
  - Local: `cc805d9020c71889e053807179ce1de18e43880a`
  - GitHub (`origin/main`): `cc805d9020c71889e053807179ce1de18e43880a`
  - Lightsail (`/var/www/pratiguide`): `cc805d9020c71889e053807179ce1de18e43880a`

---

## 2. P1 - Google Tag Manager (`GTM-M6D8D427`) e GA4 (`G-BNE3RYXRZG`)

- **Código atualizado (`src/lib/analytics.ts` e `src/components/AffiliateRecommendations.tsx`):**
  - Ambos os eventos `affiliate_click` e `affiliate_impression` agora enviam todos os **14 parâmetros obrigatórios**: `recommendation_id`, `recommendation_type`, `affiliate_provider`, `product_id`, `product_name`, `product_category`, `content_id`, `content_type`, `content_slug`, `locale`, `marketplace`, `placement`, `relevance_score` e `destination_domain` (além de `affiliate_partner`, `affiliate_tag`, `language`, `market` e `link_url` por retrocompatibilidade).
  - Impressões disparadas apenas quando visíveis via `IntersectionObserver` (`threshold: 0.15`) com deduplicação por bloco/mercado.
  - Cliques deduplicados (`< 400ms`), respeitando consentimento (`isAnalyticsConsentGranted`) e sem contabilizar cliques como compras.
- **Configuração no GTM/GA4:** delegada ao subagente autenticado de browser (`GTM-M6D8D427` / `G-BNE3RYXRZG`).

---

## 3. P2 - Dry-run Retroativo Completo do Acervo Real (PostgreSQL)

Executado em modo 100% somente-leitura contra os **364 artigos publicados** no PostgreSQL de produção (`node --experimental-strip-types scripts/process-affiliates-batch.mjs --db --dry-run`):

| Indicador | Resultado Real |
|---|---|
| Total de artigos publicados analisados | **364** (1.076 edições: 356 PT, 360 EN, 360 ES) |
| Artigos monetizados automaticamente (85-100 pts) | **25** (34 relações `auto_published`) |
| Artigos encaminhados para revisão manual (70-84 pts) | **77** (117 relações `pending_review`) |
| Artigos descartados sem oportunidade comercial (<70 pts) | **262** (preservados intactos) |
| Duplicidades entre traduções PT/EN/ES | **0** (chave única `article:<id>:<productId>`) |
| Distribuição por marketplace (relações ativas) | **BR:** 34 / **US:** 34 |
| Links validados no catálogo inicial | **14** (1 proposta pendente bloqueada até validação) |
| Erros encontrados | **0** (corrigido slug de categoria `energia-em-casa` identificado na auditoria) |

### Distribuição por categoria no dry-run real
- `homelab-self-hosting-nas` (52): **16** monetizados, **32** revisão, **4** descartados
- `automacao-residencial-local-sem-nuvem` (52): **7** monetizados, **40** revisão, **5** descartados
- `seguranca-digital-pratica` (53): **2** monetizados, **5** revisão, **46** descartados
- `genealogia-historia-da-familia` (52): **0** monetizados, **52** preservados
- `meliponicultura-abelhas-sem-ferrao` (51): **0** monetizados, **51** preservados
- `reparo-domestico-manutencao-da-casa` (59) e demais 11 séries novas: **0** monetizados (aguardando validação de catálogo específico)

---

## 4. P3 - Dashboard de Monetização, Relatórios Financeiros e Multiafiliados

1. **Dashboard administrativo no Payload CMS (`src/components/admin/MonetizationDashboard.tsx` + `src/app/api/admin/monetization/route.ts`):**
   - Integrado em `admin.components.afterDashboard` com autenticação obrigatória (`admin` / `editor`; retorna `401` sem sessão).
   - KPIs reais de cobertura, fila de revisão manual (70-84 pts) com botões **Aprovar / Rejeitar**, validação de links, reprocessamento individual de artigos, exportação em CSV (`?format=csv`) e exibição explícita de **"Indisponível"** para métricas financeiras enquanto não houver relatório oficial importado.
2. **Conciliação de Relatórios Financeiros (`src/collections/AffiliatePerformanceReports.ts`):**
   - Armazena data, parceiro, marketplace, moeda, Tracking ID, cliques, pedidos, enviados, devolvidos, comissões, ajustes e câmbio explícito (`fxRate`, `fxSource`, `fxDate`, `commissionsBRL`) com deduplicação por `partner:marketplace:trackingId:YYYY-MM-DD`.
3. **Arquitetura Multiafiliados (`src/lib/affiliateProviders.ts` + `src/collections/AffiliateProviders.ts`):**
   - Interface padronizada `StandardizedAffiliateProviderAdapter` e `AffiliateProviderRegistry`.
   - Somente **Amazon** ativo; 11 parceiros futuros (`mercadolivre`, `aliexpress`, `shopee`, `awin`, `impact`, `cj_affiliate`, `hosting_direct`, `vpn_direct`, `saas_direct`, `digital_courses`, `direct_partner`) cadastrados como `planned` / inativos, bloqueando links até autorização e credenciais.
4. **Migração PostgreSQL (`migrations/20270101_140000_add_multiaffiliate_and_finance_tables.ts`):**
   - Cria `affiliate_providers` e `affiliate_performance_reports` + índices de forma idempotente.

---

## 5. Resultados dos Testes e Build Local

- `npx tsc --noEmit`: **0 erros**
- `node --test tests/*.test.mjs`: **66/66 testes aprovados** (21 testes dedicados em `tests/affiliates.test.mjs` + 45 testes existentes do portal)
- `npm run build`: **compilado com sucesso** (18/18 páginas estáticas, rota `/api/admin/monetization` ativa)

---

## 6. Procedimento de Recuperação / Rollback (Antes de Publicar em Produção)

- Backup atual preservado no Lightsail: `/home/ubuntu/rollback-pratiguide-72ebf58.next` e commit atual em produção `cc805d9`.
- Antes do próximo deploy, será criado `/home/ubuntu/rollback-pratiguide-cc805d9.next`.
- Rollback de lote retroativo P2: `node --experimental-strip-types scripts/process-affiliates-batch.mjs --db --rollback=<batchId>`.
- Rollback de migração P3: `npx payload migrate:down` (remove apenas `affiliate_providers` e `affiliate_performance_reports`).
- Desativação emergencial sem redeploy: `AMAZON_AFFILIATE_ENABLED=false` no `.env`.
