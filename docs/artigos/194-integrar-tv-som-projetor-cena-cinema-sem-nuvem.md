# Integrar TV, som e projetor em uma cena de cinema sem nuvem

**Resposta direta:** Você consegue criar uma cena "Modo Cinema" 100% local no Home Assistant que apaga ou dimeriza as luzes da sala, fecha a cortina motorizada, liga a TV ou o projetor, seleciona a entrada HDMI certa e aciona o receiver ou soundbar com um único toque em um botão físico Zigbee, sem depender de servidores na nuvem nem de controles remotos perdidos no sofá. O segredo para essa automação nunca falhar é combinar controle de rede local (IP/HDMI-CEC) para equipamentos modernos, um emissor infravermelho local (Broadlink ou ESPHome) para projetores e aparelhos antigos e um plug com medição de energia para saber com 100% de certeza se um aparelho antigo está realmente ligado ou desligado antes de enviar o comando Power.

## Pontos-chave

1. **O botão `Power` de infravermelho é o maior vilão da cena de cinema:** controles IR comuns usam o mesmo sinal para ligar e desligar (toggle); se a TV já estava ligada e a cena manda `Power` de novo, ela apaga no meio do filme.
2. **Combine HDMI-CEC, controle por IP local e sensores de potência:** prefira comandos discretos (`Power On` separado de `Power Off`) via rede local (LG webOS, Android TV/Apple TV, Denon/Marantz/Yamaha/Sonos) e use uma tomada inteligente medindo Watts nos aparelhos que só aceitam IR.
3. **Respeite a ordem e os tempos de espera (delays):** projetores e receivers precisam de 3 a 8 segundos após ligar antes de aceitar mudança de entrada HDMI, e projetores de lâmpada exigem tempo de resfriamento (nunca corte a energia na tomada antes da ventoinha parar!).
4. **A iluminação certa faz metade da mágica do cinema:** em vez de apagar 100% da sala no escuro total, deixe um abajur ou fita LED atrás da TV/tela em 5% a 10% quente (bias lighting), reduzindo cansaço ocular e facilitando levantar para buscar água.
5. **Acionamento simples para toda a família:** coloque um botão físico Zigbee colado embaixo da mesinha de centro ou na lateral do sofá (1 clique = Modo Cinema, 2 cliques = Pausa/Luz baixa, segurar = Encerrar Cinema e restaurar a sala).

## Por que automações de sala de TV costumam falhar (e como resolver de vez)

Quem tenta automatizar TV, receiver e projetor pela primeira vez quase sempre cai em três frustrações clássicas:

* **Dessincronização de ligado/desligado:** alguém já ligou a TV pelo controle normal; ao apertar "Modo Cinema", o infravermelho manda o código `Power` e desliga a TV enquanto baixa a cortina e apaga a luz.
* **Conflito de HDMI-CEC:** você liga o Apple TV ou Fire TV, ele liga a TV via CEC, o Home Assistant manda trocar a entrada HDMI 1 segundo depois e o receiver volta para outra entrada sozinho.
* **Dependência da nuvem:** emissores IR baratos presos ao app Tuya/Smart Life demoram 3 a 8 segundos para reagir ou param de funcionar quando a internet oscila.

A solução definitiva é arquitetar a cena no Home Assistant pensando em **estado real conhecido** (stateful) e **comunicação 100% local**.

## Os 3 caminhos de controle local para TV, soundbar, receiver e projetor

Antes de comprar qualquer adaptador, identifique qual método de controle local cada aparelho da sua sala aceita:

| Equipamento | Melhor controle 100% local | Plano B confiável (se for antigo) |
| :--- | :--- | :--- |
| **Smart TV (LG webOS, Sony Bravia, Samsung local, Android TV / Google TV)** | Integração nativa local por IP no Home Assistant (comandos discretos `turn_on`, `turn_off`, `select_source`) | Emissor IR local + tomada medindo Watts para saber se está ligada |
| **Apple TV / Nvidia Shield / Kodi / Jellyfin** | Integração nativa local (sabe exatamente quando está `playing`, `paused` ou `idle`!) | Controle via HDMI-CEC pela TV |
| **Receiver AV (Denon, Marantz, Yamaha, Onkyo, Pioneer)** | Integração nativa local via rede (controle exato de volume em dB, zona e entrada HDMI) | Emissor IR local (Broadlink RM4 Mini / ESPHome) |
| **Soundbar (Sonos, modelos com HDMI eARC)** | Controlada automaticamente pela TV via **HDMI eARC / CEC** (menos um aparelho para gerenciar!) | Emissor IR local com códigos discretos se disponíveis |
| **Projetor (Epson, BenQ, Optoma, XGIMI)** | Porta de rede (PJLink / ESC/VP21), RS-232 via ESPHome ou integração Android TV local | Emissor IR local + tomada inteligente **sempre ligada** usada apenas como medidor de Watts! |
| **Tela de projeção elétrica / Cortina** | Módulo relé local Zigbee/ESPHome ou motor de cortina local | Controle RF 433 MHz clonado via Broadlink RM4 Pro (local!) |

**Atenção crítica com projetores de lâmpada (halógena/UHP):** **jamais** desligue um projetor cortando a energia da tomada inteligente! Projetores de lâmpada precisam rodar a ventoinha interna por 60 a 120 segundos após o comando de desligar para resfriar o bulbo sem estourar a lâmpada. Use a tomada inteligente no projetor **apenas para ler o consumo em Watts** (e trave o relé dela sempre ligado no software!), enviando o desligamento sempre por IR, IP/PJLink ou controle remoto.

## O truque do sensor de potência para acabar com o bug do IR

Se sua TV ou projetor antigo só aceita infravermelho (explicamos a base do IR local no guia de [ar-condicionado antigo no Home Assistant com infravermelho local](/pt/ar-condicionado-antigo-no-home-assistant-com-infravermelho-local)), veja como transformar um aparelho "burro" em um dispositivo com estado 100% confiável:

1. Plugue o aparelho em uma tomada Zigbee ou Wi-Fi local com medição de energia (ESPHome / Tasmota / Zigbee2MQTT).
2. Meça o consumo em standby e ligado:
   * **Standby:** geralmente `0,5 W a 3 W`
   * **Ligado:** TV LED consome `45 W a 140 W`; projetor consome `150 W a 280 W`; soundbar ligada consome `12 W a 40 W`.
3. Crie um **Sensor Binário Template** no Home Assistant: `Projetor Ligado = consumo > 25 W`.
4. Na automação "Modo Cinema", coloque uma condição simples antes de mandar o sinal IR `Power`: **só envie o comando IR se `Projetor Ligado` for `off`!**

Com isso, se o projetor já estiver ligado, a cena pula o `Power`, não apaga nada por engano e apenas fecha a cortina, ajusta as luzes e seleciona a entrada certa.

## Desenhando a experiência perfeita: as 3 cenas essenciais

Em vez de criar apenas um botão "Ligar tudo", monte um trio que cobre a noite inteira com naturalidade:

### 1. Cena "Iniciar Cinema" (1 clique no botão do sofá)
* **Pausa a iluminação circadiana** na sala (para o [sistema de iluminação circadiana](/pt/iluminacao-circadiana-em-casa-luz-que-acompanha-o-horario-do-dia) não reacender o teto no meio do filme!).
* **Fecha a cortina** ou desce a tela de projeção motorizada.
* **Reduz a luz principal** do teto em uma transição suave de 5 segundos até `0%` e acende a fita LED atrás da TV (ou abajur lateral) em `8%` branco quente (`2200 K`).
* **Liga a TV/projetor e o som** (somente se ainda estiverem desligados), aguarda 4 segundos e seleciona a entrada HDMI do player (Apple TV, Shield ou Jellyfin).

### 2. Automação "Pausa Inteligente" (opcional e viciante!)
Se você usa Apple TV, Nvidia Shield, Plex ou Jellyfin integrados localmente no Home Assistant:
* Quando o filme entra em estado **`paused`** (e o Modo Cinema está ativo após o pôr do sol), o abajur lateral sobe suavemente para **`25%`** para você levantar até a cozinha ou banheiro sem tropeçar.
* Assim que você aperta **`play`** de volta, o abajur desce suavemente para **`8%`** em 3 segundos!

### 3. Cena "Encerrar Cinema" (segurar botão do sofá por 2 segundos)
* Acende uma luz quente suave na sala (`35%` em `2700 K`) **antes** de desligar a tela, para ninguém ficar no breu total.
* Envia comando de desligar para o player, receiver/soundbar e TV/projetor (lembrando que muitos projetores pedem **2 cliques** no IR `Power` com intervalo de 1,5 segundo para confirmar o desligamento!).
* Sobe a tela de projeção motorizada (se houver) e desativa a pausa da iluminação circadiana.

## Exemplo prático de script local no Home Assistant (YAML)

```yaml
alias: "Sala - Iniciar Modo Cinema Local"
mode: single
sequence:
  # 1. Pausa automacao de luz circadiana da sala (se usada)
  - service: switch.turn_off
    target:
      entity_id: switch.adaptive_lighting_sala
    continue_on_error: true

  # 2. Fecha cortina ou desce tela de projecao
  - service: cover.close_cover
    target:
      entity_id: cover.cortina_sala
    continue_on_error: true

  # 3. Transicao suave de luz (apaga teto, liga luz indireta suave)
  - service: light.turn_off
    target:
      entity_id: light.teto_sala
    data:
      transition: 4
  - service: light.turn_on
    target:
      entity_id: light.fita_led_tv
    data:
      brightness_pct: 8
      kelvin: 2200
      transition: 4

  # 4. Liga projetor apenas se consumo indicar que esta desligado
  - if:
      - condition: numeric_state
        entity_id: sensor.tomada_projetor_power
        below: 25
    then:
      - service: remote.send_command
        target:
          entity_id: remote.broadlink_sala
        data:
          device: projetor_sala
          command: power
      - delay: "00:00:06"

  # 5. Liga receiver via rede local e seleciona HDMI do player
  - service: media_player.turn_on
    target:
      entity_id: media_player.receiver_sala
  - delay: "00:00:02"
  - service: media_player.select_source
    target:
      entity_id: media_player.receiver_sala
    data:
      source: "Apple TV"
```

## Onde posicionar o emissor IR para nunca falhar o comando

O infravermelho funciona como uma lanterna invisível: precisa enxergar o receptor frontal do projetor ou da TV (diretamente ou por reflexão em parede clara).

* **Broadlink RM4 Mini / RM4 Pro:** excelente alcance em 360 graus e integração **100% local** no Home Assistant (basta usar o app Broadlink apenas uma vez para colocar no Wi-Fi, **sem concluir o cadastro de nuvem** ou bloqueando a saída dele para a internet na sua [VLAN IoT](/pt/vlans-em-casa-sem-complicar-separar-iot-visitas-e-computadores), e depois adicionar via integração oficial Broadlink no Home Assistant).
* **Posicionamento para projetor no teto:** coloque o emissor IR na estante frontal ou mesa de centro apontando para cima/frente, ou use um mini emissor **ESPHome (ESP32/ESP8266 + LED IR)** colado discretamente perto do teto com alimentação USB.
* **Sempre grave e teste comandos no escuro e no claro:** luz solar direta batendo no receptor do aparelho pode atrapalhar sinais IR fracos; fechar a cortina **antes** ou posicionar o emissor mais próximo resolve.

## Botões físicos: o segredo para a família usar de verdade

Ninguém quer pegar o celular, desbloquear a tela, abrir um aplicativo e procurar um botão pequeno só para assistir a uma série. Para o Modo Cinema virar hábito da casa inteira:

* Use um **botão sem fio Zigbee** de 1 ou 4 teclas (como IKEA Rodret/Styrbar, Aqara Mini Switch ou Sonoff SNZB-01P) fixado com fita removível na lateral da mesa de centro ou do braço do sofá (perfeito inclusive para [automação em casa alugada sem furar parede](/pt/casa-alugada-automacao-sem-furar-parede-e-sem-perder-o-caucao)).
* Crie um rótulo minimalista ou padrão fácil de lembrar: **1 toque = Cinema**, **2 toques = Luz de intervalo**, **segurar = Desligar tudo**.
* Se você usa [lâmpadas inteligentes que funcionam sem internet](/pt/lampadas-inteligentes-que-funcionam-mesmo-se-a-internet-cair) e um bom [coordenador Zigbee](/pt/coordenador-zigbee-como-escolher-e-posicionar-para-a-rede-nao-falhar), o tempo de resposta entre apertar o botão e a luz começar a baixar fica abaixo de 200 milissegundos.

## Perguntas frequentes (FAQ)

### Preciso de internet ativa para a cena de cinema funcionar?

Não para a automação em si (luzes, cortina, projetor, receiver, IR local e até filmes hospedados localmente no seu servidor Jellyfin/Plex funcionam 100% offline!). Claro que serviços de streaming como Netflix ou YouTube precisam de internet para baixar o vídeo, mas todo o controle da sala continua rodando instantaneamente na sua rede local.

### Como evitar briga entre HDMI-CEC e o Home Assistant?

Regra prática: **escolha apenas um "maestro"**. Se sua sala é simples (TV + Soundbar eARC + Apple TV), o HDMI-CEC nativo já liga e ajusta o volume da soundbar sozinho, então deixe o Home Assistant cuidar apenas de luzes, cortina e ligar o player principal. Se você tem projetor + receiver + 3 videogames/players, **desative o HDMI-CEC** nos players secundários e deixe o Home Assistant comandar cada aparelho via IP/IR em sequência previsível.

### Funciona em apartamento alugado com projetor portátil e cortina comum?

Perfeitamente! Você pode usar um motor de cortina "clip-on" encaixado direto no varão ou trilho existente (sem furar nada), duas lâmpadas Zigbee ou uma fita LED atrás da parede de projeção, um Broadlink RM4 Mini apoiado no rack e um botão Zigbee fixado com fita removível Command 3M.

### Como fazer a pausa automática sem a luz acender a cada trailer no menu?

Na automação da "Pausa Inteligente", adicione duas condições simples: (1) a cena **Modo Cinema precisa estar ativa** (`input_boolean.modo_cinema = on`) e (2) o estado anterior do player precisa ter sido `playing` por pelo menos **2 minutos** (ou filtre pelo atributo de duração do vídeo) para não acender a luz enquanto você navega escolhendo o filme!

## Fontes

* [Home Assistant Official Documentation: Broadlink Local IR/RF Integration](https://www.home-assistant.io/integrations/broadlink/) (Home Assistant)
* [Home Assistant Official Documentation: Media Player, Apple TV and LG webOS Integrations](https://www.home-assistant.io/integrations/#media-player) (Home Assistant)
* [ESPHome Official Documentation: Remote Transmitter (Infrared Control)](https://esphome.io/components/remote_transmitter.html) (ESPHome / Open Home Foundation)
* [HDMI Forum: Consumer Electronics Control (HDMI-CEC) and eARC Technical Overview](https://www.hdmi.org/spec21sub/enhancedaudioreturnchannel) (HDMI Licensing Administrator)
