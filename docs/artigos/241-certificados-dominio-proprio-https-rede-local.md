# Certificados, domínio próprio e HTTPS dentro da rede local

**Resposta direta:** Você não precisa expor seu homelab na internet pública para ter endereços limpos com cadeado verde (HTTPS válido) dentro de casa. O método mais limpo e seguro é registrar um domínio barato, usar um proxy reverso local (como Caddy ou Nginx Proxy Manager) com desafio DNS-01 do Let's Encrypt para gerar certificados TLS válidos sem abrir nenhuma porta no roteador, e apontar um subdomínio interno (como `*.casa.seudominio.com`) para o IP local do seu servidor via DNS local (AdGuard Home ou Pi-hole).

---

## Pontos-chave

1. HTTPS dentro da rede local não é luxo: serviços modernos como **Vaultwarden**, **Passkeys**, aplicativos móveis do **Home Assistant** e recursos de microfone/câmera no navegador **exigem HTTPS válido** para funcionar corretamente.
2. O desafio **DNS-01** do Let's Encrypt emite certificados reais e reconhecidos por todos os celulares e computadores da casa **sem abrir as portas 80 ou 443** no seu roteador.
3. Combine **DNS local (split-horizon DNS)** no AdGuard Home ou Pi-hole com um proxy reverso (**Caddy** ou **Nginx Proxy Manager**) para trocar `192.168.1.50:8123` por `https://ha.casa.seudominio.com`.
4. Usar um certificado curinga (`*.casa.seudominio.com`) evita publicar o nome de cada serviço interno nos logs públicos de transparência de certificados (Certificate Transparency).

---

## Por que usar HTTPS e domínio próprio só na rede local

No começo do homelab, todo mundo acessa os serviços digitando `http://192.168.1.50:8096` (Jellyfin), `http://192.168.1.50:8123` (Home Assistant) ou `http://192.168.1.50:3001` (Forgejo). Logo aparecem quatro problemas irritantes:

1. **Ninguém na família decora IP e porta:** explicar para alguém digitar `:2283` no navegador do celular para abrir o Immich trava o uso diário.
2. **Recursos bloqueados sem HTTPS:** o [Vaultwarden (cofre de senhas)](/pt/vaultwarden-cofre-de-senhas-da-familia-hospedado-por-voce) simplesmente recusa login em navegadores modernos sem HTTPS; recursos como área de transferência, microfone do Assist no Home Assistant e Passkeys também exigem contexto seguro (`https://`).
3. **Avisos vermelhos de "Sua conexão não é particular":** certificados autoassinados obrigam você a clicar em "Avançado > Prosseguir" toda semana ou instalar uma autoridade certificadora manual em cada celular, tablet e TV da casa.
4. **Risco de abrir portas sem necessidade:** muita gente abre as portas 80 e 443 do roteador só para conseguir um certificado Let's Encrypt, expondo o servidor à internet sem querer.

Com **DNS-01 + Split-Horizon DNS**, você resolve os quatro problemas ao mesmo tempo mantendo **zero portas abertas para a internet**.

---

## Como a arquitetura funciona em 3 peças simples

O fluxo dentro da sua rede doméstica fica assim:

1. **Domínio barato (ex.: `seudominio.com` ou `seudominio.com.br`):** gerenciado em um provedor de DNS com suporte a API (Cloudflare DNS gratuito é o mais fácil e suportado por praticamente todas as ferramentas).
2. **DNS local na sua rede ([AdGuard Home ou Pi-hole](/pt/adguard-home-ou-pi-hole-qual-bloqueador-de-rede-escolher)):** quando qualquer celular ou PC em casa pergunta por `*.casa.seudominio.com`, o DNS local responde com o **IP interno do seu proxy reverso** (por exemplo, `192.168.1.50`), sem precisar sair para a internet.
3. **Proxy reverso local (Caddy ou Nginx Proxy Manager):** recebe a conexão na porta `443` interna, apresenta o certificado Let's Encrypt válido para `*.casa.seudominio.com` e encaminha internamente para `127.0.0.1:8123` (Home Assistant), `127.0.0.1:8096` (Jellyfin), `127.0.0.1:8000` (Vaultwarden), etc.

**E fora de casa?** Se você usa [Tailscale ou WireGuard](/pt/acesso-remoto-seguro-ao-homelab-vpn-tailscale-e-o-que-evitar-expor), basta configurar o seu DNS local (ou o IP Tailscale do proxy) como nameserver no painel da VPN: os **mesmos endereços `https://ha.casa.seudominio.com`** continuam funcionando no 4G/5G com cadeado verde e zero portas expostas!

---

## Passo a passo prático (usando Cloudflare DNS + Nginx Proxy Manager ou Caddy)

### Passo 1: Crie um token de API restrito no DNS
Se o seu domínio usa Cloudflare (plano gratuito):
1. No painel da Cloudflare, vá em **My Profile > API Tokens > Create Token**.
2. Use o template **Edit zone DNS** e restrinja o token **apenas** à zona do seu domínio (`seudominio.com`).
3. Copie o token gerado (ele será usado apenas pelo proxy reverso para criar e apagar o registro TXT temporário do desafio DNS-01).

### Passo 2: Peça um certificado curinga (`*.casa.seudominio.com`) via DNS-01
Por que pedir o curinga `*.casa.seudominio.com` em vez de um certificado para `cofre.seudominio.com`, `cameras.seudominio.com`? Porque toda emissão do Let's Encrypt entra em registros públicos (Certificate Transparency). Usando o curinga `*.casa.seudominio.com`, **nenhum nome dos seus serviços internos aparece em logs públicos**, e um único certificado renovado automaticamente a cada 60 dias cobre todos os seus containers!

- **No Nginx Proxy Manager (interface visual):**
  1. Vá em **SSL Certificates > Add SSL Certificate > Let's Encrypt**.
  2. Em Domain Names, digite `*.casa.seudominio.com`.
  3. Ative **Use a DNS Challenge**, escolha **Cloudflare** e cole seu API Token.
  4. Clique em Save. Em ~30 segundos o certificado válido está emitido e com renovação automática!
  5. Depois, em **Proxy Hosts**, crie cada entrada (`ha.casa.seudominio.com` -> `192.168.1.50:8123`, `vault.casa.seudominio.com` -> `192.168.1.50:8000`), selecionando esse certificado curinga na aba SSL e ativando **Force SSL** e **Websockets Support**.

- **No Caddy (arquivo de configuração enxuto):**
  Usando uma imagem Docker do Caddy compilada com o módulo `caddy-dns/cloudflare`, o `Caddyfile` inteiro fica com menos de 15 linhas:

```text
*.casa.seudominio.com {
    tls {
        dns cloudflare {env.CLOUDFLARE_API_TOKEN}
    }

    @ha host ha.casa.seudominio.com
    handle @ha {
        reverse_proxy 192.168.1.50:8123
    }

    @jellyfin host midia.casa.seudominio.com
    handle @jellyfin {
        reverse_proxy 192.168.1.50:8096
    }

    @vault host cofre.casa.seudominio.com
    handle @vault {
        reverse_proxy 192.168.1.50:8000
    }
}
```

### Passo 3: Configure o DNS local (Split-Horizon)
No **AdGuard Home** (em *Filtros > Reescritas de DNS*), adicione uma única regra curinga:
- **Domínio:** `*.casa.seudominio.com`
- **Resposta:** `192.168.1.50` (IP fixo do servidor onde roda o proxy reverso)

*(No Pi-hole, basta criar uma linha no arquivo `/etc/dnsmasq.d/02-local-wildcard.conf` com `address=/casa.seudominio.com/192.168.1.50` e reiniciar o DNS.)*

Não crie nenhum registro `A` público apontando para o seu IP residencial no painel externo do DNS! O domínio só existe internamente na sua rede e na sua VPN.

---

## Erros comuns que quebram o HTTPS local

1. **Navegador usando DNS sobre HTTPS (DoH) ignorando seu DNS local:** Chrome, Edge ou Firefox às vezes ativam "DNS Seguro" apontando direto para Cloudflare/Google público, pulando o AdGuard Home da casa. Se o domínio não resolver em um PC, confira se o DNS do roteador está entregando o IP do AdGuard/Pi-hole e ajuste o DoH do navegador para usar o DNS do sistema na rede local.
2. **Usar domínio `.local` para HTTPS:** o sufixo `.local` é reservado para mDNS (Bonjour/Avahi) e **não aceita certificados Let's Encrypt**. Use sempre um domínio real seu (`casa.seudominio.com`).
3. **Esquecer de ativar WebSockets no proxy:** Home Assistant, Jellyfin, Immich e Vaultwarden usam WebSockets para atualizações em tempo real. Sem a opção habilitada no Nginx Proxy Manager, a página abre mas trava ou não atualiza status.
4. **Conflito de porta 80/443 na máquina:** se outro serviço (como o painel do TrueNAS ou Pi-hole web) já está usando a porta `443` no mesmo IP, mova a interface web desse serviço para outra porta (ex.: `8443`) ou dê um IP dedicado para o proxy reverso.

---

## Perguntas frequentes

### Preciso comprar um domínio caro `.com` só para usar em casa?
Não. Um domínio `.com.br` custa cerca de R$ 40 por ano no Registro.br (e pode usar o DNS gratuito da Cloudflare), e extensões como `.xyz` ou `.ovh` custam ainda menos. Esse pequeno valor anual entrega HTTPS real, renovação automática e zero dor de cabeça em todos os dispositivos da família.

### E se eu não quiser pagar nenhum domínio?
Se você usa **Tailscale**, o recurso gratuito **Tailscale MagicDNS + Tailscale HTTPS (`tailscale cert`)** gera certificados Let's Encrypt válidos para endereços `servidor.sua-tailnet.ts.net` sem precisar comprar domínio. A única limitação é que só funciona nos dispositivos com o Tailscale instalado (não em Smart TVs simples na rede local).

### O certificado Let's Encrypt vai expirar se eu esquecer de renovar?
Não. Tanto o **Caddy** quanto o **Nginx Proxy Manager** renovam automaticamente o certificado via API DNS-01 cerca de 30 dias antes do vencimento (o ciclo é de 90 dias). Basta manter o token de API válido e o container rodando.

---

## Próximo passo prático

Se você já tem um domínio (ou registrar um `.com.br` hoje), aponte o DNS dele para a Cloudflare gratuita, crie um token restrito de DNS e suba o **Nginx Proxy Manager** ou **Caddy** em [Docker](/pt/docker-para-iniciantes-seu-primeiro-container-em-30-minutos). Em menos de 30 minutos, todos os serviços do seu homelab terão endereços fáceis e cadeado HTTPS válido sem nenhuma porta aberta na internet.
