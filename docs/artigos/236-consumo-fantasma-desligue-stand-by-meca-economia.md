# Consumo fantasma: desligue stand-by automaticamente e meça a economia

**Resposta direta:** O consumo fantasma (energia drenada por aparelhos desligados em stand-by, fontes sempre ligadas, decodificadores de TV, consoles em modo repouso e carregadores ociosos) costuma representar de 5% a 12% da conta de luz residencial. Usando tomadas inteligentes locais com medição de energia (Zigbee ou Wi-Fi local com ESPHome/Tasmota) no Home Assistant, você mede exatamente quais cantos da casa desperdiçam mais watts de madrugada e desliga automaticamente apenas os blocos seguros quando ninguém está usando.

---

## Pontos-chave

1. **Meça antes de automatizar:** nem todo aparelho em stand-by gasta muito; o maior desperdício costuma se concentrar em **blocos inteiros** (rack da sala com TV + soundbar + videogame + TV box, ou mesa do home office com 2 monitores + dock + caixas de som).
2. Uma única tomada inteligente com medição ligada a um bom filtro de linha desliga o bloco inteiro de uma vez, multiplicando a economia e se pagando muito mais rápido do que comprar uma tomada para cada aparelho.
3. Nunca corte a energia de aparelhos que precisam ficar ligados ou fazem manutenção interna em stand-by (como **TVs OLED** que rodam limpeza de pixel após desligar, geladeiras, roteadores/homelab e impressoras jato de tinta que gastam tinta limpando bicos a cada religamento).
4. Configure o corte automático baseado em **consumo baixo contínuo + ausência ou horário noturno**, evitando desligar algo no meio de um uso real.

---

## Quanto o consumo fantasma realmente custa no fim do ano

Um único carregador de celular moderno na tomada gasta quase nada (menos de 0,3 W). O problema real do consumo fantasma aparece quando você soma **15 a 25 aparelhos em stand-by ligados 24 horas por dia, 365 dias por ano**.

Uma conta rápida ajuda a enxergar o tamanho do vazamento:
- Cada **10 W contínuos** ligados 24h por dia consomem **7,2 kWh por mês** (`86,4 kWh/ano`).
- Em uma casa com tarifa média de R$ 0,90/kWh (com impostos e bandeiras), **50 W de consumo fantasma somado** custam cerca de **R$ 32 por mês**, ou **quase R$ 390 por ano** jogados fora sem entregar nenhum conforto.

Veja os vilões mais comuns quando medidos com [tomadas com medição de energia](/pt/tomadas-com-medicao-de-energia-descubra-o-vilao-da-conta-de-luz):

| Aparelho ou conjunto em stand-by | Consumo típico em stand-by | Custo anual aprox. (R$ 0,90/kWh) | Vale automatizar corte? |
| :--- | :--- | :--- | :--- |
| **Rack da sala (TV + soundbar + TV box + console em repouso)** | 15 W a 40 W | R$ 118 a R$ 315/ano | **Sim** (exceto TV OLED logo após desligar) |
| **Decodificador antigo de TV por assinatura** | 12 W a 25 W | R$ 95 a R$ 197/ano | **Sim** (enquanto ninguém assiste) |
| **Home office (2 monitores + dock USB-C + caixas + carregadores)** | 10 W a 25 W | R$ 79 a R$ 197/ano | **Sim** (desliga fora do expediente/madrugada) |
| **Micro-ondas / forno elétrico com relógio** | 2 W a 5 W | R$ 16 a R$ 39/ano | Baixo retorno (não compensa tomada só para isso) |
| **Cafeteira expresso / filtro com aquecimento esquecido** | 15 W a 80 W | R$ 118 a R$ 630/ano | **Sim** (economia e segurança contra esquecimento) |
| **Ar-condicionado split antigo em stand-by** | 3 W a 10 W | R$ 24 a R$ 79/ano | Só via disjuntor/relé dimensionado (nunca em tomada comum de 10A) |

---

## Onde NUNCA cortar energia automaticamente

Antes de sair colocando tomada smart em tudo, respeite esta lista de exceções técnicas:

1. **TVs OLED (LG, Samsung, Sony):** quando você desliga a TV pelo controle remoto, ela roda ciclos automáticos de **atualização/limpeza de pixels** nos primeiros 15 a 30 minutos para evitar *burn-in*. Cortar a energia imediatamente ao desligar a tela pode danificar o painel ao longo dos meses. Se quiser cortar energia de um rack com TV OLED, só faça isso **pelo menos 1 hora depois** que a potência cair para o mínimo de stand-by (ou na madrugada).
2. **Impressoras jato de tinta:** muitas impressoras fazem uma limpeza pesada de cabeçote gastando tinta cara toda vez que voltam da falta total de energia.
3. **Geladeira, freezer, aquário e equipamentos médicos:** nunca coloque em automação de desligamento.
4. **Roteador principal, modem e homelab:** precisam ficar contínuos (veja [quanto custa manter um homelab ligado 24h](/pt/quanto-custa-manter-um-homelab-ligado-24h-medindo-o-consumo-real) para otimizar sem desligar).
5. **Aparelhos de alta potência sem margem na tomada:** verifique sempre a corrente máxima da tomada inteligente (10A vs 16A/20A) e deixe folga de segurança para cargas resistivas (aquecedores, air fryer, forno).

---

## Como medir e automatizar no Home Assistant passo a passo

### Passo 1: Faça uma semana de auditoria com 1 ou 2 tomadas medidoras
Compre uma ou duas tomadas locais com medição de potência (`W`) e energia (`kWh`) compatíveis com [Home Assistant](/pt/home-assistant-para-iniciantes-instalacao-e-primeiros-dispositivos) (Zigbee via Zigbee2MQTT ou Wi-Fi local com ESPHome/Tasmota).
- Conecte a tomada antes do **filtro de linha do rack da sala** por 3 dias e anote quantos watts o conjunto consome às 3h da manhã.
- Depois mova para o **filtro de linha do escritório** por 3 dias e anote o consumo ocioso à noite.
- Só mantenha a tomada fixa onde a medição provou desperdício real (geralmente acima de 12 W a 15 W contínuos).

### Passo 2: Crie a automação segura de corte de stand-by
O segredo de uma automação que nunca irrita ninguém é **usar a própria leitura de potência (W) como prova de que o aparelho não está em uso**.

Por exemplo, na mesa do escritório:
- **Gatilho:** a potência medida (`sensor.escritorio_mesa_power`) fica **abaixo de 18 W** por **20 minutos seguidos** (isso prova que o computador foi desligado ou desconectado e só sobraram monitores, dock e caixas em stand-by).
- **Condição:** horário entre 20h e 7h (ou nenhum morador em casa / escritório sem presença).
- **Ação:** desliga `switch.escritorio_mesa`.
- **Religamento fácil:** liga automaticamente às 7h45 em dias úteis, ou com 1 clique em um botão físico Zigbee colado embaixo da mesa (ou ao detectar presença no escritório).

### Passo 3: Meça a economia real no Painel de Energia
No Home Assistant, vá em **Configurações > Painéis > Energia** e cadastre suas tomadas medidoras em **"Dispositivos individuais"** informando sua tarifa de kWh.
- Compare o consumo semanal **antes** da automação (semana de auditoria) com o consumo **depois** da automação.
- Lembre-se de descontar o consumo da própria tomada inteligente (geralmente **0,4 W a 1,0 W** em modelos Zigbee e **1,0 W a 1,8 W** em modelos Wi-Fi). Por isso, cortar um único carregador de 0,5 W com uma tomada de 1 W dá *prejuízo*; cortar um bloco de 25 W com uma tomada Zigbee de 0,5 W entrega economia líquida real de 24,5 W!

---

## Três blocos campeões de economia para começar hoje

1. **Bloco do Home Office (1 tomada + 1 filtro de linha):** monitores, dock, luminária, caixas de som e carregadores. Desliga à noite e nos fins de semana quando a potência cai abaixo do limite de uso.
2. **Bloco de Entretenimento da Sala:** TV box, console de jogos (desligado, nunca no meio de download/atualização), soundbar e subwoofer. Desliga de madrugada (1h às 7h) quando a potência está em nível de stand-by há mais de 45 minutos.
3. **Bancada da Cozinha (cafeteira / chaleira / purificador não refrigerado):** evita deixar aquecedor de cafeteira ligado por horas depois do café da manhã.

---

## Perguntas frequentes

### Tomada Zigbee ou Wi-Fi gasta menos energia própria?
Tomadas **Zigbee** costumam consumir menos em repouso (cerca de 0,4 W a 0,8 W) do que tomadas Wi-Fi (1 W a 1,8 W), além de funcionarem 100% localmente sem nuvem e reforçarem a malha Zigbee como roteadores.

### Cortar a energia da TV ou videogame todo dia estraga a fonte?
Desligar depois que o aparelho já foi colocado em stand-by pelo controle remoto (e respeitando a janela de limpeza de pixel em TVs OLED) não danifica fontes chaveadas modernas; na verdade, reduz o tempo de exposição da fonte a picos de tensão e surtos elétricos da madrugada. O que você **nunca** deve fazer é cortar a energia enquanto um console, computador ou NAS está ligado gravando dados em disco.

### Em quanto tempo uma tomada inteligente se paga cortando stand-by?
Se uma tomada Zigbee custa em torno de R$ 70 a R$ 100 e você a coloca em um filtro de linha que economiza 25 W durante 12 horas por dia (~110 kWh/ano, ou cerca de R$ 100/ano), ela se paga em menos de 12 meses e continua gerando economia líquida nos anos seguintes.

---

## Próximo passo prático

Pegue uma tomada com medição de energia hoje e ligue no filtro de linha da sua TV ou do seu escritório. Deixe medir por 48 horas sem automatizar nada e olhe o gráfico de watts na madrugada. Com o número real na mão, você saberá exatamente onde o corte automático traz economia de verdade.
