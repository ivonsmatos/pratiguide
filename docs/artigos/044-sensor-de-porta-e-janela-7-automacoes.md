# Sensor de porta e janela: 7 automações úteis além do alarme

**Resposta direta:** Um sensor magnético de porta e janela (reed switch Zigbee) custa pouco, roda 100% local a pilha por mais de um ano e é um dos componentes mais versáteis da casa conectada: muito além de avisar invasão, ele economiza energia desligando o ar-condicionado quando a janela abre, acende a luz do closet na hora exata, alerta se a geladeira ou o portão ficou aberto por mais de 3 minutos e trava automações do banheiro para a luz nunca apagar enquanto a porta estiver fechada.

## O essencial em quatro pontos

1. Sensores magnéticos de abertura (como Aqara Door & Window, Sonoff SNZB-04P ou Ikea Parasoll) são **instantâneos e praticamente livres de falso positivo**: só existem dois estados absolutos, aberto ou fechado.
2. O segredo para alertas úteis (que não viram spam ignorado no celular) é usar **tempo mínimo de permanência (`for: 3 minutes`)**, disparando aviso apenas quando algo ficou esquecido aberto de verdade.
3. Combinar um **sensor de porta no banheiro** com um sensor de movimento barato cria a famosa regra "Wasp in a Box": se a porta fechou após alguém entrar, o sistema sabe que ainda há alguém lá dentro e **não apaga a luz no meio do banho**!
4. Todos os exemplos abaixo funcionam 100% sem nuvem dentro do Home Assistant, mantendo a filosofia de [Automação sem nuvem: por que sua casa não precisa depender da internet](/pt/automacao-sem-nuvem-por-que-sua-casa-nao-precisa-depender-da-internet).

## Por que o sensor de contato magnético é o "canivete suíço" da casa local

Quem compra o primeiro kit Zigbee geralmente olha o sensor de porta e janela pensando apenas em segurança: *"se abrir a porta da sala de madrugada, toca sirene"*. Alarme é ótimo, claro, mas na maior parte dos dias do ano esse sensor ficaria parado sem ajudar em nada na rotina.

A grande vantagem técnica do sensor magnético (formado por duas pecinhas plásticas leves: o corpo com o sensor *reed switch* e um pequeno ímã) é a **precisão cirúrgica**. Diferente de um sensor de movimento que pode confundir um gato ou uma cortina, um contato magnético sabe com 100% de certeza se uma porta, janela, tampa de caixa de correio ou gaveta foi aberta ou fechada naquele milissegundo. E o melhor: você pode colar com fita dupla face em qualquer superfície sem furar parede nem puxar um único fio!

Para escolher modelos Zigbee ou Matter locais com boa duração de bateria antes de comprar, confira o [Comparador Zigbee, Thread e Matter](/pt/ferramentas/comparador-zigbee).

## As 7 automações mais úteis com sensores de porta e janela

### 1. Desligar o ar-condicionado automaticamente quando a janela ou sacada fica aberta
Uma das automações que mais se pagam na conta de luz!
- **Como funciona:** se o ar-condicionado do quarto ou da sala está ligado e a porta da varanda (ou janela) fica aberta por mais de **2 minutos**, o Home Assistant envia o comando para desligar o ar (ou muda para modo ventilação) e manda uma notificação discreta.
- **Detalhe de ouro:** usar o atraso de 2 minutos evita que o ar desligue à toa quando alguém só abre a porta da sacada por 10 segundos para pegar uma roupa no varal e fecha logo em seguida.

### 2. Alerta de geladeira ou freezer esquecido entreaberto
Todo mundo já passou pelo susto de abrir a cozinha de manhã e encontrar a porta do freezer com uma fresta de 2 cm aberta a noite inteira, perdendo alimentos e forçando o compressor.
- **Como funciona:** cole um sensor magnético pequeno na parte superior da porta da geladeira/freezer (use o lado mais afastado da dobradiça, onde qualquer fresta pequena já afasta o ímã o suficiente para marcar `open`). Se ficar aberta por mais de **3 minutos**, o celular recebe um alerta prioritário e uma caixa de som ou luz da sala pisca avisando!

### 3. Luz automática instantânea em closet, despensa, armário ou lavabo
Lembra como sensores de movimento às vezes demoram 1 segundo ou acendem quando você só passa perto da porta? Em espaços pequenos com porta fechada, o sensor magnético é infinitamente superior.
- **Como funciona:** **abriu a porta do closet/despensa -> acende a luz imediatamente; fechou a porta -> apaga em 5 segundos** (e adicione um timeout de segurança de 15 minutos caso alguém esqueça a porta encostada). Funciona em menos de 0,2 segundo e parece coisa de casa planejada de alto padrão!

### 4. O truque "Wasp in a Box" no banheiro (luz que nunca apaga no banho!)
Se você ainda usa um sensor de movimento PIR comum no banheiro (em vez de um radar mmWave, como comparamos em [Sensor de presença ou de movimento? Automação de luz que não irrita](/pt/sensor-de-presenca-ou-de-movimento-automacao-de-luz-que-nao-irrita)), um sensor barato de porta resolve o problema do box de vidro!
- **A lógica:** se o sensor detectou movimento dentro do banheiro e logo depois a **porta fechou**, há alguém lá dentro (como uma "vespa presa dentro de uma caixa"). A automação **bloqueia o desligamento automático da luz** enquanto a porta permanecer fechada! Só depois que a porta volta a abrir e o movimento cessa por 2 minutos é que a luz apaga.

### 5. Aviso de "portão da garagem ou porta dos fundos aberta à noite"
Muita gente esquece o portão basculante aberto após entrar com compras ou deixa a porta da lavanderia destrancada na hora de dormir.
- **Como funciona:** crie duas regras simples:
  - **Regra diurna:** se o portão da garagem ficar aberto por mais de **10 minutos**, manda um lembrete amigável no celular.
  - **Regra do boa-noite (22h30):** toda noite às 22h30 (ou quando você ativa o modo "Dormir"), o Home Assistant checa todos os sensores externos de portas e janelas; se **algum** estiver aberto, envia um único resumo listando exatamente qual porta/janela ficou aberta!

### 6. Notificação inteligente da caixa de correio (ou portão de entregas)
Se você mora em casa e a caixa de correio fica no muro da frente (dentro do alcance da malha Zigbee reforçada por uma tomada ou interruptor próximo à entrada):
- **Como funciona:** cole um sensor magnético na portinhola onde o carteiro deposita cartas e contas. Toda vez que a portinhola abrir entre 8h e 18h, você recebe uma notificação *"Chegou correspondência na caixa de correio"* e um contador diário no painel. (Dica: proteja o sensor dentro da caixa contra chuva direta e verifique se o metal da caixa não blinda o sinal; se a caixa for toda de aço fechado, às vezes é preciso testar o sinal antes de colar).

### 7. Alerta de janela aberta quando começa a chover (ou cai a temperatura)
Combinando sensores de janela com um sensor de chuva externo (ou previsão meteorológica local no Home Assistant):
- **Como funciona:** se o sensor de chuva detectar as primeiras gotas e qualquer janela marcada no grupo `janelas_chuva` estiver aberta, o celular toca um aviso imediato dizendo exatamente qual cômodo precisa ser fechado (*"Chuva detectada: janela do escritório e da lavanderia estão abertas!"*).

## Resumo prático de posicionamento e cuidados na instalação

| Local instalado | Onde colar para não falhar | Cuidado especial |
| :--- | :--- | :--- |
| Porta de madeira comum | Topo da folha da porta (longe de chutes, pets e mãos de crianças) | Deixe o ímã a no máximo 10–15 mm do corpo do sensor quando fechado |
| Janela de correr (alumínio/vidro) | Na lateral interna do trilho fixo + folha móvel | Confirme antes de colar que o sensor não esbarra na folha ao correr até o fim! |
| Porta de geladeira/freezer | Topo da porta, no canto oposto à dobradiça | Limpe a superfície com álcool 70% antes de colar a fita dupla face |
| Portão metálico de garagem | Use um pequeno calço de plástico/madeira (5 mm) sob o sensor | Metal encostado direto na antena do sensor Zigbee reduz muito o alcance do rádio |

## 3 dicas de ouro para sensores magnéticos durarem anos sem dor de cabeça

1. **Verifique o alinhamento do tracinho marcador:** quase todo sensor magnético tem uma pequena ranhura gravada em uma das laterais indicando o lado exato onde fica a ampola magnética interna. O ímã precisa ficar alinhado a esse lado específico!
2. **Crie um alerta automático de bateria baixa:** não espere o sensor morrer em silêncio por meses. No Home Assistant, crie uma automação simples (ou blueprint pronto) que envia uma notificação no domingo de manhã se qualquer bateria de sensor cair abaixo de 15% ou ficar `unavailable` por mais de 24 horas.
3. **Agrupe todos os sensores por função:** no Home Assistant, crie grupos (*Helpers > Group > Binary Sensor Group*) como `portas_externas` e `janelas_externas`. Assim, com uma única regra limpa, você checa a casa inteira de uma vez!

## Perguntas frequentes

### O ímã precisa encostar fisicamente no sensor para marcar como "fechado"?
Não! A maioria dos sensores magnéticos Zigbee detecta o campo magnético a uma distância de até **15 mm a 22 mm** (1,5 cm a 2 cm). Se o batente da sua porta tiver um desnível, basta usar um pequeno calço de EVA ou plástico sob o ímã para aproximá-lo dentro dessa distância.

### Quanto tempo dura a bateria de um sensor de porta Zigbee?
Em portas comuns abertas de 10 a 30 vezes por dia com bom sinal na malha mesh (roteadores Zigbee próximos), uma pilha botão CR2032 ou AAA costuma durar entre **12 e 24 meses**. Se a bateria acabar em 2 meses, quase sempre é sinal de conexão fraca (LQI baixo) forçando o sensor a retransmitir sinal o tempo todo.

### Sensor de porta Wi-Fi vale a pena ou é melhor Zigbee?
Prefira **Zigbee** (ou Thread/Matter) sem pensar duas vezes! Sensores de porta Wi-Fi precisam acordar o rádio Wi-Fi, negociar DHCP e conectar no roteador toda vez que a porta abre: isso causa atraso de 2 a 5 segundos (horrível para acender luz de closet!) e devora pilhas em poucos meses. Sensores Zigbee respondem em milissegundos e duram anos.

### Posso usar sensor de porta para detectar se a máquina de lavar terminou?
Não é o ideal para máquina de lavar, porque a porta fica fechada antes, durante e depois da lavagem! Para saber exatamente quando a lavagem acabou (e ainda descobrir o consumo real dos eletrodomésticos), a ferramenta certa é uma tomada inteligente com medição de energia.

## Fontes consultadas

- Documentação oficial do Home Assistant sobre *Binary Sensor Groups*, condições de duração (`for:`) e notificações locais.
- Documentação do Zigbee2MQTT sobre sensores magnéticos de contato (Aqara, Sonoff SNZB-04P, Ikea Parasoll).
- Boas práticas de posicionamento de rádio 2,4 GHz em esquadrias metálicas e portas residenciais.

## Próximo passo

Escolha duas automações da lista acima (o alerta de geladeira aberta e a luz do closet/despensa costumam ser sucesso imediato em casa!) e confira sensores compatíveis sem nuvem no [Comparador Zigbee, Thread e Matter](/pt/ferramentas/comparador-zigbee). Em seguida, descubra como medir o consumo real da casa e automatizar avisos da máquina de lavar em [Tomadas com medição de energia: descubra o vilão da conta de luz](/pt/tomadas-com-medicao-de-energia-descubra-o-vilao-da-conta-de-luz) e explore [Automação Residencial Local (sem nuvem)](/pt/automacao-residencial-local-sem-nuvem).
