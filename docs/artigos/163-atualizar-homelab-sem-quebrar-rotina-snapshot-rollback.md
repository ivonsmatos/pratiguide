# Atualizar o homelab sem quebrar tudo: rotina, snapshot e rollback

**Resposta direta:** Atualizar um homelab sem perder a noite nem derrubar a casa inteira depende de abandonar o hábito perigoso de usar tags `:latest` em atualização cega e adotar uma rotina mensal em quatro passos: fixar versões principais nos containers (pinning), tirar snapshot da VM ou do dataset ZFS antes de tocar em qualquer pacote, atualizar em camadas separadas (primeiro serviços não críticos, depois apps da família e por último o hipervisor/kernel) e testar o caminho de rollback antes de precisar dele. Em menos de 20 minutos por mês você mantém correções de segurança em dia sem quebrar bancos de dados nem acordar sem internet.

## Pontos-chave

1. Evite auto-update cego (como Watchtower atualizando tudo automaticamente de madrugada) em serviços que usam banco de dados (Immich, Nextcloud, Paperless-ngx, Vaultwarden): uma mudança de versão principal pode quebrar o schema do banco sem aviso.
2. Snapshot (no Proxmox VE ou OpenZFS) não substitui backup externo, mas é a melhor rede de segurança para atualizações porque desfaz um upgrade quebrado em 30 segundos.
3. Atualize sempre em ordem de impacto: primeiro ferramentas auxiliares (Uptime Kuma, Homepage), depois serviços da família (Immich, Jellyfin, Nextcloud), depois rede/DNS (Pi-hole/AdGuard, Tailscale) e por último o sistema base (Proxmox/TrueNAS).
4. Nunca atualize tudo ao mesmo tempo nem na sexta-feira à noite antes de viajar: escolha uma janela de 45 minutos em um dia tranquilo com acesso físico à máquina.
5. Guarde seu `compose.yaml` em controle de versão (Git local ou privado) com tags de versão explícitas (ex.: `v1.124.2` em vez de `latest`) para conseguir reverter uma imagem com uma única linha editada.

## Por que tanta gente quebra o homelab na hora de atualizar

Quem mantém um servidor em casa costuma oscilar entre dois extremos igualmente perigosos:

* **O extremo da pressa (tudo no `:latest` + atualização automática às 3h da manhã):** um belo dia o Immich ou o PostgreSQL salta de versão principal, muda uma variável de ambiente obrigatória, o container entra em loop infinito de reinicialização e o backup de fotos da família para silenciosamente por três semanas.
* **O extremo do medo ("time que está ganhando não se mexe"):** o servidor fica 18 meses sem atualizar Linux, Docker nem apps expostos. Quando finalmente surge uma vulnerabilidade séria ou um app no celular para de falar com o servidor antigo, você precisa saltar 12 versões de banco de dados de uma vez e enfrenta migrações dolorosas.

O caminho maduro é tedioso e previsível: **uma janela mensal curta (por exemplo, primeiro sábado ou domingo de manhã) com snapshot prévio e plano de volta testado**. Se você também roda automação residencial, combine esta rotina com o guia específico de [atualizar o Home Assistant sem medo](/pt/atualizar-o-home-assistant-sem-medo-backup-changelog-e-janela-de).

## A pirâmide de risco: o que pode atualizar rápido e o que exige freio

Nem todo serviço do homelab tem o mesmo risco de quebrar. Classifique suas máquinas e containers em três grupos:

| Grupo de risco | Exemplos no homelab | Pode automatizar update? | Cuidado obrigatório antes de atualizar |
| --- | --- | --- | --- |
| **Grupo 1: Baixo risco (stateless / sem banco complexo)** | Homepage, Stirling PDF, Uptime Kuma, Caddy, Nginx Proxy Manager | Sim (ou aviso via Diun/WhatsUpDocker + clique rápido) | Conferir se não houve mudança de sintaxe no arquivo de configuração |
| **Grupo 2: Alto impacto (banco de dados ou uso diário da família)** | Immich, Nextcloud, Vaultwarden, Paperless-ngx, Jellyfin, Home Assistant | **Não.** Apenas **notificação** de nova versão + update manual | Ler *Release Notes* (*Breaking Changes*), fixar tag de versão e tirar snapshot/dump do banco antes |
| **Grupo 3: Infraestrutura crítica (rede, DNS, hipervisor, storage)** | Pi-hole/AdGuard Home, Tailscale/WireGuard, Proxmox VE, TrueNAS SCALE, OpenMediaVault | **Não** (exceto patches de segurança menores se bem controlados) | Ter acesso físico à máquina, garantir DNS reserva e atualizar um host/camada por vez |

## Pinning de versões no Docker Compose: sua primeira defesa

O hábito mais barato que salva horas de dor de cabeça em [Docker para iniciantes e produção caseira](/pt/docker-para-iniciantes-seu-primeiro-container-em-30-minutos) é trocar `image: ghcr.io/immich-app/immich-server:release` ou `:latest` por uma versão exata (e principalmente **nunca** deixar `postgres:latest`, porque o PostgreSQL não migra arquivos de dados automaticamente entre versões maiores como 15 -> 16 -> 17!).

```yaml
services:
  db:
    image: postgres:16.6-alpine
  app:
    image: ghcr.io/exemplo/servico:v2.4.1
```

Para não perder a praticidade de saber quando saiu versão nova (inclusive correções de segurança), use um **notificador passivo** como **Diun** ou **WUD (What's Up Docker)** configurado apenas para **avisar no Telegram/e-mail** quando houver nova imagem, em vez de sair reiniciando containers sozinho.

## Snapshot antes do update: 30 segundos que compram paz de espírito

Antes de clicar em atualizar ou rodar `docker compose pull && docker compose up -d`, crie um ponto de retorno instantâneo. Lembre apenas que snapshot vive no mesmo disco do servidor e **não substitui** o [backup 3-2-1 no homelab](/pt/backup-3-2-1-no-homelab-a-regra-que-evita-perder-tudo-de-uma-vez).

### 1. Se você usa Proxmox VE (VMs e Containers LXC)

Abra a VM ou LXC no painel do Proxmox -> aba **Snapshots** -> **Take Snapshot** -> dê um nome claro com a data (ex.: `pre-update-2026-01`). Se a VM tiver banco de dados ativo (PostgreSQL/MariaDB), desmarque "Include RAM" apenas se puder dar um *shutdown* limpo rápido antes do snapshot, ou faça também um `pg_dump` rápido do banco dentro da VM. Veja os fundamentos em [Proxmox VE passo a passo](/pt/proxmox-ve-passo-a-passo-virtualizacao-gratuita-em-casa).

### 2. Se você usa OpenZFS (TrueNAS SCALE ou servidor Linux com ZFS)

Um snapshot ZFS é instantâneo e ocupa quase zero espaço até os dados mudarem (entenda como funciona em [ZFS para iniciantes](/pt/zfs-para-iniciantes-snapshots-scrub-e-por-que-ele-protege-dados)):

```bash
zfs snapshot tank/docker-data@pre-update-2026-01
```

Se a atualização corromper o banco ou os arquivos de configuração do container, basta parar o container e voltar o dataset inteiro em 2 segundos:

```bash
zfs rollback tank/docker-data@pre-update-2026-01
```

### 3. Se você usa Linux puro (ext4) sem ZFS nem Proxmox

Faça uma cópia rápida do diretório de volumes/dados e do dump SQL antes do `docker compose pull`:

```bash
docker compose exec db pg_dumpall -U postgres > /backups/pre-update-db.sql
cp -a compose.yaml .env /backups/pre-update-config/
```

## A rotina mensal de 20 minutos (passo a passo sem sustos)

1. **Verifique espaço livre em disco e saúde S.M.A.R.T.:** nunca rode atualização de kernel ou banco de dados com a partição raiz (`/`) acima de 85% de uso (um disco cheio no meio do `apt upgrade` pode quebrar o `initramfs` e impedir o boot!). Confira [S.M.A.R.T. do disco rígido](/pt/smart-do-disco-rigido-os-sinais-de-que-o-hd-vai-morrer).
2. **Leia apenas os destaques de Breaking Changes dos apps do Grupo 2:** 2 minutos na aba *Releases* do GitHub do Immich, Vaultwarden ou Nextcloud evitam 90% dos erros de variável renomeada.
3. **Tire o snapshot (Proxmox/ZFS) ou dump de banco.**
4. **Atualize um stack Docker por vez:** baixe a nova versão (`docker compose pull`), suba (`docker compose up -d`) e acompanhe os logs por 60 segundos (`docker compose logs -f --tail=100`) confirmando que o serviço abriu no navegador sem erros repetidos.
5. **Atualize o sistema operacional do host por último:** rode `apt update && apt upgrade` (ou atualize pela interface oficial do Proxmox/TrueNAS), confira se houve atualização de kernel pedindo reinício (`reboot`) e acompanhe o retorno de todos os serviços no Uptime Kuma.
6. **Limpe snapshots temporários depois de 3 a 7 dias:** não deixe dezenas de snapshots pré-update acumulados por meses no Proxmox ou ZFS, porque eles vão segurando blocos antigos e enchendo o SSD silenciosamente.

## Como fazer rollback limpo quando uma atualização quebra

Se um container entrou em erro ou o painel não abriu depois do update, não entre em modo "tentar 15 comandos aleatórios de fórum" piorando o estrago:

* **Se foi só um container sem migração de banco:** volte a tag antiga no `compose.yaml` e rode `docker compose up -d`. Em 15 segundos voltou ao ar.
* **Se o container alterou o esquema do banco de dados:** pare o stack (`docker compose down`), restaure o snapshot do Proxmox/ZFS (ou o `.sql` salvo 5 minutos antes) e suba a versão anterior da imagem. **Nunca tente subir uma versão antiga do aplicativo apontando para um banco já migrado para a versão nova.**
* **Se o kernel Linux novo impediu o servidor de dar boot:** conecte um monitor/teclado (ou acesso KVM), selecione o **kernel anterior** no menu do GRUB/systemd-boot na inicialização, suba o sistema normalmente e investigue o driver problemático com calma.

## Perguntas frequentes (FAQ)

### Vale a pena usar Watchtower para atualizar containers automaticamente?

Só vale a pena em modo **somente monitoramento** (`WATCHTOWER_MONITOR_ONLY=true`) ou restrito explicitamente por rótulo (`--label-enable`) a serviços super simples sem banco de dados. Deixar o Watchtower atualizando automaticamente todo o seu servidor (incluindo banco PostgreSQL, Nextcloud e Immich) é a causa número 1 de quebra inesperada em homelabs caseiros.

### Posso pular várias versões de um aplicativo Docker de uma vez?

Em aplicativos simples sem banco de dados, geralmente sim. Já em aplicativos com banco complexo como **Nextcloud** (que proíbe pular versões maiores: você precisa ir de 28 -> 29 -> 30 uma por uma!) ou **Immich**, sempre leia o guia de upgrade oficial. Pular versões principais sem seguir o caminho de migração suportado costuma corromper o banco.

### Devo reiniciar o servidor depois de toda atualização do Linux?

Não precisa reiniciar para atualizações de aplicativos comuns ou containers Docker. Só é necessário reiniciar o host quando há atualização do **kernel Linux**, microcódigo de CPU ou `systemd`/`glibc`. No Debian/Ubuntu, o pacote `needrestart` avisa exatamente quais serviços precisam reiniciar e se há kernel novo aguardando reboot.

### E se eu precisar atualizar o homelab estando longe de casa?

Regra de sobrevivência: **evite atualizar kernel, firewall, DNS ou VPN remotamente** a menos que exista uma brecha de segurança crítica exposta à internet. Se você precisar atualizar algum container secundário à distância, garanta primeiro que você tem um acesso alternativo (por exemplo, Tailscale rodando em um segundo nó como um Raspberry Pi) para não cortar o galho em que está sentado.

## Fontes

* [Proxmox VE Documentation: Snapshots, Backup and System Upgrade](https://pve.proxmox.com/pve-docs/chapter-pve-upgrade.html) (Proxmox Server Solutions)
* [OpenZFS Documentation: Working with ZFS Snapshots and Rollbacks](https://openzfs.github.io/openzfs-docs/man/master/8/zfs-rollback.8.html) (OpenZFS)
* [Docker Documentation: Compose File Specification and Image Tag Best Practices](https://docs.docker.com/compose/) (Docker Inc.)
* [PostgreSQL Documentation: Upgrading a PostgreSQL Cluster](https://www.postgresql.org/docs/current/upgrading.html) (PostgreSQL Global Development Group)
