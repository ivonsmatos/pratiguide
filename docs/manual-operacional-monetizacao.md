# Manual Operacional — Monetização PratiGuide

Guia prático para operar o sistema de monetização multiafiliados. Voltado ao administrador do Payload CMS e a quem executa os scripts.

Estado atual: Amazon (Modo 1 + Creators API pronta/off), AliExpress (Modo 1, links oficiais, BR), Mercado Livre (manual assistido, BR). Demais parceiros desativados.

---

## 1. Cadastrar um novo parceiro (provedor)

1. Edite `src/lib/affiliateProviders.ts` → `AFFILIATE_PROVIDER_CATALOG`.
2. Defina `id`, `name`, `allowedDomains` (hosts oficiais dos links), `supportedMarkets`, `status`.
3. Mantenha `status: 'planned'` e `requiresApprovalBeforeActivation: true` até ter **credenciais e autorização**.
4. Quando autorizado, mude para `status: 'active'` e, no construtor do `AffiliateProviderRegistry`, associe um adaptador:
   - provedor de **links oficiais pré-gerados** → `OfficialLinkProviderAdapter`;
   - provedor com **API própria** → crie um adaptador dedicado (modelo: `amazonCreatorsApi.ts`).
5. Rode `node --import tsx --test tests/*.test.mjs` e ajuste o teste de registry se o conjunto de ativos mudar.

**Nunca** fabrique links a partir de tracking ID. Só links gerados nos painéis oficiais.

---

## 2. Importar links oficiais

1. Gere os links nos painéis oficiais (Amazon SiteStripe, AliExpress Portals, Mercado Livre Linkbuilder).
2. Adicione-os a `data/affiliate-links-initial.csv` (ou outro CSV) com as colunas:
   `provider,type,category,product_name,external_id,original_url,affiliate_url,tracking_id,market,currency,price,commission`
3. Deixe `price`/`commission` **vazios** se não forem oficiais (o importador mantém `null`, nunca 0).
4. Pré-visualize:
   ```bash
   node --import tsx scripts/import-affiliate-links.mjs --dry-run --file=data/affiliate-links-initial.csv
   ```
5. Confira `accepted`, `rejected`, `duplicates` e `errors` no relatório. Corrija linhas rejeitadas (URL fora do allowlist, mercado faltando, provedor inativo).

O importador valida cada `affiliate_url` contra o allowlist do provedor e normaliza `Brasil → BR`.

---

## 3. Criar ofertas (próxima fase)

A persistência de ofertas depende do schema de ofertas (migração pendente). Quando disponível:
1. Grupo Monetização → Ofertas → Nova.
2. Selecione provedor, tipo (`product`/`search`/`category`), mercado, URL oficial.
3. Salve como `pending_validation`; aprove após conferir destino e titularidade.

Enquanto isso, os links validados ficam no CSV e no relatório do importador.

---

## 4. Associar produtos/ofertas a artigos

- Automático: o motor (`affiliateRelevanceEngine.ts`) casa produtos por categoria/keyword e aplica fallback por categoria.
- Manual: Grupo Monetização → Relações de conteúdo → associe a oferta ao artigo e defina ordem/placement.
- Reprocessar um artigo: endpoint admin `POST /api/admin/monetization` com `{ "action": "reprocess_article", "articleId": "<id>" }`.

---

## 5. Aprovar recomendações

1. Grupo Monetização → Relações com `pending_review`.
2. Verifique relevância e validade do link.
3. `POST /api/admin/monetization` `{ "action": "approve_relation", "id": "<id>" }` → `manual_approved`.
4. Registre a justificativa. **Não** aprove em massa sem critério.

---

## 6. Bloquear links

- `POST /api/admin/monetization` `{ "action": "reject_relation", "id": "<id>" }` → `disabled`.
- Relações `disabled` não são renderizadas e são preservadas em reprocessamentos (não voltam sozinhas).

---

## 7. Importar relatórios financeiros

1. Exporte o relatório oficial (Amazon/ML/AliExpress) em CSV.
2. `POST /api/admin/monetization` `{ "action": "import_finance_csv", "csv": "<conteúdo>", "sourceFile": "nome.csv" }`.
3. O parser deduplica por `partner:marketplace:trackingId:data` e calcula `commissionsBRL` só com câmbio documentado (`fx_rate`,`fx_source`,`fx_date`).
4. **Nunca** some USD+BRL direto; use o câmbio por data/fonte. Cliques do GA4 ≠ vendas confirmadas.

---

## 8. Reprocessar o acervo (retroativo)

```bash
# Dry-run (só leitura)
node --experimental-strip-types scripts/process-affiliates-batch.mjs --db --dry-run
# Aplicar (idempotente, checkpoints, preserva manual_approved/disabled)
node --experimental-strip-types scripts/process-affiliates-batch.mjs --db --apply --batch-size=25
# Rollback de um lote
node --experimental-strip-types scripts/process-affiliates-batch.mjs --db --rollback=<batchId>
```

---

## 9. Ativar uma API depois de aprovada

1. Confirme credenciais e autorização por escrito do responsável.
2. Coloque os segredos **apenas** no `.env` de produção (nunca no Git/frontend).
3. Vire o flag correspondente (`*_API_ENABLED=true`) e, se necessário, implemente/ative o adaptador de API.
4. Valide os métodos de autenticação atuais da plataforma (não confie em doc antiga).
5. Teste em dry-run antes de publicar. Mantenha fallback para Modo 1 se a API falhar.

---

## 10. Checklist de segurança

- Segredos só server-side; placeholders no `.env.example`.
- Links só de domínios no allowlist (proteção contra open-redirect/SSRF).
- Avisos de afiliado em PT/EN/ES sempre visíveis.
- `rel="sponsored noopener"` nos links comissionáveis.
- Nunca simular tráfego/cliques de afiliado para validar links.
