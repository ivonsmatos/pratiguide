# Nextcloud em casa: nuvem própria para arquivos, fotos e calendário

**Resposta direta:** O Nextcloud substitui o Google Drive, o calendário na nuvem e a sincronização de contatos rodando no seu próprio servidor doméstico, sem cobrar mensalidade por espaço extra e mantendo seus documentos sob seu controle. Ele funciona melhor quando instalado em contêiner com Nextcloud AIO ou Docker Compose atrás de acesso remoto seguro (como VPN ou proxy reverso), combinado com backup externo pela regra 3-2-1 e usado junto de ferramentas especializadas quando a coleção de fotos cresce demais.

## O essencial em quatro pontos

1. **Uma nuvem completa, não só pastas:** além de sincronizar arquivos entre computador e celular, o Nextcloud entrega calendário (CalDAV), contatos (CardDAV), notas, tarefas e edição colaborativa de planilhas e textos.
2. **Controle real exige responsabilidade real:** ao sair do Google Drive ou OneDrive, você ganha privacidade e paga só pelos seus discos, mas passa a cuidar de atualizações, energia e cópia de segurança fora de casa.
3. **Instalação simples evita dor de cabeça futura:** usar o Nextcloud All-in-One (AIO) com Docker reduz drasticamente os erros de PHP, banco de dados e cache que travavam instalações manuais antigas.
4. **Fotos gigantes merecem atenção separada:** o aplicativo móvel do Nextcloud faz envio automático da câmera, porém coleções com dezenas de milhares de fotos costumam ficar mais rápidas quando você combina o Nextcloud (documentos) com um gerenciador dedicado como o Immich.

## Quando vale a pena trocar a nuvem paga pelo Nextcloud em casa

Muita gente começa a procurar alternativas self-hosted no dia em que recebe o aviso de armazenamento cheio no celular ou percebe que paga duas ou três assinaturas diferentes na mesma casa só para guardar recibos, trabalhos da escola e fotos de viagem. O Nextcloud entra exatamente nesse ponto: ele reúne em um único endereço privado os arquivos da família, a agenda compartilhada e os contatos do telefone.

Ainda assim, migrar sem critério pode gerar frustração. Se você espera instalar o sistema em um domingo à tarde e nunca mais olhar para ele por cinco anos, um plano pago tradicional continua sendo mais prático. Por outro lado, se você já montou seu servidor doméstico seguindo o guia [O que é homelab e como começar do zero com o que você já tem](/pt/o-que-e-homelab-e-como-comecar-do-zero-com-o-que-voce-ja-tem), o Nextcloud costuma ser o serviço que finalmente faz a família inteira enxergar valor real no equipamento ligado no canto da sala.

A decisão fica bem mais clara quando colocamos lado a lado o que você ganha e o que muda na rotina doméstica:

| Critério | Nuvem comercial (Google Drive / OneDrive / iCloud) | Nextcloud no servidor doméstico |
| :--- | :--- | :--- |
| Custo ao longo de 3 anos | Mensalidade recorrente que sobe quando você passa de 200 GB para 2 TB | Investimento único em discos + poucos reais por mês de energia elétrica |
| Velocidade dentro de casa | Depende do upload da sua internet residencial | Velocidade da rede local cabeada ou Wi-Fi (muito mais rápida para arquivos grandes) |
| Privacidade dos dados | Arquivos hospedados em servidores de terceiros, sujeitos a termos e mudanças de política | Dados gravados fisicamente nos seus discos, sem varredura comercial |
| Manutenção e atualizações | Automáticas e invisíveis para o usuário | Você atualiza o contêiner e monitora a saúde dos discos |
| Risco em caso de incêndio ou furto | Protegido em data centers distribuídos | Exige backup criptografado fora de casa para ter proteção equivalente |
| Calendário e contatos integrados | Nativos no ecossistema de cada fabricante | Padrões abertos CalDAV e CardDAV que funcionam no Android, iPhone, Windows, macOS e Linux |

## Requisitos de hardware sem exagero

Um erro comum é achar que o Nextcloud precisa de um servidor barulhento de empresa ou, no extremo oposto, tentar rodar tudo com 20 aplicativos extras em um Raspberry Pi antigo com cartão microSD lento. O equilíbrio para uma família de duas a cinco pessoas é bem acessível.

### Configuração mínima que realmente funciona bem

- **Processador:** qualquer mini PC moderno de baixo consumo (como Intel N100 ou processadores Core i3/i5 usados de 8ª geração em diante) dá conta com folga, inclusive ao gerar miniaturas de imagens.
- **Memória RAM:** 4 GB funcionam para o básico, mas 8 GB ou 16 GB deixam banco de dados (PostgreSQL), cache em memória (Redis) e outros contêineres respirando sem travar.
- **Disco para o sistema e banco de dados:** SSD obrigatório. Colocar o banco de dados do Nextcloud em HD mecânico ou cartão microSD deixa a navegação lenta e cheia de engasgos.
- **Disco para os arquivos da família:** pode ser um SSD maior ou HDs dedicados em espelhamento, dimensionados com ajuda da [Calculadora de NAS e RAID](/pt/ferramentas/calculadora-nas-raid).
- **Rede:** cabo Ethernet ligado direto no roteador. Nunca deixe o servidor principal da sua nuvem pendurado apenas no Wi-Fi.

Se você ainda está escolhendo onde guardar os discos, vale revisar antes [NAS caseiro: o que é, para que serve e quando vale a pena montar](/pt/nas-caseiro-o-que-e-para-que-serve-e-quando-vale-a-pena-montar) para separar com clareza o papel do sistema operacional e o papel do armazenamento redundante.

## Nextcloud AIO, Docker Compose tradicional ou Snap: qual escolher

Hoje existem três caminhos populares para instalar o Nextcloud em casa. Escolher o formato certo no começo poupa horas de depuração com permissões de pasta e certificados expirados.

| Método de instalação | Facilidade inicial | Manutenção | Melhor cenário de uso |
| :--- | :--- | :--- | :--- |
| Nextcloud All-in-One (AIO) | Alta, com interface web guiada | Muito simples, atualiza banco, Redis e backup integrado | Escolha recomendada para a maioria dos homelabs com Docker |
| Docker Compose manual | Média, exige montar serviço web, PostgreSQL, Redis e cron | Flexível, porém você ajusta PHP, cron e upgrades na mão | Quem já domina Docker e quer controle fino de cada arquivo |
| Pacote Snap no Ubuntu | Muito alta, instala com um comando | Automática, mas rígida para customizações avançadas | Testes rápidos em uma máquina dedicada exclusivamente ao Nextcloud |

Se você deu os primeiros passos em contêineres há pouco tempo no guia [Docker para iniciantes: seu primeiro container em 30 minutos](/pt/docker-para-iniciantes-seu-primeiro-container-em-30-minutos), comece pelo Nextcloud AIO. Ele já sobe o banco de dados PostgreSQL ajustado, o cache Redis, o agendador de tarefas em segundo plano (cron) e a ferramenta de backup Borg sem obrigar você a editar dez arquivos de configuração na primeira noite.

## Checklist de implantação limpa para a família usar sem reclamar

Instalar o servidor é apenas metade do trabalho. A outra metade é deixar tudo tão fluido no dia a dia que ninguém da casa tenha vontade de voltar para o envio de arquivos por aplicativo de mensagem.

### 1. Separe cada pessoa em uma conta própria

Nunca crie um único login compartilhado para a casa inteira. Cada adulto e adolescente deve ter seu usuário com senha forte e autenticação em duas etapas ativada dentro das configurações de segurança do Nextcloud. Para contas da casa, boletos e viagens em conjunto, crie uma pasta chamada `Familia` e compartilhe com permissões de edição entre os perfis.

### 2. Decida como será o acesso fora de casa

Você tem duas rotas principais para acessar seus arquivos na rua:

- **Acesso via VPN privada (como Tailscale ou WireGuard):** você não precisa abrir portas no roteador nem expor a tela de login do Nextcloud para a internet inteira. É a opção mais tranquila para começar e reduz drasticamente a superfície de ataque.
- **Domínio próprio com proxy reverso e HTTPS:** necessário quando você quer enviar links públicos de pastas para parentes ou clientes baixarem arquivos sem precisar instalar VPN no celular deles. Nesse caso, proteja o login com 2FA, limite tentativas erradas e mantenha o sistema sempre atualizado.

### 3. Configure sincronização seletiva nos computadores

O cliente oficial do Nextcloud para Windows, macOS e Linux oferece o recurso de arquivos virtuais (Virtual Files). Em vez de entupir o SSD de 256 GB do notebook com 800 GB de vídeos antigos da família, o sistema mostra todas as pastas no gerenciador de arquivos e baixa sob demanda apenas o documento que você abrir.

### 4. Ative calendário e contatos com padrão aberto

No aplicativo web do Nextcloud, instale os aplicativos oficiais **Calendar** e **Contacts** pela loja interna. Depois conecte seus aparelhos:

- **iPhone e iPad:** o iOS suporta CalDAV e CardDAV nativamente em Ajustes, bastando colar o endereço do servidor e uma senha de aplicativo gerada no painel de segurança do Nextcloud.
- **Android:** use o aplicativo aberto **DAVx5** para sincronizar a agenda e os contatos do Nextcloud direto com o app de calendário e o discador padrão do telefone.
- **Computador:** Thunderbird, Calendário do macOS e clientes modernos aceitam os mesmos links CalDAV e CardDAV sem gambiarras.

### 5. Ajuste o envio de fotos do celular com realismo

O aplicativo oficial do Nextcloud para Android e iOS possui o recurso **Envio Automático** (Auto Upload). Configure-o para enviar apenas no Wi-Fi e, se preferir economizar bateria, somente quando o celular estiver carregando. Organize o destino por ano e mês (`Fotos/2025/05`) para evitar uma única pasta com vinte mil arquivos que deixa qualquer tela lenta ao abrir.

Se a galeria da casa já passa de 15 mil fotos e vídeos e você faz questão de busca rápida por rosto, mapa e linha do tempo instantânea igual ao celular, vale combinar duas peças no mesmo servidor: o Nextcloud cuida de documentos, planilhas, calendário e contatos, enquanto a galeria fica em um serviço dedicado como explicado em [Immich: alternativa self-hosted ao Google Fotos, sem abrir mão da busca](/pt/immich-alternativa-self-hosted-ao-google-fotos-sem-abrir-mao-da-busca).

### 6. Proteja o servidor com backup de verdade

Espelhamento de discos (RAID) evita parar o serviço quando um HD quebra, mas não salva você se alguém apagar a pasta de documentos por engano e a exclusão sincronizar para todos os computadores. Aplique a estratégia detalhada em [Backup 3-2-1 no homelab: a regra que evita perder tudo de uma vez](/pt/backup-3-2-1-no-homelab-a-regra-que-evita-perder-tudo-de-uma-vez): mantenha os dados no servidor, salve uma cópia diária em outro disco local e envie uma cópia criptografada para fora de casa (um HD na casa de um familiar ou nuvem de backup criptografada).

Além disso, se você já roda filtro DNS na rede interna como em [Pi-hole na rede inteira: bloqueie anúncios e rastreadores para todos](/pt/pi-hole-na-rede-inteira-bloqueie-anuncios-e-rastreadores-para-todos), pode criar um registro de DNS local apontando o endereço do seu Nextcloud direto para o IP interno do servidor, evitando que o tráfego de casa dê volta pela internet.

## Oito erros que travam o Nextcloud e como evitar

1. **Instalar dezenas de apps na loja logo no primeiro dia:** quanto mais extensões ativas, mais lento fica o painel e maior o risco de quebra nas atualizações. Comece só com Files, Calendar, Contacts e Notes.
2. **Deixar o banco em SQLite:** o SQLite serve apenas para teste de cinco minutos. Em uso real, use sempre PostgreSQL ou MariaDB.
3. **Esquecer o cron em segundo plano:** deixar a atualização de tarefas no modo AJAX faz a interface engasgar a cada clique. Confirme no painel administrativo que o cron do sistema está ativo.
4. **Expor a porta 80 sem HTTPS:** nunca envie senhas e documentos em texto puro. Use HTTPS válido ou túnel VPN criptografado.
5. **Ignorar avisos de segurança do painel:** a aba Configurações de Administração, Visão Geral lista exatamente o que falta ajustar (memória do PHP, cabeçalhos HTTP, índices de banco). Resolva os alertas amarelos antes de migrar todos os dados.
6. **Não testar a restauração do backup:** um backup que nunca foi restaurado em teste é apenas uma promessa. Faça pelo menos um teste de recuperação de uma pasta crítica.
7. **Sincronizar pastas de jogos ou máquinas virtuais:** arquivos que mudam a cada segundo geram conflitos constantes e consomem disco à toa.
8. **Desligar o servidor puxando da tomada:** desligamentos bruscos corrompem banco de dados. Sempre desligue pelo sistema operacional e considere um nobreak simples se a luz oscila muito na sua rua.

## Perguntas frequentes

### O Nextcloud é realmente gratuito para uso doméstico?

Sim. O servidor Nextcloud Community, os aplicativos para Windows, macOS, Linux, Android e iOS, além dos módulos de calendário, contatos e notas, são software livre sem mensalidade. Você paga apenas pelo hardware, pelos discos que escolher e pela energia elétrica do servidor em casa.

### Preciso ter IP fixo da operadora para acessar o Nextcloud fora de casa?

Não. A maioria das conexões residenciais no Brasil usa IP dinâmico ou CGNAT. Com uma VPN mesh como Tailscale ou WireGuard em VPS barato, você acessa sua nuvem de qualquer lugar sem precisar pedir IP fixo nem abrir portas no roteador da operadora.

### Dá para editar arquivos do Word e Excel direto no navegador?

Sim. O Nextcloud integra oficialmente com o Nextcloud Office (baseado em Collabora Online) ou OnlyOffice. No Nextcloud AIO, ativar o Nextcloud Office exige apenas marcar uma caixa na tela de instalação, desde que o servidor tenha memória RAM suficiente (idealmente 8 GB ou mais).

### Se meu servidor ficar sem luz, perco os arquivos que estavam no notebook?

Não. Os arquivos já sincronizados fisicamente no computador continuam acessíveis offline, e as alterações feitas enquanto o servidor está desligado sobem automaticamente assim que a energia e a rede voltam. Apenas arquivos deixados em modo virtual (somente nuvem) aguardam o retorno do servidor para abrir.

### Posso usar o Nextcloud apenas dentro do Wi-Fi de casa, sem expor nada para a internet?

Pode, e essa é uma ótima maneira de começar. Você sincroniza fotos, documentos e calendário sempre que chega em casa e conecta no Wi-Fi local, com risco mínimo de exposição externa. Quando sentir confiança na manutenção, adiciona o acesso remoto via VPN.

## Fontes consultadas

- Nextcloud Official Documentation: All-in-One (AIO) & Administration Manual (https://docs.nextcloud.com/)
- Nextcloud All-in-One Official GitHub Repository (https://github.com/nextcloud/all-in-one)
- DAVx5 Official Documentation: CalDAV and CardDAV Sync for Android (https://www.davx5.com/manual/)

## Próximo passo

Antes de comprar discos para sua nuvem própria, simule a capacidade útil e a folga de segurança na [Calculadora de NAS e RAID](/pt/ferramentas/calculadora-nas-raid) e revise o plano geral do servidor em [O que é homelab e como começar do zero com o que você já tem](/pt/o-que-e-homelab-e-como-comecar-do-zero-com-o-que-voce-ja-tem). Se o seu foco principal também inclui substituir o Google Fotos com busca inteligente, siga para [Immich: alternativa self-hosted ao Google Fotos, sem abrir mão da busca](/pt/immich-alternativa-self-hosted-ao-google-fotos-sem-abrir-mao-da-busca) ou explore outros guias em [Homelab, Self-hosting e NAS](/pt/homelab-self-hosting-nas).
