# Backup externo na casa de um parente: cópia fora de casa sem pagar nuvem

## Resposta direta
Para montar um backup externo na casa de um parente sem mensalidade de nuvem, instale um mini PC ou NAS econômico com disco dedicado na rede remota, conecte os dois locais por VPN privada (Tailscale ou WireGuard) sem abrir portas no roteador e agende sincronizações criptografadas com Restic ou BorgBackup, testando a restauração a cada trimestre.

## Pontos-chave
- A regra 3-2-1 exige pelo menos uma cópia fora do imóvel principal para proteger arquivos contra incêndio, furto ou surto elétrico simultâneo.
- Usar Tailscale ou WireGuard elimina a necessidade de configurar redirecionamento de portas ou IP fixo na internet do parente.
- Criptografia ponta a ponta no cliente (como Restic ou BorgBackup) garante que ninguém na rede remota consiga ler seus documentos ou fotos.
- Faça sempre a primeira cópia completa na sua própria rede local antes de levar o equipamento para o endereço remoto, evitando dias de upload lento.

## Por que um disco na casa de um parente substitui a nuvem paga

Quem acumula fotos em RAW, vídeos familiares, documentos digitalizados e volumes de containers Docker rapidamente ultrapassa os planos baratos de nuvem. Armazenar 4 TB ou 8 TB em serviços comerciais gera uma cobrança recorrente que, em dois anos, custa mais caro do que um disco rígido novo e um computador compacto rodando em modo silencioso.

Manter um segundo equipamento na casa dos pais, de um irmão ou de um amigo de confiança cumpre exatamente o papel da cópia externa (offsite) da regra 3-2-1. Como os dois endereços ficam em redes elétricas e bairros diferentes, um desastre físico no seu imóvel não atinge a segunda cópia. Além disso, em caso de perda total, você pode ir buscar o disco pessoalmente e restaurar terabytes em velocidade de rede local ou USB 3.0, sem esperar semanas baixando da internet.

Antes de começar, vale revisar os fundamentos no artigo pilar [O que é homelab e como começar do zero com o que você já tem](/pt/o-que-e-homelab-e-como-comecar-do-zero-com-o-que-voce-ja-tem) e planejar sua estratégia geral no [Planejador de Backup 3-2-1](/pt/planejador-backup-3-2-1).

## Hardware mínimo e consumo real de energia

O servidor remoto não precisa de poder de processamento alto, porque ele apenas recebe blocos já criptografados e compactados. O foco deve ser baixo consumo elétrico, silêncio absoluto e recuperação automática após queda de energia.

| Componente | Opção recomendada | Consumo médio | Motivo prático |
| --- | --- | --- | --- |
| Computador | Mini PC usado (Intel N100 ou Core i3 antigo) ou Raspberry Pi 4/5 | 6 W a 12 W | Cabe atrás do roteador e não faz barulho |
| Armazenamento | HD externo 3,5" com fonte própria ou HD NAS interno de 4 TB a 8 TB | 4 W a 7 W | Custo por TB baixo e boa durabilidade contínua |
| Rede | Cabo Ethernet direto no roteador do parente | Menos de 1 W | Evita quedas de Wi-Fi durante transferências longas |
| Energia | Filtro de linha com proteção contra surtos e BIOS em "Power On after AC Loss" | N/A | Volta a ligar sozinho após falta de luz |

Em consumo contínuo de 12 W, o equipamento consome cerca de 8,6 kWh por mês, o que representa menos de R$ 9 mensais na maior parte do Brasil. Mesmo assim, converse de forma transparente com o parente e ofereça pagar esse custo simbólico ou fazer uma troca mútua, hospedando o backup dele no seu homelab. Você pode simular o valor exato na [Calculadora de Custo de Energia do Homelab](/pt/calculadora-energia-homelab).

## Arquitetura segura sem abrir portas no roteador remoto

O maior erro de iniciantes é tentar configurar DDNS e encaminhamento de portas (port forwarding) no roteador da casa do parente. Além de expor o serviço à internet aberta, a maioria das operadoras residenciais hoje usa CGNAT, o que impede o acesso direto de fora.

A solução moderna e segura é criar uma rede privada em malha com **Tailscale** (baseado em WireGuard) ou um túnel **WireGuard** apontando para o seu nó principal.

1. Instale Linux enxuto (Debian Server ou Ubuntu Server LTS) no mini PC remoto e ative atualizações automáticas de segurança (`unattended-upgrades`).
2. Instale o Tailscale nos dois servidores e ative a opção de desabilitar expiração de chave apenas para os nós de backup, evitando que a máquina remota perca acesso após 180 dias.
3. Desative login SSH por senha (`/etc/ssh/sshd_config` com `PasswordAuthentication no`) e permita acesso exclusivamente por chave SSH via interface da VPN.
4. Configure o disco de backup para montar automaticamente por UUID no `/etc/fstab` com a flag `nofail`, garantindo que o sistema suba mesmo se o cabo USB falhar.

## Primeira carga local (seed) e sincronização criptografada

Nunca tente enviar 3 TB pela internet residencial no primeiro dia. Com upload típico de 100 Mbps e overhead de criptografia, a carga inicial pode travar a conexão do parente por dias.

1. Ligue o servidor remoto na sua própria rede local, ao lado do seu NAS principal.
2. Crie o repositório criptografado usando **Restic** (via SFTP sobre Tailscale) ou **BorgBackup** (com `borg init --encryption=repokey-blake2`).
3. Guarde a senha de criptografia e a chave do repositório em dois lugares fora do servidor (no seu gerenciador de senhas e em cópia impressa segura).
4. Execute o primeiro backup completo em rede gigabit local.
5. Só depois de confirmar que o primeiro snapshot terminou sem erros, desligue o aparelho, leve até a casa do parente e conecte apenas o cabo de força e o cabo de rede no roteador.

A partir desse momento, os backups diários ou semanais enviam apenas os blocos alterados (deduplicação incremental), normalmente consumindo poucos megabytes por madrugada e sem impactar o uso da internet de quem está hospedando a máquina.

## Retenção, alertas e teste de restauração

Um backup sem alerta de falha e sem teste de restauração é apenas uma esperança. Configure um script agendado via `systemd timer` ou `cron` que:

- Executa o backup incremental de madrugada (por exemplo, às 03h00).
- Aplica política de retenção automática (`--keep-daily 7 --keep-weekly 4 --keep-monthly 6`), evitando que o disco remoto lote.
- Roda verificação de integridade mensal (`restic check --read-data-subset=5%` ou `borg check`).
- Envia notificação automática para o seu celular (via Healthchecks.io, Ntfy ou e-mail) se o backup atrasar mais de 48 horas.

A cada três meses, escolha uma pasta real (como fotos do último mês ou um banco de dados de container) e restaure a partir do servidor remoto para uma pasta temporária. Só esse teste comprova que você realmente tem a senha correta e que os arquivos não estão corrompidos.

Para dimensionar os discos do seu servidor principal e do nó remoto, use a [Calculadora NAS/RAID](/pt/calculadora-nas-raid) e confira toda a categoria [Homelab / Self-hosting / NAS](/pt/homelab-self-hosting-nas).

## Perguntas frequentes (FAQ)

### O parente consegue ver os meus arquivos se conectar o disco em outro computador?
Não, desde que você use uma ferramenta com criptografia no cliente, como Restic ou BorgBackup. O disco remoto armazena apenas blocos criptografados com nomes aleatórios. Sem a sua senha mestre (e a chave do repositório, no caso do Borg), os dados são ilegíveis mesmo com acesso físico total ao equipamento.

### E se a internet da casa do parente cair por alguns dias?
Nada se perde. Os envios diários falham temporariamente, você recebe o alerta de atraso e, assim que a conexão voltar, a próxima execução envia os blocos acumulados automaticamente. Como o backup local continua rodando na sua casa, você não fica desprotegido nesse intervalo.

### Posso fazer troca mútua e hospedar o backup do parente no meu NAS?
Sim, essa é a forma mais justa de manter o acordo no longo prazo. Crie um usuário Linux isolado com cota de disco (ou dataset ZFS dedicado) no seu homelab e dê acesso apenas ao diretório dele via SFTP ou Borg append-only, impedindo que uma conta altere ou apague os backups da outra.

### Qual a diferença entre usar rsync puro e Restic ou BorgBackup?
O `rsync` puro espelha arquivos sem versionamento nativo e sem criptografia em repouso: se um ransomware criptografar seu computador e o `rsync` rodar em seguida, ele sobrescreve a cópia remota boa pela versão corrompida. Já Restic e Borg mantêm snapshots imutáveis no histórico e criptografam tudo antes de sair da sua rede.

## Fontes
- Documentação Oficial do Restic (Backup Criptografado e Deduplicado) | https://restic.readthedocs.io/
- Documentação Oficial do BorgBackup | https://borgbackup.readthedocs.io/
- Documentação Oficial do Tailscale (Rede Privada sobre WireGuard) | https://tailscale.com/kb
- Guia de Estratégia de Backup 3-2-1 (CISA) | https://www.cisa.gov/
