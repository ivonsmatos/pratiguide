# Firewall em casa com OPNsense: primeiro passo além do roteador da operadora

**Resposta direta:** Trocar o roteamento básico do modem da operadora por um firewall dedicado com OPNsense em um mini PC silencioso com duas ou mais portas de rede Intel transforma completamente a estabilidade, a visibilidade e a segurança da sua rede doméstica. Você coloca o equipamento da operadora em modo bridge (ou DMZ quando o provedor trava o bridge), deixa o OPNsense gerenciar DHCP, DNS, VPN WireGuard nativa e isolamento de dispositivos IoT em VLANs separadas, e ganha atualizações constantes de segurança que a maioria dos roteadores domésticos abandona depois de dois anos.

## Pontos-chave

1. **O roteador da operadora foi feito para ser barato, não seguro nem configurável:** ele quase nunca oferece VLANs reais para isolar câmeras e tomadas IoT, raramente recebe correções rápidas de firmware e sofre sob dezenas de conexões simultâneas.
2. **Hardware certo evita dor de cabeça:** prefira um mini PC x86-64 de baixo consumo (Intel N100, N5105 ou corporativo usado com placa PCIe dual) equipado com interfaces de rede Intel (como I226-V, I225-V ou I210/I350), pois placas Realtek genéricas sofrem mais no FreeBSD sob carga alta.
3. **Não comece complicando tudo no dia 1:** no primeiro fim de semana, faça apenas o básico funcionar perfeitamente (WAN + LAN + DHCP + DNS Unbound + backup da configuração em XML) e só ative VLANs, bloqueio de anúncios ou WireGuard depois que a família estiver navegando sem reclamações.
4. **Modo bridge é o cenário ideal, mas há plano B:** com fibra óptica brasileira (Vivo, Claro, Oi/Nio ou provedores regionais em PPPoE), o modo bridge evita duplo NAT; quando o provedor bloqueia o bridge, usar DMZ estática para a WAN do OPNsense já entrega quase todos os benefícios.
5. **Tenha sempre backup XML e plano de retorno imediato:** mantenha o roteador antigo ou um roteador reserva etiquetado na gaveta durante os primeiros dias e exporte o arquivo `config.xml` antes de cada mudança grande nas regras.

## Por que o roteador da operadora vira gargalo em quem monta homelab

Na maioria das casas brasileiras, toda a internet entra por uma caixinha única chamada ONT (ou modem coaxial) entregue em comodato pela operadora. Esse aparelho tenta fazer cinco trabalhos ao mesmo tempo: converter a fibra ou cabo coaxial, rotear pacotes, entregar Wi-Fi, servir DNS e manter uma tabela de conexões para celulares, Smart TVs, notebooks, câmeras, tomadas inteligentes e servidores locais.

Enquanto a casa tem seis dispositivos navegando em redes sociais, o aparelho aguenta. O problema aparece quando você começa a montar um homelab, conecta 30 ou 50 dispositivos de automação, sobe serviços locais e quer controlar quem conversa com quem:

* **Zero segmentação real:** a lâmpada chinesa barata e a Smart TV ficam na mesma rede plana que o notebook de trabalho, o NAS com fotos da família e o servidor Home Assistant.
* **Firmware abandonado ou bloqueado:** muitas operadoras travam menus essenciais (como alterar servidor DNS ou criar rotas estáticas) e demoram meses ou anos para corrigir falhas conhecidas.
* **Sem VPN moderna nativa:** configurar acesso remoto limpo via WireGuard diretamente na borda da rede é quase impossível nos equipamentos de comodato.
* **Sem visibilidade de tráfego:** quando a internet fica lenta ou algum dispositivo dispara requisições suspeitas na madrugada, o roteador da operadora não oferece logs decentes nem gráficos em tempo real.

É exatamente nesse ponto que entra o **OPNsense**, um sistema operacional de firewall e roteamento open source baseado em FreeBSD, com interface web moderna, atualizações regulares bem documentadas e recursos de nível corporativo rodando em um mini PC doméstico que consome cerca de 8 W a 15 W na tomada.

## OPNsense vs. roteador gamer caro vs. pfSense

Antes de gastar dinheiro, vale comparar as três rotas mais comuns de quem decide sair do roteador da operadora:

| Critério | Roteador gamer/mesh caro | pfSense CE | OPNsense |
| :--- | :--- | :--- | :--- |
| **Controle de regras e VLANs** | Básico ou limitado | Profundo e completo | Profundo e completo |
| **Interface web e usabilidade** | Simples e fechada | Funcional, visual mais antigo | Moderna, com busca rápida de menus |
| **Ritmo de atualizações** | Encerra após 2 a 4 anos | Menos frequente na edição CE | Ciclos semestrais previsíveis e patches quinzenais |
| **WireGuard nativo** | Depende do modelo | Via pacote adicional | Integrado nativamente com alta performance |
| **Licença e modelo de projeto** | Proprietário | Modelo misto (CE vs. Plus) | Open source transparente (BSD 2-Clause) |
| **Wi-Fi embutido** | Sim | Não recomendado no firewall | Não recomendado no firewall (use Access Point dedicado) |

Um detalhe importante que pega iniciantes de surpresa: **firewall dedicado não substitui o ponto de acesso Wi-Fi**. O desenho profissional e mais estável em casa separa as funções: o OPNsense cuida de roteamento, firewall, DHCP, DNS e VPN por cabo, enquanto o Wi-Fi fica a cargo de um Access Point dedicado (ou do seu roteador Wi-Fi atual configurado em modo **Access Point / AP**, com DHCP desligado).

## Hardware certo para rodar OPNsense sem ruído e sem engasgos

Você não precisa de um servidor barulhento de rack. O OPNsense roda com folga em hardware compacto e silencioso, mas escolher bem as **placas de rede (NICs)** é muito mais importante do que ter um processador exagerado.

### Requisitos mínimos e recomendados para links de 300 Mbps a 2,5 Gbps

* **Processador:** qualquer CPU x86-64 de 64 bits com suporte a **AES-NI** (aceleração por hardware para VPNs e criptografia). Um Intel N100, N95, N5105 ou um Intel Core i3/i5 usado de 6ª geração em diante sobra para links de 1 Gbps e até 2,5 Gbps com WireGuard.
* **Memória RAM:** mínimo de 4 GB para uso básico (firewall + DHCP + Unbound + WireGuard); **8 GB** é o ponto ideal se você pretende ativar listas maiores de bloqueio DNS ou monitoramento de tráfego com Zenarmor/CrowdSec no futuro.
* **Armazenamento:** SSD SATA ou NVMe de 32 GB a 128 GB (evite pen drives ou cartões SD, pois logs contínuos desgastam mídia flash barata rapidamente).
* **Placas de rede (o ponto mais crítico):** dê preferência absoluta a chips **Intel** (I210, I211, I350, I225-V rev. 3 ou I226-V). O FreeBSD tem drivers maduros e extremamente estáveis para Intel. Placas Realtek até funcionam instalando o plugin `os-realtek-re`, mas costumam dar quedas aleatórias sob carga sustentada.
* **Número de portas:** no mínimo **2 portas Ethernet físicas** (1 WAN + 1 LAN conectada a um switch). Modelos fanless com 4 portas Intel 2.5 GbE são excelentes porque permitem ligar WAN, LAN principal, porta dedicada para laboratório/IoT ou até um segundo link de internet (failover 4G/5G) sem depender imediatamente de switch gerenciável.

Se você já avaliou opções de consumo elétrico no guia de [mini PC ou PC antigo para homelab](/pt/mini-pc-ou-pc-antigo-para-homelab-como-escolher-sem-gastar-a-toa) ou pensa em estruturar uma [rede 2.5 GbE em casa](/pt/rede-2-5-gbe-em-casa-quando-o-upgrade-faz-diferenca-no-nas), vale conferir se o aparelho já traz portas Intel 2.5 GbE para não precisar trocar de hardware em dois anos.

### Bare-metal (direto no mini PC) ou virtualizado no Proxmox?

Para o primeiro firewall da casa, **instalar OPNsense em bare-metal (direto em um mini PC exclusivo)** quase sempre é a escolha mais inteligente. Motivo simples: quando você precisa reiniciar o servidor Proxmox para atualizar kernel ou mexer em discos do NAS, a casa inteira não perde a internet junto, e a manutenção de emergência fica muito mais direta.

Virtualizar o OPNsense no Proxmox funciona bem para quem já domina redes e tem disciplina de backups, mas exige cuidado extra para não travar a própria rede durante uma atualização do hypervisor.

## Preparando a entrada da internet: modo bridge, PPPoE e plano B

Antes de desconectar qualquer cabo da sala, descubra como sua operadora entrega internet hoje. Abra a interface do modem atual ou ligue para o suporte técnico e anote:

1. **Tipo de conexão na WAN:** DHCP automático (muito comum na Claro coaxial e em alguns provedores de fibra) ou **PPPoE com usuário, senha e VLAN ID** (muito comum na Vivo Fibra, Oi e provedores regionais). Na Vivo Fibra, por exemplo, muitos acessos usam autenticação PPPoE e VLAN específica na porta WAN quando o modem entra em modo bridge.
2. **Se o modem aceita modo bridge:** no modo bridge, o equipamento da operadora deixa de rotear e apenas entrega o sinal puro para a porta WAN do OPNsense, que passa a receber o endereço IP real (ou CGNAT) da operadora diretamente.
3. **Plano B se a operadora travar o modo bridge:** algumas ONTs bloqueiam o modo bridge no firmware. Nesse caso, desligue o Wi-Fi do aparelho da operadora, fixe um IP interno para a WAN do OPNsense (por exemplo, `192.168.15.2`), coloque esse IP na **DMZ** do modem da operadora e use uma faixa diferente na LAN do OPNsense (por exemplo, `192.168.10.0/24`). Haverá duplo NAT na borda, mas você ainda ganha controle total de firewall interno, VLANs, DNS e logs.

## Passo a passo enxuto para subir o OPNsense em um fim de semana

Escolha um sábado de manhã em que ninguém na casa esteja em reunião de trabalho ou aula online. Deixe um cabo Ethernet curto, monitor HDMI e teclado USB por perto apenas para a instalação inicial.

### 1. Grave a imagem oficial em um pen drive

Baixe a imagem **VGA** (para monitor HDMI/VGA) no site oficial do OPNsense (`opnsense.org`), confira o hash SHA256 do arquivo baixado e grave em um pen drive usando Rufus (Windows) ou BalenaEtcher.

### 2. Instale no SSD interno

Dê boot pelo pen drive no mini PC. Quando aparecer o prompt de login, faça login com o usuário **`installer`** (senha padrão **`opnsense`**). Isso abre o instalador oficial diretamente:

* Escolha o layout de teclado.
* Selecione **ZFS** (recomendado pela integridade de snapshots) ou **UFS** no SSD interno.
* Defina uma senha forte para o usuário `root` e salve no seu [gerenciador de senhas da família](/pt/gerenciador-de-senhas-para-a-familia-comece-sem-travar-ninguem).
* Reinicie e remova o pen drive.

### 3. Mapeie as interfaces WAN e LAN no console

No primeiro boot já pelo SSD, faça login como `root` e use a opção **1) Assign interfaces** para identificar fisicamente qual porta Ethernet é `wan` (cabo vindo do modem) e qual é `lan` (cabo indo para o seu computador ou switch). Um truque prático é usar a detecção automática (`a`) conectando um cabo por vez.

Em seguida, confira na opção **2) Set interface IP address** que a LAN ficou em um endereço limpo, como `192.168.10.1/24`, com servidor DHCP ativado (por exemplo, distribuindo de `192.168.10.100` a `192.168.10.200`).

### 4. Finalize pelo navegador via assistente (Wizard)

Conecte seu notebook na porta LAN por cabo, abra `https://192.168.10.1` no navegador (aceite o certificado autoassinado inicial) e conclua o Wizard:

* Defina nome do host (ex.: `fw-casa`), domínio local (ex.: `casa.lan` ou `home.arpa`, padrão recomendado pela RFC 8375) e fuso horário (`America/Sao_Paulo`).
* Configure a WAN (DHCP ou PPPoE com usuário/senha da operadora).
* Mantenha marcadas as opções de bloquear redes privadas (`RFC 1918`) e redes bogon na WAN (desmarque apenas `Block private networks` se o modem da operadora estiver em modo roteador/DMZ entregando IP privado na WAN).
* Aplique e verifique em **Lobby > Dashboard** que a WAN recebeu IP e o gateway ficou verde (`Online`).

### 5. Conecte o Wi-Fi em modo Access Point

Pegue seu roteador Wi-Fi antigo (ou Access Point dedicado), entre no painel dele, coloque em **Modo Access Point (AP)** (ou desligue o servidor DHCP e conecte o cabo vindo do switch/OPNsense em uma porta LAN dele) e mantenha o mesmo nome de rede (SSID) e senha de antes. Assim todos os celulares, TVs e notebooks da casa reconectam automaticamente sem você precisar digitar senha em 25 aparelhos.

### 6. Faça o primeiro backup da configuração (`config.xml`)

Vá em **System > Configuration > Backups** e clique em **Download configuration**. Guarde esse pequeno arquivo XML no seu cofre seguro ou no seu [backup 3-2-1 do homelab](/pt/backup-3-2-1-no-homelab-a-regra-que-evita-perder-tudo-de-uma-vez). Se o SSD queimar um dia, basta reinstalar o OPNsense e importar esse XML para voltar com 100% da rede idêntica em 10 minutos.

## Os 4 upgrades que fazem o OPNsense brilhar depois da primeira semana

Depois que a rede básica estiver rodando liso por alguns dias, ative os recursos abaixo um de cada vez:

1. **Unbound DNS com bloqueio de anúncios integrado (ou integração com Pi-hole/AdGuard):** o OPNsense já traz o **Unbound DNS** com suporte nativo a blocklists em **Services > Unbound DNS > Blocklist**. Se preferir painel detalhado de consultas por aparelho, integre facilmente com o que vimos no comparativo [AdGuard Home ou Pi-hole](/pt/adguard-home-ou-pi-hole-qual-bloqueador-de-rede-escolher).
2. **Isolamento de IoT e visitantes com VLANs:** com um switch gerenciável simples e um Access Point com suporte a múltiplas SSIDs/VLANs, você cria uma rede `IoT` (lâmpadas, câmeras, Smart TVs) que acessa a internet mas **não consegue iniciar conexões** para sua rede `LAN` principal onde estão computadores e NAS. Essa prática conversa diretamente com o guia de [casa conectada segura](/pt/casa-conectada-segura-senhas-padrao-atualizacoes-e-rede-de-visitas).
3. **VPN WireGuard nativa na borda:** em vez de abrir portas de serviços internos para a internet pública, configure uma instância WireGuard no OPNsense (ou combine com Tailscale) para acessar seu servidor doméstico com criptografia moderna de qualquer lugar, seguindo os cuidados de [acesso remoto seguro ao homelab](/pt/acesso-remoto-seguro-ao-homelab-vpn-tailscale-e-o-que-evitar-expor).
4. **Reservas DHCP (Static Mappings) e nomes locais fáceis:** fixe o IP do NAS, do Home Assistant, da impressora e dos Access Points em **Services > ISC DHCPv4 (ou Kea/Dnsmasq)** e associe nomes locais como `nas.home.arpa` e `ha.home.arpa` para nunca mais decorar números de IP.

## Erros clássicos de iniciante no OPNsense (e como evitar cada um)

* **Trancar a si mesmo para fora da interface web:** nunca apague ou desative a regra `Anti-Lockout` na LAN antes de criar regras explícitas de acesso administrativo. Se travar, basta plugar o monitor no mini PC e usar a opção de restaurar um backup anterior direto no console.
* **Ativar IPS/Suricata no primeiro dia em hardware fraco:** inspeção profunda de pacotes consome muita CPU e gera falsos positivos que quebram apps de banco e chamadas de vídeo. Deixe o firewall stateful padrão + bloqueio DNS rodando bem primeiro.
* **Abrir portas (Port Forwarding) para o painel do OPNsense na WAN:** o painel administrativo do firewall **jamais** deve ficar exposto na internet pública; gerencie apenas pela LAN ou por dentro do túnel VPN.
* **Esquecer de atualizar o sistema:** o OPNsense avisa no dashboard quando há patches de segurança. Leia o changelog rápido, baixe o `config.xml` e aplique a atualização em uma janela tranquila.

## Checklist antes de colocar em produção definitiva

* [ ] Backup `config.xml` salvo fora do firewall (notebook + nuvem/cofre).
* [ ] Senha padrão alterada e acesso HTTP desativado (apenas HTTPS na LAN).
* [ ] Teste real de velocidade cabeada e Wi-Fi atingindo a banda contratada.
* [ ] Teste de queda de energia: desligar da tomada e confirmar que o mini PC liga sozinho (ative `Restore AC Power Loss = Power On` na BIOS!).
* [ ] Família navegando normalmente em bancos, streaming, WhatsApp e chamadas de vídeo sem bloqueios inesperados.

## Perguntas frequentes (FAQ)

### Preciso cancelar ou devolver o modem da operadora para usar OPNsense?

Não. Na fibra óptica (GPON), o equipamento da operadora continua necessário para converter o sinal óptico da rua em Ethernet, mas passa a trabalhar apenas como ponte transparente (modo bridge) ou gateway simples na frente do OPNsense. Só quem usa equipamentos ópticos homologados específicos substitui a ONT, o que não é necessário para começar.

### Quanto custa montar um firewall OPNsense econômico em casa?

Você pode começar gastando pouco reciclando um desktop compacto corporativo usado (como Lenovo ThinkCentre ou Dell OptiPlex com slot PCIe livre) mais uma placa de rede Intel dual-port usada, ou investir em um mini PC fanless com processador Intel N100 e 4 portas Intel 2.5 GbE. O consumo elétrico típico fica entre 8 W e 15 W contínuos, o que representa poucos reais por mês na conta de luz.

### O OPNsense deixa a internet mais rápida ou mais lenta?

Em hardware x86-64 adequado com placas Intel, o OPNsense encaminha 1 Gbps com latência mínima e muitas vezes **melhora a estabilidade sob carga pesada** em comparação ao roteador da operadora, especialmente quando vários aparelhos fazem download, streaming e chamadas de vídeo ao mesmo tempo (inclusive permitindo ativar controle de fila FQ-CoDel contra bufferbloat).

### Posso usar o mesmo Wi-Fi que já tenho em casa com o OPNsense?

Sim. Basta configurar seu roteador Wi-Fi atual em modo Access Point (AP) e ligá-lo na porta LAN do OPNsense (ou no switch ligado à LAN). Você só vai precisar de um Access Point com suporte a VLANs (como modelos corporativos de entrada da TP-Link Omada, Ubiquiti UniFi ou Grandstream) quando quiser criar redes Wi-Fi separadas e isoladas para IoT e visitantes.

## Fontes

* [OPNsense Official Documentation: Installation, Initial Setup and Hardware Requirements](https://docs.opnsense.org/) (Deciso / OPNsense Project)
* [OPNsense Official Documentation: Unbound DNS and WireGuard VPN Configuration](https://docs.opnsense.org/manual/unbound.html) (OPNsense Project)
* [IETF RFC 8375: Special-Use Domain 'home.arpa.'](https://datatracker.ietf.org/doc/html/rfc8375) (IETF)
* [CERT.br / NIC.br: Cartilha de Segurança para Internet (Redes Domésticas e Roteadores)](https://cartilha.cert.br/) (CERT.br / NIC.br)
