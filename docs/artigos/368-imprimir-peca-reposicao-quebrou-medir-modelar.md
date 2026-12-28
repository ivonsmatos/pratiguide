# Imprimir peça de reposição que quebrou em casa: medir, modelar e testar

**Resposta direta:** Imprimir em 3D uma peça plástica que quebrou em casa (como botão de fogão, dobradiça de geladeira, trava de persiana, gancho de aspirador ou tampa de controle) custa em média de **R$ 1 a R$ 8 em filamento** e resolve em 1 hora o que muitas vezes nem existe mais à venda na assistência técnica. O método que evita gastar 4 horas imprimindo uma peça que não encaixa segue cinco passos fixos: **procure primeiro se o modelo já existe pronto** (Printables/MakerWorld/Thingiverse), **meça com paquímetro digital** somando folga de encaixe (`+0,2 a +0,4 mm` em furos), **modele em software acessível** (Tinkercad para peças simples ou Onshape/Fusion gratuito para peças precisas), **imprima apenas um recorte fino de teste de 5 minutos** para validar o encaixe e **posicione a peça na mesa de modo que o esforço mecânico não puxe entre as camadas**.

## Pontos-chave

1. **Nunca tente medir peças de encaixe com régua escolar:** um erro de 0,5 mm impede um eixo ou parafuso de entrar; um **paquímetro digital simples** (custa R$ 60 a R$ 140 no Brasil em 2026) é o acessório mais importante da impressão 3D funcional.
2. **Folga (tolerância) é obrigatória:** furos impressos em 3D FDM tendem a sair ligeiramente menores que o desenho por contração do plástico; adicione `0,2 mm` a `0,4 mm` no diâmetro de furos e encaixes deslizantes.
3. **Orientação na mesa define se a peça dura 2 dias ou 5 anos:** uma peça impressa em 3D é muito forte ao longo das camadas e fraca na direção perpendicular (onde as camadas podem descolar sob tração).
4. **Reforce onde a original quebrou:** peças injetadas de fábrica costumam quebrar em quinas vivas de 90° ou paredes finas demais; adicionar um pequeno arredondamento interno (*fillet* de 1 a 2 mm) e aumentar para 4 paredes (*perimeters*) deixa sua peça impressa mais resistente que a original.

## Passo 1: Antes de modelar do zero, busque pelo código do modelo (economiza horas)

Milhares de pessoas já quebraram exatamente a mesma trava da mesma lava-louças, aspirador ou liquidificador. Antes de abrir qualquer programa 3D:
1. Olhe a etiqueta traseira do eletrodoméstico e anote o **código exato do modelo** (ex.: `Electrolux`, `Brastemp`, `Karcher`, `Makita`).
2. Busque esse código em inglês e português no **Printables (`printables.com`)**, **MakerWorld (`makerworld.com`)** e **Thingiverse (`thingiverse.com`)**.
3. Se achar o arquivo `.STL` ou `.3MF`, confira nos comentários se alguém mencionou ajustes de escala ou material recomendado (PLA vs. PETG).

## Passo 2: Como medir a peça quebrada sem errar (paquímetro + foto de referência)

Se você precisa desenhar a peça do zero:
- **Junte os pedaços quebrados com uma gotinha de supercola** (temporariamente) para conseguir medir o comprimento e a largura totais reais.
- **Meça três vezes cada cota crítica** (diâmetro de eixo, distância entre centros de furos, espessura da parede e profundidade do encaixe) usando um paquímetro digital zerado em milímetros (`mm`).
- **Truque da foto de cima para contornos curvos:** se a peça tem formato orgânico ou curvo complexo, coloque-a sobre uma folha branca ao lado de uma régua, tire uma foto bem de cima usando a lente `2x` do celular (menos distorção) e importe a imagem como *canvas* calibrado no Fusion ou Onshape para contornar exatamente a silhueta.

### Tabela prática de folgas (tolerâncias) em impressão 3D FDM (bico 0,4 mm)

| Tipo de encaixe | Folga recomendada no desenho 3D | Onde usar |
| --- | --- | --- |
| Encaixe justo / sob pressão (*press fit*) | `0,10 a 0,15 mm` | Botão que entra firme em eixo estriado (D-shaft) |
| Encaixe deslizante suave (*sliding fit*) | `0,25 a 0,35 mm` | Tampas, trilhos de gaveta, travas móveis |
| Encaixe folgado / dobradiça móvel | `0,40 a 0,50 mm` | Pinos giratórios, peças que articulam sem travar |
| Rosca para parafuso comum (M3, M4, M5) | Furo piloto `-0,3 mm` ou **inserto metálico/porca embutida** | Muito mais forte que tentar imprimir rosca fina em plástico |

## Passo 3: Qual software gratuito usar para modelar

- **Tinkercad (`tinkercad.com`, 100% no navegador, gratuito):** perfeito para iniciantes e peças compostas por blocos, cilindros, furos e encaixes simples (suportes, espaçadores, tampas, adaptadores). Você aprende em 20 minutos.
- **Onshape (plano gratuito no navegador) ou Autodesk Fusion (licença pessoal gratuita):** ideais para peças mecânicas paramétricas onde você quer alterar uma medida (ex.: mudar o furo de `6,0 mm` para `6,3 mm`) e o modelo inteiro se recalcula automaticamente sem precisar refazer nada.

## Passo 4: O segredo do "teste de encaixe de 5 minutos"

Um erro clássico de iniciante é modelar um suporte complexo que leva 4 horas para imprimir, esperar a noite inteira e descobrir de manhã que o furo do eixo ficou `0,3 mm` apertado demais.

**Como fazer igual a engenheiro:**
1. No fatiador (OrcaSlicer ou PrusaSlicer), use a ferramenta de **Corte (Cut)** para isolar apenas uma fatia de `3 mm` de espessura da região crítica de encaixe (por exemplo, só o furo do botão ou só o trilho).
2. Imprima essa fatia de teste em **4 a 8 minutos** (gastando menos de 2 gramas de filamento).
3. Teste fisicamente no aparelho real. Ajuste o diâmetro no CAD em `0,1 mm` se necessário, valide mais uma vez e só então imprima a peça completa definitiva!

## Passo 5: Orientação de camadas e fatiamento para peça que não quebra

A resistência real de uma peça 3D vem muito mais do **número de paredes (*wall loops*)** e da **orientação na mesa** do que de colocar 100% de preenchimento (*infill*):

- **Paredes (*Walls/Perimeters*):** use **4 a 5 paredes** (com bico 0,4 mm, isso cria casca sólida de 1,6 a 2,0 mm) e 4 a 5 camadas de topo e base.
- **Preenchimento (*Infill*):** `25% a 40%` com padrão **Gyroid** ou **Cubic** já entrega quase a mesma resistência de 80% com muito menos peso e tempo.
- **Orientação contra quebra:** imagine um gancho em formato de `L` ou `J` que vai segurar peso na parede. Se você imprimir em pé, o peso puxa exatamente tentando separar as camadas horizontais no canto do `L` e o gancho parte ao meio! Se você deitar o `L` de lado na mesa, cada camada percorre o formato inteiro do `L` de uma ponta à outra, multiplicando a resistência em **3 a 5 vezes**.
- **Material certo:** use **PETG** para peças perto de umidade, cozinha, jardim ou que precisem flexionar levemente (clipes/travas); use **ASA/ABS** (em impressora fechada) para botões de forno/fogão ou interior de carro; reserve **PLA** para peças internas longe do calor e sem carga constante.

## Limite técnico e de segurança obrigatório

- **Nunca imprima peças estruturais de segurança crítica ou alta pressão/temperatura:** não substitua peças de freio de bicicleta/carro, travas de cinto de segurança, peças de panela de pressão, conexões de gás encanado/GLP, peças em contato direto com chama do fogão nem componentes internos energizados de rede 127V/220V sem material retardante a chamas certificado (UL94 V-0).
- **Contato com alimentos quentes:** peças FDM comuns têm microsulcos entre camadas que acumulam bactérias e o PLA amolece a 55 °C; evite usar peças impressas em contato direto com alimentos quentes ou dentro de lava-louças.

## Perguntas frequentes (FAQ)

### Como reforçar uma peça plástica no ponto exato onde a original quebrou?
Observe onde a peça de fábrica trincou: geralmente é uma quina interna reta de 90° (concentrador de tensão). No seu modelo 3D, adicione um **arredondamento (*fillet*)** ou chanfro naquela quina interna, engrosse a parede em 1 a 2 mm se houver espaço físico e oriente a peça na mesa para que as camadas acompanhem a direção da força.

### Posso usar um aplicativo de escaneamento 3D no celular para copiar uma peça quebrada?
Para estátuas ou objetos decorativos, fotogrametria/LiDAR no celular funciona bem. Porém, para peças mecânicas funcionais de 3 a 8 cm com furos e encaixes precisos, o escaneamento de celular tem ruído de 1 a 2 mm e gera malhas pesadas difíceis de editar; medir com paquímetro e modelar no Tinkercad/Onshape é muito mais rápido e preciso.

### Qual filamento usar para imprimir botão de fogão ou peça de lava-louças?
Evite PLA (amolece a 55 °C e derrete rápido). Para peças próximas ao calor moderado (60–75 °C), use **PETG**; para botões muito próximos à saída de calor de forno ou dentro de carros no sol (80–100 °C), use **ABS ou ASA** (em impressora fechada com ventilação adequada).

### Quanto custa imprimir uma peça pequena de reposição em casa?
Uma peça funcional média pesa entre 10 g e 40 g. Com o carretel de 1 kg de PLA/PETG custando em torno de R$ 100 a R$ 140 no Brasil em 2026, cada peça custa literalmente **R$ 1,20 a R$ 5,50** de material (mais centavos de energia elétrica).

## Próximo passo

Pegue uma pequena peça plástica quebrada ou frouxa que você tem em casa hoje (uma tampa, gancho ou organizador), meça suas cotas com um paquímetro, faça o corte de teste de 5 minutos para validar a folga e imprima sua primeira reposição sob medida. Depois da primeira peça que encaixa perfeitamente, a impressora 3D se paga sozinha.
