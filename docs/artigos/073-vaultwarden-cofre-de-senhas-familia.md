# Vaultwarden: cofre de senhas da família hospedado por você

**Resposta direta:** O Vaultwarden é uma implementação leve e de código aberto compatível com todos os aplicativos oficiais do Bitwarden (Android, iPhone, Windows, macOS, Linux e extensões de navegador), rodando em pouquíssima memória RAM via Docker no seu servidor doméstico. Ele libera recursos avançados de compartilhamento familiar sem mensalidade, mas só deve ser usado em produção com **HTTPS válido** (obrigatório pelos aplicativos), **backup automático criptografado 3-2-1** e acesso protegido (preferencialmente via VPN ou proxy reverso rígido).

## O essencial em quatro pontos

1. **Mesmos aplicativos oficiais do Bitwarden, servidor seu:** sua família instala o app oficial do Bitwarden no celular e no navegador e apenas aponta o endereço do servidor para o seu Vaultwarden em casa.
2. **Extremamente leve para qualquer homelab:** escrito em Rust, o Vaultwarden consome cerca de 50 MB a 150 MB de memória RAM e roda com sobra até em um Raspberry Pi ou mini PC simples.
3. **Sem HTTPS, os aplicativos simplesmente recusam funcionar:** a criptografia no navegador exige contexto seguro (`https://`); tentar abrir o Vaultwarden por IP local em `http://` trava o login nos apps modernos.
4. **Responsabilidade máxima sobre backup e acesso de emergência:** perder o disco do servidor sem backup do banco SQLite significa perder o cofre da casa inteira (embora os celulares mantenham cache offline para leitura emergencial).

## Vaultwarden self-hosted ou Bitwarden na nuvem: qual faz sentido para sua casa

Se você já convenceu a família a parar de anotar senhas em papel solto ou repetir a mesma senha em dez sites usando [Gerenciador de senhas para a família: comece sem travar ninguém](/pt/gerenciador-de-senhas-para-a-familia-comece-sem-travar-ninguem), chega uma hora em que surge a dúvida: vale hospedar o cofre no meu servidor doméstico com Vaultwarden?

Vale ser totalmente honesto antes de migrar. O plano gratuito do Bitwarden na nuvem já atende muito bem, e o plano familiar pago custa relativamente pouco por ano para até 6 pessoas, sem exigir que você cuide de certificados SSL, atualizações nem disponibilidade. O **Vaultwarden** brilha quando você já opera seu homelab com rotina disciplinada de backup (como vimos em [O que é homelab e como começar do zero com o que você já tem](/pt/o-que-e-homelab-e-como-comecar-do-zero-com-o-que-voce-ja-tem)), quer hospedar coleções ilimitadas para a família, gerador de códigos 2FA (TOTP) integrado e relatórios de saúde de senhas sem pagar assinatura recorrente.

| Critério | Bitwarden oficial (nuvem) | Vaultwarden no homelab |
| :--- | :--- | :--- |
| Aplicativos e extensões | Oficiais do Bitwarden | Exatamente os mesmos apps e extensões oficiais do Bitwarden |
| Custo para recursos familiares completos | Assinatura anual no plano Families | Gratuito (software livre rodando no seu hardware) |
| Recursos incluídos (TOTP, coleções, anexos, emergência) | Dependem do plano pago | Todos liberados nativamente |
| Requisitos técnicos | Criar conta e usar | Docker + HTTPS válido + backup 3-2-1 + política de acesso remoto |
| Risco se o servidor de casa desligar | Não se aplica (infraestrutura em nuvem) | Apps continuam lendo senhas em cache offline; salvar senhas novas aguarda o servidor voltar |

## Arquitetura segura antes de subir o contêiner

Senhas são a chave mestra da vida financeira, do e-mail e da identidade da sua família. Por isso, o Vaultwarden merece mais rigor de segurança do que um servidor de filmes. Siga três regras de arquitetura desde o primeiro minuto:

### 1. Decida entre acesso exclusivo via VPN ou proxy reverso HTTPS

- **Opção mais segura (VPN privada + DNS local + HTTPS interno):** você coloca o Vaultwarden atrás de um proxy reverso (como Caddy ou Nginx Proxy Manager) com certificado válido (por desafio DNS no Let's Encrypt, sem precisar abrir a porta 80/443 na internet!) e só permite acesso dentro do Wi-Fi de casa ou quando o celular estiver conectado na VPN (Tailscale ou WireGuard). Mesmo que o celular esteja na rua sem VPN, o app Bitwarden abre o cofre em modo leitura pelo cache criptografado local.
- **Opção mais prática para parentes menos técnicos (domínio HTTPS público endurecido):** se você expuser o Vaultwarden por proxy reverso com HTTPS na internet, **desative o cadastro público de novos usuários** (`SIGNUPS_ALLOWED=false`) assim que criar as contas da família, **desative ou restrinja severamente o painel `/admin`**, ative 2FA em todas as contas (incluindo chave física ou app autenticador separado) e proteja o proxy com limite de tentativas (CrowdSec ou Fail2ban).

Para revisar todas as camadas de proteção do servidor antes de abrir qualquer serviço crítico, consulte o [Checklist de segurança para rede doméstica e homelab](/pt/ferramentas/checklist-seguranca-homelab).

### 2. Entenda a criptografia de ponta a ponta (zero knowledge)

Mesmo hospedado na sua casa, o servidor Vaultwarden **nunca vê suas senhas em texto aberto**. A senha mestra de cada morador deriva a chave de criptografia direto no celular ou navegador, e o servidor armazena apenas blocos criptografados. Isso significa duas coisas cruciais:

- Nem você (administrador do homelab) consegue ler as senhas pessoais da conta da sua esposa ou do seu filho.
- Se alguém esquecer a senha mestra e não tiver configurado acesso de emergência nem anotado a senha mestra em folha física guardada em cofre/pasta segura, **ninguém consegue resetar a senha pela tela de administração**.

## Passo a passo limpo para subir o Vaultwarden com Docker

Se você já aprendeu a base em [Docker para iniciantes: seu primeiro container em 30 minutos](/pt/docker-para-iniciantes-seu-primeiro-container-em-30-minutos), colocar o Vaultwarden no ar leva menos de 20 minutos.

### Passo 1: Preparar a pasta e o `docker-compose.yml`

Crie uma pasta dedicada (como `/opt/vaultwarden`) com um subdiretório `./vw-data` para persistir o banco SQLite, anexos e chaves RSA. No arquivo `docker-compose.yml`:

- Use a imagem oficial `vaultwarden/server:latest` (ou fixe uma tag específica de versão para atualizações controladas).
- Defina a variável `DOMAIN=https://cofre.seudominio.com.br` (obrigatória para links de convite, WebAuthn e passkeys funcionarem corretamente).
- Deixe `SIGNUPS_ALLOWED=true` apenas pelos 10 minutos iniciais enquanto cria sua conta, e mude imediatamente para `SIGNUPS_ALLOWED=false` depois.
- Mapeie a porta interna `80` apenas para o loopback local (`127.0.0.1:8088:80`) ou rede interna do proxy reverso, nunca expondo direto em HTTP puro na rede.

### Passo 2: Configurar HTTPS válido no proxy reverso

Configure seu proxy reverso (Caddy, Traefik ou Nginx Proxy Manager) para terminar TLS/HTTPS no endereço escolhido (`cofre.seudominio.com.br`) e encaminhar o tráfego para o contêiner do Vaultwarden, habilitando também suporte a WebSockets (para sincronização instantânea entre navegador e celular assim que você salva uma senha).

### Passo 3: Criar contas da família e trancar cadastros

1. Acesse o endereço HTTPS pelo navegador, crie sua conta administradora com uma frase-senha longa e memorável (ex.: 4 ou 5 palavras aleatórias + números) e ative a autenticação em duas etapas.
2. Crie uma **Organização** chamada `Familia` dentro do painel do cofre.
3. Crie **Coleções** temáticas claras: `Contas da Casa` (luz, água, internet, condomínio), `Streaming e Assinaturas`, `Documentos e Saúde` e `Wi-Fi e Roteadores`.
4. Convide os outros adultos da casa pelo recurso de convite da Organização (ou ative brevemente o cadastro apenas enquanto eles criam as contas) e imediatamente mude `SIGNUPS_ALLOWED=false` e reinicie o contêiner.
5. Configure o **Acesso de Emergência** (Emergency Access) entre cônjuges ou pessoas de total confiança com prazo de espera (por exemplo, 48 horas ou 7 dias) para que a família nunca fique trancada fora das contas essenciais em caso de imprevisto médico.

### Passo 4: Conectar celulares e navegadores

Em cada aparelho da família:

1. Instale o aplicativo oficial **Bitwarden** (Play Store, App Store ou extensão para Chrome/Firefox/Edge).
2. Na tela de login, toque no seletor de servidor (onde aparece `bitwarden.com`) e escolha **Auto-hospedado (Self-hosted)**.
3. Digite a URL completa `https://cofre.seudominio.com.br`, faça login e ative o desbloqueio por digital ou Face ID (mantendo o bloqueio automático por inatividade).

### Passo 5: Montar backup automático testado do cofre

Nunca confie apenas em copiar o arquivo `db.sqlite3` enquanto o contêiner escreve nele, pois isso pode gerar cópia corrompida se coincidir com uma gravação. O jeito certo de fazer backup do Vaultwarden é:

- Usar `sqlite3 /data/db.sqlite3 ".backup '/backups/db-backup.sqlite3'"` (ou um contêiner auxiliar oficial de backup de SQLite agendado diariamente) junto dos arquivos `config.json`, `rsa_key*`, `attachments/` e `sends/`.
- Compactar, criptografar (com Restic, Borg ou age/GPG) e enviar automaticamente para fora de casa seguindo [Backup 3-2-1 no homelab: a regra que evita perder tudo de uma vez](/pt/backup-3-2-1-no-homelab-a-regra-que-evita-perder-tudo-de-uma-vez).
- Fazer também uma **exportação manual criptografada** (`.json` protegido por senha) a cada 3 ou 6 meses em um pen drive guardado fora do servidor, garantindo plano B independente até do Docker.

## Cinco cuidados críticos de manutenção

- **Não armazene o 2FA do próprio Vaultwarden dentro do Vaultwarden:** se você trancar sua conta com um código TOTP que só existe lá dentro e sair de todos os aparelhos, ficará preso fora do próprio cofre! Guarde os códigos de recuperação do cofre em papel no envelope de emergência da família e use um app autenticador separado ou chave física USB para logar no Vaultwarden.
- **Proteja o painel `/admin`:** o painel administrativo do Vaultwarden só precisa ser habilitado ocasionalmente; se mantiver ativo, gere um token forte em formato Argon2 (`ADMIN_TOKEN`) e bloqueie o caminho `/admin` no proxy reverso para fora da rede local.
- **Mantenha o contêiner atualizado:** acompanhe atualizações de segurança do Vaultwarden e dos aplicativos clientes Bitwarden, pois versões muito antigas do servidor podem perder compatibilidade com novos recursos dos apps móveis.
- **Crie uma folha de emergência da família:** em uma única página impressa guardada em casa, explique em linguagem simples onde está o cofre, como acessar a conta em caso de emergência e qual é a frase-senha do backup offline.
- **Teste a restauração uma vez por semestre:** suba um contêiner temporário apontando para uma cópia do seu backup e confirme que consegue fazer login e enxergar todas as senhas.

## Perguntas frequentes

### Se a internet ou a luz de casa cair enquanto estou na rua, fico sem minhas senhas?

Não. Os aplicativos oficiais do Bitwarden no Android, iPhone e extensão do navegador mantêm uma cópia local criptografada do seu cofre em cache. Mesmo com o servidor de casa desligado, você consegue desbloquear o aplicativo e consultar ou preencher todas as senhas já sincronizadas; apenas a criação de novas senhas ou alterações aguarda o servidor voltar a responder.

### O Vaultwarden é compatível com Passkeys (chaves de acesso)?

Sim. Versões atuais do Vaultwarden já suportam o armazenamento e uso de Passkeys diretamente pela extensão do navegador e nos aplicativos móveis compatíveis do Bitwarden, desde que o servidor esteja configurado corretamente com `DOMAIN` em HTTPS válido.

### Posso migrar minhas senhas do Bitwarden oficial, Chrome ou 1Password para o Vaultwarden?

Sim. Basta exportar seu cofre atual no formato suportado (`.json` ou `.csv`), importar diretamente pelo painel web do Vaultwarden em **Ferramentas > Importar dados** e depois **apagar definitivamente** o arquivo temporário `.csv` ou `.json` não criptografado do computador e da lixeira.

### É melhor usar SQLite ou PostgreSQL no Vaultwarden doméstico?

Para uma família de 2 a 15 pessoas, o **SQLite** padrão é recomendado pelos próprios mantenedores do Vaultwarden: ele é rapidíssimo, exige zero manutenção de banco separado e gera backups de poucos megabytes muito fáceis de restaurar em qualquer outra máquina.

## Fontes consultadas

- Vaultwarden Official GitHub Wiki: Installation, Reverse Proxy, Hardening and Backups (https://github.com/dani-garcia/vaultwarden/wiki)
- Bitwarden Official Security Whitepaper: End-to-End Encryption Architecture (https://bitwarden.com/help/bitwarden-security-white-paper/)
- OWASP Password Storage and Secrets Management Guidelines (https://owasp.org/)

## Próximo passo

Revise a postura de proteção do seu servidor antes de migrar contas críticas no [Checklist de segurança para rede doméstica e homelab](/pt/ferramentas/checklist-seguranca-homelab) e valide sua estrutura geral em [O que é homelab e como começar do zero com o que você já tem](/pt/o-que-e-homelab-e-como-comecar-do-zero-com-o-que-voce-ja-tem). Com os principais serviços domésticos rodando 24 horas por dia, descubra o impacto real na conta de luz em [Quanto custa manter um homelab ligado 24h? Medindo o consumo real](/pt/quanto-custa-manter-um-homelab-ligado-24h-medindo-o-consumo-real) ou explore todos os guias em [Homelab, Self-hosting e NAS](/pt/homelab-self-hosting-nas).
