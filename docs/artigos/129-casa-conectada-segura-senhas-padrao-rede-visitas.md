# Casa conectada segura: senhas padrão, atualizações e rede de visitas

**Resposta direta:** Você não precisa de um firewall empresarial complicado para proteger sua casa conectada; **cinco ajustes gratuitos no roteador** (feitos em 20 minutos) já eliminam quase todos os riscos reais de dispositivos IoT (TVs, câmeras, tomadas, lâmpadas e geladeiras inteligentes): **trocar a senha administrativa padrão do roteador**, **usar WPA2/WPA3 com senha forte no Wi-Fi**, **desativar WPS e UPnP**, **isolar visitas e aparelhos IoT em uma rede de convidados (Guest Wi-Fi) ou VLAN**, e **manter firmware e apps atualizados**, preferindo sempre dispositivos locais (Zigbee/Thread) que nem sequer precisam de acesso à internet.

## O essencial em quatro pontos

1. **O roteador é o portão da casa inteira:** se a senha do painel administrativo do roteador continuar `admin / admin` (ou a senha impressa na etiqueta de baixo que todo visitante enxerga), qualquer aparelho comprometido na rede pode sequestrar seu DNS e redirecionar você para sites falsos de banco.
2. **Dispositivos IoT baratos raramente recebem atualizações de segurança:** câmeras Wi-Fi genéricas, tomadas baratas e TV boxes sem certificação podem ficar anos com brechas abertas; colocá-los na **rede de convidados (com isolamento de clientes)** ou usar **Zigbee/Thread sem Wi-Fi** impede que eles enxerguem seu notebook, celular ou NAS.
3. **Rede de visitas (Guest Wi-Fi) protege você e seus convidados:** amigos, prestadores de serviço e crianças com celulares desconhecidos ganham internet rápida sem acesso aos seus arquivos compartilhados, impressoras, câmeras locais nem ao painel do Home Assistant.
4. **Desativar UPnP e gerenciamento remoto (WAN) fecha as portas ocultas:** impede que um aplicativo malicioso ou câmera chinesa abra portas sozinha no seu roteador para a internet externa sem você saber.

## Por que uma lâmpada ou câmera barata vira porta de entrada para invasão

Muita gente se preocupa apenas com o celular e o notebook, esquecendo que uma casa brasileira comum hoje tem facilmente **15 a 40 aparelhos conectados ao mesmo Wi-Fi**: Smart TV, TV Box, robô aspirador, ar-condicionado, câmeras de bebê, lâmpadas Wi-Fi, Alexa, videogame, relógios e celulares de visitas.

O perigo mora em um ponto simples: **na maioria dos roteadores domésticos, tudo que está no mesmo Wi-Fi conversa livremente entre si**. Se uma câmera Wi-Fi barata (ou uma TV Box pirata cheia de malware, alvo frequente de alertas da Anatel e da Polícia Federal no Brasil) for invadida pela internet, o invasor ganha um posto de escuta **dentro da sua rede local** para tentar acessar seu roteador, seu [NAS caseiro](/pt/nas-caseiro-o-que-e-para-que-serve-e-quando-vale-a-pena-montar) ou interceptar o tráfego da casa.

## Mapa de defesa em 3 níveis (do básico imediato ao avançado)

| Nível de proteção | O que configurar | Equipamento necessário | Tempo para fazer | O que protege |
| :--- | :--- | :--- | :--- | :--- |
| **Nível 1: Essencial (toda casa hoje)** | Trocar senha admin do roteador, usar WPA2-AES/WPA3, desligar WPS, UPnP e acesso remoto WAN, ativar **Rede de Visitas (Guest)** | **O roteador que você já tem hoje** (da operadora ou próprio) | 15 minutos | Bloqueia invasão externa ao roteador, sequestro de DNS e acesso de visitantes aos seus computadores |
| **Nível 2: Casa Inteligente Limpa** | Preferir **Zigbee / Thread / Matter local** (sem Wi-Fi!) + ativar [Pi-hole na rede inteira](/pt/pi-hole-na-rede-inteira-bloqueie-anuncios-e-rastreadores-para-todos) + deixar câmeras gravando localmente sem nuvem | Roteador atual + coordenador Zigbee (~R$ 100) | 1 tarde | Zera a exposição de sensores/lâmpadas na internet e bloqueia telemetria agressiva de Smart TVs |
| **Nível 3: Segmentação por VLAN (avançado / homelab)** | Separar rede principal (PCs/celulares), rede **IoT sem acesso à internet** (câmeras/automação local) e rede **Guest** isolada | Roteador com suporte a VLAN (OpenWrt, UniFi, TP-Link Omada, MikroTik ou OPNsense) | 1 fim de semana | Isolamento profissional: mesmo se uma câmera ou Smart TV for comprometida, ela não enxerga nada fora da própria caixinha |

## Passo a passo: blindando seu roteador e casa conectada em 20 minutos

### Passo 1: Troque a senha do painel administrativo do roteador

1. Acesse o endereço do roteador no navegador (geralmente `192.168.0.1`, `192.168.1.1` ou `192.168.15.1`; o IP aparece em "Gateway padrão" nas configurações do Wi-Fi).
2. Faça login com a credencial atual (geralmente impressa na etiqueta sob o aparelho).
3. Altere imediatamente a **senha de administração do roteador** (não confunda com a senha do Wi-Fi!) para uma senha forte e única salva no seu [gerenciador de senhas](/pt/gerenciador-de-senhas-para-a-familia-comece-sem-travar-ninguem).
4. **Atenção:** se o roteador for da operadora e tiver um botão/opção **Gerenciamento Remoto (Remote Management / Acesso via WAN)**, confirme que está **DESATIVADO** para a internet externa.

### Passo 2: Ajuste criptografia do Wi-Fi e desligue WPS e UPnP

Dentro do painel do roteador, faça quatro cliques rápidos que fecham brechas clássicas:

- **Segurança Wi-Fi:** selecione **WPA3-Personal** ou **WPA2/WPA3 Transitional (AES)**. Nunca deixe em *WEP*, *WPA antigo* nem *TKIP*.
- **Senha do Wi-Fi principal:** use uma frase longa e fácil de digitar para a família (14+ caracteres, ex.: 4 palavras aleatórias com números), evitando nomes da família, número do apartamento ou telefone.
- **Desative o WPS (Wi-Fi Protected Setup):** aquele botão de pareamento por PIN de 8 dígitos tem falhas conhecidas de força bruta há mais de uma década. Desligue no painel!
- **Desative o UPnP (Universal Plug and Play):** o UPnP permite que qualquer aparelho ou vírus na sua rede peça ao roteador para abrir portas para a internet automaticamente. Desativar UPnP não atrapalha Netflix, WhatsApp nem navegação comum (só raros jogos antigos pedem abertura manual pontual).

### Passo 3: Crie a Rede de Visitas (Guest Wi-Fi) com isolamento ligado

Ative a **Rede para Convidados (Guest Network)** no roteador com um nome simples (ex.: `Casa_Visitas`) e uma senha diferente da rede principal. O detalhe mais importante: marque a caixinha **Isolamento de clientes / Impedir acesso à rede local (AP Isolation / Intranet Access: Disabled)**.

- **Quem entra na Rede de Visitas:** visitas, familiares de passagem, prestadores de serviço, celular de trabalho corporativo que você não controla e aparelhos Wi-Fi genéricos que só precisam de internet (como uma balança ou cafeteira Wi-Fi que não fala com seu Home Assistant).
- **Dica prática para visitas:** imprima um pequeno **QR Code do Wi-Fi de Visitas** e deixe em um quadrinho ou porta-retratos na sala; seus amigos conectam em 2 segundos sem nunca precisarem saber a senha da sua rede principal!

### Passo 4: Audite dispositivos conectados e remova o que é perigoso

Abra a lista de **Dispositivos Conectados (Clientes DHCP)** no roteador e pergunte para cada item: *"Eu sei o que é isso e ele realmente precisa estar na internet?"*:

- **TV Box pirata ("desbloqueada" sem selo da Anatel):** é hoje um dos maiores vetores de botnets residenciais no Brasil; muitas vêm de fábrica com malware que usa sua conexão doméstica para ataques e rouba dados da rede local. Substitua por dispositivos certificados (Fire TV Stick, Roku, Chromecast/Google TV, Mi Box/Apple TV) ou um servidor local como [Jellyfin em casa](/pt/jellyfin-em-casa-sua-biblioteca-de-midia-sem-mensalidade).
- **Câmeras internas e babás eletrônicas:** nunca deixe câmera de quarto ou sala com senha padrão ou porta aberta; prefira [câmeras locais gravando no NAS](/pt/cameras-locais-com-gravacao-no-nas-privacidade-dentro-de-casa) acessadas fora de casa somente via [VPN / Tailscale](/pt/acesso-remoto-seguro-ao-homelab-vpn-tailscale-e-o-que-evitar-expor).
- **Troque senhas padrão em tudo:** impressoras de rede, repetidores Wi-Fi, câmeras IP e NVR precisam ter senha padrão alterada logo no primeiro dia.

### Passo 5: Crie o hábito trimestral de atualizar firmwares

Roteadores modernos (TP-Link, Asus, Intelbras, UniFi, MikroTik) e Smart TVs recebem correções importantes de segurança. Entre no painel do roteador uma vez a cada 3 meses (ou ative a opção de **atualização automática de firmware**) e atualize também aplicativos de automação e o sistema operacional do seu servidor local.

## Por que Zigbee, Thread e Matter local são mais seguros que IoT Wi-Fi barato

Quando você troca 15 lâmpadas e sensores Wi-Fi baratos (que exigem senha do seu Wi-Fi e conversam o dia inteiro com servidores desconhecidos na nuvem) por dispositivos **Zigbee** ou **Thread** conectados ao Home Assistant local:

- Nenhum desses 15 sensores tem endereço IP na sua rede Wi-Fi nem acesso direto à internet.
- Mesmo que a fabricante da lâmpada feche as portas ou sofra vazamento de dados amanhã, seu dispositivo continua funcionando localmente sem expor sua rede.
- O Wi-Fi da casa fica muito mais leve e rápido para celulares, videochamadas e notebooks.

## Perguntas frequentes

### Se eu colocar minha Smart TV ou Chromecast na Rede de Visitas, ainda consigo espelhar a tela do celular?

Não diretamente, porque o isolamento da rede de visitas bloqueia a comunicação entre aparelhos! Por isso, **Chromecast, Apple TV, impressoras compartilhadas e Smart TVs usadas para espelhamento** costumam ficar na rede principal (ou em uma VLAN IoT com regra mDNS liberada), enquanto visitantes e dispositivos que só acessam a nuvem vão para a Rede de Visitas isolada.

### Esconder o nome da rede Wi-Fi (ocultar SSID) aumenta a segurança?

Não! Ocultar o SSID é um mito antigo: qualquer ferramenta simples de scanner Wi-Fi enxerga redes ocultas em segundos, e ainda faz seu celular gritar constantemente o nome da sua rede procurando por ela quando você está na rua (piorando a privacidade!). Use um nome neutro (sem seu sobrenome nem número do apartamento!) e proteja com **WPA2/WPA3 + senha forte**.

### Vale a pena usar o roteador da operadora em modo Bridge com um roteador próprio?

Sim, para quem busca mais segurança, alcance Wi-Fi melhor e recursos como Guest Wi-Fi confiável, controle de DNS (Pi-hole) e atualizações frequentes, colocar o modem da operadora em **modo Bridge** e usar um roteador próprio de boa marca (ou sistema Mesh com suporte a rede de convidados/IoT) dá um salto enorme de controle e estabilidade.

### Devo trocar a senha do Wi-Fi de casa de quanto em quanto tempo?

Se a senha da rede principal for forte (14+ caracteres) e você **nunca entregá-la para visitas ou prestadores** (usando a Rede de Visitas para isso), não precisa ficar trocando todo mês! Troque apenas se suspeitar de compartilhamento indevido, após saída de moradores/prestadores que tiveram acesso à rede principal ou se notar um aparelho desconhecido na lista DHCP.

### Como sei se meu roteador está com o DNS sequestrado?

No painel do roteador (aba WAN/Internet ou DHCP), confira os endereços de **Servidor DNS**: eles devem apontar para o DNS automático da sua operadora, para o seu **Pi-hole/AdGuard local**, ou para provedores confiáveis conhecidos como **Cloudflare (`1.1.1.1`)**, **Quad9 (`9.9.9.9`)** ou **Google (`8.8.8.8`)**. Se aparecerem números de IP estranhos que você nunca configurou, resete o roteador para o padrão de fábrica, atualize o firmware e troque imediatamente a senha administrativa!

## Fontes consultadas

- [CERT.br / NIC.br: Cartilha de Segurança para Internet (Redes Sem Fio e Internet das Coisas - IoT)](https://cartilha.cert.br/fasciculos/iot/fasciculo-iot.pdf)
- [Anatel: Alertas de Segurança sobre TV Boxes Irregulares e Equipamentos Não Homologados](https://www.gov.br/anatel/)
- [CISA / NIST: Home Network Security and IoT Device Recommendations](https://www.cisa.gov/)

## Próximo passo

Feche o cerco de privacidade na rede inteira conferindo [Pi-hole na rede inteira: bloqueie anúncios e rastreadores para todos](/pt/pi-hole-na-rede-inteira-bloqueie-anuncios-e-rastreadores-para-todos) e [Acesso remoto seguro ao homelab: VPN, Tailscale e o que evitar expor](/pt/acesso-remoto-seguro-ao-homelab-vpn-tailscale-e-o-que-evitar-expor).
