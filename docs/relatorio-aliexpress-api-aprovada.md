# Relatório — AliExpress Affiliates API (aplicação aprovada, status Test)

Data: 01/01/2027
App: PratiGuide Affiliate Integration · **App Key `570616`** · Categoria Affiliates API · Tracking ID `default`
Status da aplicação: **Test** · System Tool: Active · Standard API for Publishers: Active · Advanced API / SKU Dimension: Inactive
Limite: 1000 chamadas/min · Callback: `https://pratiguide.com/api/affiliates/aliexpress/callback`

Fontes de validação oficial: [AliExpress Open Platform OAuth guide](https://developer.alibaba.com/docs/doc.htm?articleId=120687&docType=1&treeId=727), [aliexpress.affiliate.link.generate](https://developer.alibaba.com/docs/doc.htm?articleId=45804&docType=2&treeId=674), [Affiliate API overview (Grokipedia)](https://grokipedia.com/page/AliExpress_Affiliate_API), [assinatura por chave (Quora)](https://www.quora.com/How-can-I-configure-the-AliExpress-open-platform-SDK-so-I-can-invoke-AliExpress-affiliate-APIs-in-python). *Conteúdo parafraseado para conformidade.*

---

## 1. Métodos autorizados (Standard API for Publishers)

| Método | Uso | Integrado no código |
|---|---|---|
| `aliexpress.affiliate.product.query` | Busca de produtos | `aliexpressProductQuery()` |
| `aliexpress.affiliate.productdetail.get` | Detalhamento | `aliexpressProductDetail()` |
| `aliexpress.affiliate.link.generate` | Geração de link de afiliado | `aliexpressLinkGenerate()` |
| `aliexpress.affiliate.category.get` | Categorias | `aliexpressCategoryGet()` |
| `aliexpress.affiliate.order.*` | Pedidos/comissões (relatórios) | previsto; requer token de conta |

## 2. OAuth vs. App Key + assinatura (por método)

- **Busca, detalhe, categoria, geração de link:** App Key + **assinatura HMAC-SHA256** server-side bastam; `access_token` não é obrigatório.
- **Pedidos/comissões (dados de conta):** podem exigir `access_token` OAuth — por isso a infraestrutura OAuth (authorize/callback/token) já está pronta e o `session`/token é anexado automaticamente quando presente.
- Assinatura sempre server-side; App Secret nunca no cliente.

## 3. App Key no ambiente

- `ALIEXPRESS_APP_KEY=570616` adicionado ao `.env.example` (App Key é **identificador público**, não segredo) e configurado no `.env` de produção.
- `ALIEXPRESS_APP_SECRET` permanece **vazio** — a ser preenchido com segurança apenas no `.env` de produção (etapa 4), sem exposição em chat/logs/GitHub.

## 4. App Secret (pendente do responsável)

O App Secret **não** foi solicitado nem inserido por este processo. Deve ser colado **apenas** no `/var/www/pratiguide/.env` do servidor (arquivo fora do Git, acesso restrito). Enquanto ausente, todas as chamadas retornam `missing_credentials` e o fallback de links oficiais continua ativo.

## 5. Testes oficiais (auth / produtos / links) — NÃO executados, e por quê

Não foram executadas chamadas reais porque: (a) App Secret ausente; (b) aplicação em **Test**; (c) a política exige `ALIEXPRESS_API_ENABLED=false` até comprovar funcionamento. O código está **pronto e guardado**: `callAliexpressMethod` e os wrappers só disparam rede quando a API está habilitada e App Key+Secret presentes. Testes automatizados cobrem o comportamento guardado, a assinatura e o CSRF (109/109).

**Procedimento para o teste oficial (quando o Secret estiver no servidor):**
1. Inserir `ALIEXPRESS_APP_SECRET` no `.env` de produção.
2. Temporariamente habilitar a API num ambiente controlado e chamar `aliexpressCategoryGet()` (método mais simples, sem parâmetros) para validar assinatura/credencial.
3. Depois `aliexpressProductQuery({ keywords: 'nas' })` e `aliexpressLinkGenerate(<url oficial>)`.
4. Só então manter `ALIEXPRESS_API_ENABLED=true` em produção.

## 6. Advanced API e SKU Dimension API

**Não são necessárias** para busca/detalhe/link/categoria (tudo na Standard, já ativa). Advanced/SKU Dimension só seriam requeridas para dados estendidos de variação ou recursos avançados. **Não solicitar** por ora.

## 7. Test → Produção

Requisitos típicos: submeter o app para revisão no Open Platform, manter a Callback URL cadastrada idêntica à do código (✓ já igual), e comprovar uso conforme a categoria Affiliates. É um passo no **painel**, não no código. A Callback já está pública e respondendo.

## 8. Integração ao catálogo multiafiliados

- Os métodos estão no mesmo módulo do adaptador multi-provider. Quando a API for habilitada, `aliexpressLinkGenerate`/`product.query` podem **enriquecer** ofertas AliExpress existentes sem alterar a arquitetura. Por ora, o provedor AliExpress continua servindo os **links oficiais pré-gerados** (Modo 1).

## 9. Fallback preservado

`ALIEXPRESS_API_ENABLED=false`. Todas as chamadas guardadas retornam erro silencioso e o sistema usa os links oficiais já cadastrados. Amazon e Mercado Livre intocados.

## 10. Estado em produção

- Rotas públicas validadas: `/callback` (303 sem state, CSRF rejeitado), `/status` e `/authorize` (401 sem auth). Serviço active, `/api/health` 200.
- App Key `570616` configurado. App Secret pendente. API desabilitada.

## 11. Pendências reais

1. **App Secret** no `.env` de produção (somente o responsável).
2. **Teste oficial** de autenticação/consulta/link após o Secret.
3. **Promover Test→Produção** no painel do Open Platform.
4. Só então `ALIEXPRESS_API_ENABLED=true`.
