# Rede 2,5 GbE em casa: quando o upgrade faz diferença no NAS

**Resposta direta:** Atualizar sua rede doméstica de 1 GbE (Gigabit comum, teto real de ~112 MB/s) para **2,5 GbE** (teto real de ~280 MB/s) faz diferença clara quando você edita fotos RAW ou vídeos direto do NAS, transfere arquivos grandes de backup ou tem vários moradores puxando mídia pesada ao mesmo tempo. Já para uso básico de Home Assistant, Pi-hole, Vaultwarden e streaming 4K de uma ou duas TVs, o Gigabit comum continua sobrando e o gasto com switch e adaptadores 2,5 GbE não traz ganho perceptível.

## O essencial em quatro pontos

1. **O salto real é de 2,5 vezes na cópia de arquivos:** você sai de ~112 MB/s (onde um backup de 100 GB leva 15 minutos) para ~280 MB/s (o mesmo backup termina em ~6 minutos), sem precisar trocar cabos Cat5e bons já passados na parede.
2. **Um único gargalo derruba a cadeia inteira:** não basta colocar placa 2,5 GbE no NAS; o computador/notebook de origem, o switch intermediário e os discos dentro do NAS precisam acompanhar a velocidade.
3. **Um HD mecânico sozinho nem sempre satura 2,5 GbE:** um único HD antigo bate ~130 a 180 MB/s, enquanto HDs modernos de grande capacidade (ou arranjos RAID / SSD NVMe) aproveitam quase toda a banda dos 2,5 GbE.
4. **Custo-benefício imbatível comparado a 10 GbE:** redes 10 GbE ainda esquentam muito, consomem mais energia e custam caro; switches não gerenciáveis de 5 ou 8 portas 2,5 GbE e adaptadores USB-C 2,5 GbE ficaram baratos e silenciosos.

## Entendendo o gargalo real do Gigabit (1 GbE) no NAS doméstico

A maioria dos roteadores de operadora e switches domésticos vendidos no Brasil ainda trabalha a **1 Gigabit por segundo (1 GbE)**. Descontando o cabeçalho de rede do protocolo TCP/IP e SMB, a taxa prática máxima de transferência em uma rede Gigabit saudável fica entre **105 MB/s e 115 MB/s**.

Para quem está começando o servidor doméstico seguindo [O que é homelab e como começar do zero com o que você já tem](/pt/o-que-e-homelab-e-como-comecar-do-zero-com-o-que-voce-ja-tem), 112 MB/s é rápido o bastante para abrir documentos no Nextcloud, tocar dois filmes 4K no Jellyfin (que consomem apenas 8 a 12 MB/s cada!) e sincronizar fotos do celular. O incômodo só aparece quando o NAS vira seu disco principal de trabalho ou de backup pesado, como explicamos em [NAS caseiro: o que é, para que serve e quando vale a pena montar](/pt/nas-caseiro-o-que-e-para-que-serve-e-quando-vale-a-pena-montar).

## Comparativo: 1 GbE vs. 2,5 GbE vs. 10 GbE em casa

| Característica | 1 GbE (Gigabit padrão) | 2,5 GbE (Multi-Gig acessível) | 10 GbE (Nível estúdio/empresa) |
| :--- | :--- | :--- | :--- |
| Velocidade real de cópia (SMB/NFS) | ~110 MB/s | ~275 a 290 MB/s | ~950 a 1.150 MB/s |
| Tempo para copiar 100 GB de fotos/vídeos | ~15 minutos | ~6 minutos | ~1 minuto e 40 segundos |
| Cabo de rede necessário (até ~50-100 m) | Cat5e ou Cat6 | Cat5e bom ou Cat6 (reaproveita fiação pronta!) | Cat6 (curto), Cat6A ou fibra óptica SFP+ |
| Consumo elétrico e calor do switch/placa | Muito baixo (2 a 4 W) | Baixo (3 a 7 W, sem ventoinha) | Alto em RJ45 cobre (15 a 35 W, frequentemente exige ventoinha) |
| Investimento típico no Brasil (switch + 2 pontas) | Já incluído no roteador | Baixo a moderado | Alto |

## Checklist: quando o upgrade para 2,5 GbE realmente vale a pena

Marque quantos itens abaixo descrevem a sua rotina atual:

- **Você edita fotos (Lightroom/Darktable) ou vídeos 4K puxando arquivos direto da pasta do NAS?** O 2,5 GbE elimina engasgos na linha do tempo e acelera exportações.
- **Você faz backups frequentes de notebooks ou máquinas virtuais maiores que 50 GB?** Corta o tempo de espera em mais da metade.
- **Seu NAS usa SSDs, cache NVMe ou múltiplos HDs em RAID 1/5/10?** Você realmente consegue entregar mais de 200 MB/s de leitura e escrita (simule o arranjo na [Calculadora de NAS e RAID](/pt/ferramentas/calculadora-nas-raid)).
- **Seu computador principal e seu NAS ficam no mesmo cômodo ou ligados por cabo de rede?** Você nem precisa trocar o roteador da operadora; basta ligar o PC e o NAS no mesmo switch 2,5 GbE!
- **Seu mini PC ou placa-mãe nova já veio com porta 2,5 GbE de fábrica?** Hoje a maioria dos mini PCs Intel N100 e placas-mãe recentes já traz porta 2,5 GbE integrada, então o upgrade exige comprar apenas um switch pequeno e, no máximo, um adaptador USB-C para o notebook.

### Quando NÃO vale a pena gastar com 2,5 GbE agora

- Você acessa o NAS **quase sempre pelo Wi-Fi** de um notebook ou celular comum (a menos que tenha access point Wi-Fi 6E/7 com uplink 2,5 GbE, o Wi-Fi doméstico comum raramente sustenta mais de 80 a 110 MB/s reais em transferência de arquivos).
- Seu uso do homelab é basicamente **Home Assistant, Pi-hole, Vaultwarden, Nextcloud de documentos leves e 1 ou 2 streams de Jellyfin**.
- O servidor ainda está usando um **único HD antigo de notebook (5.400 RPM)** ou pendrive/microSD que nem chega a 100 MB/s de leitura.

## O que você precisa comprar (sem trocar o roteador da operadora!)

Um erro muito comum é achar que precisa jogar fora o roteador Wi-Fi da casa ou contratar internet de 2 Gbps da operadora para ter rede 2,5 GbE interna. **Não precisa!** A velocidade interna da sua rede local independe do plano de internet da rua.

Você só precisa de três peças no máximo:

1. **Um switch 2,5 GbE de 5 ou 8 portas (não gerenciável):** marcas confiáveis e silenciosas (sem ventoinha) custam bem menos que um roteador novo. Você liga um cabo do roteador atual da operadora em uma porta do switch 2,5 GbE (para dar internet a todos), e conecta o **NAS** e o **seu computador de mesa/notebook** nas outras portas do switch 2,5 GbE. O tráfego entre PC e NAS fica 100% dentro do switch a 2,5 Gbps sem passar pelo roteador lento!
2. **Interface 2,5 GbE no NAS e no computador:**
   - Se o PC ou NAS tiver slot PCIe livre: placa de rede PCIe com chip **Intel I226-V** (preferencial, revisado) ou **Realtek RTL8125B** (excelente custo-benefício e amplo suporte no Linux, TrueNAS, Proxmox e Windows).
   - Se for notebook ou mini PC sem slot: **adaptador USB-C ou USB 3.0 para Ethernet 2,5 GbE** com chip **Realtek RTL8156B** (evite adaptadores genéricos sem especificação do chip, que esquentam e desconectam durante cópias longas).
3. **Cabos bem crimpados (Cat5e ou Cat6):** verifique se todos os 8 fios do conector RJ45 estão perfeitos. Um cabo barato mal crimpado ou com apenas 4 fios negociará a 100 Mbps ou 1 Gbps em vez de 2,5 Gbps.

## Como testar se a rede 2,5 GbE está realmente entregando a velocidade certa

Depois de conectar os cabos, não confie apenas no LED verde ou azul do switch. Faça três verificações rápidas:

1. **Confirme a velocidade negociada pelo sistema operacional:**
   - No Windows: Configurações > Rede e Internet > Ethernet > verifique **Velocidade do link: 2500/2500 Mbps**.
   - No Linux/Proxmox/TrueNAS: rode `ethtool eth0` (trocando pelo nome da sua interface) e confira `Speed: 2500Mb/s`.
2. **Teste a rede pura (sem depender dos discos) com `iperf3`:** rode `iperf3 -s` no servidor/NAS e `iperf3 -c IP_DO_NAS` no seu computador. Uma rede 2,5 GbE saudável deve registrar cerca de **2,35 Gbits/s** constantes.
3. **Teste uma cópia real de arquivo grande (ex.: um vídeo de 10 GB) via SMB:** se o `iperf3` deu 2,35 Gbps mas a cópia SMB ficou presa em 130 MB/s, o limite não é mais a rede, e sim o disco mecânico ou o cache de escrita do NAS!

E lembre-se: switches 2,5 GbE modernos sem ventoinha consomem apenas ~3 W a 5 W extras (cerca de R$ 2 a R$ 3 por mês na conta de luz, como calculamos em [Quanto custa manter um homelab ligado 24h? Medindo o consumo real](/pt/quanto-custa-manter-um-homelab-ligado-24h-medindo-o-consumo-real)).

## Erros comuns no upgrade para 2,5 GbE

- **Comprar switch 2,5 GbE mas deixar o PC ligado no roteador antigo da operadora:** se o PC está na porta 1 GbE do roteador e só o NAS está no switch 2,5 GbE, toda transferência passa pelo gargalo de 1 GbE entre o switch e o roteador. Ligue **tanto o NAS quanto o PC** diretamente no switch 2,5 GbE.
- **Usar adaptador USB 2,5 GbE em porta USB 2.0 (preta):** USB 2.0 trava em ~35 a 40 MB/s! Conecte sempre em porta USB 3.0/3.2 (azul) ou USB-C de dados.
- **Esperar que 2,5 GbE acelere 100 mil arquivos minúsculos de 5 KB:** copiar dezenas de milhares de arquivos pequenos sofre com latência de metadados (IOPS) do disco e do protocolo SMB, não com largura de banda. Para lotes pequenos, compactar em `.tar`/`.zip` ou usar SSD faz muito mais diferença do que a placa de rede.
- **Habilitar Jumbo Frames (MTU 9000) sem padronizar toda a rede:** se um aparelho usa MTU 9000 e o roteador ou outro PC usa 1500, surgem travamentos misteriosos e pacotes perdidos. Em redes 2,5 GbE domésticas, mantenha o **MTU padrão em 1500**, pois o ganho do Jumbo Frames mal chega a 2% e a dor de cabeça é enorme.

## Perguntas frequentes

### Preciso trocar os cabos Cat5e já passados dentro da parede da minha casa para usar 2,5 GbE?

Na grande maioria das casas e apartamentos, não! O padrão IEEE 802.3bz (2.5GBASE-T) foi criado justamente para rodar a **2,5 Gbps em cabos Cat5e de cobre puro** em distâncias de até 100 metros. Você só precisará trocar o cabo se ele for muito antigo, de alumínio acobreado (CCA barato), dobrado ou mal crimpado.

### Vale a pena comprar um switch 2,5 GbE com 1 ou 2 portas 10G SFP+ para o futuro?

Se a diferença de preço for pequena, sim! Switches populares de 5 portas 2,5 GbE + 1 porta 10G SFP+ (ou 8 portas 2,5 GbE + 1 ou 2 portas SFP+) permitem ligar o NAS principal a 10 Gbps no futuro (usando um cabo DAC curto e barato) enquanto todos os outros computadores e access points rodam a 2,5 Gbps simultaneamente sem disputar banda.

### Posso fazer ligação direta (PC direto no NAS) sem comprar switch?

Pode em emergência ou bancada de teste (usando IPs estáticos em uma sub-rede separada apenas para o link direto entre o PC e uma segunda porta de rede do NAS), mas para uso diário com vários aparelhos um pequeno switch 2,5 GbE de 5 portas é muito mais prático e evita configurações manuais de rota.

### O upgrade para 2,5 GbE deixa minha internet mais rápida nos sites e downloads?

Só se você tiver um plano de internet acima de 1 Gbps (por exemplo, fibra de 1,5 Gbps ou 2 Gbps com ONT/roteador compatível com porta 2,5 GbE). Se a sua internet contratada é de 300 Mbps, 500 Mbps ou 600 Mbps, o ganho do 2,5 GbE será exclusivo dentro da rede local de casa (NAS, backups, Immich, Nextcloud e cópias entre computadores).

## Fontes consultadas

- IEEE 802.3bz Standard: 2.5GBASE-T and 5GBASE-T Ethernet over Cat5e/Cat6 Cabling (https://standards.ieee.org/)
- iPerf3 Official Documentation: Network Bandwidth Measurement Tool (https://iperf.fr/)
- TrueNAS Documentation: Network Interfaces and Performance Tuning (https://www.truenas.com/docs/)

## Próximo passo

Revise a arquitetura do seu servidor em [O que é homelab e como começar do zero com o que você já tem](/pt/o-que-e-homelab-e-como-comecar-do-zero-com-o-que-voce-ja-tem), confira o equilíbrio de discos na [Calculadora de NAS e RAID](/pt/ferramentas/calculadora-nas-raid) e entenda o gasto elétrico real em [Quanto custa manter um homelab ligado 24h? Medindo o consumo real](/pt/quanto-custa-manter-um-homelab-ligado-24h-medindo-o-consumo-real). Agora que você sabe como tirar o gargalo da rede, descubra onde investir em armazenamento no guia [SSD ou HDD no NAS: onde cada um rende mais e onde é desperdício](/pt/ssd-ou-hdd-no-nas-onde-cada-um-rende-mais-e-onde-e-desperdicio) ou explore [Homelab, Self-hosting e NAS](/pt/homelab-self-hosting-nas).
