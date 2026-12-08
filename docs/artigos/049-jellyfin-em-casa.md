# Jellyfin em casa: sua biblioteca de mídia sem mensalidade

**Resposta direta:** O **Jellyfin** é um servidor de mídia 100% gratuito e open-source que organiza seus filmes, séries, shows, cursos, vídeos de família e músicas em uma interface parecida com os grandes streamings, rodando direto na sua TV, celular e navegador sem assinatura paga, sem conta na nuvem e sem rastreamento. Rodando via Docker em um mini PC com chip Intel (com Quick Sync) e pastas bem nomeadas, ele reproduz vídeos em Full HD e 4K dentro de casa com fluidez total.

## O essencial em quatro pontos

1. **Zero mensalidade e zero travas pagas:** diferente do Plex (que cobra *Plex Pass* para transcodificação por hardware e alguns recursos remotos) e do Emby (com recursos fechados), o Jellyfin libera **todos os recursos de graça**, inclusive aceleração de vídeo por hardware e aplicativos nativos para Android TV, Google TV, Apple TV, WebOS (LG), Tizen (Samsung) e celulares.
2. **Organização de pastas faz 90% da mágica:** nomear arquivos no padrão limpo (`Nome do Filme (Ano)/Nome do Filme (Ano).mkv`) garante que o Jellyfin baixe capas, sinopses, elenco e legendas automaticamente sem confundir títulos.
3. **Direct Play versus Transcodificação:** quando a TV ou o Chromecast entende nativamente o formato do vídeo (*Direct Play*), até um Raspberry Pi ou PC bem fraco serve 4K sem suar; quando precisa converter o vídeo em tempo real (*transcoding*), um Intel Quick Sync (como mini PCs com N100 ou Core i3/i5 8ª+ gen) faz toda a diferença!
4. **Mantenha o servidor privado:** para assistir fora de casa com segurança, conecte o celular à sua rede doméstica por VPN pessoal (WireGuard/Tailscale) ou use proxy reverso com HTTPS em vez de abrir a porta `8096` sem criptografia no roteador.

## Por que tanta gente troca Plex por Jellyfin no homelab

Quem monta um servidor doméstico seguindo [O que é homelab e como começar do zero com o que você já tem](/pt/o-que-e-homelab-e-como-comecar-do-zero-com-o-que-voce-ja-tem) ou reaproveita um desktop em [TrueNAS em PC antigo: transforme hardware parado em servidor de arquivos](/pt/truenas-em-pc-antigo-transforme-hardware-parado-em-servidor-de) quase sempre quer reunir em um único lugar DVDs/Blu-rays próprios ripados, gravações de viagens de família, cursos baixados e acervos musicais sem depender da internet nem de catálogos que somem todo mês.

O Jellyfin nasceu em 2018 como um fork totalmente livre da última versão open-source do Emby. Os três diferenciais práticos que o tornaram o favorito da comunidade de self-hosting são:
- **Login 100% local:** se a internet da rua cair, você continua abrindo o Jellyfin na TV da sala normalmente, sem precisar autenticar nos servidores de nenhuma empresa externa!
- **Privacidade absoluta:** nenhuma telemetria envia para terceiros o que você ou seus filhos assistem em casa.
- **Perfis separados por membro da família:** você cria contas independentes (com controle parental e restrição por classificação indicativa para crianças), cada uma lembrando exatamente o minuto onde parou de assistir.

## Jellyfin vs Plex vs Emby: comparativo direto

| Critério | Jellyfin | Plex | Emby |
| :--- | :--- | :--- | :--- |
| Licença e custo | 100% open-source e gratuito para sempre | Freemium (cobra *Plex Pass* para recursos-chave) | Freemium (cobra *Emby Premiere*) |
| Login sem internet | Sim, 100% local | Exige configuração extra; padrão autentica na nuvem | Principalmente local, mas validação de licença usa internet |
| Aceleração por hardware (Intel QSV / NVENC) | Gratuita de fábrica | Paga (*Plex Pass*) | Paga (*Emby Premiere*) |
| Apps oficiais para Smart TVs | Android TV, Google TV, Fire TV, LG WebOS, Roku, Apple TV (Swiftfin/Infuse), Samsung (instalação manual/Tizen) | Disponível em quase todas as lojas de fábrica | Amplamente disponível |
| Anúncios / catálogo extra empurrado na tela | Zero! Só aparece a sua biblioteca | Mostra filmes com anúncios e recomendações externas na tela inicial | Interface limpa, mas cobra assinatura para recursos avançados |

## Estrutura de pastas que evita capas erradas e episódios misturados

Antes de subir o contêiner, organize seus arquivos no NAS ou HD do servidor exatamente como o scanner oficial do Jellyfin espera. Esse pequeno cuidado economiza horas de correção manual depois:

- **Filmes (1 pasta por filme com o ano entre parênteses):**
  - `/midia/filmes/Interestelar (2014)/Interestelar (2014).mkv`
  - `/midia/filmes/Interestelar (2014)/Interestelar (2014).pt-BR.srt` (coloque a legenda externa com o mesmo nome e o código `.pt-BR.srt` para o Jellyfin reconhecê-la automaticamente em português!)
- **Séries ou cursos (pasta da série -> pasta `Season 01` -> padrão `S01E01`):**
  - `/midia/series/Planeta Terra (2006)/Season 01/Planeta Terra S01E01.mkv`
- **Vídeos pessoais da família (use o tipo de biblioteca "Vídeos domésticos e fotos"):**
  - `/midia/familia/2024-Ferias-Praia/passeio-barco.mp4` (nesse tipo de biblioteca, o Jellyfin não tenta buscar capas de cinema na internet e exibe miniaturas geradas do próprio vídeo!).

## Passo a passo: subindo o Jellyfin com Docker Compose em 15 minutos

Se você já montou seu ambiente seguindo [Docker para iniciantes: seu primeiro container em 30 minutos](/pt/docker-para-iniciantes-seu-primeiro-container-em-30-minutos), instalar o Jellyfin é direto e limpo:

### Passo 1: Criar a pasta do projeto
Crie `/srv/docker/jellyfin/` com duas subpastas para dados persistentes: `./config` (banco de dados, usuários, capas e configurações) e `./cache` (transcodificação temporária).

### Passo 2: Montar o `compose.yaml` (com suporte a Intel Quick Sync)
No arquivo `compose.yaml`, configure o serviço oficial `jellyfin/jellyfin:latest`:
- **Porta:** `8096:8096` (acesso web e apps na rede local).
- **Volumes:** mapeie `./config:/config`, `./cache:/cache` e sua pasta de mídia como somente leitura (`:ro`), por exemplo `/srv/midia:/media:ro` (montar `:ro` impede que qualquer clique errado na interface apague arquivos originais do seu HD!).
- **Aceleração de hardware (se usar Intel com gráfico integrado no Linux):** adicione `devices: ["/dev/dri:/dev/dri"]` e garanta que o usuário tenha acesso ao grupo `render`/`video`. Isso libera o Intel Quick Sync para converter vídeos 4K HDR para 1080p usando menos de 10% da CPU!
- **Restart:** `unless-stopped`.

### Passo 3: Rodar e fazer o assistente inicial
Execute `docker compose up -d` e abra `http://IP-DO-SERVIDOR:8096` no navegador:
1. Escolha o idioma **Português (Brasil)** e crie seu usuário administrador com senha forte.
2. Adicione suas bibliotecas apontando para `/media/filmes`, `/media/series` e `/media/familia`, selecionando idioma de metadados **Português** e país **Brasil**.
3. Em **Painel > Reprodução > Transcodificação**, se você passou `/dev/dri`, ative **Intel QuickSync (QSV)** ou **VAAPI**, marque os codecs suportados pela sua geração de CPU (H.264, HEVC, VP9; em Intel N100/12ª+ gen até AV1 decode!) e salve.
4. Instale o aplicativo **Jellyfin** na sua Android TV / Google TV / Fire TV / LG WebOS ou celular, digite `http://IP-DO-SERVIDOR:8096` e comece a assistir!

## Por que o vídeo trava às vezes (e como resolver em 2 minutos)

Se um filme 4K começar a engasgar na TV da sala, abra o ícone de engrenagem > **Informações de reprodução** durante o vídeo e veja o motivo exato:
- **Motivo 1 (legendas em formato de imagem PGS/ASS):** alguns players de TV antiga não renderizam legendas gráficas nativamente e forçam o servidor a reencodar o vídeo inteiro só para "queimar" a legenda na imagem. **Solução:** use legendas em texto simples **`.srt`** (você pode até ativar o plugin gratuito *OpenSubtitles* dentro do próprio Jellyfin!).
- **Motivo 2 (áudio pesado DTS/TrueHD em TV básica):** se a TV só entende áudio estéreo ou Dolby Digital, o servidor converte apenas a faixa de áudio (o que é super leve!).
- **Motivo 3 (Wi-Fi fraco na TV):** filmes Blu-ray de alto bitrate (40 a 80 Mbps) engasgam no Wi-Fi 2,4 GHz. Conecte o servidor por cabo Ethernet e a TV no Wi-Fi 5 GHz (ou adaptador Ethernet USB na TV).

## Perguntas frequentes

### O Jellyfin substitui o Google Fotos para guardar minhas fotos da família?
Ele até exibe pastas de fotos, mas para gerenciar milhares de fotos de celular com backup automático, busca por datas/lugares e linha do tempo estilo Google Fotos, a ferramenta especializada no homelab é o **Immich**. Deixe o Jellyfin focado em filmes, séries, cursos, músicas e vídeos longos!

### Minha Smart TV Samsung não tem o app oficial do Jellyfin na loja. O que faço?
Embora exista método de instalação manual do app Tizen para TVs Samsung (ou usar via navegador/DLNA), a solução mais fluida e barata para qualquer TV antiga ou Samsung é plugar um **dongle Google TV / Android TV / Fire TV Stick** na entrada HDMI: o app oficial do Jellyfin roda nativo com suporte excelente a Direct Play e legendas!

### Preciso de placa de vídeo dedicada cara para rodar Jellyfin?
Não! Um mini PC moderno barato com Intel N100 (ou Core i3/i5 a partir da 7ª/8ª geração) tem decodificador/codificador Intel Quick Sync embutido que consegue transcodificar múltiplos fluxos 1080p ou 4K simultâneos gastando menos de 15 W na tomada.

### Como assistir ao meu Jellyfin quando estou viajando em um hotel?
A forma mais segura e simples para iniciantes é instalar o **Tailscale** (ou WireGuard) tanto no seu servidor em casa quanto no seu celular/notebook: você ativa a VPN com um toque e acessa o IP do Jellyfin exatamente como se estivesse no sofá da sala, sem abrir nenhuma porta no roteador!

## Fontes consultadas

- Documentação oficial do Jellyfin: instalação via Docker, convenções de nomeação de bibliotecas e aceleração de hardware (Intel QSV / VAAPI).
- Documentação oficial do projeto Jellyfin sobre clientes suportados (Android TV, WebOS, Swiftfin e Web).
- Guias práticos de redes locais domésticas e streaming Direct Play.

## Próximo passo

Organize uma pasta de teste com 3 a 5 filmes ou vídeos pessoais no padrão `Nome (Ano)`, suba o Jellyfin em `/srv/docker/jellyfin` e valide a reprodução direta na TV da sala. Para deixar toda a rede da casa ainda mais limpa e livre de rastreadores e anúncios em Smart TVs e celulares, avance para [Pi-hole na rede inteira: bloqueie anúncios e rastreadores para todos](/pt/pi-hole-na-rede-inteira-bloqueie-anuncios-e-rastreadores-para-todos) e explore [Homelab / Self-hosting / NAS](/pt/homelab-self-hosting-nas).
