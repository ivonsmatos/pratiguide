# IA para resumir documento longo sem colar dado sensível na nuvem

**Resposta direta:** Para resumir contratos, relatórios, prontuários ou planilhas com dados sensíveis sem expor informações sigilosas na nuvem, você tem dois caminhos seguros: rodar um modelo de linguagem 100% local no seu computador (usando ferramentas gratuitas como Ollama + AnythingLLM ou LM Studio, desconectado da internet) ou anonimizar rigorosamente nomes, CPFs, CNPJs e valores antes de usar uma conta corporativa com treinamento desativado. Nunca cole dados bancários, senhas, chaves privadas ou documentos de terceiros em chats gratuitos de IA.

A facilidade de arrastar um PDF de 80 páginas para um chat online faz muita gente esquecer que contas gratuitas podem reter históricos, usar conversas para treinar modelos ou sofrer exposição de conta. Trabalhar com método protege sua privacidade, respeita a LGPD (Lei 13.709/2018 no Brasil) e evita que a IA invente cláusulas que não existem no texto original.

## Pontos-chave

1. **Classifique o documento antes de abrir qualquer IA:** se o arquivo contém CPF, dados médicos, segredo comercial, contrato não público ou informações de clientes, trate como sensível e não envie para chats gratuitos.
2. **IA local hoje roda em notebooks comuns:** um computador com 16 GB de RAM já roda modelos abertos de 7B a 8B parâmetros (como Llama 3.1 8B, Qwen 2.5 7B ou Gemma 2 9B quantizados) 100% offline.
3. **Divida documentos longos em blocos verificáveis:** em vez de pedir "resuma este PDF de 120 páginas", peça resumo por seção citando o número da página ou cláusula para conferir depois.
4. **Limite técnico da IA (alucinação):** nenhum modelo de linguagem substitui revisão humana em contratos, processos judiciais ou laudos técnicos; sempre confira números, prazos e multas direto no documento original.

## Quando usar IA local vs nuvem com anonimização

| Tipo de documento | Caminho recomendado | Risco se colar em chat gratuito |
| --- | --- | --- |
| PDF público (manual, lei, artigo científico) | Nuvem comum ou IA local | Baixo (dado já é público) |
| Contrato de aluguel, trabalho ou prestação de serviço | IA local offline ou anonimização prévia | Alto (expõe CPF, endereço, valores e partes) |
| Prontuário médico, exame ou dado financeiro | Somente IA local offline (ou revisão humana) | Crítico (dado pessoal sensível pela LGPD) |
| Código-fonte interno, logs de servidor ou credenciais | IA local offline (remova chaves/tokens sempre) | Crítico (vazamento de segredos e acesso) |

Se você já mantém um servidor doméstico, vale revisar como proteger arquivos e acessos no guia pilar de [homelab local](/pt/o-que-e-homelab-e-como-comecar-do-zero-com-o-que-voce-ja-tem) e no [Gerador de Checklist de Segurança](/pt/ferramentas/checklist-seguranca-homelab).

## Passo a passo para resumir PDFs sensíveis 100% offline

### 1. Instale o motor local (Ollama ou LM Studio)
Tanto o **Ollama** quanto o **LM Studio** (gratuitos para uso pessoal em Windows, macOS e Linux) permitem baixar modelos abertos e executar tudo na sua própria máquina. Após baixar o modelo escolhido (por exemplo, um modelo de 7B/8B em quantização Q4_K_M, que ocupa cerca de 5 GB de disco e 6 GB de RAM), você pode até desconectar o Wi-Fi para ter certeza absoluta de que nenhum byte sai do computador.

### 2. Conecte um leitor local de documentos (AnythingLLM ou Open WebUI)
Para PDFs longos (acima de 20 páginas), colar texto inteiro no prompt estoura a janela de contexto e derruba a qualidade. Ferramentas locais como **AnythingLLM** (desktop) ou **Open WebUI** (Docker) indexam o PDF no seu disco (RAG local) e buscam apenas os trechos relevantes para responder suas perguntas com citação de fonte.

### 3. Use um prompt estruturado que impede invenções
Em vez de pedir "faça um resumo", use um comando objetivo em três partes:

- **Papel e limite:** "Analise apenas o trecho abaixo. Se uma informação não estiver escrita no texto, responda exatamente: Não consta no documento."
- **Saída estruturada:** "Liste em tópicos curtos: 1) Obrigações principais, 2) Prazos e datas exatas, 3) Multas, reajustes ou valores, 4) Pontos ambíguos que exigem revisão."
- **Prova obrigatória:** "Para cada item, copie entre aspas a frase curta ou o número da cláusula/página onde essa informação aparece."

### 4. Como anonimizar se você não puder rodar IA local
Se seu notebook tem pouca RAM (4 GB ou 8 GB) e você precisa usar uma conta paga/corporativa com opção de **não treinar modelos** ativada:
1. Converta o PDF para texto ou `.docx` localmente.
2. Use "Localizar e Substituir" para trocar nomes completos por `[PARTE_A]` / `[PARTE_B]`, CPFs/CNPJs por `[DOC_1]`, endereços por `[ENDERECO_1]` e contas bancárias por `[CONTA_1]`.
3. Revise o arquivo antes de enviar e nunca inclua anexos escaneados com assinatura ou foto de documento.

## Erros comuns ao resumir documentos longos com IA

1. **Confiar em números e datas sem conferir no original:** modelos de linguagem são ótimos para condensar ideias, mas podem trocar um "30 dias corridos" por "30 dias úteis" ou misturar porcentagens de cláusulas vizinhas.
2. **Subir PDF escaneado como imagem sem OCR:** se o PDF é uma foto de papel (não selecionável com o mouse), a maioria das ferramentas lê texto vazio ou alucina o conteúdo. Rode OCR local antes ou confirme se o texto é selecionável.
3. **Achar que "modo anônimo do navegador" protege seus dados na nuvem:** a aba anônima apenas não salva histórico no seu computador; tudo que você cola no chat continua trafegando para os servidores do provedor de IA.
4. **Esquecer metadados e cabeçalhos ocultos:** contratos frequentemente repetem CNPJ e razão social no cabeçalho ou rodapé de todas as páginas; limpe também cabeçalhos ao anonimizar.

## Checklist rápido de privacidade antes de resumir

- Conferir se o arquivo contém dados pessoais sensíveis, segredos de clientes ou credenciais.
- Escolher IA local offline (Ollama/LM Studio) sempre que o documento for confidencial.
- Exigir citação da cláusula ou página em cada ponto resumido.
- Validar manualmente prazos, valores, multas e exceções direto no arquivo original antes de assinar ou tomar decisão.

## Perguntas frequentes

### Preciso de placa de vídeo (GPU) cara para rodar IA local em texto?
Não para resumir documentos. Um notebook moderno com 16 GB de RAM e processador recente (ou Mac com Apple Silicon) roda modelos de 7B a 8B parâmetros em velocidade confortável para leitura. Uma GPU dedicada acelera bastante, mas não é obrigatória para resumos ocasionais.

### Posso usar IA local para revisar contratos jurídicos ou exames médicos?
Você pode usar para organizar dúvidas, destacar cláusulas complexas e preparar perguntas objetivas, mas a interpretação legal ou diagnóstica final precisa sempre de advogado ou médico habilitado.

### Onde ver mais guias práticos sobre IA sem desperdício?
Acompanhe todos os tutoriais da série em [IA Prática](/pt/ia-pratica).
