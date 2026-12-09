# VLANs em casa sem complicar: separar IoT, visitas e computadores

**Resposta direta:** Usar VLANs em casa significa dividir sua rede física (os mesmos cabos e o mesmo Access Point Wi-Fi) em compartimentos lógicos isolados pelo firewall, para que uma câmera Wi-Fi barata, uma Smart TV antiga ou o celular de um visitante jamais consigam enxergar seu computador de trabalho, seu NAS com fotos da família ou o painel do roteador. Você não precisa criar 10 sub-redes complicadas como uma multinacional: para 95% das casas com homelab, apenas 3 redes já entregam praticamente toda a segurança possível (Rede Principal para família/computadores, Rede IoT para dispositivos inteligentes e TVs, e Rede Visitantes só com acesso à internet).

## Pontos-chave

1. **Menos VLANs significa menos manutenção:** três redes bem desenhadas (LAN Principal, IoT e Visitantes) resolvem quase 100% dos riscos domésticos sem transformar sua casa em um labirinto impossível de diagnosticar.
2. **Você precisa de 3 peças compatíveis com o padrão IEEE 802.1Q:** um roteador/firewall com suporte a VLANs (como OPNsense, OpenWrt, MikroTik ou UniFi), um switch gerenciável (para portas cabeadas) e um Access Point capaz de associar nomes de Wi-Fi (SSIDs) diferentes a VLANs diferentes.
3. **O segredo do isolamento é a direção da conexão (regras stateful):** sua Rede Principal pode iniciar conexões para a Rede IoT (para configurar uma impressora ou ver uma câmera), mas a Rede IoT **não pode iniciar conexões** para a Rede Principal nem para o painel do firewall.
4. **Impressora, Chromecast e AirPlay são o único "pulo do gato":** se a TV ou impressora ficar na VLAN IoT, ative um repetidor **mDNS** (como Avahi no OPNsense) entre LAN e IoT para continuar espelhando tela e imprimindo do celular sem abrir buracos de segurança.
5. **Deixe sempre uma porta de emergência na LAN Principal:** antes de aplicar regras restritivas, reserve uma porta física dedicada no firewall ou switch para administrar a rede caso uma regra mal escrita bloqueie seu acesso.

## Por que uma rede doméstica plana virou risco real

Em uma casa comum, todo aparelho conectado ao Wi-Fi ou ao cabo recebe um IP na mesma faixa (por exemplo, `192.168.1.x`). Isso significa que qualquer equipamento ligado na rede pode conversar livremente com qualquer outro equipamento da casa sem passar por nenhuma regra de firewall:

* A lâmpada Wi-Fi sem atualização desde 2021 divide o mesmo espaço que o notebook onde você acessa o banco e faz trabalho remoto.
* A câmera de babá eletrônica barata ou a TV Box genérica consegue escanear as portas do seu NAS e tentar conexões no seu servidor doméstico.
* O celular de uma visita (que pode estar infectado sem que ela saiba) enxerga sua impressora, seus alto-falantes inteligentes e seus compartilhamentos de rede local.

Criar **VLANs (Virtual Local Area Networks)** resolve o problema na raiz seguindo o padrão IEEE 802.1Q: cada pacote de rede recebe uma pequena etiqueta numérica (VLAN ID, como `10`, `20` ou `30`). Assim, usando **um único cabo** entre o firewall, o switch e o Access Point (chamado de **porta Trunk**), o tráfego de cada grupo viaja separado e só cruza de uma rede para outra se o firewall autorizar explicitamente.

## O desenho de 3 VLANs que funciona em quase toda casa

Esqueça tutoriais que criam 8 VLANs separadas (Management, Servers, Storage, Cameras, Kids, Media, IoT, Guest). Em uma residência, excesso de VLANs faz você desistir no primeiro fim de semana em que o Spotify Connect ou a impressora pararem de funcionar. Comece com este modelo limpo e previsível:

| VLAN ID | Nome sugerido | Sub-rede IPv4 | Quem entra aqui | Acesso permitido |
| :--- | :--- | :--- | :--- | :--- |
| **LAN (sem tag / VLAN 1 ou 10)** | **Principal (Família)** | `192.168.10.0/24` | Notebooks, celulares da casa, NAS, servidor Homelab, painel do firewall | Acesso total à internet e pode iniciar acesso para a VLAN IoT |
| **VLAN 20** | **IoT / Casa Smart** | `192.168.20.0/24` | Lâmpadas/tomadas Wi-Fi, Smart TVs, Alexa/Google Home, câmeras, impressora | Internet liberada (ou bloqueada para câmeras locais), DNS local permitido; **bloqueado** iniciar acesso para LAN e Visitantes |
| **VLAN 30** | **Visitantes (Guest)** | `192.168.30.0/24` | Celulares de amigos, familiares de passagem, prestadores de serviço | **Apenas internet** + DNS; bloqueado acesso a toda rede privada (`RFC 1918`) e isolamento entre clientes |

**Dica de ouro para não confundir números:** use o **mesmo número** na VLAN ID e no terceiro octeto do IP (`VLAN 20` -> `192.168.20.x`, `VLAN 30` -> `192.168.30.x`). Só de olhar para o endereço IP de qualquer aparelho no log, você sabe imediatamente a qual VLAN ele pertence!

## O hardware mínimo necessário (sem gastar fortuna)

Para VLANs funcionarem de ponta a ponta, todos os equipamentos no caminho entre o firewall e o dispositivo precisam entender etiquetas 802.1Q:

1. **Firewall / Roteador com VLANs:** um mini PC com [OPNsense em casa](/pt/firewall-em-casa-com-opnsense-primeiro-passo-alem-do-roteador-da), um roteador compatível com OpenWrt ou um roteador MikroTik / UniFi. Roteadores comuns entregues por operadoras quase nunca oferecem VLANs utilizáveis.
2. **Switch gerenciável simples (Smart Managed):** um switch de 5 ou 8 portas Gigabit gerenciável (ex.: TP-Link TL-SG108E / Omada, Intelbras SG 1008 MR, MikroTik ou UniFi Flex Mini) custa pouco a mais que um switch burro comum e permite definir portas **Trunk** (levam várias VLANs etiquetadas) e portas **Access** (entregam uma única VLAN sem etiqueta para um aparelho comum como uma câmera cabeada ou TV).
3. **Access Point com múltiplos SSIDs mapeados a VLANs:** modelos de entrada como TP-Link Omada (EAP225 / EAP610), Ubiquiti UniFi (U6+ / U6 Lite), Grandstream GWN ou um roteador Wi-Fi rodando OpenWrt permitem criar 3 redes Wi-Fi saindo da mesma antena:
   * `Casa-WiFi` -> VLAN Principal
   * `Casa-IoT` (de preferência 2.4 GHz para máxima compatibilidade com tomadas e lâmpadas!) -> VLAN 20
   * `Casa-Visitas` (com Client Isolation ativado!) -> VLAN 30

**Atenção ao switch "burro" (não gerenciável) no meio do caminho:** nunca coloque um switch comum barato entre o firewall e um Access Point que usa VLANs. Alguns modelos antigos descartam ou corrompem a tag 802.1Q, gerando quedas misteriosas impossíveis de entender. Use switch não gerenciável apenas **depois** de uma porta Access que já entrega uma única VLAN (por exemplo, atrás do rack da TV onde tudo pertence à VLAN 20).

## Entendendo Trunk vs. Access em 30 segundos

Esse é o único conceito de rede que costuma confundir iniciantes, mas é super simples com uma analogia de envelopes:

* **Porta Access (Untagged / PVID):** usada para ligar **dispositivos finais** (um PC, uma Smart TV, uma câmera IP, uma impressora). O aparelho não sabe nada sobre VLANs; o switch coloca a etiqueta na entrada (ex.: VLAN 20) e remove a etiqueta na saída.
* **Porta Trunk (Tagged):** usada para ligar **equipamento de rede com equipamento de rede** (Firewall <-> Switch, ou Switch <-> Access Point). Por esse único cabo passam vários envelopes etiquetados ao mesmo tempo (VLAN 10 + VLAN 20 + VLAN 30).

Se você lembrar dessa regra simples (**Trunk entre caixas de rede; Access para dispositivos finais**), você evita 95% dos erros de configuração.

## Como configurar as regras de firewall sem quebrar a casa (exemplo OPNsense)

Um firewall moderno como o OPNsense é **stateful**: quando você permite que a `LAN` abra uma conexão para a `IoT`, o firewall automaticamente deixa o pacote de resposta voltar, **mesmo que a VLAN IoT esteja bloqueada de iniciar conexões para a LAN**.

### Passo 1: Crie um Alias `RFC1918_Privadas`

Em **Firewall > Aliases**, crie um alias do tipo `Network(s)` chamado `RFC1918_Privadas` contendo as três faixas privadas padrão da internet:
* `10.0.0.0/8`
* `172.16.0.0/12`
* `192.168.0.0/16`

Usar esse alias garante que, mesmo se você criar uma nova VLAN no futuro, a rede de Visitantes e a IoT continuem automaticamente impedidas de alcançar qualquer rede interna!

### Passo 2: Regras da VLAN 30 (`Visitantes`), na ordem exata de cima para baixo

1. **Allow DNS:** permitir protocolo `TCP/UDP` da rede `Visitantes net` para `Visitantes address` na porta `53` (para o visitante resolver nomes DNS via Unbound ou seu bloqueador, veja [AdGuard Home ou Pi-hole](/pt/adguard-home-ou-pi-hole-qual-bloqueador-de-rede-escolher)).
2. **Block Acesso ao Firewall:** bloquear qualquer tráfego de `Visitantes net` para `This Firewall` (impede visitantes de tentar abrir a tela de login HTTPS ou SSH do firewall).
3. **Block Redes Privadas:** bloquear qualquer tráfego de `Visitantes net` para o alias `RFC1918_Privadas` (impede alcançar LAN Principal, NAS, câmeras e IoT).
4. **Allow Internet:** permitir qualquer tráfego de `Visitantes net` para `Any` (como as redes privadas já foram bloqueadas na regra anterior, só sobra a internet pública!).

### Passo 3: Regras da VLAN 20 (`IoT`)

Comece quase idêntico à rede de Visitantes, adicionando exceções cirúrgicas apenas para o que realmente precisa falar com o servidor local:

1. **Allow DNS:** permitir `TCP/UDP` porta `53` para o servidor DNS local (ou `IoT address`).
2. **Allow exceção específica (opcional, ex.: Home Assistant / MQTT):** se você tem dispositivos ESPHome, Tasmota ou sensores Wi-Fi falando com o Home Assistant na LAN, libere **apenas** o IP fixo do Home Assistant e **apenas** a porta necessária (ex.: `1883` para MQTT ou `6053` para ESPHome), nunca a LAN inteira! Melhor ainda: se você usa [coordenador Zigbee local](/pt/coordenador-zigbee-como-escolher-e-posicionar-para-a-rede-nao-falhar), os sensores Zigbee nem têm IP Wi-Fi e ficam fisicamente fora da rede IP!
3. **Block Acesso ao Firewall:** bloquear `IoT net` para `This Firewall`.
4. **Block Redes Privadas:** bloquear `IoT net` para `RFC1918_Privadas`.
5. **Allow Internet (ou bloquear para câmeras locais):** permitir `IoT net` para `Any` para Smart TVs e aparelhos que precisam de nuvem. Para câmeras IP que gravam apenas no seu NVR/Frigate local, crie um alias `Cameras_Sem_Internet` e bloqueie também a saída delas para a internet!

## O pulo do gato: Chromecast, AirPlay, Spotify e impressora funcionando entre VLANs

Protocolos de descoberta automática (como Chromecast, AirPlay, impressoras AirPrint e Matter) usam pacotes multicast chamados **mDNS (porta UDP 5353)** que, por padrão, não atravessam de uma VLAN para outra.

Por isso, se você mover a Smart TV e a impressora para a `VLAN 20 (IoT)` enquanto seu celular fica na `LAN Principal`, o ícone de "Transmitir para TV" desaparece até você fazer dois ajustes rápidos:

1. **Instale o plugin `os-mdns-repeater` (no OPNsense) ou ative mDNS Reflector (no UniFi/OpenWrt):** marque apenas as interfaces `LAN` e `IoT` (nunca inclua `Visitantes`!). Isso repete os anúncios de descoberta entre as duas redes.
2. **Mantenha a regra de LAN -> IoT liberada:** como a `LAN Principal` pode iniciar conexões para a `IoT`, assim que o celular descobre a TV ou a impressora via mDNS, ele abre a conexão normalmente e a TV responde via regra stateful, **sem nunca dar permissão para a TV iniciar acesso aos seus computadores**.

Se ainda assim algum aparelho muito antigo (como certas caixas de som antigas) exigir estar exatamente na mesma sub-rede de broadcast, não transforme a rede em pesadelo: avalie se vale mantê-lo na VLAN IoT com exceção pontual ou revisar os cuidados gerais em [casa conectada segura](/pt/casa-conectada-segura-senhas-padrao-atualizacoes-e-rede-de-visitas).

## Roteiro seguro de migração sem derrubar o Wi-Fi da família

1. **Dia 1:** configure apenas a **VLAN 30 (Visitantes)** e teste no seu próprio celular: confirme que a internet funciona, que você consegue abrir sites, mas que dar `ping` ou abrir o IP do NAS e do painel do firewall falha imediatamente.
2. **Dia 2:** crie a **VLAN 20 (IoT)** e o Wi-Fi `Casa-IoT` (2.4 GHz) e migre apenas **2 aparelhos de teste** (uma Smart TV e uma tomada inteligente). Teste streaming, espelhamento mDNS e controle no Home Assistant.
3. **Fim de semana:** migre os demais aparelhos IoT aos poucos, anotando os IPs fixos (reservas DHCP) no firewall.
4. **Teste de segurança real:** conecte seu notebook no Wi-Fi `Casa-IoT` e tente acessar `https://IP-DO-FIREWALL`, `\\IP-DO-NAS` e o IP do seu PC de trabalho. Tudo deve dar tempo esgotado / bloqueado.
5. **Exporte o backup da configuração** (`config.xml` no OPNsense + backup da configuração do switch e do Access Point) no seu [backup 3-2-1 do homelab](/pt/backup-3-2-1-no-homelab-a-regra-que-evita-perder-tudo-de-uma-vez).

## Perguntas frequentes (FAQ)

### VLANs deixam a internet ou o Wi-Fi mais lentos?

Não. O cabeçalho 802.1Q adiciona apenas 4 bytes por pacote Ethernet e é processado em hardware (velocidade de linha) no switch e no Access Point. Você só nota impacto no firewall se trafegar gigabytes contínuos **entre VLANs diferentes** (por exemplo, um computador na LAN copiando filmes de 40 GB de um NAS colocado em outra VLAN). Por isso recomendamos manter computadores da família e NAS na **mesma VLAN Principal** (ou em portas 2.5 GbE se separados, veja [rede 2.5 GbE em casa](/pt/rede-2-5-gbe-em-casa-quando-o-upgrade-faz-diferenca-no-nas)).

### Posso criar VLANs usando apenas a rede de convidados do roteador da operadora?

A "rede de convidados" pronta de roteadores domésticos já oferece um isolamento básico útil para visitas e até para alguns aparelhos IoT simples, mas raramente permite regras finas (como deixar o Home Assistant conversar com a lâmpada enquanto bloqueia a lâmpada de falar com o NAS, ou bloquear câmeras de sair para a internet). Para controle real, é preciso firewall + switch/AP com 802.1Q.

### Onde devo colocar o Home Assistant: na LAN Principal ou na VLAN IoT?

Para a maioria das casas, manter o **Home Assistant na LAN Principal** (ou em uma rede de servidores confiáveis) e permitir que ele acesse a VLAN IoT é mais limpo e seguro, porque evita expor a interface do servidor dentro da rede menos confiável. Se você precisa de descoberta local mDNS para dispositivos Matter/ESPHome na IoT, ative o `mDNS Repeater` entre a interface do Home Assistant e a VLAN IoT.

### E se um dispositivo IoT for cabeado (como uma TV ou câmera PoE)?

Basta conectar o cabo dele em uma porta do switch gerenciável configurada como **Access (Untagged) / PVID 20**. O dispositivo recebe automaticamente um IP `192.168.20.x` da VLAN IoT sem precisar configurar nada no menu da TV ou da câmera.

## Fontes

* [OPNsense Official Documentation: VLANs, Firewall Rules and Aliases](https://docs.opnsense.org/manual/other-interfaces.html) (OPNsense Project)
* [IEEE 802.1Q Standard: Bridges and Bridged Networks (VLAN Tagging Overview)](https://1.ieee802.org/tsn/802-1q/) (IEEE 802.1 Working Group)
* [CISA / NSA: Securing Home Networks and Network Segmentation Recommendations](https://www.cisa.gov/resources-tools/resources/securing-home-network) (CISA)
* [CERT.br / NIC.br: Cartilha de Segurança para Internet (Segurança em Redes Domésticas e IoT)](https://cartilha.cert.br/) (CERT.br / NIC.br)
