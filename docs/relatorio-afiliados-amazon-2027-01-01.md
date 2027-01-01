# Relatório Técnico: Sistema Inteligente de Monetização Amazon (PratiGuide)

Data: 01/01/2027  
Ambiente: Implementado e validado localmente (produção em `https://pratiguide.com` preservada intacta até validação e autorização expressa)

---

## 1. Arquitetura implementada (Dois Modos de Operação)

A infraestrutura foi construída com uma interface unificada (`AffiliateCatalogProvider` em `src/lib/amazonCreatorsApi.ts`) suportando dois modos transparentes para os componentes de artigos e ferramentas:

1. **Modo 1 - Sem API (ativo imediatamente):**
   - Opera hoje sem depender da aprovação definitiva nem de credenciais da Creators API.
   - Suporta os três tipos de recomendação: **Tipo A (`product`)** com ASIN/URL oficial validada, **Tipo B (`search`)** com pesquisa contextual e CTA explícito (`Ver opções na Amazon` / `Browse options on Amazon` / `Ver opciones en Amazon`) e **Tipo C (`category`)** com categoria oficial da Amazon (`Explorar categoria na Amazon`).
   - Validação estrita de domínios HTTPS permitidos (`www.amazon.com.br` e `www.amazon.com`), bloqueio automático de itens pendentes de validação, inativos ou sem tag, e internacionalização por mercado independente do idioma da página.
2. **Modo 2 - Com Amazon Creators API (preparado e desativado):**
   - Adaptador `DualModeAmazonCatalogProvider` preparado para `SearchItems`, `GetItems`, `GetVariations` e `GetBrowseNodes` com gerenciamento de tokens, cache conservador (TTL 1h), throttle de requisições, configuração independente BR/US e fallback automático imediato para o Modo 1 em caso de indisponibilidade ou erro.
   - Nenhuma chamada externa real ocorre enquanto `AMAZON_CREATORS_API_ENABLED_BR=false` e `AMAZON_CREATORS_API_ENABLED_US=false`.

---

## 2. Arquivos criados e modificados

### Criados
- `src/lib/affiliateConfig.ts` - Leitura server-side de todas as variáveis de ambiente (sem expor secrets no frontend) e leitura de país via cabeçalhos de borda sem armazenar IP.
- `src/lib/affiliates.ts` - Gerenciador centralizado de links, resolução de mercado (BR/US/Internacional), validação de URLs/ASINs, CTAs por tipo (`product`/`search`/`category`), títulos contextuais e avisos oficiais PT/EN/ES.
- `src/lib/amazonCreatorsApi.ts` - Provedor dual-mode (`Modo 1` + adaptador `Modo 2` Amazon Creators API com fallback automático).
- `src/lib/affiliateRelevanceEngine.ts` - Motor de relevância configurável de 0 a 100 (`85-100` automático, `70-84` revisão, `<70` descarte).
- `src/lib/affiliateCatalog.ts` - Catálogo inteligente inicial cobrindo os 7 clusters estratégicos (HomeLab, NAS, Redes, Raspberry Pi, Energia, Automação, Segurança/Dev) + carregador integrado ao Payload CMS.
- `src/collections/AffiliateProducts.ts` - Coleção `affiliate-products` no grupo `Monetização` do Payload CMS.
- `src/collections/ContentAffiliateRelations.ts` - Coleção `content-affiliate-relations` (vínculos artigo/ferramenta <-> recomendação compartilhados entre traduções PT/EN/ES).
- `src/collections/AffiliateProcessingLogs.ts` - Coleção `affiliate-processing-logs` (histórico de lotes, checkpoints e rollback).
- `src/globals/AffiliateSettings.ts` - Global `affiliate-settings` (controle central de ativação, limiares 85/70, pausa de processamento e categorias desativadas).
- `src/jobs/processArticleAffiliates.ts` - Task em segundo plano do Payload para análise comercial de artigos novos/atualizados.
- `src/hooks/queueAffiliateAnalysis.ts` - Hook `afterChange` não-bloqueante em `Articles` para enfileirar análise automática sem nunca interromper a publicação.
- `src/components/AffiliateRecommendations.tsx` - Componente reutilizável responsivo (modos `single`, `list`, `tool-result`, `article` e `suggested-searches`) com seletor manual de mercado.
- `migrations/20270101_100000_add_affiliate_products.ts` - Migração PostgreSQL idempotente para todas as novas tabelas e índices.
- `scripts/process-affiliates-batch.mjs` - Rotina de processamento retroativo em lotes com `--dry-run`, `--sample`, `--batch-size`, `--resume`, `--rollback` e controle de duplicidade.
- `tests/affiliates.test.mjs` - Suíte automatizada de 19 testes cobrindo todos os cenários obrigatórios.
- `docs/relatorio-afiliados-amazon-2027-01-01.md` - Este relatório.

### Modificados
- `.env.example` e `.env` (local) - Variáveis completas da Seção 3.
- `src/payload.config.ts` - Registro das coleções, Global `AffiliateSettings` e Task `processArticleAffiliatesTask`.
- `migrations/index.ts` - Registro da migração `20270101_100000_add_affiliate_products`.
- `src/collections/Articles.ts` - Conexão do hook não-bloqueante `queueAffiliateAnalysis`.
- `src/middleware.ts` - Cookie leve de sessão `pg_geo_country` (apenas código ISO de 2 letras a partir de `cf-ipcountry` / `x-vercel-ip-country`), sem armazenar IP e sem redirecionar páginas.
- `src/lib/analytics.ts` - Eventos `affiliate_click` (com `recommendation_id`, `recommendation_type`, `content_id`, `content_type`, etc.) e `affiliate_impression`, com deduplicação e respeito a consentimento.
- `src/lib/site.ts` - Avisos oficiais Amazon nos três idiomas em `uiCopy[locale].affiliateDisclosure`.
- `src/components/tools/NasRaidCalculatorClient.tsx` e `src/components/tools/NasRaidToolView.tsx` - Integração contextual dinâmica na Calculadora NAS/RAID.
- `src/app/(site)/[locale]/ferramentas/[slug]/page.tsx` - Integração contextual nas ferramentas `consumo-homelab`, `backup-321`, `dimensionamento-nobreak` e `rede-zigbee`.
- `src/app/(site)/[locale]/[...segments]/page.tsx` - Integração contextual nos artigos (preservando ISR `revalidate = 300`).
- `src/app/globals.css` - Estilos responsivos `.pg-aff-*` e `.pg-aff-suggested-*`.
- `tests/seo-routes.test.mjs` - Atualização dos mocks isolados da rota de ferramentas.

---

## 3. Variáveis de ambiente

Configuradas em `.env` (local) e documentadas em `.env.example`:

```env
AMAZON_AFFILIATE_ENABLED=true

# Brasil
AMAZON_ASSOCIATE_TAG_BR=pratiguidebr-20
AMAZON_CREATORS_API_ENABLED_BR=false
AMAZON_CREDENTIAL_ID_BR=
AMAZON_CREDENTIAL_SECRET_BR=
AMAZON_CREDENTIAL_VERSION_BR=

# Internacional
AMAZON_ASSOCIATE_TAG_US=pratiguide-20
AMAZON_CREATORS_API_ENABLED_US=false
AMAZON_CREDENTIAL_ID_US=
AMAZON_CREDENTIAL_SECRET_US=
AMAZON_CREDENTIAL_VERSION_US=

AMAZON_ENABLED_GLOBAL_MARKETS=US
```

Nenhuma credencial privada (`CREDENTIAL_ID` / `CREDENTIAL_SECRET`) é exposta ao frontend.

---

## 4. Estrutura do banco de dados (PostgreSQL / Payload CMS)

Criada na migração `migrations/20270101_100000_add_affiliate_products.ts`:

- `affiliate_products` (+ `affiliate_products_locales`, `affiliate_products_markets`, `affiliate_products_related_tools`): catálogo centralizado reutilizável (`product` | `search` | `category`), com `validation_status`, `link_source`, `validated_at`, `asin_b_r`, `asin_u_s`, `official_url_b_r`, `official_url_u_s`, `keywords_csv`, `criteria`.
- `content_affiliate_relations`: associações reutilizáveis artigo/ferramenta <-> recomendação com chave única `relation_key` (previne duplicidade e evita duplicar links em cada tradução PT/EN/ES), `relevance_score` (0-100), `status`, `placement`, `batch_id` e `matched_signals`.
- `affiliate_processing_logs`: histórico de lotes, modo (`dry_run`, `batch_apply`, `single_article`, `rollback`), contadores e `checkpoint_cursor`.
- `affiliate_settings`: configurações globais do grupo `Monetização` (ativação, auto-publicação, pausa de lotes, notas mínimas 85/70, limite por artigo e categorias desativadas).

---

## 5. Resultados da simulação em lote (`--dry-run` em amostra PT/EN/ES)

Executada com `node scripts/process-affiliates-batch.mjs --dry-run --sample=15`:

| Indicador | Resultado na simulação |
|---|---|
| Quantidade de artigos analisados | 15 (PT, EN e ES) |
| Quantidade de artigos monetizados automaticamente (85-100) | 11 |
| Artigos descartados sem oportunidade comercial (genealogia / meliponicultura) | 2 |
| Recomendações auto-associadas (relações) | 16 |
| Recomendações encaminhadas para revisão (70-84) | 7 |
| Duplicidades evitadas | 0 (chave única `article:<id>:<productId>`) |
| Quantidade de links validados no catálogo inicial | 14 (cobrindo os 7 clusters) |
| Pendências de validação no catálogo inicial | 1 (`proposal-dev-usbc-hub`, bloqueado até validação) |

---

## 6. Configuração do GTM (`GTM-M6D8D427`) e GA4 (`G-BNE3RYXRZG`)

O evento `affiliate_click` é enviado ao `window.dataLayer` com todos os parâmetros solicitados:
`affiliate_partner`, `affiliate_tag`, `recommendation_id`, `recommendation_type` (`product` | `search` | `category`), `product_id`, `product_category`, `content_id`, `content_type` (`article` | `tool`), `tool_id`, `language`, `market`, `placement`, `link_url`.

### Passos no GTM (`GTM-M6D8D427`)
1. Criar Variáveis da Camada de Dados (DLV) para os 13 parâmetros acima.
2. Criar gatilhos de Evento Personalizado: `affiliate_click` e `affiliate_impression`.
3. Criar Tag `GA4 Event - Affiliate Click` apontando para `G-BNE3RYXRZG`, acionada por `affiliate_click`.
4. Validar no **Google Tag Assistant** e no **DebugView do GA4** (sem marcar cliques como vendas/conversões de compra).
5. Criar dimensões personalizadas no GA4 para `recommendation_type`, `product_id`, `product_category`, `content_type`, `market`, `placement` e `affiliate_tag`.

---

## 7. Tarefas automáticas (Fluxo contínuo)

- **Em tempo real (novos artigos e atualizações):** hook `queueAffiliateAnalysis` em `src/collections/Articles.ts` enfileira o job `process-article-affiliates` no runner automático do Payload (`*/2 * * * *`), sem bloquear a publicação editorial.
- **Processamento retroativo / reprocessamento periódico:** `scripts/process-affiliates-batch.mjs` pronto para execução em lotes (`--apply --batch-size=25 --resume`) ou simulação (`--dry-run`) após sua aprovação em produção.

---

## 8. Testes realizados

Suíte completa executada com `npx tsc --noEmit`, `node --test tests/*.test.mjs` (**64/64 testes aprovados**) e `npm run build` (**compilação limpa, 0 erros**):
- Idiomas PT, EN e ES e visitantes BR, US, ES e outros mercados internacionais.
- Seleção manual de mercado (cookie + `localStorage`) sem redirecionamento.
- Links dos Tipos A (`product`), B (`search`) e C (`category`) + bloqueio de propostas `pending_validation`.
- Motor de relevância 0-100: monetiza guias técnicos e descarta artigos puramente informativos.
- Calculadoras preservadas (NAS/RAID + 4 ferramentas adicionais integradas).
- Creators API desativada (`mode_1_catalog`) e indisponível (fallback automático para catálogo interno).
- Links inválidos, tags ausentes, kill switch (`AMAZON_AFFILIATE_ENABLED=false`), consentimento recusado, disparo único deduplicado no `dataLayer`, mobile e SEO preservados.

---

## 9. Configurações necessárias em produção (quando autorizado)

1. Adicionar as variáveis da Seção 3 ao `/var/www/pratiguide/.env` no servidor Lightsail (`54.207.71.75`).
2. Fazer deploy do novo commit, executar `npx payload migrate` para criar as tabelas de monetização no PostgreSQL 18 e reiniciar o serviço `pratiguide`.
3. Validar em produção uma amostra de artigos PT/EN/ES e a Calculadora NAS/RAID, e então rodar o processamento retroativo completo em lotes.
4. Configurar e publicar a tag `affiliate_click` no GTM (`GTM-M6D8D427`).

---

## 10. Procedimento de rollback

- **Desativação instantânea sem redeploy:** definir `AMAZON_AFFILIATE_ENABLED=false` no `.env` (ou desativar no Global `AffiliateSettings`) e reiniciar o serviço; todos os blocos de afiliados desaparecem sem erro.
- **Rollback de lote:** `node scripts/process-affiliates-batch.mjs --rollback=<batchId>` ou exclusão das relações filtradas por `batch_id` em `content_affiliate_relations`.
- **Rollback completo de código/banco:** restaurar o commit anterior (`72ebf58`) e, se desejado, executar `npx payload migrate:down` para remover apenas as tabelas de afiliados.

---

## 11. Dependências futuras da Creators API

- Aprovação definitiva das contas Amazon Brasil (`pratiguidebr-20`) e Amazon EUA (`pratiguide-20`) com vendas qualificadas.
- Geração de `Credential ID`, `Credential Secret` e `Version` no painel Amazon Creators API.
- Preenchimento das credenciais no `.env` e alteração de `AMAZON_CREATORS_API_ENABLED_BR=true` / `AMAZON_CREATORS_API_ENABLED_US=true` (independentes por mercado), sem alterar nenhum componente dos artigos ou calculadoras.
