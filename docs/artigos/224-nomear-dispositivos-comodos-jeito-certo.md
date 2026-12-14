# Nomear dispositivos e cômodos do jeito certo desde o primeiro dia

**Resposta direta:** Uma convenção de nomes clara e consistente no Home Assistant e no Zigbee2MQTT evita que você quebre automações, dashboards e comandos de voz quando a casa passar de 10 para 80 dispositivos. Use nomes amigáveis curtos em português para a interface (`Luz Mesa Jantar`), mas padronize os `entity_id` em inglês ou português sem acentos seguindo o formato `dominio.comodo_funcao_detalhe` (como `light.sala_mesa_jantar` ou `binary_sensor.banheiro_social_porta`) desde o primeiro dispositivo pareado.

---

## Pontos-chave

1. Separe o nome amigável (o que aparece no dashboard e nos comandos de voz) do `entity_id` técnico (usado em automações, YAML e scripts).
2. Adote uma ordem fixa do mais amplo para o mais específico (`comodo_objeto_detalhe`) para que o autocompletar do Home Assistant agrupe instantaneamente tudo o que pertence ao mesmo ambiente.
3. Evite colocar marca, modelo ou número genérico (`tomada_tuya_1`, `sensor_aqara_03`) no `entity_id`, pois quando o hardware queimar você vai querer trocar o aparelho sem reescrever cinco automações.
4. Defina Áreas (cômodos) e Etiquetas (Labels) corretamente desde o começo para comandar grupos inteiros sem depender de listas manuais de entidades.

---

## Por que todo iniciante se arrepende dos nomes no terceiro mês

No primeiro fim de semana com o [Home Assistant](/pt/home-assistant-para-iniciantes-instalacao-e-primeiros-dispositivos), tudo parece fácil: você pareia uma lâmpada chamada `Lâmpada 1`, uma tomada chamada `Tomada Smart` e um sensor chamado `Sensor Movimento`. Com cinco aparelhos, você lembra de cabeça o que é cada um.

Seis meses depois, a casa tem 45 dispositivos Zigbee, 15 sensores de porta, 8 tomadas com medição de energia e 3 painéis. De repente, você abre o editor de automações e encontra:

- `switch.0x00158d0004a1b2c3`
- `light.lampada_2`
- `binary_sensor.lumi_sensor_motion_aq2_occupancy`
- `sensor.tuya_temp_3_temperature`

Ninguém sabe qual sensor está no corredor e qual está na lavanderia. Se uma tomada queima e você substitui por outra marca, todas as automações que apontavam para `switch.tomada_sonoff_cafe` quebram. E se você usa assistente de voz, falar *"acender luz sala 1"* vira uma loteria.

Gastar 15 minutos definindo sua convenção de nomes hoje economiza horas de retrabalho no futuro.

---

## A regra de ouro: dois nomes, duas funções diferentes

No Home Assistant, cada entidade possui dois identificadores distintos. Entender essa separação resolve quase toda a confusão:

1. **Nome amigável (`friendly_name`):** é o texto bonito que aparece para a família no [dashboard da casa](/pt/dashboard-da-casa-no-tablet-painel-simples-para-a-familia-inteira-usar) e que os assistentes de voz entendem. Pode ter acentos, maiúsculas e ser bem natural: `Luz da Mesa`, `Porta da Varanda`, `Ar-Condicionado Suíte`.
2. **ID da entidade (`entity_id`):** é o código interno usado pelas automações, gráficos e backups. Deve ser **minúsculo, sem acentos, sem espaços e com sublinhado (`_`)**: `light.sala_mesa_jantar`, `binary_sensor.varanda_porta`, `climate.suite_ar_condicionado`.

Quando você mantém o `entity_id` limpo e focado na **função na casa** (e não na marca do aparelho), trocar um relé quebrado de uma marca por outra leva 2 minutos: você pareia o novo dispositivo, dá exatamente o mesmo `entity_id` antigo e **todas as suas automações voltam a funcionar sem editar uma única linha**.

---

## O padrão `comodo_objeto_detalhe` na prática

A estrutura que melhor escala de 5 até 300 dispositivos coloca sempre o **cômodo primeiro**. Veja por que isso é tão bom: quando você digita `cozinha_` no editor de automações ou na busca rápida (`c` no Home Assistant), aparecem todas as luzes, tomadas, sensores e persianas da cozinha juntas em ordem alfabética.

| Domínio | Padrão recomendado (`entity_id`) | Nome amigável (interface) | Evite fazer assim |
| :--- | :--- | :--- | :--- |
| **Iluminação** | `light.sala_teto_principal` | Luz Principal (Sala) | `light.lampada_yeelight_1` |
| **Iluminação** | `light.escritorio_mesa_fita` | Fita LED da Mesa | `light.led_rgb_2` |
| **Tomada / Relé** | `switch.cozinha_cafeteira` | Cafeteira | `switch.sonoff_s26_04` |
| **Sensor de porta** | `binary_sensor.entrada_porta_principal` | Porta de Entrada | `binary_sensor.aqara_door_1` |
| **Presença / Movimento** | `binary_sensor.banheiro_social_presenca` | Presença Banheiro Social | `binary_sensor.pir_02` |
| **Clima / Temp.** | `sensor.quarto_casal_temperatura` | Temperatura Quarto Casal | `sensor.th01_battery_temp` |
| **Cortina / Persiana** | `cover.sala_cortina_varanda` | Cortina da Varanda | `cover.motor_zigbee_a` |
| **Botão / Cena** | `event.quarto_hospedes_botao_cabeceira` | Botão Cabeceira Hóspedes | `sensor.wireless_switch_3` |

### Onde guardar o nome do cômodo sem ficar repetitivo no dashboard?

Dentro do cartão de cada cômodo no dashboard (por exemplo, na aba "Cozinha"), não precisa repetir "Luz Principal da Cozinha", "Fita LED da Cozinha", "Cafeteira da Cozinha". Você pode deixar o nome amigável mais curto (como `Teto`, `Bancada`, `Cafeteira`) e vincular o dispositivo à **Área `Cozinha`**. O Home Assistant já associa automaticamente a Área ao dispositivo, mantendo o `entity_id` completo (`light.cozinha_teto`, `light.cozinha_bancada`, `switch.cozinha_cafeteira`) para que você nunca confunda dois "Teto" diferentes nas automações.

---

## Padronize os nomes dos cômodos (Áreas) antes de parear

Escolha um nome curto, único e sem ambiguidade para cada ambiente da casa e nunca misture sinônimos (`quarto_1` em um lugar, `suite` em outro, `quarto_casal` em outro). Um mapa simples resolve:

- `entrada` (hall / porta principal)
- `sala` (sala de estar/jantar, ou separe `sala_estar` e `sala_jantar`)
- `cozinha`
- `lavanderia`
- `escritorio`
- `corredor`
- `banheiro_social` e `banheiro_suite`
- `quarto_casal` (ou `suite`)
- `quarto_hospedes` (ou o nome do morador, mas nome funcional costuma envelhecer melhor)
- `varanda` / `quintal` / `garagem`

Se você usa o **Zigbee2MQTT**, renomeie o dispositivo **já no momento do pareamento** seguindo o mesmo padrão (ex.: `cozinha_teto`, `banheiro_social_presenca`) e marque a opção **"Update Home Assistant entity ID"**. Assim, o Zigbee2MQTT e o Home Assistant ficam espelhados automaticamente, inclusive para sensores secundários como bateria (`sensor.banheiro_social_presenca_battery`) e qualidade de sinal (`_linkquality`).

---

## Como nomear automações, scripts e ajudantes (Helpers)

Com o tempo, a lista de automações cresce mais rápido do que a de dispositivos. Se você der nomes soltos como *"Acender luz quando entra"* e *"Desligar tudo"*, em três meses sua tela de automações vira um labirinto.

Use um prefixo curto por **área ou categoria** no título de cada automação:

- `[Iluminação] Banheiro Social - Ligar com presença`
- `[Iluminação] Escritório - Cena foco ao entrar em reunião`
- `[Clima] Quarto Casal - Desligar ar se janela abrir`
- `[Segurança] Casa - Alerta de vazamento de água na lavanderia`
- `[Modo] Casa - Lembrete de Modo Visitas ativo há 48h`

E para **Ajudantes (`input_boolean`, `input_number`, `timer`)**, use prefixos claros de papel:
- `input_boolean.modo_visitas`
- `input_boolean.modo_ferias`
- `input_boolean.escritorio_em_reuniao`
- `timer.banheiro_social_luz`

Além dos nomes, aproveite as **Categorias** e **Etiquetas (Labels)** nativas do Home Assistant (por exemplo, etiqueta `critico`, `bateria`, `energia` ou `modo_visitas`) para filtrar dezenas de automações com um clique.

---

## Dica especial para comandos de voz (Assist, Alexa ou Google)

Se você expõe entidades para comando de voz, evite nomes que soam parecidos ou genéricos demais:

- **Ruim:** `Luz 1`, `Luz 2`, `Luz Sala 1`, `Luz Sala 2`.
- **Bom:** `Luz da Sala`, `Abajur`, `Luz da Mesa`, `Fita da TV`.

Além disso, **exponha para voz apenas o que realmente faz sentido falar**. Não exponha 60 sensores de temperatura, indicadores de bateria, LEDs de status de roteador ou tomadas de equipamentos críticos (como o nobreak do homelab ou a geladeira), para evitar que um comando mal interpretado desligue o servidor ou a geladeira por acidente.

---

## Como reorganizar uma casa já bagunçada sem quebrar tudo

Se você já tem 40 dispositivos com nomes caóticos, não tente renomear tudo em uma noite só. Faça em ciclos seguros:

1. **Faça um backup completo primeiro** seguindo o fluxo de [backup do Home Assistant](/pt/backup-do-home-assistant-restaure-toda-a-automacao-em-um-pc-novo).
2. **Padronize um cômodo por vez** (comece pelo menor, como o banheiro social ou o [escritório em casa](/pt/automacao-do-escritorio-em-casa-luz-presenca-e-foco-sem-distracoes)).
3. **Renomeie o dispositivo no Zigbee2MQTT ou na integração** atualizando o `entity_id`.
4. **Procure referências antigas nas automações e dashboards:** abra o arquivo `automations.yaml` ou use a busca de entidades no painel de Ferramentas de Desenvolvedor para confirmar que nenhuma automação ficou apontando para o nome velho.
5. **Teste fisicamente o cômodo** (interruptor, sensor e dashboard) antes de passar para o próximo ambiente.

---

## Checklist rápido ao parear qualquer dispositivo novo

Antes de fechar a janela depois de adicionar um novo sensor ou interruptor:

- [ ] Definir a **Área** correta (cômodo).
- [ ] Renomear o dispositivo no padrão `comodo_objeto_detalhe` (sem marca/modelo no ID).
- [ ] Conferir se o `entity_id` ficou sem acentos e sem números aleatórios.
- [ ] Colocar um **nome amigável** curto e natural para a família e visitas.
- [ ] Marcar etiqueta (`Label`) se aplicável (ex.: `bateria`, `critico`, `energia`).
- [ ] Decidir se essa entidade deve ou não ser exposta para assistente de voz.

---

## Perguntas frequentes

### Devo usar português ou inglês nos `entity_id`?
Use o idioma que for mais natural para você e para quem eventualmente ajudar na manutenção. Em casas brasileiras, `comodo_funcao` em **português sem acentos** (`light.cozinha_bancada`, `binary_sensor.varanda_porta`) é muito mais rápido de ler e digitar do que traduzir cômodos como "lavanderia" ou "copa" para o inglês. O importante é ser 100% consistente.

### Colocar a marca do aparelho ajuda na hora da manutenção?
Não no `entity_id`. O Home Assistant já guarda automaticamente o fabricante, o modelo, a versão de firmware e o endereço IEEE dentro dos atributos do dispositivo. Deixar a marca fora do `entity_id` garante que você possa trocar uma lâmpada ou tomada defeituosa por outra marca sem quebrar nenhuma automação.

### E quando um mesmo cômodo tem dois sensores ou duas luminárias iguais?
Use um detalhe espacial que nunca muda de lugar: `quarto_casal_abajur_esquerdo` e `quarto_casal_abajur_direito`, ou `sala_janela_norte` e `sala_janela_varanda`. Evite `_1` e `_2` sempre que existir uma referência física óbvia.

---

## Conclusão prática

Nomear bem dispositivos e cômodos é o tipo de organização invisível que só mostra seu valor meses depois: suas automações ficam legíveis como frases, trocar um aparelho quebrado não derruba nada e toda a casa continua fácil de manter mesmo com dezenas de sensores. Crie hoje sua lista fixa de cômodos e aplique o padrão `comodo_objeto_detalhe` a partir do próximo dispositivo.
