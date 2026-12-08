# Unraid, TrueNAS ou OpenMediaVault: comparativo honesto para NAS caseiro

**Resposta direta:** A escolha certa para o seu NAS caseiro depende de **quantos discos diferentes você tem, quanta RAM existe na máquina e quanto você quer gastar**: escolha **TrueNAS SCALE** (gratuito) se você busca **proteção máxima de dados com ZFS** e tem discos iguais com 8 GB+ de RAM; escolha **OpenMediaVault (OMV)** (gratuito) se quer **leveza extrema** rodando até em hardware antigo com 2 GB a 4 GB de RAM ou Raspberry Pi; e escolha **Unraid** (licença paga) se você quer **misturar HDs de tamanhos totalmente diferentes** (2 TB + 4 TB + 8 TB), expandir um disco por vez e ter uma loja de apps Docker muito amigável.

## O essencial em quatro pontos

1. **TrueNAS SCALE é o campeão gratuito da integridade de dados:** entrega **OpenZFS completo** (snapshots, scrub, autorreparo contra bit rot), Docker nativo e interface profissional a custo zero, pedindo apenas mais disciplina na escolha dos discos e pelo menos 8 GB de RAM.
2. **Unraid brilha na flexibilidade de hardware, mas é pago (e cobra em dólar):** permite misturar HDs de tamanhos variados aproveitando quase todo o espaço, deixa discos parados em *spin-down* (economizando luz) e tem ótima loja de apps, porém exige licença paga (anual ou vitalícia em dólar).
3. **OpenMediaVault (OMV) salva computadores modestos e mini PCs antigos:** baseado em Debian Linux puro, roda liso em hardware com 2 GB de RAM, consome pouquíssima energia e, com o plugin `omv-extras`, oferece Docker Compose e até suporte opcional a MergerFS + SnapRAID ou ZFS.
4. **Nenhum dos três substitui Backup 3-2-1:** seja qual for o sistema escolhido, lembre-se de que paridade/RAID protege disponibilidade e tempo de atividade, não contra incêndio, roubo ou exclusão acidental fora de snapshots.

## O que muda de verdade entre os três sistemas no dia a dia

Quem decide montar o próprio servidor seguindo [NAS caseiro: o que é e quando vale a pena montar](/pt/nas-caseiro-o-que-e-para-que-serve-e-quando-vale-a-pena-montar) e [TrueNAS em PC antigo](/pt/truenas-em-pc-antigo-transforme-hardware-parado-em-servidor-de) logo encontra debates acalorados na internet entre fãs de **TrueNAS**, **Unraid** e **OpenMediaVault (OMV)**. A verdade é que os três são excelentes e maduros; o erro é escolher o sistema errado para o **seu** hardware e orçamento.

| Critério prático | TrueNAS SCALE (Community) | Unraid | OpenMediaVault (OMV) |
| :--- | :--- | :--- | :--- |
| **Custo da licença** | **R$ 0 (100% gratuito e open source)** | **Pago em dólar** (Starter US$ 49 / Unleashed US$ 109 / Lifetime US$ 249, com renovação para updates nos planos menores) | **R$ 0 (100% gratuito e open source)** |
| **Sistema de arquivos principal** | **OpenZFS** (snapshots, scrub, checksums, self-healing nativo) | Array proprietário com disco de paridade (XFS/Btrfs por disco) + suporte opcional a pools ZFS | ext4 / XFS / Btrfs nativos + **MergerFS + SnapRAID** ou **ZFS** via plugins |
| **Misturar HDs de tamanhos diferentes (ex.: 1 TB + 3 TB + 8 TB)** | Limitado (ZFS prefere discos iguais por VDEV; expansão RAIDZ recente tem restrições) | **Excelente** (basta o disco de paridade ser igual ou maior que o maior disco de dados!) | **Excelente com MergerFS + SnapRAID** (e flexível em discos individuais) |
| **Velocidade de leitura/escrita no array** | **Altíssima** (soma velocidade dos discos no VDEV + cache ARC em RAM, satura [rede 2,5 GbE](/pt/rede-2-5-gbe-em-casa-quando-o-upgrade-faz-diferenca-no-nas) e 10 GbE) | Velocidade de **1 disco único** no array principal (compensa usando SSD de cache na frente!) | Depende do modo escolhido (ext4/MDADM rápido; MergerFS velocidade de 1 disco) |
| **RAM mínima recomendada** | **8 GB mínimo** (16 GB+ ideal) | **4 GB mínimo** (8 GB+ ideal com Docker/VMs) | **2 GB mínimo** (4 GB já sobra folga com Docker!) |
| **Onde instala o sistema operacional** | SSD dedicado separado dos discos de dados (não permite usar o SSD do SO para arquivos) | **Pendrive USB** (carrega na RAM no boot, liberando 100% das portas SATA!) | SSD, HD ou cartão/pendrive com plugin `flashmemory` |
| **Consumo elétrico (spin-down de discos)** | Discos no ZFS geralmente giram juntos durante leituras/scrub | **Ótimo** (só gira o HD específico onde está o filme ou arquivo acessado!) | Muito bom (baixo consumo em repouso, especialmente com MergerFS) |
| **Loja de apps / Docker** | Boa (Docker Compose nativo a partir da versão 24.10 Electric Eel!) | **Excelente** (Community Applications com milhares de templates em 1 clique) | Boa (via plugin oficial `openmediavault-compose` usando Docker Compose padrão) |

## Quando escolher TrueNAS SCALE (o padrão ouro de integridade)

Escolha o **TrueNAS SCALE** sem hesitar se você se identifica com este perfil:

- **Fotos de família, backups críticos e documentos são sua prioridade nº 1:** o OpenZFS oferece a proteção mais robusta do mercado contra corrupção silenciosa (*bit rot*) e permite snapshots instantâneos contra ransomware (veja [ZFS para iniciantes: snapshots, scrub e por que ele protege dados](/pt/zfs-para-iniciantes-snapshots-scrub-e-por-que-ele-protege-dados)).
- **Você tem 2, 3 ou 4 discos iguais** (ou pretende comprar pares de HDs NAS CMR idênticos) e um PC com pelo menos **8 GB a 16 GB de RAM** + 1 SSD pequeno separado só para o sistema operacional.
- **Você quer custo de software R$ 0** sem nunca pagar assinatura nem licença em dólar, com Docker Compose nativo integrado na interface.

## Quando escolher Unraid (flexibilidade de discos e facilidade em mídia)

O **Unraid** brilha e justifica o preço da licença se este for o seu cenário:

- **Biblioteca gigante de mídia (Jellyfin/Plex) crescendo aos poucos:** você começa hoje com um HD de 4 TB e outro de 2 TB que já tinha em casa; daqui a 6 meses compra um de 8 TB em promoção, coloca como paridade e soma tudo sem formatar o array!
- **Preocupação com ruído e calor em discos parados:** como cada disco no array Unraid guarda arquivos inteiros individualmente (sem dividir um filme em pedaços por 4 HDs), assistir a um filme acorda **apenas 1 HD**, deixando os outros em repouso silencioso.
- **Segurança mesmo se 2 discos falharem:** em um RAID 5/RAIDZ1 tradicional, se 2 discos morrerem juntos você perde **100% do array inteiro**. No Unraid, como cada HD tem seu próprio sistema de arquivos XFS/Btrfs, se 2 discos morrerem (com 1 de paridade), você perde apenas os arquivos daqueles discos danificados, enquanto todos os outros HDs continuam 100% legíveis em qualquer Linux!

## Quando escolher OpenMediaVault (OMV) (leveza e controle Debian puro)

O **OpenMediaVault** é a joia subestimada dos homelabs econômicos e funciona maravilhosamente quando:

- **Seu hardware é muito modesto:** um mini PC antigo com 4 GB de RAM, um Intel Atom/Celeron econômico ou até um **Raspberry Pi 4/5** com HDs em gabinete USB dedicado (o TrueNAS não roda em ARM/Raspberry Pi!).
- **Você gosta de Debian Linux limpo e transparente:** o OMV é basicamente uma interface web enxuta sobre o Debian padrão; tudo funciona com ferramentas clássicas de Linux, sem caixas-pretas.
- **Você quer o "estilo Unraid" de graça:** instalando os plugins **MergerFS** (une vários discos de tamanhos diferentes em uma única pasta virtual) + **SnapRAID** (gera paridade agendada para recuperar discos mortos), você consegue misturar HDs variados pagando **R$ 0**!

## Dica bônus: e se eu rodar o NAS como VM dentro do Proxmox VE?

Muitos entusiastas que já seguem [Containers ou máquinas virtuais? Como decidir em cada projeto](/pt/containers-ou-maquinas-virtuais-como-decidir-em-cada-projeto) rodam o **TrueNAS** ou **OMV** como uma VM dentro do **Proxmox VE**. Isso funciona muito bem, mas respeite uma regra de ouro: para virtualizar **TrueNAS com ZFS**, passe a controladora SATA/HBA inteira via **PCIe Passthrough** (dando acesso direto ao hardware dos discos) e nunca entregue discos virtuais `.qcow2` fingindo ser HD físico para o ZFS!

## Teste rápido de decisão em 4 perguntas

1. **Você tem apenas 2 GB a 4 GB de RAM ou vai usar um Raspberry Pi?** -> Vá de **OpenMediaVault (OMV)**.
2. **Você quer misturar HDs de tamanhos diferentes (2 TB + 4 TB + 6 TB) e não se importa em pagar licença em dólar pela praticidade máxima?** -> Vá de **Unraid** (ou **OMV + MergerFS + SnapRAID** se quiser R$ 0).
3. **Sua prioridade máxima é proteção ZFS nativa (snapshots + scrub + autorreparo) a custo R$ 0 e você tem 8 GB+ de RAM e discos em pares/iguais?** -> Vá de **TrueNAS SCALE**.
4. **Quer testar antes de formatar seus dados reais?** -> Todos os três podem ser testados em 15 minutos em uma VM no seu computador (o Unraid oferece 30 dias de avaliação gratuita sem cartão!).

## Perguntas frequentes

### Qual dos três é mais fácil de configurar para quem nunca mexeu com Linux?

O **Unraid** costuma ter a curva inicial mais acolhedora (especialmente a loja *Community Applications*), seguido de perto pelo **TrueNAS SCALE** moderno (cuja interface web guia passo a passo a criação de pools, compartilhamentos SMB do Windows e apps Docker). O **OpenMediaVault** tem interface mais simples/espartana, mas também não exige terminal para criar pastas compartilhadas SMB e backups.

### Posso instalar o TrueNAS SCALE usando apenas 1 SSD pequeno para o sistema e 2 HDs em Mirror para dados?

Sim! Esse é inclusive o **setup mais recomendado para iniciantes no TrueNAS**: 1 SSD barato de 120 GB ou 256 GB dedicado ao sistema operacional + 2 HDs CMR idênticos em **Mirror ZFS** para fotos, documentos e backups.

### O pendrive de boot do Unraid não estraga rápido rodando 24 horas?

Não estraga tão rápido quanto um microSD com banco de dados porque o Unraid **carrega o sistema inteiro para a memória RAM no boot** e quase não escreve no pendrive durante o dia (só quando você altera configurações). Mesmo assim, use um pendrive USB 2.0/3.0 de marca confiável (SanDisk, Samsung, Kingston) e mantenha backup automático do pendrive (a licença fica vinculada ao GUID do pendrive, com troca permitida).

### Qual consome menos energia elétrica na tomada rodando 24 horas por dia?

Com o mesmo hardware, **OpenMediaVault** e **Unraid** costumam gastar um pouco menos em repouso quando os HDs entram em *spin-down* (modo econômico desligando os pratos), enquanto o **TrueNAS** tende a manter os discos acordados com mais frequência por causa da atividade do ZFS e logs. A diferença típica em 2 ou 3 HDs fica em torno de 5 W a 12 W (cerca de R$ 3 a R$ 8/mês no Brasil).

### Posso migrar meus dados de um sistema para outro depois sem perder nada?

Como o **TrueNAS (ZFS)**, **Unraid (XFS/Btrfs)** e **OMV (ext4)** usam formatos de disco diferentes, você não pode simplesmente "trocar o sistema operacional mantendo os HDs formatados do jeito antigo" (exceto se migrar um pool ZFS puro entre TrueNAS, Proxmox e Unraid!). Por isso, sempre que migrar de plataforma, conte com seu [Backup 3-2-1 externo](/pt/backup-3-2-1-no-homelab-a-regra-que-evita-perder-tudo-de-uma-vez) para restaurar os arquivos com tranquilidade.

## Fontes consultadas

- [TrueNAS SCALE Official Documentation (Community Edition)](https://www.truenas.com/docs/scale/)
- [Unraid Official Documentation: Getting Started and Parity Array](https://docs.unraid.net/)
- [OpenMediaVault Official Documentation (OMV 7 / Debian)](https://docs.openmediavault.org/)

## Próximo passo

Simule quantos terabytes úteis você terá com seus discos na nossa [Calculadora de NAS e RAID](/pt/ferramentas/calculadora-nas-raid) e confira [ZFS para iniciantes: snapshots, scrub e por que ele protege dados](/pt/zfs-para-iniciantes-snapshots-scrub-e-por-que-ele-protege-dados).
