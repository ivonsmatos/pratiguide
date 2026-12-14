# Automação do escritório em casa: luz, presença e foco sem distrações

**Resposta direta:** Automatizar o escritório em casa (home office) no Home Assistant não serve para encher a mesa de luzes RGB chamativas, mas para remover atritos repetitivos do expediente: acender a luz de trabalho certa ao sentar na cadeira sem apagar no meio de uma reunião (usando sensor de presença mmWave em vez de PIR comum), ajustar automaticamente a temperatura de cor ao longo do dia para reduzir cansaço visual, manter o ventilador ou ar-condicionado confortável só enquanto há alguém trabalhando, sinalizar com uma luz discreta do lado de fora da porta quando você está em chamada de vídeo ("No Ar") e desligar monitores secundários, luminárias e carregadores automaticamente ao fim do expediente.

## Pontos-chave

1. **Sensor de movimento comum (PIR) NÃO presta para escritório:** quem fica 40 minutos digitando ou assistindo a uma reunião quase não mexe o tronco, fazendo o PIR achar que a sala está vazia e apagar a luz no meio da call! Use **sensor de presença por radar mmWave** (ou combine PIR + estado do PC ligado!).
2. **Iluminação certa evita dor de cabeça no fim da tarde:** combine uma luminária de tarefa ou lightbar no monitor (luz neutra de 4500 K a 5000 K durante o dia, sem reflexo na tela) com transição suave para luz mais quente depois das 18h.
3. **Sinalizador "Em Reunião / No Ar" evita interrupções constrangedoras:** integre o status da câmera/microfone do seu PC (via Hass.Agent no Windows ou Home Assistant Companion no Mac) com uma pequena lâmpada ou fita LED discreta no corredor para que a família saiba na hora quando você está com microfone aberto.
4. **Um único botão físico na mesa muda o modo do escritório em 1 segundo:** configure um botão Zigbee barato ao lado do teclado: 1 clique = Modo Foco/Trabalho, 2 cliques = Modo Reunião (luz frontal de vídeo + pausa na música), segurar = Encerrar Expediente (desliga tudo e economiza energia!).
5. **Conforto térmico e ar renovado mantêm o cérebro desperto à tarde:** monitorar CO₂ e temperatura em escritório fechado avisa exatamente a hora de abrir a janela antes de bater aquele sono inexplicável das 15h.

## Por que o escritório em home office é o melhor cômodo para automatizar

Quem trabalha de casa passa de 8 a 10 horas por dia no mesmo ambiente de 8 m² a 12 m². Pequenos incômodos acumulados drenam foco e energia: levantar toda hora para ligar/desligar ventilador, esquecer a luz ligada até a meia-noite, levar susto quando alguém entra no quarto no meio de uma apresentação com cliente, ou trabalhar às 16h em um cômodo abafado com CO₂ alto achando que é "cansaço normal".

Com 4 ou 5 dispositivos 100% locais integrados ao Home Assistant, o escritório passa a trabalhar para você em silêncio.

## Os 5 pilares de um home office automatizado sem distrações

| Pilar | Equipamento local sugerido | Benefício prático real no dia a dia |
| :--- | :--- | :--- |
| **1. Presença real (zero apagão na call)** | Sensor de presença **mmWave** (Aqara FP2 / Sonoff SNZB-06P / ESPHome LD2410) **OU** estado do PC (Hass.Agent / Mac Companion) | Mantém luz e ventilador ativos mesmo se você ficar 1 hora imóvel lendo ou em reunião |
| **2. Iluminação de foco e vídeo** | Lâmpada CCT local (teto) + luminária de mesa/ring light em tomada smart Zigbee | Luz neutra (~4800 K) de dia para clareza, luz frontal automática ao abrir a webcam, transição quente após 18h |
| **3. Indicador "Em Reunião" (On Air)** | Lâmpada RGB/CCT barata no corredor/porta + sensor de webcam/microfone do PC | Acende vermelho suave ou âmbar fora da porta sempre que sua câmera ou microfone ativa no Zoom/Teams/Meet |
| **4. Clima e qualidade do ar** | Sensor Zigbee de temperatura/umidade + medidor CO₂ local + controle de ventilador/ar | Evita sono por ar viciado (CO₂ > 1000 ppm) e economiza ar-condicionado com ventilador no primeiro estágio |
| **5. Botão de cena + corte de standby** | Botão físico Zigbee na mesa + tomada medidora de energia (16 A) nos periféricos | 1 clique inicia o dia; segurar encerra o expediente cortando luminária, caixas de som e carregadores |

## Pilar 1: Presença à prova de falhas (o segredo de combinar mmWave + PC)

Como explicamos em detalhes no guia [sensor de presença ou de movimento: automação de luz que não irrita](/pt/sensor-de-presenca-ou-de-movimento-automacao-de-luz-que-nao-irrita), sensores infravermelhos comuns (PIR) dependem de deslocamento amplo de calor. No escritório, você pode ficar 30 minutos parado olhando para uma planilha.

Você tem duas soluções 100% confiáveis (e juntas ficam perfeitas!):
1. **Sensor mmWave alimentado por USB:** detecta micro-movimentos como digitação e respiração, mantendo o escritório ocupado o tempo inteiro e desligando tudo 5 minutos depois de você realmente sair!
2. **Sensor de atividade do computador (gratuito!):** se você ainda não comprou um sensor mmWave, instale o **HASS.Agent** (open source no Windows) ou o **Home Assistant Companion App** (no macOS). Ambos expõem entidades locais no Home Assistant informando se o PC está desbloqueado (`active`), se a webcam está ligada (`webcam_active`) e se o microfone está em uso (`microphone_active`)! Assim, enquanto o computador estiver ativo e desbloqueado, o escritório **jamais** apaga a luz!

## Pilar 2: Luz de trabalho, conforto visual e luz automática de chamada de vídeo

Para trabalhar 8 horas sem cansar a vista:
* Use [iluminação circadiana local](/pt/iluminacao-circadiana-em-casa-luz-que-acompanha-o-horario-do-dia) configurada em uma instância própria para o escritório: **4500 K a 5000 K** entre 8h e 18h (nunca 6500 K azulado demais!), com `sunset_offset` ajustado para não amarelar a mesa antes do fim do seu expediente no inverno.
* **Automação "Luz de Câmera":** conecte uma pequena luminária frontal difusa (apontada para a parede atrás do monitor para dar luz macia no rosto sem ofuscar!) em uma tomada inteligente Zigbee. Quando o sensor `binary_sensor.pc_webcam_ativa` mudar para `on` (e o sol já estiver baixo ou a sala escura), o Home Assistant liga automaticamente a luz frontal de vídeo e desliga sozinho 10 segundos depois que você fecha o Zoom/Meet!

## Pilar 3: Sinalizador "Em Reunião" do lado de fora da porta

Essa é a automação mais elogiada por quem divide a casa com cônjuge, filhos ou pais:

* Coloque uma pequena lâmpada inteligente (ou abajur/fita LED discreta) no corredor próximo à porta do escritório.
* Sempre que `binary_sensor.pc_webcam_ativa` **ou** `binary_sensor.pc_microfone_ativo` ficar `on` durante o horário comercial:
  * A luz do corredor assume cor **vermelha suave ou laranja (20% de brilho)** avisando a família: *"Estou em chamada com microfone aberto!"*.
  * Opcionalmente, pausa a caixa de som/Spotify do escritório automaticamente!
* Assim que a reunião acaba (com atraso de 15 segundos para não piscar entre testes de áudio), a luz do corredor volta automaticamente ao estado anterior.

### Exemplo pronto de automação "Em Reunião" (YAML local)

```yaml
alias: "Escritorio - Modo Reuniao Automatico"
mode: restart
trigger:
  - platform: state
    entity_id:
      - binary_sensor.pc_webcam_ativa
      - binary_sensor.pc_microfone_ativo
action:
  - if:
      - condition: or
        conditions:
          - condition: state
            entity_id: binary_sensor.pc_webcam_ativa
            state: "on"
          - condition: state
            entity_id: binary_sensor.pc_microfone_ativo
            state: "on"
    then:
      - service: light.turn_on
        target:
          entity_id: light.luminaria_video_mesa
      - service: light.turn_on
        target:
          entity_id: light.sinalizador_corredor
        data:
          rgb_color: [255, 40, 20]
          brightness_pct: 25
    else:
      - delay: "00:00:15"
      - service: light.turn_off
        target:
          entity_id:
            - light.luminaria_video_mesa
            - light.sinalizador_corredor
```

## Pilar 4: Clima, CO₂ e foco real durante a tarde

Trabalhar em um escritório pequeno de 9 m² com a porta e a janela fechadas (por causa do ar-condicionado ou do barulho da rua) faz o nível de gás carbônico (CO₂) disparar acima de **1.200 a 1.800 ppm** em menos de 2 horas, provocando sonolência, queda de concentração e dor de cabeça leve.

* Adicione um medidor NDIR local conforme explicamos em [sensor de qualidade do ar em casa: CO₂, umidade e quando ventilar](/pt/sensor-de-qualidade-do-ar-em-casa-co2-umidade-e-quando-ventilar): quando o CO₂ passar de `1.000 ppm`, o Home Assistant envia uma notificação silenciosa no computador ou pisca discretamente o abajur lembrando você de abrir a janela por 5 minutos no intervalo entre reuniões!
* Para o calor, aplique a estratégia de dois estágios (ventilador primeiro, ar-condicionado só no pico) descrita em [termostato e ventilador por temperatura](/pt/termostato-e-ventilador-por-temperatura-conforto-sem-ar-ligado-o-dia).

## Pilar 5: Botão "Iniciar / Encerrar Expediente" e desconexão psicológica

Um dos maiores desafios do trabalho remoto é **saber a hora de parar** quando o computador fica a dois passos da sala. Um botão físico Zigbee colado embaixo da borda da mesa cria um ritual tangível:

* **1 clique (Começar o dia):** liga o filtro de linha inteligente dos monitores/luminária de mesa, ajusta a luz do teto para `4800 K` (85%) e ativa o termostato do ventilador.
* **2 cliques (Pausa / Almoço):** apaga luzes de tarefa e pausa notificações de lembrete de postura/água por 1 hora.
* **Segurar 2 segundos (Fim do expediente):** desliga luminárias, monitores secundários, caixa de som e ar-condicionado/ventilador (dando 30 segundos de carência para você desligar o PC normalmente **sem cortar a energia do computador de golpe!**).

**Atenção crucial com tomadas inteligentes na mesa do PC:** **NUNCA** corte a energia da tomada onde estão ligados o desktop, o NAS ou o nobreak (UPS)! Use a tomada inteligente para desligar apenas periféricos seguros (luminária de mesa, ring light, caixa de som amplificada, carregadores extras) ou para **medir o consumo em Watts** do escritório com o relé travado em ON (veja [tomadas com medição de energia](/pt/tomadas-com-medicao-de-energia-descubra-o-vilao-da-conta-de-luz)).

## Cuidados de segurança no escritório automatizado

Trabalhar de casa envolve dados da empresa ou de clientes na mesma rede dos sensores. Combine estas automações com as práticas essenciais de [trabalho remoto seguro em casa](/pt/trabalho-remoto-seguro-em-casa-vpn-da-empresa-wi-fi-e-tela-bloqueada) e mantenha lâmpadas/tomadas Wi-Fi isoladas na sua [VLAN IoT](/pt/vlans-em-casa-sem-complicar-separar-iot-visitas-e-computadores) (ou prefira dispositivos Zigbee que nem usam IP na rede local!).

## Perguntas frequentes (FAQ)

### O HASS.Agent ou Home Assistant Companion funciona se eu usar notebook bloqueado pela TI da empresa?

Em notebooks corporativos onde você **não pode instalar programas** por política de TI, não instale nada no PC da empresa! Em vez disso, use **100% hardware externo independente**: um sensor de presença mmWave + uma tomada medidora de Watts no monitor/dock (quando o monitor sobe de `2 W` para `35 W`, o Home Assistant sabe que você está trabalhando!) e o botão físico Zigbee na mesa para ativar manualmente o modo "Em Reunião" com 1 clique antes de abrir a call!

### Sensor mmWave dispara com o ventilador girando no escritório?

Sim, sensores mmWave muito sensíveis podem confundir a oscilação das pás de um ventilador ou uma cortina balançando ao vento com uma pessoa! Para resolver, aponte o sensor mmWave diretamente para a sua cadeira (nunca mirando no ventilador de teto ou janela aberta), ajuste a distância máxima de detecção para `2,0 m a 2,5 m` no Zigbee2MQTT/ESPHome e faça um teste saindo da sala com o ventilador ligado.

### Preciso de lâmpada cara para fazer o sinalizador "Em Reunião"?

Não! Qualquer lâmpada RGB+CCT Zigbee simples de R$ 40 a R$ 60 dentro de um pequeno abajur ou arandela no corredor (ou uma mini fita LED USB controlada por ESPHome/Zigbee atrás do batente da porta) funciona perfeitamente e responde em menos de 200 milissegundos.

### Qual é a primeira automação de escritório que mais vale a pena fazer neste fim de semana?

Comece pelo trio de maior retorno com menor custo: (1) **lâmpada CCT local** com curva de cor adequada ao trabalho, (2) **botão físico Zigbee** na mesa para "Iniciar / Encerrar Expediente" e "Modo Reunião", e (3) **controle automático do ventilador** por temperatura e presença. Tudo isso custa menos de R$ 250 e funciona até em [casa alugada sem furar parede](/pt/casa-alugada-automacao-sem-furar-parede-e-sem-perder-o-caucao)!

## Fontes

* [Home Assistant Official Documentation: Companion App Sensors (macOS/Windows) and Automations](https://companion.home-assistant.io/docs/core/sensors/) (Home Assistant)
* [HASS.Agent Project: Open-Source Windows Integration for Home Assistant](https://hassagent.readthedocs.io/) (HASS.Agent)
* [Harvard T.H. Chan School of Public Health: Impact of Indoor CO2 and Ventilation on Cognitive Function](https://www.hsph.harvard.edu/) (Harvard)
* [Zigbee2MQTT Supported Devices: mmWave Presence Sensors and Wireless Buttons](https://www.zigbee2mqtt.io/supported-devices/) (Zigbee2MQTT)
