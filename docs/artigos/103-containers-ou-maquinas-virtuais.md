# Containers ou máquinas virtuais? Como decidir em cada projeto

**Resposta direta:** No homelab doméstico, use **containers (Docker ou LXC)** por padrão para aplicativos web e serviços leves (Pi-hole, Immich, Nextcloud, Vaultwarden, Jellyfin, Frigate), porque consomem uma fração minúscula de RAM, iniciam em segundos e atualizam com dois comandos. Escolha **máquina virtual (VM completa, como no Proxmox VE)** apenas quando você precisa de um sistema operacional diferente (Windows, TrueNAS, OPNsense/pfSense), isolamento forte de kernel (Home Assistant OS com Add-ons ou serviços expostos em rede DMZ) ou passagem direta de placas físicas (PCIe passthrough).

## O essencial em quatro pontos

1. **Container compartilha o kernel do hospedeiro; VM virtualiza um computador inteiro:** por isso você roda 20 containers confortavelmente em um mini PC com 8 GB de RAM, enquanto 4 ou 5 VMs pesadas já esgotam a mesma memória.
2. **Home Assistant OS e firewalls preferem VM:** rodar o Home Assistant OS (HAOS) em uma VM dedicada no Proxmox libera o gerenciador oficial de Add-ons e atualizações em um clique, sem brigas com dependências do Linux hospedeiro.
3. **Os dois modelos trabalham juntos maravilhosamente bem:** o padrão ouro nos homelabs modernos é instalar **Proxmox VE** na máquina e manter 1 ou 2 VMs estratégicas (por exemplo, Home Assistant OS + uma VM Ubuntu limpa rodando todos os seus containers Docker!).
4. **Backup e portabilidade decidem na prática:** containers Docker definidos em arquivos `docker-compose.yml` são fáceis de versionar e recriar em qualquer máquina; VMs no Proxmox permitem snapshots instantâneos completos antes de testar uma atualização arriscada.

## Entendendo a diferença sem jargão complicado

Quem começa a explorar o servidor caseiro seguindo [O que é homelab e como começar do zero com o que você já tem](/pt/o-que-e-homelab-e-como-comecar-do-zero-com-o-que-voce-ja-tem) e sobe os primeiros serviços com [Docker para iniciantes: seu primeiro container em 30 minutos](/pt/docker-para-iniciantes-seu-primeiro-container-em-30-minutos) logo esbarra em termos como **Docker**, **LXC**, **KVM**, **Proxmox** e **Máquinas Virtuais (VMs)**.

Uma analogia doméstica resolve a confusão em 10 segundos:

- **Máquina Virtual (VM)** é como construir **casas independentes no mesmo terreno**: cada casa tem sua própria fundação, encanamento, caixa d'água e sistema elétrico (sistema operacional e kernel completos). Se der um problema grave no encanamento de uma casa, as outras nem sentem, mas cada casa ocupa bastante espaço (RAM e disco) e demora mais para ligar.
- **Container (Docker ou LXC)** é como **apartamentos no mesmo prédio**: todos compartilham a estrutura e o encanamento principal do edifício (o kernel do Linux hospedeiro), mas cada apartamento tem sua porta fechada, seus móveis e suas bibliotecas isoladas. Você acomoda muito mais serviços no mesmo hardware gastando bem menos memória e energia elétrica.

## Comparativo direto: Container Docker vs. Container LXC vs. Máquina Virtual (VM)

| Critério | Container Docker | Container LXC (Proxmox) | Máquina Virtual (VM / KVM) |
| :--- | :--- | :--- | :--- |
| Consumo típico de RAM em repouso | 20 MB a 250 MB por serviço | 30 MB a 150 MB por container | 512 MB a 4 GB+ (cada VM reserva seu próprio SO) |
| Tempo para iniciar | 1 a 3 segundos | 2 a 5 segundos | 20 a 60 segundos |
| Pode rodar Windows ou FreeBSD em host Linux? | Não (somente apps Linux compatíveis com o kernel) | Não (somente distribuições Linux) | **Sim** (Windows, Linux, FreeBSD, HAOS, TrueNAS, OPNsense) |
| Nível de isolamento de segurança | Médio a alto (compartilha kernel Linux) | Médio (unprivileged LXC é bom, mas compartilha kernel) | **Máximo** (kernel próprio e hardware virtualizado separado) |
| Facilidade de atualização e recriação | Altíssima (`docker compose pull && up -d`) | Média (atualização manual via `apt` dentro do LXC) | Média (atualização do SO interno + snapshots fáceis no Proxmox) |
| Melhor uso no homelab | Immich, Nextcloud, Vaultwarden, Jellyfin, Pi-hole, Frigate | Serviços Linux enxutos dedicados (Pi-hole, WireGuard, Nginx) | Home Assistant OS, TrueNAS, roteador OPNsense, laboratório Windows |

## Passo a passo decisório: como escolher em 5 perguntas para cada projeto

Sempre que for adicionar um novo serviço ao seu homelab, passe rapidamente por estas cinco perguntas na ordem:

### Passo 1: O projeto exige um sistema operacional próprio (não-Linux ou appliance fechado)?

- **Exemplos:** Windows 11 para um software específico, **OPNsense / pfSense** (FreeBSD), **TrueNAS SCALE** ou **Home Assistant OS (HAOS)** completo com loja de Add-ons.
- **Decisão:** **Máquina Virtual (VM)** sem dúvida. Containers não conseguem rodar um kernel diferente do hospedeiro.

### Passo 2: O serviço é distribuído oficialmente como imagem Docker pronta?

- **Exemplos:** **Immich**, **Nextcloud AIO**, **Vaultwarden**, **Jellyfin**, **Pi-hole / AdGuard Home**, **Uptime Kuma**, **Paperless-ngx** e **Frigate NVR**.
- **Decisão:** **Container Docker** (com `docker-compose.yml` limpo). Instalar esses aplicativos manualmente dentro de uma VM inteira ou LXC sem Docker gera horas de trabalho configurando versões de Python, PHP, PostgreSQL e dependências que o container já entrega prontas e testadas.

### Passo 3: O serviço ficará exposto à internet pública ou executará código não confiável?

- **Exemplos:** um servidor de testes aberto, um serviço web público ou ambiente de análise de arquivos suspeitos.
- **Decisão:** **Máquina Virtual (VM) isolada** (e, se possível, em VLAN separada!). Mesmo que você rode containers Docker lá dentro, colocar esses serviços públicos em uma VM dedicada cria uma barreira de kernel adicional entre a internet e seus arquivos privados da família.

### Passo 4: Você precisa compartilhar a GPU integrada (Intel Quick Sync) entre vários aplicativos?

- **Exemplos:** usar a mesma placa integrada do mini PC Intel N100 para transcodificar filmes no **Jellyfin**, processar vídeos no **Immich** e rodar detecção de pessoas no **Frigate** ao mesmo tempo.
- **Decisão:** **Containers Docker no mesmo host** (ou dentro da mesma VM Linux com passthrough de GPU) ou containers LXC compartilhando `/dev/dri`. Com várias VMs separadas, você só consegue passar a placa física (PCIe passthrough) para uma única VM por vez (a menos que configure SR-IOV avançado).

### Passo 5: Seu hardware tem pouca RAM (4 GB ou 8 GB)?

- **Exemplos:** Raspberry Pi 4/5 ou mini PC de entrada com 8 GB de RAM.
- **Decisão:** priorize **containers** (ou no máximo 1 VM pequena de 2 GB para o Home Assistant OS e o restante em containers). Evite criar 6 VMs pesadas em um servidor de 8 GB, pois o uso excessivo de swap em disco deixa o servidor lento e desgasta o SSD rapidamente.

## A arquitetura híbrida mais limpa e popular para homelabs modernos

Se você quer a combinação mais fácil de manter, fazer backup e expandir por anos em um mini PC com 16 GB ou 32 GB de RAM (como um Intel N100 ou Core i5 usado):

1. **Instale Proxmox VE** direto no SSD da máquina (hipervisor gratuito e open source).
2. **Crie a VM 1 (Home Assistant OS):** 2 vCPUs, 2 a 4 GB de RAM, com o coordenador Zigbee USB passado direto (USB passthrough). Atualizações e backups automáticos com um clique!
3. **Crie a VM 2 (Ubuntu Server / Debian limpa para Docker):** 2 a 4 vCPUs, 6 a 8 GB de RAM, hospedando seus containers Docker em `docker-compose.yml` (Immich, Nextcloud, Vaultwarden, Jellyfin, Frigate, Uptime Kuma). Se quiser testar um upgrade grande do sistema operacional da VM, você tira um **snapshot do Proxmox em 2 segundos** e volta atrás se algo der errado!
4. **Opcional: 1 LXC levíssimo só para DNS (Pi-hole ou AdGuard Home):** ocupa menos de 150 MB de RAM e continua resolvendo a internet da casa inteira mesmo quando você reinicia a VM do Docker!

Essa separação combina o melhor dos dois mundos: a leveza e portabilidade do Docker com os snapshots e o isolamento impecável do Proxmox (e ainda mantém o consumo elétrico baixo, como vimos em [Quanto custa manter um homelab ligado 24h? Medindo o consumo real](/pt/quanto-custa-manter-um-homelab-ligado-24h-medindo-o-consumo-real)).

## Erros comuns ao misturar containers e VMs

- **Instalar Docker direto no sistema hospedeiro do Proxmox VE:** funciona tecnicamente, mas é desaconselhado pela própria documentação do Proxmox porque bagunça redes/regras de firewall do hipervisor e dificulta backups limpos. Rode Docker sempre dentro de uma VM Linux no Proxmox (ou direto no Ubuntu/Debian se você não usar Proxmox).
- **Criar uma VM inteira para cada microserviço:** subir uma VM Ubuntu de 2 GB de RAM só para rodar o Vaultwarden (que usa 60 MB!) desperdiça memória, disco e tempo de manutenção atualizando dez sistemas operacionais diferentes toda semana.
- **Confundir snapshot de VM com backup 3-2-1:** snapshot fica no mesmo disco do servidor; se o SSD queimar, você perde a VM e todos os snapshots juntos! Mantenha backup externo real seguindo [Backup 3-2-1 no homelab: a regra que evita perder tudo de uma vez](/pt/backup-3-2-1-no-homelab-a-regra-que-evita-perder-tudo-de-uma-vez).

## Perguntas frequentes

### Se eu só tenho um Raspberry Pi ou um mini PC de 8 GB, preciso instalar Proxmox ou posso usar só Ubuntu + Docker?

Você não precisa de Proxmox para ter um homelab excelente! Em máquinas com 4 GB a 8 GB de RAM (ou para quem quer a menor curva de aprendizado possível), instalar **Ubuntu Server ou Debian + Docker Compose** direto no hardware aproveita 100% da RAM sem camada extra de virtualização e roda quase tudo com extrema simplicidade.

### Container LXC no Proxmox é melhor do que Docker?

Eles servem a propósitos parecidos, mas **Docker** tem um ecossistema gigantesco de imagens oficiais prontas, atualizações reprodutíveis e portabilidade entre qualquer máquina. **LXC** brilha em serviços de infraestrutura enxutos do sistema (DNS, VPN, proxy reverso, servidor de backup) que funcionam bem como um "mini Linux dedicado" fácil de fazer backup pelo Proxmox Backup Server.

### Posso rodar Docker dentro de um container LXC no Proxmox?

Embora seja tecnicamente possível habilitando recursos de aninhamento (`nesting`), atualizações de kernel ou do próprio Docker ocasionalmente quebram containers aninhados dentro de LXC. A recomendação oficial do Proxmox para máxima estabilidade em produção doméstica continua sendo rodar o Docker dentro de uma **VM Linux dedicada** (leve, sem interface gráfica).

### Passar uma placa de rede ou discos físicos (HBA) para uma VM de NAS (TrueNAS) é seguro?

Sim, desde que você use **PCIe Passthrough** da controladora de discos (HBA SATA/SAS) inteira para a VM do TrueNAS, permitindo que o ZFS tenha acesso direto aos discos e dados S.M.A.R.T. Nunca entregue discos virtuais `.qcow2` fingindo ser disco físico para ZFS em produção.

## Fontes consultadas

- Proxmox VE Official Administration Guide: Virtual Machines (KVM) vs Linux Containers (LXC) (https://pve.proxmox.com/pve-docs/)
- Docker Official Documentation: Overview of Containers vs Virtual Machines (https://docs.docker.com/get-started/docker-overview/)
- Home Assistant Official Documentation: Recommended Installation Methods (HAOS VM vs Container) (https://www.home-assistant.io/installation/)

## Próximo passo

Revise os primeiros passos com contêineres em [Docker para iniciantes: seu primeiro container em 30 minutos](/pt/docker-para-iniciantes-seu-primeiro-container-em-30-minutos) e proteja suas VMs e containers contra quedas de energia em [Nobreak (UPS) para homelab: como dimensionar e desligar com segurança](/pt/nobreak-ups-para-homelab-como-dimensionar-e-desligar-com-seguranca), mantendo como referência [O que é homelab e como começar do zero com o que você já tem](/pt/o-que-e-homelab-e-como-comecar-do-zero-com-o-que-voce-ja-tem). Para acessar todos esses serviços fora de casa sem abrir portas perigosas no roteador, siga para [Acesso remoto seguro ao homelab: VPN, Tailscale e o que evitar expor](/pt/acesso-remoto-seguro-ao-homelab-vpn-tailscale-e-o-que-evitar-expor) ou explore [Homelab, Self-hosting e NAS](/pt/homelab-self-hosting-nas).
