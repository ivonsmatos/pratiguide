# Plano de expansão do homelab: storage, memória e rede na ordem certa

**Resposta direta:** O segredo para expandir um homelab sem desperdiçar dinheiro em peças que viram enfeite é fazer upgrades orientados por gargalo real, e não por impulso. Na grande maioria das casas, a ordem mais inteligente de evolução é: 1) estabilizar a base (UPS + backup externo + SSD para sistema/containers); 2) ampliar memória RAM quando o uso real passar de 75% ou o swap começar a crescer; 3) expandir armazenamento em massa (HDs CMR maiores) antes que o pool chegue a 80%; 4) subir a rede para 2.5 GbE apenas quando você transferir arquivos pesados com frequência; e 5) trocar ou adicionar um segundo nó só se CPU ou redundância realmente pedirem.

---

## Pontos-chave

1. **Nunca faça upgrade no escuro:** observe por 7 dias o uso real de CPU, RAM, disco (I/O) e rede no painel do Proxmox, TrueNAS ou `htop`/`glances` antes de comprar qualquer componente.
2. **Memória RAM e SSD para apps/bancos** trazem o maior salto de fluidez por real investido, especialmente quando você roda ZFS, Docker, Immich, Nextcloud e Home Assistant juntos.
3. **Expanda storage pensando em baias e consumo:** trocar dois HDs pequenos por dois HDs maiores (ex.: 2x 8 TB CMR em espelho) costuma custar menos em energia e espaço do que empilhar cinco discos antigos de 1 TB.
4. **Subir a rede para 2.5 GbE ou 10 GbE só faz sentido no final da fila:** para streaming de vídeo, Home Assistant e backup de celular, 1 GbE sobra com folga; o upgrade de rede brilha na edição de vídeo no NAS e backups pesados de PCs.

---

## A síndrome do upgrade desnecessário no homelab

Quem começa com um [mini PC ou PC antigo de homelab](/pt/mini-pc-ou-pc-antigo-para-homelab-como-escolher-sem-gastar-a-toa) logo vê fotos de racks gigantes com 128 GB de RAM, switch 10 GbE e quatro servidores em cluster. O problema é gastar R$ 3.000 em rede 10 GbE ou processador novo enquanto o gargalo real da sua casa era simplesmente um SSD de sistema lotado ou falta de 16 GB de RAM extra.

Planejar a expansão por **fases claras** mantém o consumo elétrico baixo (veja [quanto custa manter um homelab ligado 24h](/pt/quanto-custa-manter-um-homelab-ligado-24h-medindo-o-consumo-real)) e garante que cada real gasto entregue melhoria visível.

---

## A ordem certa de expansão em 5 etapas (com gatilho objetivo)

| Ordem | O que expandir | Sinal claro de que chegou a hora | O que NÃO comprar ainda |
| :--- | :--- | :--- | :--- |
| **1. Base de sobrevivência** | SSD NVMe/SATA para SO/containers + [Nobreak (UPS)](/pt/nobreak-ups-para-homelab-como-dimensionar-e-desligar-com-seguranca) + HD externo/nuvem 3-2-1 | Antes mesmo de colocar dados insubstituíveis da família no servidor | Switch caro ou 2º servidor |
| **2. Memória RAM** | Subir de 8 GB -> 16 GB ou 16 GB -> 32 GB (idealmente em dual-channel) | Uso sustentado acima de 75%–80%, uso constante de swap ou VMs no [Proxmox VE](/pt/proxmox-ve-passo-a-passo-virtualizacao-gratuita-em-casa) travando | CPU nova enquanto a atual está em 15% de uso |
| **3. Armazenamento (Storage)** | Adicionar/substituir por HDs **CMR** maiores ou separar SSD dedicado para bancos/fotos | Pool ZFS ou disco principal chegando perto de 75%–80% de ocupação | Discos SMR baratos ou encher portas USB com adaptadores |
| **4. Rede (2.5 GbE)** | Switch 2.5 GbE + placa/adaptador 2.5 GbE no PC principal e no NAS | Transferências frequentes acima de 100 GB (backups de PC, edição de vídeo/RAW direto no NAS) travadas nos ~110 MB/s do 1 GbE | Rede 10 GbE fibra sem ter storage capaz de entregar > 300 MB/s |
| **5. Segundo nó / CPU** | Separar serviços críticos (Home Assistant/DNS) em um mini PC próprio e deixar mídia/NAS em outro | Querer reiniciar o servidor de testes sem derrubar o Wi-Fi/automação da casa, ou CPU saturada acima de 80% direto | Cluster complexo de alta disponibilidade (HA) com 3 nós sem necessidade real |

---

## Como saber exatamente qual é o seu gargalo hoje

Antes de abrir a loja de hardware, faça este diagnóstico de 5 minutos em um horário de uso normal da casa:

1. **Cheque a CPU e o I/O Wait:** no Linux (`htop` ou gráficos do Proxmox), olhe a barra de CPU. Se a CPU está baixa (10%–25%), mas o **IO Delay / I/O Wait** está alto, o servidor não precisa de processador mais rápido: ele precisa tirar bancos de dados e containers de um HD mecânico lento e colocá-los em um [SSD dedicado](/pt/ssd-ou-hdd-no-nas-onde-cada-um-rende-mais-e-onde-e-desperdicio).
2. **Cheque a RAM (sem confundir cache com falta de memória):** no Linux e no ZFS (ARC), é normal a RAM aparecer "90% usada" por causa de **cache de disco** (que o sistema libera na hora se um app precisar). Olhe o uso real de aplicações + se há atividade constante de **Swap** ou erros de **OOM Killer** nos logs.
3. **Cheque a projeção de disco para 18 meses:** anote quantos gigabytes suas fotos, vídeos e backups cresceram nos últimos 6 meses e multiplique por 3. Compre discos com folga para pelo menos 2 a 3 anos de crescimento sem precisar trocar de novo no ano que vem.
4. **Cheque a saturação da rede:** se você só assiste filmes no Jellyfin (20–60 Mbps) e faz backup automático de celular, uma rede Gigabit (1.000 Mbps) está usando menos de 10% da capacidade. Só invista em [rede 2.5 GbE](/pt/rede-2-5-gbe-em-casa-quando-o-upgrade-faz-diferenca-no-nas) quando sentir o teto real de ~112 MB/s na cópia de arquivos grandes.

---

## A estratégia dos "2 nós leves" vs. "1 servidor gigante"

Quando o homelab cresce bastante, quase todo entusiasta chega a uma encruzilhada: comprar um servidor único gigante ou dividir em duas máquinas pequenas?

Para casas reais, **duas máquinas leves especializadas** costumam dar muito menos dor de cabeça:
- **Nó 1: "Infraestrutura silenciosa" (Mini PC N100 de ~8 W):** roda apenas o essencial que a família depende 24h (Home Assistant, AdGuard Home/Pi-hole, Vaultwarden, Tailscale). Quase nunca muda, quase nunca reinicia.
- **Nó 2: "NAS e Laboratório":** guarda os HDs grandes, Jellyfin, Immich, servidores de jogos e containers de teste. Você pode atualizar, testar e reiniciar à vontade no sábado sem apagar nenhuma luz nem derrubar o DNS da família!

---

## Perguntas frequentes

### Vale a pena comprar SSD caro de cache (L2ARC / SLOG) no ZFS doméstico?
Na imensa maioria dos homelabs domésticos, **não**. Antes de gastar com SSD de cache L2ARC no ZFS, **adicione mais memória RAM** (que é ordens de grandeza mais rápida que qualquer SSD). Um SSD separado em um pool próprio para containers Docker, VMs e miniaturas do Immich traz resultado muito melhor do que usar esse SSD como cache de um pool de HDs.

### Quando devo trocar de gabinete ou placa-mãe para ganhar mais portas SATA?
Se o seu servidor atual já esgotou as portas SATA da placa-mãe e você precisa de mais 4 a 8 baias, evite multiplicadores SATA baratos de marca genérica (causam quedas de disco). Prefira uma placa **HBA LSI SAS em modo IT** usada (com ventilação em cima do dissipador) ou migre para um gabinete NAS dedicado com boa circulação de ar frontal.

### Preciso trocar o nobreak quando expandir o homelab?
Verifique o novo consumo total em watts (usando uma tomada medidora). Se o conjunto antigo consumia 35 W e o novo passou para 85 W, o mesmo nobreak de 600 VA / 300 W ainda aguenta com folga para o desligamento limpo, apenas com alguns minutos a menos de autonomia.

---

## Próximo passo prático

Abra hoje os gráficos de uso da última semana do seu servidor e anote quatro números: **CPU média, RAM real (sem cache), % de disco livre e pico de rede**. Escolha apenas o primeiro item que estiver acima de 75% e foque seu próximo investimento exclusivamente nele: sem gastar à toa com o que ainda está sobrando.
