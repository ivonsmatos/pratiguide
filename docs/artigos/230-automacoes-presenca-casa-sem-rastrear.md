# Automações por presença: a casa sabe quem chegou sem rastrear ninguém

**Resposta direta:** Você não precisa enviar sua localização GPS 24 horas por dia para servidores na nuvem para a casa saber quem chegou ou saiu. Combinando detecção local pela conexão do celular ao Wi-Fi do roteador, beacons Bluetooth (BLE) ou pinos individuais na fechadura eletrônica, o Home Assistant reconhece quem entrou em casa com privacidade total, zero histórico de deslocamento fora da residência e resposta rápida para abrir cenas, luzes e climatização.

---

## Pontos-chave

1. Detecção de presença **baseada em evento local** (Wi-Fi do roteador, Bluetooth/ESPHome ou PIN da fechadura) diz apenas se a pessoa está *em casa* ou *fora*, sem nunca registrar onde ela esteve na rua.
2. O segredo para não ter falsos "saiu de casa" quando o celular entra em repouso (deep sleep) é combinar duas fontes locais leves ou aplicar um atraso de confirmação (`for: 3 minutes`) antes de marcar ausência.
3. Para quem usa celular com endereço MAC aleatório no Wi-Fi, basta fixar o modo "Usar MAC do dispositivo" **apenas na rede Wi-Fi da própria casa** para manter a privacidade nas redes externas e a identificação estável dentro de casa.
4. Combine presença individual com o `Modo Visitas` para que a casa acolha cada morador com suas preferências sem nunca apagar luzes ou armar alarme quando houver convidados hospedados.

---

## O dilema da presença: conforto sem virar vigilância

Uma das sensações mais agradáveis de uma casa automatizada é abrir a porta à noite com as mãos cheias de compras e ver a luz da entrada acender suavemente, o ar-condicionado ajustar para a temperatura agradável e o alarme desarmar sozinho. E, quando o último morador sai para trabalhar, a casa desliga luzes esquecidas, abaixa a climatização e ativa os alertas de segurança.

O problema é que o método mais divulgado na internet exige instalar aplicativos que enviam o **GPS contínuo do celular o dia inteiro** para a nuvem (ou mesmo para o Home Assistant exposto na internet). Muita gente da família recusa esse modelo com toda razão: ninguém quer um mapa registrando cada parada na rua, nem gastar bateria do celular com rastreamento constante.

A boa notícia é que **a casa não precisa saber onde você está no bairro**. Ela só precisa responder a uma pergunta binária simples: *você está aqui dentro ou não?*

---

## Quatro formas 100% locais de detectar quem chegou (sem GPS)

Cada método tem um ponto forte. Combinar dois deles resolve 99% dos cenários domésticos:

| Método local | Como funciona | Velocidade na chegada | Privacidade fora de casa | Melhor uso |
| :--- | :--- | :--- | :--- | :--- |
| **1. Roteador Wi-Fi (integração local / Ping)** | O Home Assistant consulta o roteador (UniFi, OpenWrt, MikroTik, Asus, TP-Link Omada) ou envia ping local para o IP fixo do celular | 5 a 20 segundos ao se aproximar da porta | **100% privada** (zero GPS) | Saber quem está em casa sem instalar nada no celular |
| **2. Bluetooth / BLE Proxy (ESPHome + chaveiro/relógio)** | Uma plaquinha ESP32 barata perto da entrada detecta um chaveiro BLE (ou smartwatch/tag) da pessoa via Bermuda BLE | 2 a 5 segundos | **100% privada** (só lê alcance de ~10 m) | Detecção ultrarrápida até para crianças ou idosos sem celular |
| **3. PIN ou biometria na fechadura eletrônica** | A fechadura Zigbee/Z-Wave/Matter informa ao Home Assistant qual usuário destrancou a porta | Instantânea (menos de 1 segundo) | **100% privada** | Disparar cena personalizada de chegada no exato segundo em que a porta abre |
| **4. Sensores internos (porta + [presença mmWave](/pt/sensor-de-presenca-ou-de-movimento-automacao-de-luz-que-nao-irrita))** | Confirma se há gente dentro dos cômodos sem identificar quem é | Instantânea | **100% anônima** | Garantir que a casa nunca desligue luzes se houver visita ou alguém sem celular |

---

## Como configurar presença por Wi-Fi local sem falsos alarmes

O método mais fácil de implementar hoje (sem comprar hardware extra e sem instalar aplicativo no celular de ninguém) é detectar a entrada do celular no seu Wi-Fi doméstico. Para funcionar com estabilidade de relógio suíço, faça três ajustes obrigatórios:

### 1. Desative o MAC aleatório apenas no seu Wi-Fi de casa
Tanto o iPhone quanto o Android moderno usam "Endereço Wi-Fi Privado / MAC aleatório" por padrão para evitar rastreamento em shoppings e cafés. Mantenha essa proteção ligada nas redes públicas, mas **desative-a apenas na sua rede Wi-Fi doméstica** (em iPhone: *Ajustes > Wi-Fi > ícone (i) da sua rede > Endereço Wi-Fi Privado = Desativado*; em Android: *Privacidade > Usar MAC do dispositivo*).

### 2. Reserve um IP fixo (DHCP) para o celular de cada morador no roteador
No painel do roteador, amarre o endereço MAC de cada celular a um IP fixo interno (por exemplo, `192.168.1.51` para Morador A, `192.168.1.52` para Morador B). Assim, você pode usar tanto a integração nativa do seu roteador quanto a integração **Ping (ICMP)** do [Home Assistant](/pt/home-assistant-para-iniciantes-instalacao-e-primeiros-dispositivos).

### 3. Configure um tempo de carência na saída (consider_home)
Celulares (especialmente iPhones) colocam o Wi-Fi em modo economia de energia quando a tela apaga por vários minutos. Se o Home Assistant marcar "ausente" no primeiro segundo sem resposta, a luz vai apagar com você dormindo no sofá.
- **Chegada:** marque como `home` imediatamente no primeiro sinal (resposta rápida).
- **Saída:** só marque como `not_home` depois de **5 a 10 minutos contínuos** sem resposta no Wi-Fi **E** sem movimentação recente nos sensores internos da casa.

---

## A combinação campeã: Fechadura/BLE na chegada + Wi-Fi na permanência

Se você quer que a luz da entrada acenda **antes mesmo de você dar dois passos dentro de casa**, o Wi-Fi às vezes demora 10 segundos para reconectar no hall do elevador. A solução elegante é combinar dois gatilhos:

- **Para entrar (chegada instantânea):** sensor de abertura na porta principal + código PIN da fechadura (ou chaveiro BLE detectado pelo ESP32 próximo à porta). Assim que a porta abre após o PIN de "Maria", o Home Assistant sabe instantaneamente quem chegou e aciona a cena dela.
- **Para permanecer e sair:** Wi-Fi local do roteador (com janela de 8 minutos) + sensores internos de presença. Se os celulares saíram do Wi-Fi há 8 minutos, não há presença nos cômodos e o `Modo Visitas` está desligado, a casa entra em modo ausente com segurança total.

---

## Automações úteis (e nada invasivas) para usar com presença local

Depois que a entidade de grupo de moradores (`group.moradores` ou `zone.home` alimentada apenas por rastreadores locais) está confiável, quatro automações entregam quase todo o valor prático:

1. **Boas-vindas ao anoitecer:** quando a primeira pessoa chega depois do pôr do sol, acende a luz do hall e um abajur suave da sala em 40% (evitando entrar no escuro sem ligar holofotes no rosto).
2. **Saída econômica inteligente:** quando o último morador sai (e o `Modo Visitas` está `off`), desliga luzes esquecidas, desliga o ar-condicionado e envia uma notificação silenciosa se alguma janela ou porta da varanda ficou aberta.
3. **Conforto personalizado por cômodo:** se apenas um morador está em casa trabalhando no escritório, as rotinas de climatização e iluminação focam só nos ambientes em uso, sem aquecer ou resfriar quartos vazios.
4. **Simulação de presença em viagens:** quando ninguém está em casa por mais de 24 horas e o [Modo Férias](/pt/modo-ferias-simule-presenca-com-luzes-sons-e-rotinas-variaveis) está ativo, a casa aciona luzes variáveis à noite automaticamente.

---

## Como evitar os três erros que irritam a família

- **Erro 1: Criar painel mostrando "quem está onde" com log histórico detalhado.** Mesmo em rede local, transforme a presença em conforto invisível, não em relógio de ponto doméstico. Desative o histórico de longo prazo (Recorder) de entidades de rastreamento pessoal se ninguém precisa ver horários de entrada e saída.
- **Erro 2: Esquecer hóspedes e prestadores de serviço.** Sempre adicione a condição `input_boolean.modo_visitas == off` em qualquer automação que desligue equipamentos ou arme alertas quando os celulares dos moradores saem do Wi-Fi. Veja o guia completo de [automações que não falham com visitas](/pt/erros-que-fazem-a-automacao-falhar-com-visitas-em-casa-e-como-evitar).
- **Erro 3: Desligar a casa inteira com uma única queda de roteador.** Se o roteador reiniciar, todos os celulares somem do Wi-Fi ao mesmo tempo. Coloque uma condição simples verificando se o Home Assistant (ou o roteador) está online há mais de 5 minutos antes de disparar qualquer rotina de "todos saíram".

---

## Perguntas frequentes

### Preciso instalar o aplicativo do Home Assistant no celular de todo mundo da casa?
Não. Usando a integração local do roteador Wi-Fi (ou Ping + DHCP estático) ou um chaveiro Bluetooth BLE, você não precisa instalar nada no celular dos familiares, nem pedir permissão de localização em segundo plano.

### Beacons Bluetooth (chaveiros BLE) consomem muita bateria?
Não. Tags BLE simples (como iBeacon/Eddystone com pilha moeda CR2032) custam barato, cabem no molho de chaves e duram de 6 meses a mais de 1 ano com a mesma bateria, sendo lidas localmente por uma plaquinha ESP32 rodando ESPHome perto da porta.

### Posso usar sensores mmWave sozinhos sem identificar pessoas?
Sim! Para iluminação de cômodos (corredor, banheiro, cozinha, escritório), sensores de presença anônimos são até melhores do que saber *quem* entrou. A identificação local (Wi-Fi/BLE/PIN) entra apenas nas automações da casa inteira (chegada, saída, alarme e cenas pessoais).

---

## Próximo passo prático

Comece sem gastar um real hoje mesmo: fixe o endereço MAC local do seu celular no seu Wi-Fi doméstico, reserve um IP fixo no roteador e adicione a integração **Ping** no Home Assistant vinculada à sua Pessoa (`person`). Teste durante uma semana apenas com uma notificação simples de chegada e saída até calibrar o tempo de carência, e só depois conecte luzes e climatização.
