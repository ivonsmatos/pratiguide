# Proxmox VE passo a passo: virtualização gratuita em casa

**Resposta direta:** O Proxmox VE (*Virtual Environment*) é um hipervisor open-source gratuito baseado em Debian que transforma um único mini PC ou computador parado em vários servidores independentes (máquinas virtuais KVM e contêineres LXC), gerenciados por um painel web no navegador. Ele vale muito a pena quando você quer separar serviços críticos da casa (como Home Assistant OS, um servidor Linux com Docker e um ambiente de testes) com snapshots instantâneos antes de cada atualização e backups automáticos em um clique.

## O essencial em quatro pontos

1. O Proxmox VE é **100% gratuito** para uso doméstico: ao instalar, basta desativar o repositório comercial (`pve-enterprise`) e habilitar o repositório gratuito oficial (`pve-no-subscription`) para receber atualizações normalmente.
2. O maior ganho prático no homelab são os **snapshots e backups completos (vzdump)**: antes de atualizar o Home Assistant ou mexer no banco de dados, você tira um snapshot em 3 segundos; se algo quebrar, volta tudo exatamente como estava antes.
3. Combine **VMs (máquinas virtuais)** para sistemas que precisam de kernel próprio (Home Assistant OS, Windows, servidor Docker isolado) com **contêineres LXC** para serviços Linux ultraleves (Pi-hole/AdGuard Home, WireGuard, servidor web) consumindo pouquíssima RAM.
4. Garanta que a virtualização de hardware (`Intel VT-x` ou `AMD-V`) esteja ativada na BIOS do seu computador antes de criar o pendrive de instalação.

## Quando faz sentido usar Proxmox (e quando é melhor ficar só no Linux + Docker)

Quem começa no [O que é homelab e como começar do zero com o que você já tem](/pt/o-que-e-homelab-e-como-comecar-do-zero-com-o-que-voce-ja-tem) geralmente pergunta: *"Devo instalar Ubuntu/Debian com Docker direto na máquina ou começar já pelo Proxmox?"*

A resposta depende do que você pretende rodar na mesma caixa:

| Cenário doméstico | Debian/Ubuntu + Docker direto | Proxmox VE (VMs + LXC) |
| :--- | :--- | :--- |
| Apenas 1 mini PC fraco (4 GB RAM, 2 núcleos) rodando 5 serviços Docker | Melhor escolha (menos camada extra) | Possível, mas sobra pouca RAM para várias VMs |
| Mini PC com 8 GB a 32 GB RAM rodando Home Assistant OS + Docker + testes | Limitado (Home Assistant OS completo não roda nativo lado a lado) | Escolha ideal: 1 VM dedicada para HAOS + 1 VM Linux para Docker + LXCs |
| Precisa testar atualizações arriscadas sem derrubar o resto da casa | Mais trabalhoso para reverter estado do sistema | Snapshots em segundos + restauração completa de VM |
| Quer aprender infraestrutura profissional (redes virtuais, ZFS, cluster) | Limitado a contêineres | Experiência real de datacenter dentro de casa |

Se você ainda está dando os primeiros passos em contêineres, vale alinhar este guia com [Docker para iniciantes: seu primeiro container em 30 minutos](/pt/docker-para-iniciantes-seu-primeiro-container-em-30-minutos), pois o padrão mais adotado pela comunidade hoje é rodar o Docker dentro de uma VM Debian limpa gerenciada pelo Proxmox!

## Requisitos reais de hardware para rodar Proxmox sem sofrer

Você não precisa de um servidor barulhento de empresa:
- **Processador:** qualquer CPU x86-64 dos últimos 8 anos com virtualização (`Intel VT-x` / `AMD-V` e `VT-d` / `AMD-Vi` caso queira passar placas PCIe ou controladoras SATA direto para uma VM). Mini PCs com Intel N100, Core i3/i5 de 8ª geração em diante ou Ryzen usados são excelentes.
- **Memória RAM:** mínimo prático de **8 GB** (para 1 VM leve + alguns LXCs); **16 GB ou 32 GB** deixam o ambiente extremamente confortável.
- **Armazenamento:** um **SSD NVMe ou SATA** (mínimo 256 GB, ideal 500 GB ou 1 TB) faz toda a diferença na velocidade de boot e backups. Evite instalar Proxmox em pendrive USB comum, porque os logs constantes do hipervisor desgastam flash barata rapidamente.
- **Rede:** conexão **cabeada Gigabit Ethernet** direto no roteador ou switch (Proxmox não foi projetado para operar pelo Wi-Fi!).

## Passo a passo de instalação do Proxmox VE em casa

### Passo 1: Preparar a BIOS e o pendrive bootável (10 min)
1. Baixe a imagem ISO oficial mais recente no site `proxmox.com/en/downloads`.
2. Grave a ISO em um pendrive usando **Ventoy**, **BalenaEtcher** ou **Rufus** (no Rufus, prefira o modo `DD Image` para evitar falhas de boot do instalador Debian).
3. Ligue o computador de destino, entre na BIOS/UEFI e confirme três ajustes:
   - **Virtualization Technology (`Intel VT-x` / `SVM Mode`):** Enabled.
   - **IOMMU / VT-d:** Enabled (útil no futuro se quiser passar discos ou GPU para uma VM).
   - **Restore on AC Power Loss:** Power On (garante que o servidor ligue sozinho quando a luz da rua voltar após uma queda!).

### Passo 2: Instalar o Proxmox VE no SSD (10 min)
1. Dê boot pelo pendrive e escolha **Install Proxmox VE (Graphical)**.
2. Escolha o SSD de destino. Se tiver apenas 1 SSD, o padrão `ext4` (com LVM-Thin para snapshots de VMs) é super leve e seguro; se tiver 2 SSDs idênticos, você pode escolher **ZFS (RAID1)** direto no instalador!
3. Defina país (`Brazil`), fuso horário (`America/Sao_Paulo`), senha forte do usuário `root` e um e-mail para alertas.
4. **Configuração de rede (IP fixo obrigatório!):** informe um nome de host (`pve.home.arpa` ou `pve.local`), escolha um **IP fixo fora da faixa DHCP** do seu roteador (por exemplo, `192.168.1.10/24`), gateway (`192.168.1.1`) e servidor DNS. Anote esse IP!
5. Ao concluir, retire o pendrive e deixe reiniciar. A tela do monitor exibirá o endereço do painel: `https://192.168.1.10:8006`.

### Passo 3: Primeiro acesso e ajuste de repositórios gratuitos (8 min)
A partir de agora você pode até desconectar o monitor e o teclado do servidor e controlar tudo pelo navegador do seu computador:
1. Acesse `https://IP-DO-SERVIDOR:8006` (aceite o aviso inicial de certificado autoassinado local) e faça login com usuário `root` e sua senha.
2. No menu lateral esquerdo, clique no seu nó (`pve`) > **Updates > Repositories**.
3. Selecione os repositórios `enterprise` (que exibem aviso por exigirem licença paga) e clique em **Disable**.
4. Clique em **Add** e adicione o repositório oficial **`No-Subscription`** (gratuito, estável e mantido pela própria Proxmox para uso doméstico e testes).
5. Vá em **Updates > Refresh** e depois **Upgrade** para atualizar o sistema inteiro antes de criar a primeira máquina virtual.

### Passo 4: Criar sua primeira VM ou Contêiner LXC (15 min)
- **Para criar um Contêiner LXC ultraleve (ex.: Pi-hole ou servidor Debian simples):**
  1. Clique em `local` > **CT Templates > Templates** e baixe o template oficial do `debian-12-standard` (~120 MB).
  2. Clique em **Create CT** no topo direito, marque **Unprivileged container** (mais seguro!), dê 1 núcleo, 512 MB de RAM e 8 GB de disco. Em menos de 15 segundos você tem um servidor Linux completo rodando!
- **Para criar uma Máquina Virtual (VM) completa (ex.: Debian Server para Docker ou Home Assistant OS):**
  1. Clique em `local` > **ISO Images > Upload** (ou *Download from URL*) para enviar a ISO do Debian ou Ubuntu Server.
  2. Clique em **Create VM**, escolha `Machine: q35`, `BIOS: OVMF (UEFI)`, tipo de CPU **`host`** (entrega muito mais desempenho usando todas as instruções reais do processador!), disco VirtIO SCSI com opção **Discard** e **SSD emulation** marcadas, e memória adequada (ex.: 4 GB para VM Docker).
  3. Instale o sistema normalmente pelo console no navegador e instale o pacote `qemu-guest-agent` dentro da VM para o Proxmox enxergar o IP e fazer desligamentos limpos.

## 3 boas práticas essenciais no Proxmox doméstico

1. **Não misture contêineres Docker direto no host Proxmox:** mantenha o sistema base do Proxmox 100% limpo e intocado! Suba uma VM Debian dedicada exclusivamente para seus contêineres Docker. Assim, se um dia precisar reinstalar o Proxmox, basta restaurar o backup da VM e todos os seus 20 contêineres voltam inteiros em minutos.
2. **Configure backups agendados fora do SSD interno:** no menu **Datacenter > Backup**, agende backup semanal automático das suas VMs e LXCs para um HD externo USB, para um NAS na rede ou para um **Proxmox Backup Server (PBS)** (com deduplicação incrível), mantendo a disciplina de [Backup 3-2-1 no homelab: a regra que evita perder tudo de uma vez](/pt/backup-3-2-1-no-homelab-a-regra-que-evita-perder-tudo-de-uma-vez).
3. **Respeite a alocação de memória RAM:** você pode compartilhar núcleos de CPU com folga entre VMs (overprovisioning), mas evite prometer muito mais RAM física do que o computador realmente tem, para não provocar lentidão severa nem encerramento súbito de VMs por falta de memória (`OOM Killer`).

## Perguntas frequentes

### A mensagem "You do not have a valid subscription" impede de usar algum recurso?
Não! Todos os recursos técnicos do Proxmox VE (VMs KVM, contêineres LXC, ZFS, snapshots, backups, clusters e alta disponibilidade) são 100% desbloqueados e gratuitos. A assinatura paga destina-se a empresas que precisam de suporte comercial e acesso ao repositório Enterprise mais conservador.

### Qual a diferença prática entre VM e Contêiner LXC no Proxmox?
Um **LXC** compartilha o kernel Linux do Proxmox, inicia em 2 segundos e consome pouquíssima memória (ideal para serviços Linux simples como DNS local, proxy reverso ou monitor de rede). Uma **VM** tem seu próprio kernel e sistema operacional completo (obrigatória para Home Assistant OS, Windows, TrueNAS ou para rodar Docker com isolamento total e sem conflitos de atualização do host).

### Posso passar um dongle USB Zigbee ou um HD inteiro direto para uma VM no Proxmox?
Sim! No menu **Hardware > Add > USB Device** da VM (por exemplo, a VM do Home Assistant), você seleciona o coordenador Zigbee USB conectado ao servidor e entrega direto para a VM. Se quiser evitar qualquer vínculo físico com USB, um coordenador Zigbee via Ethernet/PoE dispensa até o passthrough USB!

### Posso instalar o Proxmox em um notebook antigo com bateria?
Sim, e muitos iniciantes começam exatamente assim porque a bateria do notebook funciona como um mini nobreak embutido! Apenas configure no Linux do Proxmox (`/etc/systemd/logind.conf`) a opção `HandleLidSwitch=ignore` para o notebook não suspender quando você fechar a tampa, e mantenha boa ventilação sob o aparelho.

## Fontes consultadas

- Documentação oficial do Proxmox VE: instalação, repositórios `pve-no-subscription`, VMs KVM, LXC e backups `vzdump`.
- Documentação oficial do Home Assistant sobre instalação do Home Assistant OS em ambientes virtualizados KVM/Proxmox.
- Manuais de boas práticas de administração de hipervisores Debian/KVM.

## Próximo passo

Ative a virtualização na BIOS do seu mini PC ou desktop parado, instale o Proxmox VE, troque para o repositório `pve-no-subscription` e crie sua primeira VM Debian para hospedar seus contêineres Docker. Se o seu foco principal for transformar um computador parado em um servidor dedicado de arquivos com ZFS, continue lendo [TrueNAS em PC antigo: transforme hardware parado em servidor de arquivos](/pt/truenas-em-pc-antigo-transforme-hardware-parado-em-servidor-de) e explore [Homelab / Self-hosting / NAS](/pt/homelab-self-hosting-nas).
