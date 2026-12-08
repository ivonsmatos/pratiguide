# Zigbee com repetidores: mapa da rede, sinal fraco e dispositivos que travam a malha

**Resposta direta:** Uma rede Zigbee estável em casa inteira não depende de um coordenador "superpotente", mas de uma malha (mesh) bem distribuída com repetidores (roteadores) alimentados na tomada em cada cômodo, longe de interferência do Wi-Fi 2,4 GHz e com cabo extensor USB no coordenador. A maioria das quedas de sensores acontece por quatro motivos concretos: coordenador plugado direto na porta USB 3.0 do servidor (interferência de rádio), sobreposição de canal com o Wi-Fi da casa, lâmpadas Zigbee desligadas no interruptor da parede (quebrando rotas da malha) e sensores de bateria "teimosos" (como modelos antigos da Aqara) que não trocam de roteador automaticamente quando o caminho muda.

## Pontos-chave

1. No Zigbee, quase todo dispositivo ligado permanentemente na energia elétrica (tomada inteligente, relé com neutro, interruptor com neutro, extensor dedicado) atua como repetidor e fortalece a malha inteira.
2. Nunca plugue o dongle coordenador Zigbee direto na porta USB 3.0 do mini PC ou Raspberry Pi: use sempre um cabo extensor USB 2.0 blindado de 1 a 2 metros para afastar a antena do ruído eletromagnético de 2,4 GHz.
3. Escolha o canal Zigbee (11, 15, 20 ou 25) longe do canal do seu Wi-Fi 2,4 GHz (que deve ficar fixo em 1, 6 ou 11 em largura de 20 MHz).
4. Interruptores sem neutro e sensores a bateria são apenas dispositivos finais (*end devices*): eles nunca repetem sinal. Lâmpadas inteligentes até repetem em alguns modelos, mas derrubam a malha se alguém apagar o interruptor físico.
5. Ao instalar um sensor a bateria novo, pareie o dispositivo já próximo ao repetidor definitivo (ou usando a opção "Permitir entrada por este roteador" no Zigbee2MQTT), e não ao lado do servidor no escritório.

## Como funciona a malha Zigbee na prática (os 3 papéis)

Para diagnosticar por que o sensor da lavanderia cai toda semana enquanto o da sala nunca falha, você precisa conhecer os três papéis existentes em toda rede Zigbee:

1. **Coordenador (apenas 1 por rede):** é o dongle USB ou ponte Ethernet (como Sonoff ZBDongle-P, Sonoff ZBDongle-E ou SLZB-06) ligado ao Home Assistant. Ele cria a rede, guarda as chaves de criptografia e conversa com os primeiros dispositivos ao redor. Sozinho, ele suporta um número limitado de conexões diretas (em geral 20 a 40 filhos diretos), mas com roteadores a rede escala facilmente para 100+ dispositivos.
2. **Roteadores / Repetidores (a espinha dorsal):** dispositivos alimentados permanentemente pela rede elétrica, como tomadas inteligentes (plugs), módulos relé com fio neutro, interruptores com neutro e repetidores USB dedicados. Eles ficam acordados 100% do tempo, recebem sinais fracos de sensores distantes e reencaminham os pacotes até o coordenador.
3. **Dispositivos finais / End Devices (sensores e botões):** sensores de porta/janela, presença a pilha, temperatura, [sensor de vazamento de água](/pt/sensor-de-vazamento-de-agua-automacao-barata-que-evita-prejuizo-grande) e botões sem fio. Para a bateria durar 1 a 2 anos, eles passam 99,9% do tempo dormindo e **nunca repetem sinal de outros aparelhos**.

Se quiser revisar a diferença entre Zigbee, Thread e Matter antes de expandir a casa, confira [Zigbee, Z-Wave, Thread e Matter explicados](/pt/zigbee-z-wave-thread-e-matter-os-protocolos-explicados-sem-jargao).

## As 4 causas ocultas de sinal fraco e quedas aleatórias

### 1. Interferência de porta USB 3.0 no coordenador (o vilão mais subestimado)

A especificação oficial da Intel documenta há anos que cabos, conectores e controladoras USB 3.0 emitem ruído de banda larga exatamente na faixa de **2,4 GHz**, a mesma frequência usada pelo Zigbee. Plugar o dongle Zigbee colado na traseira de um mini PC com SSD USB 3.0 reduz drasticamente a sensibilidade de recepção, fazendo sensores a 4 metros parecerem estar a 20 metros.

**Solução imediata (custa menos de R$ 20):** ligue o dongle na porta **USB 2.0** (preta, não azul) através de um **cabo extensor USB de 1 a 2 metros**, mantendo o dongle longe do gabinete metálico do servidor, longe de HDs externos e a pelo menos 1,5 metro do roteador Wi-Fi. Se quiser ir além, coordenadores PoE/Ethernet (como SLZB-06) permitem posicionar a antena no ponto central do apartamento usando apenas cabo de rede.

### 2. Colisão entre o canal do Wi-Fi 2,4 GHz e o canal Zigbee

Wi-Fi 2,4 GHz e Zigbee dividem o mesmo espectro, mas o Wi-Fi transmite com potência até 10 a 20 vezes maior. Se o seu roteador Wi-Fi está em "Canal Automático" e largura de "40 MHz", ele varre metade da banda e atropela o Zigbee.

| Canal do Wi-Fi 2,4 GHz (fixe em 20 MHz) | Melhor canal Zigbee livre | Observação prática |
| --- | --- | --- |
| Wi-Fi no canal **1** | Zigbee no canal **20** ou **25** | Excelente separação; canal 25 sofre menos com vizinhos, mas alguns sensores antigos preferem 15 ou 20 |
| Wi-Fi no canal **6** | Zigbee no canal **11** ou **25** | Evita o centro ocupado pelo Wi-Fi 6 |
| Wi-Fi no canal **11** | Zigbee no canal **11** ou **15** | Boa opção se o prédio tiver muitos roteadores no canal 11 |

**Regra de ouro:** fixe o Wi-Fi 2,4 GHz da sua casa em **largura de 20 MHz** (nunca 40 MHz) em um único canal (por exemplo, canal 1 ou canal 6) e configure o Zigbee no lado oposto (por exemplo, canal **20** ou **25**). Lembre apenas de que trocar o canal Zigbee em uma rede já montada normalmente exige reparar os dispositivos, então vale acertar isso o quanto antes!

### 3. Dispositivos que "travam" ou envenenam a malha Zigbee

Nem todo dispositivo ligado na tomada é um bom roteador. Na prática do Zigbee2MQTT e do ZHA, alguns equipamentos são famosos por causar travamentos misteriosos:

* **Lâmpadas inteligentes desligadas no interruptor de parede:** muitas lâmpadas Zigbee anunciam para a rede que são roteadores. Dez sensores de janela se conectam através da lâmpada da sala. À noite, alguém aperta o interruptor comum na parede, corta a energia da lâmpada e todos os dez sensores perdem a rota de uma vez. **Solução:** nunca dependa de lâmpadas como roteadores críticos (ou mantenha as lâmpadas sempre energizadas usando interruptor inteligente em modo *decoupled*/desacoplado).
* **Lâmpadas antigas da linha ZLL (ex.: algumas Osram Lightify / Cree antigas):** têm memória de buffer minúscula e descartam pacotes de sensores de outras marcas.
* **Sensores Aqara/Xiaomi de gerações antigas (Zigbee 1.2):** eles são ótimos e baratos, mas são "teimosos": grudam no primeiro roteador com que foram pareados e se recusam a migrar para um repetidor mais próximo depois, além de não gostarem de certos roteadores genéricos. Pareie cada sensor Aqara exatamente no cômodo onde ele vai morar (ou force o pareamento pelo roteador mais próximo no Zigbee2MQTT).
* **Sensores de presença mmWave Tuya baratos com spam na rede:** alguns sensores de presença por radar (mmWave) mal configurados enviam 5 a 10 mensagens por segundo informando a distância em centímetros. Dois ou três sensores desses na mesma malha saturam o coordenador e atrasam todas as luzes da casa. Ajuste o intervalo de relatório ou filtre modelos conhecidos por flood antes de comprar.

### 4. Falta de roteadores nos "gargalos" físicos da construção brasileira

Paredes de alvenaria com tijolo cerâmico, concreto armado, azulejo de banheiro/cozinha, espelhos grandes e geladeiras atenuam muito o sinal de 2,4 GHz. Um sinal que atravessa 15 metros em linha reta no corredor pode morrer depois de 4 metros cruzando a parede hidráulica da cozinha e o armário metálico.

## Como ler o Mapa da Rede e o LQI sem se confundir

Tanto o **Zigbee2MQTT** (aba *Map*) quanto o **ZHA** (*Visualization*) desenham um mapa conectando o coordenador, os roteadores (em azul/verde) e os dispositivos finais (em cinza/amarelo), exibindo um número chamado **LQI (Link Quality Indicator)** de 0 a 255.

* **LQI acima de 120:** conexão excelente e folgada.
* **LQI entre 70 e 120:** conexão boa e estável no dia a dia.
* **LQI abaixo de 50:** zona de risco; pacotes precisam de retransmissão, a bateria do sensor acaba muito mais rápido e os comandos atrasam ou falham.
* **Sinal de alerta no mapa:** se você vir um sensor na ponta do apartamento conectado diretamente ao coordenador (com LQI 25) ignorando uma tomada inteligente a 2 metros dele, remova o sensor e pareie novamente diretamente pelo roteador daquele cômodo. No Zigbee2MQTT, basta clicar na setinha ao lado de **"Permitir entrada"** e escolher **"Permitir entrada (Nome_do_Roteador)"**!

## Como escolher bons repetidores Zigbee (sem gastar à toa)

Você não precisa comprar 10 repetidores USB dedicados que não fazem mais nada na tomada. O jeito mais inteligente e econômico é usar **dispositivos úteis que ficam ligados 24/7 na energia**:

1. **Tomadas inteligentes Zigbee (Smart Plugs de 10 A ou 16 A):** custam barato, permitem medir consumo de geladeira/TV/máquina de lavar e atuam como ótimos repetidores em salas, quartos e corredores.
2. **Módulos relé ou interruptores inteligentes COM fio neutro:** ficam dentro da caixinha 4x2 da parede recebendo fase + neutro o tempo todo, espalhando sinal confiável por todos os cômodos (atenção: modelos *sem neutro* não funcionam como repetidores!).
3. **Repetidores dedicados USB (como Tuya USB repeater ou IKEA Tradfri repeater):** úteis em corredores sem tomada livre ou pontos de passagem até a garagem ou varanda.
4. **Regra prática de densidade:** para uma casa ou apartamento padrão, mire em **1 bom roteador (tomada ou relé com neutro) a cada 1 ou 2 cômodos**, garantindo que cada roteador enxergue pelo menos outros 2 roteadores com LQI acima de 80. Assim, se uma tomada for tirada da parede por engano, a malha tem rota alternativa imediata.

Para combinar uma rede Zigbee bem estruturada com automações locais à prova de falhas, veja também [Home Assistant para iniciantes](/pt/home-assistant-para-iniciantes-instalacao-e-primeiros-dispositivos) e [automações que sobrevivem a queda de energia](/pt/automacoes-que-sobrevivem-a-queda-de-energia-o-que-religar-e-em-que).

## Checklist rápido para consertar uma rede Zigbee instável hoje

1. Coloque o coordenador em um **cabo extensor USB 2.0 de 1 a 2 m**, longe do mini PC e do roteador Wi-Fi.
2. Atualize o firmware do coordenador (Z-Stack para chips TI CC2652P ou EmberZNet para Silicon Labs EFR32MG21) antes de culpar os sensores.
3. Trave o Wi-Fi 2,4 GHz da casa em **20 MHz** em um canal fixo distante do canal Zigbee.
4. Adicione 2 a 4 tomadas inteligentes Zigbee em pontos estratégicos (corredor central, sala, quarto mais distante).
5. Pareie primeiro todos os **roteadores** (de perto para longe do coordenador) e só depois pareie os **sensores a bateria** já nos locais definitivos.
6. Verifique nos logs do Zigbee2MQTT/ZHA se algum sensor mmWave ou tomada de medição de energia está gerando dezenas de mensagens por segundo e ajuste o intervalo de relatório.

## Perguntas frequentes (FAQ)

### Quantos dispositivos um único coordenador Zigbee aguenta?

Um coordenador moderno (como CC2652P ou EFR32MG21) aguenta em torno de 20 a 40 dispositivos conectados *diretamente* a ele, mas com roteadores distribuídos pela casa a mesma rede suporta facilmente **100 a 200 dispositivos** sem perda de desempenho.

### Interruptor Zigbee sem neutro funciona como repetidor?

Não. Interruptores sem neutro trabalham com corrente mínima passando pela carga da lâmpada e não têm alimentação estável suficiente para manter o rádio ligado 100% do tempo como roteador. Apenas interruptores e relés **com fio neutro** repetem sinal Zigbee.

### Preciso trocar todos os sensores de lugar se adicionar uma tomada repetidora nova?

Na maioria dos dispositivos Zigbee 3.0 modernos, após 24 a 48 horas a malha se reorganiza sozinha ou basta remover a pilha do sensor por 10 segundos para ele buscar um pai melhor. Apenas em sensores mais antigos (como alguns modelos Xiaomi/Aqara Zigbee 1.2) vale remover e parear novamente mirando direto no novo roteador pelo Zigbee2MQTT.

### Vale a pena usar dois coordenadores Zigbee na mesma casa?

Na quase totalidade das residências, **não**. Uma única malha bem povoada de roteadores é mais forte, mais simples de manter e evita que duas redes compitam por canais de 2,4 GHz. Só faz sentido usar uma segunda rede Zigbee separada em casos específicos, como uma edícula ou garagem distante onde não existe nenhum ponto de energia intermediário, ligando um segundo coordenador via cabo Ethernet (PoE).

## Fontes

* [Zigbee2MQTT Documentation: Improve Network Range and Stability](https://www.zigbee2mqtt.io/guide/zigbee/improve_network_range_and_stability.html) (Zigbee2MQTT)
* [Home Assistant ZHA Documentation: Zigbee Interference Avoidance and Best Practices](https://www.home-assistant.io/integrations/zha/#zigbee-interference-avoidance-and-network-rangecoverage-optimization) (Home Assistant)
* [Intel White Paper: USB 3.0 Radio Frequency Interference Impact on 2.4 GHz Wireless Devices](https://www.usb.org/sites/default/files/327216.pdf) (Intel / USB-IF)
* [MetaGeek: ZigBee and Wi-Fi Coexistence Guide](https://www.metageek.com/training/resources/zigbee-wifi-coexistence/) (MetaGeek)
