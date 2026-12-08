# Aquário automatizado localmente: luz, CO2, temperatura e alertas

**Resposta direta:** Automatizar um aquário localmente com Home Assistant (sem depender de nuvem) protege peixes e plantas contra os três acidentes mais letais do aquarismo: aquecedor travado ligado ("cozinhando" o aquário), falta de energia/bomba parada e injeção contínua de CO2 durante a noite. A arquitetura segura combina **tomadas locais com medição de energia (Zigbee ou ESPHome)**, **sensor de temperatura à prova d'água DS18B20** em ESPHome com corte de segurança em duas camadas e alertas instantâneos no celular.

## O essencial em quatro pontos

1. **Redundância de temperatura salva o aquário inteiro:** termostatos internos de aquecedores comuns eventualmente travam fechados; usar um sensor DS18B20 local + tomada de corte automático se a água passar do limite (ex.: 29 °C) evita perder todos os peixes em uma madrugada.
2. **CO2 sempre em válvula solenoide normalmente fechada:** o solenoide do cilindro de CO2 deve ligar 1 hora antes das luminárias e desligar 1 hora antes de apagar a luz (e fechar imediatamente se faltar energia ou se o filtro parar).
3. **Monitorar a potência do filtro entrega alerta invisível:** ligar o filtro canister ou bomba de recalque em uma tomada local com medição de energia (com botão de desligar bloqueado na interface!) permite receber alerta se o consumo cair a 0 W (bomba queimada ou rotor travado).
4. **Automação local não falha quando a internet cai:** horários de iluminação para evitar algas, ciclos de CO2 e cortes de emergência térmicos precisam rodar 100% dentro de casa, nunca em aplicativo chinês dependente de nuvem.

## Por que um aquário exige automação local à prova de falhas

Quem mantém um aquário plantado ou comunitário sabe que consistência é tudo: fotoperíodo irregular dispara explosão de algas em uma semana, queda brusca de temperatura abre porta para íctio e um termostato barato que cola os contatos internos pode elevar a água para 34 °C em poucas horas.

Ao mesmo tempo, automatizar seres vivos exige responsabilidade redobrada. Seguindo o princípio de [Automação sem nuvem: por que sua casa não precisa depender da internet](/pt/automacao-sem-nuvem-por-que-sua-casa-nao-precisa-depender-da-internet), toda regra crítica de um aquário deve respeitar duas leis de engenharia:

- **Falha segura (fail-safe):** se o Wi-Fi ou o Home Assistant cair, o filtro continua ligado, o CO2 fecha automaticamente e a iluminação não fica acesa por 48 horas seguidas.
- **Controle físico primário + supervisão inteligente:** o aquecedor mantém seu termostato próprio regulado (ex.: 26 °C), enquanto o Home Assistant monitora a água por um sensor independente e corta a energia da tomada do aquecedor apenas se passar da margem de segurança (ex.: 28,5 °C), ou aciona uma ventoinha de resfriamento no verão brasileiro!

## Comparativo: o que automatizar no aquário e qual hardware usar

| Função no aquário | Hardware local recomendado | Risco que evita | Cuidado obrigatório |
| :--- | :--- | :--- | :--- |
| Iluminação (fotoperíodo fixo) | Tomada inteligente Zigbee/ESPHome ou dimmer PWM local (ESPHome) | Excesso de luz (explosão de algas) e estresse dos peixes | Configure o horário também no fallback local do ESPHome se usar ESP32 |
| Injeção de CO2 (aquário plantado) | Válvula solenoide 110/220 V ou 12 V **normalmente fechada (NF)** + tomada local | Asfixia dos peixes à noite por excesso de CO2 (quando plantas não fazem fotossíntese) | Sincronizar sempre com a luz: liga 1h antes da luz e desliga 1h antes de apagar |
| Controle térmico (aquecedor + ventoinha) | Sonda à prova d'água **DS18B20** (aço inox ou encapsulada em silicone/vidro) + ESPHome + 2 tomadas locais | Aquecedor travado ligado no inverno ou água superaquecendo no verão acima de 30 °C | Nunca deixe o aquecedor depender 100% do relé para ligar/desligar a cada minuto; use como corte de segurança + ventoinha de resfriamento |
| Monitoramento do filtro / bomba | Tomada local com medição de potência (Watts) configurada como **Power-On State = ON** | Bomba travada, eixo quebrado ou disjuntor desarmado sem ninguém perceber | Oculte/bloqueie o botão manual de desligar no painel e monitore queda de watts |
| Alerta de vazamento no móvel | Sensor de vazamento de água Zigbee no fundo do gabinete (embaixo do canister/sump) | Inundação silenciosa por mangueira solta ou vedação gasta do canister | Coloque o sensor em bandeja rasa ou sob a conexão mais baixa do filtro |
| Modo manutenção / TPA (troca parcial de água) | Botão físico Zigbee colado dentro da porta do móvel | Esquecer o filtro ou aquecedor desligado após limpar o aquário | Crie timer automático de 30 min que avisa no celular (ou religa o filtro) se você esquecer |

Se você ainda está decidindo entre sensores Zigbee e placas ESP32 com ESPHome para o gabinete do aquário, vale comparar alcance, bateria e confiabilidade no [Comparador de protocolos Zigbee, Thread e Matter](/pt/ferramentas/comparador-zigbee).

## Checklist completo de implementação segura passo a passo

### 1. Iluminação sem algas (fotoperíodo rigoroso)

Plantas saudáveis gostam de regularidade, e algas aproveitam qualquer bagunça de luz. Configure uma rotina simples de **6 a 8 horas contínuas** por dia (por exemplo, acende às 13h e apaga às 20h, permitindo que você curta o aquário aceso quando chega do trabalho à noite!).

- Se sua luminária tiver controle de intensidade (0-10 V ou PWM compatível com ESPHome), programe um **amanhecer e entardecer suave de 20 minutos** para não assustar peixes tímidos saltadores.
- Se usar tomada simples liga/desliga, prefira horários em que o cômodo já tenha alguma claridade ambiente ao acender.

### 2. Injeção de CO2 sincronizada com a luz

Em aquários plantados com cilindro pressurizado, a válvula solenoide ligada em uma tomada local segue uma regra simples e rigorosa:

- **Liga 1 hora antes da luminária:** dissolve o CO2 na água para que, no segundo em que a luz acender, as plantas já tenham carbono disponível.
- **Desliga 1 hora antes da luminária apagar:** dá tempo para as plantas consumirem o excesso dissolvido antes da escuridão.
- **Trava de segurança dupla:** crie uma condição no Home Assistant impedindo o CO2 de ligar se a tomada do filtro estiver marcando consumo zero (sem circulação de água) ou se a luminária estiver desligada manualmente fora do horário.

### 3. Proteção térmica em duas camadas (aquecedor + ventoinha de verão)

No Brasil, o calor do verão mata quase tantos aquários quanto o frio do inverno. Com uma única sonda **DS18B20** ligada a um ESP32/ESP8266 rodando **ESPHome** dentro do móvel (longe de respingos!), você resolve os dois extremos:

- **Regra 1 (corte de emergência do aquecedor):** ajuste o termostato do próprio aquecedor para 25,5 °C ou 26 °C. Deixe a tomada do aquecedor ligada normalmente, mas configure no **próprio ESPHome** (para rodar mesmo offline!) um corte imediato caso a sonda leia **acima de 28,0 °C**, enviando alerta crítico para o celular.
- **Regra 2 (resfriamento evaporativo automático no verão):** conecte um pequeno kit de coolers/ventoinhas 12 V voltados para a superfície da água em outra tomada/relé. Quando a água atingir **27,8 °C**, liga a ventoinha; quando baixar para **26,5 °C**, desliga (essa diferença de 1,3 °C é a **histerese**, que impede o relé de ficar clicando a cada 10 segundos). Lembre-se de que ventoinhas aumentam a evaporação, exigindo reposição mais frequente de água doce!
- **Atenção à sonda em água salgada:** se o aquário for marinho, a ponta de aço inox comum do DS18B20 pode oxidar com o tempo; use sonda encapsulada em titânio, vidro ou silicone atóxico próprio para aquarismo marinho.

### 4. Monitoramento do filtro e rotina de "Modo Alimentação / TPA"

Um botão sem fio Zigbee barato colado na parte interna da porta do móvel do aquário transforma sua manutenção semanal:

- **1 clique (Modo Alimentação):** pausa a bomba de circulação/wave maker (ou reduz o fluxo) por **10 minutos** e religa automaticamente sozinho.
- **Clique duplo (Modo TPA / Limpeza):** desliga o filtro canister e o aquecedor (nunca deixe aquecedor ligado fora d'água, pois o vidro trinca!) por **30 minutos**, pisca uma luz discreta ou envia lembrete no celular aos 25 minutos avisando que vai religar em breve (ou espera confirmação sua antes de religar o aquecedor).
- **Alerta silencioso de falha da bomba:** se o filtro estiver no modo normal (fora de TPA) e o medidor da tomada cair abaixo de **3 W por mais de 2 minutos**, o Home Assistant dispara notificação de alta prioridade no celular.

### 5. Segurança elétrica obrigatória perto de água

Água e eletricidade exigem respeito absoluto:

- Faça sempre o **loop de gotejamento (drip loop)** em todos os cabos que saem do aquário: deixe cada fio descer abaixo da altura da tomada antes de subir para o plugue, garantindo que nenhuma gota escorra pelo cabo até a régua elétrica.
- Fixe réguas, tomadas inteligentes e o ESP32 na **parede lateral alta** do móvel (nunca soltos no chão do gabinete onde um vazamento do filtro pode alagar tudo).
- Use circuito protegido por **disjuntor DR (Diferencial Residual)** na tomada do aquário, que desarma em milissegundos em caso de fuga de corrente na água.
- Assim como ensinamos em [Irrigação automática de plantas com sensor de umidade do solo](/pt/irrigacao-automatica-de-plantas-com-sensor-de-umidade-do-solo), adicione um sensor de vazamento no fundo do móvel para receber alerta nos primeiros segundos de qualquer gotejamento.

## Checklist de revisão mensal do aquário automatizado

- Conferir a temperatura da sonda digital contra um termômetro simples de vidro (validar se não houve desvio de calibração).
- Testar o alerta de vazamento encostando um pano úmido nos pinos do sensor no fundo do móvel.
- Verificar se as tomadas do filtro e do aquecedor continuam configuradas com **Power-On Behavior = ON** (religam sozinhas após queda de energia elétrica!).
- Limpar poeira das ventoinhas de resfriamento e checar o nível da bateria dos sensores Zigbee.

## Perguntas frequentes

### Se faltar energia elétrica em casa, o filtro e o aquecedor voltam ligados sozinhos?

Sim, desde que você configure o parâmetro **Power-On Behavior (Estado após queda de energia)** das tomadas inteligentes do filtro e do aquecedor como **`ON` (Ligado)** ou **`Restore` (Restaurar último estado)**. Tomadas deixadas no padrão `OFF` matam a biologia do filtro após uma queda de energia de 5 minutos quando você está viajando!

### Posso controlar o alimentador automático pelo Home Assistant para viagens?

Sim, existem alimentadores automáticos com controle local (via Zigbee, ESPHome ou motor simples acionado por pulso de 5 V) e também modelos independentes a pilha de boa qualidade. Se for automatizar alimentação para viagens, teste por pelo menos 15 dias em casa antes de sair, ajuste a abertura para porção pequena (excesso de ração estraga a água muito mais rápido do que um dia de jejum) e use câmera local apontada para o aquário para conferência visual.

### Vale a pena colocar sensor automático de pH ligado 24h no Home Assistant?

Para a maioria dos aquários de água doce domésticos, não vale o custo nem a manutenção: sondas baratas de pH perdem calibração em poucos dias e exigem soluções tampão constantes. Um simples **drop checker** de vidro dentro do aquário (para checar visualmente o nível de CO2) somado a horários fixos de luz e solenoide entrega estabilidade muito maior com zero dor de cabeça.

### Posso usar sensor de temperatura DS18B20 direto na tomada sem ESPHome?

O DS18B20 é um sensor digital de 1 fio que precisa de um controlador (como um ESP32 barato rodando ESPHome ou um relé Sonoff TH Origin/Elite flasheado localmente). O conjunto inteiro custa pouco, consome menos de 1 W e funciona 100% offline dentro do Home Assistant.

## Fontes consultadas

- Home Assistant Official Documentation: Automations and Alerts (https://www.home-assistant.io/integrations/alert/)
- ESPHome Official Documentation: Dallas DS18B20 Temperature Sensor and Thermostat Climate (https://esphome.io/components/sensor/dallas_temp.html)
- ABNT NBR 5410: Proteção com Dispositivo DR em Circuitos Próximos a Água (https://www.abnt.org.br/)

## Próximo passo

Revise a arquitetura offline da casa em [Automação sem nuvem: por que sua casa não precisa depender da internet](/pt/automacao-sem-nuvem-por-que-sua-casa-nao-precisa-depender-da-internet) e compare os protocolos locais para seus sensores no [Comparador de protocolos Zigbee, Thread e Matter](/pt/ferramentas/comparador-zigbee). Para proteger o móvel do aquário, a lavanderia e a cozinha contra infiltrações silenciosas, avance para [Sensor de vazamento de água: automação barata que evita prejuízo grande](/pt/sensor-de-vazamento-de-agua-automacao-barata-que-evita-prejuizo-grande) ou veja todos os guias em [Automação Residencial Local (sem nuvem)](/pt/automacao-residencial-local-sem-nuvem).
