# ESPHome para iniciantes: faça seu próprio sensor com ESP32

**Resposta direta:** O ESPHome transforma uma plaquinha ESP32 de R$ 25 a R$ 45 em um sensor ou controlador 100% local integrado nativamente ao Home Assistant sem precisar escrever código C++ do zero: você escreve poucas linhas em um arquivo YAML simples (dizendo qual placa usa e qual pino lê o sensor de temperatura, presença, relé ou Bluetooth Proxy), grava via navegador pela porta USB na primeira vez e, a partir daí, todas as atualizações acontecem pelo Wi-Fi (OTA) com criptografia local e resposta instantânea sem depender de nenhuma nuvem.

## Pontos-chave

1. Com o ESPHome você não programa em C++ na mão: descreve o hardware em YAML legível e o próprio ESPHome compila o firmware otimizado e expõe sensores, botões e relés direto no Home Assistant.
2. O primeiro projeto mais útil e à prova de erros (sem solda e sem comprar nenhum sensor extra!) é transformar um ESP32 comum em um **Bluetooth Proxy** para ler sensores de temperatura/umidade Bluetooth da casa inteira no Home Assistant.
3. Depois do primeiro upload pelo cabo USB (que pode ser feito direto no navegador via Web Serial no Chrome/Edge), você nunca mais precisa tirar o ESP32 da parede: todas as mudanças futuras vão pelo Wi-Fi (OTA).
4. Para projetos ligados em 110 V / 220 V (relés e medição de energia), nunca improvise plaquinhas soltas dentro da caixa de luz sem isolamento certificado: use módulos comerciais prontos com certificação (como Shelly ou Sonoff compatíveis com ESPHome) e reserve o ESP32 caseiro para sensores em baixa tensão (5 V / 3,3 V).
5. Prefira placas **ESP32 clássicas (ESP32-WROOM-32)** ou **ESP32-S3 / ESP32-C3** alimentadas por uma fonte USB de 5 V confiável (evite o ESP8266 antigo em projetos novos, pois tem menos memória e não suporta Bluetooth).

## Por que o ESPHome virou o superpoder favorito de quem usa Home Assistant

Quem monta automação residencial local uma hora esbarra em um problema que nenhum produto pronto de prateleira resolve bem (ou custa caro demais): monitorar a temperatura da adega e do freezer ao mesmo tempo, ler o nível de água da caixa d'água, detectar se o portão da garagem ficou meio aberto, construir um sensor de presença por radar mmWave ajustável ao centímetro ou integrar vários sensores Bluetooth distantes do servidor.

Antigamente, construir algo assim exigia abrir o Arduino IDE, caçar cinco bibliotecas desatualizadas, configurar MQTT manualmente e lidar com quedas de Wi-Fi toda semana. O **ESPHome** (projeto mantido pela Open Home Foundation, a mesma organização por trás do Home Assistant) eliminou quase toda essa fricção:

* **API nativa criptografada:** o ESP32 conversa direto com o Home Assistant na rede local sem precisar nem de broker MQTT.
* **Descoberta automática:** assim que o ESP32 entra no Wi-Fi, o Home Assistant já mostra uma notificação "Novo dispositivo ESPHome encontrado" com todas as entidades prontas.
* **Autonomia local:** você pode até colocar automações de segurança simples *dentro do próprio ESP32* (por exemplo, desligar uma bomba de aquário após 2 minutos mesmo se o Wi-Fi ou o Home Assistant caírem!).

Se você ainda está montando sua central local, confira primeiro [Home Assistant para iniciantes](/pt/home-assistant-para-iniciantes-instalacao-e-primeiros-dispositivos) e [Home Assistant em mini PC](/pt/home-assistant-server-em-mini-pc-instalacao-local-do-zero).

## O que comprar para começar (kit de menos de R$ 80 no Brasil)

Para fazer seus dois primeiros projetos sem solda nenhuma, você só precisa de cinco itens fáceis de achar em lojas de eletrônica brasileiras (ou marketplaces):

| Item | Especificação recomendada | Faixa de preço no Brasil | Para que serve |
| --- | --- | --- | --- |
| **Placa ESP32 DevKit v1** | Chip ESP32-WROOM-32 (30 ou 38 pinos, USB-C ou Micro-USB) | R$ 28 a R$ 48 | Cérebro do sensor com Wi-Fi + Bluetooth embutidos |
| **Cabo USB de DADOS** | Atenção: precisa transmitir dados, não apenas carga! | R$ 10 a R$ 20 | Gravar o primeiro firmware pelo navegador |
| **Sensor de temperatura/umidade** | **BME280** ou **SHT30 / SHT40** (I2C) ou **DHT22** (evite DHT11, que é impreciso) | R$ 15 a R$ 35 | Medir temperatura e umidade reais com precisão |
| **Cabos Jumper Fêmea-Fêmea** | Pacote com 10 a 20 fios coloridos (20 cm) | R$ 8 a R$ 15 | Ligar o sensor aos pinos do ESP32 sem ferro de solda |
| **Fonte USB 5 V / 1 A + caixinha plástica** | Carregador de celular antigo de boa marca + caixinha Patola ou impressa em 3D | R$ 10 a R$ 25 | Alimentar o projeto 24/7 com acabamento seguro |

**Cuidado clássico na primeira tentativa:** 70% das pessoas que acham que o ESP32 veio "queimado" estão usando um cabo USB vagabundo de fone ou lanterna que só tem os dois fios de energia e **não tem fios de dados**. Se o computador não emitir som de dispositivo USB conectado nem mostrar uma porta COM/Serial, troque o cabo primeiro!

## Projeto 0 (5 minutos, zero fios): Bluetooth Proxy pronto direto pelo navegador

Antes de encostar em qualquer fio jumper, teste o poder do ESPHome transformando seu ESP32 nu em um **Bluetooth Proxy**: ele recebe sinais de sensores Bluetooth de baixo consumo (como termômetros Xiaomi LYWSD03MMC, balanças, tags de presença ou fechaduras SwitchBot) em um cômodo distante e envia tudo pelo Wi-Fi para o Home Assistant!

1. Plugue o ESP32 no computador usando Chrome ou Microsoft Edge.
2. Acesse a página oficial pronta da equipe do ESPHome (`https://esphome.io/projects/?type=bluetooth`).
3. Clique em **Connect**, selecione a porta serial do ESP32 (se o Windows não reconhecer, instale o driver oficial CP210x da Silicon Labs ou CH340 conforme o chip quadradinho perto da porta USB da sua placa).
4. Aguarde ~2 minutos enquanto o navegador grava o firmware.
5. Na mesma tela, informe o nome e a senha do seu Wi-Fi 2,4 GHz.
6. Abra o Home Assistant -> **Configurações -> Dispositivos e Serviços**: o Bluetooth Proxy já aparece descoberto automaticamente e pronto para adotar!

## Projeto 1: Seu primeiro sensor de temperatura e umidade com YAML (sem solda)

Agora vamos criar um sensor real usando um módulo **DHT22** (ou **BME280**, ainda mais preciso e estável) conectado com apenas 3 ou 4 fios jumper no ESP32.

### Passo 1: Instale o Add-on ESPHome Device Builder no Home Assistant

No Home Assistant OS, vá em **Configurações -> Add-ons -> Loja de Add-ons**, procure por **ESPHome Device Builder**, clique em Instalar e inicie o add-on. (Se você roda Home Assistant em Docker puro, pode subir o container oficial `ghcr.io/esphome/esphome`.)

### Passo 2: Conecte o sensor DHT22 (com a placa DESLIGADA da USB!)

* Pino **VCC / `+`** do DHT22 -> pino **`3V3`** do ESP32 (nunca ligue 5 V em pinos de sinal do ESP32, pois a lógica dele é estritamente 3,3 V!).
* Pino **GND / `-`** do DHT22 -> pino **`GND`** do ESP32.
* Pino **DATA / `OUT`** do DHT22 -> pino **`GPIO4` (D4)** do ESP32.

### Passo 3: Crie o dispositivo e adicione o bloco YAML

No painel do ESPHome, clique em **+ NEW DEVICE**, dê um nome simples sem acentos nem espaços (ex.: `sensor-escritorio`), escolha **ESP32** e grave a base inicial pela USB. Depois, clique em **EDIT** no cartão do dispositivo e adicione as 10 linhas abaixo ao final do YAML já gerado (mantendo as chaves `api`, `ota` e `wifi` que o assistente criou automaticamente):

```yaml
sensor:
  - platform: dht
    pin: GPIO4
    model: DHT22
    temperature:
      name: "Temperatura Escritório"
    humidity:
      name: "Umidade Escritório"
    update_interval: 30s
```

Clique em **SAVE -> INSTALL -> Wirelessly (OTA)**. O ESPHome compila o firmware automaticamente e envia pelo Wi-Fi em ~40 segundos. Em menos de 1 minuto, os gráficos de temperatura e umidade já estão ao vivo no seu [dashboard da casa no tablet](/pt/dashboard-da-casa-no-tablet-painel-simples-para-a-familia-inteira-usar)!

## 5 ideias práticas de sensores ESPHome que resolvem dores reais em casa

Depois de pegar o jeito do YAML, as possibilidades explodem gastando menos de R$ 60 por projeto:

1. **Sensor de presença milimétrica (mmWave LD2410C + ESP32):** detecta se há alguém sentado imóvel no sofá ou trabalhando no computador (onde sensores PIR comuns apagam a luz!), com ajuste fino de distância em centímetros.
2. **Sensor de portão da garagem com confirmação de aberto/fechado:** dois sensores magnéticos reed switch ligados a pinos GPIO confirmam com 100% de certeza o estado real do portão (combine com [automação do portão e da garagem](/pt/automacao-do-portao-e-da-garagem-com-confirmacao-de-estado-aberto)).
3. **Monitor de temperatura de geladeira e freezer (sensor à prova d'água DS18B20):** o cabo fino passa pela borracha da porta sem comprometer a vedação e alerta no celular se alguém esqueceu a porta aberta ou se o compressor falhou.
4. **Sensor de nível de caixa d'água ou cisterna (ultrassônico à prova d'água JSN-SR04T):** mostra a porcentagem de água restante no Home Assistant antes de faltar água no banho.
5. **Controle infravermelho local para ar-condicionado antigo:** um LED emissor IR + receptor IR num ESP32 de R$ 35 controla o split 100% localmente sem nuvem chinesa (veja também [ar-condicionado antigo no Home Assistant](/pt/ar-condicionado-antigo-no-home-assistant-com-infravermelho-local)).

## Cuidados de segurança elétrica e boas práticas de rede

* **Mantenha seus projetos caseiros em baixa tensão (3,3 V / 5 V / 12 V DC):** para acionar cargas de 110 V / 220 V (lâmpadas, tomadas, bombas), prefira dispositivos prontos com carcaça antichama e certificação (como módulos Shelly Plus ou Sonoff compatíveis com ESPHome) em vez de soldar fios de 220 V em relés abertos dentro da parede.
* **Fixe o IP ou use mDNS limpo na rede Wi-Fi 2,4 GHz:** o ESP32 só conecta em **Wi-Fi 2,4 GHz** (não enxerga redes 5 GHz). Reserve o IP no roteador para acelerar a reconexão após quedas de energia.
* **Cuidado com os pinos "especiais" (Strapping Pins) do ESP32:** evite ligar sensores nos pinos `GPIO0`, `GPIO2`, `GPIO12` e `GPIO15` (que afetam o modo de boot) e lembre que `GPIO34` a `GPIO39` são apenas leitura (entrada) e não têm resistor pull-up interno. Pinos super seguros para começar: **`GPIO4`, `GPIO16`, `GPIO17`, `GPIO18`, `GPIO19`, `GPIO21`, `GPIO22`, `GPIO23`, `GPIO25`, `GPIO26`, `GPIO27`, `GPIO32`, `GPIO33`**.
* **Não compile firmwares em hardware com pouca RAM sem cuidado:** em um Raspberry Pi com apenas 1 GB de RAM, compilar ESPHome pode travar a placa por falta de memória. Em um mini PC com 4 GB+ de RAM (ou compilando no seu notebook), a compilação roda lisa e rápida.

## Perguntas frequentes (FAQ)

### Preciso saber programar para usar ESPHome?

Não. Se você consegue editar um arquivo de texto estruturado (YAML) respeitando os espaços de indentação e copiar exemplos prontos da documentação oficial do ESPHome, já consegue montar sensores de temperatura, presença, relés, telas OLED e medidores sem escrever uma linha de C++.

### Posso rodar um ESP32 com ESPHome à bateria (pilhas)?

Pode, mas **não é o ponto forte do Wi-Fi**. Como o rádio Wi-Fi gasta bastante energia ao conectar, um ESP32 ligado 24h drena uma pilha comum em 1 ou 2 dias. Para durar meses em bateria com ESPHome é preciso usar `deep_sleep` (o sensor dorme 15 minutos, acorda 3 segundos, envia a leitura e volta a dormir). Para sensores de porta/janela ou botões instantâneos a pilha, **Zigbee** continua muito superior ao Wi-Fi/ESPHome.

### Se o Home Assistant sair do ar, o ESP32 trava?

Por padrão, o ESPHome reinicia o ESP32 se ele ficar 15 minutos sem conseguir falar com o Home Assistant (`reboot_timeout`), justamente para se recuperar de travamentos de Wi-Fi. Se você montou uma automação autônoma dentro do próprio ESP32 (como um botão físico que acende um relé local), basta ajustar `reboot_timeout: 0s` na seção `api:` para ele continuar funcionando independentemente mesmo com o servidor desligado.

### Onde ficam salvos os meus arquivos YAML do ESPHome para backup?

Se você usa o Add-on oficial no Home Assistant OS, todos os arquivos YAML ficam dentro de `/config/esphome` e são incluídos automaticamente no seu [backup do Home Assistant](/pt/backup-do-home-assistant-restaure-toda-a-automacao-em-um-pc-novo).

## Fontes

* [ESPHome Official Documentation: Getting Started with ESPHome and Home Assistant](https://esphome.io/guides/getting_started_hassio.html) (Open Home Foundation / ESPHome)
* [ESPHome Ready-Made Projects: Bluetooth Proxy Web Installer](https://esphome.io/projects/?type=bluetooth) (ESPHome)
* [Espressif Systems: ESP32 Datasheet and GPIO Pin Reference](https://www.espressif.com/en/products/socs/esp32) (Espressif Systems)
* [Home Assistant Documentation: ESPHome Native API Integration](https://www.home-assistant.io/integrations/esphome/) (Home Assistant)
