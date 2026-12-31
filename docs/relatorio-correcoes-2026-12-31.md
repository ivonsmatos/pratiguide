# Correções técnicas — 31/12/2026

Correções locais aplicadas a partir dos problemas confirmados no repositório. Nenhum deploy, alteração de banco, configuração de GA4/GSC ou pedido de indexação foi realizado. Os documentos fornecidos serviram de referência para diagnóstico; seus números não foram tratados como prova de falhas no código.

## Evidências e preservação

- HEAD inicial: `80992fb`. As alterações de IndexNow já preparadas no índice Git foram preservadas (`scripts/submit_indexnow_all.mjs`, `src/hooks/notifyIndexNowHook.ts`, `src/lib/indexnow.ts`, `tests/indexnow.test.mjs`). A pasta `.vscode`, que apareceu durante o trabalho, também não foi alterada.
- Histórico local de 10–14/12: commit `5812f85`, em 13/12 às 22:24:42 -03:00, modifica o seletor de idioma. Em 14/12 há vários commits de publicação editorial. Isso é uma linha do tempo de código, não evidência de horário de deploy ou causa da queda.
- Auditoria pública em 31/12 às 19:18 UTC: 1.229 URLs no sitemap, zero URLs idênticas duplicadas; origem canônica `https://pratiguide.com`. Amostra de 18 páginas, incluindo home, categorias, ferramentas e artigos nos três idiomas, com HTTP 200, sem redirecionamentos, canonical com o caminho esperado e sem noindex contradizendo o sitemap nessa amostra.
- Resultado bruto local: `tmp/seo-production-baseline.json`. Essa captura representa a versão já publicada, não as correções locais. Não é um crawl completo nem uma medição de desempenho.

## Correções implementadas

| Referência | Evidência no código | Alteração | Validação |
|---|---|---|---|
| GA-01 | `trackEvent` enviava apenas ao Umami | Envio ao Google tag ou dataLayer do GTM, conforme configuração, sem duplicar entre os dois. Mantido Umami. Parâmetros limitados a metadados da ferramenta. | Testes de exclusividade, falha de provedor, ausência de configuração e remoção de campos adicionais |
| GA-01 | NAS/RAID não tinha eventos de funil | Eventos `tool_view`, `tool_started`, `tool_completed`, `tool_result_exported` e `tool_error`. Inicialização do Google tag antes da hidratação. | Tipos, build e testes do transporte; validação visual/DebugView ainda pendente |
| GA-01 / GA-04 | Contato retornava `sent=1` mesmo com erro de rede, rejeição do provedor ou ausência de configuração | Erro explícito de entrega e mensagem PT/EN/ES. Removido log com nome, e-mail e mensagem. | Execução isolada da rota real com provedor simulado, sem enviar mensagens |
| GA-02 | Banners próprios recebiam UTMs de campanha | Remove UTMs de destinos internos relativos, domínio principal, www e domínio configurado; preserva parâmetros funcionais e âncoras. Destinos externos mantêm atribuição. | Testes de links internos e externos |
| GA-02 / SEO-10 | Calculadora sobrescrevia toda a query; redirect legado descartava query | Preserva UTMs, IDs de clique, parâmetros externos, âncora e estado de navegação; redirect mantém parâmetros repetidos. | Testes nos três idiomas e execução isolada da rota real |
| SEO-02 / SEO-11 / SEO-14 | Sitemap/hreflang usavam status do job de tradução; páginas públicas/listagens usavam campos localizados do documento publicado | Critério compartilhado de disponibilidade por título, slug, publicação e `localOnly`. Mantidos noindex e datas reais. | Testes da função e da geração real do sitemap com CMS simulado |
| SEO-03 / SEO-12 / SEO-14 | Seletor buscava apenas artigos; outras páginas reaproveitavam slug português | Resolve artigos, páginas, ferramentas e categorias pelo ID do documento. Sem tradução disponível, retorna à home do idioma escolhido. | Testes de slugs PT/EN/ES, ausência de tradução e conteúdo local |
| SEO-03 / SEO-12 | Ferramentas estáticas apontavam para slug português de artigo em EN/ES | Resolve o link relacionado no idioma de destino; omite o CTA quando a tradução não existe. | Tipos e build; destino depende do CMS no ambiente publicado |
| SEO-06 / SEO-07 / SEO-14 | Alternates não verificavam noindex; páginas/categorias não tinham alternates; preview de artigo não tinha noindex | Hreflang de versões disponíveis e indexáveis, sem fallback de idioma; categorias vazias excluídas dos alternates; preview de artigo com noindex; descrições de categoria localizadas. | Testes de alternates, categorias vazias, tipos e build |

Arquivos principais: `src/lib/analytics.ts`, `src/lib/adCreatives.ts`, `src/lib/raid.ts`, `src/lib/contentAvailability.ts`, `src/lib/contentAlternates.ts`, `src/lib/localizedPath.ts`, `src/components/tools/NasRaidCalculatorClient.tsx`, `src/components/GoogleTracking.tsx`, `src/components/ContactForm.tsx`, `src/app/sitemap.ts`, rotas de conteúdo, ferramentas, contato e idioma.

O redirecionamento NAS/RAID já existia e foi preservado. A URL preferida continua curta: `/pt/calculadora-nas-raid`, `/en/nas-raid-calculator` e `/es/calculadora-nas-raid`. O código usa o redirecionamento permanente 308 do Next.js. Não foi criado um destino novo nem redirecionamento genérico de 404 para a home.

`translationStatus` é atualizado pelo job de tradução. As correções não publicam rascunhos: as consultas do sitemap continuam exigindo `_status=published`, e o preview continua separado. O critério adotado corresponde ao conteúdo localizado que as listagens públicas já disponibilizam, inclusive quando o estado do job está ausente ou desatualizado.

## Eventos NAS/RAID

| Evento | Gatilho | Parâmetros |
|---|---|---|
| `tool_view` | Montagem da calculadora, uma vez por montagem (protegida contra repetição de efeito em Strict Mode) | `tool_id=nas-raid`, `locale`, `category=homelab` |
| `tool_started` | Primeira alteração válida de discos, tamanho ou nível por montagem | `tool_id`, `locale` |
| `tool_completed` | Resultado válido após interação, com 600 ms de estabilização; configuração consecutiva idêntica não repete | `tool_id`, `locale` |
| `tool_result_exported` | Cópia do resumo concluída | `tool_id`, `locale`, `format=clipboard` |
| `tool_error` | Falha na cópia | `tool_id`, `locale`, `error_category=clipboard` |

Nenhuma entrada, capacidade calculada ou texto copiado é enviado nesses eventos. Resultado inicial automático não conta como conclusão. A instrumentação de conclusão foi aplicada ao NAS/RAID; as demais ferramentas ainda precisam de gatilhos específicos validados, sem contar qualquer clique como conclusão.

Quando `NEXT_PUBLIC_GTM_ID` está configurado, o código publica eventos no dataLayer: o container precisa ter gatilhos de evento personalizado e uma tag GA4 para encaminhá-los. Quando apenas `NEXT_PUBLIC_GA4_ID` está configurado, usa `gtag('event', ...)`. Os IDs públicos são incorporados no build. Nenhuma configuração de consentimento foi substituída ou concedida automaticamente.

Depois do deploy, validar em Tag Assistant/DebugView: uma visita sem interação, uma alteração válida, várias mudanças rápidas, cópia bem-sucedida e cópia bloqueada. Conferir consentimento e a quantidade de page_views na configuração real. Só então marcar `tool_completed` como evento principal, se for o objetivo adotado. Não marcar `form_submit` como entrega confirmada: o evento nativo de tentativa e a aceitação pelo provedor de e-mail são coisas distintas. O honeypot conserva a resposta neutra contra spam e não produz evento de conversão.

Referência do transporte: [documentação oficial de eventos GA4](https://developers.google.com/analytics/devguides/collection/ga4/events). Referência de campos e fallback: [localização no Payload](https://payloadcms.com/docs/configuration/localization).

## Verificações

- `npm.cmd run typecheck`: passou.
- `node --experimental-strip-types --test --test-reporter=spec tests/*.test.mjs`: 45 testes passaram, zero falhas.
- `npm.cmd run build`: compilação de produção, tipos e geração de páginas verificados.
- `git diff --check`: sem erros de whitespace.
- Testes novos: `tests/contact.test.mjs`, `tests/seo-analytics.test.mjs`, `tests/seo-routes.test.mjs`.
- Auditoria HTTP reutilizável: `node scripts/audit_public_seo.mjs --base https://pratiguide.com --limit 18 --output tmp/seo-audit.json`. Para validar o deploy em staging, trocar `--base`. O script não valida renderização visual, reciprocidade completa ou todos os links internos.

## Itens pendentes e exclusões preservadas

| Referência | Estado e dependência |
|---|---|
| SEO-01 | Causa da queda não determinada. Necessários exportação diária GSC por página/consulta/país/dispositivo, datas reais de deploy e logs CDN/servidor. |
| GA-01 | Código corrigido parcialmente; faltam configuração/verificação no container real, DebugView, consentimento, deduplicação de page_views e eventos principais. |
| GA-02 | Falhas de UTMs e perda de query corrigidas; concentração histórica de Direct ainda requer GA4 e referenciadores. |
| GA-03 | Automação não confirmada. Nenhum bloqueio por país ou filtro permanente foi criado. |
| SEO-02 / SEO-04 | As 119 + 2 URLs exigem exportação individual do GSC. Correções técnicas não provam indexação nem substituem revisão editorial. |
| SEO-03 | Corrigidas fontes de links errados identificadas no código. As 17 URLs reportadas precisam ser exportadas para classificar cada 404. |
| SEO-05 | CTR, títulos e intenção precisam de consulta × página com amostra adequada. Nenhuma reescrita editorial indiscriminada. |
| SEO-06 | Canonicals existentes preservados; canonical legado NAS alinhado. As 25 alternativas precisam de inspeção do canonical escolhido pelo Google. |
| SEO-07 | Busca e exclusões intencionais mantidas; preview corrigido. As 11 URLs reportadas continuam pendentes de inventário. |
| SEO-08 | Robots mantém bloqueio de `/admin` e `/api`, sem bloqueio geral de conteúdo público. As 3 URLs exigem identificação; nenhuma regra foi removida sem evidência. |
| SEO-09 / SEO-10 | Redirect NAS testado; os 4 casos do GSC precisam de exportação e verificação individual. |
| SEO-11 | Sitemap alinhado à disponibilidade pública. Diferença 1.229 × 1.167 não classificada como erro; ainda falta reconciliação com cobertura datada do GSC. |
| SEO-12 | Links localizados corrigidos e amostra pública registrada. Falta crawl completo de links internos/órfãos e investigação dos dados de links do GSC. |
| SEO-13 | Build validado; Lighthouse mobile/desktop e dados CWV de campo não medidos. Nenhuma alegação de aprovação CWV. |
| SEO-14 | Correções locais e testes PT/EN/ES concluídos; ainda validar HTML e navegação no staging com o CMS real após publicar a versão. URLs explícitas por idioma continuam acessíveis. |
| GA-04 | Falha de feedback do contato corrigida. Engajamento e qualidade da audiência dependem dos relatórios e acompanhamento posterior. |

## Aplicação e rollback

Alterações permanecem locais, sem commit ou push. Revisar o diff e publicar pelo fluxo normal do projeto; validar primeiro contra um CMS de staging, sem reutilizar um banco de produção para testes de escrita. Nenhuma migração é necessária para estas correções.

Para rollback depois de versionar, reverter apenas o commit destas correções e publicar novamente. Não usar restauração global da árvore: há trabalho de IndexNow e outros arquivos do usuário fora deste escopo. Após deploy ou rollback, conferir a política de cache da CDN e repetir a auditoria HTTP.
