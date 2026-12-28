# Primeira camada perfeita: nivelamento, aderência e os erros que soltam a peça

**Resposta direta:** Mais de 70% das falhas na impressão 3D FDM (peça que solta no meio da noite, cantos levantados ou "macarronada" de plástico no bico) acontecem nos primeiros 2 minutos, na **primeira camada**. Para acertar a primeira camada toda vez sem usar cola ou spray por desespero, siga exatamente esta ordem de três passos: **lave a placa PEI com água morna e detergente neutro** (álcool sozinho só espalha gordura dos dedos!), faça o **nivelamento automático com a mesa já aquecida** na temperatura do filamento e ajuste o **Z-offset** ao vivo até as linhas da primeira camada ficarem levemente achatadas e unidas sem frestas nem relevo áspero.

## Pontos-chave

1. Gordura invisível dos dedos na placa de impressão é a causa número 1 de peças que descolam do nada; lavar a chapa removível com detergente neutro e água morna a cada 5 a 10 impressões devolve a aderência de fábrica.
2. O Z-offset certo é visual e tátil: linhas separadas como fios redondos significam bico **alto demais**; superfície áspera, transparente ou arranhando significa bico **baixo demais**.
3. Reduzir a velocidade da primeira camada (para 20 a 40 mm/s) e manter a ventoinha de peça desligada (`0%`) nas 2 primeiras camadas dobra a força de aderência no PLA e no PETG.
4. Peças altas e estreitas (pouca área encostada na mesa) ou com cantos quadrados grandes precisam de **Brim** (aba externa de 5 a 8 mm) no fatiador para não empenar nem soltar.

## Como diagnosticar sua primeira camada em 10 segundos

Imprima um quadrado fino de teste de 1 camada (`0,20 mm` de altura, 60×60 mm) no centro da mesa e observe as linhas antes mesmo de tirar da placa (referência técnica de calibração da Prusa Research e OrcaSlicer):

| O que você vê na primeira camada | Diagnóstico exato | Como corrigir na hora |
| --- | --- | --- |
| Linhas redondas com frestas visíveis entre elas; a peça desmancha em fios ao puxar | **Bico alto demais** (Z-offset pouco negativo) | Abaixe o Z-offset em passos pequenos de `0,02 mm` a `0,05 mm` até as linhas se fundirem |
| Superfície lisa, uniforme, sem frestas e com bordas bem fechadas; sai como uma folha única firme | **Z-offset perfeito!** | Salve a configuração (Store Settings) e não mexa mais sem necessidade |
| Camada quase transparente, com ondas ásperas/rugosas (parece lixa) ou extrusora dando estalos | **Bico baixo demais** (raspando/esmagando) | Suba o Z-offset imediatamente em passos de `0,02 mm` a `0,05 mm` para não riscar a chapa PEI |
| Metade da mesa fica perfeita e a outra metade fica alta ou baixa | **Mesa empenada / nivelamento desativado** | Verifique se o G-code inicial carrega a malha (`G29` ou `M420 S1`) e cheque folga nas roldanas/eixo X |

## Passo 1: Limpeza da mesa (por que álcool 70% falha)

Muita gente limpa a mesa PEI texturizada com álcool 70% todo dia e não entende por que o PLA continua soltando no centro. O problema tem duas causas simples:
1. Álcool 70% comum de mercado frequentemente contém água e aditivos hidratantes/perfume que deixam película escorregadia.
2. Mesmo álcool isopropílico 99% dissolve a gordura dos dedos, mas se o papel toalha não absorver tudo, ele apenas **espalha uma camada fina de óleo** pela placa inteira.

**O protocolo infalível de limpeza:**
- Retire a chapa magnética PEI da impressora (com ela fria), leve à pia da cozinha e lave com **água morna, algumas gotas de detergente neutro comum (sem creme hidratante)** e o lado macio de uma esponja limpa.
- Enxágue abundantemente em água corrente e seque com papel toalha limpo, **segurando a chapa apenas pelas bordas** daqui em diante.
- Entre impressões no mesmo dia, se ninguém encostou o dedo na área útil, você nem precisa limpar; quando precisar tirar poeira rápida, use álcool isopropílico 99% em pano limpo sem fiapos.

## Passo 2: Temperaturas e ajustes no fatiador (OrcaSlicer / PrusaSlicer / Bambu Studio)

Se o Z-offset está bom e a mesa está limpa, quatro configurações no fatiador resolvem quase 100% dos problemas de aderência:

1. **Temperatura correta da mesa aquecida:**
   - **PLA:** `55 °C a 60 °C` (nunca acima de 65 °C, pois o PLA fica mole e solta nos cantos).
   - **PETG:** `75 °C a 80 °C` (com atenção: em PEI liso ou vidro, aplique camada fina de cola bastão para atuar como *desmoldante*, senão o PETG pode arrancar pedaço da mesa!).
2. **Altura e largura da primeira camada:** use `0,20 mm` de altura (mesmo se o resto da peça for `0,12 mm` ou `0,16 mm`) e largura de linha da primeira camada em `0,45 mm a 0,50 mm` (em bico 0,4 mm). Uma linha ligeiramente mais larga pressiona melhor o plástico na textura do PEI.
3. **Velocidade lenta na camada 1:** limite a primeira camada a **25 a 40 mm/s** (mesmo em impressoras rápidas CoreXY de 300 mm/s!). Você perde apenas 1 minuto no total da impressão e ganha aderência drasticamente maior.
4. **Ventoinha de peça (Part Cooling Fan) desligada no início:** mantenha a ventoinha em `0%` na 1ª camada (e até a 2ª ou 3ª camada no PETG). Vento frio direto sobre o plástico recém-depositado faz o material encolher rápido e descolar da mesa.

## Passo 3: Quando usar Brim (e por que evitar Raft)

- **Use Brim (aba externa de 5 a 8 mm com distância `0,1 mm` da peça)** sempre que a peça tiver:
  - Base muito estreita e altura grande (como um suporte fino em pé ou torre).
  - Cantos retos de 90 graus em peças longas (os cantos concentram tensão térmica e levantam primeiro, o chamado *warping*).
  - Em peças com cantos agudos, você também pode adicionar *mouse ears* (pequenos discos de 1 camada só nas pontas) no OrcaSlicer/PrusaSlicer, fáceis de destacar depois.
- **Evite Raft (balsa grossa embaixo da peça):** o Raft é recurso antigo de quando impressoras não tinham nivelamento automático; ele gasta muito filamento, deixa o fundo da peça feio e áspero e quase nunca é necessário em mesas PEI modernas.

## Erros invisíveis que soltam peças mesmo com mesa nivelada

- **Corrente de ar frio na sala (janela aberta ou ar-condicionado batendo direto na impressora):** uma rajada de vento frio resfria um lado da peça mais rápido que o outro e faz a borda levantar em 20 minutos. Feche a janela próxima ou mude a impressora de canto.
- **Nivelamento feito com a mesa fria:** o alumínio da mesa dilata levemente ao aquecer a 60–80 °C. Aqueça a mesa por 5 minutos **antes** de rodar a malha de nivelamento automático (Auto Bed Leveling).
- **Furo de bico sujo ou resto de filamento na ponta durante o probe:** em impressoras que usam o próprio bico como sensor (load cell / tap), uma gotinha de plástico endurecido na ponta engana o sensor em 0,2 mm e deixa o bico alto demais. Deixe sempre o bico limpo na rotina de pré-aquecimento.
- **Filamento úmido (principalmente PETG):** bolhas de vapor estourando na primeira camada criam falhas microscópicas que impedem o filamento de colar na mesa.

## Limite técnico e de segurança

- **Espere a placa PEI esfriar abaixo de 35 °C antes de forçar a remoção da peça:** tentar arrancar peças grandes de PLA ou PETG com a mesa a 60–80 °C usando espátula de metal risca permanentemente o revestimento PEI e causa cortes frequentes nas mãos. Ao esfriar, a contração térmica faz o PLA soltar quase sozinho com uma leve flexão da chapa magnética.
- **Nunca encoste no bico (200–250 °C) nem na mesa aquecida (60–100 °C) com a mão desprotegida** durante ajustes de primeira camada ou remoção de fiapos; use pinça metálica longa com cuidado para não encostar nos fios do termistor/aquecedor do hotend (o que pode causar curto-circuito na placa-mãe).

## Perguntas frequentes (FAQ)

### Preciso passar cola bastão ou spray fixador de cabelo na mesa PEI texturizada para PLA?
Não. Em placa PEI texturizada limpa com detergente neutro e água morna e Z-offset bem calibrado, o PLA cola perfeitamente sem nenhum adesivo extra. A cola bastão só é recomendada como camada protetora/desmoldante para **PETG ou TPU em superfícies muito lisas (vidro ou PEI liso)** para evitar que grude forte demais e rasgue a superfície.

### Com que frequência preciso refazer o nivelamento automático (Auto Bed Leveling)?
Se a impressora não foi movimentada e você não trocou o bico nem a chapa PEI, não precisa rodar malha completa toda vez (a menos que sua impressora faça malha adaptativa rápida apenas na área da peça, como o KAMP/adaptive mesh). Refaça sempre que trocar o bico, mexer nos parafusos da mesa ou notar mudança na primeira camada.

### Por que minha primeira camada começa boa mas depois de 1 hora o canto da peça levanta?
Isso é *warping* (contração térmica): o plástico das camadas superiores esfria e puxa os cantos da base para cima. As três correções mais eficazes são lavar a mesa com detergente neutro, eliminar correntes de ar frio (ar-condicionado/janela) sobre a impressora e adicionar **Brim** de 6 a 8 mm (ou *mouse ears*) nos cantos quadrados.

### Minha impressora tem nivelamento automático; ainda preciso ajustar o Z-offset?
Em muitos modelos com sensor indutivo ou BLTouch/CRTouch, **sim**: o sensor mede o relevo relativo da mesa, mas você precisa definir uma única vez a distância exata entre o ponto de disparo do sensor e a ponta do bico (Z-offset). Já impressoras modernas que medem com o próprio bico (load cell) ajustam automaticamente, precisando de microajuste apenas se trocar de tipo de filamento ou textura de chapa.

## Próximo passo

Retire agora a chapa PEI da sua impressora, lave com água morna e detergente neutro segurando apenas pelas bordas, aqueça a mesa a 60 °C e imprima um quadrado de teste de 1 camada (`0,20 mm`) observando as linhas de perto. Quando esse quadrado sair liso e sem frestas, 80% das suas dores de cabeça na impressão 3D desaparecem de vez.
