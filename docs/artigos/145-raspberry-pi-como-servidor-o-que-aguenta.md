# Raspberry Pi como servidor: o que ele aguenta e o que ele não aguenta

**Resposta direta:** Um Raspberry Pi 4 ou Raspberry Pi 5 roda muito bem serviços leves e contínuos de rede, como Pi-hole, AdGuard Home, WireGuard, Tailscale, Home Assistant, Vaultwarden, servidor MQTT e monitoramento com Uptime Kuma, consumindo entre 3 W e 8 W na tomada. Ele começa a engasgar quando você exige transcodificação de vídeo em tempo real no Jellyfin/Plex, múltiplos bancos de dados pesados, dezenas de câmeras com detecção de objetos por IA, virtualização completa de sistemas x86 ou armazenamento RAID com vários discos SATA. Além disso, o preço de um Raspberry Pi 5 completo no Brasil (placa, fonte USB-C PD, caixa, dissipador e SSD NVMe com HAT) costuma encostar ou passar de um mini PC corporativo usado com processador Intel x86-64.

## Pontos-chave

1. O maior ponto forte do Raspberry Pi é o consumo minúsculo (3 W a 8 W), o silêncio absoluto e a comunidade gigante com tutoriais prontos.
2. Nunca rode um servidor 24/7 em cartão microSD comum sem controle de escrita: logs contínuos desgastam a memória flash em poucos meses; use SSD USB 3.0 ou NVMe via HAT no Pi 5.
3. Transcodificação de vídeo 4K (especialmente no Pi 5, que removeu o codificador de hardware H.264) e virtualização de máquinas x86 não são o terreno natural da placa.
4. No mercado brasileiro, compare o custo total do kit Raspberry Pi com o de um mini PC Intel N100 ou corporativo usado antes de comprar do zero.
5. Se você já tem um Raspberry Pi 3B+, 4 ou 5 parado na gaveta, ele é uma porta de entrada excelente para aprender Linux, Docker e redes locais sem gastar um centavo a mais.

## Por que o Raspberry Pi virou sinônimo de primeiro servidor caseiro

Quem começa a montar um servidor em casa quase sempre esbarra no Raspberry Pi. A placa cabe na palma da mão, não faz barulho de turbina na sala e consome menos energia elétrica que uma lâmpada LED acesa no corredor. Em um ano rodando 24 horas por dia, um Raspberry Pi 4 puxando em média 4,5 W gasta cerca de 39 kWh, o que representa algo em torno de R$ 32 a R$ 45 por ano na conta de luz dependendo da tarifa estadual.

O problema é que a fama criou dois extremos igualmente equivocados. De um lado, quem acha que um Pi substitui um NAS inteiro com quatro HDs e servidor de mídia 4K para a família inteira. Do outro, quem descarta a placa como "brinquedo" mesmo quando o objetivo é apenas bloquear anúncios na rede ou hospedar um cofre de senhas pessoal.

Para decidir com clareza, vale olhar o hardware de frente. O Raspberry Pi usa arquitetura ARM (ARM64 nos modelos 3, 4 e 5), memória RAM soldada na placa (1 GB a 8 GB no Pi 4; 2 GB a 16 GB no Pi 5) e alimentação sensível por USB-C. Isso dita exatamente onde ele brilha e onde ele pede água.

## O que o Raspberry Pi aguenta com sobra

Em cargas de trabalho que dependem de baixa latência, rede constante e pouco esforço de CPU, um Raspberry Pi 4 (4 GB ou 8 GB) ou Pi 5 entrega estabilidade surpreendente por meses seguidos sem reiniciar.

| Serviço no homelab | Pi 3B+ (1 GB) | Pi 4 (4 GB / 8 GB) | Pi 5 (4 GB / 8 GB) | Observação prática |
| --- | --- | --- | --- | --- |
| Pi-hole ou AdGuard Home (DNS local) | Roda muito bem | Sobra folga | Sobra folga | Latência de DNS abaixo de 5 ms na rede cabeada |
| WireGuard / Tailscale (VPN doméstica) | Até ~80 Mbps | Até ~300 a 500 Mbps | Acima de 700 Mbps | Excelente como nó de entrada ou subnet router |
| Home Assistant + Zigbee2MQTT | Apertado (evitar) | Muito bom com SSD | Excelente com SSD | Evite cartão microSD por causa do banco SQLite |
| Vaultwarden (cofre de senhas) | Roda bem | Sobra folga | Sobra folga | Consome menos de 100 MB de RAM |
| Uptime Kuma / Homepage / Stirling PDF | Leve (1 a 2 apps) | Roda tudo junto | Roda tudo junto | Fácil de empilhar com Docker Compose |
| Servidor SMB/NFS simples (1 SSD USB) | Lento (USB 2.0) | Até ~110 MB/s (1 GbE) | Até ~115 MB/s (1 GbE) | Bom para backup simples, não para RAID multi-disco |
| Syncthing / Backup Restic de documentos | Roda devagar | Roda muito bem | Roda muito bem | Criptografia AES tem aceleração de hardware no Pi 5 |

Se você quiser começar com containers leves, siga o roteiro de [Docker para iniciantes](/pt/docker-para-iniciantes-seu-primeiro-container-em-30-minutos) e confira também como estruturar um cofre pessoal em [Vaultwarden hospedado em casa](/pt/vaultwarden-cofre-de-senhas-da-familia-hospedado-por-voce). Com 4 GB de RAM e um SSD ligado na porta USB 3.0, um único Pi 4 segura facilmente Pi-hole, Tailscale, Vaultwarden, Uptime Kuma e Nginx Proxy Manager ao mesmo tempo com uso de CPU abaixo de 15%.

### O diferencial oculto do Raspberry Pi 5 em criptografia

Um detalhe técnico que muita gente deixa passar: o processador BCM2712 do Raspberry Pi 5 incluiu instruções de criptografia ARMv8 (AES e SHA), algo ausente no Pi 4. Na prática, isso triplica a velocidade de túneis VPN criptografados, backups com Restic/Borg e sincronização HTTPS, aproximando o Pi 5 de mini PCs de entrada em tarefas de rede segura.

## O que o Raspberry Pi NÃO aguenta (ou faz sofrendo)

Conhecer o teto da placa economiza dinheiro e horas de frustração tentando otimizar o impossível.

### 1. Transcodificação de vídeo 4K no Jellyfin ou Plex

Se os seus dispositivos (TV, celular, Fire TV) conseguem reproduzir o arquivo direto (Direct Play), o Raspberry Pi apenas envia o arquivo pela rede e quase não usa CPU. O caos começa quando o cliente precisa converter o vídeo em tempo real (transcoding), por exemplo reduzindo um filme 4K HDR com legenda PGS para 1080p no celular fora de casa.

O Raspberry Pi 5 removeu os blocos de codificação de vídeo em hardware que existiam no Pi 4, jogando a conversão para a CPU. Resultado: um único stream transcodificado em 4K trava a placa inteira, dispara a temperatura acima de 80 graus e derruba os outros serviços. Para servidor de mídia com transcodificação, um mini PC Intel com Quick Sync (iGPU da Intel 8ª geração em diante ou Intel N100) atropela qualquer Raspberry Pi custando menos.

### 2. Immich com reconhecimento facial pesado em bibliotecas gigantes

O [Immich como alternativa ao Google Fotos](/pt/immich-alternativa-self-hosted-ao-google-fotos-sem-abrir-mao-da-busca) até sobe em um Raspberry Pi 5 de 8 GB se você tiver poucas milhares de fotos. Porém, ao importar 40.000 ou 80.000 fotos e vídeos de celular, os modelos de aprendizado de máquina (CLIP, detecção facial e geração de miniaturas de vídeo) deixam o Pi trabalhando a 100% por dias, esquentando muito e consumindo toda a RAM. Dá para contornar rodando o serviço de Machine Learning em outro computador temporariamente, mas para uso contínuo da família um mini PC x86 é muito mais confortável.

### 3. NAS multi-disco com ZFS ou RAID confiável

Ligar três ou quatro HDs de 3,5 polegadas em um Raspberry Pi via adaptadores USB é receita clássica de dor de cabeça. Controladoras USB-SATA baratas frequentemente perdem pacotes SMART, desconectam sob carga simultânea e corrompem pools ZFS ou arrays MDADM. Se a meta é montar um verdadeiro servidor de arquivos com redundância, leia o comparativo em [Unraid, TrueNAS ou OpenMediaVault](/pt/unraid-truenas-ou-openmediavault-comparativo-honesto-para-nas-caseiro) e planeje portas SATA nativas ou controlador HBA.

### 4. Câmeras IP com detecção por IA (Frigate) sem acelerador externo

Gravar fluxo bruto de uma ou duas câmeras até funciona, mas rodar Frigate com detecção de pessoas, carros e pacotes em tempo real pela CPU do Pi esgota o processador com 2 câmeras em resolução baixa. Mesmo adicionando um acelerador Coral USB, o custo combinado supera rapidamente um mini PC Intel que já faz decodificação de vídeo e inferência com OpenVINO na GPU integrada.

### 5. Virtualização completa com Proxmox e imagens apenas x86

Embora existam portes comunitários não oficiais do Proxmox para ARM64, a grande maioria das máquinas virtuais prontas, appliances de firewall (OPNsense, pfSense) e diversas imagens Docker legadas só existem para arquitetura `amd64` (x86-64). Se você quer explorar VMs completas, vale conferir [Proxmox VE passo a passo](/pt/proxmox-ve-passo-a-passo-virtualizacao-gratuita-em-casa) e entender quando usar [containers ou máquinas virtuais](/pt/containers-ou-maquinas-virtuais-como-decidir-em-cada-projeto).

## O erro número 1: rodar servidor 24/7 em cartão microSD

Mesmo nos serviços que o Raspberry Pi aguenta com folga, rodar o sistema operacional e o banco de dados em um cartão microSD comum é a causa número 1 de travamento silencioso. Cartões microSD comuns não foram feitos para milhões de pequenas gravações aleatórias diárias (logs do systemd, histórico do Home Assistant, consultas DNS do Pi-hole).

Em 6 a 14 meses, o cartão entra em modo somente leitura ou começa a corromper blocos sem aviso prévio. Para transformar um Pi em servidor confiável de verdade:

1. **Use um SSD externo ou NVMe:** no Pi 4, um SSD SATA de 120 GB ou 240 GB em um case USB 3.0 com suporte a UASP já muda completamente a velocidade e a durabilidade. No Pi 5, um HAT PCIe com SSD NVMe 2230 ou 2242 entrega boot rápido e ótima estabilidade.
2. **Use fonte de alimentação original ou certificada:** subtensão (aviso `Under-voltage detected` no `dmesg`) causa travamentos aleatórios e corrupção no disco USB. O Pi 4 pede 5 V / 3 A reais; o Pi 5 exige fonte USB-C PD com perfil 5 V / 5 A (27 W) para alimentar periféricos USB/NVMe sem estrangulamento.
3. **Instale o Raspberry Pi OS Lite (64-bit):** sem interface gráfica, liberando memória RAM e reduzindo pacotes desnecessários.
4. **Configure refrigeração adequada:** no Pi 4, uma caixa de alumínio com dissipação passiva (como Flirc ou Armor Case) mantém o chip frio em silêncio absoluto. No Pi 5, o Active Cooler oficial é quase obrigatório sob carga contínua.
5. **Automatize o backup fora da placa:** siga a regra descrita em [backup 3-2-1 no homelab](/pt/backup-3-2-1-no-homelab-a-regra-que-evita-perder-tudo-de-uma-vez) para nunca depender de um único disco.

## Conta na ponta do lápis no Brasil: Pi 5 novo vs. Mini PC usado

Antes de comprar um Raspberry Pi novo exclusivamente para montar servidor, faça a soma completa do carrinho no Brasil (valores de referência sujeitos a variação cambial e estoque):

| Item do kit | Raspberry Pi 5 (8 GB) completo | Mini PC usado (Dell OptiPlex / Lenovo Tiny i5 7ª/8ª) | Mini PC Intel N100 novo (16 GB / 512 GB) |
| --- | --- | --- | --- |
| Placa / Computador base | R$ 650 a R$ 800 | R$ 650 a R$ 950 (já com fonte e gabinete) | R$ 900 a R$ 1.250 |
| Fonte + Case + Cooler | R$ 220 a R$ 350 | Incluso | Incluso |
| Armazenamento (SSD 256 GB + HAT/case) | R$ 250 a R$ 380 | Geralmente incluso (256 GB SSD) | Incluso (512 GB NVMe) |
| **Custo total aproximado** | **R$ 1.120 a R$ 1.530** | **R$ 650 a R$ 950** | **R$ 900 a R$ 1.250** |
| Consumo típico em repouso | 3 W a 5 W | 8 W a 14 W | 6 W a 10 W |
| Arquitetura / Compatibilidade | ARM64 | x86-64 (100% compatível) | x86-64 + Quick Sync AV1/HEVC |

A conclusão financeira é direta: **se você já possui um Raspberry Pi parado, coloque-o para trabalhar hoje mesmo**, porque o custo marginal é quase zero e ele vai servir muito bem para DNS, VPN, automação e serviços leves. **Se você vai comprar hardware do zero hoje para ser seu servidor principal**, um mini PC x86 entrega mais RAM, SSD incluso, compatibilidade total com qualquer imagem Docker ou Proxmox e transcodificação por hardware custando igual ou menos. Para aprofundar essa escolha, veja o guia de [mini PC ou PC antigo para homelab](/pt/mini-pc-ou-pc-antigo-para-homelab-como-escolher-sem-gastar-a-toa).

## Onde o Raspberry Pi ainda é imbatível mesmo quando você já tem um servidor maior

Mesmo quem já migrou o servidor principal para um mini PC ou NAS dedicado costuma manter um Raspberry Pi na rede por três motivos práticos:

* **DNS secundário e VPN de contingência:** quando você precisa reiniciar o servidor Proxmox ou atualizar o NAS, o Pi mantém o Pi-hole secundário e o Tailscale no ar para a casa inteira continuar navegando e você nunca perder acesso remoto.
* **Nó de monitoramento independente:** rodar o Uptime Kuma em um Pi separado garante que você receba alerta no Telegram ou e-mail exatamente quando o servidor principal cair.
* **Projetos ligados a hardware físico (GPIO):** sensores de temperatura ambiente, relés, telas e-ink ou monitoramento de nobreak via NUT (Network UPS Tools) ficam muito mais simples e econômicos em um Pi dedicado.

## Perguntas frequentes (FAQ)

### Raspberry Pi 3B+ ainda serve como servidor hoje?

Serve, desde que você respeite o teto de 1 GB de RAM e a rede limitada a 100 Mbps (compartilhada com o barramento USB 2.0). Ele continua excelente para rodar um serviço focado, como Pi-hole + Unbound, cliente NUT para monitorar nobreak, servidor de impressão CUPS ou um nó Tailscale secundário. Evite instalar Home Assistant ou vários containers pesados nele.

### Preciso de 8 GB de RAM no Raspberry Pi para rodar Docker?

Para 3 a 6 containers leves (Pi-hole, Vaultwarden, Tailscale, Uptime Kuma, Caddy), 4 GB de RAM sobram com facilidade. Os 8 GB só fazem diferença real se você pretende rodar Nextcloud, bancos PostgreSQL maiores, pilha de métricas (Prometheus + Grafana) ou dezenas de containers juntos.

### Posso dar boot no Raspberry Pi direto pelo SSD USB sem microSD?

Sim. No Raspberry Pi 4 (com bootloader EEPROM atualizado) e no Raspberry Pi 5, o boot nativo por USB ou NVMe funciona de fábrica e dispensa completamente o cartão microSD. Basta gravar o Raspberry Pi OS Lite diretamente no SSD usando o Raspberry Pi Imager.

### Um nobreak comum segura um Raspberry Pi por quanto tempo?

Como o conjunto com SSD consome menos de 8 W, um mini nobreak DC de 12 V / 5 V (aqueles compactos usados para roteador Wi-Fi, com bateria interna de lítio) consegue manter o roteador e o Raspberry Pi funcionando por 3 a 6 horas durante quedas de energia, protegendo o sistema de arquivos contra desligamentos bruscos.

## Fontes

* [Raspberry Pi Documentation: Hardware and Power Supply Specifications](https://www.raspberrypi.com/documentation/computers/raspberry-pi.html) (Raspberry Pi Ltd)
* [Raspberry Pi Documentation: Bootloader and USB/NVMe Mass Storage Boot](https://www.raspberrypi.com/documentation/computers/raspberry-pi.html#usb-mass-storage-boot) (Raspberry Pi Ltd)
* [Jellyfin Documentation: Hardware Acceleration and Platform Support](https://jellyfin.org/docs/general/administration/hardware-acceleration/) (Jellyfin Project)
* [Home Assistant Documentation: Installation on Raspberry Pi](https://www.home-assistant.io/installation/raspberrypi) (Home Assistant)
