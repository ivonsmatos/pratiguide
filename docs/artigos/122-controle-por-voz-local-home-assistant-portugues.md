# Controle por voz local no Home Assistant: o que já funciona em português

**Resposta direta:** O controle por voz **100% local e em português do Brasil** no Home Assistant (**Assist**) já funciona muito bem para comandos práticos do dia a dia (acender e apagar luzes por cômodo, ajustar temperatura do ar-condicionado, abrir cortinas, checar temperatura de sensores, perguntar se o portão está aberto e disparar cenas/scripts) rodando **Whisper** (voz para texto) + **Piper** (texto para voz) + **openWakeWord** (palavra de ativação) no seu próprio mini PC. Ele ainda não substitui uma busca aberta estilo enciclopédia na internet sem conectar um LLM, mas vence Alexa e Google em **privacidade total, resposta previsível sem anúncios e funcionamento sem internet**.

## O essencial em quatro pontos

1. **O pipeline de voz local tem 4 peças simples:** **openWakeWord** (ouve a palavra de ativação), **Whisper** (transcreve sua fala em português para texto), **Assist** (interpreta a intenção nos seus dispositivos do Home Assistant) e **Piper** (responde em voz sintetizada em português do Brasil).
2. **Hardware dedicado mudou o jogo:** o **Home Assistant Voice Preview Edition** (satélite oficial com microfone duplo, botão físico de mudo, anel de LED e controle giratório) e placas **ESP32-S3** com ESPHome eliminaram a gambiarra de usar microfone USB improvisado.
3. **Nomes curtos e apelidos (Aliases) decidem a taxa de acerto em português:** chamar uma entidade de *"Luz da Sala"* (com apelido *"abajur"* ou *"luz principal"*) funciona quase 100% das vezes; nomes longos ou em inglês misturado (`Sonoff_LivingRoom_01`) fazem o Whisper tropeçar.
4. **Um mini PC x86-64 (como Intel N100 ou i3/i5 usado) é muito mais rápido que Raspberry Pi:** em um Raspberry Pi 4, o modelo `small` do Whisper em português leva 4 a 8 segundos para responder; em um mini PC x86-64 com `faster-whisper`, a resposta cai para cerca de **1 a 2 segundos**.

## O que JÁ funciona muito bem em português (e onde estão os limites)

Quem já montou a base da casa sem nuvem seguindo [Home Assistant Server em mini PC](/pt/home-assistant-server-em-mini-pc-instalacao-local-do-zero) e criou [Rotina de bom dia e boa noite 100% local](/pt/rotina-de-bom-dia-e-boa-noite-100-local-sem-assistente-de-voz-na-nuvem) costuma perguntar: *"O Assist em português já está maduro para aposentar a Alexa/Google Home?"*. A resposta honesta depende do que você pede para o assistente fazer:

| Tipo de comando em português (PT-BR) | Funciona 100% local hoje? | Velocidade típica (em mini PC) | Observação prática |
| :--- | :--- | :--- | :--- |
| **Ligar/desligar luzes, tomadas e ventiladores** ("Acenda a luz da cozinha", "Apague tudo no quarto") | **Sim (excelente)** | 1 a 2 segundos | Funciona nativamente usando as Áreas e nomes do Home Assistant |
| **Brilho, cor e cortinas** ("Coloque a sala em 30%", "Feche a persiana do escritório") | **Sim (muito bom)** | 1 a 2 segundos | Ideal definir nomes claros e curtos para cada cortina ou grupo |
| **Consultas de estado da casa** ("A porta da garagem está aberta?", "Qual a temperatura do quarto?") | **Sim (excelente)** | 1 a 2 segundos | Muito útil antes de sair de casa ou dormir |
| **Temporizadores e listas locais** ("Defina um timer de 15 minutos", "Adicione café na lista de compras") | **Sim (nativo)** | 1 a 2 segundos | Timers funcionam nativamente nos satélites ESPHome / Voice PE |
| **Frases personalizadas e scripts** ("Modo cinema", "Hora de dormir", "Irrigar a horta") | **Sim (quase 100% de acerto)** | ~1 segundo | Gatilhos de frase (**Sentence Trigger**) entendem exatamente o jeito que sua família fala |
| **Perguntas abertas / conhecimento geral** ("Quem ganhou o jogo ontem?", "Me dê uma receita de pão") | **Não no Assist puro** (exige LLM local pesado ou API externa opcional) | Variável (exige GPU se for LLM local) | Se você só precisa disso raramente, o celular resolve sem manter microfone na nuvem na sala |
| **Tocar música do Spotify/YouTube Music por voz** | **Parcial** (via Music Assistant + automações) | 2 a 4 segundos | Ainda exige mais configuração do que na Alexa/Google |

## Como funciona a arquitetura de voz local (sem nada sair da sua rede)

Quando você diz a palavra de ativação perto do satélite na sala (por exemplo, *"Ok Nabu"* ou *"Hey Jarvis"*):

1. **Detecção da palavra de ativação (`openWakeWord` ou `microWakeWord`):** o próprio microcontrolador ESP32-S3 no satélite (com `microWakeWord`) fica ouvindo localmente sem enviar áudio contínuo pela rede até detectar a palavra-chave!
2. **Transcrição de voz para texto (`Whisper` / `faster-whisper`):** somente o trecho de 2 a 4 segundos do seu comando vai pela rede local Wi-Fi até o seu mini PC do Home Assistant, que transcreve o português para texto.
3. **Interpretação de intenção (`Assist`):** o motor de intenções do Home Assistant (que possui biblioteca oficial mantida pela comunidade em **pt-BR**) cruza o texto com as entidades expostas, áreas e frases personalizadas e executa a ação na hora via Zigbee/Matter/Thread.
4. **Resposta falada (`Piper`):** o sintetizador de voz offline **Piper** gera o áudio em português do Brasil (como as vozes `pt_BR-faber-medium` ou `pt_BR-cadu-medium`) e devolve para o alto-falante do satélite em milissegundos.

## Qual hardware de satélite (microfone) escolher para começar

- **Home Assistant Voice Preview Edition (melhor experiência pronta):** criado pela própria Nabu Casa, tem microfone de campo distante com cancelamento de eco, botão físico que corta eletricamente o microfone, saída P2 para caixa de som externa e roda `microWakeWord` localmente.
- **Placas ESP32-S3 com ESPHome (opção DIY acessível):** modelos como **ESP32-S3-BOX-3** ou **M5Stack Atom Echo** (mais simples, bom apenas para distâncias curtas de até 2 metros em quarto silencioso) integram direto no ESPHome.
- **Seu próprio celular ou tablet de parede (custo R$ 0 para testar hoje!):** antes de comprar qualquer satélite, você já pode testar todo o pipeline **Whisper + Piper + Assist** clicando no ícone de microfone dentro do aplicativo oficial do Home Assistant no Android ou iPhone (ou definindo o Assist como assistente padrão no Android!).

## Passo a passo: configurando o Assist 100% local em português em 20 minutos

### Passo 1: Instale os 3 Add-ons oficiais no Home Assistant OS

Se você roda o Home Assistant OS (no mini PC ou VM Proxmox), vá em **Configurações > Add-ons > Loja de Add-ons** e instale os três complementos oficiais:

1. **Whisper** (Speech-to-Text local).
2. **Piper** (Text-to-Speech local).
3. **openWakeWord** (necessário caso use satélites sem `microWakeWord` embarcado).

### Passo 2: Ajuste o modelo certo de Whisper e a voz PT-BR no Piper

Este ajuste faz toda a diferença entre um assistente travado e um assistente ágil:

- **No Add-on Whisper:** configure o idioma explicitamente para **`pt`** (nunca deixe em detecção automática `auto`, que desperdiça tempo e confunde palavras curtas com espanhol!). Em um mini PC Intel N100/i3/i5, escolha o modelo **`small-int8`** (excelente equilíbrio entre precisão em português e rapidez de ~1,5 segundo). Evite `tiny` em português (erra muitos acentos e cômodos) e só use `medium` se tiver GPU dedicada.
- **No Add-on Piper:** selecione uma voz em português do Brasil, como **`pt_BR-faber-medium`** (natural e clara) ou **`pt_BR-cadu-medium`**, e inicie o Add-on.

### Passo 3: Crie o pipeline de voz em Assistentes de Voz

1. Vá em **Configurações > Assistentes de Voz > Adicionar Assistente**.
2. Dê o nome **Casa Local PT** e escolha idioma **Português (Brasil)**.
3. Em **Agente de conversação**, selecione **Home Assistant**.
4. Em **Fala para texto (STT)**, escolha **faster-whisper** (`pt`).
5. Em **Texto para fala (TTS)**, escolha **Piper** (`pt_BR-faber-medium`).
6. Defina esse assistente como **Favorito / Padrão**.

### Passo 4: Exponha APENAS as entidades certas e crie apelidos (Aliases)

Um erro clássico é expor todas as 300 entidades do Home Assistant para o Assist. Isso confunde o reconhecimento e deixa a busca lenta!

1. Vá em **Configurações > Assistentes de Voz > Expor**.
2. Deixe expostas apenas as **20 a 50 entidades reais que você quer comandar ou consultar por voz** (luzes principais, cortinas, ar-condicionado, sensores de temperatura/porta e scripts de rotina).
3. Atribua cada entidade à sua **Área correta** (*Sala*, *Cozinha*, *Quarto*, *Escritório*, *Garagem*).
4. Adicione **Apelidos (Aliases)** em português natural: se a lâmpada se chama `Luz Teto Sala`, adicione os apelidos `"luz da sala"`, `"sala"` e `"teto da sala"`.

### Passo 5: Crie frases personalizadas com Sentence Trigger para comandos da família

Para comandos que o jeito natural de falar da sua casa não segue o padrão rígido, crie uma automação simples usando o gatilho **Frase (Sentence Trigger)**:

- Exemplo de frases no gatilho: `"hora de dormir"`, `"boa noite casa"`, `"vou dormir"`.
- Ação: chamar seu `script.rotina_boa_noite` (que apaga a casa, ativa o modo noturno e checa se o portão fechou!).

## Dica bônus: fallback opcional com LLM local (Ollama) ou nuvem controlada

Se você tiver uma placa de vídeo dedicada no homelab (ou um mini PC com boa RAM para modelos pequenos quantizados como Llama 3.2 / Qwen no **Ollama**), o Home Assistant permite habilitar a opção **"Preferir controle local primeiro"**: comandos da casa continuam rodando localmente em 1 segundo pelo motor determinístico do Assist, e apenas perguntas complexas ou conversas naturais caem para o modelo de linguagem.

## Perguntas frequentes

### O microfone do satélite fica gravando tudo o que eu falo em casa?

Não! Com `microWakeWord` rodando no chip do satélite (como no Home Assistant Voice Preview Edition ou ESPHome), o microfone analisa o som apenas na memória RAM minúscula do próprio aparelho buscando a palavra de ativação e descarta o áudio imediatamente; nada é gravado em disco nem enviado para fora da sua rede local. Além disso, há botão físico de desligamento do microfone.

### O Whisper entende sotaques brasileiros diferentes e falas de crianças?

O modelo `small-int8` (e especialmente `medium` em máquinas com GPU) entende muito bem sotaques de todo o Brasil quando o idioma está travado em `pt`. Para crianças ou idosos com voz mais baixa, o truque que eleva a precisão acima de 95% é usar nomes simples para os cômodos e adicionar 2 ou 3 variações de apelido (alias) na entidade.

### Consigo criar minha própria palavra de ativação em português (como "Ei Casa")?

Sim! O projeto **openWakeWord** / **microWakeWord** permite treinar palavras de ativação customizadas gratuitamente (inclusive usando notebooks do Google Colab mantidos pela comunidade), embora as palavras prontas testadas como *"Ok Nabu"* ou *"Hey Jarvis"* já tenham taxa muito baixa de falsos disparos durante conversas em português.

### Vale a pena usar controle por voz local no quarto ou continuar com botão físico?

Os dois se complementam perfeitamente: na **cozinha** (com as mãos molhadas ou sujas cozinhando) e na **sala**, a voz local é fantástica para timers, luzes e checar o portão; já na **cabeceira do quarto**, o botão físico Zigbee continua imbatível pelo silêncio absoluto.

### O Assist local funciona se o cabo da internet da operadora romper?

**100%!** Como o Whisper, o Piper, o openWakeWord, o Home Assistant e seus sensores Zigbee/Matter rodam dentro da sua própria rede local, você pode desconectar a internet da rua e continuar acendendo luzes, fechando cortinas e acionando timers por voz normalmente.

## Fontes consultadas

- [Home Assistant Official Documentation: Assist (Local Voice Assistant)](https://www.home-assistant.io/voice_control/)
- [Home Assistant Official Documentation: Home Assistant Voice Preview Edition](https://www.home-assistant.io/voice-pe/)
- [Rhasspy / Open Home Foundation: Piper Neural TTS and Faster-Whisper Add-ons](https://github.com/rhasspy/piper)
- [ESPHome Official Documentation: microWakeWord On-Device Wake Word Detection](https://esphome.io/components/micro_wake_word.html)

## Próximo passo

Garanta que sua base de automação esteja rápida e estável conferindo [Home Assistant Server em mini PC: instalação local do zero](/pt/home-assistant-server-em-mini-pc-instalacao-local-do-zero) e combine comandos de voz na sala com [Rotina de bom dia e boa noite 100% local](/pt/rotina-de-bom-dia-e-boa-noite-100-local-sem-assistente-de-voz-na-nuvem).
