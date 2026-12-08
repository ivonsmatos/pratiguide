# Modo férias: simule presença com luzes, sons e rotinas variáveis

**Resposta direta:** Um bom modo férias no Home Assistant nunca acende e apaga luzes no mesmo minuto exato todos os dias, porque horários rígidos denunciam casa vazia em 48 horas. A forma eficaz é criar um botão booleano `Modo Férias` que dispara **janelas de horário aleatórias** (baseadas no pôr do sol), reproduz o histórico real dos últimos 7 dias (com a integração **Presence Simulation**), alterna cômodos internos visíveis da rua (sala, cozinha, quarto), abre e fecha cortinas e aciona brevemente rádio ou TV em horários naturais, tudo rodando 100% local sem nuvem.

## O essencial em quatro pontos

1. **Aleatoriedade vence horários fixos:** acender a luz da sala exatamente às 19h00 e apagar às 22h30 todo dia revela automação para quem observa a rua; atrasos randômicos de 10 a 45 minutos e variação de duração tornam o padrão natural.
2. **Simulação baseada no seu histórico real é o melhor truque:** o componente **Presence Simulation** no Home Assistant lê os registros reais da semana anterior no banco local e repete os mesmos acionamentos de luzes e cortinas de forma orgânica.
3. **Menos é mais nos cômodos certos:** priorize 3 ou 4 pontos estratégicos visíveis pela fachada (sala de estar, cozinha, corredor/quarto e persiana frontal) e evite acender luz externa de garagem às 3h da manhã ou deixar tudo aceso a noite inteira.
4. **Modo férias também protege contra vazamentos e desperdício:** aproveite a mesma chave booleana para ativar alertas críticos de [sensor de vazamento de água](/pt/sensor-de-vazamento-de-agua-automacao-barata-que-evita-prejuizo-grande), [sensores de porta e janela](/pt/sensor-de-porta-e-janela-7-automacoes-uteis-alem-do-alarme) e desligar aparelhos esquecidos em standby.

## Por que o modo férias barato de aplicativo na nuvem costuma falhar

Quem começa a montar a casa seguindo [Automação sem nuvem: por que sua casa não precisa depender da internet](/pt/automacao-sem-nuvem-por-que-sua-casa-nao-precisa-depender-da-internet) e [Home Assistant para iniciantes](/pt/home-assistant-para-iniciantes-instalacao-e-primeiros-dispositivos) logo percebe por que o "modo ausência" genérico de tomadas Wi-Fi baratas deixa a desejar:

- **Horário robótico previsível:** ligar exatamente às 18h30 e desligar às 23h00 todos os dias entrega imediatamente que ninguém está em casa.
- **Dependência da internet:** se o roteador ou a nuvem da marca travarem no segundo dia de viagem, a casa fica completamente apagada (ou acesa 24 horas seguidas) até você voltar.
- **Luzes sem coerência de movimento:** acender simultaneamente sala, quarto, banheiro e varanda não parece uma pessoa circulando; parece um temporizador mal configurado.

Rodando localmente em Zigbee, Matter ou Thread no Home Assistant (com um pequeno nobreak se possível), o modo férias continua funcionando mesmo se a internet da rua cair durante uma tempestade.

## O que simular para parecer uma rotina humana real

| Elemento da casa | Como simular de forma convincente | O que evitar |
| :--- | :--- | :--- |
| **Luzes internas (sala, cozinha, quarto)** | Ligar próximo ao pôr do sol (com variação de -15 a +30 min), alternar entre sala/cozinha à noite e acender o quarto brevemente antes de dormir (22h15 a 23h40) | Acender todos os cômodos ao mesmo tempo ou deixar a luz da sala acesa até 4h da madrugada |
| **Cortinas e persianas automatizadas** | Abrir pela manhã entre 7h15 e 8h30 e fechar no fim da tarde entre 17h30 e 18h40, como detalhamos em [cortinas e persianas automatizadas](/pt/cortinas-e-persianas-automatizadas-motores-trilhos-e-integracao-local) | Manter cortinas 100% fechadas por 10 dias seguidos (sinal clássico de casa vazia) |
| **Som ambiente (rádio, TV ou caixinha local)** | Ligar um rádio de notícias ou TV em volume baixo/médio na sala por 40 a 90 minutos no começo da noite (entre 19h e 21h30) | Volume alto demais incomodando vizinhos ou som tocando de madrugada |
| **Luz externa / jardim** | Seguir o padrão normal do pôr do sol até cerca de 22h30 ou acionar apenas por sensor de movimento à noite | Deixar luz externa acesa durante o dia inteiro (avisa imediatamente que ninguém desligou) |
| **Sensores de segurança e água** | Ativar modo armado nos sensores de abertura, câmeras locais e detector de vazamento com aviso imediato no celular | Depender apenas de simulação de luz sem receber alerta real caso uma porta ou janela abra |

## Passo a passo: montando o Modo Férias completo no Home Assistant

### Passo 1: Crie o ajudante (Helper) `Modo Férias`

No Home Assistant, vá em **Configurações > Dispositivos e Serviços > Ajudantes (Helpers) > Criar Ajudante > Alternar (Toggle)** e dê o nome `Modo Férias` (`input_boolean.modo_ferias`). Coloque esse botão em destaque no seu painel principal e, se quiser, condicione-o para poder ser ligado manualmente no dia da viagem (melhor do que acionar automaticamente apenas por GPS, evitando falsos disparos quando o celular fica sem bateria).

### Passo 2: Escolha entre duas estratégias locais no Home Assistant

Você pode usar a abordagem **nativa com atraso aleatório** (zero instalações extras) ou a integração **Presence Simulation** (via HACS, ideal para casas com vários pontos de luz):

- **Opção A (100% nativa, simples e à prova de falhas):** crie 3 automações separadas condicionadas a `input_boolean.modo_ferias == on`:
  1. **Anoitecer na sala:** gatilho `sun.sun` (pôr do sol), ação de espera aleatória `{{ range(5, 35) | random }}` minutos, liga a luz principal ou abajur da sala e, opcionalmente, liga a TV/rádio por `{{ range(45, 95) | random }}` minutos.
  2. **Movimento na cozinha:** gatilho às `19:45`, atraso aleatório de `{{ range(0, 40) | random }}` minutos, liga a luz da cozinha por `{{ range(15, 35) | random }}` minutos e desliga em seguida.
  3. **Hora de dormir (transição sala -> quarto):** gatilho às `22:00`, atraso aleatório de `{{ range(10, 55) | random }}` minutos, desliga a sala, espera 2 minutos, liga o abajur do quarto por `{{ range(15, 35) | random }}` minutos e apaga tudo para a noite.
- **Opção B (Presence Simulation via HACS):** depois de instalar a integração, informe um grupo de luzes e cortinas (`group.simulacao_ferias`) e configure o parâmetro `delta: 7` (7 dias). Quando `Modo Férias` for ativado, o Home Assistant consulta o próprio histórico SQLite/Recorder de 7 dias atrás e reproduz os horários reais em que sua família acendeu e apagou cada ponto, com opção de aplicar variação aleatória (`random: 600` segundos) para não repetir exatamente igual na segunda semana.

### Passo 3: Adicione um toque de áudio discreto (sem incomodar vizinhos)

Se você tiver uma caixinha de som compatível com controle local (Sonos, ESPHome media player, Chromecast/Google Nest em rede local ou uma TV controlada via infravermelho local como mostramos em [ar-condicionado e controles infravermelhos locais](/pt/ar-condicionado-antigo-no-home-assistant-com-infravermelho-local)), adicione uma rotina curta no início da noite:

- Volume travado entre **25% e 35%** (audível perto da porta ou janela, mas incapaz de incomodar o vizinho).
- Reprodução de uma estação de rádio falada ou TV ligada por 40 a 80 minutos entre 19h e 21h30, desligando sempre antes das 22h.

### Passo 4: Vincule as rotinas de segurança e economia ao mesmo botão

Quando `Modo Férias` estiver ligado, adicione uma automação de **entrada em modo viagem** que executa automaticamente:

- Desliga tomadas inteligentes não essenciais (cafeteira, ferro, aquecedores, TV em standby e luminárias esquecidas), mantendo ligados apenas geladeira, roteador, homelab e aquário.
- Ativa notificações críticas (alta prioridade no celular) para qualquer abertura nos [sensores de porta e janela](/pt/sensor-de-porta-e-janela-7-automacoes-uteis-alem-do-alarme), movimento interno ou detecção no [sensor de vazamento de água](/pt/sensor-de-vazamento-de-agua-automacao-barata-que-evita-prejuizo-grande).
- Envia um resumo noturno rápido pelo aplicativo do Home Assistant (via [acesso remoto seguro com Tailscale](/pt/acesso-remoto-seguro-ao-homelab-vpn-tailscale-e-o-que-evitar-expor) ou notificação push) confirmando que as portas continuam fechadas e as luzes apagaram.

### Passo 5: Teste 2 noites antes de viajar

Nunca ligue um modo férias inédito no aeroporto. Ative o botão duas noites antes da viagem enquanto ainda está em casa (ou observe pelo histórico do Home Assistant) para verificar:

- Se nenhuma lâmpada ficou presa acesa após meia-noite por erro de condição.
- Se as persianas não batem em móveis ou plantas perto da janela.
- Se o botão de desativar (`Modo Férias: OFF`) interrompe imediatamente qualquer rotina em andamento quando você destrancar a porta no retorno.

## Cuidados físicos que a automação não substitui

Automação residencial é uma camada extra de dissuasão, nunca a única linha de defesa. Antes de fechar a porta de casa para viajar, combine a tecnologia com cuidados básicos que evitam sinais óbvios de ausência:

- **Correspondência e entregas:** peça a um vizinho ou familiar de confiança para recolher cartas, panfletos e jornais acumulados na caixa de correio ou debaixo do portão, e pause assinaturas/entregas recorrentes.
- **Silêncio nas redes sociais:** de nada adianta simular presença em casa se você postar fotos em tempo real na praia com perfil aberto; veja como evitar esse erro em [Redes sociais sem oversharing](/pt/redes-sociais-sem-oversharing-localizacao-rotina-e-fotos-de-criancas).
- **Registro geral de água e gás:** se não houver irrigação automática nem moradores entrando, fechar o registro da máquina de lavar e o registro do gás evita danos caríssimos durante a viagem.
- **Acesso físico para alguém de confiança:** combine uma pessoa próxima com chave reserva para atender qualquer alerta real de sensor ou queda de energia prolongada.

## Perguntas frequentes

### Preciso usar lâmpadas inteligentes ou interruptores inteligentes para o modo férias?

Os dois funcionam muito bem, mas **interruptores inteligentes Zigbee ou relés embutidos** têm uma vantagem clara: funcionam no dia a dia para qualquer morador sem perder controle quando alguém aperta a parede, como comparamos em [Interruptores ou lâmpadas smart: a decisão que muda custo e praticidade](/pt/interruptores-ou-lampadas-smart-a-decisao-que-muda-custo-e-praticidade). Para abajures de sala e quarto, uma tomada inteligente Zigbee ou lâmpada local já resolve em 5 minutos.

### O modo férias aumenta muito a conta de energia elétrica?

Quase nada. Três lâmpadas LED de 9 W acesas em média 3 horas por noite consomem juntas apenas `0,081 kWh` por dia, o que representa cerca de **R$ 2 a R$ 3 por mês** na tarifa residencial brasileira (muito menos do que o desperdício de aparelhos em standby que o próprio modo férias pode desligar).

### O Presence Simulation funciona se eu nunca tiver deixado o Home Assistant ligado por 7 dias antes?

Ele precisa de dados no banco de histórico (`recorder`) para reproduzir o padrão anterior. Por padrão, o Home Assistant guarda 10 dias de histórico local; portanto, se o sistema já roda há pelo menos uma semana com seus interruptores conectados, já há dados suficientes. Se você acabou de instalar o sistema na véspera da viagem, use a Opção A (automações nativas com atraso aleatório).

### E se a energia elétrica da rua cair e voltar no meio da viagem?

Configure o comportamento pós-queda (**Power-on behavior**) das suas lâmpadas e interruptores Zigbee/Matter no Zigbee2MQTT ou ZHA como **Off** (desligado ao retornar energia) em vez de **On**. Caso contrário, uma piscada de luz às 10h da manhã acenderá todas as lâmpadas da casa em plena luz do dia até a próxima rotina noturna.

### Devo deixar o modo férias ligar sozinho quando meu celular sai de casa?

Para viagens, é mais seguro usar um botão manual (`input_boolean.modo_ferias`) ou exigir mais de 24 horas sem ninguém em casa. Acionar simulação de presença só porque você foi ao mercado à noite gera confusão com quem ficou em casa ou com visitas eventuais.

## Fontes consultadas

- [Home Assistant Official Documentation: Input Boolean, Sun Trigger and Delay Templates](https://www.home-assistant.io/docs/automation/trigger/)
- [Home Assistant Community / HACS: Presence Simulation Integration](https://github.com/slashback100/presence_simulation)
- [Zigbee2MQTT Official Documentation: Power-on Behavior Configuration](https://www.zigbee2mqtt.io/)

## Próximo passo

Confira quais sensores e interruptores locais funcionam sem nuvem no nosso [Comparador de Dispositivos Zigbee](/pt/ferramentas/comparador-zigbee) e combine seu modo férias com [Câmeras locais com gravação no NAS: privacidade dentro de casa](/pt/cameras-locais-com-gravacao-no-nas-privacidade-dentro-de-casa) para checar alertas reais sem mensalidade.
