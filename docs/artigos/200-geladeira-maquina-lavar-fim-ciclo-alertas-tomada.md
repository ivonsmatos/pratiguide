# Geladeira, máquina de lavar e fim de ciclo: alertas úteis com tomada medidora

**Resposta direta:** Você não precisa comprar uma máquina de lavar ou geladeira "smart" de R$ 4.000 com Wi-Fi proprietário para receber alertas úteis no celular ou na caixa de som da casa: uma única tomada inteligente com medição de energia (Watts) rodando localmente no Home Assistant descobre exatamente quando a máquina de lavar ou a lava-louças terminou o ciclo (para a roupa não ficar mofando horas no tambor!) e avisa imediatamente se a geladeira ou o freezer ficou sem energia ou travou com o compressor ligado sem parar. O segredo para zero alarmes falsos é escolher uma tomada dimensionada com folga para a corrente do aparelho (16 A ou 20 A com pino grosso quando exigido), travar o relé da tomada da geladeira sempre ligado para ninguém desligá-la por acidente e usar uma janela de tempo (debounce de 3 a 5 minutos) abaixo do limite de Watts antes de disparar o aviso.

## Pontos-chave

1. **Segurança elétrica vem antes de qualquer automação:** máquina de lavar com água quente, lava-louças e secadora podem puxar perto de 10 A a 18 A; use **exclusivamente** tomadas inteligentes certificadas para **16 A ou 20 A reais** (jamais adaptador "T"/benjamim nem plug frágil de 10 A em eletrodoméstico de alta potência!).
2. **Na geladeira e no freezer, a tomada serve para MEDIR, nunca para desligar:** configure o firmware/integração para manter o relé sempre ligado (ou esconda o botão `switch` do dashboard!) para que ninguém da família nem uma automação errada desligue a geladeira cheia de comida.
3. **Por que o alerta de máquina de lavar dá falso positivo sem debounce:** entre a lavagem, o molho e o enxágue, o motor para por 1 a 3 minutos e o consumo cai perto de `3 W` a `5 W`; exigir que a potência fique abaixo de `5 W` por **3 a 5 minutos seguidos** elimina 100% dos falsos avisos.
4. **Você detecta problemas caros na geladeira antes de estragar a comida:** monitorar o consumo em Watts avisa quando a porta ficou mal fechada (compressor rodando 100% do tempo por mais de 2 horas), quando o disjuntor da cozinha caiu ou quando a borracha perdeu vedação e o consumo mensal disparou.
5. **Alertas úteis incomodam menos quando respeitam o contexto:** envie aviso crítico instantâneo se a geladeira cair, mas no fim de ciclo da lavadora, além da notificação no celular, vale acender uma luzinha discreta ou avisar na sala apenas até alguém abrir a tampa da máquina (usando um sensor de porta Zigbee barato!).

## Por que usar tomada medidora em vez de eletrodoméstico "Wi-Fi" de fábrica

Eletrodomésticos com Wi-Fi integrado custam bem mais caro, exigem contas na nuvem do fabricante (LG ThinQ, SmartThings, Midea), coletam telemetria e frequentemente perdem suporte de aplicativo antes mesmo de o aparelho completar 5 anos de uso.

Já uma **tomada inteligente com monitoramento de energia local** (Zigbee via Zigbee2MQTT/ZHA, ou Wi-Fi com firmware local **ESPHome / Tasmota**):

* Funciona com **qualquer marca ou modelo** de máquina de lavar, lava-louças, cafeteira, geladeira ou freezer que você já tem em casa (mesmo um modelo de 15 anos atrás!).
* Roda **100% offline na sua rede local** com o Home Assistant, sem depender da internet nem de nuvem chinesa ou americana.
* Além dos alertas, mostra exatamente quanto cada eletrodoméstico custa em kWh na sua conta de luz (saiba como auditar a casa inteira no guia de [tomadas com medição de energia: descubra o vilão da conta de luz](/pt/tomadas-com-medicao-de-energia-descubra-o-vilao-da-conta-de-luz)).

## Atenção máxima à segurança elétrica: 10 A vs. 16 A vs. 20 A (NBR 14136)

Antes de plugar qualquer eletrodoméstico em um plug inteligente, confira a etiqueta traseira do aparelho (Watts ou Amperes) e o diâmetro dos pinos da tomada brasileira (padrão NBR 14136):

| Eletrodoméstico | Potência típica | Tipo de carga | Plug inteligente seguro | Cuidado obrigatório |
| :--- | :--- | :--- | :--- | :--- |
| **Geladeira / Freezer residencial** | 80 W a 250 W em regime (pico breve de partida do compressor) | Indutiva (motor) | Plug local **16 A** de boa qualidade (ex.: Sonoff S31/S40/Nous A1Z/Shelly Plug com relé robusto) | **Travar relé sempre ON** + configurar `Power-On State = ON` após queda de luz! |
| **Máquina de lavar comum (água fria)** | 300 W a 700 W | Indutiva (motor) | Plug local **16 A** certificado | Evitar respingos de água na área de serviço |
| **Lava e Seca / Lava-louças / Lavadora com água quente** | 1.400 W a 2.200 W (até 18 A em 127 V!) | Resistiva alta + motor | **Apenas módulo/plug certificado 20 A real** (pino 4,8 mm) ou **medidor de garra (pinça CT sem corte)** no quadro! | **NUNCA** use adaptador pino grosso -> pino fino nem plug de 10 A (risco real de derreter e incendiar!) |

**Alternativa 100% segura para aparelhos de 20 A ou geladeira crítica:** se você não quer colocar nenhum relé em série com a geladeira ou com uma lava-e-seca de 20 A, use um **medidor de corrente por pinça (CT clamp)** não invasivo (como Shelly EM / Emporia Vue / ESPHome + sensor SCT-013) instalado no fio fase dentro do quadro de disjuntores. Ele mede os Watts com precisão **sem nenhuma chance de interromper a energia do aparelho**!

## Caso 1: Alerta inteligente de fim de ciclo (máquina de lavar e lava-louças)

### Passo 1: Mapeie a curva real da sua máquina uma única vez

Pluge a tomada medidora na máquina de lavar, rode uma lavagem completa e abra o gráfico da entidade `sensor.tomada_lavadora_power` no histórico do Home Assistant. Você verá um padrão muito claro:

* **Desligada / Standby:** `0 W` a `2 W`
* **Enchendo água ou de molho (pausa no meio do ciclo!):** `3 W` a `8 W` durante 1 a 3 minutos (em algumas máquinas com "molho longo", até 15 minutos!)
* **Agitando / Lavando:** `150 W` a `450 W` (oscilando)
* **Centrifugando:** `300 W` a `600 W`
* **Ciclo terminado (painel piscando ou desligado):** cai para `< 4 W` e fica estável ali indefinidamente.

### Passo 2: Crie um auxiliar de estado (`input_select` ou `input_boolean`)

Em **Configurações > Dispositivos e Serviços > Entidades Auxiliares (Helpers)**, crie um botão alternador (`Toggle` / `input_boolean`) chamado **`Lavadora Rodando`** (`input_boolean.lavadora_rodando`). Ele garante que o alerta de "terminou" **só dispare se a máquina realmente entrou em lavagem antes** (evitando alertas aleatórios quando o Home Assistant reinicia!).

### Passo 3: Automação à prova de falsos positivos (YAML local)

```yaml
alias: "Lavanderia - Ciclo da Maquina de Lavar"
mode: single
trigger:
  - platform: numeric_state
    entity_id: sensor.tomada_lavadora_power
    above: 25
    for: "00:02:00"
    id: iniciou
  - platform: numeric_state
    entity_id: sensor.tomada_lavadora_power
    below: 5
    for: "00:04:00"
    id: terminou
action:
  - choose:
      - conditions:
          - condition: trigger
            id: iniciou
        sequence:
          - service: input_boolean.turn_on
            target:
              entity_id: input_boolean.lavadora_rodando
      - conditions:
          - condition: trigger
            id: terminou
          - condition: state
            entity_id: input_boolean.lavadora_rodando
            state: "on"
        sequence:
          - service: input_boolean.turn_off
            target:
              entity_id: input_boolean.lavadora_rodando
          - service: notify.familia
            data:
              title: "Maquina de lavar terminou!"
              message: "O ciclo acabou. Hora de estender as roupas para nao ficarem com cheiro."
```

**Upgrade que faz toda a diferença (lembrete insistente gentil):** muita gente recebe a notificação às 15h durante uma reunião, esquece e só lembra às 22h quando a roupa já está amassada. Coloque um **sensor de porta Zigbee** barato (R$ 30) na tampa da máquina: se a tampa não for aberta em 45 minutos após o fim do ciclo (e ainda estiver entre 8h e 21h), o Home Assistant envia um segundo lembrete gentil!

## Caso 2: Monitoramento preventivo de geladeira e freezer (sem risco de desligar)

Monitorar a geladeira com tomada medidora (com relé travado em ON) ou pinça CT entrega **três proteções valiosíssimas** que pagam o equipamento no primeiro incidente evitado:

1. **Alerta de geladeira sem energia ou desconectada (`0 W` por tempo prolongado):** uma geladeira normal liga e desliga o compressor em ciclos de 15 a 45 minutos (ou varia suavemente em modelos Inverter, mantendo sempre algo entre `30 W` e `140 W`, caindo perto de `2 W` a `8 W` apenas em pausas curtas ou degelo). Se o consumo cair abaixo de **`2 W` por mais de 45 a 60 minutos seguidos** (ou se a tomada ficar `unavailable` no Zigbee/Wi-Fi por 15 minutos), o Home Assistant dispara um alerta urgente no celular!
2. **Alerta de porta mal fechada ou borracha com problema:** se a potência ficar **acima de `100 W` continuamente por mais de 2 horas seguidas** sem nenhum ciclo de descanso (exceto logo após encher o freezer com compras quentes), quase sempre significa porta encostada/aberta, gelo bloqueando a ventilação ou condensador sujo (confira a manutenção preventiva em [geladeira, ar-condicionado e coifa: limpeza que reduz consumo e quebra](/pt/geladeira-ar-condicionado-e-coifa-limpeza-que-reduz-consumo-e-quebra)).
3. **Acompanhamento de gasto mensal real:** se a geladeira costumava gastar `1,1 kWh/dia` e de repente pula para `2,3 kWh/dia` por uma semana, você descobre a falha na vedação ou no termostato meses antes de o compressor queimar.

### Como travar a tomada da geladeira contra desligamento acidental

* **Em tomadas Zigbee2MQTT:** ative **`Power-on behavior = on`** (garante que após qualquer apagão a geladeira volte ligada automaticamente; veja também [automações que sobrevivem à queda de energia](/pt/automacoes-que-sobrevivem-a-queda-de-energia-o-que-religar-e-em-que)).
* **No Home Assistant:** nunca coloque o botão `switch.tomada_geladeira` em nenhum painel visível para a família, e crie uma automação de segurança simples: **se `switch.tomada_geladeira` mudar para `off`, ligue-o imediatamente de volta em 1 segundo e avise quem tentou desligar!**
* **Em tomadas ESPHome (nível avançado):** você pode simplesmente remover o componente `switch` da interface e expor apenas os sensores de `power`, `current` e `energy`, deixando o relé permanentemente travado ligado no boot do firmware!

## Outras 3 ideias rápidas com a mesma lógica de tomada medidora

* **Cafeteira elétrica esquecida ligada:** se a cafeteira comum puxar > `40 W` (aquecendo a placa) por mais de 45 minutos, o Home Assistant avisa no celular ou desliga automaticamente!
* **Ferro de passar roupa ou aquecedor portátil:** alerta automático de segurança se ficar ligado sem ninguém no cômodo por mais de 20 minutos (combinado com um [sensor de presença ou movimento](/pt/sensor-de-presenca-ou-de-movimento-automacao-de-luz-que-nao-irrita)).
* **Aviso de água parada / bomba de cisterna rodando a seco:** se a bomba d'água ficar puxando potência anormal por mais de 15 minutos, alerta imediato de boia travada ou vazamento.

## Cuidados para a tomada medidora não travar sua rede Zigbee

Algumas tomadas Zigbee baratas (especialmente modelos Tuya mais antigos) enviam relatórios de tensão, corrente e potência **a cada 1 segundo** mesmo quando nada mudou, inundando o tráfego da sua rede Zigbee!

Para evitar lentidão em sensores e lâmpadas:
* Escolha tomadas confiáveis com intervalo de reporte configurável no Zigbee2MQTT (ajuste `reporting` para enviar apenas quando a potência variar mais de `5 W` ou a cada 30 a 60 segundos).
* Confira as dicas de estabilidade em [Zigbee com repetidores: mapa da rede e dispositivos problemáticos](/pt/zigbee-com-repetidores-mapa-da-rede-sinal-fraco-e-dispositivos-que).
* Se você mora de aluguel, tomadas medidoras são 100% reversíveis e vão junto na mudança (veja [casa alugada: automação sem furar parede](/pt/casa-alugada-automacao-sem-furar-parede-e-sem-perder-o-caucao)).

## Perguntas frequentes (FAQ)

### E se a minha máquina de lavar tem modo "molho" que fica 20 minutos parada?

Nesse caso, um debounce curto de 4 minutos pode disparar um alerta durante o molho. Duas soluções simples: (1) aumente o tempo `for:` da condição `below: 5` para o tempo do molho + 2 minutos (se sua máquina só fica parada 20 min no molho, ajuste conforme o gráfico real dela), ou (2) observe se o painel da máquina no molho consome `6 W` a `10 W` enquanto desligada consome `0,5 W` a `2 W`, permitindo diferenciar os dois estados pelo limite de Watts!

### Geladeira Inverter funciona com essa automação de tomada medidora?

Sim! A única diferença é que a geladeira Inverter raramente zera completamente o consumo durante o funcionamento normal (ela modula o compressor entre `25 W` e `110 W` em vez de ligar/desligar em degraus bruscos). Por isso, nela fica ainda mais fácil detectar falta de energia ou falha grave: se ficar abaixo de `3 W` por mais de 45 minutos seguidos (fora da janela curta de degelo), algo está errado.

### Posso usar tomada inteligente de 10 A na lava-louças ou lava-e-seca usando adaptador?

**Nunca.** Adaptadores de pino grosso (20 A) para pino fino (10 A) e tomadas inteligentes subdimensionadas aquecem perigosamente durante o aquecimento de água ou secagem (cargas contínuas de 1.500 W a 2.200 W), podendo derreter o plástico e provocar curto-circuito ou incêndio. Use apenas equipamento certificado para 20 A ou medição por pinça CT no quadro.

### Se acabar a luz na casa, o alerta de geladeira avisa mesmo com o Home Assistant desligado?

Só se o seu servidor Home Assistant e o roteador estiverem em um pequeno nobreak (UPS), ou se você monitorar a disponibilidade do servidor externamente (ex.: Uptime Kuma / Healthchecks). Mesmo sem nobreak no servidor, assim que a luz voltar você consegue saber pelo histórico de energia exatamente por quantas horas a geladeira ficou desligada para avaliar se os alimentos continuam seguros.

## Fontes

* [Home Assistant Official Documentation: Numeric State Trigger and Helpers](https://www.home-assistant.io/docs/automation/trigger/#numeric-state-trigger) (Home Assistant)
* [Zigbee2MQTT Documentation: Reporting Configuration and Power Monitoring Plugs](https://www.zigbee2mqtt.io/guide/usage/exposes.html) (Zigbee2MQTT)
* [ABNT NBR 14136 / INMETRO: Padrão Brasileiro de Plugues e Tomadas (10 A e 20 A)](https://www.gov.br/inmetro/pt-br) (INMETRO / ABNT)
* [ESPHome Official Documentation: Power Monitoring and CT Clamp Sensor](https://esphome.io/components/sensor/ct_clamp.html) (ESPHome / Open Home Foundation)
