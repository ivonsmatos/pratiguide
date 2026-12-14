# Chuveiro, boiler e aquecedor no horário barato: automação com segurança

**Resposta direta:** Automatizar aquecimento de água (boiler elétrico, apoio elétrico de aquecedor solar ou recirculação) para rodar fora do horário de ponta (como na Tarifa Branca ou quando sobra geração de energia solar fotovoltaica) pode gerar economia real na conta de luz, mas exige hardware dimensionado para alta corrente (contatora no quadro elétrico comandada por relé smart, nunca tomada comum de 10A) e atenção sanitária à temperatura mínima da água para evitar proliferação de bactérias no reservatório. Já no chuveiro elétrico instantâneo comum, o foco seguro é monitoramento de consumo e alerta, e não corte brusco de carga no meio do banho.

---

## Pontos-chave

1. **Nunca ligue um boiler ou chuveiro elétrico direto em tomada smart ou relé de 10A/16A:** cargas resistivas de 2.500 W a 7.500 W exigem **contatora (chave magnética)** instalada no quadro elétrico por eletricista, acionada apenas na bobina por um relé local (Shelly, Sonoff DIN ou módulo Zigbee).
2. A economia só existe onde há **tarifa diferenciada por horário** (Tarifa Branca no Brasil) ou **excedente de geração solar fotovoltaica** (aquecer o boiler ao meio-dia usando energia própria em vez de puxar da rede à noite).
3. Em boilers com reservatório, respeite a **segurança sanitária contra *Legionella***: mantenha o termostato físico original intacto como trava de segurança e garanta ciclos regulares de aquecimento a 60 °C (nunca deixe água morna parada a 35–45 °C por dias).
4. Para chuveiros elétricos instantâneos (sem reservatório), não tente "cortar a energia no meio do banho" com automação; use sensores de corrente (pinça CT no quadro) para medir o custo real dos banhos e criar alertas educativos ou controle de horários fora da ponta.

---

## Quando automatizar o aquecimento de água realmente economiza dinheiro

No Brasil, o aquecimento de água responde por **20% a 35% da conta de luz** de uma residência típica. Porém, antes de instalar qualquer módulo no quadro de luz, verifique se o seu cenário gera economia real:

| Cenário da sua casa | Onde está a economia real | Vale automatizar? |
| :--- | :--- | :--- |
| **Boiler elétrico + Energia Solar (fotovoltaica)** | Ligar a resistência do boiler apenas entre 10h e 15h quando há sobra de geração solar (autoconsumo instantâneo, reduzindo custo de Fio B / rede) | **Sim, retorno altíssimo** |
| **Boiler elétrico + Tarifa Branca** | Programar o aquecimento para madrugada e horários fora de ponta (evitando o pico caro das 18h às 21h) | **Sim, economia direta** |
| **Apoio elétrico de aquecedor solar térmico** | Evitar que a resistência elétrica fique ligada 24h por esquecimento; acionar somente se a água estiver abaixo de X °C no fim da tarde em dias nublados | **Sim, evita desperdício enorme** |
| **Boiler elétrico + Tarifa Convencional (sem solar)** | Apenas reduzir perdas térmicas desligando o boiler durante viagens longas ou horários em que ninguém usa água quente por 18h+ | **Economia moderada** (bom para Modo Férias) |
| **Chuveiro elétrico comum + Tarifa Convencional** | Medir consumo real por banho e identificar desperdício (a água só esquenta na hora do banho; não há como "armazenar" calor) | **Apenas medição / alerta**, sem corte de carga |

---

## A regra elétrica que salva sua casa de incêndio: use CONTATORA

Esse é o ponto mais importante deste guia. Um boiler elétrico comum consome entre **2.500 W e 4.000 W** (12 A a 20 A em 220 V), e um chuveiro elétrico passa facilmente de **5.500 W a 7.500 W** (25 A a 35 A em 220 V).

Muitos módulos smart anunciam "16A" ou "20A" na caixa, mas esses relés minúsculos **não foram feitos para chavear cargas resistivas pesadas todos os dias** dentro de uma caixa fechada: os contatos superaquecem, colam ou derretem o plástico.

### A montagem profissional correta no quadro elétrico:
1. O circuito do boiler mantém seu **disjuntor exclusivo** e **dispositivo DR** conforme a norma (veja [como organizar o quadro de luz e entender DR e DPS](/pt/quadro-de-luz-organizado-etiquete-disjuntores-e-entenda-o-dr-e-o-dps)).
2. Um eletricista instala uma **contatora modular em trilho DIN** dimensionada com folga (por exemplo, contatora bipolar 25A ou 40A AC-1 para carga resistiva).
3. O relé inteligente local (como um Shelly Pro, módulo Zigbee DIN ou relé ESPHome) alimenta **apenas a bobina da contatora** (que consome menos de 5 W!).
4. O **termostato mecânico original do boiler continua ligado em série**: mesmo que o Home Assistant trave ou envie comando errado, o termostato físico desliga a resistência assim que a água atingir a temperatura segura.
5. Adicione um **botão físico (ou chave seletora Manual / Automático / Desligado)** no quadro ou perto do banheiro para que a família nunca fique sem banho quente se o servidor reiniciar.

---

## Como automatizar o apoio elétrico do aquecedor solar (o caso de ouro)

Quem tem aquecedor solar térmico com apoio elétrico (resistência dentro do boiler) costuma cair em duas armadilhas: ou esquece o disjuntor do apoio ligado o mês inteiro (gastando energia mesmo em dia de sol!), ou só lembra de ligar quando já entrou no banho gelado.

Com um **sensor de temperatura à prova d'água (DS18B20 via ESPHome ou sonda Zigbee)** encostado no poço termométrico do boiler + o relé comandando a contatora no [Home Assistant](/pt/home-assistant-para-iniciantes-instalacao-e-primeiros-dispositivos):

1. **Às 16h30 (fim da geração solar térmica):** o Home Assistant lê a temperatura real do topo do boiler.
2. **Se a água já está acima de 48 °C (dia de sol):** não faz nada (gasto zero de eletricidade!).
3. **Se a água está abaixo de 45 °C (dia nublado/chuvoso):** liga a contatora do apoio elétrico até atingir 55 °C (ou por no máximo 45 minutos, com desligamento automático garantido).
4. **Se o Modo Férias estiver ativo:** mantém a contatora desligada o tempo todo e só religa 3 horas antes da sua volta.
5. **Botão "Banho Extra / Boost":** um toque no dashboard ou em um botão Zigbee liga o apoio por 30 minutos e desliga sozinho depois, sem risco de esquecer ligado.

---

## Segurança sanitária: o cuidado obrigatório com *Legionella*

Água morna parada entre **25 °C e 45 °C** dentro de reservatórios térmicos cria ambiente favorável para a bactéria *Legionella* (que pode causar infecção pulmonar ao ser inalada no vapor do chuveiro).

Para economizar energia **sem correr risco sanitário**:
- Não programe o boiler para ficar dias seguidos apenas "morninho" a 40 °C.
- Crie uma automação semanal automática (**Ciclo Anti-Legionella**): uma vez por semana (por exemplo, domingo ao meio-dia no pico solar ou na madrugada de tarifa barata), aqueça o boiler até **60 °C** e mantenha por pelo menos 30 minutos antes de liberar o ciclo econômico normal.

---

## E no chuveiro elétrico comum? O que fazer com segurança

Em um [chuveiro elétrico instantâneo](/pt/chuveiro-que-nao-esquenta-ou-desarma-resistencia-fiacao-e-disjuntor), a potência é altíssima (5.500 W a 7.500 W) e não existe reservatório. **Nunca coloque relé barato na linha do chuveiro** e evite automações que cortam a água quente no meio do banho (além de ser perigoso no susto, gera atrito com toda a família).

O que funciona muito bem e com segurança total:
- **Pinça amperimétrica (CT clamp) no quadro elétrico** (como Shelly EM ou sensor Zigbee com pinça não invasiva no fio fase do chuveiro): mede exatamente quantos kWh e quantos reais cada banho custa, sem interromper nem tocar no fio de potência!
- **Alerta suave de tempo de banho:** quando a potência do chuveiro passa de 3.000 W por mais de 10 minutos, uma lâmpada discreta no teto pisca uma vez ou muda levemente de cor avisando que o tempo econômico acabou. Só essa visualização reduz o consumo em 15% a 25% nas casas com adolescentes.

---

## Checklist de segurança antes de ligar qualquer automação de aquecimento

- [ ] A carga pesada (boiler/aquecedor) passa por **contatora DIN** dimensionada com folga (e nunca direto no relé smart pequeno).
- [ ] O circuito tem **disjuntor dedicado + DR** funcionando e testado.
- [ ] O **termostato físico original** do boiler foi mantido intacto em série.
- [ ] Existe **chave física Manual/Automático** ou botão de emergência para não depender do Home Assistant.
- [ ] A automação tem **temporizador máximo de segurança (watchdog)** para desligar a contatora mesmo se o sensor de temperatura travar.
- [ ] O ciclo semanal a 60 °C está configurado em reservatórios térmicos.

---

## Perguntas frequentes

### Vale a pena migrar para a Tarifa Branca só por causa do boiler?
Faça a conta antes de pedir a troca na distribuidora! Na Tarifa Branca, a energia fica mais barata na madrugada e boa parte do dia, mas fica **muito mais cara no horário de ponta** (geralmente 3 horas no início da noite, de segunda a sexta). Se a sua casa consegue concentrar boiler, máquina de lavar e recarga fora da ponta (e não usa chuveiro elétrico nem ar-condicionado forte entre 18h e 21h), a Tarifa Branca compensa. Caso contrário, a tarifa convencional costuma sair mais barata.

### Posso automatizar aquecedor a gás de passagem?
Aquecedores a gás de passagem ligam automaticamente pela vazão da água e já consomem quase zero eletricidade em stand-by (e muitos modelos têm válvula de segurança própria que não gosta de corte abrupto de energia). Nesses casos, a automação útil e segura fica no monitoramento de consumo/temperatura ou em válvulas motorizadas de recirculação (quando o imóvel possui anel de água quente), sempre respeitando o manual do fabricante.

### Quanto custa montar o controle com contatora + relé local?
Uma boa contatora modular bipolar 25A/40A custa entre R$ 80 e R$ 160, e um relé local (Shelly ou Zigbee) entre R$ 80 e R$ 150, mais a mão de obra do eletricista. Em casas com apoio elétrico de aquecedor solar ou energia fotovoltaica, o conjunto costuma se pagar em poucos meses.

---

## Próximo passo prático

Se você tem boiler ou aquecedor solar com apoio elétrico, comece medindo durante 1 semana quantas horas por dia a resistência realmente fica ligada (usando uma pinça amperimétrica no quadro). Com os dados reais na mão, chame um eletricista para instalar a contatora com chave manual/automática e configure no Home Assistant a regra do horário solar ou fora de ponta.
