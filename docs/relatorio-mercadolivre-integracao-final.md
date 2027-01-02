# Relatório Final — Integração Mercado Livre (patch aplicado)

Data: 02/01/2027 · Commit em produção: **`69a4412`** · GitHub `origin/main = 69a4412`
Produção: health 200, PT/EN/ES 200 (validação pública HTTPS).

## 1. Patch — aplicação e adaptação

- `pratiguide-mercadolivre-fix.patch` (21.641 bytes) localizado em `tmp/`.
- `git apply --check` → **EXIT 0, sem conflitos** com o estado atual.
- Aplicado com `git apply` (5 arquivos: 3 modificados, 2 novos). Nenhuma funcionalidade mais recente sobrescrita.
- **Correção adicional (revisão independente):** o patch respeitava a decisão administrativa `disabled` apenas para Mercado Livre. Corrigido para respeitar `disabled` em **todos os provedores** (Amazon, AliExpress, ML); a exclusão de `pending_review` permanece específica do ML. Teste de regressão adicionado.
- `tsc` 0 erros · **135/135 testes** · build de produção OK.

## 2. O que o patch entrega

- `AffiliatePartner` = `amazon | aliexpress | mercadolivre`; `buildAffiliateLink` retorna o `partner` real (corrige o shim que devolvia `amazon`).
- `AffiliateRecommendations.tsx`: clique e impressão usam um `eventPayload(rec)` compartilhado com `affiliate_provider = rec.link.partner`, `offer_id`, `product_key`, `relevance_score`; disclosure/badge/labels multi-marketplace.
- Página de artigo consome as relações persistidas (`content-affiliate-relations`), respeita `disabled`/`pending_review`, prioriza `manual_approved`/`auto_published`, e **preserva** Amazon/AliExpress e o fallback por categoria.
- `scripts/link-mercadolivre-offer.mjs`: vinculação **dry-run** conservadora (um artigo verificado, relevância ≥70, link oficial elegível, respeita `disabled`).
- CTA localizado por provedor; comparação multi-marketplace ativada via `productKey` (só agrupa com chave explícita de mesmo produto).

## 3. Vinculação (seção 2 do pedido)

- A oferta oficial do Mercado Livre cadastrada é `ml-product-tplink-ex1500` (TP-Link EX1500, `meli.la/1btMqNH`, BR).
- O script de vinculação roda **dry-run por padrão** e só grava com `--apply`, criando **uma** relação `manual_approved` para o artigo de rede verificado, sem duplicar e respeitando desativações.
- **Pendência:** a execução do dry-run/`--apply` contra o banco de produção e a auditoria completa dos 364 artigos dependem de uma janela SSH estável; a conectividade com o Lightsail esteve intermitente nesta sessão. O mecanismo está pronto e testado.

## 4. APIs e catálogo (seção 4)

- Mantido o modo **manual assistido por links oficiais** — nenhuma API de afiliados do Mercado Livre existe no DevCenter.
- Sem APIs de vendedor, scraping, endpoints privados ou engenharia reversa. Arquitetura pronta para API futura.

## 5. Módulo financeiro (seção 5)

- O parser de CSV (`financeCsv.ts`) já suporta `partner`/`marketplace` genéricos, status (estimada/aprovada/cancelada/paga), `transaction_id` (dedup por transação), decimais BR/US, e consolidação BRL só com câmbio documentado. Aceita relatórios do Mercado Livre pelo mesmo mapeamento.
- **Pendência:** validar contra um **relatório oficial real** do Mercado Livre (arquivo não fornecido) para confirmar o mapeamento exato de colunas. Nenhuma receita fictícia registrada.

## 6. GA4 / GTM (seção 3)

- Código emite `affiliate_click` e `affiliate_impression` com `affiliate_provider`/`affiliate_partner = mercadolivre`, `offer_id`, `product_key`, `content_id`, `content_type`, `recommendation_id`, `recommendation_type`, `relevance_score`, `destination_domain`, `market`, `locale` — coberto por teste que compara impressão e clique.
- **Pendência:** validação no GTM Preview / Tag Assistant / GA4 DebugView exige login nos painéis do Google (sem acesso nesta sessão). Entregue a evidência de código + testes.

## 7. Produção (seção 6)

- Backup do banco criado antes do deploy (`pratiguide_db_9831008_...`).
- Commit `69a4412` em GitHub e no Lightsail; build compilado (24s); serviço reiniciado 02/01 00:39:20 UTC; health 200; PT/EN/ES 200.
- Amazon, AliExpress, GTM, GA4 intocados. AliExpress API segue `ALIEXPRESS_API_ENABLED=false`.

## 8. Pendências reais

1. Executar o dry-run/`--apply` da vinculação ML e a auditoria dos 364 artigos contra o banco de produção (janela SSH estável).
2. Validar o mapeamento financeiro com um relatório oficial real do Mercado Livre.
3. Validar eventos no GTM/GA4 e o dashboard autenticado (painéis externos).
4. App Secret do AliExpress: o proprietário decidiu **mantê-lo como está** — não regenerar.
