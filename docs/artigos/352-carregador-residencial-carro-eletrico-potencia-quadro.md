# Carregador residencial para carro elétrico: potência, cabo e quadro elétrico

**Resposta direta:** Para mais de 90% dos donos de carro elétrico ou híbrido plug-in no Brasil em 2026, um **wallbox monofásico ou bifásico de 7,4 kW (32A)** é o ponto ideal de custo-benefício e segurança: ele repõe cerca de **40 a 50 km de autonomia por hora** (carregando de 20% a 80% durante a madrugada em 4 a 6 horas) sem exigir reforma pesada no padrão de entrada da casa. Antes de comprar qualquer carregador, porém, você precisa conferir três itens no seu quadro elétrico conforme as normas **ABNT NBR 5410** e **ABNT NBR 17019**: capacidade disponível do disjuntor geral, espaço para um circuito dedicado com cabo adequado (normalmente 6 mm² para 32A em trechos curtos) e proteção obrigatória com **dispositivo DR adequado (Tipo B ou Tipo A + detecção 6 mA DC integrada no wallbox)** mais DPS contra surtos.

## Pontos-chave

1. Comprar um wallbox de 22 kW achando que vai carregar 3 vezes mais rápido quase sempre é desperdício: a maioria dos carros elétricos vendidos no Brasil tem carregador embarcado (OBC) limitado a **7,4 kW ou 11 kW** em corrente alternada (AC).
2. Carregador portátil em tomada doméstica comum de 10A/20A sem circuito dedicado e sem inspeção da fiação causa superaquecimento, derretimento de tomada e risco real de incêndio.
3. A norma brasileira **ABNT NBR 17019** exige circuito exclusivo saindo do quadro, aterramento funcional (TN-S ou TT), disjuntor termomagnético dedicado, proteção diferencial residual (DR) contra fugas AC e DC, e DPS.
4. Em condomínios, a instalação exige projeto técnico com ART/TRT e alinhamento prévio com o síndico (além de conferir a capacidade elétrica da garagem e se há necessidade de balanceamento dinâmico de carga).

## Comparativo de potências: portátil vs. wallbox 7,4 kW vs. 11 kW vs. 22 kW (Brasil 2026)

Os valores abaixo consideram preços médios de mercado no Brasil em 2026 (equipamento certificado + instalação elétrica padrão conforme NBR 17019 em distância de até 15 metros do quadro):

| Tipo de carregador AC | Potência e corrente | Tempo típico para repor 30 kWh (~200 km) | Cabo mínimo típico (até 15 m, cobre 70 °C) | Investimento médio (equip. + instalação, 2026) |
| --- | --- | --- | --- | --- |
| Portátil em tomada industrial CEE 16A (220V) dedicada | 3,5 kW (16A) | ~9,5 horas | 2,5 mm² ou 4 mm² (conforme queda de tensão) | R$ 1.200 a R$ 2.500 (se já veio com o carro, só a elétrica) |
| **Wallbox 7,4 kW (220V monofásico/bifásico)** | **7,4 kW (32A)** | **~4,5 horas** | **6 mm²** (ou 10 mm² em trechos longos > 25 m) | **R$ 3.800 a R$ 6.800** |
| Wallbox 11 kW (380V trifásico 16A/fase) | 11 kW (3×16A) | ~3,0 horas | 4 mm² (5 vias: 3F + N + T) | R$ 5.500 a R$ 9.500 |
| Wallbox 22 kW (380V trifásico 32A/fase) | 22 kW (3×32A) | ~1,6 hora (só se o carro aceitar 22 kW AC!) | 6 mm² ou 10 mm² (5 vias) | R$ 7.500 a R$ 14.000 |

**Verifique o limite do seu carro antes de comprar:** modelos populares no Brasil (como BYD Dolphin, Dolphin Mini, Yuan Plus, GWM Ora 03, Volvo EX30 Core, Peugeot e-2008) aceitam entre **6,6 kW e 11 kW** em AC. Se o carro aceita no máximo 7 kW em AC, ligar em um wallbox de 22 kW não vai acelerar um único minuto.

## Por que o wallbox é mais seguro que a tomada comum da garagem

Uma tomada residencial de 10A ou 20A (padrão NBR 14136) foi projetada para picos curtos (como um ferro de passar ou secador ligado por 15 minutos), **não** para puxar corrente contínua máxima por 10 horas seguidas todas as noites. Em tomadas antigas com parafusos frouxos ou fiação de 2,5 mm² compartilhada com outras tomadas da garagem, a resistência de contato aquece os terminais e carboniza o plástico.

Um wallbox certificado (com conector **Tipo 2**, padrão europeu adotado pela maioria dos carros elétricos no Brasil) adiciona camadas essenciais de segurança:
- **Comunicação constante com o carro (piloto de controle):** o cabo só fica energizado depois que o conector trava fisicamente no veículo e o carro confirma que o aterramento está íntegro.
- **Proteção contra fuga de corrente contínua (6 mA DC):** baterias de veículos elétricos operam em corrente contínua de alta tensão; uma falha no retificador interno pode vazar corrente DC para a rede AC e "cegar" um disjuntor DR comum (Tipo AC). Por isso a NBR 17019 exige **DR Tipo B** ou **DR Tipo A combinado com sensor interno de 6 mA DC** certificado no wallbox.
- **Balanceamento dinâmico de carga (Dynamic Load Balancing / DLB):** modelos com TC (transformador de corrente) no cabo de entrada da casa reduzem automaticamente a potência de recarga quando você liga o chuveiro ou o forno elétrico, evitando que o disjuntor geral desarme.

## Checklist do quadro elétrico antes de contratar a instalação

Peça a um eletricista qualificado ou engenheiro eletricista para verificar estes 6 itens no seu imóvel antes de comprar o carregador:

1. **Tipo de fornecimento da concessionária:** monofásico (127V ou 220V), bifásico (127/220V) ou trifásico (220/380V ou 127/220V). Em regiões onde a fase-neutro é 127V (como São Paulo capital e Rio de Janeiro), um wallbox 7,4 kW exige **220V entre duas fases (bifásico)**, pois em 127V a potência cai pela metade (~3,7 kW) ou muitos wallboxes nem ligam.
2. **Corrente do disjuntor geral do padrão de entrada:** se o seu disjuntor geral for de 40A ou 50A e a casa já usa dois chuveiros elétricos, pode ser necessário usar wallbox com **balanceamento dinâmico (DLB)** ou programar o carregador para 16A/20A de madrugada, ou solicitar aumento de carga na concessionária.
3. **Aterramento real e medido:** a maioria dos carregadores (especialmente portáteis e wallboxes modernos) **recusa iniciar a carga** se não houver aterramento adequado ou se a resistência de aterramento estiver fora do padrão. Nunca faça "gambiarra" ligando o terra no neutro dentro da tomada.
4. **Bitola do cabo e queda de tensão:** em casas onde a garagem fica a 30 ou 40 metros do quadro principal (comum em condomínios), cabo de 6 mm² pode ter queda de tensão acima do limite da NBR 5410 (4%), exigindo subir para **10 mm²** mesmo em 32A.
5. **Proteções dedicadas no quadro (quadro auxiliar ou principal):** disjuntor exclusivo (ex.: 40A curva C para carga contínua de 32A, respeitando a capacidade do cabo), **DR Tipo A ou Tipo B** dedicado a esse circuito e **DPS (Dispositivo de Proteção contra Surtos)** classe II.
6. **Proteção física (IP54/IP65):** se o wallbox ficar em área sujeita a chuva ou lavagem de garagem, confirme grau de proteção mínimo **IP54** (ou IP65 para tempo aberto).

## Em condomínio: os 3 cuidados para aprovar sem conflito

Em prédios no Brasil, instalar carregador na vaga exige cuidado extra com a infraestrutura coletiva e com normas estaduais de prevenção contra incêndio (como pareceres técnicos dos Corpos de Bombeiros estaduais atualizados entre 2024 e 2026):
- **Medição individual:** sempre que possível, puxe o circuito a partir do seu próprio medidor (relógio) no quadro de medição do prédio (com aprovação do condomínio e ART) ou use wallbox com medidor calibrado/RFID para rateio justo.
- **Não improvise em tomada de limpeza da garagem:** além de proibido na maioria das convenções, a fiação das tomadas comuns de garagem quase nunca suporta carga contínua de veículo elétrico.
- **Avalie estudo de demanda coletiva:** se vários moradores vão comprar carro elétrico, um sistema com gerenciamento de carga coletivo evita sobrecarga no transformador do prédio.

## Limite técnico e de segurança obrigatório

- **Instalação de carregador de veículo elétrico NÃO é tarefa de bricolagem (faça você mesmo):** envolve corrente contínua elevada por várias horas seguidas, risco de arco elétrico, choque fatal e incêndio por torque incorreto nos bornes. Exija sempre profissional habilitado (eletrotécnico com CFT/TRT ou engenheiro eletricista com CREA/ART) seguindo rigorosamente a **ABNT NBR 5410** e a **ABNT NBR 17019**.
- **Nunca use extensões comuns, adaptadores "T" (benjamim) nem cabos enrolados em carretel** durante a recarga (cabo enrolado sob alta corrente cria efeito indutivo e superaquece até derreter a isolação).

## Perguntas frequentes (FAQ)

### Preciso obrigatoriamente de um wallbox de 7,4 kW se eu rodo apenas 30 km por dia?
Não obrigatoriamente. Quem roda 30 km/dia consome cerca de 5 kWh por dia, que podem ser repostos em menos de 2 horas em uma tomada industrial dedicada de 16A (3,5 kW) corretamente instalada com circuito exclusivo, cabo dimensionado, aterramento, disjuntor e DR. O wallbox de 7,4 kW entra quando você quer recarga rápida de emergência, mais conforto (cabo sempre pronto na parede) e proteção DC integrada.

### Posso instalar o wallbox sozinho se já tiver uma tomada 220V na garagem?
Não. Mesmo que exista uma tomada 220V na garagem, ela provavelmente usa cabo de 2,5 mm² (limite ~20A intermitente), compartilha circuito com outros pontos e não tem DR Tipo A/B dedicado. O wallbox de 7,4 kW exige circuito exclusivo saindo do quadro, dimensionado e apertado com torque adequado por profissional qualificado.

### O carregador residencial aumenta muito a conta de luz?
Ele aumenta exatamente na proporção dos kWh que você consome rodando (+10% a 12% de perda de conversão AC). Para 1.000 km/mês (~170 kWh na tomada), o acréscimo médio no Brasil em 2026 fica em torno de R$ 150 a R$ 170/mês, substituindo R$ 500 a R$ 600 de gasolina.

### Vale a pena comprar wallbox com controle por aplicativo e agendamento de horário?
Sim. O agendamento permite programar o início da carga para a madrugada (quando a casa não está usando chuveiro/forno e a rede está mais folgada, além de aproveitar a Tarifa Branca se você aderir a ela) e o cartão RFID ou travamento por app impede que terceiros usem seu carregador em garagens compartilhadas.

## Próximo passo

Abra o manual do seu veículo elétrico (ou do modelo que pretende comprar) para confirmar a potência máxima de carregamento AC suportada, fotografe a etiqueta do disjuntor geral da sua casa e peça a um eletricista qualificado um orçamento formal especificando **NBR 17019, cabo dimensionado, DR adequado e DPS**.
