# Pi-hole na rede inteira: bloqueie anúncios e rastreadores para todos

**Resposta direta:** O **Pi-hole** é um servidor DNS gratuito que roda no seu homelab (Raspberry Pi, mini PC ou contêiner Docker) e filtra domínios de anúncios, telemetria e rastreadores antes mesmo de eles chegarem aos celulares, Smart TVs, consoles e computadores da casa. Basta configurá-lo com IP fixo, apontar o servidor DNS do DHCP do seu roteador para ele e manter uma lista de bloqueio equilibrada (sem exagero) para a família ganhar navegação mais limpa e rápida sem quebrar sites nem aplicativos do dia a dia.

## O essencial em quatro pontos

1. **Bloqueio em nível de rede protege onde extensões não chegam:** Smart TVs, jogos de celular, aplicativos nativos e dispositivos IoT não aceitam extensões de navegador, mas todos consultam o DNS da rede local; o Pi-hole corta a telemetria desses aparelhos na raiz.
2. **O que o Pi-hole NÃO bloqueia:** anúncios servidos exatamente pelo mesmo domínio do vídeo principal (como anúncios dentro do app do YouTube na TV ou anúncios patrocinados dentro do Instagram) não podem ser bloqueados só via DNS sem quebrar o próprio serviço; para navegador no PC, combine Pi-hole + uBlock Origin.
3. **Nunca deixe a família sem internet se o servidor reiniciar:** sempre defina um IP fixo para o Pi-hole e saiba como reverter o DNS no roteador (ou tenha uma segunda instância de backup leve) caso precise desligar o homelab para manutenção.
4. **Comece com a lista padrão (ou uma lista bem curada como Hagezi Normal):** encher o Pi-hole com 2 milhões de domínios bloqueados no primeiro dia trava compras online, apps de banco e links de pesquisa patrocinada, gerando reclamação imediata em casa!

## Como o Pi-hole funciona em 30 segundos (sem jargão)

Toda vez que seu celular ou Smart TV quer abrir um site ou enviar dados de telemetria para um servidor de rastreamento, ele primeiro faz uma pergunta ao servidor **DNS** (*Domain Name System*, a "lista telefônica" da internet): *"Qual é o número IP de `ads.rastreador-exemplo.com`?"*.

Normalmente, o DNS da sua operadora responde o endereço real e o anúncio ou rastreador carrega. Quando você coloca o **Pi-hole** no meio desse caminho:
- Se o domínio for legítimo (ex.: `gov.br`, `youtube.com`, `banco.com.br`), o Pi-hole consulta o DNS externo escolhido por você (Cloudflare `1.1.1.1`, Quad9 `9.9.9.9` ou o seu próprio Unbound recursivo) e entrega o IP normalmente em poucos milissegundos (e guarda em cache para ficar ainda mais rápido!).
- Se o domínio estiver na lista de bloqueio (rastreadores, banners, telemetria de Smart TV, domínios de malware/phishing), o Pi-hole devolve **`0.0.0.0`** ("endereço inexistente"). O anúncio simplesmente nunca é baixado!

É um dos projetos mais leves e gratificantes de quem começou pelo guia [O que é homelab e como começar do zero com o que você já tem](/pt/o-que-e-homelab-e-como-comecar-do-zero-com-o-que-voce-ja-tem), consumindo menos de 100 MB de RAM!

## Pi-hole versus AdGuard Home: qual escolher no homelab?

Ambos são gratuitos, open-source e funcionam perfeitamente via Docker ou LXC no Proxmox:

| Critério | Pi-hole (v6) | AdGuard Home |
| :--- | :--- | :--- |
| Popularidade e tutoriais | Imensa comunidade, referência clássica de homelab | Comunidade muito grande e ativa |
| Recursos nativos de DNS criptografado (DoH / DoT) | Via Unbound ou cloudflared ao lado | Nativo na própria interface com 2 cliques |
| Bloqueio rápido por serviço (TikTok, Roblox, jogos por horário) | Exige grupos/listas manuais | Botões prontos de 1 clique por aplicativo/serviço |
| Leveza e interface | Extremamente leve; v6 trouxe servidor web integrado em C | Binário único em Go super leve e interface moderna |
| Controle por grupos (ex.: TV da sala vs celular dos pais) | Excelente sistema de **Groups** na barra lateral | Excelente controle por cliente (Client settings) |

Se você gosta de modularidade e quer aprender DNS a fundo (inclusive combinando com **Unbound** como resolvedor recursivo local), o **Pi-hole** é imbatível. Se prefere DNS-over-HTTPS e controle parental pronto com botões de um clique, o **AdGuard Home** também é excelente.

## Passo a passo: instalando o Pi-hole com Docker Compose em 15 minutos

Se você já domina a base de [Docker para iniciantes: seu primeiro container em 30 minutos](/pt/docker-para-iniciantes-seu-primeiro-container-em-30-minutos), siga estes cinco passos:

### Passo 1: Fixar o IP do servidor e liberar a porta 53 no Linux
1. Garanta que o seu servidor Linux tenha um **IP fixo na rede local** (por exemplo, `192.168.1.10`) configurado no sistema ou reservado no roteador.
2. **Atenção no Ubuntu Server:** o Ubuntu vem com o serviço `systemd-resolved` escutando na porta `53` por padrão, o que causa conflito ao subir o Pi-hole! Antes de rodar o Docker, desative o stub listener em `/etc/systemd/resolved.conf` definindo `DNSStubListener=no`, aponte `/etc/resolv.conf` para um DNS temporário (`1.1.1.1`) e reinicie o `systemd-resolved`.

### Passo 2: Subir o contêiner na pasta `/srv/docker/pihole`
No arquivo `compose.yaml` usando a imagem oficial `pihole/pihole:latest`:
- **Portas:** `53:53/tcp`, `53:53/udp` (DNS) e `8080:80/tcp` (painel web; usar `8080` evita conflito se você já tiver outro serviço na porta 80!).
- **Variáveis de ambiente:** defina `TZ: America/Sao_Paulo` e uma senha forte para o painel em `FTLCONF_webserver_api_password` (no Pi-hole v6).
- **Volumes:** `./etc-pihole:/etc/pihole` para salvar suas listas, regras e histórico entre atualizações.
- **Restart:** `unless-stopped`.

Rode `docker compose up -d` e abra `http://192.168.1.10:8080/admin` para confirmar que o painel entrou no ar!

### Passo 3: Testar em UM único aparelho antes de mudar a casa inteira!
**Regra de ouro da paz familiar:** nunca mude o DNS do roteador da casa antes de testar o Pi-hole primeiro no seu próprio notebook ou celular!
1. Nas configurações de Wi-Fi do seu celular (ou placa de rede do PC), mude o DNS temporariamente para manual e coloque `192.168.1.10`.
2. Abra 5 sites comuns e confira no painel **Query Log** do Pi-hole se as consultas estão aparecendo com bolinhas verdes (*OK*) e vermelhas (*Blocked*).

### Passo 4: Apontar o roteador da casa para o Pi-hole
Agora que está validado:
1. Acesse o painel do seu roteador doméstico (geralmente `192.168.1.1` ou `192.168.0.1`).
2. Procure **Rede Local (LAN) > Servidor DHCP > DNS Primário** e coloque o IP do Pi-hole (`192.168.1.10`).
3. **Atenção ao DNS Secundário:** muita gente coloca `192.168.1.10` no Primário e `8.8.8.8` no Secundário achando que o `8.8.8.8` só será usado se o Pi-hole cair. **Na prática, DNS secundário NÃO é apenas backup!** Celulares e Windows consultam os dois servidores o tempo todo, fazendo metade dos anúncios vazar pelo `8.8.8.8`. Deixe o campo Secundário em branco (ou aponte para uma segunda instância de Pi-hole de backup).
4. **Atenção ao IPv6:** se a sua operadora entrega IPv6 ativo na rede local, os celulares podem ignorar o Pi-hole IPv4 e consultar o DNS IPv6 da operadora! Configure também o endereço IPv6 local do Pi-hole no DNS do roteador (ou desative o anúncio de DNS IPv6 da operadora na LAN).

### Passo 5: Como lidar quando alguém reclamar "tal link não abriu!"
Acontece na primeira semana em toda casa: alguém pesquisa uma geladeira no Google e clica no primeiro link marcado como "Patrocinado", que usa um redirecionador de anúncios (`googleadservices.com`) bloqueado pelo Pi-hole!
- **Solução 1 (Grupo VIP sem bloqueio estrito):** no menu **Groups** do Pi-hole, você pode criar um grupo `Sem-Bloqueio` ou `Leve` e colocar o celular de quem trabalha com tráfego pago/anúncios nele, deixando o resto da casa protegido!
- **Solução 2 (Whitelist em 2 cliques):** abra **Query Log**, veja o domínio bloqueado em vermelho naquele segundo e clique em **Add to allowed domains** (ou use o botão **Disable Blocking > For 5 minutes** para destravar na hora).

## Listas recomendadas sem exagero

A lista padrão que vem instalada no Pi-hole (StevenBlack) já é excelente e segura. Se quiser um bloqueio ainda mais limpo (incluindo telemetria de Windows, Samsung/LG Smart TVs e domínios de phishing/malware) sem quebrar bancos brasileiros nem WhatsApp:
- **HaGeZi Multi NORMAL** (equilibrada e amplamente testada) ou **OISD Big** (famosa por praticamente zero falsos positivos no uso familiar!).
- Evite sair colando 15 listas aleatórias encontradas em fóruns: mais domínios na lista quase sempre significa mais sites legítimos quebrados, e não melhor proteção.

## Perguntas frequentes

### Se o meu homelab travar ou eu desligar o servidor, a casa inteira fica sem internet?
Se o único servidor DNS configurado no DHCP do roteador for o Pi-hole e ele desligar, os aparelhos não conseguirão traduzir nomes de sites até você religar o servidor ou voltar o DNS do roteador para automático. Por isso, quem leva o Pi-hole a sério no homelab costuma rodar **duas instâncias minúsculas** (por exemplo, uma no mini PC principal e uma segunda em um Raspberry Pi antigo ou segundo nó) e colocar os dois IPs no DHCP do roteador!

### O Pi-hole funciona quando saio de casa no 4G/5G?
Por padrão, ele funciona apenas dentro do Wi-Fi da sua casa. Porém, se você configurar **Tailscale** ou **WireGuard** no seu servidor doméstico apontando o DNS da VPN para o Pi-hole, seu celular continua bloqueando anúncios e rastreadores até na rua ou em hotéis!

### O Pi-hole consegue bloquear anúncios do YouTube na Smart TV?
Não de forma confiável. O YouTube entrega os vídeos de anúncio pelos mesmos domínios (`googlevideo.com`) que entregam o vídeo que você quer assistir: bloquear esse domínio impede os vídeos de carregarem. O Pi-hole brilha bloqueando banners em sites, rastreadores de aplicativos de celular, jogos cheios de propaganda e telemetria constante de Smart TVs!

### O Pi-hole consome muita internet ou deixa a conexão mais lenta?
Pelo contrário! Ele deixa a navegação ligeiramente **mais rápida** porque armazena em cache local as respostas DNS mais usadas da casa (respondendo em < 1 ms) e evita baixar megabytes de scripts de anúncios e vídeos ocultos de rastreamento em cada página.

## Fontes consultadas

- Documentação oficial do Pi-hole (`docs.pi-hole.net`): instalação via Docker, configuração de DHCP/DNS e gerenciamento de grupos.
- Projeto HaGeZi DNS Blocklists e OISD: listas curadas de bloqueio de anúncios, rastreadores e telemetria com baixo índice de falsos positivos.
- Documentação oficial do Unbound (NLnet Labs) para resolução DNS recursiva local.

## Próximo passo

Suba o Pi-hole via Docker Compose, teste primeiro no DNS manual do seu próprio celular olhando o **Query Log** e só depois aponte o DHCP do roteador da casa (mantendo a lista enxuta e criando um grupo de exceção se alguém trabalhar com anúncios). Para dar o próximo grande passo de independência no seu homelab, avance para [Nextcloud em casa: nuvem própria para arquivos, fotos e calendário](/pt/nextcloud-em-casa-nuvem-propria-para-arquivos-fotos-e-calendario) e explore [Homelab / Self-hosting / NAS](/pt/homelab-self-hosting-nas).
