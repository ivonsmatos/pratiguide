# Cortinas e persianas automatizadas: motores, trilhos e integração local

**Resposta direta:** Para automatizar cortinas ou persianas sem depender de nuvem, escolha o tipo de motor conforme o que você já tem instalado (robô retrofit sobre trilho/varão existente, motor tubular para rolo/persiana ou trilho motorizado completo) e priorize protocolos locais como Zigbee, Matter over Thread ou controle via relé local (Shelly/ESPHome). Além do conforto de abrir ao amanhecer, cortinas automatizadas reduzem o calor interno da casa e economizam energia do ar-condicionado.

## O essencial em quatro pontos

1. **Não precisa trocar toda a cortina para começar:** robôs de trilho ou varão e motores de corrente (bead chain) automatizam cortinas e persianas já instaladas em poucos minutos, sem obra nem eletricista.
2. **Energia na tomada vence bateria no longo prazo:** motores a bateria são práticos em apartamentos alugados, mas se você está reformando ou tem ponto elétrico no cortineiro, motores cabeados (110/220 V) eliminam recargas e duram muitos anos.
3. **Evite motores Wi-Fi trancados em nuvem proprietária:** prefira motores **Zigbee** (integrados no Zigbee2MQTT ou ZHA), **Matter over Thread** ou motores comuns de 4 fios controlados por um **módulo relé local** (como Shelly 2PM ou relé Zigbee de cortina).
4. **Conforto térmico é o maior ganho prático:** fechar o blackout automaticamente no horário de sol forte da tarde mantém o quarto vários graus mais fresco antes mesmo de ligar o ar-condicionado.

## Os quatro tipos de motorização para cortinas e persianas

Antes de gastar dinheiro, olhe para a sua janela e identifique que tipo de estrutura existe hoje. Cada mecanismo resolve um cenário diferente, com faixas de preço, barulho e acabamento bem distintos.

| Tipo de solução | Onde funciona | Precisa de obra elétrica? | Acabamento e ruído | Melhor uso |
| :--- | :--- | :--- | :--- | :--- |
| Robô retrofit para trilho ou varão (ex.: Aqara Curtain Driver E1, SwitchBot) | Cortinas de tecido já instaladas em trilho suíço, trilho U/I ou varão | Não (bateria recarregável via USB-C ou painel solar) | Discreto atrás do tecido; ruído moderado | Apartamento alugado ou quem quer automatizar sem desmontar a cortina |
| Motor de corrente / cordinha (chain driver) | Persianas rolo, romana ou dupla visão com corrente de bolinhas | Não (bateria ou fonte USB na parede) | Aparelho fica visível na lateral da janela | Persianas já existentes com cordão lateral |
| Motor tubular interno (embutido no tubo da persiana) | Persianas rolo, romana, tela solar e blackout de rolo | Versões a bateria (sem obra) ou 110/220 V (com ponto elétrico) | 100% invisível dentro do tubo; silencioso | Quem vai encomendar persiana nova ou quer acabamento limpo de fábrica |
| Trilho motorizado completo (com correia interna) | Cortinas de tecido pesadas (linho + forro blackout, pé-direito alto) | Sim na maioria (tomada oculta no cortineiro) ou versões a bateria | Acabamento premium, muito silencioso e suporta cortinas pesadas | Sala principal, suíte definitiva ou reformas planejadas |

### O truque pouco conhecido dos motores "burros" de 4 fios

Se você está encomendando persianas ou trilhos novos com um marceneiro ou loja de cortinas tradicional, muitas vezes o vendedor oferece um motor de radiofrequência (controle remoto RF) caro e fechado. Existe uma alternativa muito mais inteligente para quem usa Home Assistant: pedir um **motor tubular ou de trilho simples de 4 fios** (fase sobe, fase desce, neutro e terra, sem receptor RF embutido) e ligá-lo a um **módulo controlador de cortina local** atrás do interruptor da parede (como Shelly 2PM em modo local ou módulo Zigbee de persiana com calibração de tempo).

O resultado é excelente: o interruptor físico na parede continua funcionando para qualquer visita, a calibração de porcentagem (0% a 100%) fica precisa dentro do Home Assistant, o motor dura mais por ter eletrônica simples e você nunca fica refém de aplicativo de fabricante.

## Escolhendo o protocolo local sem dor de cabeça

Seguindo a filosofia de [Automação sem nuvem: por que sua casa não precisa depender da internet](/pt/automacao-sem-nuvem-por-que-sua-casa-nao-precisa-depender-da-internet), o motor da sua cortina deve responder diretamente ao seu Home Assistant mesmo que o cabo de internet esteja desconectado.

- **Zigbee (ZHA ou Zigbee2MQTT):** hoje oferece a maior variedade de motores tubulares, drivers de corrente, trilhos e módulos de parede com excelente preço no Brasil. Apenas confira antes da compra se o modelo exato aparece na lista de compatibilidade do Zigbee2MQTT para evitar motores que só reportam "abrir/fechar" sem posição percentual.
- **Matter over Thread:** ótima escolha em lançamentos mais novos (como motores Eve MotionBlinds e novos modelos Aqara), trazendo controle local nativo no Home Assistant, Apple Home e Google Home ao mesmo tempo.
- **Wi-Fi local (Shelly / ESPHome / Tasmota):** excelente quando usado em módulos de parede cabeados controlando motores de 4 fios. Como ficam na rede elétrica, não sofrem com limite de bateria e entregam resposta instantânea.

Se quiser comparar alcance, consumo de bateria e compatibilidade antes de decidir o protocolo da casa, consulte o [Comparador de protocolos Zigbee, Thread e Matter](/pt/ferramentas/comparador-zigbee).

## Passo a passo de instalação e calibração sem erro

Independentemente do tipo de motor escolhido, cinco detalhes técnicos separam uma cortina suave de uma cortina que enrosca toda semana:

### 1. Confirme peso, largura e deslizamento antes de comprar

Teste sua cortina puxando com a mão: se ela já agarra no trilho ou na emenda do varão, nenhum robô retrofit vai fazer milagre. Troque rodízios travados, passe silicone seco em spray no trilho (nunca óleo comum que mancha o tecido) e confira o limite de peso do motor (cortinas largas com linho e blackout facilmente passam de 12 kg).

### 2. Respeite os pontos finais de curso (limits)

Antes de criar qualquer automação no Home Assistant, configure os limites físicos de abertura (100% aberta) e fechamento (0% fechada) no próprio motor. Sem limites bem calibrados, o motor continua forçando a correia ou enrolando o tecido ao contrário até queimar ou soltar o suporte da parede.

### 3. Ajuste a direção correta (`invert_cover`)

É muito comum, logo após o pareamento no Zigbee2MQTT ou ZHA, o botão de "abrir" fechar a cortina e vice-versa. Não desmonte o motor! Basta ativar a opção de inverter direção nas configurações da entidade do motor (ou inverter os dois fios de comando no módulo de parede, sempre com o disjuntor desligado).

### 4. Mantenha acionamento manual sempre possível

Em trilhos motorizados de boa qualidade, existe o recurso **Touch Motion** (puxão suave): basta puxar levemente o tecido com a mão que o motor entende a direção e termina o movimento sozinho. Em módulos de parede, use um interruptor pulsador duplo físico para que visitas e crianças consigam abrir a janela sem precisar de celular ou comando de voz.

### 5. Planeje a alimentação elétrica com folga

Se escolher modelos a bateria para janelas muito altas (acima de 3 metros), dê preferência a motores com cabo extensor USB-C discreto descendo pelo canto ou pequeno painel solar colado no vidro (quando a janela pega luz direta). Subir em escada a cada quatro meses para recarregar um motor no teto vira aborrecimento rápido.

## Automações locais que realmente mudam a rotina

Depois que a entidade `cover` aparece no Home Assistant com porcentagem confiável, você desbloqueia rotinas muito úteis que vão além de mostrar para os amigos:

- **Despertar natural no quarto:** abre a cortina devagar até 35% quinze minutos antes do alarme nos dias úteis e até 100% depois que você levanta, substituindo o susto do quarto escuro.
- **Escudo térmico contra o sol da tarde:** cruza a posição do sol (`sun.sun` nativo do Home Assistant, sem internet) com um sensor de temperatura no quarto ou na sala; se o sol bater direto na fachada oeste e o cômodo passar de 26 °C, fecha a persiana para 15% automaticamente. Quando integrado ao [Ar-condicionado antigo no Home Assistant com infravermelho local](/pt/ar-condicionado-antigo-no-home-assistant-com-infravermelho-local), o compressor trabalha bem menos no fim da tarde.
- **Privacidade automática ao acender a luz à noite:** se já passou do pôr do sol e alguém acende a luz da sala ou do quarto, a cortina fecha sozinha para ninguém de fora enxergar dentro de casa.
- **Modo viagem (simulação de presença):** quando todos estão fora viajando, as cortinas abrem em horários levemente variados de manhã e fecham ao anoitecer, evitando o aspecto de casa abandonada.
- **Segurança em janela basculante ou porta de varanda:** se você tiver sensor magnético na janela que abre para dentro, crie uma trava lógica na automação que impede a persiana de descer enquanto a folha da janela estiver aberta, evitando bater no vidro e rasgar o tecido.

## Erros comuns ao automatizar cortinas e como escapar deles

1. **Comprar robô de varão para varão fino ou com degrau na emenda:** muitos varões extensíveis têm um degrau no meio que trava a rodinha do robô. Verifique o diâmetro mínimo exigido no manual (geralmente 15 mm a 38 mm) e use adaptador de emenda liso quando necessário.
2. **Esquecer o espaço da folha dupla (abertura central):** cortinas divididas ao meio (duas folhas que se encontram no centro) precisam de **dois robôs retrofit** (um para cada lado) ou de um **trilho motorizado de abertura central** (um único motor puxa os dois lados juntos pela correia).
3. **Usar cortineiro estreito demais:** em reformas, deixe pelo menos 15 cm a 20 cm de profundidade no cortineiro se for instalar trilho motorizado duplo (voil + blackout) para o motor não raspar no gesso nem amassar as pregas.
4. **Comprar motor RF achando que dá retorno de posição:** controles de radiofrequência puros (433 MHz) enviados por hub universal não informam ao Home Assistant se a cortina parou no meio ou se alguém usou o controle na parede. Sempre que possível, prefira Zigbee, Thread ou módulo relé local com feedback real.

## Perguntas frequentes

### Se acabar a energia elétrica, consigo abrir a cortina com a mão?

Nos trilhos motorizados modernos com embreagem mecânica e nos robôs retrofit com desacoplamento, sim, você puxa o tecido manualmente normalmente. Já em motores tubulares de persiana rolo (sem corrente manual), o eixo fica travado até a energia voltar (ou até a bateria recarregar, nos modelos a bateria). Em portas de saída para varanda, prefira sempre modelos que permitam abertura manual ou tenham bateria interna.

### Quanto tempo dura a bateria de um motor de cortina ou persiana?

Em uso normal (uma abertura de manhã e um fechamento à noite), bons motores Zigbee ou Thread a bateria duram entre **4 e 8 meses** por carga, dependendo do peso do tecido e do atrito do trilho. Cortinas pesadas de blackout descarregam a bateria mais rápido do que uma tela solar leve.

### Motor de cortina faz muito barulho de manhã cedo?

Varia bastante conforme o tipo. Trilhos motorizados de correia de boa marca ficam na faixa de 30 a 38 dB (um zumbido baixo e suave, ótimo para acordar). Já robôs retrofit de trilho e drivers de corrente baratos podem passar de 45 a 50 dB, o que costuma acordar pessoas de sono leve. Alguns modelos têm modo silencioso ("quiet mode") que reduz a velocidade em troca de muito menos ruído.

### Posso automatizar cortina com ilhós em varão?

Pode, mas é o formato mais chato para robôs retrofit porque os anéis de ilhós costumam enroscar ou acumular peso em ângulo. Alguns fabricantes oferecem clipes espaçadores entre os ilhoses para manter o tecido correndo liso; ainda assim, se você for trocar a cortina no futuro, trilho suíço ou trilho motorizado desliza muito melhor e dá menos manutenção.

## Fontes consultadas

- Home Assistant Official Documentation: Cover Integration (https://www.home-assistant.io/integrations/cover/)
- Zigbee2MQTT Supported Devices: Curtain Motors and Blind Controllers (https://www.zigbee2mqtt.io/supported-devices/)
- Shelly Official Knowledge Base: Shelly 2PM Cover Mode Calibration (https://kb.shelly.cloud/)

## Próximo passo

Revise a arquitetura da sua casa offline em [Automação sem nuvem: por que sua casa não precisa depender da internet](/pt/automacao-sem-nuvem-por-que-sua-casa-nao-precisa-depender-da-internet) e escolha o melhor protocolo para seus motores no [Comparador de protocolos Zigbee, Thread e Matter](/pt/ferramentas/comparador-zigbee). Para levar a automação local também para a varanda e o jardim, siga para [Irrigação automática de plantas com sensor de umidade do solo](/pt/irrigacao-automatica-de-plantas-com-sensor-de-umidade-do-solo) ou explore todos os guias em [Automação Residencial Local (sem nuvem)](/pt/automacao-residencial-local-sem-nuvem).
