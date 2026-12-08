# Câmeras locais com gravação em NAS: privacidade dentro de casa

**Resposta direta:** Para montar um sistema de câmeras residenciais com privacidade real (sem pagar nuvem mensal nem mandar imagens de dentro da sua casa para servidores desconhecidos), escolha **câmeras IP cabeadas PoE ou Wi-Fi com suporte aberto a ONVIF/RTSP**, isole todas em uma rede sem acesso à internet (ou bloqueie P2P no roteador) e grave o vídeo localmente no seu **NAS ou servidor doméstico** usando **Frigate NVR** (integrado ao Home Assistant) ou o NVR nativo do NAS (como Synology Surveillance Station), acessando de fora apenas pela sua VPN privada.

## O essencial em quatro pontos

1. **Privacidade real começa por cortar a saída das câmeras para a internet:** câmeras baratas presas em aplicativos P2P abrem conexões constantes com servidores externos; com **RTSP/ONVIF** local e bloqueio de internet no roteador, nenhum vídeo sai da sua casa.
2. **Cabo PoE é ouro em confiabilidade e segurança:** um único cabo de rede leva energia e vídeo estável para cada câmera, imune a queda de Wi-Fi, interferência e bloqueadores de sinal baratos.
3. **Frigate + Home Assistant substitui assinaturas caras de IA:** o Frigate roda detecção local de pessoas, carros, entregas e pets direto no seu mini PC ou servidor, enviando alertas limpos no celular sem disparar alarme falso toda vez que uma folha balança.
4. **Câmera interna pede critério e respeito à família:** priorize câmeras no perímetro externo (portão, garagem, quintal, corredores de entrada) e, se colocar alguma dentro de casa (como sala ou pet), use obturador físico ou automação que só liga a gravação quando **ninguém está em casa**.

## Por que gravar câmeras no seu NAS muda tudo em privacidade e custo

Quem compra três ou quatro câmeras populares de prateleira logo descobre duas dores de cabeça: primeiro, sem pagar R$ 20 a R$ 40 por câmera todo mês na nuvem, você não consegue rever gravações antigas quando realmente precisa; segundo, a ideia de manter câmeras conectadas à internet transmitindo a rotina da família para servidores de terceiros gera um desconforto óbvio de privacidade.

Seguindo o mesmo princípio de [Automação sem nuvem: por que sua casa não precisa depender da internet](/pt/automacao-sem-nuvem-por-que-sua-casa-nao-precisa-depender-da-internet) e da [Campainha com vídeo local: veja quem tocou sem mandar imagem para a nuvem](/pt/campainha-com-video-local-veja-quem-tocou-sem-mandar-imagem-para-a), gravar suas câmeras direto no NAS ou mini servidor doméstico elimina mensalidades, funciona mesmo se o cabo de fibra da rua for cortado e mantém o histórico de 7 a 30 dias sob controle exclusivo seu.

## Comparativo: qual solução NVR local escolher para seu NAS ou homelab

| Solução NVR local | Onde roda | Pontos fortes | Limitações / custos |
| :--- | :--- | :--- | :--- |
| **Frigate NVR** (software livre) | Docker (mini PC, NAS com Docker ou addon no Home Assistant) | Melhor integração com Home Assistant, detecção local de objetos por IA (OpenVINO/Coral/GPU), linha do tempo rápida, 100% gratuito | Configuração inicial em YAML (hoje bem mais amigável via interface web) |
| **Scrypted NVR** | Docker / mini PC / NAS | Excelente integração com Apple HomeKit Secure Video, baixa latência WebRTC | Recursos completos de NVR exigem licença paga (o bridge básico é gratuito) |
| **Synology Surveillance Station** | NAS Synology | Interface madura pronta em 5 minutos e ótimo app móvel | Inclui apenas **2 licenças de câmeras grátis**; câmeras extras exigem compra de licença por unidade |
| **Blue Iris** | PC Windows dedicado | Muito completo e maduro para sistemas grandes | Pago e exige Windows rodando 24h (maior consumo de energia) |
| **NVR dedicado de fabricante (Intelbras / Hikvision / Reolink)** | Caixa NVR separada com HD próprio | Plug-and-play para quem não quer configurar Docker | Interface menos flexível; ainda assim, integre via RTSP/ONVIF ao Home Assistant e bloqueie nuvem |

Para a maioria de quem já usa Home Assistant e tem um mini PC ou NAS rodando Docker, o **Frigate NVR** entrega o melhor equilíbrio de custo zero, privacidade absoluta e automações inteligentes.

## Passo a passo para montar câmeras locais gravando no NAS com segurança

### Passo 1: Escolha câmeras abertas (ONVIF + RTSP) com dois fluxos (main + sub)

Antes de comprar qualquer câmera (marcas muito bem avaliadas para uso 100% local incluem **Reolink PoE**, **Dahua / Intelbras linhas IP com ONVIF**, **Hikvision** e **Amcrest**), verifique três especificações obrigatórias:

- **Suporte nativo a RTSP e ONVIF** (sem precisar de aplicativo em nuvem para funcionar depois da ativação inicial).
- **Fluxo duplo (Main Stream + Sub Stream):** o fluxo principal em alta resolução (2K/4K) serve para gravação limpa no disco, enquanto o fluxo secundário leve (640x360 ou 720p a 5 fps) serve para o Frigate fazer detecção de movimento/pessoas gastando quase zero CPU!
- **Alimentação PoE (IEEE 802.3af/at):** se puder passar cabo de rede Cat5e/Cat6 até o local, escolha PoE + um pequeno switch PoE (ligado no nobreak!). Assim uma única queda de luz não desliga nenhuma câmera.

### Passo 2: Dimensione o disco certo no NAS (não destrua seu SSD!)

Gravação contínua 24h de câmeras escreve muitos gigabytes por dia. Como explicamos em [SSD ou HDD no NAS: onde cada um rende mais e onde é desperdício](/pt/ssd-ou-hdd-no-nas-onde-cada-um-rende-mais-e-onde-e-desperdicio):

- **Nunca grave vídeo 24/7 no SSD principal do sistema/Docker:** o volume de escrita desgasta o TBW do SSD em poucos meses.
- **Use um HDD dedicado (ou dataset separado em HDDs CMR/vigilância como WD Purple ou Seagate SkyHawk):**
  - Referência de espaço: 1 câmera gravando continuamente a 4 Mbps (Full HD / 2K eficiente em H.264) consome cerca de **43 GB por dia** (~300 GB por semana).
  - Se você gravar **continuamente só eventos de movimento** (ou gravar 24h por 7 dias e manter clipes de pessoas/carros por 30 dias), um único HDD de **2 TB a 4 TB** guarda tranquilamente 4 câmeras com muita folga!

### Passo 3: Isole as câmeras da internet no roteador (privacidade na raiz)

Este é o passo que transforma câmeras comuns em um sistema realmente privado:

1. Dê um **IP fixo (reserva DHCP)** para cada câmera e troque a senha padrão de fábrica por uma senha forte única.
2. No painel web da câmera, desative qualquer recurso chamado **P2P, Cloud, UID, UPnP ou DDNS do fabricante**.
3. No roteador/firewall da casa (ou colocando as câmeras em uma **VLAN IoT/Câmeras**), **bloqueie totalmente o acesso à internet** desses IPs das câmeras (deixando liberado apenas o tráfego local entre as câmeras e o IP do seu servidor Frigate/NAS).
4. Configure o servidor **NTP local** (horário do roteador ou servidor de casa) na câmera para que o relógio gravado no vídeo nunca atrase mesmo sem internet!

### Passo 4: Suba o Frigate NVR apontando para o armazenamento do NAS

1. Suba o contêiner Docker do **Frigate** (ou o Add-on oficial no Home Assistant) montando a pasta `/media/frigate` diretamente em um compartilhamento NFS/SMB ou volume dedicado nos HDDs do NAS.
2. Configure cada câmera no `config.yml` usando o **Sub Stream** para detecção (`detect`) e o **Main Stream** para gravação (`record`) sem recodificação (stream copy).
3. Ative aceleração por hardware (Intel OpenVINO em mini PCs modernos como N100/i3/i5 ou um acelerador Coral USB) para manter o uso de CPU abaixo de 15% mesmo analisando 4 a 6 câmeras simultaneamente.
4. Desenhe **zonas de interesse** (por exemplo: `portao_garagem`, `quintal_frente`) e **máscaras de movimento** (cobrindo copas de árvores que balançam ao vento e a rua pública onde passam carros o dia todo) para receber **zero alertas falsos**.

### Passo 5: Crie acesso remoto seguro e automações de privacidade

- **Acesso fora de casa:** acesse o Home Assistant e as gravações do Frigate exclusivamente pela sua **VPN privada** (Tailscale ou WireGuard) ou proxy reverso com 2FA rígido; nunca abra portas das câmeras direto no roteador!
- **Privacidade para câmeras internas:** se você tem uma câmera na sala ou no corredor interno para ver pets quando viaja, ligue-a em uma tomada inteligente local (ou use câmera com obturador físico motorizado) automatizada pelo Home Assistant: **quando qualquer morador chega em casa, a câmera interna desliga fisicamente; quando todos saem, ela liga**. Assim ninguém dentro de casa se sente vigiado na própria sala.

## Cuidados de segurança física e jurídica no Brasil

- **Proteja o NAS em local discreto e ligado ao nobreak:** se um invasor entrar na casa e levar o NAS da estante da sala, leva todas as gravações junto. Guarde o servidor/NAS em local discreto e configure o Frigate ou Home Assistant para enviar **snapshots/clipes curtos de alertas críticos** criptografados para fora (notificação no celular ou backup remoto rápido de eventos).
- **Respeite a privacidade de vizinhos:** posicione câmeras externas voltadas para seu próprio muro, portão e entrada. Use **máscaras pretas fixas (privacy masks)** direto na câmera cobrindo janelas, sacadas e quintais de vizinhos para respeitar o direito à intimidade e evitar conflitos legais.

## Perguntas frequentes

### Câmeras Wi-Fi baratas da Tapo (TP-Link) funcionam localmente no NAS e Frigate?

Vários modelos da linha **TP-Link Tapo** (como C200, C210, C310 e C320WS) possuem suporte a **RTSP e ONVIF local** ativável pelo aplicativo (criando uma conta de câmera local nas configurações avançadas). Depois de ativar RTSP/ONVIF e bloquear o acesso à internet do IP dela no roteador, ela funciona localmente no Frigate/NAS (apenas lembre que câmeras Wi-Fi são mais suscetíveis a instabilidade de sinal do que câmeras PoE cabeadas).

### Se a câmera ficar bloqueada da internet, consigo atualizar o firmware dela?

Consegue manualmente quando houver alguma correção importante: basta baixar o arquivo de firmware do site oficial do fabricante no seu computador e fazer o upload direto pela interface web local da câmera na rede interna, sem nunca precisar abrir a câmera para a internet.

### Quanto de espaço no NAS preciso para gravar 4 câmeras por 15 dias?

Em gravação contínua 24/7 com qualidade Full HD/2K (4 Mbps por câmera), 4 câmeras consomem cerca de 170 GB por dia, ou seja, aproximadamente **2,6 TB para 15 dias**. Se você configurar o Frigate para gravar **somente quando houver movimento ou detecção de pessoa/carro** (modo `motion` ou `active_objects`), esse consumo cai em 70% a 85%, cabendo 30 dias facilmente em menos de 1 TB!

### Preciso de placa de vídeo cara para rodar detecção de pessoas no Frigate?

Não! Um mini PC simples com processador Intel N100 ou Core i3/i5 de 8ª geração em diante já possui GPU integrada compatível com **Intel OpenVINO** no Frigate, rodando detecção rápida em 4 a 8 câmeras gastando cerca de 10 W a 15 W no total.

## Fontes consultadas

- Frigate NVR Official Documentation: Recommended Hardware, Storage and Camera Setup (https://docs.frigate.video/)
- Home Assistant Official Documentation: Frigate Integration and Local Cameras (https://www.home-assistant.io/integrations/camera/)
- OWASP Internet of Things Security Guidelines: Network Segmentation for IP Cameras (https://owasp.org/www-project-internet-of-things/)

## Próximo passo

Revise a arquitetura da casa offline em [Automação sem nuvem: por que sua casa não precisa depender da internet](/pt/automacao-sem-nuvem-por-que-sua-casa-nao-precisa-depender-da-internet) e proteja seu servidor de gravação contra quedas de energia em [Nobreak (UPS) para homelab: como dimensionar e desligar com segurança](/pt/nobreak-ups-para-homelab-como-dimensionar-e-desligar-com-seguranca), além de integrar a entrada da casa com [Campainha com vídeo local: veja quem tocou sem mandar imagem para a nuvem](/pt/campainha-com-video-local-veja-quem-tocou-sem-mandar-imagem-para-a). Para completar o acesso seguro da entrada de veículos sem nunca ficar na dúvida se o portão ficou aberto, siga para [Automação do portão e da garagem com confirmação de estado aberto/fechado](/pt/automacao-do-portao-e-da-garagem-com-confirmacao-de-estado-aberto) ou explore [Automação Residencial Local (sem nuvem)](/pt/automacao-residencial-local-sem-nuvem).
