# Sensor de vazamento de água: automação barata que evita prejuízo grande

**Resposta direta:** Um sensor de vazamento de água Zigbee custa barato, funciona por até 2 anos com uma pilha botão e envia um alerta crítico instantâneo pelo Home Assistant (100% local, sem nuvem) nos primeiros segundos em que um cano, sifão ou mangueira de máquina de lavar começa a pingar. Quando você soma um **atuador motorizado de registro geral** (ou válvula solenoide NF) ao sistema, a casa ainda fecha a água automaticamente antes de estufar móveis planejados ou alagar o apartamento do vizinho de baixo.

## O essencial em quatro pontos

1. **O melhor custo-benefício de toda a casa inteligente:** um único vazamento silencioso sob a pia da cozinha ou atrás da máquina de lavar facilmente gera R$ 5.000 a R$ 20.000 em prejuízo de marcenaria, piso laminado e gesso; um sensor Zigbee custa uma fração minúscula disso.
2. **Funciona mesmo sem internet com alarme local:** além de mandar notificação crítica no celular, o Home Assistant pode disparar uma sirene Zigbee ou piscar todas as luzes da sala em vermelho se o vazamento acontecer enquanto você dorme ou sem internet.
3. **Posicionamento certo vale mais que sensor caro:** água corre para o ponto mais baixo; colocar o sensor embaixo do sifão, atrás da máquina de lavar e sob o filtro do aquário cobre quase todos os acidentes reais de uma casa.
4. **Automação em dois níveis (alerta vs. fechamento automático):** comece com sensores e alertas críticos hoje; depois, se quiser proteção total em viagens, adicione um manipulador motorizado Zigbee no registro de esfera da entrada de água.

## Por que vazamento silencioso é o acidente mais caro que a automação local previne

Na maioria das casas, as pessoas pensam primeiro em automatizar lâmpadas e TV. Porém, se você perguntar a quem usa automação local há anos (seguindo [Automação sem nuvem: por que sua casa não precisa depender da internet](/pt/automacao-sem-nuvem-por-que-sua-casa-nao-precisa-depender-da-internet)) qual dispositivo realmente pagou todo o investimento no Home Assistant, a resposta quase unânime é o **sensor de vazamento de água**.

Um flexível de torneira que racha de madrugada, um sifão que solta dentro do armário fechado da cozinha ou a mangueira da máquina de lavar que escapa enquanto você está no trabalho libera dezenas de litros em minutos. Em apartamentos, o prejuízo dobra porque a água atravessa a laje e danifica o forro de gesso e a pintura do vizinho de baixo. Um sensor pequeno encostado no chão detecta a primeira lâmina fina de água em menos de 3 segundos e acorda a casa inteira.

## Perguntas e respostas para escolher, posicionar e automatizar sensores de água

### Qual protocolo escolher para sensor de vazamento de água?

Sem dúvida, **Zigbee** (integrado via Zigbee2MQTT ou ZHA) ou **Matter over Thread** são muito superiores a sensores Wi-Fi baratos para essa função. Entenda por quê:

| Critério | Sensor Zigbee (ex.: Aqara, Sonoff SNZB-05P, Tuya TS0207) | Sensor Wi-Fi comum a pilha |
| :--- | :--- | :--- |
| Tempo de resposta ao tocar água | Imediato (1 a 3 segundos) | Lento (5 a 15 segundos para acordar o chip Wi-Fi e conectar no roteador) |
| Duração da bateria | 1,5 a 3 anos com uma pilha CR2032 ou AAA | 3 a 8 meses |
| Funciona se a internet cair? | Sim, 100% local no Home Assistant | A maioria dos modelos baratos depende de nuvem proprietária |
| Alcance dentro de armários fechados | Excelente com rede mesh (tomadas/lâmpadas Zigbee atuando como repetidores) | Sofre queda de sinal e gasta muita pilha tentando reconectar |

Para conferir como fortalecer o sinal mesh até a área de serviço ou cozinha, consulte o [Comparador de protocolos Zigbee, Thread e Matter](/pt/ferramentas/comparador-zigbee).

### Onde colocar os sensores para cobrir 90% dos riscos com poucos aparelhos?

Você não precisa encher a casa de 20 sensores. Quatro a seis pontos estratégicos cobrem praticamente todo risco doméstico real:

1. **Embaixo da pia da cozinha (dentro do gabinete):** onde ficam sifão, engate flexível da torneira, purificador de água e saída da lava-louças.
2. **Atrás da máquina de lavar roupas / lava e seca:** o local campeão de alagamentos em apartamentos (torneira de entrada, mangueira de drenagem e bomba interna).
3. **Embaixo da pia dos banheiros (principalmente com móvel planejado em MDF):** MDF incha e se desfaz em uma única noite de gotejamento no sifão.
4. **Debaixo do aquário ou do filtro canister:** proteção indispensável para quem segue [Aquário automatizado localmente: luz, CO2, temperatura e alertas](/pt/aquario-automatizado-localmente-luz-co2-temperatura-e-alertas).
5. **Perto do aquecedor a gás ou boiler / saída da caixa d'água:** onde registros e conexões sob pressão podem ceder com o tempo.
6. **Embaixo da geladeira com dispenser de água / filtro ligado na rede:** um vazamento minúsculo atrás da geladeira costuma passar semanas invisível até estufar todo o piso.

### Sensor com pinos na base ou sensor com cabo extensor? Qual comprar?

- **Pinos metálicos na base (tipo disquinho redondo, ex.: Aqara Water Leak Sensor):** ótimo para apoiar plano dentro de armários secos ou numa bandeja sob o sifão. Alguns modelos (como o próprio Aqara) permitem parafusar dois fios finos nos contatos inferiores para criar uma "antena" de detecção bem longa!
- **Modelo com cabo sonda extensor (ex.: Sonoff SNZB-05P com cabo de detecção ou sensores com sonda no fio):** a melhor escolha para **atrás da máquina de lavar**, embaixo da geladeira e cantos apertados! Você fixa o corpo principal (onde fica a pilha e a antena Zigbee) no alto da parede, longe da água e com ótimo sinal, e desce apenas o fio sensor até o chão. Se o chão alagar 5 cm, o rádio continua seco e transmitindo!

### Como configurar alertas que você REALMENTE vai ouvir de madrugada?

Uma notificação comum silenciosa no celular às 3h da manhã não salva seu piso se o telefone estiver no modo "Não Perturbe". No Home Assistant, combine três camadas de alerta local:

1. **Notificação crítica no app Companion do Home Assistant (Android e iOS):** configure `priority: high` / `ttl: 0` no Android (com canal de alarme) e `push.sound.critical: 1` no iOS. Esse alerta fura o modo silencioso e toca alto instantaneamente no celular de todos os adultos da casa.
2. **Alarme sonoro e visual dentro de casa (100% offline):** dispare uma sirene Zigbee (ou anúncio de voz no alto-falante local) e pisque luzes do quarto e do corredor. Mesmo que o celular esteja descarregado, você acorda na hora.
3. **Alerta repetitivo (`alert` integration):** configure a integração `alert` nativa do Home Assistant para repetir o aviso a cada 3 minutos enquanto o sensor continuar no estado `wet` (molhado), parando só quando você secar o sensor ou silenciar o alerta.

### Vale a pena instalar um fechamento automático do registro geral de água?

Se você mora em apartamento com móveis planejados caros ou viaja com frequência, sim! Existem duas opções 100% locais integráveis ao Home Assistant:

- **Manipulador motorizado de registro de esfera (Zigbee):** é um braço motorizado com abraçadeira que você parafusa **por fora** de um registro de alavanca (registro de esfera 1/4 de volta) já existente, sem cortar cano nem precisar de encanador! Quando qualquer sensor detectar água por mais de 3 segundos, o Home Assistant manda o motor girar a alavanca em 90 graus e corta a água da casa/máquina na hora.
- **Válvula motorizada de esfera embutida (ou solenoide NF) na entrada da máquina de lavar:** se o registro geral do apartamento for de gaveta (volante de rosca, onde o manipulador de alavanca não encaixa), você pode colocar uma válvula motorizada Zigbee dedicada apenas na torneira da máquina de lavar ou na entrada do filtro/lava-louças, eliminando o maior ponto de risco sem quebrar azulejo!

### Como evitar falsos positivos na hora de passar pano no chão?

Se o sensor fica encostado no rodapé da lavanderia, passar pano muito molhado pode disparar o alarme. Três truques resolvem isso:

- Posicione o sensor **atrás da máquina ou dentro do gabinete** (onde o rodo de limpeza não passa).
- Na automação de fechamento automático de válvula, use um pequeno atraso de confirmação (`for: "00:00:05"`, ou seja, 5 segundos contínuos molhado) para evitar disparos por uma única gota acidental de limpeza.
- Se quiser ainda mais conforto, crie um botão "Modo Faxina (30 min)" no painel do Home Assistant que silencia o corte automático enquanto você lava a área de serviço.

### Preciso testar os sensores de vez em quando?

Sim! Sensores de segurança que ninguém nunca testa podem ficar com pilha fraca ou desconectados da rede Zigbee sem você perceber. Adote duas rotinas simples:

1. **Monitoramento automático de saúde no Home Assistant:** crie uma automação que avisa no celular sempre que a bateria de qualquer sensor de água cair abaixo de **20%** ou se o sensor ficar `unavailable` por mais de 12 horas.
2. **Teste físico a cada 6 meses:** pegue um pano limpo úmido, encoste por 5 segundos nos pinos de cada sensor da casa e confirme que o alerta tocou no celular e que o nome do cômodo apareceu certo ("Vazamento detectado: Pia da Cozinha"). Se tiver registro motorizado, acione abrir/fechar uma vez por mês automaticamente (de madrugada ou no fim de semana) para evitar que a esfera do registro calcifique e trave com o tempo!

## Perguntas frequentes

### O sensor de vazamento estraga se ficar submerso em água?

A maioria dos bons sensores Zigbee de vazamento (como Aqara e Sonoff SNZB-05P) possui certificação **IP67** (vedação contra poeira e imersão temporária em água). Ainda assim, se um vazamento acontecer, seque o aparelho por fora, confira se a borracha da tampa da pilha continuou seca e só volte a posicioná-lo depois de limpar e secar o chão completamente.

### Posso colocar sensor de vazamento em cima do forro de gesso, embaixo da caixa d'água?

Sim, é uma ideia excelente! Coloque o sensor dentro de uma bandeja plástica rasa bem abaixo da flange ou da boia da caixa d'água. Assim, qualquer pinga-pinga que começaria a manchar e derrubar o gesso do teto dispara o aviso semanas antes de aparecer uma única mancha na pintura da sala.

### Água destilada ou água de ar-condicionado dispara o sensor?

A água da torneira, da máquina de lavar, do sifão e até do dreno do ar-condicionado (que contém poeira e sais dissolvidos) conduz eletricidade suficiente para fechar o circuito entre os dois pinos do sensor em segundos. Apenas água ultrapura de laboratório (deionizada) teria baixa condutividade.

### Posso usar o mesmo sensor de vazamento para avisar se a geladeira descongelou ou se o vaso sanitário vazou?

Sim! Colocar um sensor discreto atrás da base do vaso sanitário (ou ao lado do dreno do ar-condicionado / bandeja traseira da geladeira) detecta rapidamente vazamentos de anel de vedação, caixa acoplada ou bandeja transbordando.

## Fontes consultadas

- Home Assistant Official Documentation: Binary Sensor (Moisture) and Critical Notifications (https://companion.home-assistant.io/docs/notifications/critical-notifications/)
- Zigbee2MQTT Supported Water Leak Sensors and Valve Controllers (https://www.zigbee2mqtt.io/supported-devices/)
- Sonoff & Aqara Technical Specifications: IP67 Water Leak Detectors (https://sonoff.tech/)

## Próximo passo

Revise os pilares da sua casa confiável offline em [Automação sem nuvem: por que sua casa não precisa depender da internet](/pt/automacao-sem-nuvem-por-que-sua-casa-nao-precisa-depender-da-internet) e escolha o melhor protocolo para seus sensores no [Comparador de protocolos Zigbee, Thread e Matter](/pt/ferramentas/comparador-zigbee). Para levar a segurança residencial local também para a porta da frente sem depender de assinatura em nuvem, siga para [Campainha com vídeo local: veja quem tocou sem mandar imagem para a nuvem](/pt/campainha-com-video-local-veja-quem-tocou-sem-mandar-imagem-para-a) ou explore todos os guias em [Automação Residencial Local (sem nuvem)](/pt/automacao-residencial-local-sem-nuvem).
