# Servidor de Minecraft e jogos em casa: hospede para amigos com segurança

**Resposta direta:** Hospedar um servidor de Minecraft, Terraria, Valheim ou Palworld em casa sai mais barato do que pagar mensalidade em nuvem e dá controle total sobre mods e backups, desde que você isole o servidor da sua rede doméstica. Use Docker (com imagens maduras como `itzg/minecraft-server` ou painéis como Crafty Controller e Pterodactyl), conecte seus amigos por VPN mesh (como Tailscale ou Playit.gg) em vez de abrir portas diretamente no roteador residencial, ative whitelist obrigatória e agende backups automáticos do mundo.

---

## Pontos-chave

1. Evite abrir portas direto no roteador da sua casa (port forwarding): use **Tailscale** para grupos fechados de amigos ou um túnel dedicado (como **Playit.gg**) para esconder seu IP residencial e evitar ataques DDoS e varreduras.
2. Rode cada servidor de jogo isolado em container **Docker** ou em uma VM dedicada no Proxmox, com limite explícito de RAM e CPU para não derrubar o resto do seu homelab.
3. Ative **whitelist** (`online-mode=true` no Minecraft), defina um backup diário compactado da pasta `world/` e mantenha cópia externa seguindo a regra 3-2-1.
4. Para Minecraft com 4 a 10 amigos, o gargalo principal é o **desempenho single-core da CPU**, SSD rápido e 4 GB a 8 GB de RAM dedicada, e não a placa de vídeo (servidores dedicados de jogos não usam GPU).

---

## Por que hospedar servidor de jogos no homelab vale a pena

Quem já alugou um servidor de Minecraft com mods, Valheim, Terraria, Factorio ou Palworld sabe que os planos mensais baratos travam quando quatro amigos exploram áreas diferentes ao mesmo tempo, enquanto planos com 8 GB ou 16 GB de RAM custam caro todos os meses.

Se você já tem um [mini PC ou PC antigo de homelab](/pt/mini-pc-ou-pc-antigo-para-homelab-como-escolher-sem-gastar-a-toa) ligado em casa com conexão fibra cabeada, consegue hospedar mundos privados com latência excelente para amigos da mesma região, instalar qualquer modpack sem restrição de painel pago e guardar o mundo da turma por anos sem medo de perder tudo se cancelar uma assinatura.

---

## Quanto hardware realmente é necessário por jogo

Um erro comum é achar que o servidor precisa de placa de vídeo gamer. O servidor dedicado calcula física, mapa, inventário e rede: **ele não renderiza gráficos**. O que manda é velocidade por núcleo de CPU (single-thread), memória RAM suficiente e SSD para gravar o mapa sem engasgar (autosave).

| Jogo (5 a 10 jogadores simultâneos) | CPU recomendada | RAM dedicada | Disco (SSD) | Observação prática |
| :--- | :--- | :--- | :--- | :--- |
| **Minecraft Vanilla / PaperMC** | 2+ núcleos rápidos (Intel N100 ou Core i3/i5 8ª+) | 4 GB a 6 GB | 10 GB | Use **PaperMC** ou **Purpur** em vez do JAR oficial: desempenho muito superior |
| **Minecraft com Modpack pesado (Forge/Fabric)** | 4 núcleos com alto clock single-core | 8 GB a 12 GB | 20 GB+ | Pré-gere os chunks com o plugin/mod **Chunky** antes de liberar para os amigos |
| **Terraria / Stardew Valley** | 2 núcleos simples | 1 GB a 2 GB | 2 GB | Roda com folga até em hardware bem modesto |
| **Valheim / Enshrouded** | 2 a 4 núcleos | 4 GB a 8 GB | 10 GB | Picos de RAM acontecem durante salvamento do mundo |
| **Palworld / ARK** | 4+ núcleos rápidos | 16 GB a 24 GB | 30 GB+ | Consome muita RAM; configure reinício agendado na madrugada |

**Regra de ouro de memória:** nunca aloque 100% da RAM do servidor para o jogo. Se o mini PC tem 16 GB de RAM e roda outros containers, reserve no máximo 8 GB para o servidor de jogos para evitar que o Linux mate o processo por falta de memória (OOM Killer).

---

## Subindo o servidor com Docker em 10 minutos (exemplo Minecraft Paper)

Rodar o servidor via [Docker](/pt/docker-para-iniciantes-seu-primeiro-container-em-30-minutos) evita instalar versões conflitantes de Java no sistema operacional e permite parar, atualizar ou migrar o mundo para outro computador copiando uma única pasta.

Exemplo enxuto de `docker-compose.yml` com a imagem mais usada da comunidade (`itzg/minecraft-server`):

```yaml
services:
  minecraft:
    image: itzg/minecraft-server:java21
    container_name: mc-amigos
    restart: unless-stopped
    ports:
      - "25565:25565"
    environment:
      EULA: "TRUE"
      TYPE: "PAPER"
      VERSION: "LATEST"
      MEMORY: "4G"
      ONLINE_MODE: "TRUE"
      ENABLE_WHITELIST: "TRUE"
      ENFORCE_WHITELIST: "TRUE"
      WHITELIST: "NickAmigo1,NickAmigo2,SeuNick"
      OPS: "SeuNick"
      MAX_PLAYERS: "10"
      VIEW_DISTANCE: "10"
      SIMULATION_DISTANCE: "8"
      TZ: "America/Sao_Paulo"
    volumes:
      - ./data:/data
    deploy:
      resources:
        limits:
          memory: 5G
```

Se você prefere interface web com botões de iniciar/parar, console ao vivo, agendador de backups e suporte a múltiplos jogos, dois painéis excelentes para rodar no homelab são:
- **Crafty Controller:** super leve e focado em Minecraft (Java e Bedrock), instala em 5 minutos via Docker.
- **Pterodactyl / Pelican Panel:** ideal se você quer gerenciar vários jogos diferentes (Minecraft, Valheim, Terraria, CS2, Palworld) com permissões separadas para amigos moderadores.

---

## Como conectar seus amigos SEM expor sua rede doméstica

A maior preocupação ao hospedar jogos em casa é segurança: **nunca exponha seu IP residencial nem abra portas direto na mesma rede onde ficam seu NAS, câmeras e computadores pessoais** se houver uma alternativa mais segura.

Você tem três caminhos práticos, do mais seguro ao mais tradicional:

### Opção 1: Tailscale (a melhor para grupo fixo de 3 a 8 amigos)
Cada amigo instala o **Tailscale** no PC (gratuito) e você compartilha apenas a máquina/container do servidor de jogos usando **ACL (regras de acesso)** permitindo exclusivamente a porta do jogo (ex.: TCP `25565`).
- **Vantagens:** zero portas abertas no seu roteador, funciona mesmo atrás de CGNAT da operadora de fibra, criptografia WireGuard ponta a ponta e ninguém vê seu IP residencial. Veja mais sobre essa arquitetura no guia de [acesso remoto seguro ao homelab](/pt/acesso-remoto-seguro-ao-homelab-vpn-tailscale-e-o-que-evitar-expor).

### Opção 2: Túnel dedicado para jogos (Playit.gg ou VPS barata com WireGuard)
Se seus amigos jogam no console (Xbox/PlayStation/Switch) ou não querem instalar VPN no PC, você pode rodar o agente gratuito do **Playit.gg** (ou usar uma VPS simples fazendo túnel WireGuard para sua casa).
- **Vantagens:** seus amigos digitam um endereço público comum (como `meujogo.exemplo.com:25565`), funciona com CGNAT sem precisar de IP fixo e esconde o IP real da sua residência.

### Opção 3: Port Forwarding no roteador (apenas se você isolar em VLAN)
Se você realmente optar por abrir a porta no roteador (e tiver IP público fora de CGNAT), coloque o servidor de jogos em uma **VM isolada no [Proxmox VE](/pt/proxmox-ve-passo-a-passo-virtualizacao-gratuita-em-casa)** dentro de uma **VLAN isolada** (DMZ) sem permissão de iniciar conexões para sua rede interna, mantenha `ONLINE_MODE=TRUE` e `WHITELIST=TRUE` ativos e use um domínio dinâmico (DDNS) em vez de passar o IP numérico.

---

## Cinco regras de segurança e backup que salvam o mundo da turma

1. **Whitelist sempre ligada:** servidores abertos na internet são varridos em menos de 10 minutos por bots que entram no mundo apenas para explodir construções (griefing). Com whitelist ativa, apenas os nicks autorizados conseguem entrar.
2. **Mantenha `ONLINE_MODE=TRUE`:** desativar a autenticação oficial permite que qualquer pessoa entre usando o nome do administrador (`OP`) sem senha, assumindo controle total do servidor.
3. **Backup automático do mundo todo dia:** configure uma rotina que pausa/salva o mundo (`save-off` / `save-all` ou backup nativo do Crafty Controller) e copia a pasta `data/world` para o seu NAS e nuvem seguindo a regra de [backup 3-2-1 no homelab](/pt/backup-3-2-1-no-homelab-a-regra-que-evita-perder-tudo-de-uma-vez). Nada dói mais do que perder 200 horas de construção dos amigos por corrupção de arquivo após queda de luz.
4. **Nobreak (UPS) ou desligamento limpo:** mundos de Minecraft e Valheim gravam dados continuamente no disco. Uma queda brusca de energia no meio de um salvamento pode corromper chunks inteiros.
5. **Reinício programado na madrugada:** servidores de jogos acumulam uso de memória ao longo de dias. Um reinício automático às 4h da manhã (quando ninguém está jogando) mantém o servidor leve e estável a semana inteira.

---

## Perguntas frequentes

### Minha internet residencial tem CGNAT (não consigo abrir porta). Ainda consigo hospedar?
Sim! Tanto o **Tailscale** quanto o **Playit.gg** atravessam CGNAT automaticamente sem exigir nenhuma configuração no roteador nem pedido de IP fixo à operadora.

### Qual velocidade de upload de internet eu preciso?
Muito menos do que parece. Para Minecraft com 8 jogadores, o consumo médio gira em torno de **2 a 8 Mbps de upload**. O que importa muito mais do que ter 500 Mbps é a **estabilidade da conexão (cabo Ethernet no servidor)** e o ping baixo na fibra óptica.

### Posso rodar o servidor de jogos no mesmo mini PC do Home Assistant ou Jellyfin?
Pode, desde que o hardware tenha folga de RAM e você imponha **limites rígidos de memória e CPU no Docker** (ou rode em uma VM separada no Proxmox). Se o servidor de jogos consumir 100% da CPU durante geração de mapa, sem limite ele pode causar lentidão temporária nos outros serviços da casa.

---

## Próximo passo prático

Escolha um jogo leve para o primeiro teste (como Minecraft Paper via Docker com `MEMORY: "4G"` e `WHITELIST: "TRUE"`), conecte um amigo via Tailscale ou Playit.gg e valide o ping e o backup automático do mundo antes de convidar a turma inteira. Em uma tarde, você terá um servidor privado, rápido e sem mensalidade.
