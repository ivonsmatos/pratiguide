# Automações que sobrevivem à queda de energia: o que religar e em que ordem

**Resposta direta:** Quando falta luz na rua e a energia volta às 3h da manhã, uma casa inteligente mal configurada vira um pesadelo: todas as lâmpadas acendem em 100%, o roteador demora mais para subir do que o Home Assistant, sensores ficam "Indisponíveis" e o mini PC fica desligado esperando alguém apertar o botão. Para blindar sua casa local, aplique **quatro ajustes essenciais**: configure o **Power-on Behavior** de todas as lâmpadas/tomadas Zigbee e Matter (lâmpadas em **Off**, geladeira/rede em **On**), coloque **roteador + Home Assistant em um nobreak (UPS)**, ative **Restore on AC Power Loss: Power On** na BIOS do servidor e proteja suas automações contra o estado **`unavailable` / `unknown`** durante os primeiros minutos do religamento.

## O essencial em quatro pontos

1. **Lâmpadas inteligentes precisam voltar APAGADAS (`Off`) após queda de energia:** o padrão de fábrica da maioria das lâmpadas smart é acender em 100% quando a luz volta; mudar o parâmetro **Power-on Behavior** no Zigbee2MQTT/ZHA para `Off` (ou `Previous`) evita acordar a casa inteira de madrugada após uma piscada na rede elétrica.
2. **A ordem de religamento importa (Rede -> Coordenador/Broker -> Home Assistant -> Dispositivos):** um pequeno nobreak (UPS) mantendo modem da operadora, roteador Wi-Fi e o mini PC do Home Assistant ligados por 30 a 60 minutos absorve 95% das piscadas e quedas curtas sem derrubar nada!
3. **O estado `unavailable` dispara automações falsas se você não filtrar:** quando a energia volta, um sensor de porta pode transitar de `unavailable -> closed` ou uma tomada de `unavailable -> off`; usar `not_from: ['unavailable', 'unknown']` nos gatilhos do Home Assistant impede disparos fantasmas no meio da noite.
4. **Simule uma queda real antes de viajar:** desligar o disjuntor de iluminação por 2 minutos em um sábado de manhã (ou testar o nobreak) revela em segundos qualquer lâmpada, interruptor ou automação que se comporta mal na volta da energia.

## O caos clássico da volta de energia (e por que acontece)

Quem monta automações locais com [Home Assistant Server em mini PC](/pt/home-assistant-server-em-mini-pc-instalacao-local-do-zero) e [Lâmpadas inteligentes sem internet](/pt/lampadas-inteligentes-que-funcionam-mesmo-se-a-internet-cair) normalmente só descobre essas falhas na primeira tempestade de verão:

- A luz pisca às 2h40 da madrugada e **todas as 12 lâmpadas smart da casa acendem no máximo** ao mesmo tempo.
- O mini PC fica **desligado** porque a BIOS veio configurada de fábrica para permanecer apagada após falta de energia.
- A automação de "quando a máquina de lavar cair para 0 W, avise que terminou" ou "quando a porta mudar de estado, toque o alarme" dispara **falso positivo** porque o sensor ficou `unavailable` durante a queda e voltou para `off`/`closed`.
- A rede **Zigbee** fica instável porque o coordenador subiu antes dos roteadores Zigbee da parede, ou porque o mini PC perdeu energia no meio de uma escrita do banco de dados.

## O que deve religar, o que fica desligado e em que ordem

| Camada da casa | Comportamento ideal na queda e na volta da luz | Como configurar |
| :--- | :--- | :--- |
| **1. Modem da operadora + Roteador Wi-Fi + Switch** | **Não devem cair em piscadas curtas** (ficam no nobreak!) e são os **primeiros** a subir após queda longa | Ligar no nobreak (UPS) junto com o servidor; a rede local (DHCP) precisa estar de pé antes dos aparelhos Wi-Fi/Ethernet |
| **2. Mini PC do Home Assistant + Coordenador Zigbee** | **Fica no nobreak** com desligamento seguro (NUT) se a bateria baixar de 20%; **religa sozinho** quando a energia estabiliza | BIOS: **Restore on AC Power Loss = Power On**; adicione integração **NUT** para shutdown limpo sem corromper o SSD |
| **3. Lâmpadas inteligentes e fitas LED** | **Voltar DESLIGADAS (`Off`)** após queda de luz (nunca `On` no quarto!) | Zigbee2MQTT / ZHA / Matter: **Power-on behavior = Off** (ou `Previous` apenas em áreas comuns, se preferir) |
| **4. Interruptores e relés de parede (iluminação)** | **Voltar DESLIGADOS (`Off`)** | Parâmetro **Power-on behavior = Off** no dispositivo |
| **5. Tomadas inteligentes de aparelhos críticos (geladeira, aquário, freezer, roteador)** | **Voltar LIGADAS (`On`)** sempre! (Melhor ainda: nem coloque tomada inteligente controlável em geladeira; use apenas monitor passivo ou medidor no quadro) | Se usar tomada com medição de energia em aquário ou nobreak, travar **Power-on behavior = On** |
| **6. Tomadas de conforto / risco (ferro, cafeteira, aquecedor portátil, ar-condicionado)** | **Voltar DESLIGADAS (`Off`)** | Garante que um aquecedor ou cafeteira nunca religue sozinho com a casa vazia |

## Passo a passo: blindando suas automações contra quedas de energia

### Passo 1: Ajuste o Power-on Behavior de CADA dispositivo Zigbee/Matter

Abra o **Zigbee2MQTT** (ou **ZHA**) no Home Assistant, clique em cada lâmpada, interruptor e tomada inteligente e revise o campo **`power_on_behavior`** (ou *StartUpOnOff*):

- **Quartos, sala, cozinha, varanda e fitas LED:** defina explicitamente para **`off`**. (E atenção: se alguém precisar acender uma lâmpada smart usando o interruptor comum da parede, lembre-se de que com `off` você precisa dar 2 cliques no interruptor ou usar interruptor smart dedicado, mais um motivo pelo qual comparamos os dois em [Interruptores ou lâmpadas smart](/pt/interruptores-ou-lampadas-smart-a-decisao-que-muda-custo-e-praticidade)!)
- **Tomadas de aquário, filtro de água ou bomba:** defina explicitamente para **`on`**.
- **Tomadas de aquecedor, ferro ou iluminação decorativa:** defina para **`off`**.

### Passo 2: Coloque a "espinha dorsal" da casa em um pequeno nobreak (UPS)

Você não precisa de um gerador caro para a casa inteira. Como o roteador + ONU da fibra + mini PC do Home Assistant consomem juntos apenas **20 W a 35 W**, um nobreak confiável de 600 VA a 1000 VA (veja como escolher em [Nobreak (UPS) para homelab](/pt/nobreak-ups-para-homelab-como-dimensionar-e-desligar-com-seguranca)) segura toda a inteligência e rede da casa por **30 a 90 minutos**!

Na prática:

- 90% das piscadas e quedas rápidas da concessionária **nem derrubam o Home Assistant nem o Wi-Fi**.
- Se a falta de luz durar horas, o servidor envia uma notificação imediata no celular ("Falta de energia em casa; nobreak em bateria!") e faz o **desligamento limpo do sistema** antes de a bateria acabar, protegendo o SSD.
- Quando a energia retorna, a BIOS ajustada em **Power On** religa o mini PC automaticamente sem intervenção humana.

### Passo 3: Proteja seus gatilhos contra `unavailable` e `unknown`

Este é o ajuste técnico mais valioso nas automações do Home Assistant. Sempre que você criar uma automação baseada em mudança de estado (por exemplo, sensor de porta, botão, tomada ou sensor de energia), **bloqueie transições vindas de `unavailable` ou `unknown`**:

- No editor visual de automações do Home Assistant, no gatilho **Estado (State)**, preencha o campo **De (From)** explicitamente (por exemplo: `De: fechado` -> `Para: aberto`) em vez de deixar o campo "De" em branco!
- Quando precisar aceitar vários estados anteriores, use no YAML `not_from: ['unavailable', 'unknown']`. Assim, quando um sensor volta à vida depois de uma falta de luz, ele **nunca** dispara alarme falso de invasão nem notificação falsa de máquina de lavar!

### Passo 4: Crie uma rotina automática de "Pós-retorno de energia" (com atraso de 3 minutos)

Para dispositivos que eventualmente não suportam `power_on_behavior: off` (como algumas lâmpadas Wi-Fi baratas ou modelos Zigbee bem antigos que insistem em ligar ao voltar a luz), crie uma automação de segurança no Home Assistant:

1. **Gatilho:** o evento `homeassistant` -> `start` (ou a entidade do nobreak voltando de `On Battery` para `Online`).
2. **Atraso de estabilização (`delay`):** espere **2 a 3 minutos** para todos os roteadores Zigbee e dispositivos Wi-Fi reconectarem completamente.
3. **Ações inteligentes de reconciliação:**
   - Se o horário for de madrugada (ou se o [Modo Férias](/pt/modo-ferias-simule-presenca-com-luzes-sons-e-rotinas-variaveis) estiver ligado), apague todas as lâmpadas que acenderam por engano!
   - Reaplique o estado desejado em dispositivos críticos (por exemplo, verifique se o filtro e a luz do [aquário automatizado](/pt/aquario-automatizado-localmente-luz-co2-temperatura-e-alertas) voltaram ao estado correto para aquele horário do dia).
   - Envie uma mensagem discreta no celular confirmando: *"Energia restabelecida e casa estabilizada"*.

### Passo 5: Proteja equipamentos contra picos de retorno (DPS no quadro + espera no compressor)

O momento mais perigoso para eletrônicos não é quando a luz cai, mas o **segundo exato em que a luz volta**, frequentemente acompanhado por surtos de tensão e múltiplas piscadas rápidas.

- Mantenha **DPS (Dispositivo de Proteção contra Surtos)** em dia no [quadro de luz organizado](/pt/quadro-de-luz-organizado-etiquete-disjuntores-e-entenda-o-dr-e-o-dps) e filtro de linha com DPS Classe III nos equipamentos sensíveis.
- Para geladeiras, freezers e ar-condicionado sem proteção interna, evite religamentos instantâneos repetidos (piscadas de 2 segundos) usando protetor com retardo de religamento (3 a 5 minutos) se a sua região sofre com quedas intermitentes frequentes.

## Checklist de teste seguro em casa (faça num sábado de manhã!)

1. Verifique a configuração de `power_on_behavior` de todas as lâmpadas dos quartos e sala.
2. Desligue o disjuntor de iluminação por 30 segundos e religue: **todas as lâmpadas dos quartos permaneceram apagadas?**
3. Tire o nobreak da tomada por 2 minutos: **o roteador e o Home Assistant continuaram respondendo sem cair e o aviso chegou no celular?**
4. Reinicie o Home Assistant pelo menu de Sistema: **alguma automação disparou alarme falso ou mensagem errada durante o boot?** Se disparou, adicione `From` explícito ou `not_from: unavailable`.

## Perguntas frequentes

### Se o meu Home Assistant não tiver nobreak ainda, o que acontece quando falta luz?

O mini PC desliga bruscamente (o que raramente quebra um SSD moderno em uma queda isolada, mas aumenta o risco de corrupção do banco SQLite ao longo de dezenas de quedas). Ative pelo menos **Restore on AC Power Loss: Power On** na BIOS e mantenha **backups automáticos semanais fora do mini PC** enquanto planeja um pequeno nobreak.

### Por que alguns sensores Zigbee demoram a voltar depois de uma queda de energia longa?

Os sensores a bateria (porta, temperatura, vazamento) nunca desligaram durante a falta de luz; quando os **roteadores Zigbee** (interruptores e tomadas na parede) apagam e religam depois, a malha Zigbee leva de **2 a 15 minutos** para refazer as rotas automaticamente. Deixar o coordenador Zigbee ligado no nobreak junto com o mini PC acelera muito essa recuperação.

### Minha lâmpada Wi-Fi antiga não tem opção de "voltar apagada" no aplicativo. Como resolver?

Se ela estiver integrada no Home Assistant, use a **rotina de pós-retorno de energia** (Passo 4) ou uma automação que detecta quando a lâmpada transita de `unavailable -> on` durante a madrugada ou com `Modo Férias` ativo e manda o comando `light.turn_off` automaticamente após 5 segundos!

### Posso ligar o nobreak do homelab em uma tomada inteligente Zigbee para medir o consumo?

Só se a tomada inteligente suportar com folga a potência do nobreak (10 A / 16 A certificados), tiver **`power_on_behavior: on`** travado e **nunca** estiver incluída em grupos de "Desligar Tudo" ou na rotina de Boa Noite! Na dúvida, prefira medir com uma pinça amperimétrica/medidor sem relé (ou garanta proteção de entidade bloqueada no Home Assistant).

### Em uma queda de luz de 10 horas durante viagem, o Home Assistant volta sozinho quando a luz retornar?

Sim! Desde que você tenha configurado: (1) desligamento seguro via NUT quando a bateria do nobreak estiver baixa, (2) nobreak configurado para religar as saídas quando a energia AC retornar, e (3) BIOS do mini PC em **Restore on AC Power Loss: Power On**.

## Fontes consultadas

- [Home Assistant Official Documentation: Automation State Trigger (`not_from`) and Startup Events](https://www.home-assistant.io/docs/automation/trigger/)
- [Zigbee2MQTT Official Documentation: Device Power-on Behavior](https://www.zigbee2mqtt.io/)
- [Home Assistant Official Documentation: Network UPS Tools (NUT) Integration](https://www.home-assistant.io/integrations/nut/)

## Próximo passo

Garanta a proteção elétrica do seu servidor com [Nobreak (UPS) para homelab: como dimensionar e desligar com segurança](/pt/nobreak-ups-para-homelab-como-dimensionar-e-desligar-com-seguranca) e revise as proteções do quadro em [Quadro de luz organizado: etiquete disjuntores e entenda o DR e o DPS](/pt/quadro-de-luz-organizado-etiquete-disjuntores-e-entenda-o-dr-e-o-dps).
