# Extensões do navegador: as úteis, as espiãs e como auditar as suas

**Resposta direta:** Extensões de navegador têm acesso privilegiado a quase tudo o que você faz na web (páginas abertas, cookies de sessão, textos digitados e histórico), por isso a melhor regra de segurança é o minimalismo radical: mantenha apenas 3 a 5 extensões essenciais de código aberto ou fabricantes de reputação impecável (como seu gerenciador de senhas e um bloqueador de anúncios/rastreadores confiável como uBlock Origin), desinstale imediatamente "caçadores de cupons", "baixadores de vídeo" aleatórios, "VPNs grátis" e extensões de PDF desconhecidas, e restrinja a permissão de leitura do site para "Ao clicar" sempre que a extensão não precisar rodar em todas as abas.

## Pontos-chave

1. Quando você instala uma extensão com permissão *"Ler e alterar todos os seus dados em todos os sites"*, ela tecnicamente consegue enxergar suas contas bancárias abertas, seus e-mails, seus cookies logados e o que você digita nos formulários.
2. Mesmo extensões que nasceram honestas podem virar espiãs da noite para o dia: um golpe frequente na Chrome Web Store é comprar extensões populares abandonadas pelo criador original e empurrar uma atualização silenciosa que injeta anúncios, sequestra links de afiliados ou rouba cookies.
3. "VPN grátis" em forma de extensão de navegador quase nunca oferece privacidade real: muitas coletam seu histórico inteiro de navegação para vender dados ou usam sua conexão doméstica como nó de saída para tráfego de terceiros.
4. No Chrome, Edge e Brave, você pode restringir qualquer extensão para funcionar **somente quando você clicar no ícone** ou apenas em sites específicos, bloqueando o acesso dela ao seu banco e ao seu e-mail.
5. Fazer uma auditoria de 5 minutos nas extensões do navegador a cada 6 meses fecha uma das portas de invasão mais ignoradas em computadores pessoais e de trabalho.

## Por que uma extensão aparentemente inofensiva pode ser mais perigosa que um site suspeito

Sites comuns na internet vivem presos dentro da "caixa de areia" (*sandbox*) do navegador: uma loja aberta na aba 1 não consegue ler o seu Gmail na aba 2 nem o seu internet banking na aba 3.

As **extensões de navegador** quebram propositalmente essa barreira para entregar recursos extras. Quando uma extensão pede permissão ampla para *"ler e alterar todos os seus dados nos sites que você visita"*, ela passa a enxergar o conteúdo renderizado de **todas as abas**, podendo ler tokens de sessão, alterar links de compras, substituir endereços de carteiras ou capturar dados preenchidos em formulários, tudo isso passando despercebido pelo antivírus porque está rodando dentro do próprio Chrome ou Edge legítimo!

## As extensões realmente úteis (lista enxuta e confiável)

Menos é mais. Para a grande maioria das pessoas, um navegador rápido e seguro precisa de no máximo 2 a 4 extensões:

| Categoria | Exemplos com ótima reputação | Por que vale manter | Cuidado de configuração |
| --- | --- | --- | --- |
| **Gerenciador de senhas** | Bitwarden, 1Password, KeePassXC-Browser, Proton Pass | Preenche senhas só no domínio legítimo (protege contra phishing!) e evita senhas salvas soltas no navegador | Mantenha bloqueio automático por tempo e confirme que é a extensão oficial do fabricante |
| **Bloqueador de anúncios e rastreadores** | **uBlock Origin** (Firefox) ou **uBlock Origin Lite** (Chrome/Edge Manifest V3) | Bloqueia anúncios maliciosos (*malvertising* no topo do Google que levam a golpes de banco/Gov.br!), pop-ups e scripts rastreadores | Evite clones com nomes parecidos ("uBlock Plus", "AdBlock Pro Free") |
| **Contêineres / Privacidade (opcional)** | Multi-Account Containers (oficial da Mozilla no Firefox) | Isola cookies de trabalho, bancos e redes sociais em abas separadas | Funciona nativamente sem enviar dados para terceiros |
| **Ferramenta específica de trabalho** | Ex.: leitor RSS, corretor ortográfico conhecido, extensão oficial de um serviço que você paga | Apenas se você usa toda semana | Configure o acesso a sites para **"Ao clicar"** ou somente nos domínios de trabalho |

Para montar uma base sólida de senhas antes de instalar qualquer outra coisa, confira [gerenciador de senhas para a família](/pt/gerenciador-de-senhas-para-a-familia-comece-sem-travar-ninguem).

## Os 6 tipos de extensões mais campeãs de espionagem e golpes

Se você reconhecer qualquer item abaixo na sua lista de extensões, **remova hoje mesmo**:

1. **Extensões de "VPN grátis ilimitada":** manter servidores VPN no mundo inteiro custa caro. Quando uma extensão oferece VPN ilimitada de graça sem modelo pago transparente, o produto é o seu histórico de navegação, a injeção de anúncios ou o aluguel da sua banda residencial como proxy para estranhos.
2. **"Baixadores de vídeo / áudio do YouTube, Instagram e TikTok" aleatórios:** é uma das categorias mais infestadas de extensões clonadas que pedem acesso a *todos os sites* só para baixar um vídeo, e em seguida sequestram cliques ou redirecionam buscas.
3. **Buscadores automáticos de cupons e comparadores de preço desconhecidos:** para "testar cupons", essas extensões leem literalmente tudo o que você vê em lojas, seu carrinho de compras, suas buscas e muitas vezes sobreescrevem cookies de afiliados silenciosamente ou vendem perfis de consumo.
4. **Conversores de PDF / "Ver quem visitou meu perfil" / "Mudar cor do WhatsApp":** promessas de recursos impossíveis (como ver quem visitou seu perfil no Instagram ou WhatsApp) são iscas clássicas para roubar cookies da sua sessão logada.
5. **Extensões de "Nova Aba" (papéis de parede, clima, relógio, jogos rápidos):** muitas trocam seu mecanismo de busca padrão por motores cheios de anúncios fraudulentos e rastreiam cada pesquisa digitada na barra de endereços.
6. **Múltiplos bloqueadores de anúncios empilhados:** instalar três bloqueadores diferentes ao mesmo tempo deixa o navegador lento, quebra sites e aumenta o risco de um deles ser um clone comercial que vende listas de exceção ou coleta telemetria. Use apenas **um** bloqueador de código aberto confiável.

## Como auditar suas extensões em 5 minutos (passo a passo)

Abra a página de gerenciamento de extensões do seu navegador agora mesmo:

* **Google Chrome:** digite `chrome://extensions` na barra de endereços.
* **Microsoft Edge:** digite `edge://extensions`.
* **Brave:** digite `brave://extensions`.
* **Mozilla Firefox:** digite `about:addons` e clique em **Extensões**.

Agora aplique este pente-fino em cada cartão que aparecer:

1. **Teste dos 30 dias:** você usou essa extensão no último mês? Se a resposta for "nem lembrava que isso estava aqui", clique em **Remover** imediatamente.
2. **Clique em "Detalhes" e olhe as permissões:** pergunte se faz sentido lógico. Por que um "leitor de modo escuro" ou "contador de palavras" precisa de acesso irrestrito aos seus bancos e ao seu e-mail?
3. **Trave o "Acesso a sites" (Chrome/Edge/Brave):** dentro de **Detalhes -> Acesso a sites**, troque **"Em todos os sites"** para **"Ao clicar"** (a extensão fica 100% cega até você clicar no ícone dela naquela aba!) ou **"Em sites específicos"** (ex.: liberar um corretor só no Google Docs). Deixe "Em todos os sites" **exclusivamente** no seu gerenciador de senhas e no seu bloqueador de anúncios confiável.
4. **Desative "Permitir em modo anônimo":** deixe a janela anônima limpa de extensões (exceto, opcionalmente, o gerenciador de senhas ou bloqueador) para ter um ambiente neutro quando precisar acessar sites bancários ou testar problemas.
5. **Verifique o desenvolvedor na loja oficial:** clique no link "Ver na Chrome Web Store" / "Add-ons for Firefox" e cheque: o desenvolvedor é o site oficial da marca? Tem política de privacidade clara? Há avaliações recentes de usuários reclamando de *"começou a abrir propagandas do nada depois da última atualização"*? Esse é o sinal número 1 de extensão vendida para terceiros maliciosos!

## Dica bônus de ouro: use um Perfil Separado (sem extensões) para bancos e trabalho

Uma das melhores práticas de segurança em computador doméstico (especialmente se você trabalha em home office, veja [trabalho remoto seguro em casa](/pt/trabalho-remoto-seguro-em-casa-vpn-da-empresa-wi-fi-e-tela-bloqueada)) é criar **dois perfis separados** no navegador (ou usar dois navegadores diferentes):

* **Perfil 1 (Uso diário / navegação geral):** com seu bloqueador de anúncios, gerenciador de senhas e eventuais extensões úteis de leitura.
* **Perfil 2 (Bancos, Gov.br, Imposto de Renda e Corretoras):** **zero extensões extras** (no máximo o gerenciador de senhas), zero histórico misturado e sessão limpa. Mesmo que alguma extensão do Perfil 1 vire maliciosa amanhã, ela não tem acesso nenhum aos cookies e abas do Perfil 2.

Combine esse hábito com sua revisão anual em [limpeza digital de fim de ano](/pt/limpeza-digital-de-fim-de-ano-contas-antigas-apps-e-permissoes) e com a proteção extra de [chaves de segurança físicas](/pt/chaves-de-seguranca-fisicas-yubikey-e-similares-para-quem-vale-a-pena).

## Perguntas frequentes (FAQ)

### Extensões da Chrome Web Store oficial são todas seguras porque o Google aprova?

Não. O Google faz checagens automáticas e remove milhares de extensões maliciosas todos os anos, mas extensões espiãs frequentemente passam na revisão inicial comportando-se bem e só ativam o código malicioso semanas depois ou após serem compradas por novos donos. Estar na loja oficial é o mínimo necessário, nunca garantia de segurança.

### Por que o uBlock Origin clássico foi desativado no Google Chrome?

Porque o Google encerrou o suporte ao antigo padrão de extensões **Manifest V2** no Chrome em favor do **Manifest V3**, que limita como bloqueadores interceptam requisições de rede. No Chrome/Edge atuais, a alternativa oficial do mesmo criador é o **uBlock Origin Lite** (código aberto e sem coleta de dados). Quem deseja o uBlock Origin completo com todos os filtros avançados continua com suporte total no **Mozilla Firefox**.

### Se eu remover uma extensão espiã, minha conta já fica automaticamente segura?

Remover a extensão estanca o vazamento na hora, mas se você suspeita que instalou uma extensão realmente maliciosa (por exemplo, um falso "baixador" ou extensão que abria abas estranhas sozinha), **encerre todas as sessões ativas** nas suas contas críticas (e-mail, redes sociais, bancos), limpe os cookies do navegador e troque as senhas que você digitou enquanto a extensão estava ativa.

### Extensões no navegador do celular também oferecem esse risco?

A maioria dos navegadores móveis padrão (Chrome no Android/iOS e Safari básico) limita ou bloqueia extensões tradicionais, mas navegadores como **Firefox para Android**, **Safari no iOS/iPadOS** e **Edge mobile** já suportam extensões. Aplique exatamente a mesma regra de minimalismo neles: instale apenas o essencial (bloqueador confiável e integração oficial do cofre de senhas).

## Fontes

* [Google Chrome Security: Extension Permissions and Site Access Controls](https://support.google.com/chrome_webstore/answer/2664769) (Google)
* [Mozilla Support: Tips for Assessing the Safety of a Firefox Extension](https://support.mozilla.org/en-US/kb/tips-assessing-safety-extension) (Mozilla)
* [CERT.br / NIC.br: Cartilha de Segurança para Internet (Navegadores e Extensões)](https://cartilha.cert.br/) (CERT.br / NIC.br)
* [uBlock Origin Official Project Repository and Manifest V3 Documentation](https://github.com/gorhill/uBlock) (Raymond Hill / uBlock Origin)
