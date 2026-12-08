# SSD ou HDD no NAS: onde cada um rende mais e onde é desperdício

**Resposta direta:** Em um NAS doméstico, **SSD** rende muito mais para o sistema operacional, bancos de dados, contêineres Docker, máquinas virtuais e miniaturas do Immich/Nextcloud (onde baixa latência e operações aleatórias importam mais que capacidade bruta). Já **HDD (disco rígido mecânico CMR de linha NAS)** continua imbatível no custo por terabyte para guardar filmes, backups, vídeos da família e grandes bibliotecas de fotos (4 TB a 20 TB). O maior desperdício é comprar SSDs caros apenas para armazenar filmes em rede 1 GbE, ou tentar rodar bancos de dados e Docker direto em HDDs lentos.

## O essencial em quatro pontos

1. **A combinação híbrida vence na maioria das casas:** um SSD NVMe ou SATA (500 GB a 2 TB) rodando sistema, Docker, PostgreSQL, Home Assistant e miniaturas + HDs mecânicos CMR (4 TB a 12 TB) em espelhamento para arquivos pesados e backups.
2. **A rede 1 GbE limita a vantagem do SSD em arquivos grandes:** se sua rede doméstica ainda roda a 1 GbE (~112 MB/s), um único HDD moderno já satura o cabo na cópia de filmes e backups; o SSD só aparece na transferência sequencial em redes 2,5 GbE ou 10 GbE.
3. **Nunca compre HDD SMR para RAID ou ZFS:** discos baratos de desktop com gravação sobreposta (SMR) ficam absurdamente lentos na reconstrução de RAID e podem derrubar o arranjo inteiro; exija sempre discos **CMR** próprios para NAS.
4. **Cuidado com cache SSD sem necessidade:** adicionar NVMe só como cache de leitura/escrita em NAS caseiro raramente acelera filmes e ainda desgasta o SSD rapidamente (TBW) quando mal dimensionado.

## Por que escolher entre SSD e HDD não é uma briga de "rápido contra velho"

Quando alguém monta um servidor doméstico seguindo [O que é homelab e como começar do zero com o que você já tem](/pt/o-que-e-homelab-e-como-comecar-do-zero-com-o-que-voce-ja-tem) ou planeja o primeiro [NAS caseiro: o que é, para que serve e quando vale a pena montar](/pt/nas-caseiro-o-que-e-para-que-serve-e-quando-vale-a-pena-montar), surge a dúvida clássica na hora de abrir o orçamento: vale montar um NAS 100% em SSD silencioso ou continuar nos HDs mecânicos tradicionais?

A resposta técnica depende de **como** o arquivo é lido e gravado:

- **Leitura e escrita sequencial (filmes, vídeos 4K, imagens ISO, backups compactados):** são blocos gigantes contínuos. Um bom HDD mecânico CMR lê e grava entre **160 MB/s e 250 MB/s**, mais do que suficiente para 5 TVs tocando filmes 4K no Jellyfin simultaneamente!
- **Leitura e escrita aleatória (IOPS: bancos de dados, Docker, Nextcloud, Home Assistant, miniaturas do Immich, milhares de arquivos pequenos):** são milhares de pedidos minúsculos em lugares diferentes do disco ao mesmo tempo. Um HDD mecânico sofre para fazer 100 a 200 IOPS (e faz barulho constante de agulha batendo), enquanto um SSD comum faz **50.000 a 500.000 IOPS** em silêncio absoluto.

## Perguntas e respostas para acertar a combinação de discos sem jogar dinheiro fora

### Como SSD e HDD se comparam na prática dentro de um NAS doméstico?

| Critério | HDD mecânico (CMR para NAS, 3,5") | SSD SATA ou NVMe |
| :--- | :--- | :--- |
| Preço por terabyte (TB) no Brasil | Excelente (muito mais barato a partir de 4 TB a 16 TB) | Alto em grandes capacidades (4 TB+ custa várias vezes mais) |
| Velocidade em arquivos pequenos / bancos / Docker | Baixa (alta latência, trava interface do Immich/Nextcloud) | Instantânea (centenas de vezes mais IOPS) |
| Velocidade em filmes e backups grandes | 160 a 250 MB/s (satura 1 GbE com folga e quase satura 2,5 GbE) | 500 a 3.500+ MB/s (só brilha em rede 2,5 GbE / 10 GbE) |
| Ruído e vibração na sala ou quarto | Vibra e faz som audível de motor e agulha | 100% silencioso |
| Consumo elétrico por unidade (24h) | 5 W a 8 W girando continuamente | 0,5 W a 2 W em repouso |
| Desgaste por escrita intensa (TBW) | Sem limite prático de TBW (sofre mais com calor e vibração) | Possui limite de gravações (TBW); precisa de SSD com bom TBW para logs/câmeras 24h |

### Onde o SSD faz diferença gigante no NAS (e vale cada centavo)?

Invista em SSD **sem hesitar** para estes quatro usos:

1. **Sistema operacional, Docker e máquinas virtuais:** Proxmox, TrueNAS, Ubuntu Server, contêineres e bancos PostgreSQL/SQLite ficam dezenas de vezes mais rápidos e responsivos em SSD.
2. **Metadados e miniaturas do Immich e Nextcloud:** manter o banco de dados e as miniaturas no SSD faz a galeria de 40 mil fotos rolar no celular com a mesma fluidez do Google Fotos, mesmo que os vídeos 4K originais fiquem guardados nos HDDs.
3. **NAS pequeno e silencioso na sala ou quarto (até 2 TB ou 4 TB totais):** se você mora em apartamento pequeno, precisa de silêncio absoluto no quarto e sua família usa menos de 3 TB no total, um mini PC com 2 SSDs NVMe/SATA de 2 TB ou 4 TB em espelhamento consome quase nada de luz e faz zero barulho.
4. **Edição direta de fotos RAW e vídeos em rede rápida:** se você já fez o upgrade explicado em [Rede 2,5 GbE em casa: quando o upgrade faz diferença no NAS](/pt/rede-2-5-gbe-em-casa-quando-o-upgrade-faz-diferenca-no-nas) (ou 10 GbE) e edita projetos direto no servidor, um pool de SSD dedicado para "projetos ativos" muda completamente a experiência.

### Onde colocar SSD no NAS é puro desperdício de dinheiro?

Evite gastar com SSDs caros nestes três cenários:

1. **Biblioteca de filmes, séries e shows (Jellyfin/Plex):** um filme 4K de altíssima qualidade consome cerca de 10 MB/s (80 Mbps). Um HDD comum entrega 180 MB/s com folga. Colocar 8 TB de filmes em SSD não melhora a imagem nem a velocidade de abertura do vídeo.
2. **Gravação contínua de câmeras de segurança (NVR 24h):** câmeras gravando 24 horas por dia escrevem dezenas de terabytes por ano, o que devora a vida útil (TBW) de SSDs comuns rapidamente. Para câmeras, um HDD dedicado de linha vigilância (como WD Purple ou Seagate SkyHawk) é muito mais barato e durável.
3. **Arquivo frio e backups históricos:** backups do computador e fotos arquivadas acessadas poucas vezes por mês ficam perfeitos em HDDs CMR em espelhamento, dimensionados com a [Calculadora de NAS e RAID](/pt/ferramentas/calculadora-nas-raid).

### Por que devo fugir de HDD SMR e escolher apenas CMR?

Muitos HDs baratos vendidos para desktop comum usam a tecnologia **SMR (Shingled Magnetic Recording)**, em que as trilhas magnéticas se sobrepõem como telhas para caber mais gigabytes por menos dinheiro. Em uso solitário de leitura no PC, até funciona; mas dentro de um NAS com RAID ou ZFS, reescrever dados exige regravar faixas inteiras adjacentes, derrubando a velocidade para **10 MB/s** e fazendo reconstruções de disco durarem dias (ou falharem por timeout).

Antes de comprar qualquer HD para NAS, confira a ficha técnica do modelo exato procurando a sigla **CMR** (Conventional Magnetic Recording). Linhas confiáveis amplamente encontradas no Brasil incluem **WD Red Plus** (atenção: *Red Plus* e *Red Pro* são CMR; antigos *WD Red* sem Plus tinham modelos SMR!), **Seagate IronWolf / IronWolf Pro** e **Toshiba N300**.

### Vale a pena colocar um SSD NVMe como "cache" na frente dos HDDs no TrueNAS ou Synology?

Na maioria dos homelabs domésticos, **não vale** (e às vezes até piora!). Entenda o porquê:

- **Cache de leitura (L2ARC / Read Cache):** se você já tem 16 GB ou 32 GB de memória RAM no servidor, o sistema já guarda os arquivos mais acessados na RAM (que é muito mais rápida que qualquer SSD). Um cache NVMe de leitura só ajuda quando muitos usuários leem os mesmos arquivos médios repetidamente.
- **Cache de escrita síncrona (SLOG no ZFS):** só acelera gravações síncronas específicas (como NFS de máquinas virtuais) e exige SSD empresarial com proteção contra perda de energia (PLP); um NVMe comum de consumidor sem PLP fica lento e desgasta em meses.
- **A alternativa muito mais inteligente:** em vez de gastar um slot NVMe como "cache", crie um **volume/pool separado de SSD** só para apps, Docker, banco de dados e pastas quentes de trabalho, e deixe o pool de HDDs focado em armazenamento de grande volume!

### Qual SSD comprar para não queimar rápido com logs e Docker rodando 24h?

SSDs muito baratos sem cache DRAM e com memória QLC de baixo TBW podem perder desempenho e atingir o fim da vida útil rápido quando gravam logs de contêineres e banco de dados do Home Assistant 24 horas por dia. Prefira:

- SSDs **TLC** de marcas consolidadas com boa especificação de **TBW** (por exemplo, 600 TBW ou mais em modelos de 1 TB, ou linhas NAS/empresariais como WD Red SN700, Seagate IronWolf SSD, Samsung Pro/Evo ou SSDs usados empresariais com proteção PLP).
- Ative monitoramento **S.M.A.R.T.** mensal (verificando o percentual de desgaste/wear level) e mantenha backup automático na nuvem ou em outro disco, porque SSDs costumam falhar de repente sem dar os estalos mecânicos que um HDD dá antes de morrer.

## Resumo da configuração campeã para 90% dos homelabs

- **Pool 1 (Velocidade, SSD em espelhamento RAID 1 ou backup diário):** 500 GB a 2 TB em SSD TLC -> hospeda sistema, contêineres Docker, bancos de dados, Home Assistant, Vaultwarden e miniaturas do Immich/Nextcloud.
- **Pool 2 (Capacidade, HDD CMR em RAID 1/5/Z1):** 2 a 4 HDs CMR de linha NAS (ex.: 2x 4 TB ou 2x 8 TB) -> hospeda fotos originais, vídeos da família, filmes, documentos grandes e backups dos notebooks da casa.

Essa divisão entrega a velocidade instantânea do SSD, a capacidade gigante barata do HDD, menos consumo elétrico do que um rack cheio de discos antigos (como vimos em [Quanto custa manter um homelab ligado 24h? Medindo o consumo real](/pt/quanto-custa-manter-um-homelab-ligado-24h-medindo-o-consumo-real)) e proteção real quando combinada com backup 3-2-1.

## Perguntas frequentes

### Posso misturar SSD e HDD dentro do mesmo arranjo RAID?

Não faça isso. Um arranjo RAID sempre nivela o desempenho pelo disco mais lento e a capacidade pelo disco menor. Se você juntar um SSD rápido de 1 TB com um HDD de 4 TB no mesmo RAID 1, vai jogar fora 3 TB do HDD e toda a velocidade do SSD. Mantenha sempre SSDs em um pool e HDDs em outro pool separado.

### Um NAS só com SSDs precisa de menos energia elétrica?

Sim! Dois SSDs de 2 TB consomem cerca de 1 W a 3 W no total em repouso (contra 12 W a 16 W de dois HDDs de 3,5 polegadas girando continuamente), geram muito menos calor e permitem um gabinete supercompacto e silencioso. O único limite é o preço elevado quando você precisa de 8 TB, 12 TB ou mais de espaço útil.

### SSD desligado por anos serve como backup frio guardado no armário?

Não é o ideal para retenção de longo prazo sem energia. Células de memória flash armazenam dados como carga elétrica e, deixadas completamente sem energia em local quente por 1 a 2 anos, podem sofrer degradação de carga. Para backup frio guardado desconectado em gaveta ou na casa de um parente, **HDD mecânico** continua mais confiável para armazenamento offline prolongado.

### Como descobrir se um HD usado que eu já tenho em casa é CMR ou SMR?

Anote o código exato do modelo na etiqueta física do disco (ex.: `WD40EFZX` ou `ST4000VN006`) e pesquise a ficha técnica oficial (datasheet) do fabricante no Google. Evite colocar discos SMR antigos em pools ZFS/RAID; reaproveite-os apenas como disco avulso de backup secundário ou testes.

## Fontes consultadas

- TrueNAS Documentation: ZFS Storage Pools, SSD vs HDD and Cache Design (https://www.truenas.com/docs/)
- Western Digital & Seagate: Technical Datasheets (CMR vs SMR for NAS Workloads) (https://www.westerndigital.com/)
- Backblaze Drive Stats: Reliability Reports for HDD and SSD Storage (https://www.backblaze.com/cloud-storage/resources/hard-drive-test-data)

## Próximo passo

Simule a capacidade útil e a redundância dos seus pools na [Calculadora de NAS e RAID](/pt/ferramentas/calculadora-nas-raid), revise a base do servidor em [O que é homelab e como começar do zero com o que você já tem](/pt/o-que-e-homelab-e-como-comecar-do-zero-com-o-que-voce-ja-tem) e valide a velocidade da sua rede em [Rede 2,5 GbE em casa: quando o upgrade faz diferença no NAS](/pt/rede-2-5-gbe-em-casa-quando-o-upgrade-faz-diferenca-no-nas). Agora que seus discos estão bem escolhidos, proteja o arranjo contra quedas bruscas de energia no guia [Nobreak (UPS) para homelab: como dimensionar e desligar com segurança](/pt/nobreak-ups-para-homelab-como-dimensionar-e-desligar-com-seguranca) ou explore [Homelab, Self-hosting e NAS](/pt/homelab-self-hosting-nas).
