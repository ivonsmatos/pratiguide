# Backup 3-2-1 no homelab: a regra que evita perder tudo de uma vez

**Resposta direta:** A regra de backup 3-2-1 determina manter **3 cópias** dos seus dados importantes (o original mais 2 backups), guardadas em **2 mídias ou dispositivos diferentes**, sendo pelo menos **1 cópia fora de casa** (off-site) e, idealmente, desconectada ou imutável contra ransomware. Um backup só existe de verdade depois que você testa restaurar um arquivo real a partir dele.

## O essencial em quatro pontos

1. Sincronização em nuvem (Google Drive, OneDrive, Syncthing) e arranjos RAID não são backup: se um arquivo for apagado ou criptografado no original, o erro se propaga rapidamente para as cópias conectadas.
2. Em um homelab doméstico, a combinação mais econômica e confiável é **NAS/servidor principal + HD externo USB rotativo (desplugado após o backup) + nuvem criptografada barata** (como Backblaze B2, Cloudflare R2 ou Hetzner Storage Box) usando ferramentas como Restic ou BorgBackup.
3. Sempre criptografe o backup **antes** de enviar para fora de casa e guarde a senha de criptografia no seu gerenciador de senhas e em papel em local seguro.
4. Sem teste trimestral de restauração, você não tem um backup: você tem apenas esperança.

## Por que a maioria das pessoas perde fotos mesmo achando que tinha backup

Existe uma cena recorrente em qualquer comunidade de tecnologia: alguém compra um NAS de duas ou quatro baias, coloca tudo em RAID 1 ou RAID 5, transfere 15 anos de fotos da família e documentos digitalizados para lá e apaga os arquivos dos notebooks antigos para liberar espaço. Dois anos depois, um raio na rede elétrica queima a fonte e os discos juntos, ou um furto leva o gabinete inteiro, ou um comando errado no terminal apaga a pasta errada. Tudo desaparece no mesmo minuto.

Como vimos em [RAID 0, 1, 5, 6 e 10 explicado: qual protege seus arquivos de verdade](/pt/raid-0-1-5-6-e-10-explicado-qual-protege-seus-arquivos-de-verdade), o RAID protege contra a pane mecânica de um disco, mantendo o servidor no ar. Ele **não** protege contra exclusão humana, corrupção de banco de dados, incêndio, enchente, furto nem ransomware.

É exatamente para eliminar pontos únicos de falha que o fotógrafo Peter Krogh popularizou a regra **3-2-1**, adotada hoje como padrão mínimo pela CISA (agência de cibersegurança americana) e por administradores de sistemas no mundo todo.

## Entendendo cada número do 3-2-1 (e o "+1" moderno contra ransomware)

Cada número da regra responde a um tipo específico de desastre real:

- **3 cópias dos dados (1 original + 2 backups):** se você tem apenas duas cópias (original + um HD externo) e o original pifa, durante as horas em que está restaurando você fica com apenas uma única cópia vulnerável. Ter três cópias elimina esse momento de risco extremo.
- **2 tipos ou dispositivos de armazenamento diferentes:** não deixe duas cópias em partições do mesmo HD nem em dois discos dentro do mesmo gabinete ligados na mesma fonte de energia. Um pico de tensão na fonte ou uma falha no sistema de arquivos pode derrubar ambos ao mesmo tempo.
- **1 cópia fora de casa (off-site):** protege contra desastres físicos no imóvel (incêndio, alagamento, furto ou surto elétrico severo). Pode ser um armazenamento em nuvem criptografado ou um segundo mini servidor deixado na casa de um familiar de confiança sincronizando via VPN.
- **O "+1" atual (3-2-1-1-0):** significa manter pelo menos **1 cópia offline (air-gapped) ou imutável** (que nem o próprio servidor consegue apagar antes do prazo definido) e **0 erros verificados em testes de restauração**.

## Arquitetura 3-2-1 prática para diferentes bolsos no homelab

Você não precisa gastar uma fortuna em storage corporativo para cumprir o 3-2-1 à risca. Veja três montagens reais que funcionam perfeitamente em casa, começando pelo equipamento descrito em [O que é homelab e como começar do zero com o que você já tem](/pt/o-que-e-homelab-e-como-comecar-do-zero-com-o-que-voce-ja-tem):

| Cenário | Cópia 1 (Produção) | Cópia 2 (Local separada) | Cópia 3 (Fora de casa) | Ferramenta ideal |
| :--- | :--- | :--- | :--- | :--- |
| Homelab iniciante (até 500 GB críticos) | Mini PC / servidor local | HD externo USB guardado na gaveta após backup semanal | Nuvem criptografada (Backblaze B2 ou Google Drive via Restic/Rclone) | Restic ou BorgBackup |
| Homelab intermediário (1 TB a 4 TB) | NAS em RAID 1 ou RAID 5 | Segundo HD externo USB ou PC antigo dedicado a backup | Hetzner Storage Box ou Backblaze B2 (Object Lock) | BorgBackup / Restic / Kopia |
| Homelab avançado com família | TrueNAS / Proxmox (ZFS) | Proxmox Backup Server (PBS) ou NAS secundário na casa | Replicação ZFS ou Restic para mini PC na casa de parente via Tailscale/WireGuard | ZFS Send/Receive + PBS + Restic |

## Separe o que realmente precisa de 3-2-1 (para não pagar caro à toa)

Um erro clássico que trava o backup fora de casa é tentar enviar 6 TB de filmes, séries ou imagens ISO baixadas da internet para a nuvem. Isso deixa o upload eterno e a fatura mensal cara.

Divida seus arquivos em três camadas claras antes de configurar qualquer rotina:
1. **Camada Ouro (insubstituível, exige 3-2-1 rigoroso):** fotos e vídeos originais da família, documentos digitalizados (certidões, escrituras, imposto de renda), cofre de senhas, notas pessoais, código-fonte próprio, bancos de dados e configurações do homelab (`docker-compose.yml`, `/etc`, backups do Home Assistant). Na maioria das casas, isso soma entre 50 GB e 600 GB.
2. **Camada Prata (trabalhoso de refazer, exige backup local):** livros digitais, músicas organizadas, projetos antigos, máquinas virtuais paradas.
3. **Camada Bronze (reconstruível, não precisa de backup off-site):** filmes, séries, caches de sistema, imagens Docker que podem ser baixadas novamente em minutos.

Cuidar primeiro da Camada Ouro faz um backup criptografado em nuvem como Backblaze B2 custar poucos dólares por mês (cerca de US$ 6 por TB/mês no plano sob demanda) e terminar em minutos após a primeira carga inicial.

## Restic, BorgBackup ou Kopia: por que não usar simples `cp` ou `rsync`

Copiar arquivos com `rsync` ou arrastar pastas manualmente resolve apenas a cópia simples, mas traz dois perigos graves: se um arquivo corrompe hoje e o `rsync` roda amanhã à noite com `--delete`, ele sobrescreve sua cópia boa pela cópia corrompida!

Ferramentas modernas de backup de homelab (**Restic**, **BorgBackup** e **Kopia**) resolvem isso nativamente com quatro recursos essenciais:
- **Versionamento (snapshots):** você pode voltar exatamente ao estado de ontem, de duas semanas atrás ou de seis meses atrás, mantendo retenção inteligente (por exemplo: 7 diários, 4 semanais e 12 mensais).
- **Deduplicação em blocos:** arquivos repetidos ou pouco modificados ocupam apenas os blocos alterados, economizando muito espaço na nuvem e no HD externo.
- **Criptografia ponta a ponta (AES-256 / ChaCha20):** os dados saem cifrados do seu servidor; nem o provedor de nuvem nem terceiros conseguem ler seus arquivos sem a sua chave.
- **Verificação de integridade:** um único comando (`restic check` ou `borg check`) confirma matematicamente que os blocos armazenados não sofreram corrupção silenciosa.

## Passo a passo para montar seu primeiro 3-2-1 com Restic

1. **Inventarie suas pastas Ouro:** anote os caminhos exatos (por exemplo, `/srv/fotos`, `/srv/documentos` e `/srv/docker-configs`). Nunca faça backup "a quente" de arquivos de banco de dados SQLite/PostgreSQL sem antes gerar um dump (`pg_dump` ou backup nativo do serviço), pois copiar um banco aberto durante escrita pode gerar um arquivo corrompido.
2. **Configure a Cópia 2 local (HD externo USB):** formate em ext4 ou ZFS, inicialize um repositório Restic com senha longa gerada no seu gerenciador de senhas, rode o backup semanal e **desconecte o cabo USB** ao terminar (essa desconexão física é o melhor escudo doméstico contra ransomware).
3. **Configure a Cópia 3 fora de casa (nuvem com chaves restritas):** crie um bucket no Backblaze B2 ou Storage Box com uma chave de aplicativo que permita apenas **adicionar novos snapshots** (ou ative *Object Lock* por 30 dias), impedindo que um invasor que comprometa seu servidor apague os backups antigos na nuvem.
4. **Automatize com alerta de falha:** agende a rotina diária via `systemd timer`, `cron` ou ferramentas amigáveis com interface web (como Backrest ou Kopia UI) e envie notificação em caso de erro para seu e-mail ou aplicativo de alertas.
5. **Guarde o Kit de Emergência fora do servidor:** salve a senha do repositório Restic e as credenciais de acesso à nuvem no cofre de senhas da família e em uma folha impressa guardada em local físico seguro. De nada adianta ter o backup na nuvem se a única cópia da senha estava salva dentro do servidor que queimou!

## O teste de restauração que separa teoria de realidade

A cada três meses, reserve 15 minutos no fim de semana para um exercício simples:
1. Crie uma pasta temporária (`/tmp/teste-restore`).
2. Escolha uma foto antiga, um PDF importante e um arquivo de configuração Docker aleatórios.
3. Restaure esses três arquivos a partir da **Cópia 3 (nuvem)** e depois a partir da **Cópia 2 (HD externo)**.
4. Abra os arquivos restaurados para confirmar que estão legíveis e íntegros, e então apague a pasta temporária.

Esse pequeno hábito descobre senhas esquecidas, permissões quebradas e backups vazios meses antes de uma emergência real acontecer.

## Perguntas frequentes

### Google Fotos ou iCloud conta como a cópia fora de casa do 3-2-1?
Apenas parcialmente. Serviços de sincronização de fotos protegem bem contra perda ou roubo do celular, mas se você apagar fotos por engano no aparelho (ou se sua conta for invadida ou suspensa), a exclusão se sincroniza. Use a nuvem do celular por conveniência no dia a dia, mas mantenha suas cópias 3-2-1 sob seu controle em arquivos padrão (JPEG/RAW/MP4) no homelab e em um repositório versionado independente.

### Com que frequência devo conectar o HD externo offline (air-gapped)?
Para uso doméstico típico, conectar o HD externo uma vez por semana (ou a cada 15 dias) para atualizar os snapshots e desconectá-lo logo em seguida oferece excelente equilíbrio entre praticidade e proteção contra ransomware e surtos elétricos.

### Posso guardar a cópia fora de casa no NAS de um amigo ou parente?
Sim, é uma das soluções mais baratas e eficientes do mundo do homelab! Você pode colocar um mini PC com HD externo na casa dos seus pais ou de um amigo de confiança, interligar os dois ambientes via VPN (WireGuard ou Tailscale) e enviar snapshots criptografados do Restic ou Borg todas as madrugadas. Como tudo vai criptografado antes de sair da sua rede, a privacidade continua total.

### Quanto custa manter 1 TB de backup fora de casa hoje?
Em provedores de armazenamento compatíveis com S3 (como Backblaze B2 ou Wasabi) ou Storage Box (Hetzner), o custo fica em torno de US$ 4 a US$ 7 por mês para 1 TB, geralmente menos do que uma assinatura de streaming e sem exigir compra de hardware extra fora de casa.

## Fontes consultadas

- CISA (Cybersecurity and Infrastructure Security Agency): guia oficial sobre estratégia de backup 3-2-1 e resiliência contra ransomware.
- Documentação oficial do Restic e do BorgBackup sobre snapshots deduplicados, criptografia e verificação de integridade.
- Guia de boas práticas de backup do CERT.br (Fascículo de Backup e Recuperação de Dados).

## Próximo passo

Liste agora as pastas da sua Camada Ouro, verifique o espaço total que elas ocupam e defina onde ficarão sua Cópia 2 local e sua Cópia 3 fora de casa usando também o [Gerador de Checklist de Segurança](/pt/ferramentas/checklist-seguranca-homelab). Com os backups desenhados, avance no seu servidor lendo [Docker para iniciantes: seu primeiro container em 30 minutos](/pt/docker-para-iniciantes-seu-primeiro-container-em-30-minutos) e explore todos os guias em [Homelab / Self-hosting / NAS](/pt/homelab-self-hosting-nas).
