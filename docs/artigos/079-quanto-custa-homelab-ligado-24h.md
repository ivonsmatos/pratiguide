# Quanto custa manter um homelab ligado 24h? Medindo o consumo real

**Resposta direta:** Um homelab doméstico bem escolhido (como um mini PC moderno com SSD ou um Raspberry Pi) consome entre **5 W e 18 W** na maior parte do dia, o que custa aproximadamente **R$ 4 a R$ 14 por mês** na tarifa residencial brasileira média (considerando R$ 0,95 a R$ 1,10 por kWh com impostos). Já um servidor corporativo usado (rack/torre Xeon antigo) ou um desktop gamer reaproveitado com placa de vídeo dedicada facilmente consome de **70 W a 150 W** contínuos, elevando a conta em **R$ 50 a R$ 115 por mês**. Medir o consumo real na tomada por 7 dias é a única forma confiável de saber quanto seu servidor realmente custa.

## O essencial em quatro pontos

1. **A potência da fonte não é o consumo real:** uma fonte de 500 W não gasta 500 W o tempo todo; o que importa é o consumo **em repouso (idle)**, pois um homelab passa mais de 90% das 24 horas quase ocioso.
2. **A fórmula mensal é direta:** basta multiplicar a potência média em watts (W) por `0,72` (720 horas no mês divididas por 1.000) e depois multiplicar pela tarifa final em reais do kWh da sua conta de luz (incluindo ICMS, PIS/COFINS e bandeira tarifária).
3. **Cada HD mecânico de 3,5 polegadas soma consumo contínuo:** um disco girando 24h consome cerca de 5 W a 8 W; montar um NAS com 6 HDs antigos custa bem mais na conta de luz do que 2 HDs maiores modernos.
4. **O barato na compra pode sair caro no primeiro ano:** um servidor de sucata corporativa de R$ 800 que gasta 110 W paga quase o preço de um mini PC novo em menos de 12 meses só de energia elétrica.

## Por que tanta gente erra o cálculo antes de montar o homelab

Quando alguém decide montar o primeiro servidor caseiro seguindo [O que é homelab e como começar do zero com o que você já tem](/pt/o-que-e-homelab-e-como-comecar-do-zero-com-o-que-voce-ja-tem), costuma cometer um de dois erros opostos: ou acha que qualquer computador ligado 24 horas vai dobrar a conta de luz da casa, ou reaproveita um desktop antigo com fonte ineficiente e quatro HDs velhos sem perceber que está gastando R$ 90 por mês para rodar três contêineres leves.

A verdade aparece quando você mede o consumo real na tomada. A potência declarada na etiqueta da fonte ("600 W") ou o TDP do processador ("65 W") mostram apenas o teto sob carga máxima ou a capacidade de dissipação térmica, nunca o que o equipamento puxa da tomada às 3h da madrugada enquanto apenas mantém o Pi-hole, o Home Assistant e o cofre de senhas em espera.

## Tabela de referência: quanto custa cada tipo de homelab no Brasil

Para comparar de forma realista no Brasil, usamos uma tarifa média residencial completa de **R$ 1,00 por kWh** (valor próximo à média final com tributos em grande parte das distribuidoras brasileiras; se na sua conta o kWh final custar R$ 0,85 ou R$ 1,25, basta ajustar proporcionalmente):

| Perfil de equipamento (ligado 24h / 720h por mês) | Consumo médio real (W) | Consumo mensal (kWh) | Custo estimado por mês (a R$ 1,00/kWh) | Custo estimado em 1 ano |
| :--- | :--- | :--- | :--- | :--- |
| Raspberry Pi 4 ou 5 com SSD USB | 4 W a 7 W | 2,9 a 5,0 kWh | R$ 2,90 a R$ 5,00 | R$ 35 a R$ 60 |
| Mini PC moderno (Intel N100 / N150) com NVMe | 8 W a 14 W | 5,8 a 10,1 kWh | R$ 5,80 a R$ 10,10 | R$ 70 a R$ 121 |
| Mini PC corporativo usado (OptiPlex/ThinkCentre i5 8ª a 10ª ger.) | 10 W a 20 W | 7,2 a 14,4 kWh | R$ 7,20 a R$ 14,40 | R$ 86 a R$ 173 |
| Notebook antigo com tela desligada e bateria preservada | 12 W a 22 W | 8,6 a 15,8 kWh | R$ 8,60 a R$ 15,80 | R$ 103 a R$ 190 |
| NAS dedicado de 2 a 4 baias (Synology/TrueNAS leve + 2 a 4 HDs) | 25 W a 45 W | 18,0 a 32,4 kWh | R$ 18,00 a R$ 32,40 | R$ 216 a R$ 389 |
| PC desktop antigo (fonte comum + CPU antigo + GPU discreta) | 60 W a 110 W | 43,2 a 79,2 kWh | R$ 43,20 a R$ 79,20 | R$ 518 a R$ 950 |
| Servidor rack empresarial usado (Dell PowerEdge / HP ProLiant antigo) | 110 W a 220 W | 79,2 a 158,4 kWh | R$ 79,20 a R$ 158,40 | R$ 950 a R$ 1.900 |

Percebeu a diferença? Em um único ano, trocar um servidor rack velho de 140 W por um mini PC moderno de 12 W economiza cerca de **R$ 1.100 por ano**, o que praticamente paga o equipamento novo inteiro, além de eliminar o barulho de ventoinha e o calor no quarto. Se você ainda está na fase de escolha de máquina, vale comparar os detalhes em [Mini PC ou PC antigo para homelab: como escolher sem gastar à toa](/pt/mini-pc-ou-pc-antigo-para-homelab-como-escolher-sem-gastar-a-toa).

## Passo a passo para medir o consumo real do seu servidor em casa

### Passo 1: Descubra o preço REAL do seu kWh na conta de luz

Não olhe apenas a tarifa base da ANEEL na primeira linha da fatura, porque ela vem sem impostos. Faça a conta exata usando sua última fatura de energia elétrica:

1. Pegue o **valor total pago** da conta (subtraindo apenas a taxa fixa de iluminação pública/COSIP, que não muda com o consumo).
2. Divida pelo **total de kWh consumidos** naquele mês.
3. Exemplo: fatura de R$ 340 menos R$ 25 de iluminação pública = R$ 315; consumo de 300 kWh. Logo, seu kWh real custa **R$ 1,05**.

### Passo 2: Use um medidor de tomada (Wattímetro) ou tomada local com medição

Estimativas de software dentro do Linux (como leitura de pacote da CPU) não contam as perdas da fonte de alimentação, da placa-mãe, dos HDs nem da ventoinha. Para medir o que realmente gira o relógio da distribuidora, você precisa medir **na tomada**:

- **Medidor digital de tomada (wattímetro plug-in):** barato, basta ligar na tomada, plugar o servidor (ou a régua do homelab inteiro: mini PC + switch + roteador + NAS) e deixar medir o acumulado em kWh.
- **Tomada inteligente com medição de energia local (Zigbee ou Wi-Fi local com Tasmota/ESPHome):** integra no Home Assistant e desenha o gráfico de consumo por hora e por mês, como explicamos em [Tomadas com medição de energia: descubra o vilão da conta de luz](/pt/tomadas-com-medicao-de-energia-descubra-o-vilao-da-conta-de-luz). **Dica de segurança:** desative ou oculte o botão de "desligar" dessa tomada no painel para ninguém cortar a energia do servidor sem querer!

### Passo 3: Meça durante 7 dias seguidos (não só por 5 minutos)

Medir por dois minutos engana porque você pode pegar o servidor no meio de uma rotina de backup, na indexação do Immich ou totalmente parado. Deixe o wattímetro acumulando kWh por **7 dias completos (168 horas)** durante uma semana normal de uso da família.

Depois faça a conta simples:

- `kWh_mensal = (kWh_em_7_dias / 7) * 30`
- `Custo_mensal = kWh_mensal * Preço_real_do_kWh`

Exemplo prático: se em 7 dias seu mini PC + NAS de 2 HDs acumulou **4,9 kWh**, a média é `0,7 kWh/dia`, ou **21 kWh por mês**. Multiplicando por R$ 1,05/kWh, o custo real do seu homelab inteiro é **R$ 22,05 por mês** (menos do que uma única assinatura mensal de nuvem de 2 TB ou streaming).

### Passo 4: Inclua o nobreak (UPS) e a rede se quiser o custo total do rack

Muita gente mede apenas o mini PC e esquece que um nobreak antigo pode consumir sozinho de 8 W a 15 W extras em perdas do inversor e carga constante da bateria, e um switch PoE gerenciável antigo pode puxar mais 15 W a 25 W. Medir na saída da tomada principal (antes da régua ou do nobreak) revela o custo real completo do cantinho do homelab.

### Passo 5: Otimize o consumo em repouso sem perder desempenho

Se o seu servidor gastou mais do que você esperava na medição de 7 dias, sete ajustes gratuitos costumam cortar de 20% a 45% do consumo na tomada:

1. **Retire a placa de vídeo dedicada (GPU) se não usar para IA pesada:** uma GPU antiga parada em idle consome sozinha de 15 W a 35 W. Para transcodificação de vídeo (Jellyfin/Immich), o vídeo integrado Intel Quick Sync gasta quase zero.
2. **Ative estados profundos de economia (C-States e ASPM) na BIOS/UEFI:** no Linux, rode `powertop` para conferir se o processador está entrando em C-States mais profundos (como C6/C8/C10) quando ocioso; um único adaptador PCIe ou ajuste de energia desativado na BIOS impede a CPU de descansar.
3. **Ajuste o governador da CPU para `powersave` ou `ondemand`:** evita manter o clock no máximo às 4h da manhã sem nenhum usuário conectado.
4. **Consolide vários HDs pequenos em menos HDs maiores:** trocar quatro HDs velhos de 2 TB por dois HDs modernos de 8 TB em espelhamento entrega o mesmo espaço útil (simule na [Calculadora de NAS e RAID](/pt/ferramentas/calculadora-nas-raid)) cortando metade do consumo e do calor dos discos.
5. **Configure repouso de discos (spindown) com critério em NAS de arquivo frio:** em servidores de backup e mídia que só são acessados à noite, colocar HDs secundários para hibernar após 30 minutos ociosos (mantendo o sistema, Docker e logs no SSD!) economiza bastante energia. Evite spindown agressivo de 5 minutos, que liga e desliga o motor dezenas de vezes ao dia e desgasta o HD.
6. **Troque fontes genéricas velhas por fontes eficientes (80 Plus Gold ou fonte externa de mini PC):** uma fonte ATX de 650 W barata rodando com carga de 25 W (menos de 5% da capacidade) tem eficiência péssima (~60%), desperdiçando muita energia em calor.
7. **Desligue o servidor de laboratório secundário fora de horário de uso:** se você tem um segundo PC só para testes pesados ou backup semanal, use **Wake-on-LAN (WoL)** ou agendamento automático (RTC Wake) para ligá-lo apenas duas vezes por semana, fazer o backup e desligar sozinho.

## Quando o homelab se paga na conta mensal da família

Somar as contas de cabeça ajuda a colocar o gasto de energia na perspectiva correta. Um homelab eficiente que gasta R$ 12 a R$ 25 por mês em eletricidade substitui facilmente:

- Plano de armazenamento de 2 TB para fotos e arquivos da família (R$ 35 a R$ 50/mês).
- Cofre de senhas familiar (R$ 15 a R$ 25/mês).
- Bloqueador de anúncios na rede inteira e automação local sem assinaturas de câmeras/nuvem.

Ou seja: desde que você escolha hardware eficiente (ou otimize o que já tem), o consumo de energia de um homelab moderno raramente é um vilão na conta de luz.

## Perguntas frequentes

### Deixar um mini PC ou NAS ligado 24 horas estraga o computador mais rápido?

Não. Componentes eletrônicos modernos e discos feitos para NAS (como WD Red Plus ou Seagate IronWolf) foram projetados para operar em temperatura constante. Ciclos frequentes de liga/desliga diários com variação térmica brusca costumam estressar mais capacitores e motores de HD do que operação estável em local ventilado e limpo.

### Vale a pena desligar o homelab toda madrugada para economizar luz?

Para um mini PC que consome 10 W (R$ 7/mês), desligar 8 horas por noite economizaria apenas cerca de R$ 2,30 por mês e ainda impediria backups noturnos, sincronização de fotos do celular carregando, Pi-hole e automações do Home Assistant. Só compensa agendar desligamento noturno em máquinas pesadas secundárias (acima de 60 W) que não hospedam serviços essenciais da casa.

### Energia solar em casa zera o custo do homelab?

Se você possui sistema fotovoltaico com créditos de compensação (geração distribuída), a energia gerada durante o dia compensa grande parte do consumo noturno do homelab, deixando o custo marginal próximo das taxas mínimas e fio B da sua distribuidora. Ainda assim, hardware eficiente continua valendo muito a pena porque gera menos calor, menos ruído e aumenta a autonomia do nobreak quando falta luz.

### Um nobreak (UPS) simples aguenta quanto tempo um mini PC de 12 W?

Um nobreak doméstico comum de 600 VA com bateria nova (12V 7Ah) costuma segurar um conjunto leve de roteador + mini PC (total ~25 W a 30 W) por cerca de 40 minutos a 1 hora e meia, tempo mais do que suficiente para atravessar piscadas de luz ou disparar um desligamento seguro automático antes de a bateria acabar.

## Fontes consultadas

- ANEEL: Tarifas Residenciais e Bandeiras Tarifárias no Brasil (https://www.gov.br/aneel/)
- Linux Kernel Documentation: CPU Frequency Scaling and PowerTop Power Management (https://www.kernel.org/doc/html/latest/admin-guide/pm/)
- Procel / Eletrobras: Cálculo de Consumo Elétrico Residencial (kWh) (https://www.procelinfo.com.br/)

## Próximo passo

Revise a escolha do hardware econômico em [Mini PC ou PC antigo para homelab: como escolher sem gastar à toa](/pt/mini-pc-ou-pc-antigo-para-homelab-como-escolher-sem-gastar-a-toa) e planeje a quantidade ideal de discos na [Calculadora de NAS e RAID](/pt/ferramentas/calculadora-nas-raid), mantendo a base sólida de [O que é homelab e como começar do zero com o que você já tem](/pt/o-que-e-homelab-e-como-comecar-do-zero-com-o-que-voce-ja-tem). Quando seu servidor já estiver rápido e econômico, veja se faz sentido acelerar a rede interna em [Rede 2,5 GbE em casa: quando o upgrade faz diferença no NAS](/pt/rede-2-5-gbe-em-casa-quando-o-upgrade-faz-diferenca-no-nas) ou explore todos os guias em [Homelab, Self-hosting e NAS](/pt/homelab-self-hosting-nas).
