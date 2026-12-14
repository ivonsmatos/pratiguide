# Plex, Jellyfin ou Emby: qual servidor de mídia combina com sua casa

**Resposta direta:** Escolha Jellyfin se você quer 100% gratuito, código aberto, privacidade local sem conta na nuvem e transcodificação por hardware sem pagar licença. Escolha Plex se prioriza aplicativos prontos em praticamente qualquer Smart TV antiga e compartilhamento fácil com familiares distantes (aceitando o modelo fechado e recursos pagos no Plex Pass). Escolha Emby se busca um meio-termo entre estabilidade de aplicativos e controle local, mas sem abrir mão de pagar o Emby Premiere para liberar transcodificação por hardware e apps móveis.

---

## Pontos-chave

1. Jellyfin é o único 100% gratuito e open source, liberando transcodificação por hardware (Intel Quick Sync, VA-API, NVENC), múltiplos usuários e aplicativos móveis sem mensalidade nem conta externa.
2. Plex tem a maior compatibilidade de aplicativos prontos em Smart TVs e facilidade para compartilhar com parentes fora de casa, mas depende de autenticação na nuvem e cobra Plex Pass para recursos avançados.
3. Emby oferece interface madura e menos dependência de conta central do que o Plex, porém exige licença Emby Premiere para desbloquear funções que no Jellyfin já vêm de graça.
4. O hardware do servidor (especialmente GPU integrada Intel Quick Sync) e a organização das pastas de mídia influenciam muito mais a fluidez no dia a dia do que pequenas diferenças visuais entre os três.

---

## O que os três fazem em comum (e onde eles realmente se separam)

Plex, Jellyfin e Emby resolvem o mesmo problema: pegar os filmes, séries, vídeos caseiros e músicas guardados no seu [NAS caseiro](/pt/nas-caseiro-o-que-e-para-que-serve-e-quando-vale-a-pena-montar) ou [mini PC de homelab](/pt/mini-pc-ou-pc-antigo-para-homelab-como-escolher-sem-gastar-a-toa) e transformá-los em uma interface estilo streaming (com capas, sinopses, legendas e retomada de onde você parou) acessível na TV, no celular e no navegador.

Curiosamente, os três têm história ligada: o Emby nasceu primeiro como alternativa fechada ao Plex, e o **Jellyfin surgiu como um fork 100% livre do Emby** quando o Emby fechou seu código. Por isso, a arquitetura é parecida, mas a filosofia de licenciamento, privacidade e ecossistema de aplicativos segue caminhos bem diferentes.

---

## Comparativo direto: Plex vs Jellyfin vs Emby

| Critério prático | Jellyfin | Plex | Emby |
| :--- | :--- | :--- | :--- |
| **Licença e modelo** | 100% open source e gratuito | Proprietário (freemium) | Proprietário (freemium) |
| **Transcodificação por hardware (GPU)** | Grátis | Exige **Plex Pass** (pago) | Exige **Emby Premiere** (pago) |
| **Conta na nuvem obrigatória** | Não (100% local) | Sim (autenticação central) | Opcional (Emby Connect) |
| **App oficial na Smart TV** | Android TV, Fire TV, Apple TV (via Swiftfin/Infuse), WebOS, Tizen (instalação manual em modelos antigos) | Presente em quase toda Smart TV (Samsung, LG, Roku, Android TV, consoles) | Muito boa cobertura (Samsung, LG, Android TV, Roku, Apple TV) |
| **Privacidade e telemetria** | Zero telemetria comercial e sem abas de streaming pago | Telemetria e abas de conteúdo próprio (precisa desativar) | Baixa telemetria, interface limpa |
| **Compartilhamento externo** | Você configura VPN (Tailscale/WireGuard) ou proxy reverso | Muito fácil via conta Plex e Relay | Fácil via proxy/porta ou Emby Connect |
| **Reprodução offline no celular** | Via apps móveis/terceiros (Finamp, Infuse, Findroid) | Exige Plex Pass | Exige Emby Premiere |

---

## Quando o Jellyfin é a escolha certa

O [Jellyfin em casa](/pt/jellyfin-em-casa-sua-biblioteca-de-midia-sem-mensalidade) é hoje a opção preferida da maioria dos usuários de homelab por um motivo simples: **não há parede de pagamento surpresa**. Você sobe um container no [Docker](/pt/docker-para-iniciantes-seu-primeiro-container-em-30-minutos), mapeia `/dev/dri` do seu mini PC Intel N100 ou Core i3/i5 e a transcodificação por hardware em 4K funciona imediatamente de graça.

**O Jellyfin brilha quando:**
- Você valoriza **privacidade e autonomia**: mesmo que a internet da rua caia completamente, o Jellyfin continua autenticando e tocando todos os vídeos na rede local sem depender de nenhum servidor externo.
- Você usa **Android TV, Google TV, Fire TV Stick, Apple TV (com Infuse/Swiftfin), navegadores ou celulares** e quer uma interface limpa, sem anúncios nem recomendações de filmes gratuitos com propaganda misturados à sua biblioteca pessoal.
- Você já usa ou pretende usar **Tailscale, WireGuard ou um domínio próprio** com proxy reverso para acessar o servidor fora de casa.

**O ponto de atenção do Jellyfin:** em Smart TVs Samsung (Tizen) mais antigas ou LG (WebOS) muito defasadas, o aplicativo oficial pode não estar na loja da TV (exigindo instalação via modo desenvolvedor ou um Fire TV Stick / Chromecast com Google TV de baixo custo para resolver de vez).

---

## Quando o Plex faz mais sentido

O Plex continua imbatível em um cenário específico: **praticidade para familiares menos técnicos em TVs variadas**. Se seus pais têm uma Smart TV Samsung de 2019 em outra cidade e querem apenas abrir um aplicativo da loja oficial, digitar um código de 4 dígitos na tela e assistir aos filmes da família, o Plex entrega esse fluxo com menos atrito.

**O Plex brilha quando:**
- Você precisa que funcione direto na loja oficial de quase qualquer Smart TV, PlayStation, Xbox ou Roku sem comprar um dongle externo.
- Você quer compartilhar sua biblioteca com parentes distantes sem configurar VPN no celular deles.
- Você não se importa em pagar o **Plex Pass** (mensal, anual ou vitalício) para destravar transcodificação por hardware, pular abertura de séries (Skip Intro) e downloads móveis.

**Os pontos de atenção do Plex:**
- A autenticação passa pelos servidores da Plex. Se o serviço deles cair ou sua internet ficar offline (e você não tiver configurado previamente a lista de IPs locais liberados sem autenticação), o login na sua própria sala pode falhar.
- A interface padrão vem cheia de abas de filmes grátis com anúncios, descoberta social e recursos de streaming externo que você precisa desmarcar manualmente para limpar a tela inicial.

---

## Quando o Emby vale a pena

O Emby ocupa o espaço intermediário. Ele não empurra catálogos de streaming com anúncios como o Plex, mantém uma interface bem polida e oferece aplicativos oficiais maduros nas principais lojas de Smart TV.

**O Emby brilha quando:**
- Você quer aplicativos prontos em Smart TVs Samsung/LG/Roku sem as distrações comerciais do Plex.
- Você prefere um ecossistema comercial suportado por uma empresa pequena, com login 100% local possível, e está disposto a pagar o **Emby Premiere** para liberar transcodificação por GPU, TV ao vivo/DVR e apps completos.

**O ponto de atenção do Emby:** para a maioria das casas com Android TV, Apple TV ou navegador, o Emby acaba ficando no meio do caminho: custa quase o mesmo que o Plex Pass, mas sem ser totalmente livre como o Jellyfin.

---

## Hardware e rede: o que realmente define se o vídeo vai travar

Muita gente troca de servidor de mídia achando que o software é lento, quando o gargalo real está em um destes três pontos:

### 1. Direct Play vs Transcodificação
O cenário ideal é **Direct Play**: o cliente (TV ou box) entende nativamente o formato de vídeo (H.264 ou H.265/HEVC), áudio e legenda (SRT), e o servidor só envia o arquivo pela rede quase sem usar CPU. Já quando a TV não suporta o codec ou a legenda é gráfica (PGS/ASS), o servidor precisa **transcodificar** (reconverter o vídeo em tempo real).

- **Sem GPU integrada (só CPU antiga):** um único vídeo 4K com transcodificação trava o servidor inteiro.
- **Com Intel Quick Sync (Intel 8ª geração em diante ou mini PC Intel N100/N150):** o servidor transcodifica múltiplos fluxos 1080p e 4K consumindo menos de 15 W.

### 2. Cabeamento Ethernet
O servidor de mídia deve ficar sempre conectado via **cabo de rede Gigabit** (ou [rede 2.5 GbE](/pt/rede-2-5-gbe-em-casa-quando-o-upgrade-faz-diferenca-no-nas) se você também transfere arquivos pesados do NAS). Para streaming de filmes 4K (que consomem de 25 a 80 Mbps), uma conexão Gigabit já sobra com folga.

### 3. Nomes de pastas padronizados
Os três servidores usam os mesmos bancos de metadados (TMDB/TVDB). Se você nomear seus arquivos corretamente desde o início, consegue inclusive **testar Jellyfin e Plex apontando para as mesmas pastas em modo somente leitura** sem duplicar espaço em disco:

```text
/midia/
├── Filmes/
│   └── Filme Exemplo (2022)/
│       └── Filme Exemplo (2022).mkv
└── Series/
    └── Serie Exemplo (2020)/
        └── Season 01/
            └── Serie Exemplo - S01E01.mkv
```

---

## Decisão rápida em 30 segundos

- **Quer zero mensalidade, privacidade total e usa Android TV / Fire TV / Apple TV / celular / PC?** Vá de **Jellyfin**.
- **Precisa compartilhar fácil com pais ou parentes em Smart TVs antigas variadas e topa pagar Plex Pass?** Vá de **Plex**.
- **Quer apps de TV prontos sem as abas comerciais do Plex e topa pagar licença?** Teste o **Emby**.

E lembre-se: você não fica preso para sempre. Como a biblioteca fica salva em pastas comuns no seu NAS ou HD externo (montadas em somente leitura no Docker), migrar entre Plex, Jellyfin e Emby leva menos de uma tarde.

---

## Perguntas frequentes

### Posso rodar Jellyfin e Plex ao mesmo tempo no mesmo servidor?
Sim. Basta subir os dois containers Docker apontando para a mesma pasta de mídia com permissão de leitura (`:ro`). É a melhor forma de testar na prática qual aplicativo roda melhor nas TVs da sua casa antes de escolher o definitivo.

### Preciso de placa de vídeo dedicada (NVIDIA/AMD) para rodar Jellyfin ou Plex?
Não para uso doméstico. Um processador Intel moderno com vídeo integrado (Quick Sync), como os mini PCs Intel N100 ou desktops corporativos usados de 8ª geração em diante, já transcodifica vários fluxos 4K com baixo consumo elétrico e muito menos ruído do que uma GPU dedicada.

### O Jellyfin funciona fora de casa?
Funciona perfeitamente. O caminho mais seguro para uso familiar é instalar **Tailscale** no servidor e nos celulares/notebooks (sem abrir nenhuma porta no roteador). Se quiser acesso por navegador para amigos ou Smart TVs externas, você pode publicar o Jellyfin atrás de um proxy reverso com HTTPS (como Caddy ou Nginx Proxy Manager).

### Qual dos três é melhor para vídeos caseiros da família e fotos?
Para filmes e vídeos caseiros longos editados, os três funcionam bem criando uma biblioteca do tipo "Vídeos Caseiros". Já para o rolo de câmera diário do celular com linha do tempo e busca por rostos, ferramentas dedicadas como o Immich são muito superiores a qualquer servidor de mídia tradicional.

---

## Próximo passo prático

Se você ainda está em dúvida, comece subindo o **Jellyfin via Docker** apontando para uma pasta pequena com 5 filmes ou vídeos caseiros e teste na TV principal da sala. Se tudo rodar liso em Direct Play ou Quick Sync, você já resolveu sua biblioteca doméstica com custo zero e controle total.
