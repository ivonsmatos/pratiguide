# WireGuard no homelab: VPN própria para acessar sua rede de qualquer lugar

**Resposta direta:** Instalar o WireGuard no homelab cria um túnel criptografado rápido e leve para acessar seu NAS, Home Assistant, fotos e arquivos da rede de casa pelo celular ou notebook sem expor painéis administrativos na internet pública. A forma mais prática é subir o container `wg-easy` em Docker no servidor local, configurar um DNS dinâmico gratuito (DuckDNS ou Cloudflare DDNS) e redirecionar apenas uma porta UDP (como `51820`) no roteador, ou usar Tailscale (que roda WireGuard por baixo) se sua operadora usar CGNAT e bloquear portas de entrada.

Muita gente que monta um servidor em casa cai em uma de duas armadilhas ao precisar de acesso externo: ou abre dezenas de portas no roteador expondo SSH, Proxmox e serviços internos a robôs de ataque 24 horas por dia, ou paga por VPNs comerciais que não resolvem o acesso à sua própria rede doméstica. O WireGuard resolve o problema na raiz: ele adiciona uma única porta UDP silenciosa (que não responde a varreduras sem chave criptográfica válida), consome pouquíssima bateria no celular e entrega velocidades muito superiores ao OpenVPN tradicional.

## Pontos-chave

1. Antes de configurar o WireGuard direto no seu roteador, verifique se sua conexão residencial tem IP público real ou se está atrás de CGNAT da operadora.
2. O projeto `wg-easy` em Docker combina o servidor WireGuard com uma interface web simples que gera QR Code para configurar Android e iPhone em 10 segundos.
3. Escolha entre **Split Tunnel** (tráfego só da rede de casa passa pela VPN, mantendo sua internet rápida na rua) e **Full Tunnel** (todo o tráfego passa por casa, ideal em Wi-Fi público de aeroporto ou hotel).
4. Nunca exponha a interface web de administração do `wg-easy` (`porta 51821`) para a internet: libere no roteador exclusivamente a porta UDP do WireGuard (`51820`).

## Primeiro passo obrigatório: checar se você está atrás de CGNAT

No Brasil, muitas operadoras de fibra residencial colocam o cliente em **CGNAT** (vários assinantes dividem o mesmo IPv4 público). Nesse cenário, redirecionar portas no roteador simplesmente não funciona.

Para testar em 1 minuto:
1. Abra o painel do seu roteador principal e anote o **IP WAN (Internet)** exibido na tela de status.
2. Acesse um site como `ifconfig.me` ou `whatismyip.com` no navegador.
3. Compare os dois endereços:
   - **Se forem iguais** (e o IP WAN não começar com `100.64.x.x` a `100.127.x.x`): você tem IPv4 público real e pode rodar WireGuard direto em casa com port forwarding.
   - **Se forem diferentes** (ou o IP WAN começar com `100.64.x.x`): você está em CGNAT. Nesse caso, peça à operadora um IP público (ou IPv6) ou use Tailscale / VPS barata como ponte, conforme detalhado em [acesso remoto seguro ao homelab](/pt/acesso-remoto-seguro-ao-homelab-vpn-tailscale-e-o-que-evitar-expor).

Se ainda está estruturando a base do seu servidor, vale conferir antes o guia pilar [o que é homelab e como começar do zero com o que você já tem](/pt/o-que-e-homelab-e-como-comecar-do-zero-com-o-que-voce-ja-tem).

## Passo a passo: subindo WireGuard com `wg-easy` no Docker

Usar Docker com `wg-easy` evita editar arquivos de chave e roteamento na mão e facilita muito adicionar ou revogar celulares da família.

### 1. Configure um endereço fixo (DDNS)
Como o IP público residencial muda quando o modem reinicia, configure um subdomínio gratuito (DuckDNS, Dynu ou seu domínio na Cloudflare com script DDNS) apontando sempre para o IP atual da sua casa, por exemplo `vpn.seudominio.com`.

### 2. Crie o `compose.yaml` no seu servidor Linux
Crie uma pasta `/srv/stacks/wireguard` no host com [Docker](/pt/docker-para-iniciantes-seu-primeiro-container-em-30-minutos) e salve o arquivo abaixo (ajuste `WG_HOST`, o hash de senha bcrypt e a faixa de IP se necessário):

```yaml
services:
  wg-easy:
    image: ghcr.io/wg-easy/wg-easy:14
    container_name: wg-easy
    environment:
      - LANG=pt
      - WG_HOST=vpn.seudominio.com
      - PASSWORD_HASH=$$2a$$12$$SUBSTITUA_PELO_HASH_BCRYPT
      - PORT=51821
      - WG_PORT=51820
      - WG_DEFAULT_ADDRESS=10.8.0.x
      - WG_DEFAULT_DNS=192.168.1.50
      - WG_ALLOWED_IPS=192.168.1.0/24, 10.8.0.0/24
    volumes:
      - ./config:/etc/wireguard
    ports:
      - "51820:51820/udp"
      - "127.0.0.1:51821:51821/tcp"
    restart: unless-stopped
    cap_add:
      - NET_ADMIN
      - SYS_MODULE
    sysctls:
      - net.ipv4.ip_forward=1
      - net.ipv4.conf.all.src_valid_mark=1
```

Repare em dois detalhes de segurança importantes nesse arquivo:
- `WG_DEFAULT_DNS=192.168.1.50` aponta para seu Pi-hole ou AdGuard Home local, garantindo bloqueio de anúncios e nomes locais mesmo no 4G/5G.
- `127.0.0.1:51821:51821/tcp` (ou o IP local do servidor) mantém o painel web restrito à rede interna.

### 3. Redirecione a porta no roteador
No painel do seu roteador de casa:
1. Fixe o IP local do servidor (reserva DHCP, ex.: `192.168.1.50`).
2. Crie uma única regra de **Encaminhamento de Porta (Port Forwarding)**:
   - **Porta externa:** `51820`
   - **Porta interna:** `51820`
   - **Protocolo:** exclusivamente **UDP**
   - **Destino:** `192.168.1.50`

### 4. Crie os clientes e escaneie o QR Code
1. Acesse o painel local do `wg-easy` pelo navegador dentro de casa.
2. Clique em **Novo Cliente**, dê um nome claro (`Celular-Joao`, `Notebook-Viagem`) e gere o QR Code.
3. Instale o aplicativo oficial **WireGuard** no Android, iPhone, Windows, macOS ou Linux e escaneie o QR Code.
4. **Teste real fora do Wi-Fi:** desligue o Wi-Fi do celular, fique apenas no 4G/5G, ative a chave do WireGuard e tente abrir seu Home Assistant ou NAS pelo IP local (ex.: `http://192.168.1.50:8123`).

## Split Tunnel vs. Full Tunnel: qual escolher em cada perfil

Uma vantagem enorme do WireGuard é poder ter dois perfis no mesmo celular (basta duplicar o cliente ou ajustar o campo `AllowedIPs`):

| Modo | Valor em `AllowedIPs` | O que passa pela VPN | Melhor uso |
| --- | --- | --- | --- |
| Split Tunnel (só casa) | `192.168.1.0/24, 10.8.0.0/24` | Apenas acesso aos servidores de casa e DNS local | Uso diário no 4G/5G sem limitar velocidade |
| Full Tunnel (tudo por casa) | `0.0.0.0/0, ::/0` | 100% do tráfego sai pela internet de casa | Wi-Fi público de hotel, café ou aeroporto |

## WireGuard puro vs. Tailscale: qual faz mais sentido para você?

Muita gente confunde os dois, mas o Tailscale usa o próprio protocolo WireGuard por baixo com uma camada de coordenação automática:

- **Escolha WireGuard puro (`wg-easy`):** se você tem IPv4 público (sem CGNAT), quer independência total sem nenhuma conta de terceiros, controle completo sobre roteamento e máxima velocidade direta ponto a ponto.
- **Escolha Tailscale:** se você está em CGNAT, não quer mexer no roteador nem manter DDNS e prefere instalar em 2 minutos com login SSO.

Para entender quando uma VPN realmente protege sua privacidade e quando é apenas marketing, leia também [VPN: quando protege, quando é só propaganda e como escolher](/pt/vpn-quando-protege-quando-e-so-propaganda-e-como-escolher).

## Erros comuns e como diagnosticar rápido

- **Handshake não acontece (0 bytes recebidos):** quase sempre é CGNAT na operadora, protocolo configurado como TCP em vez de UDP no roteador, ou firewall do Linux (`ufw`) bloqueando `51820/udp`.
- **Conecta, mas não abre nada da rede local:** confira se o IP da sua rede doméstica (`192.168.1.0/24` ou `192.168.0.0/24`) bate com o que você colocou em `WG_ALLOWED_IPS` e se o `ip_forward` está ativo no host.
- **Conflito de sub-rede em Wi-Fi de terceiros:** se sua rede de casa usa `192.168.1.0/24` e você está em um café que também usa `192.168.1.0/24`, o celular pode se confundir. Usar uma faixa menos comum em casa (como `192.168.50.0/24` ou `10.10.20.0/24`) elimina esse conflito para sempre.

Lembre-se de incluir a pasta `./config` do WireGuard no seu [backup 3-2-1 no homelab](/pt/backup-3-2-1-no-homelab-a-regra-que-evita-perder-tudo-de-uma-vez) para não precisar recriar todos os QR Codes se trocar de servidor.

## Perguntas frequentes

### Deixar a porta 51820 UDP aberta para o WireGuard é seguro?

Sim. Diferente de SSH ou servidores web que respondem a qualquer conexão dizendo qual software está rodando, o WireGuard é silencioso por padrão: qualquer pacote sem assinatura criptográfica válida é descartado sem resposta, tornando a porta praticamente invisível para varreduras automáticas na internet.

### Posso deixar o WireGuard ligado o tempo todo no celular?

Pode. Como o WireGuard não fica enviando pacotes desnecessários quando não há tráfego (exceto um pequeno keepalive opcional), o impacto na bateria é mínimo em comparação a VPNs antigas. No modo Split Tunnel, você mantém acesso instantâneo ao Home Assistant, Immich e Pi-hole sem perder velocidade de download no 5G.

### Se eu perder ou tiver o celular roubado, o ladrão acessa minha rede de casa?

Você pode revogar o acesso daquele aparelho específico em menos de 10 segundos no painel do `wg-easy` (basta desativar ou excluir o cliente `Celular-X`), derrubando imediatamente a chave criptográfica dele sem afetar nenhum outro dispositivo da família.
