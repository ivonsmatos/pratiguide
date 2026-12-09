# Recuperando arquivos apagados do NAS: lixeira, snapshot e versionamento

**Resposta direta:** Quando alguém apaga uma pasta inteira de fotos ou planilhas dentro de um compartilhamento de rede do NAS (SMB/NFS), o arquivo NÃO vai para a Lixeira do Windows ou do macOS: sem preparação prévia, o arquivo desaparece na hora. Para conseguir recuperar qualquer arquivo apagado, sobrescrito por engano ou criptografado por ransomware em menos de dois minutos, um NAS doméstico bem configurado precisa combinar três camadas complementares: a Lixeira de Rede (SMB Recycle Bin) para recuperações instantâneas do dia a dia, snapshots somente leitura (ZFS ou Btrfs) agendados de hora em hora/diariamente para voltar pastas inteiras no tempo sem espaço desperdiçado, e versionamento de sincronização (Nextcloud/Syncthing) somado ao backup 3-2-1 externo para desastres graves.

## Pontos-chave

1. **Apagar arquivo em pasta mapeada de rede pula a Lixeira do computador:** no Windows e no Mac, deletar um arquivo dentro de `\\NAS\Familia` envia o comando de exclusão imediata ao servidor, por isso ativar a lixeira no lado do servidor SMB e snapshots é obrigatório no primeiro dia.
2. **Snapshots ZFS/Btrfs são infinitamente mais fortes que a Lixeira SMB:** um ransomware ou um usuário descuidado consegue esvaziar a Lixeira de Rede, mas jamais consegue alterar ou apagar um **snapshot somente leitura** controlado apenas pelo administrador do NAS.
3. **A integração "Versões Anteriores" (Shadow Copies) no Windows economiza horas:** tanto TrueNAS quanto Synology/OpenMediaVault permitem expor snapshots ZFS/Btrfs direto no botão direito do Windows Explorer ("Restaurar versões anteriores"), permitindo que qualquer familiar recupere uma planilha sobrescrita sem precisar chamar o técnico da casa.
4. **Pare de gravar no NAS imediatamente se apagou algo SEM lixeira nem snapshot:** se o desastre aconteceu antes de você ativar proteções, desligar escritas no volume é a única chance de tentar recuperação forense (que em ZFS/RAID é muito difícil e cara, reforçando por que prevenção vale 100x mais).
5. **Snapshot e Lixeira moram no mesmo disco que os dados, portanto não são backup:** se o NAS sofrer curto-circuito, furto ou falha dupla de discos, somente sua cópia externa da regra 3-2-1 salva o acervo.

## Por que um arquivo apagado no NAS some diferente do HD local

Quem usa um PC comum se acostuma com a rede de segurança da Lixeira na Área de Trabalho: apertou `Delete`, arrependeu-se, abriu a Lixeira e clicou em "Restaurar".

Quando você passa a guardar fotos, notas fiscais e planilhas em um NAS caseiro via compartilhamento de rede (**SMB/CIFS** ou **NFS**), o sistema operacional do computador **não move o arquivo para a Lixeira local**. Ele envia ao servidor uma instrução direta de `UNLINK`, removendo a entrada do arquivo no sistema de arquivos do NAS imediatamente. Pior ainda: se alguém abre uma planilha importante, apaga metade das abas por acidente e aperta `Ctrl + S`, nem uma lixeira tradicional salvaria a versão de ontem!

É por isso que a recuperação confiável em um NAS não depende de "um único recurso mágico", mas de **três redes de segurança em camadas**.

## Comparativo das 3 camadas de recuperação dentro do NAS

| Camada | O que protege melhor | Tempo para recuperar | Protege contra arquivo sobrescrito? | Protege contra ransomware? |
| :--- | :--- | :--- | :--- | :--- |
| **1. Lixeira de Rede (SMB Recycle Bin)** | Exclusão acidental recente de arquivos ou pastas no Explorer/Finder | 10 segundos (qualquer usuário) | **Não** (só guarda arquivos apagados) | **Não** (ransomware pode cifrar a lixeira) |
| **2. Snapshots ZFS / Btrfs (somente leitura)** | Exclusão, edição errada, corrupção lógica e ataque de ransomware | 30 segundos a 2 minutos | **Sim!** (volta qualquer arquivo para 1h, 1 dia ou 2 semanas atrás) | **Sim!** (snapshots são imutáveis para usuários SMB) |
| **3. Versionamento de App (Nextcloud / Syncthing / Immich)** | Histórico fino de cada salvamento de documento durante o dia | 15 segundos na interface web | **Sim** (guarda múltiplas revisões por minuto/hora) | Parcial (depende de retenção e proteção do servidor) |
| **4. Backup externo 3-2-1 (HD offline / nuvem / outro NAS)** | Queima da placa-mãe, incêndio, furto, falha total do array | Minutos a horas | **Sim** (conforme histórico do backup) | **Sim** (especialmente cópia offline/imutável) |

## Camada 1: Ativando a Lixeira de Rede (SMB Recycle Bin) do jeito certo

A Lixeira de Rede (`vfs_recycle` no Samba) cria automaticamente uma pasta oculta (geralmente `#recycle` ou `.recycle`) dentro de cada compartilhamento SMB. Quando alguém aperta `Delete` no Windows, Mac ou celular, o NAS apenas move o arquivo para lá em vez de apagá-lo.

### Como ativar nos principais sistemas de NAS

* **TrueNAS SCALE / CORE:** vá em **Shares > Windows (SMB) Shares > editar compartilhamento > Advanced Options** e marque **`Export Recycle Bin`** (evite habilitar em pastas temporárias de downloads ou gravação contínua de câmeras CFTV, pois enchem o disco sem necessidade!).
* **OpenMediaVault (OMV):** em **Services > SMB/CIFS > Shares > editar compartilhamento**, marque **`Enable recycle bin`** e defina uma política de limpeza automática (ex.: apagar itens mais antigos que `14` ou `30` dias).
* **Synology DSM:** em **Painel de Controle > Pasta Compartilhada > Editar**, marque **`Ativar Lixeira`** e marque **`Restringir acesso apenas a administradores`** para pastas críticas, depois crie uma tarefa agendada no Agendador de Tarefas para esvaziar itens com mais de 30 dias.

**Cuidado clássico que enche o NAS de surpresa:** se você ativar a Lixeira de Rede e **não agendar uma limpeza automática** (por exemplo, apagar tudo que está na lixeira há mais de 30 dias), filmes de 20 GB apagados continuam ocupando espaço para sempre até o NAS bater 100% cheio e travar gravações!

## Camada 2: Snapshots ZFS / Btrfs (a verdadeira máquina do tempo)

Se você usa **TrueNAS (ZFS)**, **Synology (Btrfs)** ou **OpenMediaVault com ZFS/Btrfs** (veja nosso comparativo [Unraid, TrueNAS ou OpenMediaVault para NAS caseiro](/pt/unraid-truenas-ou-openmediavault-comparativo-honesto-para-nas-caseiro) e o guia [ZFS para iniciantes: snapshots, scrub e por que protege dados](/pt/zfs-para-iniciantes-snapshots-scrub-e-por-que-ele-protege-dados)), os snapshots são o recurso mais poderoso que você pode ativar.

Um snapshot **não duplica seus arquivos**: ele congela apenas os ponteiros dos blocos de dados naquele instante e consome espaço somente para o que foi alterado ou apagado depois!

### Política equilibrada de retenção para uso doméstico

Configure duas ou três tarefas automáticas de snapshot por dataset importante (`Fotos`, `Documentos`, `Trabalho`):

1. **Snapshots horários:** a cada 1 hora durante o horário comercial/uso ativo, mantendo os últimos **24 snapshots** (cobre erros imediatos do dia).
2. **Snapshots diários:** 1 vez por dia à noite, mantendo os últimos **14 a 30 dias** (cobre erros descobertos semanas depois).
3. **Snapshots semanais:** 1 vez por semana, mantendo as últimas **8 semanas**.

### Como restaurar um arquivo em 30 segundos (dois jeitos fáceis)

**Jeito 1: Pelo Windows Explorer ("Versões Anteriores" / Shadow Copies)**
No TrueNAS (quando `Enable Shadow Copies` está ativado no compartilhamento SMB com snapshots ZFS agendados), basta clicar com o **botão direito** na pasta onde o arquivo estava -> **Propriedades > Versões Anteriores**, escolher a data/hora anterior ao erro, clicar em **Abrir** e copiar o arquivo de volta!

**Jeito 2: Pela pasta oculta `.zfs/snapshot` ou terminal (sem reverter o dataset inteiro!)**
Nunca use `zfs rollback` apressadamente se você só quer recuperar **um único arquivo ou pasta**, porque o `rollback` apaga tudo o que foi criado no dataset inteiro depois daquela data! Em vez disso, copie apenas o arquivo desejado de dentro do snapshot somente leitura:

```bash
# Lista snapshots disponiveis do dataset de documentos
zfs list -t snapshot pool/documentos

# Copia apenas o arquivo ou pasta desejada de volta (sem afetar nada do restante!)
cp -a /mnt/pool/documentos/.zfs/snapshot/auto-2026-04-21_22-00/Imposto_Renda_2026.pdf \
      /mnt/pool/documentos/Imposto_Renda_2026_RECUPERADO.pdf
```

Esse comando é 100% seguro, não destrói nenhum arquivo criado hoje e funciona em segundos mesmo para pastas de dezenas de gigabytes!

## Camada 3: Versionamento de aplicativos (Nextcloud, Syncthing e Paperless)

Quando você edita o mesmo documento 10 vezes no mesmo dia sincronizado no notebook, os snapshots de hora em hora podem não capturar uma alteração feita há 15 minutos. Ative o versionamento nativo nos apps que rodam no NAS:

* **Nextcloud:** o app nativo *Versions* guarda automaticamente revisões anteriores de cada arquivo salvo e permite restaurar com 1 clique na aba **Versões** do navegador (confira [Nextcloud em casa](/pt/nextcloud-em-casa-nuvem-propria-para-arquivos-fotos-e-calendario)).
* **Syncthing:** em cada pasta compartilhada, ative **Staggered File Versioning** (Versionamento Escalonado), que mantém automaticamente cópias de arquivos modificados ou apagados por outros dispositivos sincronizados.
* **Paperless-ngx / Immich:** ambos possuem lixeira interna com período de retenção antes da exclusão definitiva dos arquivos originais.

## O que fazer em uma emergência se você apagou arquivos SEM lixeira nem snapshot

Se o acidente já aconteceu hoje e o NAS ainda não tinha lixeira SMB nem snapshots ativados, aja com cabeça fria:

1. **PARE TODAS AS GRAVAÇÕES IMEDIATAMENTE:** desconecte os compartilhamentos SMB, pare downloads (qBittorrent/arr) e pare gravações de câmeras. Qualquer novo megabyte escrito pode sobrescrever os blocos onde seu arquivo apagado ainda estava fisicamente intacto!
2. **Verifique se existe cópia em outro dispositivo:** celular com sincronização de fotos, notebook com cache offline do Nextcloud/OneDrive, e-mail enviado ou seu [backup de fotos da família à prova de desastres](/pt/backup-de-fotos-da-familia-a-prova-de-ransomware-e-de-celular-quebrado).
3. **Verifique se o disco usa ext4/XFS simples ou ZFS/RAID:**
   * Em disco único `ext4` (ex.: OpenMediaVault simples), desligue o volume (ou monte como somente leitura `ro`) e clone o disco inteiro bit a bit com `ddrescue` antes de tentar ferramentas como `extundelete`, `TestDisk` ou `PhotoRec` **na cópia**, jamais no disco original!
   * Em pools **ZFS** (Copy-on-Write) ou **RAID5/RAID6** sem snapshots, a recuperação forense após exclusão lógica é tecnicamente muito complexa e frequentemente exige empresa especializada em recuperação de dados se o arquivo for insubstituível (e **nunca** rode `fsck` nem reconstrua o array antes de clonar!).
4. **Assim que resolver o susto:** configure imediatamente Lixeira SMB + Snapshots automáticos + [backup 3-2-1 no homelab](/pt/backup-3-2-1-no-homelab-a-regra-que-evita-perder-tudo-de-uma-vez) e faça um teste real apagando e restaurando um arquivo `teste.txt`!

## Checklist de blindagem contra exclusão acidental no NAS

* [ ] Lixeira de Rede SMB ativada nos compartilhamentos de `Documentos`, `Fotos` e `Familia` (com limpeza automática de 30 dias).
* [ ] Snapshots ZFS ou Btrfs agendados (horário + diário + semanal) com acesso somente leitura para usuários comuns.
* [ ] Teste prático realizado: criei um arquivo `teste-recuperacao.txt`, apaguei pelo PC e consegui restaurar tanto pela lixeira quanto por snapshot!
* [ ] Excluí datasets temporários (`Downloads`, `CFTV`, `Cache`) dos snapshots longos para não estourar o espaço do pool.
* [ ] Mantive monitoramento de saúde física dos discos ativo (veja [SMART do disco rígido: os sinais de que o HD vai morrer](/pt/smart-do-disco-rigido-os-sinais-de-que-o-hd-vai-morrer)).

## Perguntas frequentes (FAQ)

### Snapshots ZFS deixam o NAS mais lento ou dobram o espaço ocupado?

Não. Criar um snapshot ZFS é praticamente instantâneo (milissegundos) e ocupa **zero bytes extras** no momento da criação. Ele só passa a consumir espaço proporcional aos arquivos que são **modificados ou apagados** depois do snapshot. Se uma pasta de fotos quase nunca muda, 30 snapshots diários consomem apenas alguns megabytes!

### Por que o espaço em disco do meu NAS não diminuiu depois que apaguei 500 GB de vídeos?

Duas causas clássicas: (1) os 500 GB ainda estão dentro da **Lixeira de Rede (`#recycle`)** esperando expirar, ou (2) existe um **snapshot ZFS/Btrfs** mantendo referência àqueles blocos antigos até o snapshot expirar pela política de retenção! Por isso nunca crie snapshots longos em pastas de mídia descartável ou downloads temporários.

### Um ransomware no meu PC Windows consegue apagar os snapshots do TrueNAS ou Synology?

Não, desde que o usuário usado para montar a pasta SMB no Windows **não seja administrador do painel do NAS** (e que a senha do painel web/SSH do NAS não esteja salva em texto aberto no PC!). O ransomware consegue criptografar os arquivos atuais da pasta SMB, mas os snapshots ZFS/Btrfs anteriores continuam íntegros e somente leitura no servidor, permitindo restaurar tudo limpo após formatar o PC infectado.

### Se eu usar `zfs rollback`, perco os arquivos que criei hoje?

Sim! O comando `zfs rollback` devolve o dataset inteiro exatamente ao estado daquele snapshot, descartando todas as alterações feitas depois dele. Para recuperar apenas arquivos ou pastas específicas sem perder trabalho recente, **sempre copie os arquivos de dentro de `.zfs/snapshot/...`** (ou via "Versões Anteriores" no Windows) em vez de fazer rollback completo.

## Fontes

* [TrueNAS Official Documentation: Periodic Snapshot Tasks, Shadow Copies and SMB Recycle Bin](https://www.truenas.com/docs/scale/scaletutorials/dataprotection/snapshots/) (iXsystems / TrueNAS)
* [OpenZFS Official Documentation: Snapshots, Rollback and Read-Only Recovery](https://openzfs.github.io/openzfs-docs/) (OpenZFS Project)
* [Samba Official Documentation: vfs_recycle and vfs_shadow_copy2 Modules](https://www.samba.org/samba/docs/current/man-html/vfs_recycle.8.html) (Samba Team)
* [Synology Knowledge Center: Snapshot Replication and Recycle Bin Retention Best Practices](https://kb.synology.com/) (Synology)
