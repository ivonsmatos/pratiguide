# Backup do Home Assistant: restaure toda a automação em um PC novo

**Resposta direta:** Você nunca deve guardar os backups do Home Assistant apenas dentro do próprio SSD/microSD onde ele roda, porque se o disco queimar você perde o sistema e o backup no mesmo segundo. Desde o **Home Assistant 2025.1+**, o sistema traz **backup automático criptografado nativo** com envio direto para fora da máquina (seu NAS local via SMB/NFS, Google Drive, OneDrive ou Nabu Casa). Configurando o backup semanal automático, salvando a **Chave de Emergência (Emergency Kit)** no seu gerenciador de senhas e testando a restauração no onboarding de um novo mini PC, você recupera 100% das automações, painéis, Add-ons e dispositivos Zigbee em menos de 20 minutos.

## O essencial em quatro pontos

1. **Backup só no disco local NÃO é backup:** sempre envie uma cópia automática para um segundo local (seu NAS/homelab local via SMB/NFS e/ou nuvem criptografada como Google Drive ou OneDrive), aplicando a regra 3-2-1 à sua casa inteligente.
2. **Guarde o Emergency Kit (Chave de Criptografia) fora do Home Assistant:** os backups automáticos modernos do Home Assistant são criptografados de ponta a ponta (AES-128); sem essa chave de recuperação guardada no seu [gerenciador de senhas](/pt/gerenciador-de-senhas-para-a-familia-comece-sem-travar-ninguem) ou impressa em papel, o arquivo `.tar` de backup não pode ser aberto em um PC novo!
3. **Sua rede Zigbee (30 ou 80 sensores) volta intacta sem precisar reparear nada:** ao plugar o mesmo coordenador USB Zigbee no PC novo e restaurar o backup (que inclui os dados do **Zigbee2MQTT** ou **ZHA**), todos os sensores e interruptores reconectam automaticamente!
4. **Restauração é simples e ocorre na própria tela de boas-vindas:** ao instalar o [Home Assistant OS em um mini PC novo](/pt/home-assistant-server-em-mini-pc-instalacao-local-do-zero), basta clicar em **"Restaurar a partir de backup"** logo na primeira tela e subir o arquivo `.tar`.

## O que o backup completo do Home Assistant realmente salva (e o que fica de fora)

Quem já investiu horas configurando [rotinas de bom dia e boa noite locais](/pt/rotina-de-bom-dia-e-boa-noite-100-local-sem-assistente-de-voz-na-nuvem), [modo férias](/pt/modo-ferias-simule-presenca-com-luzes-sons-e-rotinas-variaveis) e [dashboard no tablet de parede](/pt/dashboard-da-casa-no-tablet-painel-simples-para-a-familia-inteira-usar) não pode correr o risco de perder tudo por um SSD queimado ou uma atualização problemática.

Um **Backup Completo (Full Backup)** do Home Assistant OS inclui automaticamente:

- **Configurações centrais (`configuration.yaml`, automações, scripts, cenas e ajudantes/helpers).**
- **Todos os painéis (Dashboards), usuários, áreas, apelidos de voz (Assist) e integrações.**
- **Banco de dados de histórico (`home-assistant_v2.db`)** (opcionalmente excluível se estiver gigante, mas recomendado incluir para manter estatísticas de energia!).
- **Todos os Add-ons e seus dados internos:** Zigbee2MQTT (incluindo pareamentos e nomes de sensores!), Mosquitto MQTT, ESPHome (arquivos YAML dos seus dispositivos), Tailscale, Whisper e Piper.
- **Pasta `media/` e `share/`** (áudios locais, notificações e arquivos auxiliares), caso marcados na seleção.

**O que NÃO vai dentro do arquivo de backup** (e vale anotar em 3 linhas no seu caderno técnico):

- **Reserva de IP fixo no seu roteador:** ao trocar o mini PC por um novo (que tem endereço MAC diferente na placa de rede!), você precisa atualizar a reserva DHCP no roteador para entregar o mesmo IP local antigo (ex.: `192.168.1.50`) à máquina nova!
- **A porta USB física do coordenador Zigbee/Thread:** ao mudar de placa-mãe ou VM no Proxmox, o caminho `/dev/serial/by-id/...` normalmente é preservado, mas confira se o dongle foi repassado corretamente para o Add-on.

## Onde guardar os backups do Home Assistant (comparativo)

| Destino do backup | Custo | Velocidade para restaurar | Segurança (Criptografia) | Recomendação prática |
| :--- | :--- | :--- | :--- | :--- |
| **NAS local / Compartilhamento SMB ou NFS** (TrueNAS, OMV, PC da casa) | R$ 0 | **Máxima** (rede local Gigabit) | Criptografia nativa do HA | **Cópia obrigatória #1** (rápida, 100% local e sem depender de internet) |
| **Google Drive / OneDrive (integração nativa do HA)** | R$ 0 (usa espaço gratuito da conta) | Alta (download em poucos minutos) | Criptografia nativa do HA (Google/Microsoft não leem suas senhas!) | **Cópia obrigatória #2 (off-site)** protege mesmo se a casa sofrer raio, roubo ou incêndio |
| **Nabu Casa (Home Assistant Cloud)** | Pago (assinatura mensal) | Alta | Criptografado | Conveniente para quem já assina o Nabu Casa para apoiar o projeto |
| **Snapshots de VM no Proxmox VE** (para quem roda HAOS em VM) | R$ 0 | **Instantânea (10 segundos!)** | Conforme destino do PBS | Excelente camada extra antes de grandes atualizações, mas **mantenha também o backup nativo `.tar` do HA** para poder migrar facilmente para qualquer hardware |

## Passo a passo: configurando backup automático à prova de falhas

### Passo 1: Cadastre seu destino externo (NAS local e/ou nuvem)

1. Para salvar no seu **NAS local**: vá em **Configurações > Sistema > Armazenamento > Adicionar armazenamento de rede**, escolha uso **Backup**, informe o IP do NAS, protocolo **SMB/CIFS** ou **NFS**, pasta (ex.: `ha-backups`) e credenciais dedicadas.
2. Para salvar no **Google Drive** ou **OneDrive**: vá em **Configurações > Dispositivos e Serviços > Adicionar Integração**, procure por **Google Drive** ou **OneDrive** e autentique sua conta.

### Passo 2: Ative o backup automático e salve o Emergency Kit

1. Vá em **Configurações > Sistema > Backups > Configurar backup automático**.
2. **Baixe e guarde imediatamente o arquivo `Emergency Kit` (.txt)** com a sua chave de criptografia! Salve essa chave dentro de uma nota segura no seu [gerenciador de senhas](/pt/gerenciador-de-senhas-para-a-familia-comece-sem-travar-ninguem) (e imprima uma via na pasta de documentos de casa). **Sem essa chave, o backup criptografado não abre!**
3. Defina o agendamento recomendado:
   - **Frequência:** **Diário** (ex.: 04h30 da manhã) ou **Semanal** se você quase nunca altera automações.
   - **Retenção:** manter os **últimos 7 a 14 backups** (apaga os antigos automaticamente para não lotar o SSD nem o Google Drive!).
   - **Conteúdo:** **Configurações + Histórico + Todos os Add-ons** (desmarque apenas pastas gigantes de gravação de câmeras/Frigate, que devem ir direto para o NAS!).
   - **Locais de destino:** marque **Este sistema** + **NAS local** + **Google Drive / OneDrive**.

### Passo 3: Confirme o primeiro backup e verifique o tamanho do arquivo

Clique em **Fazer backup agora** e aguarde concluir. Confira no seu NAS ou Google Drive se o arquivo `.tar` apareceu lá com tamanho saudável (normalmente entre **80 MB e 800 MB**, dependendo do tamanho do banco de histórico e dos Add-ons). Se o arquivo passar de 3 GB a 5 GB, verifique se alguma câmera ou gravação de mídia não entrou por engano na pasta `media/` ou se o banco `recorder` está guardando dados excessivos sem necessidade.

## Passo a passo: como restaurar toda a sua automação em um PC novo (migração limpa)

Seja porque o cartão SD do Raspberry Pi antigo morreu, seja porque você comprou um mini PC novo mais rápido, a migração leva menos de 20 minutos nesta ordem exata:

### Passo 1: Faça um backup manual fresquinho na máquina antiga (se ela ainda estiver viva)

Em **Configurações > Sistema > Backups**, clique em **Fazer backup agora**, baixe o arquivo `.tar` mais recente para o seu notebook e **desligue completamente a máquina antiga** (para evitar dois servidores tentando falar com os mesmos dispositivos na rede!).

### Passo 2: Instale o Home Assistant OS limpo no PC novo e plugue o dongle Zigbee

Siga [Home Assistant Server em mini PC: instalação local do zero](/pt/home-assistant-server-em-mini-pc-instalacao-local-do-zero) para gravar o HAOS no SSD novo. Antes de ligar o PC novo na rede, **conecte o cabo extensor USB com o seu coordenador Zigbee** (o mesmo usado na máquina antiga!) e atualize a **reserva de IP fixo no roteador** para o endereço MAC do mini PC novo receber exatamente o mesmo IP antigo.

### Passo 3: Restaure o backup na primeira tela de onboarding

1. Acesse `http://homeassistant.local:8123` (ou o IP local do PC novo) pelo navegador.
2. **Não crie um usuário novo do zero!** Logo na tela inicial de boas-vindas, clique em **"Restaurar a partir de backup" (Restore from backup)**.
3. Envie o arquivo `.tar` baixado (ou conecte o destino na nuvem), cole a **chave de criptografia do seu Emergency Kit** e selecione **Restaurar tudo (Full restore)**.
4. **Tenha paciência:** a restauração completa + download automático de todos os Add-ons leva de **5 a 20 minutos** (a página parece parada em alguns momentos enquanto baixa o Zigbee2MQTT, ESPHome e Whisper; não reinicie o mini PC no meio!).

### Passo 4: Valide os 4 pontos críticos após a tela de login voltar

Assim que a tela de login tradicional reaparecer com seu usuário antigo:

1. **Zigbee2MQTT / ZHA:** confira se o coordenador USB foi reconhecido (em **Configurações do Add-on Zigbee2MQTT**, valide o caminho `/dev/serial/by-id/...` da porta serial) e teste acender 2 lâmpadas e abrir 1 sensor de porta.
2. **IP local e aplicativo do celular:** confirme que o app do Home Assistant no seu celular e o [tablet de parede](/pt/dashboard-da-casa-no-tablet-painel-simples-para-a-familia-inteira-usar) conectaram automaticamente sem precisar reconfigurar nada.
3. **Add-ons de rede/acesso remoto:** abra o log do Tailscale / Mosquitto / ESPHome confirmando que iniciaram sem erros.
4. **Backup automático na máquina nova:** confirme que o destino SMB/Google Drive continua ativo no novo hardware.

## Perguntas frequentes

### Se o meu dongle USB Zigbee queimar junto com o mini PC, perco todos os pareamentos?

No **Zigbee2MQTT** e no **ZHA**, os dados da rede Zigbee (chaves de criptografia, PAN ID e tabela de dispositivos) são salvos dentro do backup do Home Assistant (`coordinator_backup.json`). Ao comprar um coordenador novo compatível (com chipset Texas Instruments CC2652 ou Silicon Labs EFR32 moderno), o ZHA/Zigbee2MQTT consegue **restaurar o backup da rede no novo coordenador**, reconectando a maioria dos dispositivos sem precisar subir em escada para resetar interruptor por interruptor!

### E se eu esquecer ou perder a chave do Emergency Kit de um backup criptografado?

Infelizmente, **não existe porta dos fundos para quebrar a criptografia AES-128** do backup. Se o Home Assistant ainda estiver funcionando, basta ir em **Configurações > Sistema > Backups** e baixar novamente o Emergency Kit (ou gerar uma nova chave para os próximos backups). Por isso, guarde a chave **hoje** no gerenciador de senhas e em papel!

### Posso restaurar um backup feito em Raspberry Pi (ARM) diretamente em um mini PC (x86-64)?

**Sim, 100% compatível!** Essa é uma das melhores migrações da automação residencial. O backup `.tar` guarda configurações, automações, banco de dados e parâmetros dos Add-ons; ao restaurar no mini PC x86-64, o Home Assistant baixa automaticamente as imagens x86-64 equivalentes de cada Add-on mantendo todos os seus dados intactos.

### Fazer backup automático toda madrugada desgasta o SSD do mini PC?

Em um SSD SATA ou NVMe real (que suporta centenas de terabytes gravados, medida chamada TBW), gravar 200 MB por dia representa apenas ~73 GB por ano (menos de 0,1% da vida útil do SSD!). O desgaste só era preocupante em cartões microSD baratos de Raspberry Pi.

### Como testar se meu backup funciona sem derrubar a casa inteligente?

Você pode subir uma máquina virtual temporária do Home Assistant OS (no VirtualBox do seu PC ou no Proxmox, **sem** conectar o dongle Zigbee e em outro IP) e testar restaurar o último arquivo `.tar` com a sua chave do Emergency Kit. Em 10 minutos você valida na prática que o backup abre limpo, tem todas as automações e a chave está correta!

## Fontes consultadas

- [Home Assistant Official Documentation: Backups, Encryption and Restoration](https://www.home-assistant.io/common-tasks/os/#backups)
- [Home Assistant Release Notes (2025.1+): Automated Encrypted Backups and Cloud/Network Locations](https://www.home-assistant.io/blog/)
- [Zigbee2MQTT Official Documentation: Backup and Coordinator Migration](https://www.zigbee2mqtt.io/)

## Próximo passo

Aplique a mesma tranquilidade de restauração no restante do seu servidor conferindo [Backup 3-2-1 no homelab: a regra que evita perder tudo de uma vez](/pt/backup-3-2-1-no-homelab-a-regra-que-evita-perder-tudo-de-uma-vez) e [Automações que sobrevivem à queda de energia](/pt/automacoes-que-sobrevivem-a-queda-de-energia-o-que-religar-e-em-que).
