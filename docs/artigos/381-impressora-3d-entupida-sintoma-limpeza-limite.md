# Impressora 3D entupida: sintoma, limpeza básica e limite técnico

**Resposta direta:** Quando a impressora 3D para de soltar filamento (ou solta apenas fios finos e quebradiços enquanto a extrusora dá estalos `tec-tec-tec`), quase sempre o entupimento está em um de três pontos simples: **sujeira/carbonização dentro do bico de 0,4 mm**, **bico baixo demais esmagado contra a mesa** (impedindo o plástico de sair) ou **heat creep** (calor subindo pelo *heatbreak* e amolecendo o PLA antes da hora). Em 80% dos casos, você resolve em 10 a 20 minutos sem desmontar o cabeçote inteiro usando a sequência certa: **testar extrusão no ar a 20 °C acima do normal**, fazer uma **puxada a frio (*cold pull / atomic pull*)** ou limpar com **agulha calibrada de 0,4 mm**; se o bico já tem centenas de horas de uso, trocar por um bico novo (R$ 10 a R$ 35) é mais rápido e confiável do que insistir.

## Pontos-chave

1. **Diagnostique antes de desmontar:** levante o eixo Z 10 cm acima da mesa, aqueça o bico e mande extrusar 30 mm de filamento no ar; se sair reto e grosso, o bico **não está entupido** (o problema era Z-offset baixo demais ou rolo de filamento enroscado!).
2. **A agulha de desentupir apenas empurra o detrito para cima:** ela desbloqueia na hora, mas se você não fizer um **cold pull (puxada a frio)** depois, a sujeira volta a travar o bico 20 minutos depois no meio da próxima impressão.
3. **Nunca aperte ou solte um bico de latão com o hotend frio:** o metal dilata e contrai com a temperatura; trocar bico frio quebra o bico dentro do bloco aquecedor ou deixa folga interna que vaza plástico derretido por todo o cabeçote (*blob of death*).
4. **Respeite o limite técnico e elétrico:** desligue a impressora da tomada antes de mexer em fios do termistor ou cartucho aquecedor, e nunca use chaves metálicas encostando nos fios do bloco com o aparelho ligado (risco de queimar a placa-mãe na hora).

## Diagnóstico rápido: é entupimento mesmo ou falso alarme?

Antes de pegar ferramentas, observe os sintomas exatos e siga a tabela abaixo (baseada nos manuais de manutenção da **Prusa Research**, **Bambu Lab** e **OrcaSlicer**):

| Sintoma observado | Causa mais provável | Teste de 1 minuto para confirmar |
| --- | --- | --- |
| Nada sai na 1ª camada, mas a extrusora dá estalos (`tec-tec`) | **Bico colado na mesa (Z-offset baixo demais)** ou bico entupido | Suba o eixo Z 10 cm, aqueça a 220 °C (PLA) e mande extrusar no ar: se sair liso, era só Z-offset! |
| Filamento sai torto enrolando para o lado logo ao sair do bico | **Entupimento parcial** (partícula de poeira ou plástico carbonizado no furo) | Faça 2 ou 3 *cold pulls* (puxadas a frio) |
| Impressão começa perfeita e para de sair filamento sempre após 30–60 min | **Heat creep** (ventoinha do dissipador fraca/suja ou porta fechada imprimindo PLA) | Confira se a ventoinha do hotend gira forte e abra a tampa/porta da impressora para PLA |
| Impressora imprime "no ar" sem estalos e o filamento está roído na engrenagem | **Rolo de filamento embolado (nó)** ou tensão frouxa na extrusora | Solte o filamento do carretel e verifique se há volta cruzada travando o giro |
| Estalos com bolhas e falhas falhadas intermitentes | **Filamento úmido** (não é entupimento!) | Teste com um rolo seco novo ou seque o filamento antes de mexer no bico |

## Método 1: A puxada a frio (*Cold Pull / Atomic Pull*): o jeito mais limpo de limpar por dentro

O *cold pull* captura a sujeira carbonizada no fundo do bico usando o próprio filamento (preferencialmente **PLA claro/branco** ou Nylon, pois dá para ver os pontinhos pretos de sujeira saindo na ponta!).

1. **Remova o filamento atual** (aquecendo na temperatura normal do material) e retire o tubo PTFE de cima do cabeçote se sua impressora permitir acesso direto.
2. **Aqueça o bico acima da temperatura normal:** para PLA, aqueça a **225–230 °C** (se usou PETG antes, aqueça a **250 °C** primeiro para derreter resíduos de PETG).
3. **Empurre manualmente um pedaço de PLA claro** até sair plástico limpo pelo bico (mantendo leve pressão por alguns segundos).
4. **Desligue o aquecimento do bico** e acompanhe a temperatura cair na tela:
   - Quando o bico chegar entre **85 °C e 95 °C** (para PLA, quando o plástico fica borrachudo e firme, sem estar líquido nem congelado), **puxe o filamento para cima com um movimento firme e contínuo** (segurando o cabeçote com a outra mão se necessário para não forçar o eixo X).
5. **Inspecione a ponta que saiu:** se a ponta tiver exatamente o formato cônico interno do bico com pontinhos escuros presos nela, o *cold pull* funcionou perfeitamente! Repita 2 ou 3 vezes até a ponta sair 100% limpa e sem resíduos escuros.

## Método 2: Agulha de limpeza (0,4 mm) + purga

Se o entupimento for total e nada passar nem empurrando com a mão:
1. Aqueça o bico a **230 °C** (para PLA) ou **255 °C** (para PETG).
2. Segurando a **agulha calibrada de 0,35 ou 0,4 mm** pelo cabo (use luva térmica ou pinça, nunca aproxime os dedos do bloco quente!), introduza cuidadosamente a ponta de baixo para cima no furo do bico, fazendo pequenos movimentos para cima e para baixo por 10 segundos.
3. Mande a impressora extrusar 30 mm de filamento para empurrar o plástico para fora.
4. **Finalize com 1 *cold pull*** logo em seguida para retirar de vez o fragmento sólido que causou o entupimento.

## Método 3: Quando parar de limpar e trocar o bico (nozzle)

Bicos de latão comuns de `0,4 mm` custam entre **R$ 10 e R$ 35** no Brasil em 2026 (bicos de aço temperado ou conjuntos integrados de troca rápida custam de R$ 60 a R$ 180). Se você já fez 3 *cold pulls*, usou agulha e o filamento continua saindo torto ou falhando (ou se você imprimiu filamentos abrasivos como fibra de carbono, madeira ou filamento que brilha no escuro em bico de latão comum), **troque o bico**.

**Regra obrigatória de troca de bico tradicional rosqueado (estilo V6 / MK8 / Volcano):**
1. Remova o filamento completamente.
2. Aqueça o hotend a **220–240 °C** (nunca troque bico tradicional a frio!).
3. **Segure o bloco aquecedor firme com uma chave fixa ou alicate de bico paralelo** (tomando extremo cuidado para **não tocar nos dois fios finos do termistor/aquecedor!**) enquanto gira o bico com uma chave canhão (soquete 6 mm ou 7 mm).
4. Rosqueie o bico novo **a quente** com aperto firme mas moderado (sem forçar demais: rosca de latão em bloco de alumínio espana fácil!). Em impressoras modernas com bico de troca rápida a frio (como Bambu Lab A1 ou sistemas Revo), siga estritamente a instrução do fabricante (esses sim são trocados **100% frios**!).

## Como evitar que entupa de novo (prevenção de 30 segundos)

- **Filtro de poeira no filamento:** passe o filamento por um pequeno pedaço de espuma limpa presa com um clipe antes da extrusora (ou mantenha os rolos sempre guardados em caixa fechada). A poeira doméstica grudada no rolo vira carvão dentro do bico!
- **Purga de transição de temperatura:** quando trocar de **PETG (240 °C)** para **PLA (205 °C)**, purgue o PLA inicialmente a **240 °C** por 50 mm antes de baixar para 205 °C; caso contrário, o resto de PETG dentro do bico solidifica a 205 °C e entope na primeira camada!
- **Não deixe o bico parado a 220 °C com PLA por 20 minutos sem imprimir:** o PLA "cozinha" e carboniza dentro do bico se ficar muito tempo parado em alta temperatura.

## Limite técnico e de segurança obrigatório

- **Risco de queimadura grave (200 a 260 °C):** o bloco aquecedor e o bico mantêm temperatura suficiente para causar queimadura instantânea de 2º/3º grau; espere esfriar abaixo de 45 °C sempre que for desmontar ventoinhas, capa plástica ou tubo PTFE.
- **Risco de curto-circuito na placa-mãe:** nunca encoste alicate, chave metálica ou escova de aço nos terminais do cartucho aquecedor ou do termistor com a impressora ligada! Se precisar limpar plástico derretido grudado nos fios (*blob*), aqueça o bloco, **desligue a impressora da tomada** e puxe o plástico amolecido cuidadosamente com pinça isolada; se o plástico envolveu e arrebentou os fios do termistor, substitua o conjunto do hotend/termistor em vez de improvisar emenda.
- **Tubo PTFE próximo ao bico:** em impressoras *Bowden* onde o tubo branco de PTFE encosta direto no bico, **nunca aqueça acima de 245–250 °C**, pois o PTFE comum começa a degradar termicamente acima de 250 °C e libera vapores tóxicos (especialmente perigosos para aves de estimação na mesma casa).

## Perguntas frequentes (FAQ)

### Como saber se o bico está entupido ou se o problema é na engrenagem da extrusora?
Aqueça o bico a 220 °C (PLA), solte a alavanca de pressão da extrusora e empurre o filamento **com a própria mão**. Se o plástico sair liso e fácil pelo bico empurrando com a mão, o bico está limpo e o defeito está na extrusora (braço rachado, engrenagem gasta ou motor/cabo solto). Se nem com a mão o plástico passa, o entupimento está no bico ou no *heatbreak*.

### Posso desentupir bico de impressora 3D queimando no fogão ou maçarico?
Não é recomendado. Aquecer bico de latão com maçarico destrói o acabamento interno liso do orifício de 0,4 mm, deforma a rosca e deixa cinza carbonizada por dentro. Como um bico novo custa barato, substituir é muito mais seguro e entrega melhor qualidade de impressão.

### O que é *heat creep* e como evitar no calor brasileiro?
É quando o calor do bloco aquecedor sobe pela parte fria (*heatbreak*) e amolece o filamento antes de chegar ao bico, fazendo ele inchar e travar dentro do tubo. Evite limpando poeira da ventoinha do dissipador, **imprimindo PLA com a tampa/porta aberta** em impressoras fechadas e reduzindo retrações excessivas (distância de retração alta puxa plástico quente para a zona fria).

### Quantas horas dura um bico de latão 0,4 mm antes de precisar trocar?
Imprimindo apenas PLA e PETG comuns, um bom bico de latão dura cerca de **300 a 600 horas** de impressão (ou 10 a 20 rolos de 1 kg). Já usando filamentos abrasivos (fibra de carbono, fibra de vidro, madeira ou fosforescente), o bico de latão comum alarga e desgasta em **menos de meio rolo**, exigindo bico de aço temperado.

## Próximo passo

Na próxima vez que sua impressora falhar a extrusão, faça primeiro o **teste no ar a 10 cm da mesa** para confirmar se é entupimento real ou apenas Z-offset/rolo enroscado; se for entupimento, execute dois *cold pulls* com PLA claro e guarde sempre 2 bicos novos reservas na sua caixa de ferramentas 3D.
