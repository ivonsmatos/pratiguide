# Filamento PLA, PETG e ABS: qual usar para cada peça sem errar a compra

**Resposta direta:** Para 80% das peças impressas em casa (organizadores, suportes internos, protótipos e adaptadores longe do calor), compre **PLA** (fácil de imprimir, baixo cheiro, ótimo acabamento, mas amolece acima de 55 °C). Quando a peça precisar aguentar sol, umidade, leve flexibilidade ou peso moderado (como suportes de cozinha, peças de jardim, acessórios de banheiro ou suportes internos de eletrônicos), escolha **PETG** (suporta até ~75–80 °C sem precisar de impressora fechada). Deixe o **ABS** (ou seu sucessor melhor para sol, o **ASA**) apenas para peças mecânicas de alta temperatura (acima de 90–100 °C, como interior de carro ou peças próximas a motores) e somente se você tiver **impressora fechada com exaustão/filtragem**, pois o ABS empena fácil e libera vapores irritantes (estireno).

## Pontos-chave

1. Escolher o filamento errado faz a peça perfeita derreter no painel do carro (PLA) ou descolar inteira da mesa no meio da impressão (ABS em impressora aberta).
2. **PLA** é o padrão de entrada e rigidez; **PETG** é o campeão de peças funcionais domésticas; **ABS/ASA** é material técnico para temperatura alta em câmara fechada.
3. Umidade no ar estraga o PETG rapidamente (gera fios/"teias de aranha" e bolhas com estalos no bico); guardar rolos abertos em caixa hermética com sílica gel economiza dinheiro e tempo.
4. Peças impressas em 3D FDM não são naturalmente seguras para contato prolongado com alimentos quentes por causa dos microsulcos entre camadas onde bactérias se acumulam.

## Comparativo técnico direto: PLA vs. PETG vs. ABS (referência 2026)

Os parâmetros abaixo seguem faixas técnicas consolidadas por fabricantes e bases de engenharia como Prusa Research e Bambu Lab para filamentos de 1,75 mm (preços médios de mercado no Brasil em 2026 para carretéis de 1 kg):

| Critério | PLA | PETG | ABS (e ASA) |
| --- | --- | --- | --- |
| Preço médio no Brasil (1 kg, 2026) | R$ 85 a R$ 135 | R$ 95 a R$ 150 | R$ 95 a R$ 155 (ASA: R$ 140–210) |
| Temperatura do bico (nozzle) | 195 a 220 °C | 230 a 250 °C | 240 a 265 °C |
| Temperatura da mesa aquecida | 50 a 60 °C | 70 a 85 °C | 95 a 110 °C |
| Temperatura em que começa a amolecer (HDT/Tg) | ~55 a 60 °C | ~75 a 80 °C | ~95 a 105 °C |
| Precisa de impressora fechada? | **Não** (prefere ventilação) | **Não** (fácil em aberta) | **Sim** (empena/racha em aberta) |
| Resistência ao impacto / dobra | Rígido, mas quebra de vez (frágil) | Flexiona antes de quebrar (tenaz) | Alta resistência ao impacto e calor |
| Cheiro e emissão de vapores (VOCs) | Muito baixo | Baixo | **Alto (estireno)** (exige exaustão) |
| Sensibilidade à umidade (higroscopia) | Baixa a média | **Alta** (absorve água rápido) | Média |

## Quando usar PLA (e onde ele falha feio)

O **PLA (ácido polilático)** é o filamento que faz a impressão 3D parecer mágica para iniciantes. Ele praticamente não encolhe ao esfriar, tem excelente definição de detalhes, cola muito bem na mesa PEI texturizada e funciona em qualquer impressora aberta no escritório ou quarto sem cheiro forte.

- **Use PLA para:** organizadores de gaveta, porta-ferramentas, suportes de fone/controle, caixas de componentes eletrônicos que não esquentam, brinquedos, moldes de marcação para marcenaria e protótipos rápidos para testar encaixe antes de gastar material técnico.
- **NUNCA use PLA para:** suportes dentro do carro (um carro fechado no sol brasileiro passa facilmente de 65 °C no painel e entorta o PLA em uma tarde), peças próximas a lâmpadas quentes, motores, fontes de energia quentes ou áreas externas sob sol forte contínuo.
- **Dica sobre PLA+ / PLA Tough:** versões aditivadas melhoram a resistência a quedas e impacto, mas continuam amolecendo perto de 55–60 °C. Não resolvem o problema do calor.

## Quando usar PETG (o melhor custo-benefício para peças úteis em casa)

O **PETG** é parente direto do PET das garrafas de água, modificado com glicol para facilitar a impressão. Ele é o verdadeiro "pau para toda obra" funcional de quem tem impressora aberta em casa.

- **Use PETG para:** suportes de cozinha e banheiro (resiste bem à umidade), clipes e travas que precisam flexionar levemente sem quebrar, suportes de câmera ou roteador que esquentam moderadamente, peças para área externa sombreada ou jardim e suportes estruturais que carregam peso contínuo (o PLA sofre *creep*, isto é, deforma lentamente sob carga constante; o PETG resiste bem melhor).
- **Os 3 cuidados que evitam frustração no PETG:**
  1. **Secagem obrigatória:** PETG absorve umidade do ar em poucos dias de chuva. Se a impressão começar a estalar no bico e encher de fios finos (*stringing*), seque o rolo em uma secadora de filamento a 60–65 °C por 4 a 6 horas.
  2. **Adesão excessiva em vidro ou PEI liso:** o PETG pode grudar forte demais em mesas lisas e arrancar lascas da superfície ao soltar. Use **mesa PEI texturizada** (ideal) ou aplique uma camada fina de cola bastão escolar como agente desmoldante na mesa lisa.
  3. **Velocidade e ventilação moderadas:** imprima um pouco mais devagar que o PLA e reduza a ventoinha de peça (20% a 50%) para garantir fusão forte entre camadas.

## Quando usar ABS ou ASA (e por que iniciantes devem esperar)

O **ABS** é o mesmo plástico dos tijolinhos de Lego e de painéis automotivos. É leve, muito resistente a impacto e suporta temperaturas próximas de 100 °C. O **ASA** tem propriedades mecânicas e térmicas quase idênticas ao ABS, mas adiciona excelente resistência aos raios UV (não amarela nem resseca no sol forte).

- **Use ABS ou ASA para:** suportes no painel do carro, peças próximas a escapamentos de ar quente ou motores, caixas externas expostas a sol e chuva (prefira ASA) e peças internas da própria impressora 3D.
- **Por que não comprar ABS na primeira semana:** sem câmara fechada aquecida (45 a 60 °C no interior), as camadas superiores resfriam rápido demais, encolhem e levantam os cantos da mesa (*warping*) ou abrem rachaduras horizontais no meio da peça. Além disso, imprimir ABS no mesmo quarto onde você dorme ou trabalha sem exaustão para fora libera estireno e partículas ultrafinas (UFPs).

## Árvore de decisão de 10 segundos antes de clicar em "Comprar"

1. A peça vai ficar **dentro de casa, longe do calor** (organizador, suporte leve, protótipo)? -> **Compre PLA.**
2. A peça precisa **flexionar um pouco, pegar umidade, suportar peso constante ou calor moderado (até 70 °C)** em impressora aberta? -> **Compre PETG.**
3. A peça vai **dentro do carro no sol, no quintal sob UV forte ou perto de algo quente (80–100 °C)** E você tem **impressora fechada + ventilação/exaustão**? -> **Compre ASA (sol/externo) ou ABS (interno/mecânico).**

## Armazenamento: como não perder meio carretel para a umidade

No clima úmido de grande parte do Brasil, deixar um rolo de PETG montado na impressora por três semanas transforma um filamento ótimo em filamento quebradiço e cheio de bolhas. A solução barata funciona melhor do que parece:
- Guarde os rolos fora de uso dentro de **sacos ziplock grossos ou caixas plásticas com vedação de borracha** junto com sachês de **sílica gel** (reutilizável no forno ou micro-ondas) e um mini higrômetro digital (custa R$ 20) para manter a umidade interna abaixo de 25–30%.

## Limite técnico e de segurança

- **Ventilação com ABS/ASA:** nunca imprima ABS ou ASA em quarto fechado ou ambiente sem ventilação constante; use impressora fechada com filtro HEPA + carvão ativado dedicado (como Nevermore) ou duto de exaustão para o exterior (referência de qualidade do ar interno em impressão 3D da UL Chemical Insights).
- **Segurança alimentar:** embora o PLA puro e o PETG existam em grau alimentício na indústria, peças impressas em 3D FDM têm microfissuras entre camadas que retêm restos de comida e bactérias, além de possíveis traços metálicos de bicos de latão. Não use peças 3D comuns para contato direto com alimentos quentes ou líquidos sem revestimento epóxi certificado para contato alimentar (ou use apenas como cortadores descartáveis / embalados em filme plástico).
- **Peças estruturais críticas:** nunca imprima peças de segurança pessoal (mosquetões de escalada, suportes de carga pesada acima de cabeças, peças de freio de bicicleta ou adaptações elétricas de rede 127V/220V sem invólucro retardante a chamas certificado).

## Perguntas frequentes (FAQ)

### Qual filamento devo comprar junto com minha primeira impressora 3D?
Compre dois rolos de 1 kg: um de **PLA** (de cor clara ou cinza para enxergar bem os detalhes durante testes e calibração) e um de **PETG** para quando quiser fazer peças funcionais mais resistentes. Evite comprar ABS antes de dominar nivelamento, temperatura e ter gabinete fechado.

### Posso misturar PLA e PETG na mesma peça?
Não como camadas estruturais misturadas, porque PLA e PETG não fundem quimicamente um no outro (a peça descola exatamente na fronteira entre eles). Curiosamente, essa falta de aderência é usada de propósito em impressoras multimaterial para imprimir a camada de interface de suporte em PETG sobre peça de PLA, fazendo o suporte sair limpo com a mão.

### Como saber se meu filamento está úmido?
Três sinais clássicos: som de estalinhos/pipocos saindo do bico durante a impressão, fios finos excessivos (*stringing*) entre paredes mesmo com retração calibrada, e superfície externa áspera ou com microbolhas. Em PLA velho, o fio também quebra facilmente ao dobrar com os dedos.

### Vale a pena comprar filamento muito barato sem marca?
Quase nunca. Filamentos sem controle de tolerância dimensional (que variam além de `±0,03 mm` no diâmetro de 1,75 mm) causam entupimento do bico, subextrusão e falhas no meio de impressões de 8 horas. Economizar R$ 20 no rolo sai caro quando você perde tempo e meio carretel em peças jogadas no lixo.

## Próximo passo

Verifique onde a peça que você quer imprimir vai ficar instalada (temperatura, sol e carga mecânica) e escolha PLA ou PETG com base na tabela deste guia. Antes de abrir seu primeiro rolo de PETG, separe um saco hermético com sílica gel para preservar a qualidade do material do primeiro ao último metro.
