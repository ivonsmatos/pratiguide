# Homelab usado e hardware de segunda mão: o que testar antes de comprar

**Resposta direta:** Comprar mini PCs corporativos usados (Dell OptiPlex Micro, Lenovo ThinkCentre Tiny, HP EliteDesk Mini) ou peças seminovas entrega 3 vezes mais desempenho por real do que hardware novo de entrada, desde que você faça uma bateria rápida de testes antes de pagar ou dentro do prazo de devolução. Os cinco pontos obrigatórios são: conferir ausência de senha de BIOS/Computrace corporativo, rodar teste de memória (MemTest86+), validar a saúde SMART real e horas ligadas de SSDs/HDs, estressar CPU/temperatura por 15 minutos e conferir se a fonte original acompanha o aparelho.

---

## Pontos-chave

1. **Mini PCs corporativos usados de 8ª a 10ª geração Intel** (Core i3/i5 com Quick Sync) são o maior achado para homelab: silenciosos, econômicos (8 W a 15 W em repouso), fáceis de expandir RAM/SSD e construídos para durar anos.
2. **Fuja de armadilhas de bloqueio corporativo:** antes de fechar negócio em um PC usado de empresa, entre na BIOS (`F2`/`F12`/`F1`) e confirme que **não há senha de administrador na BIOS** e que o rastreador **Computrace / Absolute** está desativado ou inativo.
3. **Discos usados exigem leitura SMART sem exceção:** nunca compre HD ou SSD usado confiando apenas em "está funcionando"; verifique setores realocados/pendentes em HDs e a porcentagem de vida útil restante (TBW / Percentage Used) em SSDs.
4. **Cuidado com servidores rack antigos baratos (Xeon de 2012–2015):** parecem uma pechincha na hora da compra, mas consomem 120 W a 200 W parados (R$ 100+ todo mês na conta de luz!) e fazem barulho de aspirador de pó dentro de casa.

---

## O que vale muito a pena comprar usado (e o que NÃO vale)

| Componente | Vale comprar usado? | O que procurar | O que evitar |
| :--- | :--- | :--- | :--- |
| **Mini PC corporativo (Dell/Lenovo/HP Tiny/Micro)** | **SIM (campeão!)** | Intel 8ª gen+ (i3-8100T, i5-8500T, i5-10500T) com fonte original | Modelos sem fonte original (fontes piratas queimam ou limitam o clock da CPU!) |
| **Memória RAM (DDR4/DDR5)** | **SIM** | Pares iguais de marcas conhecidas (Crucial, Kingston, Samsung, SK Hynix) | Misturar ECC Registered (RDIMM) de servidor com placa-mãe comum (não liga!) |
| **Switch Gigabit / 2.5 GbE / PoE** | **SIM** | Modelos fanless (sem ventoinha) ou gerenciáveis silenciosos | Switches rack barulhentos com 48 portas para uma casa com 6 cabos |
| **SSD NVMe / SATA** | **Com cautela** | Saúde SMART >= 85%, poucos TB gravados (evite SSDs de mineração Chia!) | SSDs genéricos sem marca ou com > 80% de desgaste (TBW estourado) |
| **HD mecânico (HDD) para NAS** | **Só com SMART perfeito e backup** | Modelos **CMR** enterprise/NAS com **zero setores realocados** e garantia de loja | HDs com SMART zerado (adulterado) ou HDs SMR usados para ZFS/RAID |
| **Nobreak (UPS) usado** | **Apenas a carcaça barata** | Modelos senoidais de boa marca já sabendo que você vai comprar **bateria nova** | Achar que a bateria usada de 4 anos ainda vai segurar seu servidor |

*(Compare hardware usado vs. novo no guia [mini PC ou PC antigo para homelab](/pt/mini-pc-ou-pc-antigo-para-homelab-como-escolher-sem-gastar-a-toa) e confira o impacto elétrico em [quanto custa manter um homelab ligado 24h](/pt/quanto-custa-manter-um-homelab-ligado-24h-medindo-o-consumo-real).)*

---

## O protocolo de teste em 5 passos (leve um pendrive pronto!)

Se você vai testar pessoalmente (ou assim que o pacote chegar dentro dos 7 dias de devolução da compra online), prepare um pendrive bootável com **Ubuntu Live / SystemRescue** e **MemTest86+** e siga esta ordem:

### 1. Inspeção física e BIOS (5 minutos)
- Confira se a **fonte é original** (voltagem e amperagem exatas gravadas na etiqueta; Dell e HP frequentemente reduzem a CPU para 800 MHz se a fonte não for reconhecida!).
- Entre na BIOS e confirme:
  - **Zero senha de BIOS / Supervisor Password.**
  - **Computrace / Absolute Persistence** = *Disabled* ou *Not Activated*.
  - **Virtualização (Intel VT-x / VT-d ou AMD-V)** disponível e ativável (essencial para Proxmox VE!).
- Olhe por dentro (em mini PCs, basta 1 parafuso): verifique se há pó acumulado no cooler, oxidação/ferrugem ou capacitores estufados.

### 2. Teste de memória RAM (o erro mais silencioso em servidores)
Memória RAM com 1 único bit defeituoso causa travamentos aleatórios e corrupção silenciosa em ZFS/bancos de dados semanas depois.
- Rode **pelo menos 1 passada completa do MemTest86+** (cerca de 20 a 40 minutos para 16 GB). Qualquer erro vermelho = devolva ou troque o pente!

### 3. Leitura completa de SMART dos discos (HDD e SSD)
Rode `smartctl -a /dev/sdX` (Linux) ou **CrystalDiskInfo** (Windows) e confira os sinais críticos (veja [SMART do disco rígido](/pt/smart-do-disco-rigido-os-sinais-de-que-o-hd-vai-morrer)):
- **Em HDD:** `Reallocated_Sector_Ct`, `Current_Pending_Sector` e `Offline_Uncorrectable` precisam estar **em ZERO**. Confira também `Power_On_Hours` (horas ligadas) e `Start_Stop_Count`.
- **Em SSD NVMe:** confira `Percentage Used` (ideal < 15%–20%), `Media and Data Integrity Errors` (precisa ser **0**) e `Data Units Written` (TB gravados).
- **Dica para HD usado recém-chegado:** antes de colocar dados reais, rode um teste longo (`smartctl -t long`) ou um ciclo de leitura/escrita (`badblocks` destrutivo em disco vazio) para garantir que não há setores escondidos ruins.

### 4. Teste de estresse térmico e ruído (15 minutos)
Rode um teste de carga na CPU (`stress-ng --cpu 0 --timeout 15m` no Linux ou Cinebench/Prime95 no Windows) acompanhando a temperatura (`sensors` ou HWiNFO):
- Mini PCs corporativos com pasta térmica velha ressecada costumam bater 95 °C em 2 minutos e fazer barulho de avião.
- Se a temperatura subir rápido demais, **trocar a pasta térmica e limpar a poeira do dissipador** (custa R$ 20 e leva 15 minutos) costuma derrubar 15 °C a 20 °C na hora!

### 5. Teste de todas as portas (Rede, USB e Vídeo)
- Plugue cabo Ethernet Gigabit e confirme no sistema (`ethtool` ou propriedades de rede) que negociou a **1000 Mbps Full Duplex** (porta de rede danificada por raio às vezes fica presa em 100 Mbps ou cai sob tráfego!).
- Teste todas as portas USB frontais e traseiras e saídas de vídeo (HDMI/DisplayPort).

---

## Perguntas frequentes

### Vale a pena comprar HD "Recertified / Renewed" de datacenter para o NAS?
Muitos entusiastas usam HDs enterprise recertificados de 8 TB a 16 TB (como Seagate Exos / WD Ultrastar) com ótimo sucesso, **desde que** comprados de vendedor com garantia real, testados com `badblocks` + SMART longo na chegada, usados em redundância (Mirror/RAIDZ) e sempre com [backup 3-2-1](/pt/backup-3-2-1-no-homelab-a-regra-que-evita-perder-tudo-de-uma-vez) externo.

### Como saber se um HD usado teve o contador SMART "zerado" por vendedor desonesto?
Desconfie se um HD fabricado há 6 anos (olhe a data de fabricação impressa na etiqueta física!) aparece com `0 horas ligadas` e preço muito abaixo do mercado. Em HDs Seagate, ferramentas como `smartctl` também conseguem ler os logs **FARM (Field Accessible Reliability Metrics)** em modelos modernos, que revelam as horas reais de uso mesmo quando o SMART padrão foi manipulado.

### Qual a melhor geração mínima de Intel usada para homelab hoje?
**8ª geração Intel Core (ex.: i3-8100T, i5-8500T) em diante** é o ponto doce absoluto: já traz decodificação/codificação por hardware **H.265/HEVC 10-bit no Quick Sync** (perfeito para Jellyfin/Plex 4K), 4 a 6 núcleos reais, suporte nativo a Windows 11/Linux moderno e consumo baixíssimo em repouso.

---

## Próximo passo prático

Antes de comprar sua próxima peça usada para o homelab, grave um pendrive com Ubuntu Live + MemTest86+ e salve o checklist dos 5 testes (BIOS/Computrace, RAM, SMART, Temperatura e Rede Gigabit). Em 40 minutos de validação ao receber o aparelho, você garante hardware corporativo confiável pagando uma fração do preço de loja.
