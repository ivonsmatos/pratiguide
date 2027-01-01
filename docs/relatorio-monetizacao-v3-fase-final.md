# Relatório — Monetização V3: assinatura AliExpress, financeiro multimoeda, oportunidades

Data: 01/01/2027

## 1. AliExpress API — investigação do `IncompleteSignature` (sem tentativa)

**Método:** teste de paridade **offline e reproduzível** com credenciais fictícias, comparando a assinatura da implementação TypeScript com a do SDK oficial (taobao-sdk `sign()`).

- Vetor de valor-conhecido (App Key `000000`, secret `TESTSECRET123456`, params fixos):
  - SDK oficial → `0E24DAEEED692DBAB2C83C690370AE27`
  - Nossa `signRequest` → `0E24DAEEED692DBAB2C83C690370AE27` → **MATCH = true**
- Convenção gravada no código (corrigida): **MD5** de `secret + sorted(keyvalue...) + secret`, uppercase; system params `format=json, v=2.0, sign_method=md5, partner_id=taobao-sdk-python-20200924, timestamp(ms)`; gateway `api-sg.aliexpress.com`.
- Teste contra a API real, com a assinatura **comprovadamente idêntica ao SDK** + transporte exato do SDK: ainda retorna `IncompleteSignature` em `category.get`, `product.query` e `/auth/token/create`.

**Conclusão (por eliminação, não presunção):** a fórmula de assinatura está correta (idêntica ao SDK, verificada offline). Como o servidor ainda rejeita, a causa é **externa ao código** — a aplicação em status **"Test"** não tem a Affiliates API liberada para chamadas reais neste gateway, ou a credencial precisa de ativação no painel. O App Secret foi verificado íntegro (36 chars, sem corrupção).

**Estado:** `ALIEXPRESS_API_ENABLED=false` mantido. App Key `570616` e App Secret gravados server-side (`.env` 600, nunca em log/commit). Fallback por links oficiais preservado.

**Pendência do usuário:** promover a aplicação de Test → Produção (ou habilitar a Standard API for Publishers para chamadas reais) no AliExpress Open Platform. Assim que liberada, a integração funciona sem mudança estrutural.

## 2. Módulo financeiro multimoeda — concluído

- Coleção `affiliate-performance-reports` ampliada: `commissionsEstimated/Approved/Cancelled/Paid`, `paymentDate`, `paymentStatus` (migração aditiva idempotente `20270101_180000`).
- `consolidateFinance()` (lib pura, testada): consolida em **BRL apenas** linhas já em BRL ou com `commissionsBRL` documentado (derivado de `fxRate`+`fxSource`+`fxDate`). Linhas em moeda estrangeira **sem** câmbio documentado **não são somadas** (contadas como `unconvertibleRows`). **Nunca** soma USD+BRL direto nem inventa taxa.
- Dashboard: painel financeiro com receita consolidada (BRL), comissões por status, cliques, pedidos, taxa de conversão e EPC — tudo "Indisponível" quando não há dado (nunca 0 fictício); tabela por marketplace com moeda original preservada.
- Importação de CSV oficial + deduplicação já existentes, mantidas.

## 3 e 4. Comparação de ofertas e expansão — fila de oportunidades

- Comparação multi-marketplace do mesmo produto já é suportada via `productKey` (Fase 4). Cadastrar **pares reais equivalentes** (mesmo EAN/modelo) exige geração de links oficiais nos painéis — não é fabricável por código.
- Entregue: **fila de oportunidades** (`opportunitiesQueue`) — por categoria editorial, lista quais provedores ativos ainda não têm oferta, exportável em CSV (`?export=opportunities`) para geração manual de links oficiais. Nenhum link é inventado.

## 5. Dashboard

Indicadores operacionais (cobertura, por provedor) + financeiros (consolidação BRL, status, conversão, EPC) + fila de oportunidades, com exportações CSV. Endpoint protegido (401 sem sessão admin/editor).

## 6. Validação e segurança

- `offer_id` enviado em `affiliate_click` e `affiliate_impression` (verificado no código).
- `relevance_score` real transmitido (não fixo).
- Tokens OAuth **não** persistidos no browser; callback é no-op de token enquanto API desabilitada; segredos server-side.
- Arquivos temporários de teste removidos (local e servidor).
- Nenhuma credencial em commits (App Key é público; nenhum Secret commitado).
- Cobertura de 364/364 artigos e decisões administrativas preservadas.

## 7. Qualidade

- `tsc --noEmit`: 0 erros · `node --test`: **114/114** · `npm run build`: OK.

## Pendências reais (dependem do usuário / acesso externo)

1. **Promover a app AliExpress de Test → Produção** no Open Platform (desbloqueia a API).
2. **Validação GA4 DebugView / GTM Preview / Tag Assistant** (login nos painéis Google).
3. **Confirmação visual do dashboard** em sessão admin autenticada.
4. **Cadastrar pares reais de produto equivalente** (com links oficiais) para a comparação multi-marketplace ficar visível.
