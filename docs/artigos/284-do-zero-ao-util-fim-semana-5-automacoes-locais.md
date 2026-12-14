# Do zero ao útil em um fim de semana: 5 automações locais para começar

**Resposta direta:** Para sair do zero até uma casa inteligente útil em um único fim de semana sem depender da nuvem, instale o Home Assistant em um mini PC ou hardware dedicado com coordenador Zigbee USB e implemente cinco automações de alto impacto e baixo atrito: luz de corredor ou banheiro por sensor de presença com brilho noturno suave, aviso de porta ou geladeira aberta, alerta instantâneo de vazamento de água, desligamento automático de ar-condicionado ou ventilador quando ninguém está no cômodo e rotina de boa-noite com um botão físico.

Muita gente desiste da automação residencial antes mesmo de terminar o primeiro mês porque tenta automatizar a casa inteira de uma vez, compra dez marcas diferentes de dispositivos Wi-Fi dependentes de aplicativos chineses e cria regras complexas que irritam quem mora junto. O caminho certo é exatamente o oposto: montar uma base 100% local simples no sábado de manhã e colocar cinco automações silenciosas e confiáveis para rodar até domingo à tarde.

## Pontos-chave

1. Comece com uma base local sólida (Home Assistant + coordenador Zigbee USB) para que tudo responda em milissegundos mesmo se a internet cair.
2. Priorize sensores baratos (presença, porta/janela e vazamento) em vez de sair trocando todos os interruptores da casa no primeiro dia.
3. Toda automação boa precisa respeitar o controle manual: se alguém apertar o interruptor físico ou quiser a luz acesa, a casa não deve "brigar" com o morador.
4. Cinco automações bem escolhidas resolvem conforto, segurança e economia já no primeiro fim de semana e mostram rapidamente valor real para toda a família.

## Plano do fim de semana: o que preparar antes de começar

Para não ficar travado esperando peças ou configurando contas desnecessárias, separe um kit enxuto antes do sábado:

- Um servidor local dedicado (um mini PC usado ou novo com SSD) rodando [Home Assistant](/pt/home-assistant-para-iniciantes-instalacao-e-primeiros-dispositivos).
- Um coordenador USB Zigbee conectado por cabo extensor USB de 1 a 2 metros para longe de interferência do roteador Wi-Fi. Veja os cuidados de posicionamento em [coordenador Zigbee: como escolher e posicionar](/pt/coordenador-zigbee-como-escolher-e-posicionar-para-a-rede-nao-falhar).
- 1 ou 2 sensores de movimento/presença Zigbee, 2 sensores de porta/janela, 1 sensor de vazamento de água, 1 tomada inteligente com medição ou relé/lâmpada Zigbee e 1 botão sem fio Zigbee.

Entender por que essa arquitetura dispensa servidores externos faz diferença na estabilidade diária; se quiser aprofundar, leia [automação sem nuvem: por que sua casa não precisa depender da internet](/pt/automacao-sem-nuvem-por-que-sua-casa-nao-precisa-depender-da-internet).

### Sábado de manhã (2 horas): subir a base local

Instale o Home Assistant OS no SSD, configure o usuário principal, conecte o coordenador Zigbee (via ZHA ou Zigbee2MQTT) e pareie os primeiros sensores em cima da mesa antes de colar qualquer coisa na parede. Nomeie cada dispositivo de forma clara desde o início, como `sensor_porta_entrada` ou `vazamento_pia_cozinha`, para facilitar manutenção futura.

### Sábado à tarde e domingo (3 horas): as 5 automações que realmente valem a pena

## 1. Luz de corredor ou lavabo com brilho adaptado ao horário

Essa é a automação que convence qualquer pessoa cética na primeira noite. Em vez de acender uma luz branca forte às 3h da manhã ou deixar o corredor aceso por horas, o sensor acende a luz automaticamente com intensidade adequada ao horário.

- **Gatilho:** sensor de movimento ou presença detecta atividade.
- **Condição:** apenas quando o sol já se pôs (ou quando o sensor de luminosidade está baixo).
- **Ação:** entre 18h e 22h30, acende a 100% em branco neutro; entre 22h30 e 6h, acende a 15% ou 20% em tom quente para não acordar ninguém.
- **Desligamento:** apaga após 2 a 3 minutos sem movimento.

Se o ambiente for um banheiro ou escritório onde a pessoa fica parada por vários minutos, considere usar um sensor de presença mmWave em vez de PIR simples. Veja a comparação prática em [sensor de presença ou de movimento](/pt/sensor-de-presenca-ou-de-movimento-automacao-de-luz-que-nao-irrita).

## 2. Alerta de porta externa, portão ou geladeira esquecida aberta

Esquecer a porta da varanda encostada, o freezer entreaberto ou o portão da garagem aberto acontece com todo mundo. Um sensor magnético barato de R$ 40 a R$ 60 resolve isso sem precisar de câmera cara nem assinatura mensal.

- **Gatilho:** sensor de contato permanece no estado `aberto` por mais de 3 minutos (para geladeira) ou 5 minutos (para porta de serviço ou garagem).
- **Ação:** envia notificação prioritária no aplicativo do Home Assistant no celular dos moradores e, se você tiver uma caixinha de som ou luz sinalizadora, pisca suavemente ou toca um aviso curto.
- **Bônus útil:** envia uma segunda notificação dizendo "Porta fechada" quando o problema for resolvido, evitando que alguém levante à toa depois que outro morador já fechou.

Para expandir essa ideia para janelas e clima, confira [sensor de porta e janela: 7 automações úteis](/pt/sensor-de-porta-e-janela-7-automacoes-uteis-alem-do-alarme).

## 3. Alerta crítico de vazamento de água embaixo da pia ou máquina de lavar

Entre todas as automações domésticas, esta é a que pode pagar o investimento inteiro do seu homelab em um único incidente. Coloque o sensor Zigbee de vazamento atrás da máquina de lavar, sob o sifão da pia da cozinha ou ao lado do aquecedor.

- **Gatilho:** sensor de água muda para `molhado`.
- **Ação imediata:** dispara notificação crítica (que fura o modo silencioso do celular), pisca uma luz visível da sala em vermelho ou alternado e, se a máquina de lavar estiver ligada em uma tomada inteligente dimensionada corretamente para a corrente do aparelho, pode até notificar junto o consumo anormal.

O detalhamento de posicionamento e testes trimestrais está no guia de [sensor de vazamento de água](/pt/sensor-de-vazamento-de-agua-automacao-barata-que-evita-prejuizo-grande).

## 4. Desligamento automático de conforto (ventilador, aquecedor ou ar-condicionado)

Nada gera mais desperdício silencioso do que sair de casa ou abrir a janela do quarto deixando o ar-condicionado ligado por horas.

- **Versão simples com tomada smart:** se o ventilador ou cafeteira ficar ligado por mais de 2 horas sem presença detectada no cômodo (ou depois que o último morador sai de casa), a tomada desliga automaticamente.
- **Versão para ar-condicionado:** usando um emissor infravermelho local integrado ao Home Assistant, se a janela do quarto ficar aberta por mais de 3 minutos enquanto o ar está ligado, o sistema envia o comando para desligar o aparelho e avisa no celular. Veja como integrar aparelhos antigos em [ar-condicionado antigo no Home Assistant com infravermelho local](/pt/ar-condicionado-antigo-no-home-assistant-com-infravermelho-local).

Atenção à segurança elétrica: nunca ligue aquecedores potentes, ferros de passar ou máquinas de alta corrente em tomadas inteligentes baratas de 10 A sem verificar a carga real e o aquecimento do plugue.

## 5. Rotina "Boa-noite" acionada por um botão físico na cabeceira

Comandos de voz falham quando você está com sono ou quando alguém já está dormindo ao lado. Um pequeno botão Zigbee colado na cabeceira da cama ou ao lado da porta principal funciona sem falar nada e sem pegar o celular.

- **1 clique curto:** apaga as luzes das áreas comuns (sala, cozinha, corredor), desliga a TV ou tomadas de standby escolhidas e confere se as portas monitoradas estão fechadas.
- **Se alguma porta estiver aberta:** em vez de apenas apagar tudo, envia um aviso imediato para o celular dizendo exatamente qual porta ficou aberta.
- **2 cliques rápidos:** acende apenas a luz suave de caminho até a cozinha ou banheiro por 5 minutos.

## Regras de ouro para sua família aprovar a automação

1. **Nunca remova o funcionamento básico da parede:** se o Wi-Fi ou o servidor reiniciar, os interruptores normais precisam continuar acendendo luzes essenciais.
2. **Comece sem avisos falados exagerados:** notificações demais fazem todo mundo silenciar o app na primeira semana. Deixe alertas sonoros só para eventos raros e importantes (vazamento, porta aberta por muito tempo).
3. **Ajuste os tempos na primeira semana:** pergunte na quarta-feira o que incomodou. Se a luz do corredor apagou cedo demais, aumente de 2 para 4 minutos. Automação boa é invisível.
4. **Faça backup logo no domingo à noite:** configure o backup automático do Home Assistant antes de encerrar o fim de semana.

## Resumo de custo e tempo do projeto de fim de semana

| Etapa | Tempo estimado | Hardware envolvido | Benefício imediato |
| --- | --- | --- | --- |
| Base Home Assistant + Zigbee | 2 horas | Mini PC + dongle Zigbee USB | Controle 100% local e rápido |
| Luz noturna de corredor | 30 min | 1 sensor movimento + 1 lâmpada/relé | Conforto sem ofuscar à noite |
| Alerta de porta/geladeira | 30 min | 1 ou 2 sensores de contato | Evita prejuízo e descuido |
| Sensor de vazamento | 20 min | 1 sensor de água Zigbee | Proteção contra alagamento |
| Desligamento de aparelho | 40 min | 1 tomada 16 A ou IR local | Economia na conta de energia |
| Botão Boa-noite | 30 min | 1 botão sem fio Zigbee | Fecha a casa em 1 toque |

## Perguntas frequentes

### Preciso saber programar em YAML ou Python para montar essas 5 automações?

Não. Todas as cinco automações podem ser criadas 100% pela interface visual do Home Assistant (Configurações > Automações e Cenas > Criar automação), escolhendo gatilhos, condições e ações em português. O modo YAML só é necessário para cenários muito avançados ou quando você quiser copiar modelos prontos.

### Posso começar usando dispositivos Wi-Fi que já tenho em casa?

Pode, desde que eles tenham integração local (como dispositivos com Tasmota, ESPHome, Shelly ou integração LAN local) ou enquanto você migra aos poucos. Só evite comprar novos sensores a bateria em Wi-Fi: eles consomem muita pilha, atrasam vários segundos para acordar e geralmente dependem da nuvem do fabricante. Para sensores a bateria, Zigbee é muito mais estável.

### E se a energia acabar ou o servidor desligar, fico no escuro?

Não se você seguir o princípio de manter o controle físico funcional. Para iluminação principal, prefira relés ou interruptores inteligentes com modo desacoplado/fallback físico, e use lâmpadas inteligentes principalmente em abajures, corredores ou pontos secundários onde o interruptor não impede o uso básico da casa.
