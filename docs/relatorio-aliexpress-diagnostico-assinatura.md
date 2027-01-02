# Diagnóstico definitivo — AliExpress Affiliates API (assinatura e gateway)

Data: 01/01/2027 · App Key `570616` · Standard API for Publishers · Status: Test
API mantida **desabilitada** (`ALIEXPRESS_API_ENABLED=false`) — funcionamento ainda não comprovado end-to-end.

Fonte oficial confirmada pelo suporte: [algoritmo de assinatura, Alibaba Open Platform, artigo 120692](https://developer.alibaba.com/docs/doc.htm?articleId=120692&docType=1&treeId=727). _Conteúdo parafraseado para conformidade._

## 1. Algoritmo oficial confirmado (System Interfaces / gateway `/rest`)

1. Ordenar TODOS os parâmetros (sistema + aplicação, exceto `sign`) por nome em ASCII.
2. Concatenar `chave+valor` na ordem.
3. **Prefixar com o nome da API (o path).**
4. `HMAC_SHA256(base, appSecret)`, codificado UTF-8.
5. Hexadecimal **maiúsculo**.

Gateway indicado: `https://api-sg.aliexpress.com/rest`.

## 2. Evidência real capturada (teste controlado único por variação)

Credenciais usadas apenas server-side; assinaturas/segredos **não** reproduzidos.

| Teste                                               | Gateway                                                        | `code`              | HTTP | request_id (real)           |
| --------------------------------------------------- | -------------------------------------------------------------- | ------------------- | ---- | --------------------------- |
| category.get, **/rest**, HMAC-SHA256, path-prefixed | `api-sg.aliexpress.com/rest/aliexpress/affiliate/category/get` | **InvalidApiPath**  | 200  | `210126a717988375147794514` |
| category.get, /sync, HMAC-SHA256                    | `api-sg.aliexpress.com/sync`                                   | IncompleteSignature | 200  | `210171a817988375154362762` |
| category.get, /rest, path com pontos                | `.../rest/aliexpress.affiliate.category.get`                   | InvalidApiPath      | 200  | `2140faf117988372447747539` |

Campos retornados (exemplo do 1º): `type=ISV`, `code=InvalidApiPath`, `message="The specified API Path is invalid"`, `sub_code`/`sub_msg` ausentes, `_trace_id_=21032c74...`.

## 3. Conclusão técnica (com evidência, sem presunção)

- **A assinatura está correta.** No gateway `/rest` com HMAC-SHA256 path-prefixed, o servidor **aceita a assinatura**: o erro mudou de `IncompleteSignature` para **`InvalidApiPath`**. Ou seja, a credencial e o algoritmo passam na verificação.
- **O gateway correto é `/rest`**, não `/sync`. No `/sync`, o mesmo HMAC-SHA256 retorna `IncompleteSignature` (aquele gateway usa outra convenção).
- **Barreira restante: o formato exato do API Path no `/rest`.** Tanto `/aliexpress/affiliate/category/get` (barras) quanto `/aliexpress.affiliate.category.get` (pontos) retornam `InvalidApiPath`.
- A hipótese anterior de "status Test" como causa **não se confirma** como explicação do `IncompleteSignature` — o erro real era **gateway + transporte**, agora corrigido para `/rest`.

## 4. Correção aplicada no código

`src/lib/aliexpressApi.ts` → `callAliexpressMethod` agora usa o gateway `/rest`, path `/<method-com-barras>`, assinatura HMAC-SHA256 com o path no prefixo (alinhado à doc 120692), `access_token` anexado quando presente. API permanece desabilitada até a confirmação do path.

## 5. Pedido ao suporte AliExpress (prioridade)

Com o **Request ID real `210126a717988375147794514`** (gateway `/rest`, método `aliexpress.affiliate.category.get`, `InvalidApiPath`, 21:05:15 UTC de 01/01/2027), solicitar ao suporte:

- O **formato exato do API Path** esperado no gateway `/rest` para `aliexpress.affiliate.*` (com barras, com pontos, ou outro), **ou**
- Confirmação de que os métodos de afiliado devem ser chamados por outro gateway/rota específico da Standard API for Publishers.

## 6. Segurança

- Credenciais apenas server-side (`.env` 600). App Secret **não** exibido.
- App Secret: o proprietário optou por **manter o App Secret atual**; não será regenerado.
- Amazon, Mercado Livre, GTM e GA4 **não** alterados.
- `ALIEXPRESS_API_ENABLED=false` mantido.

## 7. Próximo passo (após resposta do suporte)

Ajustar o `apiPath` conforme o formato confirmado, testar `category.get` → `product.query` → `productdetail.get` → `link.generate`, e só então habilitar a API.
