# Dashboard da casa no tablet: painel simples para a família inteira usar

**Resposta direta:** O segredo de um bom dashboard no tablet de parede (usando **Home Assistant** + **Fully Kiosk Browser** no Android ou **Acesso Guiado** no iPad) é **esconder 90% dos dados técnicos que só você gosta de olhar** e deixar na primeira tela apenas o que a família realmente usa em 3 segundos: **4 a 6 botões grandes de cenas** (Boa Noite, Sair de Casa, Modo Cinema), **luzes e ar-condicionado dos cômodos principais**, **estado das portas/portão**, **câmera da entrada** e **previsão do tempo**. Um painel limpo com modo quiosque, carregamento inteligente da bateria (entre 20% e 80%) e zero rolagem infinita vira o controle central favorito da casa.

## O essencial em quatro pontos

1. **Regra da visita de 5 segundos:** se uma visita ou seu pai olharem para o tablet na parede da sala e precisarem perguntar "onde apaga a luz da cozinha?", o painel está complexo demais; use a visualização nativa **Sections** do Home Assistant com botões grandes e rótulos óbvios em português.
2. **Crie um usuário dedicado só para o tablet (sem acesso de administrador):** assim ninguém altera automações ou apaga cartões sem querer, e você pode esconder completamente a barra lateral e o menu de Configurações.
3. **Não deixe a bateria do tablet estufar na parede:** tablets ligados na tomada 24 horas por dia a 100% de carga incham a bateria em 12 a 24 meses; use uma **tomada inteligente Zigbee/Matter** automatizada pelo Home Assistant para ligar o carregador em 25% e desligar em 80% (ou ative o limite nativo de 80% em tablets Samsung/Lenovo).
4. **Tela acordando por presença economiza energia e evita brilho chato à noite:** com o **Fully Kiosk Browser** (usando a câmera frontal localmente) ou um sensor Zigbee no corredor, a tela acende automaticamente quando alguém se aproxima e apaga sozinha depois de 1 minuto.

## Por que a maioria dos dashboards lindos da internet falha no dia a dia

Quem monta o [Home Assistant Server em mini PC](/pt/home-assistant-server-em-mini-pc-instalacao-local-do-zero) e vê capturas de tela na internet cheias de gráficos de CPU, consumo de memória do Proxmox, velocidade de download do roteador e 40 sensores de temperatura costuma replicar isso no tablet da sala. Em uma semana, **ninguém na família encosta no tablet**.

Um painel familiar precisa seguir princípios de usabilidade doméstica real:

- **Zero rolagem na tela principal:** tudo o que se usa todo dia precisa caber em uma única tela de 10 polegadas na orientação paisagem.
- **Botões grandes e toque único:** luzes e cenas devem ligar/desligar com **um toque direto**, deixando ajuste fino de brilho ou cor para toque longo (hold).
- **Cores que comunicam estado imediatamente:** aceso/aberto chama atenção (âmbar ou azul vivo); apagado/fechado fica discreto e calmo, sem poluição visual.
- **Informações técnicas ficam em outra aba (só para o seu celular):** saúde de discos, logs de Zigbee e gráficos do homelab pertencem ao seu painel de administrador, nunca à parede da sala!

## Escolhendo o tablet certo sem gastar fortuna

| Opção de tablet | Custo aproximado no Brasil | Melhor app de quiosque | Pontos fortes | Ponto de atenção |
| :--- | :--- | :--- | :--- | :--- |
| **Samsung Galaxy Tab A9 / A8 / A7 usado** (Android) | R$ 550 a R$ 950 | **Fully Kiosk Browser** | Modo nativo **"Proteger bateria" (trava carga em 80%!)**, tela boa, Android completo e integração fácil no HA | Verifique se a versão de Android é 10 ou superior para rodar o frontend moderno do HA sem engasgos |
| **Lenovo Tab M9 / M10** (Android) | R$ 550 a R$ 900 | **Fully Kiosk Browser** | Muitos modelos têm **Modo de Proteção da Bateria** nativo para uso contínuo na tomada | Prefira versão com pelo menos 3 GB ou 4 GB de RAM para fluidez com câmeras |
| **Amazon Fire HD 8 / HD 10** (importado/usado) | R$ 400 a R$ 800 | **Fully Kiosk Browser (versão Fire OS)** | Muito barato e robusto para parede | Exige instalar APK do Fully Kiosk manualmente e desativar anúncios da tela de bloqueio |
| **iPad antigo reaproveitado** (iPadOS 15+) | R$ 0 (se já tem parado) | **App Home Assistant + Acesso Guiado (Guided Access)** | Tela excelente, toque muito fluido | Não tem recursos avançados de câmera-acorda-tela do Fully Kiosk; exige tomada inteligente para ciclar a bateria |

## Arquitetura da tela ideal: os 4 blocos que funcionam para toda família

Use o layout moderno **Seções (Sections)** do próprio Home Assistant (nativo, responsivo, arrasta-e-solta, sem precisar escrever CSS complexo!). Divida a tela em 3 ou 4 colunas limpas:

1. **Coluna 1 (Resumo vivo + Cenas principais):** relógio grande, previsão do tempo local, temperatura interna/externa e 4 botões grandes de cenas (**Bom Dia**, **Boa Noite**, **Modo Cinema**, **Modo Férias**, reaproveitando as rotinas de [Rotina de bom dia e boa noite 100% local](/pt/rotina-de-bom-dia-e-boa-noite-100-local-sem-assistente-de-voz-na-nuvem) e [Modo férias local](/pt/modo-ferias-simule-presenca-com-luzes-sons-e-rotinas-variaveis)).
2. **Coluna 2 (Controles por cômodo, Luzes e Clima):** cartões compactos (`Tile Card`) para **Sala**, **Cozinha**, **Corredor**, **Quintal** e o controle rápido de temperatura do [ar-condicionado local](/pt/ar-condicionado-antigo-no-home-assistant-com-infravermelho-local) e [cortinas automatizadas](/pt/cortinas-e-persianas-automatizadas-motores-trilhos-e-integracao-local).
3. **Coluna 3 (Segurança e Avisos que só aparecem quando importa!):** cartões condicionais (`Conditional Card`) que só ficam em destaque vermelho quando algo está fora do normal: **Portão da garagem aberto**, **Janela da cozinha aberta**, **Vazamento de água detectado** ou **Máquina de lavar terminou**!
4. **Coluna 4 ou aba secundária (Câmera da entrada e Calendário familiar):** miniatura ao vivo (WebRTC/go2rtc de baixíssima latência) da [campainha com vídeo local](/pt/campainha-com-video-local-ver-quem-tocou-sem-mandar-imagem-para-a-nuvem) ou câmera da garagem, mais os compromissos do dia da família.

## Passo a passo: colocando o tablet na parede do jeito certo

### Passo 1: Crie o usuário restrito `Tablet Sala` e o painel exclusivo

No Home Assistant:

1. Vá em **Configurações > Pessoas > Usuários > Adicionar Usuário**. Crie o usuário `tablet_sala` com **Administrador DESLIGADO** e **Somente login local ATIVADO** (impede acesso externo por essa conta).
2. Em **Configurações > Painéis > Adicionar Painel**, crie um painel novo chamado **Casa** usando o layout **Seções (Sections)** e defina-o como painel padrão no perfil do tablet.
3. Instale opcionalmente o componente leve **Kiosk Mode** (via HACS) para ocultar a barra superior e o menu lateral apenas para o usuário `tablet_sala`.

### Passo 2: Instale e configure o Fully Kiosk Browser (no Android)

1. Instale o **Fully Kiosk Browser** no tablet Android e aponte a **Start URL** para o IP local fixo do seu Home Assistant (`http://192.168.1.50:8123/lovelace-casa/0`).
2. Faça login com o usuário `tablet_sala` marcando **Manter conectado**.
3. Nas configurações do Fully Kiosk, ative:
   - **Keep Screen On** com **Screen Off Timer** de 60 a 120 segundos (apaga a tela quando ninguém está olhando).
   - **Motion Detection (Visual)** usando a câmera frontal localmente para acender a tela assim que alguém chega perto (ou integre o Fully Kiosk oficialmente no Home Assistant para acordar a tela via sensor de presença Zigbee e ler o nível de bateria!).
   - **Auto Reload on Network Reconnect** (se o roteador reiniciar de madrugada, o painel recarrega sozinho).

### Passo 3: Proteja a bateria contra estufamento (obrigatório!)

Deixar um tablet moderno grudado em um carregador 24 horas por dia a 100% acelera drasticamente a degradação química da bateria de lítio e pode estufar a tela. Resolva com uma destas duas proteções:

- **Proteção nativa do fabricante (Samsung / Lenovo):** ative **Configurações > Bateria > Proteção da bateria (Máxima / 80%)**. O próprio sistema corta o carregamento em 80% e alimenta a placa direto pela energia externa.
- **Automação com tomada inteligente (qualquer tablet ou iPad):** ligue o carregador em uma tomada inteligente Zigbee/Matter e crie uma automação simples lendo o sensor de bateria do tablet (via app Home Assistant ou integração Fully Kiosk):
  - Se `sensor.tablet_sala_battery <= 25%` -> liga a tomada do carregador.
  - Se `sensor.tablet_sala_battery >= 80%` -> desliga a tomada do carregador.

### Passo 4: Fixação limpa e segura na parede

- **Altura ergonômica:** instale o centro da tela entre **1,40 m e 1,50 m do chão** (confortável para adultos e acessível para crianças maiores), longe de sol direto na tela (que esquenta o aparelho e gera reflexo).
- **Cabo discreto em 90 graus:** use um **cabo USB-C em ângulo de 90° (ou fita flat)** combinado com um suporte de parede impresso em 3D, suporte magnético forte ou moldura específica para o modelo do tablet, permitindo retirar o tablet da parede facilmente se precisar de manutenção.
- **Esconda a fonte com segurança:** nunca embuta uma fonte USB barata sem ventilação fechada dentro de caixa 4x2 com fios 127V/220V soltos! Use uma tomada dedicada atrás de um móvel próximo, canaleta discreta pintada na cor da parede ou módulo USB embutido certificado pelo Inmetro instalado por eletricista.

## Perguntas frequentes

### Um tablet de parede gasta muita energia elétrica ligado o mês todo?

Muito pouco! Com a tela apagando sozinha quando não há movimento (ficando acesa apenas 1 a 2 horas somadas por dia), um tablet de 10 polegadas consome em média **2 W a 4 W**, o que representa cerca de **R$ 1,50 a R$ 3,00 por mês** na conta de luz.

### Posso usar um tablet velho (Android 7 ou 8) que está parado na gaveta?

Depende do navegador (WebView). O frontend moderno do Home Assistant exige versões relativamente recentes do Chrome/Android System WebView (em geral Android 9/10+ ou iPadOS 15+). Se o tablet for muito antigo e não atualizar o WebView, cartões novos podem ficar em branco; nesse caso, vale testar o **WallPanel** ou um painel leve em HTML antes de investir em suporte de parede.

### Como evitar que crianças ou visitas baguncem as configurações do tablet?

No Android, o **Fully Kiosk Browser** possui o modo **Kiosk Mode** protegido por PIN (bloqueia botão Home, notificações e saída do app). No iPad, ative **Ajustes > Acessibilidade > Acesso Guiado (Guided Access)** com senha, travando o aparelho exclusivamente dentro do app do Home Assistant.

### O tablet precisa ficar na mesma rede local do Home Assistant?

Sim! Deixe-o conectado ao seu Wi-Fi local (ou na VLAN de controle confiável, como explicamos em [Casa conectada segura](/pt/casa-conectada-segura-senhas-padrao-atualizacoes-e-rede-de-visitas)) acessando o IP local do mini PC. Assim o dashboard continua 100% funcional mesmo se a internet da rua cair.

### Consigo fazer o tablet mostrar a câmera da campainha em tela cheia automaticamente quando alguém toca?

Sim! Usando a integração oficial do **Fully Kiosk Browser** no Home Assistant (ou o componente **Browser Mod**), você cria uma automação simples: quando o botão da campainha for pressionado, o Home Assistant acorda a tela do tablet, navega automaticamente para a aba da câmera da entrada em tela cheia por 45 segundos e depois volta para a tela principal da casa!

## Fontes consultadas

- [Home Assistant Official Documentation: Dashboards and Sections View](https://www.home-assistant.io/dashboards/)
- [Home Assistant Official Documentation: Fully Kiosk Browser Integration](https://www.home-assistant.io/integrations/fully_kiosk/)
- [Apple Support: Usar o Acesso Guiado no iPad](https://support.apple.com/pt-br/111795)

## Próximo passo

Proteja toda a rede onde seu tablet e sensores operam conferindo [Casa conectada segura: senhas padrão, atualizações e rede de visitas](/pt/casa-conectada-segura-senhas-padrao-atualizacoes-e-rede-de-visitas) e complemente com [Campainha com vídeo local: ver quem tocou sem mandar imagem para a nuvem](/pt/campainha-com-video-local-ver-quem-tocou-sem-mandar-imagem-para-a-nuvem).
