# ZFS para iniciantes: snapshots, scrub e por que ele protege dados

**Resposta direta:** O **ZFS (OpenZFS)** é um sistema de arquivos e gerenciador de volumes integrado (usado nativamente no **TrueNAS** e no **Proxmox VE**) que protege fotos, documentos e backups contra **corrupção silenciosa de dados (*bit rot*)** gravando uma assinatura matemática (*checksum*) para cada bloco de dados. Com redundância em **Mirror** ou **RAIDZ**, o **Scrub mensal** detecta e corrige automaticamente blocos corrompidos antes que você perca arquivos, enquanto os **Snapshots instantâneos** (somente leitura) permitem voltar pastas inteiras no tempo em segundos após uma exclusão acidental ou ataque de ransomware.

## O essencial em quatro pontos

1. **ZFS enxerga e cura corrupção silenciosa (*bit rot*):** sistemas tradicionais (NTFS, ext4, RAID comum por hardware) entregam um arquivo corrompido sem avisar; o ZFS confere o checksum a cada leitura e, em pools com redundância (Mirror/RAIDZ), repara o bloco defeituoso automaticamente em segundo plano (*self-healing*).
2. **Snapshots não ocupam espaço duplicado e salvam de erros humanos e ransomware:** graças ao mecanismo **Copy-on-Write (CoW)**, tirar um snapshot de 2 TB de fotos leva menos de 1 segundo e ocupa quase 0 bytes inicialmente (só consome espaço pelas diferenças alteradas depois), permitindo restaurar arquivos apagados ou criptografados em segundos.
3. **Scrub mensal é obrigatório para o ZFS fazer sua mágica:** o *Scrub* lê todos os dados do pool e verifica cada checksum; sem agendar um Scrub mensal (e monitorar o [S.M.A.R.T. dos discos](/pt/smart-do-disco-rigido-os-sinais-de-que-o-hd-vai-morrer)), um setor corrompido em fotos antigas pode passar anos escondido.
4. **Você NÃO precisa de servidor caro com 64 GB de RAM nem memória ECC obrigatória para começar:** embora memória ECC seja ótima em servidores profissionais, o ZFS roda perfeitamente em um PC antigo ou mini PC doméstico com **8 GB ou 16 GB de RAM** (usando o cache **ARC** de forma inteligente e liberando RAM quando apps precisam).

## Por que um RAID tradicional não basta para proteger fotos de 20 anos

Quem monta o primeiro servidor seguindo [NAS caseiro: o que é e quando vale a pena montar](/pt/nas-caseiro-o-que-e-para-que-serve-e-quando-vale-a-pena-montar) e [RAID 0, 1, 5, 6 e 10 explicado](/pt/raid-0-1-5-6-e-10-explicado-qual-protege-seus-arquivos-de-verdade) normalmente aprende que RAID 1 ou RAID 5 protege contra a morte súbita de um disco. O que quase ninguém conta é o problema do **bit rot** (degradação silenciosa de bits gravados no disco magnético ou flash ao longo dos anos).

Em um espelhamento RAID 1 comum (sem checksum por bloco), se o Disco A tiver um bit alterado em uma foto da família de 2008 e o Disco B estiver intacto, a controladora RAID **não sabe qual dos dois discos está falando a verdade**! Ela pode inclusive copiar o arquivo corrompido por cima do arquivo bom!

No **ZFS**, cada bloco gravado ganha um checksum criptográfico separado. Quando o ZFS lê a foto no Disco A e percebe que a conta matemática não bate:

1. Ele busca automaticamente a cópia sadia no Disco B (ou reconstrói pela paridade no RAIDZ).
2. Confere o checksum da cópia sadia.
3. Entrega a foto 100% íntegra para você e **sobrescreve o bloco corrompido no Disco A na hora**, registrando o evento para você ficar atento à saúde daquele disco.

## Conceitos essenciais do ZFS traduzidos para português claro

| Termo ZFS | O que é na prática | Analogia simples | Dica de ouro para iniciantes |
| :--- | :--- | :--- | :--- |
| **VDEV (Virtual Device)** | Um grupo de discos com redundância (ex.: **Mirror** de 2 discos ou **RAIDZ1** de 3+ discos) | Um pilar estrutural de um prédio | Planeje o VDEV com cuidado; para 2 ou 4 discos em casa, **Mirror** é o mais flexível e rápido de reconstruir |
| **Pool (`zpool`)** | O conjunto de um ou mais VDEVs que forma o armazenamento total | O terreno inteiro onde você constrói as casas | **Nunca deixe um pool ZFS passar de 80% a 85% cheio** (acima disso o Copy-on-Write fragmenta e perde velocidade!) |
| **Dataset** | Como uma "pasta turbinada" dentro do pool, com regras próprias de compressão, cota e snapshots | Cômodos separados com chaves e regras diferentes | Crie datasets separados para `fotos`, `documentos`, `midia` e `backups` (com frequências diferentes de snapshot!) |
| **Snapshot** | Fotografia instantânea e imutável de um dataset em um instante exato | Ponto de restauração de videogame sem ocupar o dobro de espaço | Agende snapshots automáticos (ex.: a cada hora por 24h, diários por 14 dias, semanais por 2 meses) |
| **Scrub** | Varredura completa que lê todos os blocos e valida 100% dos checksums | Exame preventivo mensal de saúde nos discos | Agende **1 vez por mês** no TrueNAS ou Proxmox (evite rodar no mesmo dia do teste S.M.A.R.T. longo) |
| **ARC (Adaptive Replacement Cache)** | Cache inteligente na memória RAM para acelerar leituras repetidas | Mesa de trabalho deixando os papéis mais usados à mão | Não se assuste vendo o ZFS usar "muita RAM": é cache saudável que o sistema devolve automaticamente se uma VM precisar |

## Mirror vs. RAIDZ1 vs. RAIDZ2: qual escolher no seu homelab

- **Mirror (2 discos idênticos, ex.: 2x 4 TB = 4 TB úteis):** **melhor opção para começar no homelab**. Se 1 disco queimar, você troca o disco e a reconstrução (*resilver*) é rápida e leve. Quando precisar de mais espaço no futuro, basta adicionar outro par de discos (Mirror) ao mesmo pool!
- **RAIDZ1 (3 ou 4 discos, tolera 1 falha, ex.: 3x 4 TB = ~8 TB úteis):** bom equilíbrio de espaço aproveitado para discos de até 4 TB a 6 TB. Com discos gigantes (12 TB a 18 TB), evite RAIDZ1 porque o tempo de reconstrução é longo e estressa os outros discos.
- **RAIDZ2 (4 a 6+ discos, tolera 2 falhas simultâneas):** excelente para acervos grandes em gabinetes de 4 a 8 baias com discos grandes (8 TB+).

Use nossa [Calculadora de NAS e RAID](/pt/ferramentas/calculadora-nas-raid) para simular capacidade útil e tolerância a falhas antes de comprar seus HDs!

## Passo a passo: configurando ZFS com segurança em 5 etapas (TrueNAS ou Proxmox)

### Passo 1: Dê acesso direto aos discos (NUNCA coloque ZFS em cima de RAID por hardware!)

O ZFS precisa conversar diretamente com cada HD/SSD físico (controladora SATA da placa-mãe ou placa HBA em modo **IT / Passthrough**). Rodar ZFS sobre um RAID por hardware esconde os erros reais do disco e destrói o mecanismo de autorreparo.

### Passo 2: Crie o pool com `ashift=12` e compressão `lz4` ou `zstd`

Tanto o **TrueNAS SCALE** (veja [TrueNAS em PC antigo](/pt/truenas-em-pc-antigo-transforme-hardware-parado-em-servidor-de)) quanto o **Proxmox VE** já criam pools modernos com `ashift=12` (alinhamento correto para setores físicos de 4K) e **compressão `lz4` ligada por padrão**. Deixe a compressão ligada: ela economiza espaço real em documentos/backups e frequentemente **aumenta a velocidade** de leitura/escrita com uso mínimo de CPU.

### Passo 3: Separe datasets e ative snapshots automáticos

Crie um dataset separado para cada tipo de dado (por exemplo, `tank/fotos`, `tank/documentos`, `tank/midia`) e ative uma política automática de snapshots:

- **`tank/documentos` e `tank/fotos`:** snapshots diários retidos por 30 dias + semanais por 3 meses. Se um computador infectado na rede apagar ou criptografar seus arquivos via SMB, basta entrar na pasta oculta `.zfs/snapshot/` (ou na aba **Versões Anteriores** do Windows!) e restaurar tudo intacto em 30 segundos!
- **`tank/midia` (filmes/séries do Jellyfin):** snapshots mensais (ou nenhum), evitando desperdiçar espaço segurando arquivos gigantes que você apagou de propósito.

### Passo 4: Agende o Scrub mensal + alertas de saúde

No TrueNAS (**Data Protection > Scrub Tasks**), confirme que existe um **Scrub** agendado a cada 30 dias (por exemplo, 1º domingo do mês às 02:00). Configure alertas no Telegram/e-mail para qualquer erro de checksum (`DEGRADED`) e combine com testes S.M.A.R.T. periódicos.

### Passo 5: Use `zfs send / receive` para replicar seu Backup 3-2-1

Um dos maiores superpoderes do ZFS é a **replicação incremental de snapshots (`zfs send | zfs receive`)**: depois da primeira cópia completa para um HD externo ou segundo NAS, os backups seguintes enviam **apenas os blocos modificados**, terminando em segundos ou minutos com verificação integral de checksums! Lembre-se: **ZFS com snapshots NÃO substitui backup externo** (se a fonte queimar a placa-mãe e os dois HDs juntos, ou se a casa sofrer roubo/incêndio, só a cópia fora do servidor salva seus dados).

## 4 mitos comuns sobre ZFS que assustam iniciantes

1. **"ZFS exige 1 GB de RAM por TB de disco":** regra antiga válida apenas para quem ligava **Deduplicação (dedup)**, recurso que **quase ninguém deve ligar em homelab**! Sem dedup, 8 GB ou 16 GB de RAM rodam tranquilamente um NAS doméstico de 16 TB a 40 TB.
2. **"ZFS sem memória ECC corrompe todos os seus dados":** mito famoso desmentido pelos próprios criadores do OpenZFS! Memória ECC é ótima em qualquer sistema operacional (ZFS, ext4 ou NTFS), mas o ZFS sem ECC continua sendo **muito mais seguro contra bit rot** do que qualquer outro sistema de arquivos sem ECC.
3. **"Nunca dá para expandir um RAIDZ":** versões modernas do OpenZFS (presentes no TrueNAS SCALE 24.10+) já suportam **RAIDZ Expansion** (adicionar um disco novo ao VDEV existente), embora ainda exija atenção à proporção de paridade dos dados antigos.
4. **"Se eu criar um snapshot, meu disco vai lotar no mesmo dia":** snapshots só ocupam espaço correspondente aos **blocos alterados ou apagados depois do snapshot**; se você só adiciona fotos novas e não apaga nada, 30 snapshots ocupam quase zero bytes extras.

## Perguntas frequentes

### Posso usar ZFS em um único disco (sem RAID/Mirror) no meu mini PC?

Pode! Mesmo em um único SSD ou HD, o ZFS ainda te dá **snapshots instantâneos**, **compressão transparente**, **replicação rápida** e **detecção de corrupção** (avisa que o arquivo corrompeu, embora sem um segundo disco ele não tenha de onde curar o bloco sozinho).

### Qual a diferença entre Btrfs e ZFS para iniciantes no homelab?

Ambos oferecem Copy-on-Write, checksums e snapshots. O **ZFS** tem reputação histórica superior de maturidade em **RAIDZ (paridade)** e é o padrão nativo do **TrueNAS** e **Proxmox**; já o **Btrfs** é nativo do kernel Linux (muito comum em Synology e desktops Linux) e é muito flexível para misturar tamanhos de discos em RAID 1, mas historicamente tem ressalvas conhecidas em RAID 5/6.

### Preciso adicionar um SSD extra de cache (L2ARC ou SLOG) no ZFS doméstico?

Na esmagadora maioria dos homelabs, **não!** Adicionar L2ARC em máquina com pouca RAM pode até **piorar** a performance (pois consome RAM preciosa para indexar o cache), e SLOG só ajuda cargas de escrita síncrona pesada (como NFS para VMs em banco de dados). Invista primeiro em **mais RAM** e em discos CMR confiáveis.

### Posso usar discos SMR (baratos de desktop) em um pool ZFS?

**Evite discos SMR em ZFS!** Discos SMR (*Shingled Magnetic Recording*) ficam drasticamente lentos durante gravações contínuas e podem causar timeouts e falha na reconstrução (*resilver*) de um pool ZFS. Prefira sempre discos **CMR** (como linhas NAS: WD Red Plus/Pro, Seagate IronWolf/Exos ou Toshiba N300).

### O que fazer se o ZFS marcar meu pool como `DEGRADED`?

Não entre em pânico nem reinicie o servidor dez vezes seguidas! Rode `zpool status` (ou olhe o painel de Storage no TrueNAS) para ver exatamente qual disco falhou ou acusou erros de leitura/escrita/checksum. Garanta que seu backup externo está em dia, verifique cabo SATA e alimentação e, confirmada falha física no S.M.A.R.T., substitua o disco defeituoso pelo comando **Replace** para o ZFS reconstruir a redundância automaticamente.

## Fontes consultadas

- [OpenZFS Official Documentation: Getting Started, Snapshots and Scrub](https://openzfs.github.io/openzfs-docs/)
- [TrueNAS Official Documentation: ZFS Storage Pools, VDEVs and Scrub Tasks](https://www.truenas.com/docs/)
- [Proxmox VE Administration Guide: ZFS on Linux](https://pve.proxmox.com/pve-docs/chapter-sysadmin.html#chapter_zfs)

## Próximo passo

Combine o ZFS com a estratégia completa de proteção fora do servidor lendo [Backup 3-2-1 no homelab: a regra que evita perder tudo de uma vez](/pt/backup-3-2-1-no-homelab-a-regra-que-evita-perder-tudo-de-uma-vez) e [SMART do disco rígido: os sinais de que o HD vai morrer](/pt/smart-do-disco-rigido-os-sinais-de-que-o-hd-vai-morrer).
