# Campainha com vídeo local: veja quem tocou sem mandar imagem para a nuvem

**Resposta direta:** Uma campainha com vídeo 100% local (como modelos **Reolink Video Doorbell PoE/Wi-Fi**, **Ubiquiti UniFi G4 Doorbell** ou soluções compatíveis com **RTSP/ONVIF**) entrega imagem ao vivo, gravação no cartão microSD ou no seu servidor doméstico (Home Assistant / Frigate / NAS) e notificação instantânea com foto no celular **sem pagar assinatura mensal** nem enviar o vídeo da entrada da sua casa para servidores externos. Evite campainhas populares presas à nuvem (como Ring ou modelos fechados Tuya) se privacidade e funcionamento offline forem prioridade.

## O essencial em quatro pontos

1. **Padrão aberto RTSP/ONVIF é o filtro decisivo:** antes de comprar qualquer campainha smart, verifique se ela oferece stream local **RTSP/ONVIF** nativo e integração local no Home Assistant; sem isso, você fica refém do app da marca e de mensalidades para ver gravações de ontem.
2. **Cabo (PoE ou alimentação 12-24 V) vence bateria na porta da frente:** campainhas a bateria entram em sono profundo para economizar carga, atrasando 4 a 8 segundos para abrir o vídeo e impedindo gravação contínua local; modelos alimentados por cabo (PoE ou fios da campainha antiga) gravam 24/7 e respondem na hora.
3. **Notificação com foto instantânea funciona até sem nuvem:** o Home Assistant captura um snapshot local no milissegundo em que o botão toca e envia direto na notificação do celular (além de tocar a campainha física dentro de casa ou anunciar na caixa de som).
4. **Respeite a privacidade da calçada e dos vizinhos:** ajuste o ângulo da lente e máscaras de privacidade (privacy zones) para filmar sua entrada e portão sem invadir janelas ou quintais de vizinhos, especialmente em condomínios.

## Por que sair das campainhas de assinatura mensal

As campainhas com vídeo mais anunciadas no varejo (como Ring, Nest ou câmeras genéricas de aplicativo barato) parecem acessíveis no primeiro dia, mas escondem três pegadinhas: sem pagar assinatura mensal, você perde o histórico de gravações (ou só vê ao vivo); cada toque na porta envia vídeo da sua família e dos entregadores para servidores fora do país; e se a internet da rua cair ou o serviço mudar os planos, a campainha vira um peso de papel na parede.

Seguindo a filosofia de [Automação sem nuvem: por que sua casa não precisa depender da internet](/pt/automacao-sem-nuvem-por-que-sua-casa-nao-precisa-depender-da-internet), uma campainha com vídeo local mantém todo o vídeo dentro da sua rede doméstica, grava direto no seu cartão microSD ou NAS/homelab e dispara automações instantâneas dentro do Home Assistant.

## Comparativo: opções reais de campainha com vídeo local vs. nuvem

| Tipo / modelo de campainha | Alimentação | Stream local (RTSP/ONVIF) | Integração Home Assistant | Assinatura mensal? |
| :--- | :--- | :--- | :--- | :--- |
| **Reolink Video Doorbell PoE** (melhor custo-benefício local) | Cabo de rede PoE (dados + energia num cabo só!) | Sim, RTSP, ONVIF e RTMP nativos | Integração oficial local excelente (botão, detecção de pessoa, áudio bidirecional) | **Não (R$ 0)** |
| **Reolink Video Doorbell Wi-Fi** | Fios 12-24 V AC/DC (fonte inclusa ou fiação da campainha) | Sim, RTSP e ONVIF nativos | Integração oficial 100% local | **Não (R$ 0)** |
| **Ubiquiti UniFi G4 Doorbell Pro** | PoE ou transformador AC | Sim (via UniFi Protect local) | Integração oficial UniFi Protect local muito rápida | **Não** (exige console UniFi local) |
| **Amcrest AD410 / Dahua VTO** | Fios AC/DC ou PoE (VTO) | Sim, RTSP/ONVIF/SIP | Muito boa (local via Dahua/Amcrest + Frigate) | **Não (R$ 0)** |
| **Ring / Google Nest / modelos Tuya fechados** | Bateria ou fios | Não (presos em nuvem proprietária) | Limitada e dependente da nuvem | Sim para histórico completo |

### PoE vs. Wi-Fi cabeado vs. Bateria: qual escolher na sua casa?

- **PoE (Power over Ethernet, campeão absoluto):** se você consegue passar um único cabo de rede até o portão ou entrada, escolha PoE. Não sofre interferência de Wi-Fi, não cai por jammer barato de Wi-Fi, nunca precisa recarregar bateria e entrega vídeo instantâneo e estável 24 horas por dia.
- **Wi-Fi com alimentação na tomada/fiação (12-24 V):** excelente alternativa quando já existe o fio da campainha antiga passando pelo conduíte, mas não dá para puxar cabo de rede. Mantém o vídeo sempre pronto (gravação contínua e resposta rápida) e funciona 100% na rede local.
- **Apenas bateria (último recurso, só para porta de apartamento alugado sem fiação):** aceita apenas se for impossível puxar energia. Esteja ciente de que quase todas as campainhas a bateria não permitem gravação contínua RTSP 24h e demoram mais para acordar.

## Passo a passo para instalar e integrar sem nuvem no Home Assistant

### 1. Planeje a alimentação e o ângulo antes de furar

Confira se há energia no ponto da entrada (cabo PoE vindo de um switch/injetor PoE ou fiação de 12-24 V) e teste a posição segurando a campainha na altura de **1,20 m a 1,35 m do chão**. Se a parede fica de lado para quem aperta o botão, use o **suporte em cunha angular** (geralmente já vem na caixa!) para virar a lente em 15° ou 30° em direção ao rosto da visita e aos pacotes no chão.

### 2. Configure em rede local e bloqueie acesso à internet (VLAN IoT)

Na configuração inicial (usando o app local ou interface web da própria câmera no navegador):

1. Crie uma senha administrativa forte (salva no seu gerenciador de senhas).
2. Fixe o IP da campainha no DHCP do roteador.
3. Ative **RTSP**, **ONVIF** e **HTTP/HTTPS local** nas configurações de rede avançadas da campainha e **desative UID / P2P em nuvem** (o recurso que abre túnel para servidores do fabricante).
4. Se o seu roteador suportar, bloqueie a saída para a internet do IP da campainha: ela continuará funcionando 100% no Home Assistant local e via sua VPN quando você estiver na rua!

### 3. Conecte no Home Assistant + gravação no cartão ou Frigate/NAS

Na integração oficial da câmera no Home Assistant (por exemplo, a integração nativa **Reolink** ou **Generic Camera / go2rtc / Frigate**):

- Você recebe automaticamente as entidades de **vídeo ao vivo**, **sensor de botão pressionado (`visitor`)**, **detecção local de pessoa/pacote** e **sirene/resposta rápida**.
- Coloque um **cartão microSD High Endurance** (próprio para gravação contínua de câmeras!) dentro da campainha como primeira camada de gravação, e configure o **Frigate NVR** (ou gravação via ONVIF no NAS) como segunda camada dentro de casa: assim, mesmo se alguém arrancar a campainha da parede, o vídeo do rosto já está salvo em segurança no servidor!

### 4. Monte automações úteis que realmente melhoram o dia a dia

- **Notificação instantânea com foto no celular:** no instante em que o botão da campainha é pressionado, o Home Assistant tira uma foto (`camera.snapshot`) e envia uma notificação clicável no celular de todos os moradores com a imagem de quem está no portão (mesmo sem abrir o vídeo!).
- **Tocar o som em qualquer cômodo da casa:** além do chime sem fio próprio da campainha, faça o Home Assistant tocar um aviso discreto no alto-falante do escritório ou piscar uma lâmpada da sala quando alguém toca a campainha (excelente para quem trabalha de fone de ouvido ou tem deficiência auditiva!).
- **Modo "Não Perturbe" / Bebê dormindo:** entre 21h e 7h (ou quando um botão "Soneca" está ligado), silencia a campainha sonora na sala e manda apenas notificação silenciosa com foto no celular.
- **Acender a luz da varanda automaticamente à noite:** se a detecção local de pessoa disparar depois do pôr do sol, acende a luz da entrada por 3 minutos para iluminar o rosto do visitante e facilitar a visão da câmera.

## Cuidados essenciais em condomínios e proteção contra chuva

- **Apartamentos (corredor compartilhado):** antes de instalar uma campainha com câmera na porta do apartamento voltada para o corredor ou para a porta do vizinho da frente, verifique o **regimento interno do condomínio** e evite gravar o interior da unidade vizinha quando a porta dele abre. Use máscaras de privacidade (blackout) na imagem cobrindo portas alheias e desative gravação de áudio contínuo de conversas no corredor.
- **Casas voltadas para a rua (sol e chuva):** escolha modelos com grau de proteção **IP65** ou superior e faça uma pequena vedação com silicone neutro atrás da base de montagem (deixando o pequeno dreno inferior livre) para evitar infiltração de chuva nos conectores elétricos.
- **Proteção física do cabo de rede PoE:** nunca deixe o cabo de rede exposto fácil de cortar ou plugar um notebook do lado de fora do muro! Passe o cabo por dentro da parede/conduíte embutido e mantenha a câmera em uma **VLAN isolada sem acesso à sua rede principal de computadores**.

## Perguntas frequentes

### Consigo ver quem tocou na campainha quando estou no trabalho ou viajando, sem nuvem do fabricante?

Sim! Como a campainha está integrada ao seu Home Assistant local, basta acessar o Home Assistant remotamente usando uma **VPN privada** (como WireGuard ou Tailscale) ou acesso remoto criptografado próprio (como Nabu Casa ou proxy reverso seguro). Você recebe a foto na notificação em qualquer lugar do mundo e abre o vídeo ao vivo e o áudio bidirecional direto do seu servidor de casa.

### O áudio bidirecional (falar com o entregador pelo celular) funciona localmente no Home Assistant?

Sim! Usando o complemento/integração **go2rtc** (já embutido nas versões atuais do Home Assistant e do Frigate) junto com cartões compatíveis (como WebRTC / Advanced Camera Card) e modelos suportados como Reolink ou UniFi, você consegue ouvir e responder ao entregador com baixa latência, sem passar por nuvem de fabricante.

### Preciso de um servidor potente para gravar o vídeo de uma única campainha?

Não. Gravar o fluxo direto da campainha sem recodificar (stream copy) quase não usa CPU: até um mini PC barato ou Raspberry Pi grava tranquilamente. Se você quiser adicionar detecção inteligente de pessoas/carros via **Frigate**, um mini PC moderno com Intel N100 (usando OpenVINO na GPU integrada) já dá conta de várias câmeras locais com consumo baixíssimo.

### Posso reaproveitar o fio da campainha elétrica antiga da minha casa?

Na maioria das casas brasileiras onde já passa um par de fios da campainha antiga, sim, desde que você substitua ou verifique a tensão da fonte! Campainhas antigas ligadas direto em **127 V / 220 V** queimam instantaneamente uma campainha smart (que trabalha em **12 V a 24 V**). Sempre confira com multímetro e instale a fonte/transformador de baixa tensão correta antes de conectar os fios, ou passe um cabo PoE dedicado.

## Fontes consultadas

- Home Assistant Official Documentation: Reolink Local Integration and Cameras (https://www.home-assistant.io/integrations/reolink/)
- Frigate NVR Official Documentation: Local Object Detection and RTSP Recording (https://docs.frigate.video/)
- go2rtc Official Documentation: Local WebRTC and Two-Way Audio Streaming (https://github.com/AlexxIT/go2rtc)

## Próximo passo

Revise os princípios da casa independente da internet em [Automação sem nuvem: por que sua casa não precisa depender da internet](/pt/automacao-sem-nuvem-por-que-sua-casa-nao-precisa-depender-da-internet) e compare os protocolos locais da sua rede no [Comparador de protocolos Zigbee, Thread e Matter](/pt/ferramentas/comparador-zigbee). Para expandir a vigilância local para outras áreas da casa gravando tudo no seu próprio servidor com zero mensalidade, siga para [Câmeras locais com gravação em NAS: privacidade dentro de casa](/pt/cameras-locais-com-gravacao-em-nas-privacidade-dentro-de-casa) ou explore [Automação Residencial Local (sem nuvem)](/pt/automacao-residencial-local-sem-nuvem).
