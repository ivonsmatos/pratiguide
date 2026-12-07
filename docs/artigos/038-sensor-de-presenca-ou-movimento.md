# Sensor de presença ou de movimento? Automação de luz que não irrita

**Resposta direta:** Sensores de **movimento (PIR)** funcionam a pilha por anos e são ideais para locais de passagem rápida (corredor, lavanderia, garagem, despensa), mas falham miseravelmente em escritórios, salas e banheiros porque apagam a luz enquanto você está sentado lendo ou tomando banho. Para ambientes onde as pessoas ficam paradas por vários minutos, escolha um **sensor de presença real (radar mmWave)** alimentado na tomada, que detecta até micromovimentos de respiração e mantém a luz acesa sem exigir que você fique abanando os braços.

## O essencial em quatro pontos

1. Nada gera mais rejeição à casa inteligente pela família do que uma luz automática que apaga no meio do banho, do jantar ou de uma reunião de trabalho.
2. **Sensor de movimento (PIR):** enxerga variação de calor corporal se deslocando; usa bateria (dura 1 a 2 anos), reage muito rápido, mas "esquece" você assim que você fica imóvel por 1 minuto.
3. **Sensor de presença (mmWave):** usa ondas de radar milimétricas (24 GHz ou 60 GHz) para detectar presença humana estática (até a respiração); quase sempre exige alimentação por cabo USB/tomada e precisa de ajuste de distância e zonas para não disparar com ventilador, cortina ou movimento do outro lado de parede fina.
4. O segredo da automação de luz que ninguém odeia está em três regras extras: usar **sensor de luminosidade (lux)** para não acender sob sol pleno, definir **tempo de espera (timeout) generoso** e criar um **modo de bloqueio manual** para quando alguém quiser deixar o quarto escuro.

## Por que a automação de luz com PIR comum quase sempre irrita a família

Todo iniciante em [Automação sem nuvem: por que sua casa não precisa depender da internet](/pt/automacao-sem-nuvem-por-que-sua-casa-nao-precisa-depender-da-internet) passa pelo mesmo rito de passagem: compra um sensor de movimento Zigbee baratinho a bateria, cola no teto do banheiro ou do escritório e cria a regra *"sem movimento por 2 minutos -> apaga a luz"*.

No primeiro dia parece mágica. No segundo dia, alguém entra no box do banheiro (onde o vidro blindex bloqueia o infravermelho do PIR!) e a luz apaga no meio do xampu. No terceiro dia, você fica 3 minutos concentrado lendo na mesa do escritório e a sala apaga de repente, obrigando você a levantar o braço e acenar para o teto como se estivesse chamando um táxi. Na semana seguinte, a família pede para arrancar o sensor da parede.

Esse problema acontece porque **movimento** e **presença** são tecnologias físicas completamente diferentes!

## Comparativo técnico: Movimento (PIR) vs Presença (mmWave) vs Híbrido

| Característica | Sensor de Movimento (PIR) | Sensor de Presença (mmWave 24 GHz / 60 GHz) | Sensor Híbrido (PIR + mmWave, ex.: Aqara FP2 / FP1E / Sonoff SNZB-06P / Everything Presence) |
| :--- | :--- | :--- | :--- |
| Como detecta | Mudança de calor infravermelho em deslocamento | Reflexão de ondas de radar milimétricas (detecta até respiração) | PIR dispara instantaneamente + mmWave mantém ocupado enquanto houver gente parada |
| Alimentação | Bateria tipo moeda ou AAA (dura 1 a 2 anos) | Cabo USB 5V ou ligado direto na rede elétrica | Cabo USB 5V (existem poucos modelos mistos a bateria mais lentos) |
| Velocidade para acender | Muito rápida (~0,2 s a 0,5 s) | Rápida (~0,4 s a 1 s, varia por modelo) | Instantânea (usa o melhor dos dois mundos) |
| Atravessa vidro do box do banheiro? | Não (vidro bloqueia infravermelho!) | Sim! Enxerga perfeitamente quem está no chuveiro | Sim! |
| Falsos positivos comuns | Sol direto batendo no sensor, pets pulando no sofá | Ventilador girando, cortina balançando, robô aspirador, parede de drywall fina | Muito reduzidos quando bem calibrados com zonas de exclusão |
| Onde instalar | Corredor, hall, lavanderia, despensa, garagem, escada | Escritório, banheiro com box, sala de TV, cozinha | Sala integrada, quarto, escritório principal |

Para comparar modelos Zigbee e locais disponíveis sem nuvem, filtre diretamente no [Comparador Zigbee, Thread e Matter](/pt/ferramentas/comparador-zigbee).

## Onde usar cada sensor sem gastar dinheiro à toa

Você não precisa comprar sensores mmWave caros (nem passar fio USB em todas as paredes) para a casa inteira. Faça a divisão inteligente por tipo de permanência:

- **Use PIR a pilha (barato e sem fios) em locais de passagem:**
  - **Corredor e hall de entrada:** ninguém fica 10 minutos imóvel no corredor. Um PIR Zigbee posicionado no topo da porta acende a luz na hora e apaga 90 segundos depois.
  - **Despensa, closet e lavanderia rápida:** abre a porta ou entra, a luz acende; sai, apaga em 2 minutos. (Em closets e despensas pequenas, um sensor magnético na porta é ainda mais rápido e preciso!)
  - **Garagem e escada:** acionamento imediato ao detectar movimento, com timeout seguro de 3 a 5 minutos.
- **Use radar mmWave (alimentado na energia) em locais de permanência:**
  - **Banheiro com box de vidro:** o mmWave atravessa o vidro temperado do box sem dificuldade e mantém a luz acesa durante o banho inteiro, apagando 2 minutos depois de a pessoa sair do banheiro.
  - **Escritório / home office:** você passa 40 minutos digitando ou lendo sem mexer os ombros, e a iluminação permanece 100% estável.
  - **Sala de estar / jantar:** perfeito para manter a luz indireta acesa enquanto a família conversa ou janta à mesa, sem apagar no meio do prato.

## Os 4 segredos de software que transformam luz automática em conforto invisível

Mesmo com o melhor sensor mmWave do mercado, uma automação mal pensada continua irritando. Aplique estas quatro regras no seu Home Assistant:

### 1. Nunca acenda a luz quando já há sol suficiente (use Lux!)
Se o seu sensor tem medidor de luminosidade (lux) ou se você tem um sensor de luz no cômodo, adicione a condição **"apenas se luminosidade < 40 lux"** (ajuste o número olhando o valor real no seu cômodo ao entardecer). Acender a luz branca do teto às 11h da manhã em um dia de sol só desperdiça energia e incomoda quem entra.

### 2. Ajuste o brilho e a temperatura pelo horário do dia
Entrar no banheiro ou no corredor às 3h da manhã e levar um clarão de luz branca 100% na cara tira o sono de qualquer pessoa. Configure sua automação por faixa horária:
- **07h às 21h:** acende em 100% de brilho (branco neutro/quente).
- **21h às 07h (modo madrugada):** acende apenas uma fita de LED sob a pia, abajur ou lâmpada smart em **10% a 15% de brilho quente (2200 K)**. Conforto de hotel!

### 3. Calibre o alcance do mmWave contra ventiladores e paredes finas
O radar mmWave é tão sensível que consegue enxergar um ventilador de teto girando, uma cortina balançando com o vento da janela aberta ou até alguém andando no corredor através de uma parede fina de drywall ou porta de madeira oca!
- Ajuste o parâmetro **`detection_distance` (distância máxima)** no Zigbee2MQTT/ZHA ou app local para terminar **30 cm antes da porta ou da parede vizinha**.
- Em sensores com suporte a zonas (como Aqara FP2), marque a área do ventilador ou da cortina como **zona de exclusão**.
- Posicione o sensor em um canto voltado **para dentro do cômodo** (nunca apontado de frente para a porta aberta do corredor!).

### 4. Crie uma "trava manual" (Override) para momentos de exceção
Às vezes você quer assistir a um filme no escuro na sala ou dormir no escritório sem que a luz automática acenda toda vez que você se vira na cadeira. Crie um botão virtual (*Input Boolean* `modo_cinema` ou `pausar_automacao_quarto`) acionável por um clique duplo no interruptor ou botão Zigbee: enquanto esse modo estiver ativo, a automação do sensor fica pausada até a manhã seguinte!

## Posicionamento físico: onde instalar o sensor para acertar de primeira

- **Altura ideal:** entre **1,8 m e 2,2 m** do chão, levemente inclinado para baixo (15° a 30°), apontando para a área onde as pessoas realmente sentam ou circulam.
- **Para PIR:** lembre que sensores PIR detectam muito melhor quem cruza **lateralmente** o campo de visão do que quem caminha em linha reta direto na direção da lente.
- **Para mmWave:** evite montar atrás de objetos metálicos, espelhos grandes ou apontado direto para a hélice de um ventilador de teto (instale abaixo da linha do ventilador, na parede lateral!).

## Perguntas frequentes

### Existe sensor de presença mmWave que funciona a bateria sem precisar de fio?
Existem alguns modelos recentes que combinam PIR a pilha para acordar um chip mmWave de baixíssimo consumo por intervalos curtos, mas eles têm bateria mais curta (alguns meses) e resposta menos constante do que um sensor mmWave ligado continuamente em 5 V USB ou embutido no teto (como modelos de embutir no gesso alimentados pela própria fiação da iluminação!). Sempre que houver energia acessível, prefira alimentado na tomada ou no forro.

### Como evitar que meu cachorro ou gato fique acendendo as luzes da casa à noite?
Em sensores PIR, instale o sensor de cabeça para baixo ou a ~1,5 m de altura com a parte inferior da lente levemente mascarada (ou escolha modelos *pet immune*) para que o feixe olhe apenas acima de 1 metro do chão. Em sensores mmWave, ajuste a sensibilidade de entrada/saída ou use apenas o acionamento automático com condição de altura/zona.

### Por que minha luz demora 2 segundos para acender quando entro no corredor?
Se o sensor e o interruptor forem ambos **Zigbee** locais e o Home Assistant estiver na rede cabeada, o tempo normal é abaixo de 0,4 segundo. Atrasos de 2 a 4 segundos quase sempre indicam dispositivo passando pela **nuvem Wi-Fi** (Tuya/eWeLink nuvem) ou interferência de Wi-Fi 2,4 GHz / USB 3.0 no coordenador. Confira também [Interruptores ou lâmpadas smart? A decisão que muda custo e praticidade](/pt/interruptores-ou-lampadas-smart-a-decisao-que-muda-custo-e-praticidade).

### O radar mmWave de 24 GHz ou 60 GHz faz mal à saúde?
Não. Os sensores residenciais mmWave operam com potência de transmissão extremamente baixa (da ordem de poucos miliwatts, centenas de vezes menor do que a de um celular ou roteador Wi-Fi doméstico) em radiação não ionizante, dentro dos limites internacionais de segurança (FCC/CE/Anatel).

## Fontes consultadas

- Documentação oficial do Home Assistant e Zigbee2MQTT sobre calibração de sensores PIR e radares mmWave (Sonoff SNZB-06P, Aqara FP1E/FP2, Tuya ZY-M100).
- Especificações técnicas de sensores de presença de radar 24 GHz e 60 GHz (Texas Instruments / Infineon) sobre detecção de micromovimentos e filtragem de interferência mecânica.
- Guias práticos de automação de iluminação local centrada na experiência familiar.

## Próximo passo

Escolha apenas **um cômodo de passagem** (corredor ou lavanderia) para testar um PIR a pilha e **um cômodo de permanência** (banheiro ou escritório) para testar um sensor mmWave, comparando modelos sem nuvem no [Comparador Zigbee, Thread e Matter](/pt/ferramentas/comparador-zigbee). Depois, amplie sua casa inteligente para automações super práticas de rotina lendo [Sensor de porta e janela: 7 automações úteis além do alarme](/pt/sensor-de-porta-e-janela-7-automacoes-uteis-alem-do-alarme) e explore [Automação Residencial Local (sem nuvem)](/pt/automacao-residencial-local-sem-nuvem).
