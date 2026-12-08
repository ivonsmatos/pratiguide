# Rotina de bom dia e boa noite 100% local, sem assistente de voz na nuvem

**Resposta direta:** Você não precisa de Alexa, Google Assistente nem de microfones na nuvem para ter rotinas de **bom dia** e **boa noite** confortáveis em casa. Usando o **Home Assistant local** com gatilhos físicos confiáveis (um **botão sem fio Zigbee** na cabeceira da cama, o **duplo clique no interruptor** da parede, o **sensor de abertura da porta** ou o **horário do despertador do celular**), você aciona em milissegundos cenas completas de iluminação progressiva, abertura de cortinas, desligamento geral da casa e checagem de portas abertas, continuando 100% funcional mesmo se a internet cair.

## O essencial em quatro pontos

1. **Botão físico ou duplo clique vence comando de voz no quarto:** falar em voz alta "boa noite" quando alguém já está dormindo ao lado (ou esperar a nuvem responder "desculpe, não entendi") é incômodo; apertar um botão silencioso na cabeceira funciona em menos de 0,2 segundo no escuro.
2. **A rotina de boa noite economiza energia e evita esquecimentos reais:** um único toque desliga todas as luzes da casa, apaga TV e tomadas desnecessárias, reduz a luz do banheiro para modo noturno suave (10% quente) e avisa se o portão da garagem ou alguma janela ficou aberta.
3. **A rotina de bom dia deve respeitar sua manhã, não te acordar com clarão:** rampa suave de luz quente (transição de 10 a 20 minutos) ou abertura parcial da persiana, cafeteira/chaleira pronta e silêncio nos dias de folga evitam o clássico ódio familiar contra a automação.
4. **Tudo roda dentro da rede local (Zigbee/Matter/Thread):** zero atraso, zero dependência de servidores de terceiros e zero áudio gravado fora da sua casa.

## Por que tirar bom dia e boa noite da nuvem melhora a convivência em casa

Quem adota [Automação sem nuvem](/pt/automacao-sem-nuvem-por-que-sua-casa-nao-precisa-depender-da-internet) e monta um [Home Assistant Server em mini PC](/pt/home-assistant-server-em-mini-pc-instalacao-local-do-zero) percebe rapidamente que as rotinas mais amadas por toda a família não são luzes coloridas de festa, mas sim o **ato de dormir sem precisar levantar para checar a casa inteira** e o **acordar sem sustos**.

Com assistentes de voz na nuvem, três irritações aparecem toda semana:

- **Sussurrar no escuro não funciona bem** quando o parceiro ou uma criança pequena já dormiu.
- **Se a internet oscilar de madrugada**, o comando falha justamente na hora em que você só queria apagar a luz do corredor e dormir.
- **Falsos acionamentos por horários fixos:** ligar todas as luzes às 7h00 em ponto sem checar se é domingo, feriado ou férias gera brigas na primeira semana.

## Melhores gatilhos locais para acionar Bom Dia e Boa Noite

| Gatilho local | Melhor uso | Custo aproximado no Brasil | Por que funciona tão bem |
| :--- | :--- | :--- | :--- |
| **Botão sem fio Zigbee na cabeceira** (1 clique / 2 cliques / segurar) | **Boa noite** (segurar 1s) e abajur (1 clique) | R$ 40 a R$ 80 | Silencioso, bateria dura 1 a 2 anos, colado com fita dupla-face ao alcance da mão no escuro |
| **Duplo clique no interruptor inteligente da parede** | **Boa noite** ao entrar no quarto ou **Bom dia** ao sair | R$ 0 extra (se já usa interruptor Zigbee/Matter com suporte a multi-clique) | Zero aparelho extra na decoração; intuitivo para qualquer morador |
| **Sensor de despertar do celular (Companion App)** | **Bom dia** automático sincronizado com seu alarme real | R$ 0 (nativo no app do Home Assistant Android/iOS) | Se você mudar o alarme de 6h30 para 8h00 no feriado, a rotina muda automaticamente junto! |
| **Sensor de pressão/carregamento na cabeceira** (celular plugado no carregador após 22h) | **Boa noite** automático sem apertar nada | R$ 0 (usando entidade de bateria carregando no app local) | Natural para quem sempre coloca o celular para carregar somente na hora de dormir |
| **Sensor de presença + janela de horário** | **Bom dia** suave quando a primeira pessoa entra na cozinha entre 6h e 9h | R$ 50 a R$ 110 | Não dispara enquanto todo mundo ainda está na cama no sábado |

## Desenhando a rotina de Boa Noite perfeita (passo a passo)

### Passo 1: Escolha um gatilho intencional (sem acionamento acidental)

Para a rotina de boa noite, prefira um gesto deliberado para não apagar a casa inteira por esbarrão: **pressionar e segurar** o botão Zigbee da cabeceira (ou **duplo clique**). Reserve o clique simples do mesmo botão apenas para ligar/desligar o abajur do seu lado da cama.

### Passo 2: Defina a sequência de ações em 4 blocos claros

No Home Assistant, crie um script reutilizável `script.rotina_boa_noite` (assim você pode dispará-lo pelo botão da cabeceira, pelo painel ou pelo celular) com estas ações:

1. **Desligamento geral com exceções seguras:** desliga o grupo `light.todas_as_luzes_internas` (ou todas as áreas exceto o quarto), desliga TV da sala, caixas de som e tomadas não essenciais (cafeteira, escritório, aquecedor). Nunca inclua geladeira, roteador, homelab nem luz de segurança do quintal nesse grupo!
2. **Modo noturno suave no corredor e banheiro:** ativa um ajudante `input_boolean.modo_noturno = on`. Enquanto esse modo estiver ativo (até o Bom Dia), os [sensores de presença ou movimento](/pt/sensor-de-presenca-ou-de-movimento-automacao-de-luz-que-nao-irrita) do corredor e do banheiro acendem a luz apenas em **10% de brilho com tom quente (2200 K a 2700 K)** por 2 minutos, evitando cegar quem levanta de madrugada.
3. **Conforto do quarto:** fecha as [cortinas automatizadas](/pt/cortinas-e-persianas-automatizadas-motores-trilhos-e-integracao-local), ajusta o [ar-condicionado pelo infravermelho local](/pt/ar-condicionado-antigo-no-home-assistant-com-infravermelho-local) para o modo sono (23 °C ou 24 °C, display apagado e ventilação silenciosa) e desliga o abajur suavemente com transição de 15 segundos (`transition: 15`) para você se ajeitar antes do breu total.
4. **Checklist silencioso de segurança:** verifica todos os [sensores de porta e janela](/pt/sensor-de-porta-e-janela-7-automacoes-uteis-alem-do-alarme) e o [sensor de estado do portão da garagem](/pt/automacao-do-portao-e-da-garagem-com-confirmacao-de-estado-aberto). Se tudo estiver fechado, não faz barulho nenhum; se alguma porta ou o portão estiver aberto, pisca suavemente o abajur duas vezes e envia notificação imediata no celular dizendo exatamente qual ponto ficou aberto.

## Desenhando a rotina de Bom Dia sem irritar quem ainda quer dormir

O maior erro nas rotinas de bom dia é acender a luz principal do teto em 100% às 6h30. A regra de ouro de SXO doméstico é: **o Bom Dia deve ajudar quem levantou, nunca punir quem ainda está descansando**.

### Como estruturar o Bom Dia em 2 estágios

- **Estágio 1: Despertar gentil no quarto (opcional, vinculado ao alarme ou dias úteis):**
  - Integre o calendário de dias úteis (**Workday integration**, nativo no Home Assistant com feriados do Brasil: `country: BR`!) para nunca disparar em feriados ou fins de semana, e adicione condição `input_boolean.modo_ferias == off` (usando o mesmo ajudante do nosso guia de [Modo férias local](/pt/modo-ferias-simule-presenca-com-luzes-sons-e-rotinas-variaveis)).
  - 15 minutos antes do horário de acordar, inicie uma **rampa suave de luz quente** no abajur (de 1% até 40% ao longo de 15 minutos) ou abra a persiana apenas 30% para deixar luz natural entrar sem choque.
- **Estágio 2: Casa acordando (gatilho quando alguém sai do quarto ou entra na cozinha entre 5h30 e 10h00):**
  - Desliga o `input_boolean.modo_noturno` (devolvendo brilho normal aos sensores do corredor e banheiro).
  - Abre as cortinas da sala e cozinha.
  - Liga a luz sob o armário da cozinha (se ainda estiver escuro pela posição do sol `sun.sun == below_horizon`).
  - Desliga o ar-condicionado do quarto (somente se não houver mais ninguém dormindo no quarto!).
  - Liga a tomada inteligente da cafeteira elétrica (se você já deixou água e pó preparados na noite anterior) ou envia um resumo discreto no celular com previsão de chuva para a saída.

## E se você quiser comando de voz 100% local no futuro?

Se ainda assim você gostar de falar "boa noite" sem depender da nuvem da Amazon ou do Google, o Home Assistant possui hoje o ecossistema **Assist** (com satélites de voz locais como o **Home Assistant Voice Preview Edition** ou placas ESP32-S3 com ESPHome + **Whisper** e **Piper** rodando no seu próprio mini PC). Ainda assim, mesmo quem instala Assist local quase sempre mantém o **botão Zigbee na cabeceira** como favorito para a hora de dormir pelo silêncio absoluto.

## 5 erros comuns que fazem a família desligar suas rotinas

1. **Usar horário fixo sem checar feriados (`workday`) ou presença em casa:** ninguém perdoa a cortina abrindo às 6h30 num feriado nacional.
2. **Esquecer o caso de duas pessoas com horários diferentes:** se uma pessoa acorda às 6h e a outra às 8h, coloque o Bom Dia do quarto em um abajur individual ou dispare o Bom Dia da casa apenas pelo sensor da cozinha/sala.
3. **Misturar aparelhos críticos no "Desligar Tudo":** sempre use um grupo explícito de entidades desligáveis em vez de mandar `switch.turn_off` para todas as tomadas da casa (senão você desliga o roteador, o filtro do aquário ou a geladeira!).
4. **Luz de transição brusca à noite:** sempre use `transition` de 3 a 15 segundos ao apagar o quarto e brilho reduzido (10%) no modo noturno.
5. **Não testar o que acontece se a internet cair:** desconecte o cabo WAN do roteador por 10 minutos e aperte seu botão de Boa Noite. Se tudo apagar em menos de 1 segundo, sua automação é 100% local de verdade.

## Perguntas frequentes

### Qual botão Zigbee barato funciona bem na cabeceira da cama?

Botões como **Aqara Wireless Mini Switch**, **IKEA RODRET / SOMRIG**, **Sonoff SNZB-01P** e botões **Tuya Zigbee de 1 a 4 teclas** pareiam direto no Zigbee2MQTT ou ZHA sem hub proprietário. Os modelos de 1 botão com suporte a clique simples, duplo clique e segurar já resolvem abajur + boa noite + emergência em uma peça pequena.

### Consigo fazer a rotina de boa noite usando o interruptor comum que já tenho na parede?

Se você instalar um **módulo relé inteligente Zigbee/Matter atrás do interruptor físico** (como modelos Sonoff ZBMINI-L2, Shelly ou Aqara) ou trocar por um interruptor inteligente compatível com eventos de ação, consegue manter o uso manual normal e ainda disparar automações no Home Assistant.

### Como evitar que o sensor de movimento do corredor acenda a luz forte quando eu levanto de madrugada?

Crie o ajudante `input_boolean.modo_noturno` ligado pela rotina de Boa Noite e desligado pela rotina de Bom Dia. Na automação do corredor/banheiro, use o bloco **Escolher (Choose)**: se `modo_noturno` estiver ligado, acende com `brightness_pct: 10` e `kelvin: 2200`; se estiver desligado, acende normal em `80%` a `100%`.

### O alarme do celular (Next Alarm) funciona tanto no Android quanto no iPhone?

No **Android**, o aplicativo oficial do Home Assistant expõe nativamente o sensor `sensor.celular_next_alarm` com a hora exata do próximo despertador local! No **iPhone (iOS)**, a Apple não libera o despertador diretamente para apps de terceiros, mas você resolve em 1 minuto criando uma **Automação Pessoal no app Atalhos (Shortcuts)** da Apple: *"Quando meu alarme for parado -> Executar serviço `script.rotina_bom_dia` no Home Assistant"*.

### Posso rodar essas rotinas se tiver apenas lâmpadas Wi-Fi locais sem Zigbee?

Sim, desde que sejam lâmpadas ou tomadas que aceitem controle local no Home Assistant (como **Matter**, **ESPHome**, **Tasmota**, **Shelly** ou **LocalTuya/TP-Link Kasa local**). Veja quais dispositivos funcionam sem depender da nuvem em [Lâmpadas inteligentes que funcionam mesmo se a internet cair](/pt/lampadas-inteligentes-que-funcionam-mesmo-se-a-internet-cair).

## Fontes consultadas

- [Home Assistant Official Documentation: Workday Integration (Feriados Nacionais)](https://www.home-assistant.io/integrations/workday/)
- [Home Assistant Official Documentation: Companion App Sensors (Next Alarm and Charging)](https://companion.home-assistant.io/docs/core/sensors/)
- [Home Assistant Official Documentation: Local Voice Control (Assist, Whisper and Piper)](https://www.home-assistant.io/voice_control/)

## Próximo passo

Compare botões sem fio, relés e sensores locais compatíveis no nosso [Comparador de Dispositivos Zigbee](/pt/ferramentas/comparador-zigbee) e combine suas rotinas diárias com [Sensor de presença ou de movimento: automação de luz que não irrita](/pt/sensor-de-presenca-ou-de-movimento-automacao-de-luz-que-nao-irrita).
