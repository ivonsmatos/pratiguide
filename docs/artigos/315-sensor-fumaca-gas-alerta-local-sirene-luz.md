# Sensor de fumaça e de gás com alerta local: sirene, luz e notificação

**Resposta direta:** Um sistema confiável de alerta contra fumaça e vazamento de gás na casa inteligente sempre começa por um detector certificado com sirene própria embutida (85 dB+ funcionando de forma independente mesmo sem energia, Wi-Fi ou servidor), somado à integração local via Zigbee no Home Assistant para multiplicar o aviso: acender todas as luzes da casa em 100%, acionar sirenes secundárias nos quartos, cortar ventilação se necessário e enviar notificação crítica imediata no celular dos moradores.

Automação residencial de conforto (acender corredor ou fechar cortina) pode falhar uma vez sem consequência grave. Já segurança de vida contra fumaça, monóxido de carbono (CO) e vazamento de gás (GLP de botijão ou gás natural encanado) exige uma regra inegociável: **o detector físico precisa salvar vidas sozinho, mesmo se o Home Assistant, o roteador e a energia da rua caírem ao mesmo tempo**. A automação local entra como segunda camada poderosa para garantir que você acorde em outro cômodo ou seja avisado imediatamente se estiver fora de casa.

## Pontos-chave

1. **Independência física primeiro:** nunca use um sensor "burro" que depende do Home Assistant para tocar a sirene. O próprio detector no teto ou na parede deve ter sirene interna alta (85 dB+) e certificação de segurança (como EN 14604 para fumaça).
2. **Altura certa muda tudo:** fumaça sobe (instale no teto); gás GLP de botijão é mais pesado que o ar e acumula perto do chão (instale a 20–30 cm do piso); gás natural encanado (GN) é mais leve que o ar e sobe (instale perto do teto).
3. **Combine três estímulos na automação local:** som (sirene própria + sirene nos quartos), luz (acender 100% das luzes dos caminhos de saída) e notificação crítica no celular (que fura o modo Não Perturbe).
4. **Teste mensal e validade do sensor:** detectores de fumaça e gás têm vida útil finita (geralmente 5 a 10 anos); teste o botão de teste uma vez por trimestre e anote a data de validade.

## Onde instalar cada tipo de detector (sem errar a física dos gases)

Instalar um detector de gás GLP no teto da cozinha é praticamente igual a não ter detector nenhum, porque o gás de botijão desce e se acumula rente ao piso antes de alcançar o teto.

| Tipo de detector | Onde instalar | Onde NÃO instalar |
| --- | --- | --- |
| Fumaça (fotoelétrico) | Teto de corredores, sala, quartos e área técnica/homelab | Em cima do fogão ou porta do banheiro (vapor gera falso alarme) |
| Gás GLP (botijão P13/P45) | Parede da cozinha/lavanderia, a **20 a 30 cm do chão** e 1 a 3 m do fogão | No teto, atrás de móveis fechados ou em cima da chama |
| Gás Natural (encanado GN) | Parede alta, a **20 a 30 cm abaixo do teto**, 1 a 3 m do fogão/aquecedor | Perto do chão ou dentro de armário fechado |
| Monóxido de carbono (CO) | Altura dos olhos (1,5 m) próximo a aquecedores a gás de passagem | Colado em janelas com vento forte constante |

## Escolhendo detectores compatíveis com automação 100% local

Para manter a resposta rápida mesmo sem internet (princípio da [automação sem nuvem](/pt/automacao-sem-nuvem-por-que-sua-casa-nao-precisa-depender-da-internet)), priorize detectores Zigbee 3.0 bem suportados no [Zigbee2MQTT ou ZHA](/pt/zigbee2mqtt-ou-zha-qual-integracao-zigbee-escolher-no-home-assistant):

- **Detectores de fumaça Zigbee (ex.: Heiman HS1SA, Aqara Smoke Detector, Frient):** funcionam a bateria (duração de 2 a 5 anos), possuem sirene interna de 85 dB e reportam estado de fumaça, bateria e falha de autoteste ao Home Assistant.
- **Detectores de gás combustível Zigbee (ex.: Heiman HS1CG, Tuya Zigbee certificado):** por usarem sensor químico aquecido, ligam direto na tomada (110/220 V), possuem sirene própria e avisam imediatamente ao detectar concentração perigosa de GLP ou gás natural.
- **Atenção ao sinal Zigbee:** posicione um repetidor de tomada próximo à cozinha/lavanderia e garanta um bom [coordenador Zigbee](/pt/coordenador-zigbee-como-escolher-e-posicionar-para-a-rede-nao-falhar) para que o alerta chegue ao servidor sem falhas.

## A automação de resposta local em 3 camadas no Home Assistant

Quando qualquer detector mudar para `detectado`, dispare uma automação única e clara:

1. **Camada visual (evacuação segura):** acende **todas as luzes** dos quartos, corredores e sala em 100% de brilho branco neutro (e pisca a luz externa da entrada se houver) para facilitar enxergar saídas mesmo com fumaça ou no escuro da madrugada.
2. **Camada sonora (acordar toda a casa):** aciona sirenes Zigbee extras no corredor dos quartos ou caixas de som locais tocando aviso claro ("Atenção: fumaça detectada na cozinha" ou "Vazamento de gás detectado").
3. **Camada remota (fora de casa):** envia **notificação crítica** no aplicativo do Home Assistant para todos os celulares da família (no iOS com `push.sound.critical: 1`, no Android com `ttl: 0` e `priority: high` em canal de alarme) informando exatamente qual cômodo disparou.

**Atenção crucial sobre gás e eletricidade:** em caso de alerta de **vazamento de gás**, **NÃO crie automação para ligar ou desligar interruptores, relés ou exaustores dentro da cozinha**! Um relé comutando em ambiente saturado de gás pode gerar faísca. Para gás, acenda luzes apenas fora da cozinha (ou use notificação sonora/celular) e, ao chegar ao local, feche o registro do gás e abra janelas sem acender interruptores.

## Testes periódicos e manutenção sem falsos alarmes

Um detector esquecido com bateria morta dá uma falsa sensação de segurança pior do que não ter nada:

- **Alerta de bateria baixa no Home Assistant:** crie uma regra avisando quando qualquer sensor de segurança cair abaixo de 25% de bateria ou ficar `indisponível` por mais de 12 horas.
- **Teste trimestral real:** aperte o botão `TEST` do detector (avise a família antes pelo barulho alto!) e confirme que a sirene física tocou E que a notificação chegou nos celulares.
- **Limpeza leve anual:** aspire suavemente com bocal escova ao redor das entradas de ar do detector de fumaça para remover poeira e teias de aranha que causam disparos falsos.

Essa camada de segurança residencial complementa perfeitamente o [sensor de vazamento de água](/pt/sensor-de-vazamento-de-agua-automacao-barata-que-evita-prejuizo-grande) e as primeiras rotinas de [do zero ao útil em um fim de semana](/pt/do-zero-ao-util-em-um-fim-de-semana-5-automacoes-locais-para-comecar).

## Perguntas frequentes

### Se a energia elétrica acabar, o detector de fumaça e o de gás continuam funcionando?

O detector de fumaça a bateria continua operando e tocando a sirene interna de 85 dB normalmente sem energia elétrica. Já a maioria dos detectores de gás combustível é ligada na tomada (devido ao consumo do elemento sensor); se o seu servidor Home Assistant e roteador estiverem em um nobreak, você continua recebendo alertas dos sensores a bateria mesmo durante quedas de luz.

### Posso instalar um detector de fumaça logo acima do fogão da cozinha?

Não é recomendado. Vapor de panelas, fritura e forno quente disparam falsos alarmes constantes em detectores de fumaça fotoelétricos, levando a família a desligar o aparelho por irritação. Instale o detector de fumaça no corredor ou sala adjacente à cozinha, e na cozinha instale um detector de **gás** (ou detector térmico específico para cozinhas).

### Uma válvula solenoide automática para cortar o gás vale a pena em casa?

Válvulas de corte automático de gás só devem ser usadas se forem equipamentos certificados especificamente para gás combustível (à prova de explosão) e instalados por técnico habilitado seguindo normas da ABNT. Nunca adapte válvulas de água comuns nem atuadores improvisados em tubulação de gás.
