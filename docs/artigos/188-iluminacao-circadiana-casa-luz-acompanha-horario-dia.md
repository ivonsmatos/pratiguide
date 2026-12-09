# Iluminação circadiana em casa: luz que acompanha o horário do dia

**Resposta direta:** Iluminação circadiana em casa ajusta automaticamente o brilho e a temperatura de cor das lâmpadas ao longo do dia, entregando luz mais clara e fria (4000 K a 5000 K) pela manhã e à tarde para foco e disposição, e transicionando gradualmente após o pôr do sol para tons quentes e suaves (2200 K a 2700 K com brilho reduzido) para não atrapalhar a produção natural de melatonina nem o sono. Você consegue montar esse sistema 100% local e sem mensalidade usando lâmpadas inteligentes brancas ajustáveis (CCT / Tunable White) em Zigbee ou Matter combinadas com a integração Adaptive Lighting no Home Assistant.

## Pontos-chave

1. **Temperatura de cor e intensidade importam mais do que luz colorida RGB:** você não precisa de lâmpadas RGB caras de festa; lâmpadas **CCT (Branco Quente a Branco Frio, 2200 K a 6500 K)** custam menos, têm melhor reprodução de cores (IRC/CRI) e fazem exatamente o que o relógio biológico precisa.
2. **A transição precisa ser invisível:** mudanças bruscas de branco frio para amarelo chocam o olhar; o segredo é ajustar cor e brilho em micro-passos contínuos a cada 60 a 90 segundos acompanhando a elevação real do sol na sua cidade.
3. **Respeite sempre o controle manual da família:** se alguém clica no interruptor ou pede luz forte de noite para procurar um remédio ou ler um rótulo, a automação precisa pausar naquele cômodo automaticamente até a luz ser desligada e religada.
4. **Luz noturna de corredor deve ser muito baixa e quente:** para idas ao banheiro de madrugada, mantenha o brilho entre 5% e 15% em 2200 K (ou âmbar suave) para enxergar obstáculos sem despertar o cérebro.
5. **Comece por 3 cômodos de alto impacto:** quarto, sala de estar e escritório em home office entregam 90% do benefício de conforto visual e higiene do sono sem precisar trocar todas as lâmpadas da casa de uma vez.

## O que é iluminação circadiana e o que a ciência realmente diz

O corpo humano regula ciclos de alerta, temperatura corporal, cortisol e melatonina (o hormônio que sinaliza ao cérebro que chegou a noite) através de células fotossensíveis especiais na retina chamadas **ipRGCs** (células ganglionares retinianas intrinsecamente fotossensíveis). Essas células são especialmente sensíveis à luz no espectro azul-ciano (por volta de 480 nm), abundante na luz solar do meio-dia e também nas lâmpadas brancas frias de 6000 K a 6500 K comuns em casas brasileiras.

Na prática cotidiana, muitas casas operam ao contrário do que a biologia espera:

* **De manhã e à tarde:** ambientes internos sombrios ou com iluminação fraca reduzem o sinal de vigília para quem trabalha em home office.
* **À noite (20h às 23h):** cozinha, sala e banheiro iluminados por plafons de 6500 K a 100% de potência enviam ao cérebro o mesmo sinal luminoso de um dia nublado ao meio-dia, atrasando a chegada natural do sono e causando fadiga visual.

A iluminação circadiana (também chamada de iluminação adaptativa) não faz milagre sozinha nem substitui exposição à luz natural do sol pela manhã, mas corrige esse descompasso dentro de casa: ela imita a curva natural do sol, mantendo brilho mais alto e branco neutro/frio durante o expediente e suavizando automaticamente para branco quente aconchegante ao anoitecer.

## A curva ideal ao longo das 24 horas

Você não precisa adivinhar valores em Kelvin (K). A tabela abaixo serve como referência prática e confortável para residências no Brasil:

| Faixa do dia | Temperatura de cor (Kelvin) | Brilho típico | Objetivo no ambiente |
| :--- | :--- | :--- | :--- |
| **Amanhecer (06h00 às 08h30)** | 2700 K subindo para 4000 K | 40% subindo para 80% | Despertar suave sem ofuscamento logo ao abrir os olhos |
| **Manhã e início da tarde (08h30 às 16h30)** | 4500 K a 5500 K (branco neutro/frio) | 85% a 100% | Máxima clareza visual no escritório, cozinha e áreas de tarefa |
| **Fim de tarde / pôr do sol (16h30 às 19h00)** | 4500 K descendo para 3000 K | 85% descendo para 65% | Transição gradual indicando desaceleração do dia |
| **Noite / relaxamento (19h00 às 22h30)** | 2400 K a 2700 K (branco quente) | 35% a 55% | Sala e quarto acolhedores sem supressão intensa de melatonina |
| **Modo sono / madrugada (22h30 às 06h00)** | 2000 K a 2200 K (âmbar quente) | 5% a 15% | Corredor e banheiro seguros contra quedas sem despertar |

Note um detalhe valioso: raramente vale a pena passar de **5500 K** em casa. Lâmpadas de 6500 K costumam deixar a pele e os móveis com aspecto azulado artificial de hospital. Um teto de **4800 K a 5300 K** ao meio-dia entrega excelente foco mantendo sensação agradável.

## Qual hardware escolher para funcionar 100% local

Para iluminação circadiana real, a lâmpada precisa permitir ajuste simultâneo de **brilho (dimmerização)** e **temperatura de cor (CCT)**, além de responder rápido sem depender de servidor na internet.

### O que procurar nas especificações da lâmpada

* **Tipo:** lâmpadas **CCT / Tunable White** (ajustáveis entre ~2200 K e 6500 K). Modelos RGB+CCT também servem, mas só pague extra pelo RGB se realmente quiser cores decorativas ou modo vermelho ultrabaixo no quarto.
* **Protocolo local:** dê prioridade a **Zigbee** (via Zigbee2MQTT ou ZHA), **Matter sobre Thread / Wi-Fi local** ou Wi-Fi com controle local real (como lâmpadas com firmware ESPHome/Tasmota ou marcas com API local aberta). Evite lâmpadas baratas que só funcionam via nuvem Tuya, pois atualizações constantes a cada minuto travam ou geram atrasos quando a internet oscila. Veja nosso guia de [lâmpadas inteligentes que funcionam sem internet](/pt/lampadas-inteligentes-que-funcionam-mesmo-se-a-internet-cair).
* **Índice de Reprodução de Cor (IRC / CRI):** prefira **CRI >= 80** (ideal **CRI >= 90** no escritório, cozinha e sala), para que alimentos, livros e madeira pareçam naturais tanto em 2700 K quanto em 5000 K.
* **Comportamento após queda de energia (Power-on behavior):** escolha modelos que permitam configurar o estado ao voltar a luz (para o quarto não acender a 100% às 3h da manhã depois de um pisca de energia).

### Como resolver o eterno dilema do interruptor na parede

Se alguém desligar o interruptor físico comum, a lâmpada perde energia e sai da rede. Você tem três caminhos limpos, conforme explicamos em [interruptores ou lâmpadas smart](/pt/interruptores-ou-lampadas-smart-a-decisao-que-muda-custo-e-praticidade):

1. **Interruptor smart com "Modo Desacoplado" (Decoupled Mode):** mantém energia constante na lâmpada e envia apenas o comando digital ao Home Assistant. É o padrão ouro para casa própria.
2. **Botão sem fio Zigbee ao lado ou sobre o interruptor travado:** excelente para imóveis alugados sem mexer na fiação, seguindo a lógica do guia de [automação em casa alugada sem furar parede](/pt/casa-alugada-automacao-sem-furar-parede-e-sem-perder-o-caucao).
3. **Lâmpada em abajur ou luminária de piso/mesa:** para começar hoje em 10 minutos, coloque duas lâmpadas CCT em abajures na sala e no quarto. A luz indireta baixa à noite é ainda mais eficaz biologicamente do que plafons no teto porque atinge menos diretamente a parte superior da retina.

## Configurando no Home Assistant com Adaptive Lighting (passo a passo)

No ecossistema do Home Assistant, o padrão mais maduro e confiável para iluminação circadiana é a integração **Adaptive Lighting** (disponível via HACS). Em vez de escrever dezenas de automações manuais por horário, ela calcula automaticamente a posição exata do sol na sua latitude e longitude durante todo o ano (ajustando sozinha para verão e inverno!).

### Passo 1: Instale o Adaptive Lighting

1. No Home Assistant, abra o **HACS**, busque por **Adaptive Lighting** e instale.
2. Reinicie o Home Assistant.
3. Vá em **Configurações > Dispositivos e Serviços > Adicionar Integração** e procure por **Adaptive Lighting**.

### Passo 2: Crie instâncias separadas por perfil de cômodo

Um erro comum é colocar a casa inteira na mesma instância. Em vez disso, crie grupos por comportamento:

* **Instância "Escritório e Cozinha":** temperatura máxima `5000 K`, mínima `2700 K`, brilho mínimo `35%` (você ainda quer boa visibilidade ao preparar o jantar às 20h).
* **Instância "Sala e Quartos":** temperatura máxima `4500 K`, mínima `2200 K`, brilho mínimo `15%`, com **Modo Sono** configurado para `2000 K` e `5%` de brilho.
* **Instância "Corredor e Banheiro":** integrada a um [sensor de presença ou movimento](/pt/sensor-de-presenca-ou-de-movimento-automacao-de-luz-que-nao-irrita), ligando normal de dia e entrando automaticamente em modo noturno suave depois das 22h30 (excelente também para [automação para idosos com luz noturna antiqueda](/pt/automacao-para-idosos-luz-noturna-lembretes-e-botao-de-ajuda-local)).

### Passo 3: Ajuste as opções que eliminam irritação

Dentro da configuração de cada instância do Adaptive Lighting, marque estas opções essenciais:

* **`take_over_control: true` (Assumir controle manual):** se alguém mudar o brilho ou a cor manualmente pelo dimmer ou app, o Adaptive Lighting detecta a intervenção e **para de sobrescrever** aquela lâmpada até ela ser desligada e ligada de novo.
* **`detect_non_ha_changes: true`:** percebe alterações feitas por botões Zigbee diretos (binding) ou controles físicos.
* **`adapt_only_on_bare_turn_on: false` + `separate_turn_on_commands: true`:** melhora a compatibilidade com lâmpadas Zigbee/Matter que não aceitam brilho e temperatura de cor no mesmo pacote de comando sem piscar.
* **`transition: 45` (segundos):** garante que cada ajuste periódico aconteça tão devagar que o olho humano nunca percebe degraus.

### Passo 4: Automatize o "Modo Sono" (Sleep Mode)

Cada instância do Adaptive Lighting cria um interruptor virtual chamado `switch.adaptive_lighting_sleep_mode_<nome>`. Crie uma automação simples no Home Assistant:

* **Ativar Modo Sono:** quando todos colocam o celular para carregar no quarto, ao apertar o botão de boa noite na cabeceira ou em horário fixo (ex.: 22h30).
* **Desativar Modo Sono:** ao amanhecer (06h30) ou ao desligar o alarme da manhã.

Assim, se alguém acorda às 02h30 e entra no banheiro ou corredor, a luz acende direto em 8% âmbar sem aquele "flash branco" que destrói o sono.

## Exemplo prático de automação de Modo Sono em YAML

```yaml
alias: "Circadiana - Ativar Modo Sono Automatico"
description: "Ativa brilho minimo e luz quente nas areas de descanso a noite"
trigger:
  - platform: time
    at: "22:30:00"
condition: []
action:
  - service: switch.turn_on
    target:
      entity_id:
        - switch.adaptive_lighting_sleep_mode_sala_e_quartos
        - switch.adaptive_lighting_sleep_mode_corredor_e_banheiro
mode: single
```

## O "flash branco" ao acender de noite e como eliminar

Muitas lâmpadas inteligentes guardam na memória o último brilho usado antes de serem desligadas. Se você desligou o banheiro às 15h com 100% branco frio e o sensor acender a lâmpada às 23h, algumas lâmpadas piscam em 100% frio por meio segundo antes de cair para 10% quente.

Para eliminar esse incômodo:

1. **Verifique se sua lâmpada suporta pré-configuração (pre-staging) ou comando `turn_on` com `kelvin` e `brightness_pct` juntos:** lâmpadas Philips Hue, IKEA Tradfri e modelos Zigbee 3.0 mais recentes costumam acender já na cor correta.
2. **Ative `intercept: true` no Adaptive Lighting:** o plugin intercepta o comando `light.turn_on` dentro do Home Assistant e já injeta o brilho e a temperatura corretos no pacote inicial, evitando o clarão.
3. **Para banheiros e corredores críticos:** considere uma fita LED ou luz noturna dedicada embaixo do gabinete/cama dedicada exclusivamente para a madrugada, deixando a luz do teto apenas para o botão manual.

## Cuidados de saúde visual e erros comuns

* **Nunca deixe o escritório escuro demais à tarde por causa da curva automática:** se você trabalha até 19h em dias nublados de inverno, o pôr do sol às 17h30 pode deixar a mesa amarelada cedo demais. Nesse caso, ajuste o `sunset_offset` da instância do escritório (+60 ou +90 minutos) ou vincule a transição ao fim do expediente.
* **Não ignore telas de celular e TV:** de nada adianta a sala ficar em 2200 K se você fica a 25 cm de um celular com brilho no máximo às 23h. Ative o filtro noturno nativo (Night Shift / Luz Noturna) nos celulares e notebooks junto com a luz da casa.
* **Lâmpadas de marcas diferentes no mesmo cômodo:** 2700 K na marca A às vezes parece 3000 K na marca B. Dentro de um mesmo ambiente (como a sala), use sempre o **mesmo modelo de lâmpada** para manter uniformidade visual.

## Perguntas frequentes (FAQ)

### Preciso de lâmpadas Philips Hue caras para fazer iluminação circadiana?

Não. Embora a linha Philips Hue White Ambiance tenha excelente suavidade de dimerização e baixo brilho mínimo, existem lâmpadas Zigbee 3.0 CCT e Matter bem mais acessíveis que funcionam perfeitamente com o Adaptive Lighting no Home Assistant. O mais importante é escolher modelos CCT de boa qualidade com suporte a controle local e CRI >= 80.

### Iluminação circadiana funciona com interruptor dimmer comum de parede?

Com dimmer comum e lâmpada LED comum, você só controla o **brilho**, não a temperatura de cor (exceto em lâmpadas especiais "dim-to-warm", que esquentam a cor conforme reduzem o brilho). As lâmpadas dim-to-warm são inclusive uma ótima alternativa sem automação para abajures e pendentes de sala de jantar, mas não entregam o branco frio de foco durante o dia.

### E se a internet cair, a iluminação circadiana para de funcionar?

Se você usar Home Assistant local com lâmpadas Zigbee ou Matter local, **nada para de funcionar** quando a internet cai. O cálculo da posição do sol é matemático (usa apenas a hora local e as coordenadas da sua casa salvas no servidor) e roda 100% offline.

### Quais cômodos devo priorizar se quiser gastar pouco?

Comece por dois ou três pontos: uma luminária ou lâmpada principal no **escritório** (para foco de dia), um abajur ou plafon na **sala de estar** (onde você passa as duas horas antes de dormir) e a **luz de cabeceira/banheiro do quarto** (para desligar o ritmo à noite e ter luz ultrassuave de madrugada).

## Fontes

* [CDC / NIOSH: The Color of the Light Affects the Circadian Rhythms](https://www.cdc.gov/niosh/work-hour-training-for-nurses/longhours/mod2/20.html) (CDC / NIOSH)
* [Harvard Health Publishing: Blue Light Has a Dark Side](https://www.health.harvard.edu/staying-healthy/blue-light-has-a-dark-side) (Harvard Medical School)
* [Adaptive Lighting for Home Assistant: Official Documentation](https://github.com/basnijholt/adaptive-lighting) (Adaptive Lighting Project)
* [Home Assistant Documentation: Light Integration and Local Control](https://www.home-assistant.io/integrations/light/) (Home Assistant)
