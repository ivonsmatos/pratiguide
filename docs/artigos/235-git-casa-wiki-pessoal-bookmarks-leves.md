# Git em casa, wiki pessoal e bookmarks: serviços leves que valem o clique

**Resposta direta:** Você não precisa de um servidor gigante para tirar proveito real de um homelab no dia a dia. Três serviços ultraleves que rodam juntos consumindo menos de 600 MB de RAM em Docker transformam sua produtividade pessoal: um servidor Git privado (Forgejo ou Gitea) para guardar scripts e configurações da casa com histórico, uma wiki pessoal (BookStack ou Outline/SilverBullet) para documentar senhas de rede, manuais e rotinas, e um gerenciador de bookmarks com cópia local (Linkding ou Karakeep/Hoarder) para nunca mais perder links que saem do ar.

---

## Pontos-chave

1. Serviços leves de organização pessoal (Git + Wiki + Bookmarks) consomem pouquíssima CPU e memória, rodando com folga até em um Raspberry Pi, mini PC básico ou VM pequena.
2. **Forgejo** (fork comunitário do Gitea) permite versionar seus arquivos `docker-compose.yml`, scripts de backup e configurações do Home Assistant sem depender de repositórios na nuvem.
3. Uma **wiki pessoal** (como BookStack ou Wiki.js) centraliza a documentação técnica da casa (mapa de IPs, procedimentos de restauração, notas de projetos) com busca instantânea.
4. Um gerenciador de **bookmarks self-hosted** (como Linkding ou Karakeep) salva tags, resumos e até snapshots HTML das páginas para que um link importante nunca vire "Erro 404".

---

## Por que serviços leves são os que você mais usa no homelab

Muita gente monta um homelab pensando só em filmes 4K ou nuvens pesadas de dezenas de gigabytes. Mas, passado o entusiasmo inicial, os serviços que mais economizam tempo **toda semana** costumam ser três ferramentas pequenas, silenciosas e instantâneas:

1. **Git privado local:** onde ficam seus arquivos `docker-compose.yml`, scripts de automação, configurações do roteador e projetos pessoais, com histórico completo de cada mudança.
2. **Wiki pessoal / base de conhecimento:** onde você anota "como configurei o ZFS", "qual é o IP da impressora", "como restaurar o Home Assistant" e procedimentos da família.
3. **Bookmarks com arquivamento:** onde você salva tutoriais, receitas, referências de compras e artigos técnicos sem lotar 400 abas abertas no navegador nem depender de um serviço de favoritos que pode fechar.

O melhor: os três juntos rodam em [Docker](/pt/docker-para-iniciantes-seu-primeiro-container-em-30-minutos) usando SQLite (sem precisar subir três bancos pesados separados), ocupam menos de 1 GB de disco no início e ficam ridiculamente fáceis de incluir no seu [backup 3-2-1 no homelab](/pt/backup-3-2-1-no-homelab-a-regra-que-evita-perder-tudo-de-uma-vez).

---

## Comparativo rápido das melhores opções leves

| Categoria | Opção mais leve e direta | Alternativa mais rica em recursos | Banco de dados | Consumo típico de RAM |
| :--- | :--- | :--- | :--- | :--- |
| **Git em casa** | **Forgejo** (ou **Gitea**) | **GitLab CE** (muito pesado, exige 4–8 GB RAM; evite em mini PC pequeno) | SQLite ou PostgreSQL | 120 a 250 MB |
| **Wiki pessoal** | **SilverBullet** ou **Docmost** | **BookStack** (estantes, livros e capítulos) ou **Wiki.js** | Markdown local / MariaDB / SQLite | 80 a 250 MB |
| **Bookmarks e links** | **Linkding** (minimalista, ultrarrápido) | **Karakeep** (antigo Hoarder, com print/PDF e tags automáticas) ou **Wallabag** | SQLite | 50 a 200 MB |

---

## 1. Git em casa com Forgejo: versionamento real da sua infraestrutura

Se você edita um arquivo `docker-compose.yml` ou uma automação na sexta à noite e no sábado algo parou de funcionar, o Git responde em dois segundos **exatamente qual linha mudou** e permite voltar atrás com um comando.

O **Forgejo** (um fork 100% livre e mantido pela comunidade do Gitea) oferece interface web estilo GitHub, issues, pull requests, wiki por repositório, espelhamento automático (mirror) de repositórios públicos do GitHub e até CI/CD (Forgejo Actions), tudo em um único binário Go super leve.

**O que vale guardar no seu Forgejo doméstico:**
- Repositório `homelab-compose`: todos os seus `docker-compose.yml` (sempre deixando senhas fora do Git em arquivos `.env` listados no `.gitignore`).
- Repositório `home-assistant-config`: cópia versionada dos arquivos YAML e blueprints da automação.
- Espelhos (mirrors) somente leitura de ferramentas open source críticas que você usa, garantindo que você não fique na mão se o autor apagar o repositório original.

---

## 2. Wiki pessoal: o manual de sobrevivência da sua casa

Sabe aquela sensação de resolver um problema chato no Linux ou no roteador hoje e, seis meses depois, esquecer completamente qual comando usou? Uma wiki pessoal elimina esse retrabalho de vez.

- **BookStack:** excelente para quem gosta de organização visual em **Estantes > Livros > Capítulos > Páginas** (por exemplo: Estante "Homelab", Livro "Rede e Backup", Capítulo "Restauração"). Tem editor visual muito amigável até para outros moradores da casa.
- **SilverBullet / Trilium / Outline:** ótimos para quem prefere escrever direto em Markdown puro com links internos (`[[pagina]]`), atalhos de teclado rápidos e arquivos fáceis de ler fora do programa.

**Três páginas que se pagam na primeira semana:**
1. **Mapa da rede doméstica:** tabela com IP fixo, MAC, porta e função de cada servidor, impressora, câmera e ponto de acesso.
2. **Folha de restauração de emergência:** passo a passo de como subir o servidor do zero após falha de disco.
3. **Inventário e garantias da casa:** linkando modelos de equipamentos, senhas de Wi-Fi de visitas e datas de manutenção.

---

## 3. Bookmarks self-hosted com Linkding: adeus links quebrados

Os favoritos do navegador ficam presos a uma conta, viram uma bagunça sem busca decente e morrem quando o site original sai do ar.

O **Linkding** resolve isso com elegância absurda:
- Interface limpa, sem distrações, com busca instantânea por título, descrição e `#tags`.
- Extensão oficial para Chrome, Firefox e Edge (1 clique para salvar qualquer página).
- **Arquivamento local automático (via SingleFile ou Wayback Machine):** guarda uma cópia HTML estática da página no seu próprio servidor. Se o tutorial ou receita sair do ar ano que vem, sua cópia continua abrindo normalmente na rede local.

---

## Stack enxuta pronta em Docker Compose (os 3 serviços juntos)

Veja como subir **Forgejo + Linkding** (com SQLite, zero banco externo complexo) em menos de 5 minutos:

```yaml
services:
  forgejo:
    image: codeberg.org/forgejo/forgejo:10
    container_name: forgejo
    restart: unless-stopped
    environment:
      - USER_UID=1000
      - USER_GID=1000
      - FORGEJO__database__DB_TYPE=sqlite3
    volumes:
      - ./forgejo-data:/data
      - /etc/timezone:/etc/timezone:ro
      - /etc/localtime:/etc/localtime:ro
    ports:
      - "3001:3000"
      - "2222:22"

  linkding:
    image: sissbruecker/linkding:latest-plus
    container_name: linkding
    restart: unless-stopped
    volumes:
      - ./linkding-data:/etc/linkding/data
    ports:
      - "9090:9090"
```

*(A tag `latest-plus` do Linkding já inclui o navegador interno para gerar snapshots HTML das páginas salvas.)*

Para acessar esses serviços fora de casa (no trabalho ou no celular) sem abrir portas no roteador, basta conectá-los via [Tailscale ou VPN segura](/pt/acesso-remoto-seguro-ao-homelab-vpn-tailscale-e-o-que-evitar-expor).

---

## Como manter backups simples dos três serviços

Como Forgejo (com SQLite), Linkding e wikis baseadas em arquivos/SQLite guardam tudo em pequenas pastas locais, o backup é trivial:
1. Agende um dump limpo do SQLite (`sqlite3 db.sqlite ".backup backup.sqlite"`) ou pare os containers por 15 segundos de madrugada antes da cópia diária com Restic ou Borg.
2. Envie a cópia criptografada para o seu HD externo e para a nuvem externa. Como os dados são majoritariamente texto, código e HTML compactado, **anos inteiros de histórico costumam ocupar menos de 500 MB**.

---

## Perguntas frequentes

### Se eu já uso GitHub gratuito, por que ter Forgejo em casa?
O GitHub continua ótimo para projetos públicos e colaboração aberta. O Forgejo em casa brilha para **arquivos privados da sua infraestrutura doméstica**, testes locais ultrarrápidos em rede Gigabit, espelhos de segurança caso algum repositório externo desapareça e independência total se sua internet cair.

### Não dá para usar Obsidian sincronizado no lugar de uma wiki web?
Dá perfeitamente! Se você prefere editar notas offline no celular e no computador em arquivos Markdown puros, o Obsidian (sincronizado via Syncthing ou [Nextcloud](/pt/nextcloud-em-casa-nuvem-propria-para-arquivos-fotos-e-calendario)) é fantástico. Já uma wiki web (BookStack, SilverBullet) leva vantagem quando você quer abrir uma referência em qualquer navegador da casa sem instalar aplicativo.

### Quantos watts a mais esses três serviços gastam no meu mini PC?
Praticamente zero. Enquanto ficam ociosos aguardando acesso, Forgejo, Linkding e uma wiki consomem menos de 1% de CPU, sem adicionar nenhum gasto perceptível na conta de luz do seu [mini PC de homelab](/pt/mini-pc-ou-pc-antigo-para-homelab-como-escolher-sem-gastar-a-toa).

---

## Próximo passo prático

Suba hoje apenas o **Linkding** (leva 2 minutos no Docker), importe os favoritos do seu navegador e salve os próximos 10 tutoriais que você ler com tags claras. Na semana seguinte, adicione o **Forgejo** para versionar seus `docker-compose.yml`. Em pouco tempo, esses serviços leves viram a espinha dorsal do seu homelab.
