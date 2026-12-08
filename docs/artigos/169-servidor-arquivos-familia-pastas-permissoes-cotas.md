# Servidor de arquivos para a família: pastas, permissões e cotas simples

**Resposta direta:** Um servidor de arquivos doméstico (NAS) que a família inteira realmente usa sem apagar pastas por engano precisa de apenas três regras bem feitas: uma conta individual para cada morador (nunca um único login "admin" compartilhado em todos os computadores), uma árvore rasa com quatro pastas raiz claras (`Pessoal`, `Familia`, `Midia` e `Backups`) onde `Midia` e o arquivo histórico ficam em modo somente leitura para usuários comuns, e cotas de espaço por pessoa ou dataset (junto com snapshots automáticos e lixeira de rede) para que um celular lotado ou um ataque de ransomware em um notebook nunca derrube o NAS inteiro nem apague as fotos de todos.

## Pontos-chave

1. Criar um usuário individual por pessoa (em vez de todo mundo logar como administrador) é a única forma de impedir que um clique acidental ou um vírus em um PC infantil criptografe o arquivo da família inteira.
2. Mantenha a estrutura de pastas rasa e óbvia: 4 compartilhamentos principais (`Pessoal`, `Familia`, `Midia`, `Backups`) funcionam muito melhor do que 20 pastas técnicas espalhadas.
3. Ative a **lixeira de rede (Recycle Bin no SMB)** e **snapshots automáticos (ZFS/Btrfs)** em todos os compartilhamentos editáveis: se alguém apagar a pasta de imposto de renda ou um álbum de viagem, você recupera em 30 segundos.
4. Cotas de espaço simples (por exemplo, 250 GB ou 500 GB por usuário em um NAS de 4 TB) evitam que um único backup descontrolado de jogo ou vídeo lote o disco inteiro e trave todos os serviços do servidor.
5. Para uso no celular fora de casa, combine compartilhamento SMB na rede local com aplicativos amigáveis como Immich (para fotos) e Nextcloud (para documentos), em vez de tentar expor SMB diretamente na internet.

## Por que um NAS mal organizado vira terra de ninguém em 6 meses

Montar o hardware e subir o TrueNAS, Unraid ou OpenMediaVault (confira o comparativo em [Unraid, TrueNAS ou OpenMediaVault](/pt/unraid-truenas-ou-openmediavault-comparativo-honesto-para-nas-caseiro)) é só metade do trabalho. O que define se o servidor vai facilitar a vida da casa ou gerar reclamação toda semana é o **desenho das pastas e permissões**.

Sem um mínimo de regra, sempre acontece a mesma sequência: alguém joga 400 GB de vídeos soltos na raiz do NAS, outra pessoa apaga sem querer uma pasta compartilhada achando que era cópia local do notebook, e o PC de um familiar pega um malware que tenta criptografar todas as unidades mapeadas `Z:\` da rede.

Felizmente, você não precisa montar um Active Directory corporativo para evitar tudo isso. Uma configuração limpa de 20 minutos em SMB (Samba) resolve o problema para qualquer casa de 2 a 6 pessoas.

## O desenho de 4 pastas que funciona em qualquer família

Evite criar um compartilhamento diferente para cada assunto ("Contas2024", "FotosPraia", "DownloadsJoao"). Crie apenas **4 compartilhamentos (ou datasets ZFS)** claros:

| Compartilhamento / Dataset | Quem pode LER | Quem pode ESCREVER / APAGAR | Para que serve |
| --- | --- | --- | --- |
| **`pessoal/<usuario>`** (pasta privada de cada um) | Apenas o próprio usuário | Apenas o próprio usuário | Documentos de trabalho, projetos individuais, pastas da faculdade, arquivos privados |
| **`familia`** (área colaborativa da casa) | Todos os moradores (grupo `familia`) | Todos os moradores (com Lixeira SMB + Snapshots!) | Documentos da casa (escritura, contas, garantias, PDFs de manuais), viagens em conjunto, receitas |
| **`midia`** (filmes, séries, músicas, fotos curadas) | Todos os moradores | Apenas o administrador (ou grupo `curadores`) | Biblioteca do Jellyfin/Plex e álbuns históricos fechados (**somente leitura** para os demais!) |
| **`backups`** (Time Machine, Windows Backup, celular) | Apenas cada usuário na sua subpasta | Apenas o usuário/serviço de backup (com **cota fixa!**) | Cópias de notebooks e celulares sem risco de encher o disco do servidor |

**Por que `midia` em somente leitura é genial?** Porque ninguém (nem criança no tablet, nem um malware no notebook de um familiar) consegue apagar ou criptografar a biblioteca de filmes, nem o [arquivo histórico de fotos da família](/pt/organizar-o-arquivo-da-familia-nomes-de-arquivo-pastas-e-backup)! Quando alguém quiser mandar fotos novas para o acervo, sobe pela pasta `familia/Entrada_Fotos` (ou pelo app do [Immich](/pt/immich-alternativa-self-hosted-ao-google-fotos-sem-abrir-mao-da-busca)).

## Passo a passo: usuários, grupos e permissões sem dor de cabeça

Em vez de configurar permissões pessoa por pessoa em cada pasta, use **2 grupos simples**:

1. **Grupo `admins-nas`:** apenas quem administra o servidor (1 ou 2 adultos). Tem leitura e escrita em tudo.
2. **Grupo `familia`:** todos os moradores da casa. Tem leitura e escrita em `familia`, somente leitura em `midia`, e cada usuário tem acesso exclusivo à sua própria pasta `pessoal/<nome>`.
3. **Conta opcional `tv-media` (somente leitura):** uma conta dedicada com senha simples usada apenas na Smart TV, Apple TV ou Fire TV para ler `midia` sem jamais ter permissão de gravação.

### Regras de ouro no protocolo SMB (Windows / Mac / Linux)

* **Desative SMBv1 completamente:** force `SMB2/SMB3` mínimo (protocolo moderno, mais rápido e muito mais seguro contra ataques antigos).
* **Desative acesso de convidado anônimo (`Guest Access`) nas pastas privadas e `familia`:** exigir usuário e senha na primeira conexão (salvos no Gerenciador de Credenciais do Windows ou Chaves do macOS) é transparente para a família no dia a dia e impede que qualquer celular de visita conectado no Wi-Fi vasculhe seus documentos.
* **Ative a Lixeira de Rede (`Export Recycle Bin` no TrueNAS / OMV):** cria uma pasta oculta `.recycle` que segura arquivos apagados via SMB por 14 ou 30 dias antes da exclusão definitiva.

## Cotas simples: impedindo que um único PC lote o servidor inteiro

Um dos problemas mais comuns em NAS doméstico é ativar o Time Machine do Mac ou o backup contínuo de um PC gamer sem teto de espaço: em três meses, aquele único computador consome 100% dos 4 TB livres e trava bancos de dados e gravações de toda a casa.

Definir cotas leva 2 minutos:

* **No TrueNAS SCALE / ZFS:** crie um **dataset separado** por pessoa ou por função (ex.: `tank/backups/mac-ana`, `tank/pessoal/carlos`) e preencha o campo **Quota for this dataset** (por exemplo, `500 GiB` para backup do notebook e `200 GiB` para pasta pessoal). Quando bater no limite, o Time Machine automaticamente descarta os backups mais antigos em vez de travar o resto do NAS!
* **No OpenMediaVault / Linux (ext4/XFS):** ative cotas de sistema de arquivos (`Quota`) por usuário no volume de dados.
* **No Unraid:** defina limites por *Share* ou crie imagens/datasets controlados para Time Machine e backups.
* **No Nextcloud:** basta ir em **Usuários** e definir a cota diretamente (ex.: `100 GB` ou `500 GB` por familiar) com um clique. Veja mais em [Nextcloud em casa](/pt/nextcloud-em-casa-nuvem-propria-para-arquivos-fotos-e-calendario).

## Proteção contra ransomware e apagamento acidental (Snapshots + Backup 3-2-1)

Permissões reduzem o raio de explosão, mas a verdadeira rede de segurança contra um familiar apagar a pasta `familia` (ou um ransomware criptografar os arquivos que aquele usuário tinha permissão de editar) são os **snapshots imutáveis**:

1. **Snapshots ZFS agendados** (a cada hora retidos por 24h + diários retidos por 14 dias + semanais por 2 meses): como o snapshot é **somente leitura** do ponto de vista do cliente Windows/Mac via SMB, nem mesmo um ransomware consegue criptografar o snapshot. E o Windows ainda exibe automaticamente as versões anteriores na aba **Versões Anteriores** (*Shadow Copies*) clicando com o botão direito na pasta! Entenda melhor em [ZFS para iniciantes](/pt/zfs-para-iniciantes-snapshots-scrub-e-por-que-ele-protege-dados).
2. **Backup externo fora do NAS:** snapshot não protege contra incêndio, furto ou falha da fonte queimando todos os discos. Mantenha sempre uma cópia externa seguindo o [backup 3-2-1 no homelab](/pt/backup-3-2-1-no-homelab-a-regra-que-evita-perder-tudo-de-uma-vez).

## Como mapear as pastas nos dispositivos da família sem complicar

Para a família realmente usar o servidor no dia a dia, o acesso precisa parecer uma pasta comum do computador:

* **No Windows 10/11:** abra o Explorador de Arquivos -> **Mapear unidade de rede** -> escolha a letra `F:` para `\\IP_DO_NAS\familia` e `P:` para `\\IP_DO_NAS\pessoal\usuario`, marcando **"Reconectar ao entrar"** e salvando as credenciais.
* **No macOS:** no Finder, pressione `Cmd + K`, digite `smb://IP_DO_NAS/familia`, salve a senha nas Chaves e arraste a pasta montada para a barra lateral e para *Itens de Início*.
* **No celular (Android / iOS):** em vez de forçar a família a navegar por SMB bruto, entregue o **Immich** para fotos e o **Nextcloud** (ou OwnCloud/FileBrowser) para documentos. E para acessar fora de casa com segurança total, nunca abra a porta `445` (SMB) no roteador para a internet! Use sempre VPN privada como mostramos em [acesso remoto seguro ao homelab com Tailscale e VPN](/pt/acesso-remoto-seguro-ao-homelab-vpn-tailscale-e-o-que-evitar-expor).

## Perguntas frequentes (FAQ)

### É seguro abrir a porta do SMB (445) no roteador para acessar meus arquivos fora de casa?

**Nunca abra a porta 445 (SMB) diretamente para a internet.** Ela é uma das portas mais varridas por bots e ataques automatizados no mundo inteiro (e muitas operadoras brasileiras inclusive bloqueiam a porta 445 por padrão). Para acessar suas pastas fora de casa, use sempre Tailscale, WireGuard ou um serviço HTTPS (como Nextcloud atrás de proxy reverso seguro).

### Posso usar o mesmo usuário e senha do Windows para não precisar digitar senha no NAS?

Você pode criar no NAS um usuário com o mesmo nome curto, mas prefira gerar uma senha única guardada no [gerenciador de senhas da família](/pt/gerenciador-de-senhas-para-a-familia-comece-sem-travar-ninguem) e salvá-la uma única vez no cofre de credenciais do Windows/macOS. Depois desse primeiro login, o acesso funciona automaticamente sem pedir senha todo dia.

### Qual a diferença entre SMB e NFS em um servidor caseiro?

O **SMB (Samba)** funciona nativamente em Windows, macOS, Linux, Android, iOS e Smart TVs, com controle amigável de usuário e senha, sendo a escolha padrão para pastas da família. O **NFS** é voltado para comunicação Linux-para-Linux de alta performance entre servidores (por exemplo, ligar um container Proxmox ao storage do NAS).

### O que fazer quando um familiar esquece arquivos gigantes na lixeira de rede?

Configure uma tarefa automática de limpeza (no TrueNAS/OMV ou cron simples) para esvaziar arquivos da pasta `.recycle` com mais de **15 ou 30 dias**. Assim você tem tempo de sobra para notar um arquivo apagado por engano sem acumular terabytes de lixo esquecido.

## Fontes

* [TrueNAS SCALE Documentation: Managing SMB Shares, ACL Permissions and ZFS Quotas](https://www.truenas.com/docs/scale/scaletutorials/shares/smb/) (TrueNAS)
* [Samba Official Documentation: SMB3 Security, Shadow Copies and Recycle VFS Module](https://www.samba.org/samba/docs/current/man-html/vfs_recycle.8.html) (Samba Team)
* [OpenMediaVault Documentation: Shared Folders, Users and Filesystem Quotas](https://docs.openmediavault.org/) (OpenMediaVault)
* [CERT.br: Recomendações contra Ransomware e Isolamento de Compartilhamentos de Rede](https://cartilha.cert.br/) (CERT.br / NIC.br)
