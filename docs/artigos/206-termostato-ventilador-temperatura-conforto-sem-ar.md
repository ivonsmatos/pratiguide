# Termostato e ventilador por temperatura: conforto sem ar ligado o dia inteiro

**Resposta direta:** Você consegue reduzir em 30% a 60% o consumo de energia do ar-condicionado sem passar calor montando um termostato local inteligente no Home Assistant que combina sensores baratos de temperatura e umidade Zigbee, ventilador de teto ou coluna e controle do ar-condicionado por infravermelho local em uma estratégia de dois estágios: enquanto o quarto ou escritório está entre 24 °C e 27 °C, a automação liga automaticamente apenas o ventilador (que consome 45 W a 70 W, cerca de 15x menos que um ar-condicionado!) e só aciona o ar-condicionado quando a temperatura ou o calor abafado realmente passa do limite configurado, desligando tudo automaticamente se uma janela abrir ou o cômodo ficar vazio.

## Pontos-chave

1. **Ventilador resfria PESSOAS, não o cômodo:** deixar o ventilador ligado em um quarto vazio desperdiça energia e até esquenta levemente o ar pelo calor do motor; a regra de ouro da automação é vincular sempre **temperatura + presença no cômodo**.
2. **Estratégia em dois estágios corta a conta de luz sem sofrimento:** um ventilador de 60 W rodando 8 horas consome `0,48 kWh` (~R$ 0,45); um ar-condicionado de 1.000 W rodando o mesmo tempo consome `6 a 8 kWh` (~R$ 6 a R$ 8). Usar o ventilador na faixa intermediária (24,5 °C a 27 °C) e o ar apenas no pico de calor (ou em modo ventilação + 25 °C à noite) traz enorme economia.
3. **Use histerese (margem entre ligar e desligar) para evitar efeito "pisca-pisca":** nunca configure "liga em 25 °C e desliga em 24,9 °C"; deixe uma banda morta de **1,0 °C a 1,5 °C** (ex.: liga em `25,5 °C`, desliga em `24,0 °C`) para preservar motores e evitar barulho irritante ligando e desligando toda hora.
4. **Onde você coloca o sensor Zigbee define se a automação presta ou irrita:** nunca cole o termômetro em parede que pega sol, em cima do computador/TV ou na frente do jato do ar-condicionado; posicione na altura do peito (1,2 m a 1,5 m), na sombra e longe de fontes de calor.
5. **Conforto térmico depende também da umidade relativa (não só dos graus):** 26 °C com 45% de umidade é super agradável com ventilador; 26 °C com 80% de umidade parece sufocante porque o suor não evapora, e nesse cenário o modo **Desumidificar (Dry)** do ar-condicionado resolve gastando menos do que gelar a 19 °C!

## Por que o ar-condicionado fica ligado à toa em quase toda casa

Na rotina de quem trabalha em home office ou dorme no verão brasileiro, quase todo mundo comete dois desperdícios invisíveis:

* **Ligar o ar-condicionado às 11h da manhã e esquecer ligado até 19h** mesmo depois que choveu à tarde e a temperatura externa caiu para 23 °C.
* **Colocar o ar em 18 °C para gelar rápido e dormir embaixo de edredom pesado**, quando manter **24 °C a 25 °C combinados com ventilador na velocidade mínima** entrega exatamente a mesma sensação térmica de 21 °C a 22 °C gastando uma fração da energia (cada 1 °C a mais no ajuste do ar-condicionado reduz em média 5% a 8% o consumo do compressor!).

Com sensores locais baratos (R$ 40 a R$ 70 cada) e o Home Assistant rodando offline, você transforma qualquer ventilador comum e qualquer ar-condicionado antigo em um sistema climático inteligente de dois estágios.

## O hardware certo para funcionar 100% local (sem nuvem)

Você precisa de apenas 3 peças simples que funcionam mesmo se a internet cair:

| Função | Hardware local recomendado | Como integra no Home Assistant |
| :--- | :--- | :--- |
| **Medir temperatura e umidade do cômodo** | Sensor Zigbee (Aqara WSDCGQ11LM, Sonoff SNZB-02P ou Xiaomi LYWSD03MMC com firmware Zigbee) | Zigbee2MQTT ou ZHA (bateria dura 1 a 2 anos!) |
| **Controlar ventilador de coluna ou mesa** | **Tomada inteligente Zigbee/ESPHome (10 A)** (se o ventilador tem botão mecânico que volta ligado ao energizar) **OU** emissor IR local (se o ventilador tem controle remoto!) | `switch.ventilador_escritorio` ou `remote.broadlink` |
| **Controlar ventilador de teto** | Módulo relé local Zigbee/Wi-Fi (ESPHome/Sonoff iFan04) ou emissor RF 433 MHz/IR local | `fan.teto_quarto` |
| **Controlar ar-condicionado comum/Inverter** | Emissor infravermelho local (Broadlink RM4 Mini ou ESPHome) com **SmartIR** | `climate.ar_quarto` (veja [ar-condicionado antigo com IR local](/pt/ar-condicionado-antigo-no-home-assistant-com-infravermelho-local)) |
| **Bônus anti-desperdício** | Sensor de porta/janela Zigbee + sensor de presença/movimento | Desliga ar se janela abrir > 2 min ou se cômodo ficar vazio! |

**Teste obrigatório de 5 segundos no ventilador antes de comprar tomada inteligente:** ligue seu ventilador de coluna/mesa no botão normal dele, puxe o plugue da tomada e recoloque na tomada. Se ele **voltar a girar sozinho**, funciona perfeitamente com tomada inteligente! Se ele tiver botão eletrônico digital (touch/controle remoto) e voltar desligado em standby, controle-o via **emissor IR local** em vez de cortar a energia da tomada.

## Como funciona o Termostato Genérico (`Generic Thermostat`) nativo no Home Assistant

Você não precisa escrever 10 automações manuais cheias de `if/else` para controlar um ventilador por temperatura! O Home Assistant já tem uma integração oficial 100% local chamada **Generic Thermostat** (Termostato Genérico), disponível inclusive pela interface visual em **Configurações > Dispositivos e Serviços > Helpers > Criar Helper > Termostato Genérico**:

* **Sensor de temperatura:** `sensor.temp_escritorio`
* **Interruptor (Atuador):** `switch.ventilador_escritorio`
* **Modo:** **`Ar-condicionado / Resfriamento (AC mode = true)`** (importante! Se deixar em modo aquecedor, ele liga o ventilador no frio e desliga no calor!)
* **Tolerância a frio (`cold_tolerance`):** `0.7` °C (desliga o ventilador quando cair 0,7 °C abaixo do alvo)
* **Tolerância a quente (`hot_tolerance`):** `0.5` °C (liga quando subir 0,5 °C acima do alvo)
* **Duração mínima do ciclo (`min_cycle_duration`):** `00:10:00` (10 minutos, para evitar ficar ligando e desligando a cada 30 segundos se alguém abrir a porta!)

Com isso, o ventilador ganha um cartão bonito de termostato no painel da casa (onde qualquer pessoa gira a temperatura desejada para `25 °C`) e mantém o conforto sozinho!

## A estratégia dos 3 degraus de conforto (economia real de verão)

Combine o Termostato Genérico do ventilador com o ar-condicionado e o sensor de presença/janela nesta escada inteligente:

1. **Degrau 1 (Abaixo de 24,5 °C):** ventilador desligado e ar-condicionado desligado. Se a temperatura externa estiver mais fria que a interna (ex.: noite de 21 °C fora e 26 °C dentro), o Home Assistant pode até mandar um aviso no celular: *"Está 21 °C lá fora! Abra a janela para resfriar a sala de graça"*. Confira também como combinar com [sensor de qualidade do ar e quando ventilar](/pt/sensor-de-qualidade-do-ar-em-casa-co2-umidade-e-quando-ventilar).
2. **Degrau 2 (Entre 24,5 °C e 27,5 °C com alguém no cômodo):** liga **apenas o ventilador** (~60 W). Consumo quase irrisório e conforto excelente para trabalhar ou descansar!
3. **Degrau 3 (Acima de 27,5 °C OU sensação térmica abafada com umidade > 70% e janela fechada):** liga o **ar-condicionado em `25 °C`** (ou modo `Dry` se umidade > 75% e temperatura moderada) + **mantém o ventilador na velocidade mínima** para circular o ar frio homogeneamente pelo ambiente! Quando a temperatura cair abaixo de `25 °C` à noite (ou após a hora de dormir configurada), desliga o ar-condicionado e passa a madrugada só com o ventilador suave!

## Exemplo prático de automação de presença + janela aberta (YAML local)

Esta automação complementa o Termostato Genérico garantindo que **ventilador e ar nunca fiquem desperdiçando energia** em sala vazia ou com janela aberta:

```yaml
alias: "Escritorio - Controle Climatico com Presenca e Janela"
mode: single
trigger:
  - platform: state
    entity_id: binary_sensor.presenca_escritorio
    to: "off"
    for: "00:15:00"
    id: vazio
  - platform: state
    entity_id: binary_sensor.janela_escritorio
    to: "on"
    for: "00:02:00"
    id: janela_aberta
  - platform: numeric_state
    entity_id: sensor.temp_escritorio
    above: 27.5
    for: "00:05:00"
    id: calor_forte
action:
  - choose:
      - conditions:
          - condition: trigger
            id: vazio
        sequence:
          - service: climate.turn_off
            target:
              entity_id:
                - climate.termostato_ventilador_escritorio
                - climate.ar_escritorio
      - conditions:
          - condition: trigger
            id: janela_aberta
        sequence:
          - service: climate.turn_off
            target:
              entity_id: climate.ar_escritorio
      - conditions:
          - condition: trigger
            id: calor_forte
          - condition: state
            entity_id: binary_sensor.presenca_escritorio
            state: "on"
          - condition: state
            entity_id: binary_sensor.janela_escritorio
            state: "off"
        sequence:
          - service: climate.set_hvac_mode
            target:
              entity_id: climate.ar_escritorio
            data:
              hvac_mode: cool
          - service: climate.set_temperature
            target:
              entity_id: climate.ar_escritorio
            data:
              temperature: 25
```

## O truque do quarto à noite: "Resfriar -> Desligar Ar -> Manter Ventilador"

Na maioria das cidades brasileiras, o quarto fica quente entre 21h e 00h (calor acumulado nas paredes durante a tarde), mas entre 02h e 06h a temperatura cai naturalmente. Manter o ar-condicionado ligado a noite toda até 07h faz você acordar com garganta seca e conta de luz alta.

Experimente esta rotina de sono no Home Assistant:
* **22h00 (ou ao deitar):** se o quarto estiver acima de `26 °C`, liga o ar-condicionado em **`24 °C`** por 2 horas para retirar o calor e a umidade do colchão e das paredes.
* **00h30 (ou quando o termômetro baixar de `23,5 °C`):** desliga o ar-condicionado automaticamente e liga o **ventilador silencioso na velocidade 1**.
* **Se o quarto voltar a esquentar acima de `26,5 °C` de madrugada:** o ar religa automaticamente em modo silencioso por mais 1 hora até refrescar novamente!

Para que o ar-condicionado renda o máximo consumindo o mínimo, nunca esqueça a limpeza mensal dos filtros (veja [geladeira, ar-condicionado e coifa: limpeza que reduz consumo](/pt/geladeira-ar-condicionado-e-coifa-limpeza-que-reduz-consumo-e-quebra)) e confira quanto o aparelho consome de verdade usando [tomadas ou medidores de energia](/pt/tomadas-com-medicao-de-energia-descubra-o-vilao-da-conta-de-luz).

## 4 erros comuns que estragam automação de temperatura

* **Esquecer o sensor de presença:** sem presença (ou sem limitar ao horário de uso), o ventilador fica rodando das 13h às 18h em um quarto completamente vazio. Veja como acertar em [sensor de presença ou de movimento: automação que não irrita](/pt/sensor-de-presenca-ou-de-movimento-automacao-de-luz-que-nao-irrita).
* **Colocar o termômetro perto da janela ou do teto:** o ar quente sobe para o teto (pode marcar 3 °C a mais que na altura da cama/mesa!), enganando o termostato. Meça na altura onde você realmente sente o calor (1,0 m a 1,5 m).
* **Conflitar com controle manual:** se alguém pegou o controle e desligou o ar porque está com frio, respeite a escolha (não crie um gatilho "a cada 5 minutos force o ar a ligar se > 27 °C"; use gatilho de transição `numeric_state` cruzando o limite!).
* **Esquecer de isolar frestas da janela/porta:** se a janela deixa vento quente entrar mesmo fechada, o ar trabalha dobrado; revise [janela que não fecha ou deixa vento entrar](/pt/janela-que-nao-fecha-ou-deixa-vento-entrar-vedacao-e-ajuste-de).

## Perguntas frequentes (FAQ)

### Usar ventilador junto com o ar-condicionado realmente economiza energia?

Sim! Segundo estudos de conforto térmico (como a norma ASHRAE 55 e orientações de eficiência energética do Procel/Eletrobras), o movimento suave do ar gerado por um ventilador (consumindo apenas ~40 W a 60 W) reduz a sensação térmica na pele em **2 °C a 3 °C**. Isso permite ajustar o ar-condicionado para **25 °C ou 26 °C** em vez de 21 °C ou 22 °C, reduzindo o trabalho do compressor em 20% a 35% com o mesmo conforto!

### Preciso de ar-condicionado com Wi-Fi integrado para fazer essa automação?

Não. Quase qualquer ar-condicionado split ou de janela que tenha controle remoto infravermelho comum pode ser controlado 100% localmente usando um emissor IR simples (como Broadlink RM4 Mini ou ESPHome) integrado via **SmartIR** no Home Assistant.

### E se a minha casa tiver sensação térmica alta por causa da umidade, mas o termômetro marcar só 25 °C?

No Home Assistant, você pode usar a integração **Thermal Comfort** (via HACS) ou um template simples de **Índice de Calor (Heat Index / Ponto de Orvalho)** que combina o sensor de temperatura + umidade relativa em um único sensor de "sensação térmica real". Assim você aciona o modo **Dry (Desumidificar)** do ar-condicionado automaticamente quando a umidade passar de 72% no verão!

### Ventilador de coluna com controle remoto funciona no Generic Thermostat?

Sim! Basta criar um **`Template Switch`** no Home Assistant que envia o sinal IR de ligar/desligar (ou melhor ainda, combinado com uma tomada medidora de Watts para saber se está realmente ligado, exatamente como explicamos para [alertas e sensores com tomada medidora](/pt/geladeira-maquina-de-lavar-e-fim-de-ciclo-alertas-uteis-com-tomada)) e conectar esse switch no Generic Thermostat.

## Fontes

* [Home Assistant Official Documentation: Generic Thermostat Integration](https://www.home-assistant.io/integrations/generic_thermostat/) (Home Assistant)
* [PROCEL / Eletrobras: Guia de Eficiência Energética e Uso Racional de Ar-Condicionado e Ventiladores](https://www.procelinfo.com.br/) (PROCEL / Brasil)
* [ASHRAE Standard 55: Thermal Environmental Conditions for Human Occupancy (Elevated Air Speed Comfort)](https://www.ashrae.org/technical-resources/bookstore/standard-55-thermal-environmental-conditions-for-human-occupancy) (ASHRAE)
* [U.S. Department of Energy: Fans for Cooling and Thermostat Energy Savings](https://www.energy.gov/energysaver/fans-cooling) (U.S. DOE)
