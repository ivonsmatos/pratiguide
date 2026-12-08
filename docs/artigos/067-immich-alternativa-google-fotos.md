# Immich: alternativa self-hosted ao Google Fotos, sem abrir mão da busca

**Resposta direta:** O Immich é hoje a alternativa self-hosted mais próxima da experiência do Google Fotos: ele oferece aplicativo móvel com envio automático da câmera, linha do tempo ultra rápida, busca por rosto, busca por contexto ("praia", "cachorro", "nota fiscal") e mapa de locais rodando 100% no seu servidor em casa via Docker. Ele só exige dois cuidados essenciais antes de cancelar sua nuvem paga: manter backup 3-2-1 fora do servidor e acompanhar as notas de atualização antes de atualizar os contêineres.

## O essencial em quatro pontos

1. **Experiência moderna que a família realmente aceita:** diferentemente de galerias antigas baseadas apenas em pastas, o Immich tem interface fluida no celular e no navegador que lembra o Google Fotos desde o primeiro dia.
2. **Inteligência artificial rodando localmente na sua casa:** reconhecimento facial, agrupamento de pessoas e busca inteligente por descrição (CLIP) acontecem dentro do seu próprio servidor, sem enviar fotos para terceiros.
3. **Sem mensalidade por espaço, mas com responsabilidade de backup:** você paga apenas pelos discos do seu homelab, mas jamais deve apagar fotos originais do celular ou da nuvem antes de ter uma cópia externa testada.
4. **Combina muito bem com o Nextcloud:** muitas famílias usam o Immich exclusivamente para fotos e vídeos e deixam documentos, planilhas e calendário no Nextcloud, obtendo o melhor de cada ferramenta.

## Por que o Immich virou o queridinho dos homelabs

Quem tenta sair do Google Fotos ou do iCloud descobre rápido que guardar imagens em uma pasta comum de rede não resolve o problema real. O que prende a maioria das pessoas às nuvens pagas não é só o espaço em disco, mas a conveniência: abrir o celular na mesa de jantar, digitar "aniversário da vovó" ou tocar no rosto do filho e encontrar a foto certa em dois segundos.

Durante anos, as alternativas caseiras eram lentas ao carregar miniaturas ou obrigavam a organizar tudo manualmente por nome de arquivo. O **Immich** mudou esse patamar ao combinar um banco de dados PostgreSQL otimizado, aplicativo nativo para Android e iOS e modelos locais de aprendizado de máquina. Se você já iniciou seu servidor seguindo [O que é homelab e como começar do zero com o que você já tem](/pt/o-que-e-homelab-e-como-comecar-do-zero-com-o-que-voce-ja-tem), o Immich é provavelmente o serviço que mais rapidamente paga o investimento em hardware.

## Perguntas e respostas para decidir se o Immich serve para você

### Como o Immich se compara ao Google Fotos e ao Nextcloud?

Cada opção resolve melhor uma necessidade específica. Veja a comparação prática:

| Critério | Google Fotos | Immich (self-hosted) | Nextcloud (módulo Fotos) |
| :--- | :--- | :--- | :--- |
| Velocidade da linha do tempo (30 mil+ fotos) | Excelente | Excelente (rolagem fluida e miniaturas rápidas) | Média a lenta em coleções muito grandes |
| Busca por rosto e por texto ("gato", "bolo") | Excelente (na nuvem da Google) | Muito boa (100% local via machine learning) | Básica (depende de extensões extras) |
| Privacidade dos dados | Arquivos processados em servidores comerciais | Arquivos e modelos de IA rodam dentro da sua casa | Arquivos 100% privados na sua rede |
| Custo para 2 TB de fotos e vídeos | Assinatura mensal perpétua | Apenas o custo único dos seus discos e energia | Apenas o custo único dos seus discos e energia |
| Manutenção | Zero | Baixa a média (atualizar Docker e cuidar do backup) | Média (atualizar contêiner e apps) |

Se você também precisa substituir o Google Drive, calendário e contatos, vale ler o comparativo em [Nextcloud em casa: nuvem própria para arquivos, fotos e calendário](/pt/nextcloud-em-casa-nuvem-propria-para-arquivos-fotos-e-calendario). Na prática, rodar Nextcloud para documentos e Immich para fotos no mesmo mini PC é uma das arquiteturas domésticas mais redondas que existem.

### Qual hardware é necessário para rodar o Immich sem travar?

O Immich é surpreendentemente leve no uso diário, mas consome bastante processador (e memória RAM) **na primeira semana**, quando você importa 20 mil fotos antigas e o servidor precisa gerar miniaturas, transcodificar vídeos e rodar o reconhecimento facial em tudo.

- **Memória RAM:** o mínimo aceitável é 4 GB, mas **8 GB** (ou 16 GB se houver outros serviços no servidor) garante que o contêiner de machine learning não trave durante importações grandes.
- **Processador:** um mini PC Intel N100 ou Core i3/i5 usado dá conta com folga e ainda permite aceleração por hardware (Quick Sync) para converter vídeos pesados do celular rapidamente.
- **Armazenamento:** deixe o banco de dados PostgreSQL e as miniaturas em **SSD** para que a rolagem no celular seja instantânea; os arquivos originais pesados (fotos RAW e vídeos 4K) podem ficar em HDs maiores dimensionados na [Calculadora de NAS e RAID](/pt/ferramentas/calculadora-nas-raid).
- **Placa de vídeo dedicada é obrigatória?** Não. Sem GPU dedicada, o primeiro processamento de 30 mil fotos pode levar uma madrugada ou um fim de semana inteiro, mas depois disso cada foto nova enviada do celular é processada em poucos segundos pela CPU.

### O Immich já é estável o suficiente para substituir a nuvem principal?

O projeto amadureceu muito desde 2024 e hoje alcançou maturidade de produção (com versões estáveis bem documentadas e milhões de instalações). Mesmo assim, o próprio time do Immich lembra uma regra de ouro que vale para **qualquer** sistema self-hosted: nunca confie as memórias insubstituíveis da família a uma única cópia em um único servidor.

Antes de cancelar o plano pago, teste o Immich em paralelo por 30 a 60 dias. Durante esse período, mantenha o envio automático ligado no celular, confira se todos da família se adaptaram e valide sua rotina externa seguindo [Backup 3-2-1 no homelab: a regra que evita perder tudo de uma vez](/pt/backup-3-2-1-no-homelab-a-regra-que-evita-perder-tudo-de-uma-vez).

### Como trazer todo o meu histórico do Google Fotos para o Immich sem perder datas e álbuns?

Você não precisa baixar e reenviar fotos uma por uma pelo navegador. O caminho limpo é:

1. Peça uma exportação completa do seu acervo pelo **Google Takeout** selecionando apenas o Google Fotos (escolha arquivos `.zip` de 10 GB ou 50 GB para facilitar o download).
2. Baixe os arquivos no computador e use a ferramenta oficial de linha de comando **`immich-cli`** ou a ferramenta comunitária **`immich-go`** (muito popular porque lê direto os `.zip` do Google Takeout, junta os metadados `.json` de data/localização que o Google separa das imagens e recria seus álbuns automaticamente).
3. Deixe o servidor terminar as tarefas de miniaturas e reconhecimento facial na aba Administração > Tarefas.

### O Immich bagunça minhas pastas antigas ou eu posso manter minha própria organização?

Você tem duas escolhas muito bem pensadas:

- **Biblioteca gerenciada (padrão com Storage Template):** o Immich recebe as fotos do aplicativo móvel e organiza automaticamente em pastas limpas por ano e mês (`2025/2025-06/IMG_1234.jpg`), mantendo os arquivos originais intactos e legíveis em qualquer sistema operacional mesmo que um dia você deixe de usar o Immich.
- **Bibliotecas externas (External Libraries):** se você já tem um HD organizado há 15 anos em pastas como `Viagens/2018-Gramado`, pode montar essa pasta no Immich em modo somente leitura. Ele indexa, cria busca por rosto e mostra tudo na linha do tempo sem mover nem renomear um único arquivo original.

### Posso compartilhar álbuns com familiares que não moram comigo?

Sim. Dentro de casa, cada morador tem sua conta própria (com galeria privada por padrão) e vocês podem ativar o recurso **Compartilhamento com Parceiro** (Partner Sharing) para que marido e mulher vejam as fotos dos filhos automaticamente na mesma linha do tempo.

Para parentes fora de casa (como avós), existem dois jeitos: criar uma conta para eles com acesso via domínio próprio com HTTPS (atrás de proxy reverso) ou gerar um **link público de álbum** protegido por senha e data de validade. Se você prefere não abrir portas na internet e quer manter tudo restrito à família, uma VPN privada como Tailscale no celular dos moradores resolve o acesso remoto com risco mínimo.

### Como funciona o backup de verdade no Immich?

No Immich, existem duas coisas distintas que precisam de cópia de segurança:

1. **A pasta de arquivos originais (`UPLOAD_LOCATION/library` e `upload`):** são suas fotos e vídeos reais. Você não precisa fazer backup das pastas `thumbs` e `encoded-video` (que o Immich recria sozinho a qualquer momento), economizando muito espaço no backup externo.
2. **O dump do banco de dados PostgreSQL:** o próprio Immich gera automaticamente dumps diários do banco na pasta `backups` dentro do diretório de dados. É nele que ficam seus álbuns, nomes das pessoas reconhecidas, favoritos e histórico.

Inclua a pasta de fotos originais e a pasta de dumps do banco na sua rotina criptografada de backup para fora de casa (HD externo guardado em outro endereço ou nuvem de backup criptografada como Backblaze B2 / Hetzner Storage Box via Restic ou Borg).

## Cinco cuidados antes de migrar a família inteira

- **Fixe a versão no `docker-compose.yml`:** em vez de atualizar no escuro, leia sempre as notas da versão (Release Notes) no GitHub oficial antes de rodar `docker compose pull && docker compose up -d` para não ser pego por mudanças de variáveis de ambiente.
- **Configure envio automático no Wi-Fi primeiro:** no aplicativo móvel, ajuste o backup em segundo plano para subir preferencialmente no Wi-Fi e com bateria suficiente, evitando drenar o plano de dados móveis no primeiro envio.
- **Não apague o Google Fotos no mesmo dia:** rode ambos em paralelo por pelo menos um mês para confirmar que as fotos novas do Android e do iPhone estão subindo sem falhas.
- **Teste a recuperação do backup:** simule copiar uma pasta de fotos e um dump de banco de volta para confirmar que você sabe restaurar caso o SSD do servidor falhe.
- **Combine acesso local rápido com DNS interno:** se você já usa [Pi-hole na rede inteira: bloqueie anúncios e rastreadores para todos](/pt/pi-hole-na-rede-inteira-bloqueie-anuncios-e-rastreadores-para-todos), configure o app do Immich com alternância automática de rede (URL local quando estiver no Wi-Fi de casa e URL remota na rua) para enviar vídeos 4K na velocidade máxima da sua rede local.

## Perguntas frequentes

### O Immich funciona bem no iPhone (inclusive Live Photos e formato HEIC)?

Sim. O aplicativo oficial do Immich para iOS oferece suporte a fotos em HEIC, vídeos em alta resolução e Live Photos (preservando a imagem e o pequeno trecho de vídeo). A única limitação do próprio iOS é que o sistema restringe processos longos em segundo plano: na primeira sincronização com milhares de fotos, deixe o app aberto na tela com o aparelho no carregador durante a noite.

### Se eu parar de usar o Immich no futuro, minhas fotos ficam presas em formato proprietário?

Não. O Immich salva seus arquivos originais exatamente no formato em que saíram da câmera (`.jpg`, `.heic`, `.mp4`, `.mov`), sem alterar qualidade nem trancar em banco fechado. Se você ativar o Storage Template por ano e mês, consegue abrir toda a coleção direto pelo gerenciador de arquivos do Windows, Mac ou Linux.

### O reconhecimento facial envia dados biométricos para alguma empresa?

Não. Os modelos de detecção de rosto e busca inteligente rodam localmente no contêiner `immich-machine-learning` dentro da sua rede doméstica. Nenhuma foto sai da sua casa para treinamento ou processamento externo.

### Consigo rodar o Immich em um Raspberry Pi 4?

Consegue para coleções pequenas e médias, desde que o banco de dados e os arquivos fiquem em SSD USB (nunca em cartão microSD) e você tenha 4 GB ou 8 GB de RAM. Porém, o processamento inicial de inteligência artificial no Raspberry Pi é bem mais lento do que em um mini PC x86 (como Intel N100); uma alternativa inteligente é rodar o serviço de machine learning temporariamente no seu computador principal apenas durante a importação inicial e depois voltar para o Raspberry Pi.

## Fontes consultadas

- Immich Official Documentation: Installation, Backup and Restore (https://immich.app/docs/overview/introduction)
- Immich Official GitHub Repository and Release Notes (https://github.com/immich-app/immich)
- immich-go: Bulk Upload and Google Takeout Migration Tool (https://github.com/simulot/immich-go)

## Próximo passo

Dimensione o espaço e a redundância dos seus discos antes de migrar anos de vídeos na [Calculadora de NAS e RAID](/pt/ferramentas/calculadora-nas-raid) e revise a estratégia completa de servidor em [O que é homelab e como começar do zero com o que você já tem](/pt/o-que-e-homelab-e-como-comecar-do-zero-com-o-que-voce-ja-tem). Com arquivos e fotos sob controle na sua casa, dê o próximo passo de autonomia digital em [Vaultwarden: cofre de senhas da família hospedado por você](/pt/vaultwarden-cofre-de-senhas-da-familia-hospedado-por-voce) ou explore todos os guias em [Homelab, Self-hosting e NAS](/pt/homelab-self-hosting-nas).
