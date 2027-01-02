# AliExpress Affiliates API — evidências para chamado humano

Data: 01/01/2027 · App Key `570616` · Standard API for Publishers · Status: Test
API **desabilitada** (`ALIEXPRESS_API_ENABLED=false`) — nenhuma chamada comercial retornou sucesso ainda.

Fonte do algoritmo: [Alibaba Open Platform, signature algorithm, artigo 120692](https://developer.alibaba.com/docs/doc.htm?articleId=120692&docType=1&treeId=727). _Conteúdo parafraseado para conformidade._

## 1. Paridade criptográfica comprovada (offline, credenciais fictícias)

Implementamos o algoritmo oficial (doc 120692): `sign = HEX_UPPER(HMAC_SHA256(apiName + sorted(key+value...), appSecret))`.

Vetor de valor-conhecido (App Key fictícia `570616`, secret `TESTSECRET123456`, params `app_key, method, sign_method=sha256, timestamp=1700000000000`, apiName = `aliexpress.affiliate.category.get`):

```
assinatura esperada (algoritmo oficial) = BC950FFF5A66535B80D444F59BFBD4E6F70376A16997F3BC2B5D430DCBA0F352
assinatura do adaptador PratiGuide       = BC950FFF5A66535B80D444F59BFBD4E6F70376A16997F3BC2B5D430DCBA0F352
MATCH = true
```

Registrado como teste de regressão (`tests/aliexpress-oauth.test.mjs`). **A implementação da assinatura está correta e idêntica ao algoritmo documentado.**

## 2. Resultado real no gateway recomendado pelo suporte (`/sync`, HMAC-SHA256)

Testamos `aliexpress.affiliate.category.get` no gateway `https://api-sg.aliexpress.com/sync` com HMAC-SHA256, em todas as composições de base documentadas. **Todas retornaram `IncompleteSignature`.**

| Variação da base de assinatura (gateway /sync, sha256) | code                | request_id (real)           |
| ------------------------------------------------------ | ------------------- | --------------------------- |
| `method`-prefixo + params mínimos                      | IncompleteSignature | `2140d42a17988383094858238` |
| sem prefixo + conjunto TOP (format/v/partner_id)       | IncompleteSignature | `0bb4a80e17988383614905629` |
| `method`-prefixo + conjunto TOP                        | IncompleteSignature | `2101521417988383621492802` |
| timestamp `YYYY-MM-DD HH:mm:ss` (Shanghai) + sha256    | IncompleteSignature | `2151e81a17988383628008000` |

Campos retornados (todas): `type=ISV`, `code=IncompleteSignature`, `message="The request signature does not conform to platform standards"`, `sub_code`/`sub_msg` ausentes, HTTP 200, método `aliexpress.affiliate.category.get`, gateway `/sync`, ~1,3 s de resposta, 01/01/2027.

## 3. Conclusão e pergunta objetiva ao suporte

- A assinatura do cliente **reproduz exatamente o algoritmo oficial** (paridade por vetor de valor-conhecido, item 1).
- Ainda assim, o servidor retorna `IncompleteSignature` no gateway `/sync` com HMAC-SHA256, em **todas** as composições de base documentadas.
- Conforme a orientação de interromper quando mesmo a implementação conforme a doc falha: **paramos os testes e abrimos este chamado**.

**Pergunta ao suporte, com os Request IDs acima:** para o App Key `570616` (Standard API for Publishers), qual é exatamente:

1. A composição da **string-base de assinatura** esperada no `/sync` (quais parâmetros de sistema entram, se o nome do método prefixa a base, e o formato do timestamp)?
2. A verificação server-side pode confrontar a base que o servidor montou para o `request_id 2140d42a17988383094858238` com a nossa (`app_key570616methodaliexpress.affiliate.category.getsign_methodsha256timestamp<ms>`).

## 4. Estado do código

- `signOAuthRequest` = HMAC-SHA256 path/apiName-prefixed (conforme doc 120692), com paridade comprovada.
- `callAliexpressMethod`: gateway configurável; a convenção final depende da confirmação do suporte sobre a base de assinatura.
- **Nada habilitado.** `ALIEXPRESS_API_ENABLED=false`.

## 5. Segurança

- Credenciais apenas server-side (`.env` modo 600). App Secret **não** exibido; assinaturas completas **não** reproduzidas (apenas o vetor de valor-conhecido com secret fictício).
- App Secret: o proprietário optou por **manter o App Secret atual** (decisão registrada); não será regenerado.
- Amazon, Mercado Livre, GTM e GA4 intocados.

## 6. Pendências (dependem de resposta externa)

1. Confirmação do suporte sobre a base de assinatura exata no `/sync` (bloqueador único).
2. Após a correção apontada pelo suporte: testar `category.get → product.query → productdetail.get → link.generate` e só então habilitar a API.
3. Regeneração do App Secret (ação do proprietário).
