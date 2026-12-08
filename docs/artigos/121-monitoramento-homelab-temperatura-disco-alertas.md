# Monitoramento do homelab: temperatura, disco e alertas antes da falha

**Resposta direta:** Você não precisa montar uma pilha corporativa pesada de Prometheus + Grafana para evitar perder dados no homelab. Três ferramentas leves que consomem menos de 250 MB de RAM juntas já cobrem 95% das falhas reais antes que virem desastre: **Scrutiny** (para ler dados **S.M.A.R.T.** de HDs/SSDs e prever falha de disco), **Uptime Kuma** (para avisar no celular se Immich, Home Assistant, Pi-hole ou o NAS caírem) e **Beszel** ou **Netdata** (para acompanhar temperatura da CPU, uso de RAM e espaço em disco enchendo), enviando alertas diretos por Telegram, ntfy ou e-mail.

## O essencial em quatro pontos

1. **Disco raramente morre sem dar sinais antes:** contadores S.M.A.R.T. como setores realocados (`Reallocated_Sector_Ct`), setores pendentes (`Current_Pending_Sector`) e temperatura constante acima de 50 °C avisam dias ou semanas antes de o HD travar de vez.
2. **Disco cheio trava silenciosamente banco de dados e backups:** configurar alerta automático quando qualquer partição atingir **80% de ocupação** evita que logs ou gravações de câmera derrubem o Proxmox, Docker ou Home Assistant de madrugada.
3. **Alerta útil é alerta raro e acionável:** se você recebe 30 notificações por dia de "CPU chegou a 75% por 10 segundos", passa a ignorar tudo; configure alertas apenas para eventos reais (serviço fora do ar por 2 min, erro S.M.A.R.T., temperatura crítica, espaço > 80% ou falha no backup).
4. **Monitorar sem backup não salva nada:** o alerta serve para comprar tempo e trocar a peça com calma, mas sua rede de segurança definitiva continua sendo [Backup 3-2-1 no homelab](/pt/backup-3-2-1-no-homelab-a-regra-que-evita-perder-tudo-de-uma-vez) e um [nobreak (UPS) bem dimensionado](/pt/nobreak-ups-para-homelab-como-dimensionar-e-desligar-com-seguranca).

## As 4 métricas que realmente importam no servidor caseiro

Quem sobe os primeiros serviços seguindo [O que é homelab e como começar do zero](/pt/o-que-e-homelab-e-como-comecar-do-zero-com-o-que-voce-ja-tem) e [Docker para iniciantes](/pt/docker-para-iniciantes-seu-primeiro-container-em-30-minutos) muitas vezes cai em dois extremos: ou não monitora absolutamente nada (só descobre que o backup parou há 3 meses quando o HD queima), ou gasta um fim de semana inteiro montando painéis gigantes cheios de gráficos que nunca mais abre.

Na prática doméstica, quase todas as panes evitáveis vêm de **quatro sinais objetivos**:

- **Saúde S.M.A.R.T. e Wear Level de discos (HD e SSD):** setores defeituosos em HDs mecânicos e desgaste percentual (`Percentage Used`) em SSDs NVMe/SATA (saiba onde cada disco faz sentido em [SSD ou HDD no NAS](/pt/ssd-ou-hdd-no-nas-onde-cada-um-rende-mais-e-onde-e-desperdicio)).
- **Espaço livre em disco (`/` e pool de dados):** servidores Linux travam feio quando a partição raiz chega a 100%, impedindo até o login administrativo ou a escrita do banco SQLite/PostgreSQL.
- **Temperatura de CPU e discos:** poeira acumulada na ventoinha do mini PC ou gabinete fechado dentro do armário eleva a temperatura de HDs acima de 50 °C (encurtando drasticamente a vida útil) e força estrangulamento térmico (throttling) da CPU acima de 85 °C.
- **Disponibilidade dos serviços e execução do backup:** saber em 2 minutos se o Pi-hole parou de responder DNS, se o Immich caiu ou se a rotina noturna de backup falhou.

## Comparativo: qual pilha de monitoramento leve escolher no homelab

| Ferramenta | O que faz melhor | Consumo médio de RAM | Facilidade de configurar | Quando escolher |
| :--- | :--- | :--- | :--- | :--- |
| **Uptime Kuma** | Monitora se sites, portas, containers Docker e certificados SSL estão no ar + envia alertas (Telegram, Discord, ntfy, e-mail) | ~80 a 140 MB | **Altíssima** (1 container Docker, 5 minutos) | **Obrigatória** em qualquer homelab para vigiar serviços e receber pings de conclusão de backup ("Push Monitor") |
| **Scrutiny** | Interface moderna sobre `smartctl` com histórico S.M.A.R.T., alertas preventivos e taxas de falha baseadas em dados reais da Backblaze | ~60 a 100 MB | Alta (1 container com acesso aos discos `/dev/sdX` e `/dev/nvmeX`) | **Obrigatória** em qualquer NAS ou servidor com 1 ou mais HDs/SSDs importantes |
| **Beszel** | Agente ultraleve em Go para monitorar CPU, RAM, disco, rede, temperatura e containers Docker de múltiplos servidores | **~15 a 35 MB** | **Altíssima** (substitui Grafana+Prometheus para 90% dos usuários) | Ideal para mini PCs econômicos e quem quer gráficos limpos + alertas sem dor de cabeça |
| **Netdata** | Diagnóstico em tempo real segundo a segundo de centenas de métricas do Linux | ~150 a 300 MB | Alta (instalação direta) | Ótima para investigar gargalos pontuais de CPU/IO, embora mais pesada que o Beszel |
| **Prometheus + Grafana** | Padrão corporativo com customização infinita e consultas PromQL | ~500 MB a 1,5 GB | Média/Alta (exige manter exporters e dashboards) | Só vale a pena se você gosta de estudar observabilidade profissional ou tem muitos nós |

## Sinais S.M.A.R.T. que exigem troca imediata do disco

O estudo contínuo de centenas de milhares de discos publicado pela **Backblaze** mostra que cinco atributos S.M.A.R.T. têm correlação fortíssima com falha iminente em HDs mecânicos. Se o **Scrutiny** (ou o painel nativo do **TrueNAS** / **Proxmox**) acusar valor bruto maior que zero e crescente em qualquer um destes, **faça backup extra agora e providencie a substituição do disco**:

- **SMART 5 (`Reallocated_Sector_Ct`):** setores ruins que o HD já precisou remapear para a área reserva. Um valor isolado estabilizado merece atenção; valores subindo toda semana indicam morte próxima.
- **SMART 187 (`Reported_Uncorrect`):** erros de leitura que nem a correção interna de ECC do disco conseguiu recuperar.
- **SMART 188 (`Command_Timeout`):** operações abortadas porque o disco travou e não respondeu a tempo (cheque também cabo SATA e fonte de energia!).
- **SMART 197 (`Current_Pending_Sector`):** setores instáveis aguardando remapeamento na próxima escrita.
- **SMART 198 (`Offline_Uncorrectable`):** setores corrompidos impossíveis de ler durante testes offline.

Em **SSDs NVMe e SATA**, observe principalmente `Media and Data Integrity Errors` (deve ser **zero**), `Available Spare` (espaço reserva caindo abaixo do limite) e `Temperature` (mantenha idealmente abaixo de 65 °C).

## Passo a passo: montando seu sistema de alertas em 20 minutos

### Passo 1: Escolha um canal de notificação que você realmente olha

Evite mandar alertas para um e-mail secundário que você só abre uma vez por mês. Os dois canais gratuitos mais práticos no homelab hoje são:

- **Bot do Telegram:** cria-se em 1 minuto falando com o `@BotFather`; chega instantaneamente no celular sem depender de servidor SMTP.
- **ntfy (`ntfy.sh` ou auto-hospedado):** envia notificações push limpas direto para o celular Android/iOS com uma única requisição HTTP (`curl`).

### Passo 2: Suba o Uptime Kuma e crie 4 monitores essenciais

Suba o container oficial `louislam/uptime-kuma` no seu Docker (ou em um segundo equipamento pequeno, como um Raspberry Pi ou outro nó, para avisar mesmo se o servidor principal desligar!). Configure:

1. **Monitores HTTP/TCP** para Home Assistant, Immich, Nextcloud, Jellyfin e Pi-hole (intervalo de 60 segundos, notificar apenas após 2 falhas seguidas para evitar falso positivo em reinicializações).
2. **Monitores do tipo Push (Heartbeat) para backups:** no final do seu script de backup diário (Restic, Borg ou Proxmox Backup), adicione um `curl` chamando a URL secreta do Uptime Kuma. Se o backup **não mandar o sinal em 26 horas**, o Uptime Kuma avisa você no celular! Isso elimina o pior bug da TI: descobrir que o backup falhou silenciosamente há 6 meses.

### Passo 3: Instale o Scrutiny (ou ative S.M.A.R.T. no TrueNAS/Proxmox)

- Se você usa [TrueNAS em PC antigo](/pt/truenas-em-pc-antigo-transforme-hardware-parado-em-servidor-de) ou [Proxmox VE](/pt/proxmox-ve-passo-a-passo-virtualizacao-gratuita-em-casa), o serviço `smartd` já vem embutido: basta agendar **teste S.M.A.R.T. curto (Short) semanal** e **teste longo (Long) mensal** e configurar o envio de alerta por e-mail/Telegram.
- Se usa Linux com Docker, suba o container `ghcr.io/analogj/scrutiny` mapeando os dispositivos de disco e conecte o webhook do Telegram/ntfy nas configurações de notificação.

### Passo 4: Suba o Beszel para temperatura, CPU, RAM e disco cheio

Com o **Beszel** (hub leve + agente em cada máquina Linux), defina apenas **três regras de alerta limpas**:

- **Espaço em disco > 80%** (aviso amarelo para limpar logs ou expandir volume com calma) e **> 90%** (urgente).
- **Temperatura da CPU > 82 °C por mais de 5 minutos** (sinal de ventoinha travada, poeira acumulada ou processo em loop).
- **Servidor offline por mais de 3 minutos** (queda de energia, travamento de kernel ou cabo de rede solto).

### Passo 5: Teste o alerta de propósito antes de confiar nele

Sistema de alerta nunca testado é igual a backup nunca restaurado: só ilusão. Desligue temporariamente um container de teste (ou clique em **Test Notification** no Uptime Kuma, Scrutiny e Beszel) e confirme que a mensagem apitou no seu celular em poucos segundos.

## Perguntas frequentes

### Qual é a temperatura segura para HDs, SSDs e CPU no homelab 24 horas?

Para **HDs mecânicos (3,5")**, a faixa ideal fica entre **30 °C e 42 °C**; acima de **45 °C a 50 °C** constantes vale melhorar a ventilação do gabinete. Para **SSDs NVMe**, trabalhar entre **40 °C e 60 °C** é normal (evite passar de 70 °C continuamente). Para **CPU de mini PC**, ficar entre **40 °C e 65 °C** em uso leve e picos até **80 °C** sob carga pesada é perfeitamente seguro.

### Se o meu servidor principal cair, como o Uptime Kuma vai me avisar se ele roda dentro do mesmo servidor?

Excelente pergunta! Para saber quando o servidor inteiro morreu (queda de luz ou travamento de placa-mãe), você tem duas opções gratuitas simples: rodar um monitor externo gratuito de ping/heartbeat (como **Healthchecks.io**, que avisa por e-mail/Telegram se seu homelab parar de enviar um sinal a cada 10 minutos sem precisar abrir porta nenhuma!) ou colocar o Uptime Kuma em um segundo aparelho pequeno separado.

### Rodar testes S.M.A.R.T. com frequência desgasta o HD ou SSD?

Não em intervalos sensatos. Um **teste curto semanal** (dura 2 minutos) e um **teste longo mensal** (lê a superfície do disco para encontrar setores silenciosos corrompidos antes que o RAID precise deles) trazem benefício enorme com desgaste desprezível. Em pools ZFS (TrueNAS), combine isso com o **Scrub mensal** automático.

### Posso acompanhar temperatura e disco direto no painel do Home Assistant?

Sim! O **Home Assistant** possui a integração nativa **System Monitor** (CPU, RAM, disco e temperatura da própria máquina) e integrações como **Glances**, **Proxmox VE** e **NUT (Network UPS Tools)** para exibir carga do nobreak, temperatura do servidor e enviar notificações push direto pelo app do Home Assistant.

### Devo monitorar cada container individualmente ou só os serviços críticos?

Foque primeiro nos **serviços que afetam a rotina da casa ou a segurança dos dados**: Home Assistant, Pi-hole/DNS, Immich/Nextcloud, Vaultwarden, NAS/ZFS e o coração dos backups. Quanto mais enxuta a lista de alertas, maior a chance de você agir na hora quando o celular apitar.

## Fontes consultadas

- [Backblaze Hard Drive Stats: What SMART Stats Tell Us About Hard Drives](https://www.backblaze.com/blog/what-smart-stats-indicate-hard-drive-failures/)
- [Scrutiny Official Repository and Documentation (SMART Monitoring)](https://github.com/AnalogJ/scrutiny)
- [Uptime Kuma Official Documentation (Self-Hosted Monitoring)](https://github.com/louislam/uptime-kuma)
- [Beszel Official Documentation (Lightweight Server Resource Monitoring)](https://beszel.dev/)

## Próximo passo

Combine o monitoramento preventivo com proteção física e recuperação testada conferindo [Nobreak (UPS) para homelab: como dimensionar e desligar com segurança](/pt/nobreak-ups-para-homelab-como-dimensionar-e-desligar-com-seguranca) e o nosso [Checklist de Segurança para Homelab](/pt/ferramentas/checklist-seguranca-homelab).
