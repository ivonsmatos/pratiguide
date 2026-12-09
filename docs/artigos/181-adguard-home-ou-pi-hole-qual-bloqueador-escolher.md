# AdGuard Home ou Pi-hole: qual bloqueador de rede escolher

**Resposta direta:** Tanto o AdGuard Home quanto o Pi-hole bloqueiam anúncios, rastreadores, telemetria de Smart TVs e domínios maliciosos para toda a casa direto na camada de DNS, rodando superleves em um Raspberry Pi ou container Docker. Escolha o AdGuard Home se você quer configuração mais rápida em um único binário (já com DNS criptografado DoH/DoT/DoQ nativo, controle parental por dispositivo e bloqueio de serviços como TikTok ou YouTube com 1 clique); escolha o Pi-hole (especialmente na versão v6) se você prefere a maior comunidade de tutoriais da internet, gerenciamento detalhado por grupos de regras SQL e integração clássica com o Unbound como resolvedor DNS recursivo local.

## Pontos-chave

1. Nenhum bloqueador de DNS (nem Pi-hole nem AdGuard Home) consegue remover 100% dos anúncios embutidos no mesmo domínio do vídeo (como anúncios internos do YouTube ou Reels do Instagram); para isso, você ainda combina com uBlock Origin no navegador.
2. Onde o bloqueador de rede realmente brilha é em **dispositivos que não aceitam extensões**: Smart TVs, celulares iOS/Android (anúncios dentro de jogos e apps), geladeiras/eletrodomésticos conectados e rastreadores ocultos em segundo plano.
3. O **AdGuard Home** vem "pronto de caixa" com DNS sobre HTTPS (DoH), DNS sobre TLS (DoT), filtro SafeSearch, controle de horário e bloqueio por aplicativo sem instalar extras.
4. O **Pi-hole v6** eliminou a dependência do antigo servidor web lighttpd e PHP, ficando ainda mais leve, com API moderna e excelente controle fino de grupos (ex.: bloquear menos no celular de quem precisa de links patrocinados do Google Shopping e bloquear mais na TV da sala).
5. Regra de ouro para não derrubar a internet da casa quando reiniciar o servidor: configure um **DNS secundário** (um segundo nó em um Raspberry Pi, ou um DNS confiável como fallback se preferir simplicidade).

## O que um bloqueador de rede faz (e o que ele NÃO faz)

Toda vez que um aplicativo no seu celular ou sua Smart TV tenta carregar um banner ou enviar telemetria para `metrics.fabricante.com`, ele primeiro pergunta ao servidor **DNS** qual é o endereço IP daquele domínio.

Quando você aponta o DNS do seu roteador Wi-Fi para o **AdGuard Home** ou para o **Pi-hole** rodando no seu homelab, o bloqueador compara o pedido com listas atualizadas de domínios de anúncios, golpes e rastreadores (como a lista Hagezi Multi ou OISD). Se o domínio estiver na lista, o bloqueador devolve `0.0.0.0` em menos de 1 milissegundo. O anúncio nem sequer é baixado, economizando banda e acelerando a abertura das páginas!

* **O que funciona perfeitamente:** banners em portais de notícias, rastreadores de apps no celular, telemetria de Windows/Smart TVs (Samsung, LG, Roku), domínios conhecidos de phishing e malware.
* **O que DNS não bloqueia:** anúncios servidos a partir do **mesmo domínio do conteúdo principal** (como anúncios de vídeo no YouTube, posts patrocinados no feed do Instagram/Facebook e anúncios dentro do app do Spotify).

## Comparativo direto: AdGuard Home vs. Pi-hole (v6)

| Critério prático | AdGuard Home | Pi-hole (v6) |
| --- | --- | --- |
| **Instalação e manutenção** | Binário único em Go (superlimpo em Docker ou Linux) | Container único leve (v6 trouxe servidor web integrado em C) |
| **DNS criptografado (DoH / DoT / DoQ)** | **Nativo na interface** (basta colar a URL do Cloudflare/Quad9) | Precisa de complemento (ex.: `cloudflared` ou `Unbound` recursivo) |
| **Bloqueio de serviços com 1 clique** | **Sim** (TikTok, Instagram, Roblox, Steam, etc., inclusive por agenda) | Possível, mas exige montar listas/regex manualmente por grupo |
| **Controle granular por grupos/dispositivos** | Bom (configuração por cliente persistente) | **Excelente** (grupos nomeados ligando listas específicas a conjuntos de aparelhos) |
| **Interface e gráficos** | Moderna, limpa e intuitiva para iniciantes | Muito detalhada, técnica e com excelente histórico pesquisável (*Query Log*) |
| **DNS local (Rewrites para homelab)** | Muito fácil (inclusive suporta **wildcards** `*.casa.lan` direto na UI!) | Fácil para registros A/CNAME exatos (wildcards exigem config manual no dnsmasq) |
| **Consumo de recursos** | ~60 a 120 MB de RAM | ~50 a 100 MB de RAM |
| **Código aberto e licença** | Open source (GPLv3), gratuito | Open source (EUPL), gratuito (mantido por doações) |

## Quando escolher o AdGuard Home

Vá direto de **AdGuard Home** se:

* Você quer subir em 5 minutos no Docker e já ter **DNS criptografado (DoH/DoT)** upstream configurado na interface sem precisar subir um segundo container.
* Você usa proxy reverso no homelab e quer criar **DNS wildcard local** (`*.homelab.lan` apontando direto para o IP do Caddy/Nginx Proxy Manager) em 2 cliques pela interface web.
* Você tem crianças em casa e quer ativar **SafeSearch** (Google/Bing/YouTube restrito) ou pausar o acesso ao Roblox/TikTok no tablet das crianças com um botão simples.

## Quando escolher o Pi-hole

Vá direto de **Pi-hole** se:

* Você gosta do combo clássico **Pi-hole + Unbound** (um resolvedor DNS recursivo local que conversa direto com os servidores raiz da internet sem entregar seu histórico de consultas para Cloudflare nem Google!).
* Você quer **grupos avançados de regras** (por exemplo: grupo `Restrito` para TVs e IoT com listas agressivas; grupo `Familia` com lista moderada que não quebra links patrocinados do Google Shopping nem apps de banco; grupo `Sem_Bloqueio` para testes).
* Você valoriza a maior biblioteca de tutoriais, dashboards Grafana e integrações prontas da comunidade (inclusive excelente card no Home Assistant).

## Qual lista de bloqueio usar sem quebrar sites da família (o segredo do WAF doméstico!)

O motivo número 1 pelo qual a família pede para "desligar esse negócio do servidor" é empilhar 25 listas aleatórias da internet até quebrar o aplicativo do banco, o Pix, o Globoplay ou o primeiro link de busca do Google.

**Regra de paz doméstica:** comece com **uma única lista bem mantida e testada contra falsos positivos**:

* **Hagezi Multi NORMAL** (ou **Hagezi Multi PRO** para quem tolera liberar 1 ou 2 exceções raras): atualmente considerada uma das listas mais bem curadas do mundo.
* **OISD Big:** famosa justamente pela política rigorosa de evitar quebrar sites comuns e aplicativos do dia a dia.
* **Complemento de segurança:** adicione a lista **Hagezi Threat Intelligence Feeds** (focada especificamente em domínios de phishing, golpes e malware, com impacto quase nulo em sites legítimos).

Se alguém na casa reclamar que "um link não abriu", abra o **Query Log** filtrado pelo IP do celular da pessoa, identifique o domínio bloqueado nos últimos 10 segundos e clique em **Desbloquear / Allow** (ou coloque aquele aparelho em um grupo mais permissivo).

## O erro fatal de rede: ponto único de falha no DNS

Se você apontar o servidor DNS do roteador da casa **exclusivamente** para o seu mini PC principal e precisar reiniciar o servidor para manutenção (como vimos em [atualizar o homelab sem quebrar tudo](/pt/atualizar-o-homelab-sem-quebrar-tudo-rotina-snapshot-e-rollback)), **a internet da casa inteira vai parecer "fora do ar"** (mesmo com a fibra óptica funcionando!), porque nenhum aparelho conseguirá traduzir nomes de sites!

Existem duas formas limpas de evitar esse estresse:

1. **Redundância real (ideal):** rode uma instância secundária do AdGuard Home ou Pi-hole em um segundo hardware de baixo consumo, como um [Raspberry Pi parado na gaveta](/pt/raspberry-pi-como-servidor-o-que-ele-aguenta-e-o-que-ele-nao-aguenta), usando sincronização automática (`adguardhome-sync` ou `nebula-sync`) e cadastre os dois IPs no DHCP do roteador (`DNS 1: 192.168.1.10`, `DNS 2: 192.168.1.11`).
2. **Atenção ao "DNS 2 público" no roteador:** muita gente coloca `DNS 1 = Pi-hole` e `DNS 2 = 1.1.1.1` achando que o `1.1.1.1` só será usado se o Pi-hole cair. **Na prática, o protocolo DNS não funciona estritamente como "primário/reserva":** celulares Android e Windows frequentemente consultam o DNS 2 aleatoriamente mesmo com o DNS 1 online, deixando passar metade dos anúncios! Só use um DNS público como DNS 2 se você aceitar esse vazamento parcial em troca de nunca ficar sem internet.

## Onde configurar o DNS no roteador (DHCP LAN vs. WAN)

* **Configure no servidor DHCP da LAN (preferido):** assim cada celular, TV e computador recebe diretamente o IP do seu AdGuard Home/Pi-hole, e o painel mostra **qual aparelho exato** fez cada consulta (facilitando diagnosticar problemas e aplicar regras por dispositivo!).
* **Atenção ao IPv6 da operadora:** se a sua fibra óptica entrega IPv6 na rede doméstica, celulares modernos podem ignorar seu Pi-hole IPv4 e consultar o servidor DNS IPv6 da operadora! Para bloqueio consistente, configure também o IP local IPv6 (ULA) do seu AdGuard/Pi-hole no roteador (ou desative o anúncio de DNS IPv6 da operadora na LAN).

Combine seu bloqueador de rede com boa higiene nos navegadores em [cookies, rastreamento e modo anônimo](/pt/cookies-rastreamento-e-modo-anonimo-o-que-cada-um-realmente-esconde) e [extensões do navegador](/pt/extensoes-do-navegador-as-uteis-as-espias-e-como-auditar-as-suas).

## Perguntas frequentes (FAQ)

### AdGuard Home ou Pi-hole funcionam fora de casa no 4G/5G?

Sim! Se você roda [Tailscale ou WireGuard no seu homelab](/pt/acesso-remoto-seguro-ao-homelab-vpn-tailscale-e-o-que-evitar-expor), basta configurar o Tailscale para usar o IP do seu AdGuard Home ou Pi-hole como **Global Nameserver**. Assim seu celular bloqueia anúncios e rastreadores até na rua pelo 5G, sem abrir a porta 53 para a internet pública (nunca abra a porta 53 no roteador, pois vira alvo de ataques de amplificação DNS!).

### Posso testar o AdGuard Home ou Pi-hole em apenas 1 computador antes de aplicar na casa inteira?

Sim, e é exatamente o jeito mais seguro de começar! Suba o container no homelab e configure o IP dele manualmente nas configurações de Wi-Fi apenas do seu próprio notebook ou celular por 3 dias. Quando confirmar que tudo está estável e que nenhuma lista quebrou seus apps essenciais, aí sim aplique no DHCP do roteador para a família toda.

### Por que o Google Shopping ou links patrocinados do Google param de abrir com bloqueador de DNS?

Porque os links marcados como "Patrocinado" no topo da busca do Google passam por domínios de rastreamento de cliques (`googleadservices.com`, `ad.doubleclick.net`), que quase todas as listas bloqueiam por padrão. Se alguém da família usa muito o carrossel de preços do Google Shopping, basta liberar `www.googleadservices.com` na lista de exceções ou colocar o aparelho dessa pessoa em um grupo mais leve.

### Preciso desativar o "DNS Privado" do Android ou a "Retransmissão Privada" do iPhone?

Sim, se quiser que o bloqueador local filtre o aparelho na rede Wi-Fi de casa. O recurso "DNS Privado" (DoT configurado para `dns.google` no Android) e o "DNS Seguro" dentro do Chrome enviam consultas criptografadas direto para fora da rede, pulando o Pi-hole/AdGuard Home da sua casa.

## Fontes

* [AdGuard Home Official Documentation and Wiki](https://github.com/AdguardTeam/AdGuardHome/wiki) (AdGuard Team)
* [Pi-hole Official Documentation (v6 Architecture and Group Management)](https://docs.pi-hole.net/) (Pi-hole LLC)
* [Hagezi DNS Blocklists: Maintained Lists and False-Positive Guidelines](https://github.com/hagezi/dns-blocklists) (HaGeZi)
* [OISD Blocklist Project: Design Philosophy and Usage](https://oisd.nl/) (OISD)
