# Sensor de qualidade do ar em casa: CO2, umidade e quando ventilar

**Resposta direta:** Monitorar CO2 real (com sensor NDIR, não apenas "eCO2" estimado) e umidade relativa dentro de casa mostra exatamente quando o quarto ou o escritório fechados com ar-condicionado precisam de renovação de ar, evitando sonolência, dor de cabeça, queda de foco e surgimento de mofo silencioso. Como referência prática, mantenha o CO2 abaixo de 800 a 1.000 ppm (acima de 1.200 ppm a cognição e o descanso pioram visivelmente, exigindo abrir a janela por 5 a 10 minutos) e a umidade relativa entre 40% e 60% (acima de 65% por horas seguidas favorece ácaros e bolor em armários e paredes).

## Pontos-chave

1. **Cuidado com a pegadinha do "eCO2" barato:** muitos sensores baratos de R$ 50 dizem medir CO2, mas na verdade medem apenas compostos voláteis (VOC) e "chutam" um CO2 equivalente que dispara quando você passa álcool em gel ou perfume; para medir CO2 de verdade, exija tecnologia **NDIR** (como Sensirion **SCD40/SCD41** ou Senseair **S8**).
2. Quarto fechado com duas pessoas dormindo e ar-condicionado split ligado facilmente ultrapassa **1.800 a 2.500 ppm de CO2** no meio da madrugada, porque o split apenas resfria e recircula o mesmo ar interno sem trazer oxigênio de fora.
3. Ventilação cruzada curta (abrir duas janelas opostas por apenas 5 a 10 minutos) derruba o CO2 de 1.800 ppm para ~500 ppm sem esquentar muito as paredes nem desperdiçar energia do ar-condicionado.
4. Controlar umidade relativa (entre **40% e 60%**) no Home Assistant permite ligar automaticamente o desumidificador ou exaustor do banheiro exatamente quando passa de 65% e desligar quando volta para 55%.
5. Se você mora perto de avenidas movimentadas, queimadas ou cozinhas sem exaustão externa, adicionar medição de partículas finas (**PM2.5**) avisa quando **fechar** a janela e ligar um purificador de ar com filtro HEPA.

## Por que o ar dentro de casa costuma ser pior do que o da rua

Passamos cerca de 80% a 90% do tempo em ambientes fechados, e no Brasil o uso crescente de janelas acústicas bem vedadas e ar-condicionado split criou um efeito colateral invisível: **o ar interno não se renova**.

Um ar-condicionado split comum **não puxa ar da rua**. Ele pega o ar do próprio quarto, passa pela serpentina fria e devolve o mesmo ar resfriado. A cada respiração, nós exalamos gás carbônico (CO2) e vapor d'água. Em um escritório pequeno de 9 m² com porta e janela fechadas, uma única pessoa faz o nível de CO2 saltar de 450 ppm (ar externo) para mais de 1.400 ppm em menos de duas horas. O corpo responde com bocejos, sensação de cabeça pesada e cansaço que quase todo mundo atribui ao café fraco ou à tela do computador.

## Entendendo os 4 parâmetros que realmente importam

| Parâmetro | Faixa saudável em casa | Zona de alerta (agir!) | O que causa o aumento |
| --- | --- | --- | --- |
| **CO2 (Dióxido de Carbono real, NDIR)** | **420 a 800 ppm** (ótimo); até **1.000 ppm** (aceitável) | **> 1.200 ppm:** abrir janela / ventilar; **> 1.800 ppm:** ar muito viciado | Respiração humana em cômodo fechado sem renovação de ar |
| **Umidade Relativa (UR)** | **40% a 60%** | **> 65% constante:** risco alto de mofo e ácaros; **< 30%:** ressecamento nasal e garganta seca | Banho quente, chuva contínua, roupas secando dentro de casa, pouca ventilação (ou clima muito seco no inverno do Centro-Oeste/Sudeste) |
| **PM2.5 (Partículas finas <= 2,5 µm)** | **0 a 12 µg/m³** (OMS recomenda média 24h <= 15 µg/m³) | **> 25 a 35 µg/m³:** ligar purificador HEPA / fechar janelas | Fritura no fogão (pico gigante!), fumaça de queimadas, poeira de obra, trânsito intenso |
| **VOC / NOx (Compostos Orgânicos Voláteis)** | Índice estável baixo (em torno de 100 no índice Sensirion) | Picos bruscos > 250 | Tinta fresca, móveis novos de MDF, produtos de limpeza fortes, desodorante spray, fumaça de cozinha |

**Atenção de segurança vital:** sensor de CO2 **NÃO detecta monóxido de carbono (CO)**! Monóxido de carbono é um gás tóxico letal sem cheiro produzido por queima incompleta (aquecedor a gás desregulado, fogão ou carro ligado em garagem fechada). Se você usa aquecedor a gás em apartamento, precisa de um **alarme dedicado certificado de Monóxido de Carbono (CO)**, nunca substitua por um monitor de CO2!

## Como escolher um sensor de qualidade do ar que não mente

### 1. O requisito número 1 para CO2: sensor NDIR (ou fotoacústico real)

Desconfie de aparelhos baratinhos de R$ 40 a R$ 90 que prometem "medir CO2, TVOC, formaldeído e temperatura tudo em um" sem informar o chip interno. Eles usam sensores químicos baratos que estimam um *eCO2* totalmente impreciso.

Os chips reais e confiáveis usados em monitores respeitados e projetos DIY incluem:

* **Sensirion SCD40 / SCD41** (fotoacústico NDIR compacto, excelente precisão e fácil de ligar no ESP32).
* **Senseair S8** (NDIR óptico clássico usado em monitores profissionais como AirGradient).
* **Sensirion SEN55 / SPS30** ou **Plantower PMS5003** para partículas finas **PM2.5**.

### 2. Modelos prontos locais (compatíveis com Home Assistant) vs. Faça Você Mesmo

* **Opções prontas 100% locais:** monitores como **AirGradient ONE** (open source, já vem com Senseair S8 + PMS5003 + Sensirion SHT40 e roda ESPHome nativamente!), **Apollo Automation AIR-1** (também ESPHome nativo) ou **Qingping Air Monitor Lite** (integração local via HomeKit/Xiaomi no Home Assistant) e **IKEA Vindstyrka** (Zigbee excelente para PM2.5, temperatura, umidade e VOC, embora sem CO2).
* **Montar o seu com ESP32 + ESPHome (~R$ 130 a R$ 220):** combinando um ESP32 com um módulo **Sensirion SCD41** (I2C, apenas 4 fios!) seguindo nosso guia de [ESPHome para iniciantes com ESP32](/pt/esphome-para-iniciantes-faca-seu-proprio-sensor-com-esp32), você cria um sensor de CO2 real + temperatura + umidade 100% local integrado ao Home Assistant!
* **Se você só quer monitorar umidade e temperatura (para mofo e conforto):** sensores Zigbee simples (Aqara, Sonoff SNZB-02D com tela) ou Bluetooth (Xiaomi LYWSD03MMC via Bluetooth Proxy) já resolvem por R$ 45 a R$ 90 cada cômodo.

## Onde colocar o sensor (e o erro da calibração automática ABC)

Para leituras confiáveis, evite colocar o sensor em lugares que enganam a medição:

* **Não coloque colado na sua frente a 30 cm do rosto na mesa:** sua respiração direta joga CO2 para 3.000 ppm em segundos, dando falso alarme. Posicione a **1 a 2 metros de distância**, em altura média (1 m a 1,5 m do chão).
* **Longe da janela aberta e fora do jato direto do ar-condicionado:** vento direto mascara o ar estagnado do resto do cômodo.
* **Entenda a calibração automática (ABC - Automatic Baseline Calibration):** a maioria dos sensores NDIR pressupõe que o ambiente atinge o nível do ar externo (~420 ppm) pelo menos uma vez a cada 7 dias para se autocalibrar. Se um quarto **nunca** é ventilado por semanas, a calibração deriva para baixo. Abra as janelas por 15 minutos pelo menos uma vez por semana (ou leve o sensor perto de uma janela aberta) para manter a leitura afiada.

## Automações locais úteis no Home Assistant (sem virar notificação chata)

O objetivo de medir qualidade do ar não é ficar olhando gráfico o dia inteiro, mas receber **avisos pontuais** ou acionar aparelhos automaticamente:

1. **Alerta inteligente de ventilação no escritório (com histerese):** só notifique (ou pisque discretamente uma luminária LED em âmbar) se o CO2 ficar **acima de 1.100 ppm por 15 minutos seguidos** *enquanto houver alguém no escritório*, e silencie novos alertas pelas próximas 2 horas.
2. **Exaustor automático do banheiro por umidade:** se a umidade do banheiro subir mais de 15% acima da umidade do corredor (ou passar de 70%), ligue o exaustor ligado a um relé Zigbee/ESPHome; desligue automaticamente quando voltar abaixo de 60% (ou após 25 minutos máximo).
3. **Desumidificador no quarto/closet contra mofo:** com uma tomada inteligente Zigbee medindo energia, ligue o desumidificador quando a umidade ficar acima de 65% por 30 minutos e desligue ao baixar para 55%, reduzindo mofo em roupas e paredes (combine com os cuidados de vedação em [janela que deixa vento ou umidade entrar](/pt/janela-que-nao-fecha-ou-deixa-vento-entrar-vedacao-e-ajuste-de)).
4. **Alerta de fumaça da cozinha / queimadas (PM2.5):** se PM2.5 passar de 35 µg/m³ na cozinha ao fritar algo, avise para ligar a coifa no máximo (veja também [limpeza de geladeira, ar-condicionado e coifa](/pt/geladeira-ar-condicionado-e-coifa-limpeza-que-reduz-consumo-e-quebra)) ou ative o purificador de ar na velocidade média até baixar para menos de 12 µg/m³.

Você pode exibir o resumo por cômodo em um cartão limpo no seu [dashboard da casa no tablet](/pt/dashboard-da-casa-no-tablet-painel-simples-para-a-familia-inteira-usar), usando cores simples: verde (bom), amarelo (ventilar em breve) e vermelho (abrir janela agora).

## Perguntas frequentes (FAQ)

### Dormir com o ar-condicionado ligado exige deixar uma fresta na janela?

Em quartos pequenos com duas pessoas, deixar uma pequena fresta de 2 a 3 cm na porta do quarto (permitindo troca lenta com o corredor) ou ventilar bem o quarto por 10 minutos antes de dormir já reduz drasticamente o pico de CO2 na madrugada com impacto quase nulo no consumo do ar-condicionado inverter.

### Plantas dentro do quarto resolvem o CO2 alto durante a noite?

Não. Embora plantas façam fotossíntese durante o dia (com boa luz), a quantidade de CO2 absorvida por alguns vasos domésticos é minúscula perto do que um adulto exala respirando (e à noite, no escuro, a maioria das plantas também respira). A única solução real para baixar CO2 rapidamente é **trocar o ar com o exterior** (janelas abertas ou ventilação mecânica com renovação de ar).

### Purificador de ar com filtro HEPA abaixa o nível de CO2?

**Não!** Filtros HEPA são excelentes para remover **partículas sólidas** (PM2.5, poeira, pólen, fumaça de queimada e pelos), e filtros de carvão ativado ajudam com odores e VOCs, mas **nenhum purificador doméstico filtra gás CO2**. Para baixar CO2 só existe ventilação com ar externo fresco.

### Qual é o nível de CO2 perigoso à saúde imediata?

Níveis domésticos de 1.200 a 2.500 ppm não causam intoxicação aguda fatal, mas prejudicam mensuravelmente a qualidade do sono, a concentração, a tomada de decisão e aumentam a sensação de fadiga e dor de cabeça (e indicam alta fração de ar reinalado, o que também facilita transmissão de vírus respiratórios quando alguém em casa está gripado). Acima de 5.000 ppm (raro em casas, comum em ambientes industriais confinados) já entra em limite ocupacional de risco.

## Fontes

* [World Health Organization (WHO): Global Air Quality Guidelines (PM2.5 and Indoor Air)](https://www.who.int/publications/i/item/9789240034228) (Organização Mundial da Saúde)
* [ASHRAE: Ventilation for Acceptable Indoor Air Quality (Standard 62.2 / Position Document on Indoor CO2)](https://www.ashrae.org/technical-resources/standards-and-guidelines) (ASHRAE)
* [Harvard T.H. Chan School of Public Health: COGfx Study on Indoor CO2, Ventilation and Cognitive Function](https://cogfx.sph.harvard.edu/) (Harvard University)
* [AirGradient Open Air Quality Documentation: NDIR CO2 vs eCO2 Sensors](https://www.airgradient.com/documentation/) (AirGradient)
