# Como montar um homelab silencioso para apartamento pequeno

**Resposta direta:** Um homelab silencioso para apartamento pequeno foge completamente de servidores de rack 1U/2U (que soam como aspirador de pó), troca HDs mecânicos barulhentos por SSDs NVMe/SATA no nó principal e apoia a infraestrutura em 1 ou 2 mini PCs x86-64 de baixo consumo (como Intel N100 ou Dell/Lenovo Tiny) com perfil de ventoinha ajustado na BIOS e pés de borracha antivibração. Se você precisa de muitos terabytes de armazenamento em HDD, a estratégia que mantém a sala abaixo de 30 dB é usar apenas 1 ou 2 discos grandes de 5.400 RPM (em vez de vários discos enterprise de 7.200 RPM) dentro de um gabinete com coxins de silicone e ventilação lenta com fans de 120 mm ou 140 mm.

## Pontos-chave

1. Em apartamento pequeno, o ruído que mais incomoda não é o volume máximo na inicialização, mas o zumbido agudo constante (mini ventoinhas de 40 mm) e a vibração grave transmitida pelo móvel da sala ou do quarto.
2. Servidores usados de datacenter (Dell PowerEdge 1U, HP ProLiant de rack) são armadilhas em apartamento: consomem 80 W a 200 W em repouso, esquentam o cômodo e passam facilmente de 50 dB.
3. Um mini PC corporativo usado ou Intel N100 com SSD NVMe fica praticamente inaudível a 1 metro de distância, cabe atrás da TV ou dentro de um nicho aberto e gasta menos de R$ 15 por mês de luz.
4. O maior inimigo térmico em apartamento é trancar o servidor dentro de uma gaveta ou armário fechado sem entrada e saída de ar: o calor acumulado faz a ventoinha disparar para 100% e encurta a vida dos discos.
5. Desacoplar o gabinete da madeira do rack com pés de silicone ou espuma densa reduz drasticamente o "ronco" de HDs mecânicos à noite.

## Por que o barulho em apartamento pequeno exige outro tipo de projeto

Quem mora em casa grande pode esconder um servidor barulhento na garagem, no sótão ou na lavanderia. Em um apartamento de 45 m² a 75 m², o único lugar onde chegam a fibra óptica e o cabo Ethernet quase sempre fica no rack da sala, no corredor ou ao lado da escrivaninha do quarto.

Nesse ambiente, qualquer ruído contínuo acima de **32 a 35 dBA** vira incômodo real na hora de assistir a um filme ou dormir. Pior do que o nível em decibéis é a **frequência do som**: uma ventoinha grande de 120 mm girando a 650 RPM produz um sopro suave quase imperceptível, enquanto uma ventoinha minúscula de 40 mm a 5.000 RPM (comum em switches gerenciáveis baratos, fontes pequenas e servidores rack) gera um assobio agudo que atravessa a sala inteira.

Se você ainda está decidindo a base do equipamento, vale combinar este roteiro com o comparativo de [mini PC ou PC antigo para homelab](/pt/mini-pc-ou-pc-antigo-para-homelab-como-escolher-sem-gastar-a-toa) e com a medição real de energia em [quanto custa manter um homelab ligado 24h](/pt/quanto-custa-manter-um-homelab-ligado-24h-medindo-o-consumo-real).

## O ranking real do barulho: o que faz ruído e como substituir

| Componente do homelab | Nível típico de ruído | Causa do incômodo | Alternativa silenciosa para apartamento |
| --- | --- | --- | --- |
| Servidor de rack 1U/2U usado | 48 a 65 dBA | Turbinas de 40 mm a 8.000+ RPM | Evite completamente; troque por mini PC ou torre silenciosa |
| Switch gerenciável com ventoinha | 35 a 48 dBA | Fan pequeno interno girando 24h | Switch *fanless* (sem ventoinha), inclusive modelos 2,5 GbE passivos |
| HD mecânico Enterprise 7.200 RPM (Exos, Ultrastar, IronWolf Pro) | 30 a 38 dBA em leitura | Estalos secos do braço mecânico (*seek*) + vibração no móvel | SSD NVMe/SATA para apps + 1 ou 2 HDs 5.400 RPM (WD Red Plus / Seagate IronWolf padrão) com coxins de borracha |
| Mini PC Intel N100 / Dell OptiPlex Micro / Lenovo Tiny | 20 a 26 dBA em repouso | Quase inaudível; só sobe sob carga pesada de CPU | Excelente escolha base; mantenha limpo de poeira e bem ventilado |
| Nobreak barato com ventoinha constante | 35 a 45 dBA | Ventoinha ligada mesmo com rede elétrica normal | Nobreak com ventilação silenciosa ou mini nobreak DC *fanless* para roteador + mini PC |

## As 3 arquiteturas mais silenciosas para apartamento

### Arquitetura 1: 100% SSD em um único Mini PC (silêncio absoluto, até ~4 TB)

Para 80% das pessoas que moram em apartamento, a melhor solução é simplesmente **eliminar discos mecânicos**. Um mini PC com processador Intel N100 ou Core i5 8ª geração usado, equipado com 16 GB ou 32 GB de RAM e dois SSDs (por exemplo, 1 NVMe de 1 TB para o Proxmox/containers + 1 SSD SATA ou NVMe de 2 TB/4 TB para fotos do Immich e arquivos do Nextcloud), entrega:

* **Zero estalos de agulha** e zero vibração mecânica.
* **Consumo entre 6 W e 12 W** em repouso.
* **Espaço ocupado menor que dois livros empilhados**, fácil de esconder atrás do roteador ou sob uma prateleira vazada.
* Capacidade de rodar Home Assistant, Pi-hole, Tailscale, Vaultwarden, Immich, Jellyfin e backups sem precisar de um segundo computador.

Para decidir onde vale investir em SSD e onde o HD ainda faz sentido, veja o comparativo em [SSD ou HDD no NAS](/pt/ssd-ou-hdd-no-nas-onde-cada-um-rende-mais-e-onde-e-desperdicio).

### Arquitetura 2: Mini PC silencioso + NAS compacto de 2 baias (para 8 TB a 24 TB)

Quando você realmente precisa de muitos terabytes para acervo de filmes, gravação de câmeras ou backups pesados, separar os serviços ajuda muito no controle acústico:

* Deixe o **Mini PC 100% SSD** rodando 24/7 tudo o que exige resposta instantânea (DNS, Home Assistant, VPN, Docker).
* Coloque um **NAS pequeno de 2 baias** (ou um gabinete Mini-ITX silencioso como Fractal Node 304 / Jonsbo N2 adaptado com fan de 120 mm de baixa rotação) com dois HDs de **5.400 RPM em espelho (RAID 1 / ZFS mirror)** apoiado sobre tapete de silicone de 1 cm.
* Configure o **spindown** (hibernação de discos após 30 ou 60 minutos sem uso) apenas se o NAS não ficar gravando logs ou câmeras a cada segundo: durante a madrugada, os discos dormem e o silêncio fica total.

### Arquitetura 3: Mini PC fanless (resfriamento 100% passivo)

Existem mini PCs industriais com carcaça inteira de alumínio aletado sem nenhuma ventoinha interna (modelos com Intel N100 ou Celeron J4125). Eles produzem **0 dBA** de ruído e nunca puxam poeira para dentro. O único cuidado é deixá-los em local aberto com circulação de ar ao redor das aletas, pois a carcaça fica morna ao toque (45 a 55 graus) para dissipar o calor no ambiente.

## Onde colocar o homelab no apartamento (e o erro clássico do móvel fechado)

O lugar onde você posiciona o servidor impacta tanto o barulho quanto a durabilidade dos componentes:

1. **Nicho aberto no rack da sala (boa opção):** deixe pelo menos 10 cm livres atrás e nas laterais para o ar quente escapar. Se o fundo do rack for fechado em MDF, faça duas aberturas circulares com serra-copo atrás (uma embaixo para entrada de ar frio e outra no topo para saída do ar quente).
2. **Prateleira alta no corredor ou escritório (excelente opção):** o calor sobe naturalmente, fica longe do alcance de crianças e pets, acumula menos poeira do piso e mantém o som fora da linha direta dos ouvidos no sofá ou na cama.
3. **Dentro de armário fechado ou gaveta (evite!):** mesmo um mini PC de 10 W aquece um compartimento selado em poucas horas até bater 50 graus internos. A ventoinha dispara no máximo, o barulho vaza pela fresta da porta e os capacitores e SSDs envelhecem muito mais rápido. Se precisar usar um nicho com porta por estética, troque o painel frontal por tela metálica perfurada, palhinha ou ripado vazado e adicione uma ventoinha USB silenciosa de 120 mm em 5 V como exaustor atrás.

## 6 ajustes finos que derrubam o ruído em até 10 dB sem trocar o PC

1. **Ative o modo silencioso (Quiet / Silent) na BIOS:** ajuste a curva da ventoinha para girar devagar até 65 graus e só acelerar acima de 75 graus.
2. **Habilite estados de economia de energia (C-States e `powersave` no Linux):** no Proxmox ou Debian, configurar o governor da CPU para `powersave` ou `schedutil` reduz a temperatura em repouso em 5 a 10 graus, mantendo a ventoinha no mínimo.
3. **Troque pasta térmica ressecada em mini PCs usados:** um Dell OptiPlex ou Lenovo ThinkCentre com 5 anos de uso geralmente vem com pasta térmica virada em pó. Uma limpeza no dissipador com pincel e pasta térmica nova reduz a temperatura de carga em 10 a 15 graus e silencia a ventoinha imediatamente.
4. **Use pés de silicone antivibração:** nunca apoie um gabinete com HD diretamente sobre tampo oco de MDF (ele funciona como caixa de ressonância de violão). Quatro pés de silicone macio ou dois blocos de espuma EVA densa cortam a vibração estrutural pela raiz.
5. **Escolha cabos e fontes organizados fora do fluxo de ar:** enrosque sobras de cabos com velcro e evite empilhar a fonte quente em cima do mini PC ou do roteador.
6. **Configure alertas de temperatura:** siga o guia de [monitoramento do homelab com alertas de temperatura e disco](/pt/monitoramento-do-homelab-temperatura-disco-e-alertas-antes-da-falha) e confira sinais precoces em [S.M.A.R.T. do disco rígido](/pt/smart-do-disco-rigido-os-sinais-de-que-o-hd-vai-morrer).

## Cuidado extra com a estética e a rede em apartamento

* **Fios invisíveis:** use uma régua de tomadas com proteção contra surtos (como iClamper) fixada na traseira do rack e cabos de rede curtos (patch cords de 30 cm ou 50 cm) entre roteador, switch *fanless* e mini PC.
* **Desligue ou tampe LEDs piscantes fortes:** no quarto ou na sala escura, LEDs azuis de switch ou placa de rede iluminam a parede inteira. Pequenos adesivos bloqueadores de LED (*LightDims*) ou um quadradinho de fita isolante preta resolvem em 10 segundos.
* **Acesso remoto seguro sem abrir portas:** para administrar tudo fora de casa sem dor de cabeça, use o roteiro de [acesso remoto seguro ao homelab com VPN e Tailscale](/pt/acesso-remoto-seguro-ao-homelab-vpn-tailscale-e-o-que-evitar-expor).

## Perguntas frequentes (FAQ)

### Um Raspberry Pi é ainda mais silencioso do que um mini PC?

Um Raspberry Pi 4 em carcaça de alumínio passiva (sem ventoinha) é literalmente 0 dBA, mas tem limites claros de CPU, RAM e transcodificação de vídeo. Antes de escolher, compare o que cabe nele no guia de [Raspberry Pi como servidor](/pt/raspberry-pi-como-servidor-o-que-ele-aguenta-e-o-que-ele-nao-aguenta). Um mini PC Intel N100 ou corporativo usado em repouso fica quase tão silencioso quanto e entrega muito mais fôlego.

### Posso deixar o homelab dentro do quarto onde eu durmo?

Sim, desde que ele seja **100% SSD** (sem HDs mecânicos estalando), use mini PC silencioso ou *fanless*, tenha switch sem ventoinha e os LEDs estejam cobertos ou voltados para a parede. Evite colocar nobreaks com ventoinha constante ou servidores com discos de 3,5 polegadas no quarto.

### Qual temperatura é considerada segura para um mini PC silencioso 24/7?

Em repouso ou carga leve, o ideal é operar entre **40 °C e 60 °C** na CPU e abaixo de **45 °C** nos SSDs NVMe e HDs. Picos breves de 75 °C a 80 °C durante backup ou indexação de fotos são normais em CPUs modernas de notebook/mini PC; o que não deve acontecer é o equipamento ficar travado acima de 80 °C em repouso.

### Vale a pena colocar espuma acústica dentro do nicho do móvel?

Cuidado: espuma acústica comum também funciona como **isolante térmico**, retendo calor dentro do nicho e fazendo a ventoinha girar ainda mais forte. Só use tratamento acústico se houver fluxo de ar forçado entrando e saindo; na maioria dos apartamentos, trocar a fonte do barulho (HD ruidoso ou fan pequeno) resolve muito melhor do que tentar abafar o som.

## Fontes

* [Noctua: Acoustics, Airflow and Fan Sizing Guidelines](https://noctua.at/en/support/faqs) (Noctua)
* [Backblaze: Drive Temperature and Hard Drive Reliability Analysis](https://www.backblaze.com/blog/hard-drive-temperature-does-it-matter/) (Backblaze)
* [Proxmox VE Documentation: Host System Administration and Power Management](https://pve.proxmox.com/pve-docs/) (Proxmox Server Solutions)
* [Western Digital: WD Red Plus Acoustic and RPM Specifications](https://www.westerndigital.com/products/internal-drives/wd-red-plus-sata-3-5-hdd) (Western Digital)
