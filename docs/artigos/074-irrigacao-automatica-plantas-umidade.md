# Irrigação automática de plantas com sensor de umidade do solo

**Resposta direta:** Para montar uma irrigação automática local confiável no Home Assistant, combine uma **válvula de irrigação Zigbee ou válvula solenoide 12V/24V com ESPHome**, um **sensor capacitivo de umidade do solo** (jamais resistivo barato, que oxida em semanas) e uma lógica conservadora com **trava de tempo máximo de abertura** e bloqueio quando chove ou o solo já está úmido. Assim suas plantas recebem água sob medida sem risco de alagar a varanda nem depender de nuvem.

## O essencial em quatro pontos

1. **Sensor capacitivo dura; sensor resistivo apodrece:** sensores resistivos baratos de duas hastes metálicas expostas sofrem eletrólise no solo úmido e perdem a precisão em menos de um mês; use sempre sensores capacitivos (como modelos Zigbee ou capacitivos v1.2/v2.0 com proteção à prova d'água no ESPHome).
2. **Trava de segurança contra vazamento é obrigatória:** toda automação de água precisa de limite rígido de tempo (ex.: máximo 3 a 5 minutos por ciclo) configurado preferencialmente no próprio hardware (auto-desligamento no ESPHome ou válvula com timer interno) para nunca ficar aberta se o Wi-Fi ou o Home Assistant travar.
3. **Gotejamento vence aspersor em varandas e hortas caseiras:** mangueira fina de microirrigação com gotejadores entrega água direto na raiz, economiza até 60% de água e não molha paredes, tomadas nem folhas sensíveis a fungos.
4. **Regar pelo solo real evita matar plantas afogadas:** o erro mais comum de timers burros é molhar a mesma quantidade no calor seco de 35 °C e na semana inteira de chuva fria; medir a umidade do substrato corrige isso automaticamente.

## Por que automação local faz toda a diferença quando envolve água

Quando uma lâmpada inteligente falha porque a nuvem do fabricante caiu, o máximo que acontece é você levantar e apertar o interruptor. Quando uma válvula de irrigação depende de servidor na internet e perde o comando de **fechar**, o resultado pode ser uma conta de água absurda, vasos encharcados morrendo por apodrecimento de raiz ou infiltração no apartamento de baixo.

Por isso, irrigação residencial precisa seguir à risca o princípio de [Automação sem nuvem: por que sua casa não precisa depender da internet](/pt/automacao-sem-nuvem-por-que-sua-casa-nao-precisa-depender-da-internet): comunicação direta na rede local (Zigbee ou Wi-Fi local com ESPHome) somada a um desligamento de segurança rodando **dentro do próprio controlador** da válvula.

## Escolhendo o kit certo para varanda, horta ou jardim

Existem três arquiteturas práticas conforme o tamanho do espaço e a existência de torneira no local:

| Cenário | Válvula / bomba recomendada | Sensor de umidade | Vantagens e cuidados |
| :--- | :--- | :--- | :--- |
| Varanda de apartamento **sem torneira** (3 a 10 vasos) | Bomba submersa 5V ou 12V dentro de reservatório/balde com tampa + relé ESPHome (ou kit de irrigação Zigbee a bomba) | Sensor capacitivo Zigbee ou ligado ao mesmo ESP32 | Zero risco de vazamento infinito (o máximo que pode sair é o volume do reservatório); adicione válvula anti-sifão para a água não escorrer por gravidade |
| Varanda ou quintal **com torneira externa** (horta ou vários vasos) | Válvula inteligente de torneira **Zigbee** (ex.: modelos Sonoff SWV, GiEX ou similares suportados no Zigbee2MQTT) | 1 ou 2 sensores de umidade do solo Zigbee (vasos-referência) | Instalação em 5 minutos rosqueando direto na torneira; use fita veda-rosca, redutor de pressão e pilhas alcalinas boas |
| Jardim ou canteiros maiores (múltiplas zonas) | Válvulas solenoides 24V AC ou 12V DC (normalmente fechadas, tipo Hunter/Rain Bird) ligadas a placa de relés com **ESPHome** | Sensores capacitivos protegidos + leitura local de estação/sensor de chuva | Solução robusta para anos sob sol e chuva; o ESPHome garante auto-desligamento local mesmo se o Home Assistant reiniciar |

Se você estiver em dúvida sobre alcance do sinal Zigbee até o quintal ou varanda externa, consulte o [Comparador de protocolos Zigbee, Thread e Matter](/pt/ferramentas/comparador-zigbee): muitas vezes basta colocar uma tomada inteligente Zigbee perto da porta da varanda atuando como roteador mesh para o sinal chegar firme até a torneira.

## Passo a passo para montar e calibrar sua irrigação automática

### Passo 1: Planeje a parte hidráulica com gotejadores reguláveis

Antes de abrir o Home Assistant, monte a tubulação física e teste manualmente com a torneira ou bomba:

1. **Reduza a pressão na torneira:** torneiras residenciais ligadas à rua têm pressão alta que estoura mangueirinhas de microirrigação de 4 mm. Use um **redutor de pressão** simples na saída da válvula.
2. **Distribua mangueira principal e microtubos:** leve uma mangueira principal (1/2 polegada ou 16 mm) perto dos vasos e puxe microtubos de 4 mm com gotejadores reguláveis para cada vaso.
3. **Meça a vazão real com um copo:** abra a irrigação por exatamente 1 minuto e veja quantos mililitros caem em um copo medidor. Saber se cada gotejador entrega 50 ml/min ou 200 ml/min evita chutar tempos de rega no escuro.
4. **Se usar reservatório (balde/bomba):** posicione o reservatório **abaixo** da altura dos vasos (ou instale um pequeno furo/válvula quebra-vácuo acima do nível da água) para evitar o efeito sifão que esvazia todo o balde sozinho depois que a bomba desliga.

### Passo 2: Posicione e calibre o sensor de umidade do solo

Sensores capacitivos não saem da fábrica sabendo o que é "seco" ou "molhado" para o **seu** substrato (terra preta, fibra de coco e substrato com perlita têm leituras totalmente diferentes). Calibrar leva 10 minutos e garante precisão:

1. **Proteja a eletrônica do sensor:** em sensores capacitivos ligados a ESP32, aplique verniz isolante ou silicone neutro nas bordas da placa e nos componentes superiores (sem cobrir a ponta sensora de medição) e cubra com capa plástica contra chuva e respingos.
2. **Leia o valor 100% seco:** deixe o sensor no ar seco ou em terra completamente seca e anote a leitura (ex.: `2.65 V` ou `15%`).
3. **Leia o valor bem regado:** regue bem um vaso, aguarde 15 minutos para drenar o excesso de água pelo fundo, enfie o sensor até a marca indicada (perto das raízes, mas sem encostar direto no gotejador!) e anote a leitura (ex.: `1.35 V` ou `75%`).
4. **Defina a faixa alvo (histerese):** para a maioria das folhagens e hortaliças caseiras, o ideal é disparar a rega quando a umidade cair abaixo de **30% a 35%** e não regar novamente enquanto estiver acima de **55% a 60%**. Para cactos e suculentas, use vasos separados com faixa bem mais seca (10% a 15%) ou rega manual.

### Passo 3: Configure a trava de segurança direto no hardware

Esta é a regra de ouro que protege sua casa:

- **No ESPHome:** use o componente `sprinkler` ou uma automação interna `on_turn_on` com `delay: 5min` seguido de `switch.turn_off`. Assim, mesmo que o roteador pegue fogo no meio da rega, o próprio microcontrolador fecha a válvula em 5 minutos.
- **Em válvulas Zigbee (como Sonoff SWV):** envie o comando de abertura sempre usando o modo de **duração programada** (ou limite de litros, quando a válvula tem medidor de fluxo embutido) em vez de apenas mandar "ligar" e torcer para o comando "desligar" chegar depois.

### Passo 4: Crie a automação inteligente no Home Assistant

Em vez de deixar a irrigação disparar a qualquer hora (como meio-dia sob sol escaldante, quando a água evapora e pode queimar folhas), use uma rotina limpa com quatro verificações:

1. **Gatilho de horário fixo:** verifique todo dia às **6h30** da manhã (e opcionalmente às **18h00** no auge do verão). Regar cedo reduz evaporação e evita fungos noturnos.
2. **Condição 1 (umidade real do solo):** só prossegue se o sensor de umidade estiver abaixo do limite calibrado (ex.: `< 32%`) e com estado válido (nem `unavailable` nem `unknown`).
3. **Condição 2 (sem chuva recente):** se as plantas ficam descobertas, verifique um sensor local de chuva ou a previsão de precipitação significativa nas próximas horas para pular a rega em dias chuvosos.
4. **Ação em pulsos curtos (soak cycle):** em vez de jogar 4 minutos seguidos de água (que escorre rápido pelas bordas secas do vaso e suja o piso), faça **dois pulsos de 90 segundos** com 5 minutos de intervalo entre eles. A primeira rega hidrata a superfície e a segunda penetra de verdade nas raízes.
5. **Notificação de segurança:** se a válvula ficar aberta além do tempo esperado, se o sensor ficar offline por mais de 12 horas ou se o nível do reservatório baixar (usando um sensor de boia simples), o Home Assistant envia um alerta imediato no seu celular.

## Cinco erros que destroem plantas (ou inundam a varanda)

- **Enfiar o gotejador colado na haste do sensor:** o primeiro segundo de água já marca 100% de umidade enquanto o resto do vaso continua esturricado. Coloque o sensor do lado oposto do vaso em relação ao gotejador.
- **Misturar plantas de necessidades opostas na mesma linha:** hortelã e manjericão adoram solo úmido constante; alecrim, lavanda e suculentas morrem se regados todo dia. Agrupe vasos com sede parecida ou ajuste a abertura dos gotejadores individuais.
- **Usar válvula "normalmente aberta" (NA):** compre sempre válvula solenoide **normalmente fechada (NF / NC)**, pois em caso de queda de energia elétrica a mola interna fecha a água automaticamente.
- **Esquecer o filtro de tela antes da válvula:** grãos de areia da caixa d'água travam a membrana da válvula meio aberta, causando pinga-pinga contínuo. Um filtro de malha simples antes da válvula resolve.
- **Ignorar manutenção mensal:** uma vez por mês (especialmente antes de viajar), rode um teste manual de 1 minuto olhando cada vaso para garantir que nenhum gotejador entupiu com calcário ou raiz e que nenhuma mangueira soltou.

## Perguntas frequentes

### Preciso de um sensor de umidade em cada vaso da varanda?

Não. Isso sairia caro e daria trabalho excessivo para trocar pilhas. A prática mais eficiente é escolher **1 ou 2 vasos-referência** (geralmente um vaso médio que seca em velocidade típica e pega a mesma incidência de sol dos demais) e calibrar os gotejadores dos vasos maiores ou menores pela vazão individual.

### Quanto tempo duram as pilhas de uma válvula de irrigação Zigbee?

Com 4 pilhas alcalinas AA de boa marca e uma rega diária curta, válvulas Zigbee costumam durar entre **6 meses e 1 ano**. Crie um alerta automático no Home Assistant quando a bateria cair abaixo de 20% para trocar antes de viajar e nunca use pilhas baratas que vazam ácido dentro do compartimento.

### Posso usar a irrigação automática enquanto viajo por 15 dias?

Pode, desde que você **teste a automação por pelo menos duas semanas antes de sair**, instale uma trava rígida de tempo/volume no hardware e, se possível, coloque um sensor de vazamento de água Zigbee no chão perto da torneira ou do reservatório para receber alerta imediato caso alguma conexão se solte.

### Válvula solenoide de máquina de lavar serve para irrigação?

Funciona em projetos DIY simples com água da rede, mas tem dois pontos de atenção: exige pressão mínima da água para abrir direito (não funciona bem só por gravidade de um balde baixo) e esquenta bastante se ficar ligada por muitos minutos seguidos. Para uso contínuo no jardim ou varanda, válvulas próprias de irrigação 12V/24V ou válvulas Zigbee dedicadas são muito mais seguras (especialmente por operarem em baixa tensão longe de água).

## Fontes consultadas

- Home Assistant Official Documentation: Automations and Sensor Templates (https://www.home-assistant.io/docs/automation/)
- ESPHome Official Documentation: Sprinkler Controller Component (https://esphome.io/components/sprinkler.html)
- Embrapa: Microirrigação e manejo eficiente de água em hortas domésticas (https://www.embrapa.br/)

## Próximo passo

Revise os fundamentos de confiabilidade offline em [Automação sem nuvem: por que sua casa não precisa depender da internet](/pt/automacao-sem-nuvem-por-que-sua-casa-nao-precisa-depender-da-internet), valide a cobertura da sua rede externa no [Comparador de protocolos Zigbee, Thread e Matter](/pt/ferramentas/comparador-zigbee) e combine o controle solar das plantas de varanda com [Cortinas e persianas automatizadas: motores, trilhos e integração local](/pt/cortinas-e-persianas-automatizadas-motores-trilhos-e-integracao-local). Para levar esse mesmo controle preciso de sensores e alertas para outro ecossistema vivo em casa, siga para [Aquário automatizado localmente: luz, CO2, temperatura e alertas](/pt/aquario-automatizado-localmente-luz-co2-temperatura-e-alertas) ou explore [Automação Residencial Local (sem nuvem)](/pt/automacao-residencial-local-sem-nuvem).
