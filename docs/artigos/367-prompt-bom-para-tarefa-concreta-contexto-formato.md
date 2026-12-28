# Prompt bom para tarefa concreta: contexto, formato e critério de aceite

**Resposta direta:** Um prompt que entrega resultado utilizável na primeira tentativa não precisa de truques secretos nem frases longas de "aja como o maior especialista do universo": ele precisa de **quatro blocos objetivos** em qualquer tarefa prática: **1) Objetivo concreto** (o que exatamente você quer produzir), **2) Contexto e dados reais** (público, restrições e o texto/tabela de entrada), **3) Formato de saída fechado** (tabela, checklist, e-mail de 5 linhas, JSON) e **4) Critério de aceite + o que NÃO fazer** (limites de tamanho, tom e instrução explícita para dizer "não encontrado" quando faltar informação). Só separar esses quatro itens corta em mais de 70% as respostas genéricas e a perda de tempo corrigindo o texto depois.

## Pontos-chave

1. Prompts vagos ("escreva um e-mail bom sobre atraso") obrigam o modelo a adivinhar tom, prazo, motivo e destinatário, gerando texto genérico e prolixo que você acaba reescrevendo do zero.
2. Mostrar **1 ou 2 exemplos curtos do estilo ou formato esperado** (*few-shot prompting*) funciona muito melhor do que escrever três parágrafos de adjetivos ("seja criativo, profissional, envolvente e claro").
3. **Critério de aceite explícito** (por exemplo, "máximo 120 palavras, zero jargão jurídico, listar 3 próximos passos numerados e marcar como `[DADO AUSENTE]` o que não estiver no texto acima") reduz drasticamente alucinações.
4. Para tarefas complexas (relatório grande, análise de contrato ou plano de projeto), **quebrar em 2 ou 3 etapas curtas** (primeiro extrair dados, depois revisar, depois redigir) entrega resultado muito superior a um único mega-prompt gigante.

## A estrutura de 4 blocos (modelo pronto para copiar e usar)

Use esta estrutura como base em qualquer modelo de linguagem (ChatGPT, Claude, Gemini ou modelos locais no Ollama/LM Studio):

```text
[1. OBJETIVO]
O que preciso produzir exatamente (1 frase direta).

[2. CONTEXTO E ENTRADA]
Quem vai ler, qual é a situação e quais dados reais devem ser usados:
"""
Cole aqui o texto, e-mail, dados ou notas originais.
"""

[3. FORMATO DE SAÍDA]
Como a resposta deve vir estruturada (ex.: tabela com 4 colunas, lista numerada de 5 itens, e-mail curto de até 100 palavras).

[4. CRITÉRIOS DE ACEITE E LIMITES]
- O que precisa estar presente obrigatoriamente.
- O que NÃO fazer (ex.: não inventar prazos nem valores fora do texto; se faltar informação, escreva [FALTANDO]).
- Tom de voz (ex.: direto, educado, português do Brasil, sem clichês).
```

Perceba o detalhe das **aspas triplas (`"""`)** ou delimitadores claros (`<dados>...</dados>`): separar visualmente as suas instruções do texto de entrada evita que o modelo confunda frases dentro do documento colado com ordens novas.

## Antes e depois: 3 exemplos reais do dia a dia

### Exemplo 1: Responder um cliente sobre atraso na entrega
- **Prompt fraco:** *"Escreva um e-mail educado pedindo desculpas ao cliente pelo atraso."*
  - *Resultado típico:* texto genérico de 4 parágrafos cheio de "prezado cliente, lamentamos profundamente os transtornos causados" sem data nova nem solução.
- **Prompt bom (4 blocos):**
  - *Objetivo:* Redigir resposta curta de e-mail para cliente informando atraso de 3 dias na entrega do pedido `#4821`.
  - *Contexto:* Atraso causado por parada na transportadora; nova data confirmada é quinta-feira, 22/10; vamos abater o frete de R$ 45 como compensação. Destinatário é cliente recorrente (tratamento pelo primeiro nome, Carla).
  - *Formato:* Assunto + corpo de até 90 palavras em 3 parágrafos curtos.
  - *Critérios de aceite:* Ir direto ao ponto na primeira frase, informar a nova data e o estorno do frete, sem linguagem excessivamente formal nem desculpas repetitivas.

### Exemplo 2: Resumir ata ou transcrição de reunião
- **Prompt fraco:** *"Resuma esta reunião."*
- **Prompt bom (4 blocos):**
  - *Objetivo:* Extrair decisões e pendências da transcrição abaixo.
  - *Contexto:* Reunião semanal da equipe de operações. Texto entre `"""`.
  - *Formato:* Três seções fixas: `1. Decisões fechadas (máx. 5 bullets)`, `2. Tabela de ações (Tarefa | Responsável | Prazo)` e `3. Dúvidas que ficaram em aberto`.
  - *Critérios de aceite:* Usar exclusivamente o que está na transcrição; se uma tarefa não tiver responsável ou prazo citado, preencher exatamente com `Não definido` em vez de chutar.

### Exemplo 3: Revisar um texto técnico sem mudar seu estilo
- **Prompt fraco:** *"Melhore este texto."*
- **Prompt bom (4 blocos):**
  - *Objetivo:* Revisar clareza, ortografia e repetição de palavras no rascunho abaixo mantendo minha voz original.
  - *Formato:* Entregar primeiro uma lista curta (até 5 itens) explicando os principais ajustes feitos e depois o texto revisado completo.
  - *Critérios de aceite:* Não adicionar ideias novas, não alongar o texto em mais de 10% e preservar todos os números e termos técnicos exatamente como escritos.

## Quando usar técnicas extras (e quando elas só atrapalham)

Guias de engenharia de prompt (como a documentação oficial da Anthropic, Google AI e OpenAI) destacam apenas três técnicas adicionais que realmente fazem diferença no trabalho prático:

| Técnica | Quando usar | Como aplicar em 1 linha |
| --- | --- | --- |
| **Few-shot (dar 1–2 exemplos)** | Quando o formato ou tom é muito específico (ex.: categorizar despesas ou escrever descrições padronizadas) | *"Siga exatamente o padrão destes 2 exemplos: [Exemplo 1] [Exemplo 2]. Agora faça para o item abaixo:"* |
| **Encadeamento (2 passos)** | Quando a tarefa envolve analisar muitos dados **e** redigir uma entrega final | Passo 1: *"Extraia só os fatos e divergências em tabela."* Passo 2 (na resposta seguinte): *"Com base na tabela validada acima, redija o parecer."* |
| **Auto-revisão contra checklist** | Em textos importantes onde precisão importa | *"Antes de responder, confira se todas as datas citadas existem no texto original e se o tamanho ficou abaixo de 150 palavras."* |

Por outro lado, **evite perder tempo** escrevendo "personas" teatrais de 10 linhas ("Você é um PhD de Harvard com 30 anos de experiência que nunca erra e ganha R$ 100.000 se acertar"): testes controlados mostram que em tarefas concretas, definir **contexto real + formato + critérios de aceite** gera resultados muito mais consistentes do que bajular ou ameaçar o modelo.

## Como diagnosticar por que um prompt deu resposta ruim (em 30 segundos)

Se o modelo devolveu uma resposta fraca, não recomece do zero reclamando ("ficou ruim, faça melhor"). Identifique qual dos 4 blocos faltou e corrija exatamente aquele ponto:
- **Resposta genérica demais?** Faltou **Contexto real** (público, cenário, dados específicos).
- **Resposta longa demais ou bagunçada?** Faltou **Formato de saída** (limite de palavras, colunas da tabela, número de tópicos).
- **O modelo inventou fatos ou prazos?** Faltou **Critério de aceite negativo** (regra explícita de usar só o texto fornecido e responder `[NÃO INFORMADO]` quando faltar dado).
- **Tom artificial ou robótico?** Faltou **1 exemplo real** de um texto seu que você considera bom.

## Limite técnico e de privacidade

- **Prompt perfeito não elimina alucinação sobre fatos externos:** mesmo o prompt mais bem escrito não garante que o modelo saiba preços atualizados, leis recentes ou números que você não forneceu no contexto. Sempre confira números, datas, artigos de lei e referências em fontes oficiais.
- **Proteção de dados (LGPD):** antes de colar contratos, planilhas de clientes, CPF, dados bancários ou prontuários em ferramentas de IA na nuvem, substitua nomes e identificadores por marcadores genéricos (`[CLIENTE_A]`, `[CPF_OCULTO]`) ou execute a tarefa em um modelo 100% local (offline).

## Perguntas frequentes (FAQ)

### Preciso escrever prompts em inglês para ter respostas melhores em português?
Não em 2026. Os principais modelos modernos (tanto na nuvem quanto modelos abertos locais de 7B a 32B) compreendem instruções em português do Brasil com excelente precisão. Escrever o prompt no mesmo idioma em que você quer a saída evita que o modelo misture estruturas traduzidas literalmente do inglês.

### Vale a pena salvar prompts prontos em um documento pessoal?
Sim! Criar uma pasta simples com **5 a 10 templates de prompt** para as tarefas que você realmente repete toda semana (resumo de reunião, revisão de e-mail, extração de dados de PDF, checklist de projeto) economiza horas por mês e garante qualidade constante.

### O que fazer quando a resposta do modelo começa boa mas perde o foco no final?
Isso acontece quando você pede muitas tarefas diferentes no mesmo prompt (por exemplo, "analise este relatório, critique os números, crie 5 gráficos, escreva um e-mail para a diretoria e um post para LinkedIn"). Divida em etapas sequenciais na mesma conversa: primeiro a análise, depois cada formato de saída separado.

### Usar palavras em MAIÚSCULO ("NUNCA FAÇA ISSO") ajuda o modelo a obedecer?
Ajuda menos do que dar uma **alternativa clara do que fazer no lugar**. Em vez de escrever "NUNCA INVENTE NADA", escreva "Se alguma informação não estiver explícita no texto acima, escreva exatamente `Não consta no documento` na célula correspondente".

## Próximo passo

Pegue hoje uma tarefa real que você faz toda semana (como resumir uma reunião ou escrever um e-mail recorrente), monte um único prompt usando os **4 blocos** deste guia (Objetivo, Contexto, Formato e Critérios de Aceite) e salve esse modelo nas suas notas para reutilizar sempre que precisar.
