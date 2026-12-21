# Sensor de presença mmWave: a luz que não apaga com você parado no sofá

**Resposta direta:** Um sensor de presença mmWave (radar de ondas milimétricas de 24 GHz ou 60 GHz) detecta micro-movimentos como respiração e pequenos gestos mesmo quando você está completamente parado lendo, trabalhando no computador ou assistindo a um filme no sofá, resolvendo o maior defeito dos sensores infravermelhos comuns (PIR) que apagam a luz no meio do banho ou da reunião. Para funcionar sem falsos disparos, ele precisa de alimentação na tomada (USB/cabo), posicionamento longe de ventiladores e cortinas balançando e ajuste fino de distância máxima e sensibilidade no Home Assistant.

Todo mundo que começa na automação residencial com sensores de movimento baratos (PIR) passa pela mesma cena constrangedora: você senta no escritório para ler um documento, fica cinco minutos mexendo apenas no mouse e a luz apaga de repente, obrigando você a acenar os braços no escuro como se estivesse chamando um táxi. O sensor de presença mmWave elimina definitivamente esse incômodo e transforma a automação de iluminação de "brinquedo irritante" em conforto invisível.

## Pontos-chave

1. Diferente do PIR (que só enxerga variação de calor em movimento amplo), o radar **mmWave** mede micro-variações de distância causadas pela respiração humana, mantendo a luz acesa enquanto houver alguém no cômodo.
2. Como o radar emite ondas continuamente, sensores mmWave de qualidade exigem **alimentação constante na tomada (USB-C ou 220 V/127 V)**; modelos anunciados "a bateria" costumam desligar o radar para economizar pilha e perdem a principal vantagem.
3. O maior erro ao instalar mmWave é apontar o sensor direto para ventiladores de teto, cortinas ao vento, robôs aspiradores ou paredes finas de drywall onde o radar atravessa para o corredor vizinho.
4. Combine o mmWave com um sensor de luminosidade (lux) integrado e com a regra de respeitar o controle manual na parede para obter uma automação que toda a família aprova.

## PIR comum vs. mmWave: onde usar cada um

Você não precisa trocar todos os sensores da casa por mmWave. Cada tecnologia brilha em um tipo de ambiente:

| Critério | Sensor PIR (movimento) | Sensor mmWave (presença) |
| --- | --- | --- |
| O que detecta | Movimento amplo de fonte de calor | Micro-movimentos (respiração, digitação) |
| Alimentação | Bateria (dura 1 a 2 anos) | Tomada USB ou rede elétrica fixa |
| Tempo de reação inicial | Muito rápido (~0,3 s) | Rápido (melhor ainda em modelos híbridos PIR + mmWave) |
| Onde é ideal | Corredor, despensa, escada, garagem | Sala/sofá, escritório, banheiro/box, cozinha |
| Risco de falso positivo | Baixo (sensível a sol quente) | Médio se mal calibrado (ventilador, cortina, pets) |
| Preço médio | R$ 45 a R$ 80 | R$ 90 a R$ 280 |

Para entender os fundamentos antes de comprar, vale conferir também [sensor de presença ou de movimento: automação de luz que não irrita](/pt/sensor-de-presenca-ou-de-movimento-automacao-de-luz-que-nao-irrita).

## Onde posicionar o sensor mmWave para evitar falsos positivos

Metade da reputação ruim que algumas pessoas têm do mmWave vem de instalação mal posicionada. Siga quatro regras físicas simples:

1. **Altura e ângulo:** instale entre **1,4 m e 2,0 m de altura** (ou no canto superior da parede), levemente inclinado para baixo apontando para a área onde as pessoas ficam sentadas (sofá, mesa do escritório ou box do banheiro).
2. **Fuja de objetos que se movem sozinhos:** nunca aponte diretamente para **ventiladores** (de teto ou de coluna), **cortinas finas** perto de janela aberta, **plantas altas** que balançam com ar-condicionado ou **móbiles**. O radar interpreta qualquer oscilação contínua como presença humana e nunca mais apaga a luz.
3. **Atenção a paredes finas e vidro:** ondas de 24 GHz atravessam facilmente gesso acartonado (drywall), portas de madeira fina e divisórias de vidro. Se o sensor do banheiro apontar para a porta, alguém passando no corredor pode acender o banheiro. Aponte sempre da porta para dentro do cômodo (de costas para o corredor).
4. **Cabo limpo:** como ele usa USB 5 V (ou embutido no teto/caixa 4x2 em modelos AC), planeje uma tomada discreta próxima, em cima de uma estante, atrás da TV ou no forro de gesso.

## Calibração essencial no Home Assistant (em 10 minutos)

Ao parear seu sensor mmWave Zigbee no Home Assistant (preferencialmente via [Zigbee2MQTT ou ZHA](/pt/zigbee2mqtt-ou-zha-qual-integracao-zigbee-escolher-no-home-assistant), pois o Zigbee2MQTT costuma expor todos os controles avançados de distância e sensibilidade imediatamente), ajuste quatro parâmetros antes de criar a automação:

1. **Distância máxima (`detection_distance_max`):** meça a largura real do cômodo e corte exatamente ali (por exemplo, se a sala tem 4,2 m até a parede do sofá, limite a detecção em `4,0 m` ou `4,5 m` para não pegar o cômodo vizinho).
2. **Atraso de ausência (`fading_time` ou `absence_delay`):** defina entre **15 e 45 segundos** (no banheiro/box, 60 segundos). Tempo curto demais faz piscar se você sair por 5 segundos; tempo longo demais desperdiça luz.
3. **Sensibilidade de presença vs. movimento:** reduza gradualmente a sensibilidade de movimento se pets pequenos estiverem acendendo a luz da sala de madrugada, mantendo a sensibilidade de manutenção de presença suficiente para detectar você sentado no sofá.
4. **Limite de luminosidade (lux):** quase todos os bons sensores mmWave têm sensor de lux embutido. Só acenda a luz automaticamente quando o ambiente estiver realmente escuro (ex.: abaixo de `30` ou `50 lux`), evitando acender luz às 14h de um dia ensolarado.

## Como montar uma automação à prova de irritação

Uma boa automação com mmWave no Home Assistant segue este fluxo limpo:

- **Acender:** gatilho = sensor mmWave muda para `ocupado`; condição = luminosidade abaixo de `40 lux` E `Modo Cinema` desligado; ação = acende a luz (100% até 22h30, 20% quente de madrugada).
- **Apagar:** gatilho = sensor mmWave permanece `livre` por `1 minuto`; ação = apaga a luz suavemente (transição de 2 segundos).
- **Respeito ao controle manual:** mantenha o interruptor físico funcional e um botão de cena "Cinema" para pausar a luz automática quando quiser assistir a um filme no escuro, conforme explicamos em [casa inteligente que qualquer pessoa consegue usar](/pt/casa-inteligente-que-qualquer-pessoa-consegue-usar-botoes-fisicos).

E se a sua rede Zigbee ainda estiver crescendo, confirme que o rádio está bem posicionado em [coordenador Zigbee: como escolher e posicionar](/pt/coordenador-zigbee-como-escolher-e-posicionar-para-a-rede-nao-falhar).

## Cuidados com congestionamento na rede Zigbee

Um detalhe técnico importante sobre sensores mmWave Zigbee mais baratos (especialmente alguns modelos Tuya): muitos deles enviam relatórios de distância em centímetros várias vezes por segundo, o que pode gerar tráfego excessivo ("spam Zigbee") se você colocar cinco deles na mesma rede.

- **Como evitar:** prefira modelos conhecidos com bom firmware (como linha Aqara FP1E/FP2, Sonoff SNZB-06P, Screek ou modelos que permitem desativar o reporte contínuo de distância) ou desative a telemetria de distância em tempo real quando não precisar dela, mantendo apenas o estado `presença: ocupado/livre`.

## Perguntas frequentes

### O sensor mmWave funciona atrás de vidro do box do banheiro?

Sim, e esse é um dos melhores usos dele! Enquanto um sensor PIR comum é totalmente bloqueado pelo vidro temperado do box (deixando você no escuro durante o banho), o radar mmWave atravessa o vidro do box sem dificuldade e mantém a luz do banheiro acesa enquanto você toma banho. Só ajuste a distância máxima para não pegar o corredor fora da porta.

### Sensor mmWave tem câmera ou grava imagens? É seguro para privacidade no quarto e banheiro?

Não tem câmera, não tem microfone e não grava imagens. Ele funciona como um radar de baixa potência que mede apenas reflexão de ondas de rádio (distância e micro-movimento), sendo 100% local e totalmente seguro para a privacidade em banheiros e quartos dentro de uma [automação sem nuvem](/pt/automacao-sem-nuvem-por-que-sua-casa-nao-precisa-depender-da-internet).

### Cachorros e gatos acionam o sensor de presença mmWave?

Podem acionar, principalmente cães médios e grandes andando pela sala. Para reduzir disparos de pets durante a madrugada, instale o sensor mais alto (1,8 m a 2,0 m) apontando ligeiramente na horizontal (acima da altura do chão), reduza a sensibilidade de entrada ou use modelos com zonas de exclusão (como o Aqara FP2 via Wi-Fi local).
