# IA local no seu computador: o que roda, o que não roda e quanto custa

**Resposta direta:** Você já consegue rodar modelos de linguagem (LLMs) 100% offline no seu próprio computador hoje usando ferramentas gratuitas como **Ollama** ou **LM Studio**, mas o fator que decide o que realmente funciona bem não é o processador (CPU), e sim a **quantidade de VRAM na placa de vídeo** (ou memória unificada em Macs com Apple Silicon). Em 2026, com **8 GB de VRAM** (ou 16 GB de RAM unificada no Mac), você roda muito bem modelos de **7B a 9B parâmetros** para resumir PDFs, revisar textos, traduzir e ajudar em código simples; para modelos mais inteligentes de **14B a 32B parâmetros**, o mínimo confortável é **16 GB a 24 GB de VRAM** (ou 32 GB+ de RAM unificada). Acima disso, rodar modelos gigantes (70B+) em casa fica mais caro do que pagar APIs ou assinaturas em nuvem.

## Pontos-chave

1. **Regra prática da memória (quantização 4-bit / `Q4_K_M`):** multiplique o número de bilhões de parâmetros do modelo por `0,7` a `0,8` para estimar os GB de VRAM necessários (ex.: modelo 8B pede ~6 GB de VRAM; modelo 14B pede ~10–11 GB; modelo 32B pede ~22–24 GB).
2. Rodar um modelo que não cabe inteiro na VRAM (vazando para a RAM comum do PC) funciona, mas derruba a velocidade de 40–60 tokens/segundo para frustrantes 2–5 tokens/segundo.
3. IA local vence a nuvem em **privacidade total (zero envio de contratos/dados pessoais), uso offline e custo zero por token**, mas ainda perde para os maiores modelos proprietários de fronteira em raciocínio complexo multidisciplinar.
4. Antes de comprar uma placa de vídeo cara só para IA, teste hoje mesmo com o computador que você já tem usando Ollama + modelos leves de 4B a 8B.

## O que roda de verdade em cada configuração de computador (referência 2026)

Os preços abaixo são faixas médias de hardware novo/usado no varejo brasileiro em 2026, considerando modelos abertos populares (como famílias Qwen, Llama, Gemma e Mistral em quantização `Q4_K_M`, o padrão equilibrado entre qualidade e memória):

| Hardware típico | Memória útil para IA | Modelos que rodam rápido | O que entrega bem | Faixa de custo (Brasil, 2026) |
| --- | --- | --- | --- | --- |
| Notebook ou PC sem GPU dedicada (16 GB RAM DDR4/DDR5) | RAM do sistema (CPU) | 3B a 4B (até 8B bem lento) | Resumos curtos, revisão gramatical, comandos simples (5 a 12 tokens/s) | R$ 0 (o que você já tem) |
| PC com GPU dedicada de entrada (ex.: RTX 3060 12 GB ou RTX 4060 8 GB) | **8 GB a 12 GB VRAM** | **7B a 14B** (14B apertado nos 12 GB) | Resumo de PDFs, escrita, tradução, auxílio de programação local (30 a 65 tokens/s) | R$ 1.800 a R$ 2.600 (só a placa) |
| PC com GPU intermediária/alta (ex.: RTX 4060 Ti 16 GB, RTX 3090 24 GB usada ou RTX 5070 Ti/5090) | **16 GB a 32 GB VRAM** | **14B a 32B** com folga e contexto longo | Análise profunda de documentos longos, código avançado, agentes locais confiáveis | R$ 3.500 a R$ 12.000+ (placa) |
| Mac Mini / MacBook Apple Silicon (M2/M3/M4 com 24 GB a 64 GB RAM unificada) | **18 GB a 48 GB unificados** | **14B a 32B** (e até 70B em 64 GB) | Excelente silêncio e baixíssimo consumo elétrico (15–35 W); velocidade média-alta | R$ 7.500 a R$ 18.000+ |

Perceba a armadilha mais comum de quem monta PC para IA: **uma placa mais antiga com 12 GB ou 24 GB de VRAM (como RTX 3060 12 GB ou RTX 3090 24 GB usada) roda modelos maiores e melhores do que uma placa mais nova com apenas 8 GB de VRAM**. Em IA local, capacidade de VRAM e largura de banda de memória importam muito mais do que clock de GPU para jogos.

## O que a IA local faz muito bem vs. o que ela NÃO substitui ainda

### Onde a IA local brilha em 2026
- **Documentos confidenciais (LGPD, contratos, prontuários, extratos bancários):** você desconecta a internet, joga o PDF inteiro na janela local e extrai cláusulas, prazos e resumos com garantia física de que nenhum byte saiu da sua máquina.
- **Revisão, reescrita e tradução em volume:** revisar 50 textos ou traduzir notas sem limite de cota mensal e sem pagar por token.
- **Autocompletar de código e scripts rápidos:** modelos de 7B a 14B especializados em código resolvem regex, SQL, Python e automações do dia a dia em segundos.
- **Transcrição de áudio offline (Whisper):** transcrever reuniões ou entrevistas longas em português localmente com precisão excelente mesmo em placas de 8 GB.

### Onde a IA local ainda fica atrás (não se iluda)
- **Conhecimento atualizado em tempo real:** um modelo local não sabe a cotação do dólar hoje nem uma lei publicada ontem, a menos que você o conecte a uma ferramenta de busca na web (o que já exige acesso à internet).
- **Raciocínio jurídico/técnico ultra-complexo com 200 páginas de contexto simultâneo:** janelas de contexto gigantes (64k–128k tokens) consomem muita VRAM extra (KV Cache). Em casa, acima de 16k–32k tokens de contexto, a memória estoura rápido e o modelo precisa dividir o documento em partes (RAG).
- **Substituir os maiores modelos de nuvem em um notebook básico:** um modelo 3B ou 4B rodando na CPU é ótimo para tarefas simples, mas alucina muito mais em perguntas difíceis do que modelos grandes.

## Como instalar e testar IA local em 5 minutos (sem linha de comando)

Você não precisa compilar código nem configurar Python para testar hoje no seu computador (Windows, macOS ou Linux):

1. **Caminho mais visual (LM Studio):** baixe o aplicativo gratuito em `lmstudio.ai`, abra a aba de busca, procure por um modelo compatível com sua memória (o próprio LM Studio exibe um indicador verde/amarelo/vermelho dizendo se o modelo cabe na sua GPU/RAM!), baixe a versão `Q4_K_M` e converse no chat offline.
2. **Caminho mais leve e integrável (Ollama):** instale em `ollama.com`, abra o terminal e digite um único comando (por exemplo, `ollama run qwen2.5:7b` ou `ollama run llama3.1:8b`). Se quiser interface parecida com ChatGPT no navegador local, conecte o **Open WebUI** via Docker no seu PC ou homelab.
3. **Teste prático de 2 minutos:** desligue o Wi-Fi do computador, cole um texto seu de 2 páginas e peça um resumo em 5 tópicos e uma tabela de datas. Observe a velocidade (tokens/segundo) e a qualidade da resposta em português antes de decidir gastar um real em hardware novo.

## A conta financeira sincera: comprar GPU vs. pagar nuvem

Faça a conta antes de abrir a carteira:
- Uma assinatura mensal de IA em nuvem custa em torno de **R$ 100 a R$ 120/mês** (~R$ 1.200 a R$ 1.440/ano) em 2026.
- Comprar um computador dedicado de R$ 9.000 só para rodar IA local equivale a **6 a 7 anos de assinatura na nuvem** (fora a conta de luz: uma GPU forte de 300 W rodando 4 horas/dia consome ~36 kWh/mês, cerca de R$ 32/mês).
- **Conclusão prática:** compre hardware para IA local se você (a) **já precisa** de GPU/Mac potente para trabalho (vídeo, 3D, programação, jogos), (b) tem exigência real de **privacidade/sigilo profissional** (advocacia, contabilidade, saúde, dados internos de empresa) ou (c) quer montar um laboratório próprio de aprendizado e automação. Se o objetivo for apenas economizar R$ 100/mês sem necessidade de privacidade local, a nuvem ainda sai mais barata.

## Limite técnico e de segurança

- **Baixe modelos apenas de repositórios oficiais e verificados** (Hugging Face de organizações oficiais ou biblioteca oficial do Ollama) no formato seguro **GGUF** ou **Safetensors**; evite arquivos antigos `.pkl` / `.pt` (pickle) de fontes desconhecidas, que podem executar código malicioso ao carregar.
- **Temperatura e fonte de alimentação:** placas de vídeo rodando inferência pesada puxam carga máxima contínua por minutos seguidos. Confirme se a fonte do seu PC tem folga real (selo 80 Plus de marca confiável) e boa ventilação no gabinete.
- **Revisão humana continua obrigatória:** IA local protege sua privacidade, mas **não elimina alucinações**. Confira sempre números, cláusulas e datas no documento original.

## Perguntas frequentes (FAQ)

### Consigo rodar IA local em um notebook comum sem placa de vídeo dedicada?
Sim, desde que tenha pelo menos **16 GB de RAM** (com 8 GB fica muito apertado). Você conseguirá rodar modelos compactos de **3B a 4B parâmetros** (e até 7B/8B em velocidade mais lenta) para resumir textos, organizar anotações e revisar redação 100% offline.

### Qual é o melhor tamanho de modelo para começar em português?
Em 2026, modelos abertos na faixa de **7B a 14B parâmetros** (como Qwen 2.5/3, Gemma 2/3 e Llama 3.1/3.2 em quantização `Q4_K_M`) já escrevem português fluente e consistente para tarefas práticas. Modelos menores (1B–3B) ainda cometem deslizes de português e lógica quando o documento é longo.

### IA local funciona mesmo sem internet nenhuma?
Sim. Depois de baixar o arquivo do modelo uma única vez (geralmente entre 4 GB e 10 GB para modelos de 7B a 14B), você pode desligar o Wi-Fi e o cabo de rede que tudo continua rodando 100% no seu disco e memória.

### Placa de vídeo AMD ou Intel funciona para IA local, ou só NVIDIA?
NVIDIA (CUDA) ainda tem a maior compatibilidade e facilidade plug-and-play no Windows e Linux, e Apple Silicon (Metal) é excelente no Mac. Placas AMD recentes funcionam bem no LM Studio e Ollama via Vulkan ou ROCm, mas costumam exigir um pouco mais de conferência de driver dependendo do modelo da placa.

## Próximo passo

Instale hoje o **LM Studio** ou o **Ollama** no computador que você já possui, baixe um único modelo de 4B ou 8B (`Q4_K_M`), desconecte a internet e teste com um documento real do seu dia a dia. Só depois de sentir na prática a velocidade e o limite da sua máquina atual decida se faz sentido investir em upgrade de GPU ou memória.
