# Automação do portão e da garagem com confirmação de estado aberto/fechado

**Resposta direta:** Automatizar o portão eletrônico só é seguro quando você combina **duas peças separadas**: um **relé de contato seco local (pulso momentâneo de 0,5 a 1 segundo)** ligado na entrada de botoeira da placa do motor (via ESPHome, Shelly 1 ou relé Zigbee local) e um **sensor físico de fim de curso magnético (reed switch ou sensor Zigbee)** confirmando se o portão está realmente **aberto ou fechado**. Acionar o portão às cegas sem saber o estado real corre o risco de abrir a garagem quando você achava que estava fechando!

## O essencial em quatro pontos

1. **Contato seco é obrigatório na placa do motor:** a entrada de botoeira (`BOT` / `GND`) de motores PPA, Garen, Rossi, Peccinin e similares funciona apenas encostando dois fios sem tensão elétrica; injetar 127 V / 220 V de um interruptor comum ali queima a placa do motor na hora!
2. **Sem sensor de estado, automação de portão é perigosa:** como o motor recebe apenas um pulso "alterna" (abre/para/fecha), o Home Assistant só sabe se a garagem ficou aberta se existir um sensor físico real no batente.
3. **Sensor cabeado de fim de curso (reed switch blindado) vence pilha em portão externo:** portões de metal sob sol e chuva enfraquecem sinal sem fio e gastam pilhas; ligar um **sensor magnético de aço com fio** direto no mesmo ESP32/Shelly do motor entrega resposta 100% instantânea e zero troca de pilha!
4. **Nunca automatize o fechamento cego sem fotocélula de segurança:** antes de criar qualquer rotina de fechamento remoto ou automático, garanta que o motor tem **sensor antiesmagamento (barreira infravermelha/fotocélula)** funcionando perfeitamente para não fechar o portão em cima de um carro, criança ou pet.

## Por que o portão automático exige cuidado extra na automação local

Quase todo mundo que começa na automação residencial (seguindo [Automação sem nuvem: por que sua casa não precisa depender da internet](/pt/automacao-sem-nuvem-por-que-sua-casa-nao-precisa-depender-da-internet)) já passou pela dúvida clássica no meio da noite ou a cinco quilômetros de casa: *"Será que eu fechei o portão da garagem?"*.

A automação local resolve essa ansiedade para sempre, mas precisa de critério. Diferentemente de uma lâmpada, um portão basculante ou deslizante pesa dezenas de quilos, protege o acesso físico à sua casa e envolve segurança de pessoas e veículos. Por isso, soluções baratas baseadas em nuvem proprietária (onde um comando atrasado ou falha de servidor pode disparar o pulso fora de hora) devem ser evitadas em favor de hardware 100% local e auditable no Home Assistant.

## Comparativo: melhores opções locais para automatizar portão no Brasil

| Solução de hardware local | Protocolo | Entrada para sensor de estado integrado? | Segurança e confiabilidade | Melhor cenário |
| :--- | :--- | :--- | :--- | :--- |
| **Placa ESP32 / ESP8266 + Relé contato seco + Reed Switch blindado (ESPHome)** | Wi-Fi local nativo no Home Assistant | **Sim!** Aceita 1 ou até 2 sensores (totalmente fechado + totalmente aberto) no mesmo chip | Altíssima (você programa o pulso de 500 ms e a trava de segurança no próprio chip) | Melhor custo-benefício e solução mais robusta para quem gosta de montar no ESPHome |
| **Shelly 1 Gen3 / Plus 1 + Shelly Plus Add-On (ou sensor Zigbee)** | Wi-Fi local (sem nuvem) ou Bluetooth | Sim (via Add-On com reed switch cabeado, ou combinado com sensor Zigbee) | Excelente (relé de contato seco real de fábrica + timer de auto-desligamento em 0,5s) | Quem quer hardware pronto, compacto, certificado e fácil de instalar dentro da caixa do motor |
| **Módulo Relé Contato Seco Zigbee (Inching mode) + Sensor Magnético Zigbee** | Zigbee local (ZHA / Zigbee2MQTT) | Sensor separado Zigbee (ou modelos de garagem Zigbee que já trazem sensor de fio de 5 m!) | Muito boa, desde que o sinal Zigbee chegue firme até o motor na garagem | Quem já tem rede Zigbee forte perto da garagem |
| **OpenGarage / Ratgdo** | Wi-Fi local / ESPHome / MQTT | Sim (sensor ultrassônico ou leitura direta do barramento do motor) | Excelente (Ratgdo lê estado real de motores compatíveis) | Excelente para motores compatíveis com barramento digital ou garagens cobertas |

Se você estiver avaliando se o sinal Zigbee ou Wi-Fi chega melhor até a caixa do motor no portão da rua, consulte o [Comparador de protocolos Zigbee, Thread e Matter](/pt/ferramentas/comparador-zigbee).

## Checklist técnico obrigatório antes de abrir a caixa do motor

- **Desligue o disjuntor do motor do portão** antes de encostar em qualquer borne da placa eletrônica!
- **Identifique os bornes da botoeira no manual da sua central** (ex.: `BOT` e `GND` nas centrais PPA, Garen, Rossi, Peccinin, Intelbras). Teste antes com um pedacinho de fio encostando rapidamente os dois terminais por meio segundo: se o portão abrir/fechar, você achou os bornes certos!
- **Confirme se o relé é realmente CONTATO SECO (dry contact):** use um multímetro na saída do relé inteligente para ter 100% de certeza de que **não sai tensão (0 V)** nos terminais `COM` e `NO` quando o relé aciona! Ligar relé com fase saindo na entrada `BOT` queima a central eletrônica do portão na hora.
- **Verifique a alimentação do módulo inteligente:** algumas centrais de portão fornecem saída auxiliar **12 V DC** na própria placa (ótimo para alimentar Shelly 1 configurado em 12 V DC ou regulador para ESP32); caso contrário, use uma fonte 5 V ou 12 V dedicada ligada na tomada protegida dentro da caixa do motor.
- **Confirme o funcionamento da fotocélula (barreira infravermelha):** teste passando o pé ou uma caixa na frente do sensor enquanto o portão fecha para garantir que ele reverte imediatamente.

## Como montar a confirmação de estado (o segredo da entidade `cover` perfeita)

O erro clássico é usar apenas um botão genérico "Acionar Portão" no Home Assistant. Em vez disso, combine o relé de pulso + o sensor magnético em uma entidade **`Template Cover`** (ou nativa do ESPHome `template cover`):

1. **Sensor magnético blindado de piso/portão (reed switch metálico com fio):** fixe a parte com fio no batente/estrutura fixa (perto da caixa do motor) e o ímã forte na folha móvel do portão, de modo que eles fiquem alinhados a menos de 1 cm quando o portão estiver **100% fechado**.
2. **Estado claro e inequívoco:**
   - Sensor fechado (`closed`) = **Portão Fechado**.
   - Sensor aberto (`open`) = **Portão Aberto**.
   - Opcional avançado: adicione um **segundo reed switch** no batente de abertura máxima para saber exatamente quatro estados (`Fechado`, `Abrindo`, `Aberto`, `Fechando`)!
3. **Trava inteligente nos comandos:**
   - Se você mandar o comando **`Fechar Portão`**, a lógica verifica primeiro o sensor: se já estiver **Fechado**, **não dispara o pulso** (impedindo de abrir o portão por engano!).
   - Se você mandar **`Abrir Portão`** e já estiver **Aberto**, também ignora o pulso.
4. **Proteção contra clique acidental na tela do celular:** no painel do Home Assistant, configure a ação de toque no cartão da garagem com **diálogo de confirmação** (`confirmation: text: "Confirmar acionamento do portão?"`) para nunca abrir o portão da rua sem querer com o celular no bolso!

## Quatro automações locais que trazem segurança real (sem riscos)

- **Alerta de portão esquecido aberto:** se o sensor ficar em estado `Aberto` por mais de **10 minutos** (ou 3 minutos após as 22h!), o Home Assistant envia notificação crítica no celular com uma **foto instantânea da câmera da garagem** (integrada via [Câmeras locais com gravação em NAS: privacidade dentro de casa](/pt/cameras-locais-com-gravacao-em-nas-privacidade-dentro-de-casa)) e botão de ação para fechar com segurança visual!
- **Checagem automática da rotina "Boa Noite":** quando você ativa o modo dormir à noite, o sistema verifica se o portão da garagem está fechado; se estiver aberto, dispara alerta sonoro na sala antes de você deitar.
- **Iluminação automática da garagem à noite:** se já passou do pôr do sol e o sensor do portão mudar para `Aberto`, acende automaticamente a luz da garagem e do corredor de entrada por 5 minutos e apaga sozinha depois.
- **Registro de histórico de aberturas:** mesmo quando alguém abre o portão usando o controle remoto tradicional (RF 433 MHz) dentro do carro, o sensor magnético registra no histórico do Home Assistant o horário exato em que o portão abriu e fechou!

## O que NUNCA fazer na automação de portão

- **Nunca abra o portão automaticamente só por GPS do celular sem confirmação:** atrasos ou saltos de GPS podem achar que você saiu e voltou de madrugada e abrir sua garagem às 3h da manhã! Se quiser facilidade chegando de carro, use **Android Auto / Apple CarPlay** com toque intencional no painel do carro, ou um controle remoto físico tradicional.
- **Nunca faça fechamento automático cego após X minutos sem fotocélula funcional:** se alguém deixou o porta-malas do carro aberto debaixo do portão basculante, fechar automaticamente sem barreira infravermelha amassa o carro ou machuca alguém.
- **Nunca desative o controle remoto físico original:** a automação entra na entrada `BOT` em paralelo com os controles RF e a botoeira de parede. Se o Home Assistant ou o Wi-Fi estiver em manutenção, sua família continua abrindo e fechando o portão normalmente.

## Perguntas frequentes

### Se faltar energia e a luz voltar, o relé inteligente pode abrir meu portão sozinho?

Só se você deixar mal configurado! É **obrigatório** configurar o comportamento após queda de energia (**Power-On Default / Restore Mode**) do relé de contato seco para **`ALWAYS_OFF` (sempre desligado ao ligar)** e configurar o **auto-off (inching)** em **0,5 a 1 segundo**. Teste desligando e religando o disjuntor do motor duas vezes depois de instalar para provar que o portão permanece imóvel quando a energia volta!

### Sensor magnético de porta Zigbee comum (de plástico) aguenta ficar no portão externo?

Sensores plásticos internos sofrem com chuva, sol forte e interferência de portões de ferro grosso. Se for usar um sensor sem fio no portão externo, coloque o corpo eletrônico dentro de uma caixinha estanque (IP65) ao lado do motor (ou dentro da própria caixa plástica do motor) e solde/puxe apenas um par de fios até um **sensor magnético blindado metálico** fixado no trilho do portão.

### Funciona em portão deslizante (de correr), basculante (sobe/desce) e pivotante (duas folhas)?

Sim! Todos os três tipos de automatizadores brasileiros usam o mesmo princípio na central eletrônica: uma entrada de **botoeira (contato seco)** que recebe um pulso curto de meio segundo. Apenas o posicionamento físico do sensor magnético muda conforme o movimento da folha do portão.

### Posso abrir o portão para um entregador quando estou fora de casa?

Pode, desde que você combine o acionamento com uma **câmera local ou campainha com vídeo** (como vimos em [Campainha com vídeo local: veja quem tocou sem mandar imagem para a nuvem](/pt/campainha-com-video-local-veja-quem-tocou-sem-mandar-imagem-para-a)) para enxergar exatamente quem está ali e acompanhar o portão fechando completamente até o sensor confirmar **`Fechado`**.

## Fontes consultadas

- Home Assistant Official Documentation: Template Cover Integration (https://www.home-assistant.io/integrations/cover.template/)
- ESPHome Official Documentation: Template Cover and GPIO Switch (Inching Pulse) (https://esphome.io/components/cover/template.html)
- Shelly Official Knowledge Base: Shelly 1 Dry Contact Garage Door Setup (https://kb.shelly.cloud/)

## Próximo passo

Revise a arquitetura offline segura em [Automação sem nuvem: por que sua casa não precisa depender da internet](/pt/automacao-sem-nuvem-por-que-sua-casa-nao-precisa-depender-da-internet), combine a abertura da garagem com conferência visual em [Câmeras locais com gravação em NAS: privacidade dentro de casa](/pt/cameras-locais-com-gravacao-em-nas-privacidade-dentro-de-casa) e escolha o melhor protocolo sem fio no [Comparador de protocolos Zigbee, Thread e Matter](/pt/ferramentas/comparador-zigbee). Para proteger a casa também quando todos saem em viagem, siga para [Modo férias: simule presença com luzes, sons e rotinas variáveis](/pt/modo-ferias-simule-presenca-com-luzes-sons-e-rotinas-variaveis) ou explore [Automação Residencial Local (sem nuvem)](/pt/automacao-residencial-local-sem-nuvem).
