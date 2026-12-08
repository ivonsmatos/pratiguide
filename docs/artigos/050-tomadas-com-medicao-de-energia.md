# Tomadas com medição de energia: descubra o vilão da conta de luz

**Resposta direta:** Uma tomada inteligente com medição de energia (Zigbee ou Wi-Fi local com ESPHome/Tasmota/Shelly) conectada ao Home Assistant mostra em tempo real quantos **Watts (W)** um aparelho consome e quantos **kWh** ele gastou no mês, transformando achismo em número real na conta de luz. Além de revelar vilões silenciosos (como geladeiras velhas com borracha ruim, decodificadores em standby e PCs ligados 24h), ela libera uma das automações mais amadas da casa: **avisar no celular exatamente quando a máquina de lavar ou a lava-louças terminou o ciclo!**

## O essencial em quatro pontos

1. **Nunca ligue aparelhos de alta potência sem conferir a amperagem real da tomada smart:** a maioria das tomadas smart suporta **10 A ou 16 A** (até ~1.270 W em 127 V ou ~3.500 W em 220 V); **nunca** ligue chuveiros elétricos, fornos de embutir ou secadoras acima do limite especificado na etiqueta!
2. **A conta que revela o vilão:** multiplique o consumo mensal em **kWh** pela tarifa da sua conta de luz (geralmente entre R$ 0,75 e R$ 1,10 por kWh no Brasil, já com impostos e bandeira) para saber o custo exato em reais de cada eletrodoméstico.
3. **Medir consumo não serve só para economizar:** monitorar a queda de potência (W) permite transformar eletrodomésticos comuns "burros" (máquina de lavar, lava-louças, cafeteira, impressora 3D) em aparelhos inteligentes que mandam aviso quando terminam!
4. **Atenção ao "corte acidental" na geladeira ou no servidor:** ao usar tomada com medição em equipamentos que **nunca podem desligar** (geladeira, freezer, homelab), desative ou esconda o botão de liga/desliga no painel do Home Assistant (e configure *power-on behavior = ON*) para ninguém apagar a geladeira por engano!

## Quanto custa de verdade deixar um aparelho ligado o mês inteiro?

Muita gente desliga o carregador de celular da tomada achando que vai economizar R$ 50 na conta de luz (quando um carregador moderno ocioso gasta menos de R$ 0,15 por mês!), enquanto ignora um desktop antigo, uma TV de plasma, um frigobar velho ou um aquecedor elétrico que come R$ 80 a R$ 200 por mês em silêncio.

Veja exemplos práticos estimados a uma tarifa média de **R$ 0,90 por kWh**:

| Aparelho monitorado | Consumo típico observado | Consumo mensal estimado | Custo aproximado/mês (a R$ 0,90/kWh) | O que a medição revela na prática |
| :--- | :--- | :--- | :--- | :--- |
| Geladeira moderna Inverter saudável | 25 a 45 kWh/mês | ~35 kWh | ~R$ 31,50 | Se subir repentinamente para 70–90 kWh/mês, denuncia borracha rasgada ou gás baixo! |
| Freezer velho ou geladeira com vedação ruim | 80 a 140 kWh/mês | ~110 kWh | ~R$ 99,00 | Muitas vezes a economia em 18 meses paga uma geladeira nova eficiente |
| Mini PC homelab (Intel N100) 24h | 10 W médios | ~7,2 kWh | ~R$ 6,50 | Custo mínimo para manter automação local e backups 24h |
| PC desktop gamer/antigo ligado 24h parado | 75 W médios | ~54 kWh | ~R$ 48,60 | Mostra na hora por que vale ativar suspensão automática ou migrar para mini PC |
| Aquecedor elétrico portátil (1.500 W, 4h/noite) | 6 kWh/dia | ~180 kWh | ~R$ 162,00 | Um dos maiores sustos silenciosos no inverno |
| TV + Soundbar + Decoder + Console em standby juntos | 18 W a 30 W contínuos | ~18 kWh | ~R$ 16,20 | Mostra o consumo "vampiro" somado da estante da sala |

## Como escolher a tomada com medição certa (sem depender de nuvem)

Para seguir a linha de [Automação sem nuvem: por que sua casa não precisa depender da internet](/pt/automacao-sem-nuvem-por-que-sua-casa-nao-precisa-depender-da-internet), confira quatro requisitos antes de comprar:

1. **Protocolo 100% local:**
   - **Zigbee 3.0 com medição de energia** (como modelos Sonoff S26R2ZB/S60ZB, Aqara Smart Plug, Ikea Inspelning ou modelos Tuya Zigbee 16A/20A validados no Zigbee2MQTT): além de medir, atuam como **excelentes roteadores mesh** fortalecendo seus sensores pela casa!
   - **Wi-Fi 100% local** (como **Shelly Plug** ou tomadas compatíveis com **ESPHome / Tasmota**): ótima precisão de leitura e integração nativa instantânea no Home Assistant.
   - Compare opções compatíveis no [Comparador Zigbee, Thread e Matter](/pt/ferramentas/comparador-zigbee).
2. **Padrão de pinos brasileiro (NBR 14136) e capacidade de corrente:**
   - Confira se é **10 A** (pinos finos 4,0 mm) ou **16 A / 20 A** (pinos grossos 4,8 mm, obrigatório para máquina de lavar com água quente, micro-ondas, airfryer, lava-louças e secador!). **Jamais use adaptador barato para encaixar pino grosso em tomada smart de 10 A!**
3. **Proteção térmica / sobrecarga e memória de estado (*power-on behavior*):**
   - Boas tomadas permitem configurar o retorno pós-queda de energia como **`ON` (ligada)** para geladeiras e servidores, ou **`OFF` (desligada)** para ferros e aquecedores.
4. **Cuidado com modelos Zigbee "tagarelas" (*spammy*):**
   - Algumas tomadas Zigbee genéricas muito baratas enviam relatórios de Watts a cada 1 segundo mesmo sem mudança, entupindo a rede Zigbee se você instalar 10 delas juntas. No Zigbee2MQTT, ajuste o intervalo de relatório (*Reporting*) ou prefira modelos reconhecidos (Ikea Inspelning, Sonoff, Aqara, Shelly).

## Passo a passo: configurando o Painel de Energia no Home Assistant

### Passo 1: Faça um rodízio de 7 dias com apenas 2 tomadas (sem gastar caro!)
Você não precisa comprar 20 tomadas inteligentes para auditar sua casa! Compre **2 tomadas com medição de 16 A/20 A**:
- Deixe a Tomada 1 na **geladeira** por 7 dias (multiplique o kWh de 7 dias por 4,3 para ter o consumo mensal real!).
- Deixe a Tomada 2 rodando 3 a 7 dias em cada suspeito: estante da TV, computador do escritório, máquina de lavar, freezer ou servidor.
- Anote tudo em uma tabela simples. Em um mês, você descobre 100% dos vilões reais da sua fatura gastando quase nada!

### Passo 2: Adicione ao Painel "Energia" nativo do Home Assistant
1. Após parear a tomada no Zigbee2MQTT, ZHA ou Shelly, confirme que aparecem duas entidades principais: **Potência instantânea (`W`)** e **Energia acumulada (`kWh`)**.
2. No Home Assistant, vá em **Configurações > Painéis > Energia > Dispositivos individuais > Adicionar dispositivo**.
3. Selecione a entidade em `kWh` da sua tomada e informe o preço do kWh da sua conta de luz (ou um ajudante numérico fixo, ex.: `0.92`).
4. O Home Assistant passa a gerar gráficos diários, semanais e mensais mostrando exatamente quantos reais cada aparelho custou!

### Passo 3: Calibre se notar diferença (opcional, mas útil)
Se você tiver um wattímetro de bancada ou uma lâmpada incandescente/resistiva de potência conhecida, vale conferir se a leitura da tomada smart está fiel (tomadas boas de fábrica já vêm calibradas com erro abaixo de 2% a 3%, enquanto alguns modelos Tasmota/ESPHome aceitam ajuste fino).

## A automação bônus favorita de toda casa: "A máquina de lavar terminou!"

Mesmo que sua máquina de lavar seja um modelo mecânico de 10 anos atrás, uma tomada com medição de energia torna ela inteligente em 5 minutos:
1. Rode uma lavagem normal e olhe o gráfico de **Potência (W)** da tomada no Home Assistant: você verá que durante o enxágue e centrifugação ela sobe para 300 W–600 W, faz pequenas pausas de molho (~3 W a 5 W por 1 a 2 minutos) e, quando o ciclo **termina de verdade**, fica abaixo de **5 W** continuamente por mais de **5 minutos**.
2. Crie um ajudante (*Helper*) de alternância `maquina_lavar_rodando`:
   - **Gatilho 1 (Iniciou):** quando a potência ficar **acima de 30 W por 2 minutos**, marca `maquina_lavar_rodando = ON`.
   - **Gatilho 2 (Terminou):** quando `maquina_lavar_rodando` estiver `ON` e a potência ficar **abaixo de 5 W por 5 minutos**, marca `OFF` e envia notificação para o celular da família (ou anuncia na caixa de som da sala): *"A máquina de lavar terminou! Hora de estender a roupa."*

Zero roupa esquecida azedando dentro do tambor por 6 horas! A mesma lógica funciona para **lava-louças**, **secadora (respeitando a amperagem!)** e **cafeteira**.

## Cuidados de segurança elétrica que você nunca deve ignorar

- **Respeite a corrente contínua (cargas indutivas e resistivas):** motores de compressores (geladeira, ar-condicionado) têm pico momentâneo na partida, e cargas resistivas (aquecedor, forno, airfryer, secadora) puxam corrente contínua alta que esquenta contatos fracos. Deixe sempre uma **margem de segurança de pelo menos 20%** abaixo do limite da tomada smart (por exemplo, até ~1.500 W em tomada de 16 A em 127 V, ou ~2.800 W em 220 V).
- **Para medir a casa inteira ou o chuveiro/ar-condicionado:** nunca use tomada plug-in! Use um **medidor de energia com pinça amperimétrica (TC / clamp)** instalado dentro do quadro de distribuição por um eletricista qualificado (como **Shelly EM / Pro 3EM**). Ele mede sem cortar nenhum fio de potência!

## Perguntas frequentes

### Se eu colocar uma tomada inteligente na geladeira, corro risco de ela desligar sozinha e estragar minha comida?
Existe risco se você deixar o botão de desligar acessível no painel ou se usar uma tomada de má qualidade que trava. Para monitorar geladeira com segurança: use uma tomada confiável de 16 A, configure o *power-on behavior* para **`ON`**, ative a trava contra desligamento (*Child Lock / Disable Relay* quando disponível no firmware, como em modelos Shelly e ESPHome) e **esconda o botão `switch`** do dashboard do Home Assistant, exibindo apenas o gráfico de Watts e kWh!

### A tomada inteligente gasta muita energia só por ficar plugada medindo?
Não. Uma tomada inteligente Zigbee consome cerca de **0,3 W a 0,6 W** (menos de R$ 0,40 por mês). Mesmo uma tomada Wi-Fi consome em torno de 0,8 W a 1,2 W. O valor é insignificante perto do que ela ajuda a identificar e economizar.

### Como descubro a tarifa exata do kWh na minha conta de luz?
Não olhe apenas o número pequeno da "tarifa TE" sem impostos: o jeito mais fiel ao bolso é pegar o **valor total a pagar da fatura** (descontando taxa fixa de iluminação pública/COSIP e eventuais multas) e **dividir pelo total de kWh consumidos no mês**. Esse número real já inclui TE, TUSD, ICMS, PIS/COFINS e bandeira tarifária!

### Posso usar tomada com medição de energia em um benjamin ou régua?
Evite sempre ligar uma tomada smart em adaptadores "T" (benjamins). Se quiser medir uma estante inteira de eletrônicos leves (TV + console + roteador, somando menos de 400 W), plugue a tomada smart diretamente na parede e ligue um bom filtro de linha com proteção contra surtos nela.

## Fontes consultadas

- Documentação oficial do Home Assistant: Painel de Energia (*Home Energy Management*) e integração de sensores de potência/energia.
- Documentação do Zigbee2MQTT e Shelly sobre tomadas com monitoramento de energia e limites de carga resistiva/indutiva.
- ANEEL: estrutura de composição da tarifa residencial de energia elétrica (kWh) no Brasil.

## Próximo passo

Compare tomadas com medição 100% locais no [Comparador Zigbee, Thread e Matter](/pt/ferramentas/comparador-zigbee) e faça um rodízio de 7 dias na geladeira e nos aparelhos que ficam ligados 24h para descobrir seu consumo real em reais. Em seguida, avalie a automação da porta de entrada sem depender de internet lendo [Fechadura inteligente sem nuvem: segurança, bateria e plano B sem chave](/pt/fechadura-inteligente-sem-nuvem-seguranca-bateria-e-plano-b-sem-chave) e explore [Automação Residencial Local (sem nuvem)](/pt/automacao-residencial-local-sem-nuvem).
