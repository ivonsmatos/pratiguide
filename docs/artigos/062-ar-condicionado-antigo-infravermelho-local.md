# Ar-condicionado antigo no Home Assistant com infravermelho local

**Resposta direta:** Você não precisa trocar um ar-condicionado antigo para automatizá-lo sem nuvem: basta instalar um controle infravermelho local (como um Broadlink RM4 em modo local, um emissor com ESPHome/Tasmota ou um blaster Zigbee via Zigbee2MQTT) apontado para a evaporadora e integrá-lo ao Home Assistant usando o componente SmartIR ou entidade Climate. Para saber se o aparelho realmente está ligado, some um sensor barato de porta na aleta ou uma tomada/medidor de corrente elétrica.

## O essencial em quatro pontos

1. **Infravermelho funciona em qualquer split ou janela com controle remoto:** mesmo aparelhos de 10 ou 15 anos atrás viram termostatos inteligentes no Home Assistant sem mexer na placa interna do ar-condicionado.
2. **Controle IR não devolve resposta sozinho:** como o infravermelho é de mão única, se alguém pegar o controle físico na mesa, o Home Assistant só descobre o estado real se você combinar o IR com um sensor auxiliar.
3. **Nem todo controle universal vendido no Brasil é 100% local:** modelos genéricos Tuya Wi-Fi dependem de servidor na nuvem por padrão; prefira Broadlink travado na rede local, módulo ESPHome/Tasmota ou emissor IR Zigbee compatível com Zigbee2MQTT.
4. **Códigos de ar-condicionado são diferentes dos códigos de TV:** cada botão enviado pelo controle do ar transmite o pacote inteiro (modo, temperatura, velocidade do vento e oscilação), por isso bancos prontos como o SmartIR economizam horas de captura manual.

## Como funciona o controle infravermelho local no Home Assistant

Quando você aperta o botão de 23 graus no controle remoto de um ar-condicionado, o pequeno LED na ponta do controle pisca um sinal de luz infravermelha invisível ao olho humano. Um controlador IR inteligente faz exatamente o mesmo papel: ele fica posicionado no cômodo com linha de visão limpa para a unidade interna (evaporadora) e dispara o mesmo padrão de pulsos sempre que o Home Assistant manda um comando.

A diferença entre uma automação dependente da internet e uma casa verdadeiramente local, como explicamos em [Automação sem nuvem: por que sua casa não precisa depender da internet](/pt/automacao-sem-nuvem-por-que-sua-casa-nao-precisa-depender-da-internet), está em quem decide o disparo. No modelo tradicional de aplicativo de fabricante, seu clique no celular viaja para um servidor no exterior e volta para o emissor IR dentro do quarto; se a internet oscilar de madrugada, o ar não desliga. No modelo local, o comando sai do Home Assistant direto pela rede da sua casa para o emissor IR em milissegundos.

## Perguntas e respostas para escolher o equipamento certo

### Qual emissor infravermelho local vale mais a pena comprar?

A escolha depende do quanto você quer configurar na mão e do protocolo que já usa em casa. Vale comparar as quatro opções reais disponíveis hoje:

| Opção de hardware | Protocolo local | Facilidade de configuração | Melhor para quem |
| :--- | :--- | :--- | :--- |
| Broadlink RM4 Mini / RM4 Pro | Wi-Fi local (integração nativa no Home Assistant) | Alta, basta parear na rede e bloquear acesso à nuvem | Quer solução pronta de prateleira, confiável e com excelente alcance de sinal |
| Blaster IR Zigbee (ex.: modelos Tuya UFO-R11 / ZS06 suportados no Zigbee2MQTT) | Zigbee local via coordenador | Média, funciona bem com pilhas ou cabo USB | Já tem rede Zigbee forte e não quer mais aparelhos no Wi-Fi |
| Módulo Wi-Fi com ESPHome ou Tasmota (ou ESP32 + LED IR) | Wi-Fi local nativo no Home Assistant | Média para quem gosta de configurar YAML; altíssima estabilidade | Busca independência total, atualização aberta e zero vínculo com aplicativo de marca |
| Controle IR Tuya Wi-Fi com firmware de fábrica | Nuvem por padrão (local apenas com gambiarras ou troca de chip) | Baixa para uso 100% offline | Evite se o objetivo for automação sem nuvem desde o primeiro dia |

Se você ainda está decidindo entre expandir sua rede Zigbee ou adicionar dispositivos Wi-Fi locais, consulte o [Comparador de protocolos Zigbee, Thread e Matter](/pt/ferramentas/comparador-zigbee) para enxergar qual caminho mantém sua casa mais simples.

### Preciso aprender cada botão do controle remoto na mão?

Na maioria das marcas vendidas no Brasil (LG, Samsung, Midea, Springer, Consul, Gree, Daikin, Fujitsu, Electrolux e Philco), não. Controles de ar-condicionado são chatos de gravar manualmente porque cada combinação de temperatura (18 a 30 graus), modo (refrigerar, ventilar, desumidificar, aquecer) e velocidade do ventilador gera um código infravermelho diferente.

Para evitar gravar 60 comandos um por um, a comunidade do Home Assistant usa o **SmartIR** (disponível via HACS). Ele cria um cartão de termostato completo (`climate`) no painel e já traz centenas de arquivos JSON prontos com todos os códigos das principais marcas. Você informa o código do seu modelo, aponta o emissor IR cadastrado e o ar-condicionado aparece no painel com seletor de temperatura, modo e ventilação.

No caso do ESPHome, a integração nativa `climate_ir` já inclui protocolos prontos para dezenas de fabricantes diretamente no firmware do chip, sem depender de arquivos externos.

### Como o Home Assistant sabe se alguém ligou o ar pelo controle físico?

Essa é a principal limitação do infravermelho: o controle original só envia sinal e o ar-condicionado nunca responde de volta. Se você mandar o Home Assistant ligar o ar às 22h, e seu filho desligar pelo controle físico às 23h, o painel vai continuar achando que o aparelho está ligado.

Existem três maneiras simples e baratas de resolver a sincronização de estado sem abrir o aparelho:

1. **Sensor magnético de porta/janela na aleta (flap):** cole um sensor Zigbee discreto na carcaça e o ímã na aleta móvel que abre quando o ar liga. Aleta aberta significa aparelho ligado; aleta fechada significa desligado. Funciona em quase todo split.
2. **Medidor de corrente ou tomada com monitoramento de energia:** para aparelhos de janela ou splits de 9.000 a 12.000 BTUs ligados em tomada compatível com a corrente (atenção rigorosa ao limite de 10 A ou 20 A!), um medidor local detecta consumo acima de 15 W como ligado e abaixo disso como em standby. Em splits ligados direto no disjuntor, use um medidor de pinça (clamp meter) instalado por eletricista no quadro.
3. **Sensor de temperatura e umidade no quarto:** mesmo sem saber exatamente se alguém apertou o botão, um sensor Zigbee barato permite que o painel do termostato mostre a temperatura real do ambiente e desligue o ar quando o quarto atingir 23,5 graus.

### Posso controlar o ar-condicionado que fica em outro cômodo com o mesmo emissor IR?

Não. A luz infravermelha não atravessa paredes, portas fechadas nem móveis grandes. Cada ambiente com um ar-condicionado precisa de um emissor IR próprio no mesmo cômodo. A boa notícia é que os emissores mais simples custam pouco, cabem atrás de um porta-retrato ou sobre a cabeceira e funcionam muito bem quando apontados de frente ou em ângulo aberto para o receptor da evaporadora (que geralmente fica perto do visor de temperatura).

### O Broadlink RM4 precisa ficar conectado à internet depois de configurado?

Não. Você usa o aplicativo apenas por alguns minutos para colocar o aparelho no seu Wi-Fi doméstico (sem travar o dispositivo na nuvem, ou seja, desativando a opção "Lock device" dentro do app). Assim que o Home Assistant descobrir o Broadlink localmente pelo endereço IP fixo, você pode bloquear o acesso à internet daquele IP no seu roteador. Ele continuará disparando comandos locais normalmente mesmo se o cabo da operadora for rompido na rua.

### Vale a pena comprar um adaptador Wi-Fi original da marca em vez de usar IR?

Depende do modelo e do preço. Alguns splits mais recentes da Midea, Gree ou Daikin aceitam adaptadores USB locais (como projetos abertos com ESPHome conectados direto na porta de comunicação da placa) que oferecem leitura bidirecional real: você vê a temperatura do sensor interno e qualquer mudança feita no controle físico aparece no Home Assistant na hora. Porém, esses kits só servem para modelos específicos e mais novos. Para qualquer ar-condicionado antigo, de janela ou split sem porta de dados, o emissor IR local continua sendo a solução universal, mais barata e sem risco de perder garantia ou mexer na eletrônica interna.

### Quais automações locais fazem diferença real na conta de luz e no conforto?

Automação de ar-condicionado brilha quando evita desperdício silencioso e melhora o sono:

- **Desligar ao abrir porta da varanda ou janela:** com um sensor magnético na janela, se ela ficar aberta por mais de 3 minutos enquanto o ar está ligado, o Home Assistant envia o comando de desligar e avisa no celular.
- **Rotina noturna em dois estágios:** liga em 22 graus trinta minutos antes de dormir, sobe automaticamente para 24 graus às 2h da madrugada (quando o corpo esfria) e desliga às 6h30 antes do despertador.
- **Desligamento automático quando ninguém está em casa:** se todos os moradores saírem e o sensor da aleta ou medidor de consumo indicar ar ligado, o sistema desliga sozinho e evita horas de energia jogada fora.
- **Pré-resfriamento antes de chegar:** usando acesso remoto seguro ao Home Assistant, você aciona o ar 15 minutos antes de entrar no quarto em dias de calor extremo.

## Cuidados elétricos e posicionamento antes de finalizar

Antes de fixar o emissor IR definitivamente com fita dupla face, teste todos os comandos (ligar, mudar temperatura, alterar ventilação e desligar) tanto de dia quanto à noite. Luz solar direta batendo no receptor do ar-condicionado pode enfraquecer sinais infravermelhos fracos, então teste a distância real no horário de maior claridade do cômodo.

Evite também colocar emissores IR Zigbee a pilha em locais de difícil acesso: em uso diário intenso, modelos alimentados por cabo USB (5 V) respondem mais rápido, nunca entram em sono profundo e dispensam troca de pilha no meio do verão. Por fim, jamais ligue um ar-condicionado potente em uma tomada inteligente comum de 10 A só para cortar energia bruscamente, pois desligar o compressor no susto reduz a vida útil do equipamento e oferece risco de aquecimento na tomada. O desligamento deve ser sempre feito pelo comando infravermelho normal, usando o medidor apenas para leitura.

## Perguntas frequentes

### O controle remoto original continua funcionando normalmente?

Sim. Instalar um emissor infravermelho local não desativa nem substitui o controle físico que veio na caixa do ar-condicionado. Qualquer visita ou morador pode usar o controle normal na mão sempre que quiser.

### Se acabar a energia elétrica e o ar voltar desligado, o Home Assistant consegue religar?

Sim, desde que o servidor do Home Assistant e o roteador voltem normalmente e a automação avalie a condição desejada (por exemplo, temperatura acima de 27 graus com alguém presente no quarto). Porém, evite religar automaticamente quando não há ninguém em casa.

### Funciona também para ventilador de teto ou climatizador com controle remoto?

Sim. O mesmo emissor IR que controla o ar-condicionado do quarto consegue disparar comandos para TV, som, ventilador de teto ou climatizador que estejam no mesmo ambiente com linha de visão, desde que o controle original use infravermelho e não radiofrequência (RF). Para aparelhos de radiofrequência (433 MHz), é necessário um modelo como o Broadlink RM4 Pro.

### Quantos graus devo configurar para equilibrar conforto e economia?

Na maior parte das regiões do Brasil, manter o ambiente entre 23 °C e 25 °C entrega conforto térmico estável com consumo muito menor do que forçar 18 °C a noite toda. Um sensor de temperatura posicionado na altura da cama ajuda o Home Assistant a ajustar o ciclo com precisão.

## Fontes consultadas

- Home Assistant Official Documentation: Broadlink Local Integration (https://www.home-assistant.io/integrations/broadlink/)
- SmartIR Community Integration for Home Assistant (https://github.com/smartHomeHub/SmartIR)
- ESPHome Official Documentation: Infrared Climate Components (https://esphome.io/components/climate/climate_ir.html)
- Zigbee2MQTT Supported Infrared Blasters Database (https://www.zigbee2mqtt.io/supported-devices/)

## Próximo passo

Revise os princípios de independência da rede em [Automação sem nuvem: por que sua casa não precisa depender da internet](/pt/automacao-sem-nuvem-por-que-sua-casa-nao-precisa-depender-da-internet) e compare os protocolos locais disponíveis no [Comparador de protocolos Zigbee, Thread e Matter](/pt/ferramentas/comparador-zigbee). Para completar o conforto térmico controlando a entrada de sol nos cômodos, avance para [Cortinas e persianas automatizadas: motores, trilhos e integração local](/pt/cortinas-e-persianas-automatizadas-motores-trilhos-e-integracao-local) ou veja todos os guias em [Automação Residencial Local (sem nuvem)](/pt/automacao-residencial-local-sem-nuvem).
