# Projeto final: homelab completo e barato para backup, mídia e automação

**Resposta direta:** Um homelab completo, barato e econômico para backup, mídia e automação cabe em um único mini PC x86-64 (como Intel N100 ou corporativo usado de 8ª geração com 16 GB de RAM e SSD NVMe de 512 GB a 1 TB), um HD externo USB 3.0 ou segundo disco para dados e cópia local, um coordenador Zigbee USB com cabo extensor e um nobreak básico. Rodando Proxmox VE com apenas duas máquinas principais (uma VM dedicada ao Home Assistant OS e uma VM Linux com Docker para Immich, Jellyfin, Pi-hole/AdGuard, Vaultwarden e backup 3-2-1 via Restic), você consome entre 12 W e 25 W contínuos e substitui várias assinaturas mensais sem transformar a casa em sala de servidores.

Ao longo de uma jornada no mundo do self-hosting, é fácil se perder em dezenas de tutoriais isolados e não saber como encaixar todas as peças em um projeto único, coerente e acessível. Este projeto final reúne tudo em uma arquitetura enxuta, silenciosa, testada e fácil de manter em menos de uma hora por mês, pensando em custo real no Brasil e estabilidade para toda a família.

## Pontos-chave

1. Um único mini PC moderno (12 W a 25 W) com 16 GB de RAM e SSD NVMe aguenta com folga Home Assistant, fotos no Immich, filmes no Jellyfin, bloqueador de anúncios na rede e backups automatizados.
2. Separar o servidor em apenas duas VMs no Proxmox VE (Home Assistant OS + VM Linux com Docker) mantém a automação residencial blindada contra testes e atualizações de containers.
3. O orçamento inteligente prioriza armazenamento confiável, backup 3-2-1 real e um nobreak básico em vez de gastar demais em processador superdimensionado.
4. Comece instalando apenas os 5 serviços essenciais da família, valide o backup e o restore real e só depois adicione qualquer serviço extra.

## Arquitetura completa em uma folha

A beleza deste projeto está na simplicidade:

```text
[Internet / Roteador]
        │
   (Cabo Ethernet Gigabit)
        │
[Mini PC x86-64 + Nobreak] ── Proxmox VE (hipervisor)
   ├── VM 1: Home Assistant OS (+ dongle Zigbee USB via cabo extensor)
   └── VM 2: Debian/Ubuntu Server + Docker Compose
         ├── Pi-hole ou AdGuard Home (DNS local sem anúncios)
         ├── Immich (fotos e vídeos da família)
         ├── Jellyfin (filmes, séries e músicas locais)
         ├── Vaultwarden (cofre de senhas opcional)
         └── Tailscale ou WireGuard (acesso remoto seguro sem abrir portas)
        │
[Backup 3-2-1]
   ├── Cópia 1: Disco principal / SSD NVMe
   ├── Cópia 2: HD USB externo local (ou segundo disco/NAS)
   └── Cópia 3: Nuvem criptografada (Backblaze B2 / Cloudflare R2 / BorgBase)
```

## Lista de hardware e orçamento realista

Você não precisa comprar tudo no mesmo mês, mas a base principal fica muito acessível comparada a equipamentos corporativos:

| Componente | Especificação recomendada | Faixa típica (Brasil) | Função no projeto |
| --- | --- | --- | --- |
| Mini PC | Intel N100 ou Dell/Lenovo usado (i5 8ª gen), 16 GB RAM | R$ 900 a R$ 1.600 | Host principal silencioso 24/7 |
| SSD principal | NVMe 512 GB ou 1 TB (marca confiável) | R$ 280 a R$ 480 | Proxmox, VMs, bancos e cache |
| Armazenamento/Backup | 1 ou 2 HDs 2 TB a 4 TB (SATA ou USB 3.0) | R$ 400 a R$ 750 cada | Fotos, mídia e cópia local |
| Coordenador Zigbee | Dongle USB CC2652/EFR32 + cabo extensor 1,5 m | R$ 130 a R$ 220 | Sensores e automação local |
| Nobreak (UPS) | 600 VA a 1200 VA com porta USB (se possível) | R$ 350 a R$ 650 | Evita corrupção em quedas de luz |

Se você já tem um computador antigo encostado ou está em dúvida sobre o melhor ponto de partida, compare antes em [mini PC ou PC antigo para homelab](/pt/mini-pc-ou-pc-antigo-para-homelab-como-escolher-sem-gastar-a-toa) e confira como dimensionar a proteção elétrica em [nobreak UPS para homelab](/pt/nobreak-ups-para-homelab-como-dimensionar-e-desligar-com-seguranca).

## Passo a passo de montagem em 1 fim de semana

### Fase 1: instalar o Proxmox VE e configurar a rede (2 horas)
1. Conecte o mini PC diretamente no roteador por cabo Ethernet (nunca rode servidor 24/7 no Wi-Fi).
2. Instale o [Proxmox VE](/pt/proxmox-ve-passo-a-passo-virtualizacao-gratuita-em-casa) no SSD NVMe definindo um IP fixo na sua rede local (por exemplo, `192.168.1.50`).
3. Configure o fuso horário correto, atualize os repositórios comunitários (no-subscription) e ative alertas de e-mail para falhas de disco SMART.

### Fase 2: subir a VM de automação residencial (1 hora)
1. Crie a **VM 1** dedicada ao [Home Assistant OS](/pt/home-assistant-server-em-mini-pc-instalacao-local-do-zero) com 2 vCPUs, 4 GB de RAM e 64 GB de disco.
2. Faça o passthrough da porta USB onde está o coordenador Zigbee (conectado com cabo extensor longe do roteador Wi-Fi).
3. Configure o backup automático interno do Home Assistant e exporte uma cópia para fora da VM.

### Fase 3: subir a VM Linux com os 5 serviços em Docker (2 horas)
Crie a **VM 2** com Debian ou Ubuntu Server (2 a 4 vCPUs, 8 a 10 GB de RAM), instale o [Docker](/pt/docker-para-iniciantes-seu-primeiro-container-em-30-minutos) e organize cada serviço em pastas limpas dentro de `/srv/stacks/`:

1. **Fotos da família ([Immich](/pt/immich-alternativa-self-hosted-ao-google-fotos-sem-abrir-mao-da-busca)):** sincroniza automaticamente fotos do Android e iPhone sem pagar armazenamento crescente em nuvem.
2. **Mídia local ([Jellyfin](/pt/jellyfin-em-casa-sua-biblioteca-de-midia-sem-mensalidade)):** aproveita o Intel Quick Sync do mini PC (Intel N100 ou Core de 8ª geração+) para transcodificação suave em TVs e celulares sem consumir muita CPU.
3. **DNS local (Pi-hole ou AdGuard Home):** bloqueia rastreadores e anúncios na rede doméstica e permite criar nomes locais fáceis como `fotos.casa` ou `ha.casa`.
4. **Acesso remoto seguro (Tailscale ou WireGuard):** permite acessar fotos, mídia e Home Assistant da rua sem abrir portas no roteador nem expor serviços vulneráveis à internet pública.
5. **Cofre de senhas (opcional):** Vaultwarden atrás de HTTPS local para quem quer independência extra (sempre com cópia de emergência fora do servidor).

### Fase 4: fechar o backup 3-2-1 antes de comemorar (1 hora)
Um homelab sem backup testado é apenas um computador esperando para dar prejuízo emocional. Antes de migrar as fotos da família de vez:

1. Configure snapshots/backups semanais das duas VMs do Proxmox para o disco secundário local.
2. Configure o Restic ou Borg rodando diariamente para enviar os dados críticos (fotos do Immich, bancos de dados, backups do Home Assistant e arquivos `compose.yaml`) criptografados para uma nuvem barata compatível com S3 (como Backblaze B2 ou Cloudflare R2).
3. Revise a estratégia completa em [backup 3-2-1 no homelab](/pt/backup-3-2-1-no-homelab-a-regra-que-evita-perder-tudo-de-uma-vez) e faça o primeiro teste real restaurando um arquivo em `/tmp/teste-restore`.

## Como manter esse homelab rodando por anos sem virar peso

Com o projeto de pé, o segredo para ele durar 5 anos com custo mínimo e zero dor de cabeça está em dois hábitos:

- Siga uma [rotina mensal de manutenção do homelab em menos de uma hora](/pt/rotina-mensal-de-manutencao-do-homelab-em-menos-de-uma-hora) para conferir SMART, espaço em disco, updates controlados e um teste de restore.
- Resista à tentação de empilhar 30 containers que ninguém usa: se o servidor começar a dar trabalho demais, releia [quando o homelab vira exagero: sinais de que é hora de simplificar](/pt/quando-o-homelab-vira-exagero-sinais-de-que-e-hora-de-simplificar).

## Perguntas frequentes

### Um mini PC Intel N100 aguenta rodar Proxmox, Home Assistant, Immich e Jellyfin ao mesmo tempo?

Sim, com bastante folga para uma residência comum (2 a 5 pessoas). O segredo é equipá-lo com 16 GB de RAM e SSD NVMe rápido, além de ativar a aceleração por hardware (Intel Quick Sync) no Jellyfin. Durante a importação inicial de milhares de fotos no Immich a CPU ficará alta por algumas horas, mas no uso diário normal ela opera abaixo de 15% a 20%.

### Preciso ter IP fixo contratado com a operadora de internet para acessar meu homelab fora de casa?

Não. Usando Tailscale ou um túnel criptografado (como WireGuard em VPS barato), você acessa seu homelab mesmo atrás de CGNAT das operadoras brasileiras, sem precisar pagar IP fixo e sem abrir nenhuma porta no roteador.

### Posso começar sem o HD externo ou sem o nobreak e comprar depois?

Você pode montar e testar o sistema nos primeiros dias sem eles, mas **não mova fotos únicas ou arquivos insubstituíveis da família** para o servidor antes de ter pelo menos a segunda cópia (HD externo ou nuvem criptografada) funcionando. O nobreak também deve entrar cedo na lista se sua região sofre quedas rápidas de energia.
