# Pet sozinho em casa: câmera local, dispenser e alertas de latido e calor

**Resposta direta:** Cuidar de cães e gatos que passam algumas horas sozinhos em casa usando automação local no Home Assistant evita estresse térmico, atraso na ração e incômodo com vizinhos: sem expor o interior da sua casa em câmeras de nuvem baratas. A combinação mais útil e segura reúne: uma câmera local RTSP bloqueada de acessar a internet (com áudio para detectar latidos prolongados), sensor Zigbee de temperatura que aciona ventilador ou ar-condicionado se o cômodo esquentar, bebedouro monitorado e, se necessário, comedouro automático com confirmação de acionamento e bateria de reserva.

---

## Pontos-chave

1. **Priorize conforto térmico acima de tudo:** um sensor Zigbee de temperatura na sala onde o pet fica pode ligar o ventilador ou o ar-condicionado automaticamente (via controle IR local) quando o ambiente passa de 27 °C ou 28 °C em tardes de calor forte.
2. **Câmera local sem nuvem protege sua privacidade:** use câmeras com protocolo **RTSP/ONVIF** integradas ao Home Assistant/Frigate em rede IoT sem acesso externo, visualizando seu pet pelo celular via VPN privada (Tailscale) sem mandar vídeo da sua sala para servidores de terceiros.
3. **Comedouro automático precisa de redundância física:** escolha modelos com **bateria de reserva (pilhas)** e **horário salvo na memória interna do aparelho** (funcionando mesmo se a internet ou o Home Assistant caírem), usando o Home Assistant apenas para monitorar e confirmar que a porção saiu.
4. **Cuidado com áudio bidirecional e lasers automáticos:** falar pela câmera pode confundir ou aumentar a ansiedade de separação de alguns cães; observe sempre a reação do seu pet antes de usar voz remota.

---

## O que realmente faz diferença para o bem-estar do pet (e o que é só gadget)

O mercado está cheio de aparelhos "pet smart" caros que dependem de aplicativos fechados na nuvem e param de funcionar no dia em que o fabricante desliga o servidor. No dia a dia real, quatro recursos simples, locais e confiáveis entregam 95% da tranquilidade:

| Necessidade do pet | Solução local recomendada | Benefício real no dia a dia |
| :--- | :--- | :--- |
| **Conforto térmico (calor forte)** | Sensor Zigbee de temperatura + controle IR local no [ar-condicionado](/pt/ar-condicionado-antigo-no-home-assistant-com-infravermelho-local) ou tomada smart no ventilador | Impede que o cachorro/gato passe sufoco em ondas de calor de 35 °C enquanto você está no trabalho |
| **Ver como o pet está (com privacidade)** | [Câmera local RTSP/ONVIF](/pt/cameras-locais-com-gravacao-em-nas-privacidade-dentro-de-casa) bloqueada da internet + acesso via Home Assistant / VPN | Confirma se comeu, bebeu água e está tranquilo sem expor a sala em servidores desconhecidos |
| **Alerta de latido ou choro prolongado** | Detecção de som/áudio no Frigate ou sensor sonoro local + notificação no celular | Avisa você se o cão está latindo sem parar por mais de 5 minutos (evitando reclamação de condomínio ou identificando mal-estar) |
| **Alimentação e água regulares** | Comedouro com memória interna + pilhas reserva + tomada medidora na fonte de água | Garante horário regular mesmo em trânsito atrasado e avisa se a bomba da fonte de água parou ou secou |

---

## 1. Climatização automática para dias de calor (a automação que salva vidas)

Cães braquicefálicos (pug, buldogue, shih-tzu), pets idosos e gatos peludos sofrem muito com o calor em apartamentos fechados à tarde.

**Automação simples e segura no [Home Assistant](/pt/home-assistant-para-iniciantes-instalacao-e-primeiros-dispositivos):**
- **Gatilho:** `sensor.sala_temperatura` acima de **27,5 °C** por 10 minutos (entre 11h e 18h).
- **Condição:** `input_boolean.pet_em_casa == on` (ou ninguém em casa durante a semana).
- **Ação:** liga o ventilador da sala (ou liga o ar-condicionado em **25 °C modo Cool** via IR local) e envia notificação discreta no seu celular: *"Sala atingiu 27,8 °C: ar-condicionado ligado para o pet."*
- **Desligamento:** desliga quando a temperatura cair para 24 °C (ou às 18h30).

---

## 2. Câmera local e alerta inteligente de latidos

Para acompanhar seu pet sem depender de assinaturas mensais de câmeras em nuvem:
- Posicione uma câmera fixa com **RTSP** apontando para a área da caminha, potes de água e porta (longe do alcance de mordidas e com cabo 100% protegido em canaleta!).
- Bloqueie o acesso dessa câmera à internet no roteador (apenas rede local / VLAN IoT).
- Se você roda **Frigate NVR** no seu homelab, pode habilitar a detecção de áudio (`bark` / latido) para enviar um aviso no seu celular **apenas quando detectar latidos repetidos por mais de 3 a 5 minutos** (ignorando um latido isolado quando passa o carteiro).
- **Dica de comportamento:** se o cão ficar agitado quando ouve sua voz saindo da câmera sem ver você, **não use o microfone da câmera**. Em muitos casos, tocar uma playlist suave de música ambiente ou som contínuo de rádio/TV em volume baixo acalma muito mais do que falar pelo alto-falante.

---

## 3. Comedouro automático e fonte de água sem risco de falha

### Comedouro automático (dispenser)
Nunca dependa de um dispenser que só funciona se o Wi-Fi estiver online! Escolha modelos que tenham:
1. **Programação salva localmente na memória do aparelho** (e, se possível, integração local Zigbee ou LocalTuya/ESPHome).
2. **Compartimento de pilhas de reserva** caso acabe a luz enquanto você está fora.
3. **Trava firme na tampa** (cães e gatos espertos aprendem rápido a derrubar o dispenser para abrir o reservatório!).
4. **Dica de monitoramento:** coloque um sensor de vibração ou uma [tomada com medição de energia](/pt/tomadas-com-medicao-de-energia-descubra-o-vilao-da-conta-de-luz) no dispenser (se não estiver só na pilha) ou aponte a câmera local para o pote de ração para confirmar visualmente que a comida caiu certinho.

### Fonte de água elétrica (para gatos e cães)
Fontes elétricas incentivam gatos a beber mais água, mas têm um ponto fraco: quando a água seca ou pelos entopem a bombinha, ela gira a seco, esquenta e queima.
- **Solução dupla:** deixe sempre **uma tigela comum de cerâmica/inox extra** cheia de água como backup físico (nunca dependa 100% de uma fonte elétrica!).
- Com uma tomada medidora de energia (ou sensor de vazamento/nível), você percebe pela queda de consumo (ou alerta) se a bomba travou.

---

## 4. Luz de fim de tarde para não deixar o pet no escuro

Se você sai de manhã e volta depois das 19h no inverno, a casa escurece por volta das 17h30. Uma automação simples ligada ao pôr do sol acende um **abajur suave na sala (30% de brilho)** quando ninguém chegou em casa ainda, garantindo conforto visual para o animal até você abrir a porta.

---

## Segurança física: 4 cuidados obrigatórios antes de sair

1. **Cabos 100% fora do alcance de dentes e garras:** use canaletas rígidas em cabos de câmeras, fontes de água e ventiladores.
2. **Portas e janelas teladas + trava de segurança:** nunca deixe janela basculante aberta sem proteção se houver gatos em casa (risco grave de ficarem presos no vão).
3. **Sem automação de cortina/aspirador perto de pets assustados:** teste primeiro com você em casa se o aspirador robô ou o motor da cortina não apavora o animal (e nunca rode aspirador robô sozinho com filhotes ou cães que podem fazer sujeira no chão!).
4. **Regra de ouro:** automação ajuda no conforto durante o expediente normal, mas **nunca substitui passeios, atenção humana nem um cuidador/pet sitter em viagens de vários dias**.

---

## Perguntas frequentes

### O sensor de presença da casa vai disparar o alarme por causa do meu cachorro ou gato?
Sim, se for um sensor comum sem ajuste! Para casas com pets, instale sensores de movimento (PIR) com **função Pet Immune** (ou aponte o sensor um pouco mais alto, acima da altura do animal), ou baseie seu alarme principal em **sensores magnéticos de abertura em portas e janelas** (que o pet nunca aciona andando pela sala!).

### Vale a pena comprar coleira rastreadora ou AirTag para pets dentro de casa?
Para dentro de casa, não é necessário; já para cães com histórico de fuga pelo portão, uma tag (AirTag / SmartTag) presa firme na coleira ajuda como reforço complementar (junto com plaquinha gravada com telefone e microchip).

### Posso deixar o ar-condicionado ligado sozinho para o pet?
Sim, desde que o aparelho esteja com manutenção em dia, sem vazamento de água e configurado em temperatura amena (24 °C a 26 °C) com desligamento programado e monitoramento de temperatura por um sensor independente no cômodo (para avisar você se o ar não ligou ou desligou por queda de energia).

---

## Próximo passo prático

Comece esta semana com o básico que mais protege seu pet: coloque **1 sensor Zigbee de temperatura** na sala onde ele passa o dia para monitorar o calor real da tarde e configure o **acendimento suave de um abajur no pôr do sol** se você ainda não chegou. Com o ambiente monitorado, adicione a câmera local RTSP quando quiser acompanhar com total privacidade.
