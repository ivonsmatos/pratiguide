# Docker para iniciantes: seu primeiro container em 30 minutos

**Resposta direta:** Docker empacota cada aplicativo do seu servidor junto com todas as dependências em um contêiner isolado, permitindo instalar, atualizar ou remover serviços em segundos sem sujar o sistema operacional principal. Começando com **Docker Engine** e **Docker Compose** em Linux (Debian ou Ubuntu), você sobe seu primeiro serviço útil em menos de 30 minutos usando um único arquivo `compose.yaml` versionável e fácil de fazer backup.

## O essencial em quatro pontos

1. Um contêiner **não** é uma máquina virtual pesada: ele compartilha o kernel do Linux hospedeiro, inicia em poucos segundos e consome fração da memória RAM.
2. Nunca guarde dados importantes apenas "dentro" do contêiner; mapeie sempre **volumes** para pastas locais (como `./dados`), pois contêineres são feitos para serem destruídos e recriados nas atualizações.
3. Evite decorar comandos `docker run` quilométricos no terminal: use **Docker Compose (`compose.yaml`)** desde o primeiro dia para manter tudo documentado e reproduzível.
4. Combine cada pasta de contêineres com sua estratégia de [Backup 3-2-1 no homelab: a regra que evita perder tudo de uma vez](/pt/backup-3-2-1-no-homelab-a-regra-que-evita-perder-tudo-de-uma-vez) para poder reconstruir seu servidor inteiro em minutos se o SSD falhar.

## Por que Docker mudou o jeito de montar servidor em casa

Antes do Docker, instalar três aplicativos no mesmo servidor doméstico (por exemplo, um gerenciador de fotos, um bloqueador de anúncios na rede e uma biblioteca de livros) costumava virar dor de cabeça rapidamente. Um programa exigia Python 3.9, outro precisava de Python 3.12, um terceiro quebrava a versão do Node.js ou do PostgreSQL, e atualizar o Linux podia derrubar tudo de uma vez.

O Docker resolve esse problema criando **caixas isoladas (contêineres)** construídas a partir de **imagens** prontas. Pense na imagem como a receita lacrada de um prato e no contêiner como a refeição rodando na mesa. Cada serviço traz dentro da sua caixa exatamente as bibliotecas de que precisa, conversa com a rede apenas pelas portas que você autorizar e grava seus dados apenas nas pastas que você mapear.

Se você já escolheu seu mini PC ou computador antigo seguindo [O que é homelab e como começar do zero com o que você já tem](/pt/o-que-e-homelab-e-como-comecar-do-zero-com-o-que-voce-ja-tem), o Docker será o motor diário de quase tudo que você vai hospedar em casa.

## Os 4 conceitos que você realmente precisa entender (sem jargão)

| Termo Docker | Explicação prática no homelab | Analogia simples |
| :--- | :--- | :--- |
| Imagem (`image`) | Pacote somente leitura com o programa e suas dependências baixado do registro (ex.: `louislam/uptime-kuma:1`) | O instalador/molde oficial guardado na prateleira |
| Contêiner (`container`) | Instância viva rodando a partir da imagem; pode ser parada, apagada e recriada sem medo | O aplicativo aberto rodando a partir daquele molde |
| Volume (`volumes`) | Pasta do seu servidor conectada para dentro do contêiner (ex.: `./data:/app/data`) para os dados sobreviverem a atualizações | A gaveta física onde você guarda seus documentos fora do programa |
| Porta (`ports`) | Ponte entre a rede da sua casa e o aplicativo dentro do contêiner (ex.: `3001:3001` = `porta_no_servidor:porta_no_container`) | O ramal telefônico pelo qual você chama aquele serviço no navegador |

## Passo a passo: do Linux limpo ao primeiro serviço útil em 30 minutos

Para este primeiro teste, vamos subir o **Uptime Kuma** (um monitor local super leve e bonito que vigia se o roteador, impressora, NAS ou sites importantes estão no ar). Ele consome pouquíssima RAM, tem interface web amigável e funciona na hora.

### Passo 1: Instalar o Docker Engine oficial no Debian ou Ubuntu (8 min)
Evite instalar pacotes antigos do Docker que às vezes vêm nos repositórios padrão das distribuições (como `docker.io` desatualizado) ou via Snap no Ubuntu, pois o Snap traz restrições chatas de permissão em pastas fora de `/home`. Siga sempre o repositório oficial da Docker:
1. Atualize o sistema: `sudo apt update && sudo apt upgrade -y`
2. Instale os pacotes base (`ca-certificates` e `curl`) e siga o script ou repositório oficial documentado em `docs.docker.com/engine/install/`.
3. Inclua seu usuário comum no grupo `docker` (`sudo usermod -aG docker $USER`), feche o terminal SSH e entre novamente para rodar comandos `docker` sem precisar digitar `sudo` toda hora.
4. Confirme a instalação rodando `docker --version` e `docker compose version`. Ambos devem responder com números de versão sem erro.

### Passo 2: Organizar uma estrutura de pastas limpa (3 min)
Um hábito simples que salva horas no futuro é centralizar todos os seus projetos em uma única pasta raiz, como `/srv/docker` (ou `~/docker`). Crie uma subpasta para o primeiro serviço:
- `/srv/docker/uptime-kuma/`
Dentro dela ficarão apenas duas coisas: o arquivo `compose.yaml` e a subpasta `./data` onde o aplicativo salva o banco de dados. Quando você fizer backup de `/srv/docker`, leva o sistema inteiro de uma vez!

### Passo 3: Criar o arquivo `compose.yaml` (5 min)
Dentro de `/srv/docker/uptime-kuma/`, crie o arquivo `compose.yaml` (use `nano compose.yaml`) com estes campos essenciais:
- `services`: define o serviço `uptime-kuma`.
- `image: louislam/uptime-kuma:1` (dica de ouro: prefira fixar pelo menos a versão principal como `:1` em vez de `:latest` cego em serviços críticos, para não levar surpresa de atualização que quebra compatibilidade).
- `container_name: uptime-kuma`.
- `restart: unless-stopped` (garante que o serviço volte sozinho após uma queda de energia, a menos que você o tenha parado manualmente).
- `ports: ["3001:3001"]`.
- `volumes: ["./data:/app/data"]`.

### Passo 4: Subir o contêiner e abrir no navegador (4 min)
Na mesma pasta do arquivo `compose.yaml`, rode:
- `docker compose up -d`

O parâmetro `-d` (*detached*) deixa o contêiner rodando em segundo plano. O Docker baixa a imagem, cria a pasta `./data` e inicia o serviço em segundos. Confira se está tudo saudável com `docker compose ps` e abra no navegador do seu computador ou celular `http://IP-DO-SEU-SERVIDOR:3001`. Crie sua conta local no Uptime Kuma e adicione o IP do seu roteador para monitorar!

### Passo 5: Aprender os 5 comandos do dia a dia (10 min)
Com apenas cinco comandos do Docker Compose (sempre rodados dentro da pasta do serviço), você controla 95% da rotina do homelab:
1. `docker compose ps`: mostra se o contêiner está `Up` (rodando) ou reiniciando com erro.
2. `docker compose logs -f --tail=50`: acompanha em tempo real os registros do serviço para diagnosticar qualquer falha.
3. `docker compose pull && docker compose up -d`: baixa a versão atualizada da imagem e recria o contêiner preservando todos os seus dados na pasta `./data`.
4. `docker compose down`: para e remove o contêiner (sem apagar sua pasta `./data`!).
5. `docker image prune`: remove imagens antigas órfãs para liberar espaço no SSD.

## Quatro erros clássicos de quem está começando com Docker

1. **Esquecer o mapeamento de volume:** se você sobe um serviço sem `volumes`, tudo funciona maravilhosamente bem até o dia em que você atualiza a imagem. O contêiner antigo é apagado e leva 100% das suas configurações embora.
2. **Conflito de porta (`port is already allocated`):** dois contêineres não podem usar a mesma porta externa no servidor (por exemplo, dois apps tentando usar `8080:80`). A solução é simples: altere apenas o **lado esquerdo** do mapeamento (`8081:80`), mantendo intacta a porta interna à direita que o aplicativo espera!
3. **Colocar senhas em texto puro em repositórios públicos ou esquecer permissões de pasta:** use arquivos `.env` protegidos para senhas e verifique o usuário (`PUID`/`PGID`) em imagens que gravam arquivos compartilhados com o NAS.
4. **Expor portas aleatórias direto no roteador para a internet:** nunca abra `3001` ou outras portas de administração no *port forwarding* do roteador. Para acessar seus contêineres da rua, use uma VPN pessoal (como WireGuard ou Tailscale) ou um proxy reverso bem configurado com HTTPS e autenticação forte.

## Portainer ou Dockge: preciso de interface gráfica?

Você não precisa de painel gráfico para começar, mas se gostar de ver seus contêineres, logs e arquivos `compose.yaml` pelo navegador, o **Dockge** é excelente para iniciantes porque trabalha diretamente com arquivos `compose.yaml` padrão salvos nas suas pastas reais, sem esconder configurações em bancos internos proprietários. Assim você mantém controle total tanto pela tela quanto pelo terminal.

## Perguntas frequentes

### Preciso saber programar para usar Docker no homelab?
Não. Você não escreve código de programação para hospedar serviços com Docker: você apenas adapta pequenos arquivos de configuração em YAML (geralmente copiados da documentação oficial do projeto), escolhendo a porta e a pasta onde os dados serão salvos.

### Docker funciona em Windows ou é obrigatório usar Linux?
Embora exista o Docker Desktop para Windows e macOS (ótimo para estudo e desenvolvimento no notebook), para um servidor ligado 24 horas por dia o **Linux** (Debian, Ubuntu Server ou uma VM dentro do Proxmox) é muito mais leve, estável e consome uma fração da memória RAM.

### Se eu rodar `docker compose down`, perco meus arquivos?
Não, desde que seus dados estejam mapeados em volumes locais (como `./data:/app/data`) ou volumes nomeados e você **não** acrescente a flag `-v` (que remove volumes nomeados). O comando `down` apaga apenas o contêiner descartável e a rede temporária, mantendo todos os arquivos intactos na pasta.

### Quantos contêineres um mini PC simples com 8 GB de RAM aguenta?
Fácil de 15 a 30 contêineres leves simultâneos (Home Assistant, Pi-hole/AdGuard Home, Vaultwarden, Uptime Kuma, Syncthing, Paperless-ngx, Jellyfin sem transcodificação pesada). O consumo de RAM varia conforme o serviço, mas a maioria dos utilitários domésticos gasta entre 30 MB e 250 MB cada.

## Fontes consultadas

- Documentação oficial da Docker sobre instalação do Docker Engine em Linux e especificação do Docker Compose.
- Documentação oficial do projeto Uptime Kuma (exemplo de primeiro contêiner leve com volume persistente).
- Guias de boas práticas de segurança para contêineres da OWASP (Docker Security Cheat Sheet).

## Próximo passo

Instale o Docker Engine no seu servidor Linux, suba o Uptime Kuma na pasta `/srv/docker/uptime-kuma` e valide que o painel abre pela rede local e sobrevive a um `docker compose down && docker compose up -d`. Quando quiser dar o próximo salto para isolar múltiplos sistemas e máquinas virtuais no mesmo hardware, avance para [Proxmox VE passo a passo: virtualização gratuita em casa](/pt/proxmox-ve-passo-a-passo-virtualizacao-gratuita-em-casa) e explore [Homelab / Self-hosting / NAS](/pt/homelab-self-hosting-nas).
