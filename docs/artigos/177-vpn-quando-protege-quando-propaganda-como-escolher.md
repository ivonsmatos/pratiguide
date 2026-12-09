# VPN: quando protege, quando é só propaganda e como escolher

**Resposta direta:** Uma VPN (Rede Privada Virtual) cria um túnel criptografado entre o seu dispositivo e um servidor intermediário, protegendo de verdade em quatro situações concretas: usar Wi-Fi público inseguro (aeroporto, café, hotel), impedir que sua operadora de internet registre os domínios que você acessa, conectar com segurança ao servidor da empresa ou ao seu homelab em casa (via WireGuard/Tailscale) e contornar bloqueios geográficos legítimos. Por outro lado, boa parte das propagandas de YouTubers exagera feio: VPN não protege contra phishing, não bloqueia vírus nem golpes do Pix, não impede o Google/Instagram/bancos de rastrear você quando você está logado e não transforma você em anônimo absoluto.

## Pontos-chave

1. **O que a VPN realmente faz:** troca o ponto de saída do seu tráfego (escondendo seu IP real dos sites) e criptografa a conexão entre você e o servidor da VPN (escondendo seus acessos do Wi-Fi local e da operadora).
2. **O que é pura propaganda:** nenhuma VPN evita que você caia em um site falso, baixe um malware ou seja rastreado por cookies e contas logadas; hoje, mais de 95% dos sites já usam HTTPS (cadeado), então o Wi-Fi público já não lê sua senha bancária mesmo sem VPN!
3. **Nunca use "VPN grátis ilimitada" de aplicativo ou extensão desconhecida:** servidores custam dinheiro; serviços "100% grátis sem limite" historicamente monetizam vendendo histórico de navegação, injetando anúncios ou alugando seu IP residencial como proxy para terceiros.
4. **Confiança deslocada, não eliminada:** usar uma VPN comercial apenas transfere a visão dos seus domínios da sua operadora para o provedor de VPN; por isso, escolha apenas provedores com **auditorias independentes de política no-logs**, protocolo moderno **WireGuard** e histórico transparente (ex.: Mullvad, Proton VPN ou IVPN).
5. **Para acessar sua casa ou homelab à distância**, você não precisa pagar VPN comercial: **WireGuard** ou **Tailscale** gratuitos criam uma VPN privada direto para sua rede doméstica.

## Como uma VPN funciona em 30 segundos (sem misticismo)

Normalmente, quando você abre um site no celular ou notebook, seu aparelho conversa com o roteador Wi-Fi, que passa pela sua operadora (Vivo, Claro, TIM), que entrega o pedido ao site de destino. Nessa rota, o Wi-Fi local e a operadora veem **quais domínios** você acessa (embora o conteúdo interno já seja criptografado pelo **HTTPS**), e o site de destino vê o seu **endereço IP real** (que revela sua cidade e operadora).

Quando você liga uma **VPN**:

1. O aplicativo criptografa todo o tráfego saindo do seu aparelho até o servidor da VPN.
2. O roteador do café e a operadora veem apenas um fluxo embaralhado indo para um único IP (o servidor da VPN).
3. O site de destino vê o endereço IP do servidor da VPN, e não o seu IP doméstico.

## Quando a VPN protege de verdade vs. quando é puro marketing

| Promessa comum de propaganda | É verdade ou exagero? | Realidade técnica direta |
| --- | --- | --- |
| **"Protege sua senha do banco no Wi-Fi do café!"** | **Meia-verdade / Exagero** | O **HTTPS** já criptografa sua senha e dados bancários no Wi-Fi público há anos. A VPN ainda ajuda protegendo contra redes maliciosas manipulando DNS, portais cativos agressivos ou aplicativos antigos sem criptografia |
| **"Bloqueia hackers, vírus e golpes!"** | **Propaganda enganosa** | Se você clicar em um link de golpe, baixar um arquivo infectado ou digitar sua senha em página falsa (phishing), a VPN entrega o golpe direitinho pelo túnel criptografado! |
| **"Impede que sites rastreiem você!"** | **Exagero** | Se você está logado no Google, Instagram, Amazon ou aceitando cookies de terceiros, o site sabe perfeitamente quem você é mesmo com IP da Suíça. Veja [cookies, rastreamento e modo anônimo](/pt/cookies-rastreamento-e-modo-anonimo-o-que-cada-um-realmente-esconde) |
| **"Esconde sua navegação da operadora e do Wi-Fi do hotel"** | **Verdade!** | O Wi-Fi do hotel e a operadora não veem mais os domínios acessados (apenas que você está conectado a um servidor VPN) |
| **"Esconde seu IP residencial de sites, jogos e downloads P2P"** | **Verdade!** | Os sites e pares externos enxergam apenas o IP compartilhado do servidor da VPN |
| **"Conecta com segurança à rede da empresa ou ao seu homelab"** | **Verdade!** | É o uso corporativo e doméstico original e mais sólido de uma VPN (WireGuard / OpenVPN / Tailscale) |

## Os 3 tipos de VPN (não confunda eles!)

Antes de assinar qualquer serviço, identifique qual dos três tipos resolve o seu problema:

1. **VPN comercial de saída para internet (Mullvad, Proton VPN, IVPN):** para esconder seu IP de sites externos, proteger conexões em viagens/hotéis, contornar restrições regionais ou separar sua navegação da sua operadora.
2. **VPN de acesso remoto pessoal (Tailscale ou WireGuard no roteador/homelab):** **gratuita** e feita para você acessar suas câmeras locais, NAS, Immich e Home Assistant fora de casa como se estivesse no Wi-Fi da sala (veja [acesso remoto seguro ao homelab](/pt/acesso-remoto-seguro-ao-homelab-vpn-tailscale-e-o-que-evitar-expor)).
3. **VPN corporativa do trabalho:** fornecida pela TI da sua empresa para acessar sistemas internos com segurança no home office (veja [trabalho remoto seguro em casa](/pt/trabalho-remoto-seguro-em-casa-vpn-da-empresa-wi-fi-e-tela-bloqueada)).

## Como escolher uma VPN comercial confiável (sem cair em "Top 10" comprados)

A maioria dos rankings de "Melhores VPNs" no Google são páginas pagas por comissão de afiliado alta, que colocam no topo as empresas que pagam mais, e não as mais transparentes. Use estes **6 critérios técnicos objetivos**:

1. **Auditorias independentes recentes e públicas:** procure empresas que contratam firmas reconhecidas de segurança (como Cure53, Trail of Bits, Securitum ou Assured) para auditar seus servidores, aplicativos e política de **não armazenamento de logs (*no-logs*)**, publicando os relatórios abertos.
2. **Código aberto nos aplicativos clientes:** quando o app de Windows, macOS, Linux, Android e iOS é open source, pesquisadores independentes conseguem conferir se há rastreadores escondidos.
3. **Protocolo WireGuard nativo:** é muito mais rápido, consome menos bateria no celular e reconecta em milissegundos ao trocar do Wi-Fi para o 5G (muito superior ao OpenVPN antigo na maioria dos cenários).
4. **Servidores rodando em memória RAM (diskless):** servidores sem HD físico garantem que nenhum dado de sessão persista após um reinício ou apreensão.
5. **Modelo de preço transparente (sem pegadinha de "85% OFF só hoje"):** desconfie de contadores regressivos falsos e planos que multiplicam por 3 na renovação automática.
6. **Servidores no Brasil ou América do Sul:** essencial para não destruir sua latência (ping) e velocidade de navegação no dia a dia.

### Exemplos amplamente respeitados pela comunidade de segurança

* **Mullvad VPN:** referência máxima em privacidade técnica (preço fixo mensal transparente de € 5 sem pegadinha de renovação, não pede nem e-mail para criar conta, aceita pagamento anônimo, apps 100% open source e múltiplas auditorias públicas; não foca em desbloquear catálogos de streaming).
* **Proton VPN:** excelente opção suíça de código aberto e auditada, com **único plano gratuito honesto do mercado** (sem limite de dados e sustentado pelos assinantes pagos, sem vender histórico!), além de planos pagos com servidores rápidos no Brasil e suporte a streaming.
* **IVPN:** modelo semelhante ao Mullvad (extremamente transparente, open source, auditado e sem marketing agressivo).

## O perigo oculto das "VPNs grátis" na loja de aplicativos e extensões

Com a rara exceção do plano gratuito do **Proton VPN** (que restringe escolha manual de país e P2P, mas mantém o mesmo rigor ético do serviço pago), **quase todas as "VPNs grátis ilimitadas"** da Play Store, App Store e Chrome Web Store são armadilhas de privacidade. Já houve dezenas de escândalos documentados de apps gratuitos registrando cada site visitado, vendendo dados para corretores comerciais ou transformando o celular do usuário em proxy residencial para terceiros desconhecidos. Confira também [extensões do navegador: como auditar as suas](/pt/extensoes-do-navegador-as-uteis-as-espias-e-como-auditar-as-suas).

## Checklist: preciso mesmo pagar uma VPN comercial hoje?

* **Você provavelmente NÃO precisa pagar VPN agora se:** só navega em casa no Wi-Fi próprio e no 4G/5G do celular, não acessa redes Wi-Fi públicas desconfiáveis e quer apenas se proteger de golpes digitais. Nesse caso, invista primeiro seu tempo (de graça!) em [gerenciador de senhas](/pt/gerenciador-de-senhas-para-a-familia-comece-sem-travar-ninguem), [passkeys](/pt/passkeys-sem-misterio-o-que-sao-e-como-ativar-nas-contas-principais) e um navegador com bloqueador de rastreadores.
* **Vale muito a pena usar uma VPN confiável se:** você viaja com frequência e trabalha em hotéis/aeroportos, quer impedir a operadora de registrar seu histórico de navegação, precisa ocultar seu IP residencial ou quer acessar conteúdos restritos a outras regiões.

## Perguntas frequentes (FAQ)

### Usar VPN deixa a internet mais lenta?

Com o protocolo moderno **WireGuard** conectado a um servidor próximo (por exemplo, São Paulo), a perda de velocidade costuma ser pequena (5% a 15%) e quase imperceptível no dia a dia. A lentidão só fica notável quando você escolhe servidores muito distantes (como Japão ou Europa) por causa da distância física da fibra óptica aumentando a latência (ping).

### Bancos brasileiros ou sites do governo (Gov.br) bloqueiam acesso por VPN?

Sim, com bastante frequência! Bancos, corretoras, Mercado Livre e portais do governo frequentemente bloqueiam ou exigem verificações extras quando detectam IPs conhecidos de datacenters de VPN (especialmente IPs de fora do Brasil) por prevenção antifraude. A solução simples é usar o recurso de **Split Tunneling (túnel dividido)** do aplicativo de VPN para deixar os apps bancários fora da VPN, ou pausar a VPN rapidamente ao acessar o banco.

### Usar VPN é legal no Brasil?

Sim, usar VPN para privacidade, segurança em Wi-Fi público, trabalho remoto ou acesso ao homelab é **100% legal no Brasil**. Evidentemente, qualquer atividade ilegal continua sendo ilegal usando ou não usando VPN.

### Posso usar o 4G/5G do meu celular em vez de VPN quando estiver em um café ou aeroporto?

Sim! Para tarefas rápidas e sensíveis (como abrir o aplicativo do banco ou aprovar um pagamento no aeroporto), **desligar o Wi-Fi público e usar o 4G/5G direto da sua operadora** (ou rotear o 4G do celular para o notebook) já elimina completamente o risco da rede Wi-Fi local sem precisar de nenhum aplicativo extra.

## Fontes

* [EFF (Electronic Frontier Foundation): Choosing the VPN That's Right for You](https://ssd.eff.org/module/choosing-vpn-thats-right-you) (EFF)
* [Privacy Guides: Independent VPN Criteria and Technical Recommendations](https://www.privacyguides.org/en/vpn/) (Privacy Guides)
* [WireGuard Project: Fast, Modern, Secure VPN Tunnel Technical Whitepaper](https://www.wireguard.com/) (WireGuard)
* [CERT.br / NIC.br: Cartilha de Segurança para Internet (Redes Wi-Fi Públicas e Criptografia)](https://cartilha.cert.br/) (CERT.br / NIC.br)
