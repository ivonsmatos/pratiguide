# TrueNAS em PC antigo: transforme hardware parado em servidor de arquivos

**Resposta direta:** Você consegue transformar um computador antigo parado em um NAS confiável de nível profissional usando o **TrueNAS Community Edition (anteriormente TrueNAS SCALE, baseado em Linux/Debian e ZFS)**, desde que o equipamento tenha processador 64 bits, pelo menos **8 GB de RAM** (ideal 16 GB), um **SSD pequeno separado apenas para o sistema operacional** e **dois ou mais discos dedicados para os dados** ligados diretamente em portas SATA. Antes de ligar 24 horas por dia, meça o consumo elétrico na tomada para confirmar se o PC antigo não vai custar mais na conta de luz do que um mini servidor eficiente.

## O essencial em quatro pontos

1. O TrueNAS **dedica o disco de boot exclusivamente ao sistema operacional**: nunca use seu HD de 4 TB para instalar o TrueNAS, porque o restante daquele disco não poderá ser usado para guardar arquivos; use um SSD barato de 64 GB ou 120 GB só para o boot.
2. **ZFS gosta de RAM e de acesso direto aos discos (sem RAID por hardware):** o TrueNAS usa memória livre como cache ultrarrápido (ARC) e faz verificação criptográfica de integridade (*checksum*) em cada bloco gravado contra corrupção silenciosa (*bit rot*).
3. **Evite discos externos USB em pools ZFS permanentes:** pontes USB-SATA frequentemente desconectam ou escondem dados SMART dos HDs; use sempre portas SATA internas da placa-mãe (ou placa controladora HBA em modo IT).
4. Mesmo com ZFS em Mirror ou RAIDZ1, lembre sempre da regra de [Backup 3-2-1 no homelab: a regra que evita perder tudo de uma vez](/pt/backup-3-2-1-no-homelab-a-regra-que-evita-perder-tudo-de-uma-vez) e simule seu espaço útil antes de comprar discos na [Calculadora de NAS e RAID](/pt/ferramentas/calculadora-nas-raid).

## Vale a pena reaproveitar um PC antigo para TrueNAS?

Antes de limpar a poeira daquele desktop de 2014 encostado no quarto, faça uma conta honesta (alinhada ao nosso guia [O que é homelab e como começar do zero com o que você já tem](/pt/o-que-e-homelab-e-como-comecar-do-zero-com-o-que-voce-ja-tem)):

- **Quando vale MUITO a pena:** desktops com Intel Core i3/i5/i7 de 4ª geração em diante (ou Pentium/Celeron/Ryzen modernos), gabinete com espaço para 3 ou 4 HDs 3,5", placa-mãe com 4+ portas SATA, rede Gigabit na placa e placa de vídeo integrada (remova placas de vídeo gamers antigas dedicadas, que gastam 20 W a 40 W paradas sem fazer nada!). Um PC desses costuma consumir entre **22 W e 40 W em repouso** (cerca de R$ 15 a R$ 30 por mês na conta de luz, conforme a tarifa local).
- **Quando NÃO vale a pena:** desktops jurássicos (Core 2 Duo, AMD FX antigos ou servidores corporativos velhos com dois Xeon) que consomem 90 W a 150 W parados e fazem barulho de turbina de avião. Em 12 meses de conta de luz, a diferença paga um hardware muito mais moderno e silencioso!

## Requisitos mínimos reais versus recomendados para TrueNAS

| Componente | Mínimo funcional | Ideal para uso familiar tranquilo | Armadilha a evitar |
| :--- | :--- | :--- | :--- |
| CPU | Qualquer x86-64 (2 núcleos) | 4 núcleos (Intel Core i3/i5 6ª+ gen ou Ryzen) | Manter placa de vídeo gamer dedicada espetada gastando energia à toa |
| Memória RAM | 8 GB DDR3/DDR4 | 16 GB ou 32 GB (ECC é ótimo, mas não obrigatório em casa) | Tentar rodar TrueNAS + vários apps Docker em apenas 4 GB de RAM |
| Disco de sistema (Boot) | 1 SSD SATA ou NVMe de 32 GB a 120 GB | SSD 120 GB a 256 GB | Instalar o sistema em pendrive USB comum (desgasta e corrompe rápido) |
| Discos de dados (Pool) | 2 HDs CMR idênticos em Mirror (RAID 1) | 3 ou 4 HDs CMR em RAIDZ1 ou Mirror | Usar HDs **SMR** (*Shingled Magnetic Recording*), que travam em rebuilds ZFS |
| Rede | 1 porta Gigabit Ethernet (1 Gbps) | Intel NIC 1 Gbps ou 2,5 Gbps | Usar adaptador Wi-Fi (TrueNAS foi feito para rede cabeada!) |

## TrueNAS direto no PC (Bare Metal) ou dentro do Proxmox?

Você já leu [Proxmox VE passo a passo: virtualização gratuita em casa](/pt/proxmox-ve-passo-a-passo-virtualizacao-gratuita-em-casa) e ficou na dúvida se instala o TrueNAS direto no computador ou como VM no Proxmox?

- **Instale TrueNAS direto no PC (Bare Metal)** se o objetivo principal dessa máquina é ser **servidor de arquivos (NAS)** e rodar alguns aplicativos Docker integrados (o TrueNAS Community Edition atual já usa Docker Compose nativamente na aba Apps!). É mais simples, zero risco de erro de passthrough de discos e entrega acesso 100% direto ao hardware.
- **Virtualize no Proxmox** apenas se você tem uma placa controladora SATA/SAS HBA dedicada para passar via PCIe passthrough inteiro para a VM do TrueNAS (nunca entregue discos virtuais comuns para o ZFS gerenciar como se fossem físicos!).

## Passo a passo: do PC parado ao primeiro compartilhamento de rede SMB

### Passo 1: Revisão física do PC antigo (15 min)
1. Abra o gabinete, limpe a poeira das ventoinhas e do dissipador (troque a pasta térmica se o PC tiver mais de 5 anos parado).
2. Remova qualquer placa de vídeo off-board desnecessária (use a saída de vídeo da placa-mãe só durante a instalação; depois o NAS opera sem monitor!).
3. Instale o **SSD de boot** na porta SATA 0 e os **HDs de dados** nas demais portas SATA.
4. Na BIOS, confirme que o modo SATA está em **AHCI** (nunca RAID da placa-mãe!) e ative **Restore on AC Power Loss -> Power On**.

### Passo 2: Baixar e instalar o TrueNAS Community Edition (15 min)
1. Baixe a ISO gratuita em `truenas.com/download-truenas-community-edition/` e grave no pendrive com Rufus (modo DD) ou BalenaEtcher.
2. Dê boot pelo pendrive, escolha **Install/Upgrade** e marque **apenas o SSD pequeno de boot** (confira o tamanho em GB com atenção redobrada para não apagar outro disco!).
3. Defina a senha do usuário administrador (`truenas_admin`) e conclua a instalação. Retire o pendrive e reinicie.
4. No final do boot, a tela preta mostrará o endereço IP local do painel web (ex.: `http://192.168.1.50`).

### Passo 3: Criar seu Pool ZFS e Datasets organizados (10 min)
Abra o IP no navegador do seu computador principal:
1. Vá em **Network > Interfaces** e fixe o IP do NAS (ou reserve o IP pelo endereço MAC no seu roteador) para ele nunca mudar.
2. Vá em **Storage > Create Pool**:
   - Dê um nome limpo (ex.: `tank` ou `dados`).
   - Escolha a topologia conforme seus discos: **Mirror** (para 2 discos, 50% útil) ou **RAIDZ1** (para 3 ou 4 discos, equivalente ao RAID 5 com checksum ZFS). Para revisar a matemática de espaço e falhas, consulte [RAID 0, 1, 5, 6 e 10 explicado: qual protege seus arquivos de verdade](/pt/raid-0-1-5-6-e-10-explicado-qual-protege-seus-arquivos-de-verdade).
3. Vá em **Datasets** e crie pastas separadas por propósito dentro do pool (por exemplo: `fotos`, `documentos`, `midia`, `backups`). Separar por Dataset permite configurar **snapshots** e permissões diferentes para cada tipo de arquivo!

### Passo 4: Criar usuário e compartilhamento SMB (para Windows, Mac e celular)
1. Em **Credentials > Users**, crie um usuário pessoal para você (ex.: `carlos`) com senha forte e marque **SMB User** (nunca acesse pastas compartilhadas usando o usuário administrador!).
2. Em **Shares > Windows (SMB) Shares > Add**, selecione o Dataset desejado (ex.: `documentos`), aplique a permissão para o seu usuário e ative o serviço SMB.
3. No Windows, abra o Explorador de Arquivos e digite `\\192.168.1.50\documentos` (no Mac, `Cmd+K` e `smb://192.168.1.50/documentos`). Pronto: seu PC antigo virou um disco de rede rápido e redundante para toda a casa!

### Passo 5: Ativar as duas proteções automáticas que salvam seus dados (5 min)
1. **Snapshots periódicos (*Data Protection > Periodic Snapshot Tasks*):** agende snapshots automáticos de hora em hora ou diários nos datasets `documentos` e `fotos` com retenção de 30 dias. Se alguém apagar uma planilha por engano na terça-feira, você recupera a versão de segunda em 10 segundos direto pelas "Versões Anteriores" do Windows!
2. **Testes SMART e Scrub (*Data Protection > Scrub Tasks* & *S.M.A.R.T. Tests*):** o TrueNAS já cria uma tarefa de Scrub (verificação de integridade ZFS); configure alertas de e-mail para ser avisado imediatamente se qualquer HD começar a apresentar setores defeituosos.

## Perguntas frequentes

### Preciso obrigatoriamente de memória RAM ECC para rodar TrueNAS e ZFS?
Não para uso doméstico! A memória ECC (*Error-Correcting Code*) é excelente em servidores empresariais porque corrige bits invertidos na RAM, mas ZFS em memória DDR3/DDR4 comum de PC doméstico continua sendo infinitamente mais seguro contra corrupção em disco do que um HD externo comum em NTFS ou exFAT. O que você nunca deve dispensar é backup externo 3-2-1.

### Posso adicionar um HD novo depois em um pool RAIDZ1 para aumentar o espaço?
Sim! As versões mais recentes do OpenZFS presentes no TrueNAS Community Edition passaram a suportar **RAIDZ Expansion** (adicionar um disco avulso a um VDEV RAIDZ existente), além do método clássico de adicionar um novo par em Mirror ou substituir os discos atuais um por um por modelos maiores.

### Como descobrir se o meu HD parado é CMR ou SMR antes de colocar no TrueNAS?
Anote o código exato do modelo na etiqueta física do HD (ou via CrystalDiskInfo) e pesquise `"MODELO" datasheet CMR SMR`. Discos projetados para NAS (como WD Red Plus, WD Red Pro, Seagate IronWolf, Toshiba N300) são sempre CMR; vários HDs baratos de desktop de 2 TB a 8 TB (especialmente WD Blue/Barracuda modernos) são SMR e devem ser evitados em RAIDZ.

### Posso desligar o TrueNAS à noite para economizar luz?
Pode, mas não é o ideal se você tiver backups automáticos noturnos de celulares e computadores rodando de madrugada. Se realmente quiser desligar na madrugada, agende o desligamento limpo por `Cron Job` no próprio TrueNAS e ligue novamente pelo recurso de *Wake-on-LAN* ou agendador da BIOS, nunca puxando o fio da tomada!

## Fontes consultadas

- Documentação oficial da iXsystems / TrueNAS Community Edition (instalação, criação de pools ZFS, Datasets, SMB, Snapshots e Scrub).
- Documentação oficial do OpenZFS sobre requisitos de memória ARC, discos CMR versus SMR e integridade de dados.
- Guias práticos de eficiência energética em servidores domésticos x86-64.

## Próximo passo

Simule quantos terabytes úteis seus discos disponíveis entregarão em Mirror ou RAIDZ1 na [Calculadora de NAS e RAID](/pt/ferramentas/calculadora-nas-raid), verifique se você tem um SSD pequeno livre para o boot e faça seu primeiro teste em bancada. Com seu servidor de arquivos no ar, o próximo projeto favorito de quem monta NAS em casa é criar sua própria Netflix particular: leia [Jellyfin em casa: sua biblioteca de mídia sem mensalidade](/pt/jellyfin-em-casa-sua-biblioteca-de-midia-sem-mensalidade) e explore [Homelab / Self-hosting / NAS](/pt/homelab-self-hosting-nas).
