# Automação de Natal e festas: luzes e tomadas com agenda e segurança

**Resposta direta:** Automatizar pisca-piscas, árvore de Natal, presépio e luzes externas no Home Assistant usando tomadas inteligentes locais elimina o trabalho de abaixar atrás do sofá toda noite, reduz o risco de superaquecimento por esquecer luzes ligadas de madrugada e controla o gasto extra na conta de luz. Basta usar tomadas certificadas (com folga de potência e proteção IP adequada para área externa), agendar o acendimento automático pelo pôr do sol e o desligamento fixo na madrugada, e criar um botão único de "Modo Festas" para desligar tudo com um toque.

---

## Pontos-chave

1. **Segurança elétrica vem antes da decoração:** nunca ligue vários extensores e benjamins (T) em cascata atrás da árvore; prefira um único filtro de linha de boa qualidade ligado em uma tomada inteligente certificada (10A/16A) e verifique se os fios de pisca-piscas antigos não estão ressecados ou desencapados.
2. **Use o pôr do sol (Sun) em vez de horário fixo:** no Brasil, o pôr do sol muda bastante entre novembro e janeiro conforme a região; acionar as luzes no `pôr do sol - 15 minutos` e desligar automaticamente às `23h30` (ou quando o último morador sai) evita desperdício.
3. **Na área externa (varanda, jardim e fachada), use apenas tomadas/relés protegidos contra chuva (IP44/IP65)** ou deixe a tomada smart abrigada dentro de casa/caixa estanque passando apenas o cabo vedado para fora.
4. **Dê nomes fáceis e reaproveite as tomadas depois das festas:** crie um ajudante `Modo Natal` ou um grupo `light.luzes_natal` no Home Assistant; em janeiro, você desativa a automação com um clique e reaproveita as tomadas em ventiladores, cafeteira ou medição de energia!

---

## Por que automatizar a iluminação de festas é mais do que comodidade

Todo dezembro a cena se repete: você monta a árvore de Natal e a guirlanda com carinho, mas a tomada fica escondida atrás do rack ou do sofá. Nos primeiros três dias você liga e desliga certinho; na segunda semana, ou esquece a árvore ligada a madrugada inteira (desperdiçando energia e aquecendo fontes baratas sem necessidade), ou nem liga mais porque dá preguiça de se abaixar.

Com **2 ou 3 tomadas inteligentes locais** (Zigbee ou Wi-Fi local no [Home Assistant](/pt/home-assistant-para-iniciantes-instalacao-e-primeiros-dispositivos)), toda a decoração acende sozinha quando escurece, apaga quando a casa dorme ou quando todos saem, e ainda mostra exatamente quanto a decoração custou na conta de luz do mês!

---

## Regras de segurança elétrica que evitam sustos no Natal

Luzes de Natal baratas são campeãs de pequenos curtos-circuitos domésticos quando usadas de forma descuidada. Antes de plugar qualquer coisa na tomada inteligente:

1. **Inspecione os pisca-piscas guardados do ano passado:** procure fios rachados, emendas com fita isolante solta ou fontes aquecendo demais. Se um conjunto de LED barato estiver falhando ou cheirando quente, **descarte e substitua** (um cordão de LED novo custa menos de R$ 30 e consome menos de 5 W).
2. **Elimine o "benjamin" (adaptador T) empilhado:** substitua por um **filtro de linha com proteção contra surtos e disjuntor/fusível** ligado na tomada smart.
3. **Respeite a potência da tomada inteligente:** pisca-piscas de LED modernos gastam pouquíssimo (3 W a 15 W cada), então um conjunto inteiro com árvore + guirlanda + cascata raramente passa de 50 W (folga gigantesca para tomadas de 10A / 1.270 W em 127 V ou 2.200 W em 220 V). Já se você usa **refletores halógenos antigos ou mangueiras incandescentes**, some os watts totais e deixe pelo menos 40% de margem de segurança.
4. **Proteção contra chuva na área externa:** nunca deixe uma tomada inteligente comum de interior pendurada na varanda onde bate chuva de vento. Ou instale o relé/tomada **dentro de casa** (ou dentro de uma caixa de passagem estanque IP65), ou use uma **tomada externa com proteção IP44/IP65** certificada.
5. **Confira o DR no quadro de luz:** em decorações externas, o disjuntor diferencial residual (DR) protege contra choque elétrico caso a chuva molhe algum fio no jardim.

---

## 4 automações simples para Natal, Ano Novo e festas em casa

### 1. Acendimento pelo pôr do sol + desligamento na madrugada
- **Ligar:** gatilho `Sol > Pôr do sol (offset -00:15:00)` + condição `Alguém em casa` (ou `Modo Férias` ativo para simular presença!).
- **Desligar:** gatilho `Horário 23:30` (ou `01:30` nos dias 24, 25 e 31 de dezembro!) **OU** `Último morador saiu de casa` (com `Modo Visitas` desligado).

### 2. Botão físico "Acender Natal" na sala (zero celular para visitas)
Coloque um pequeno botão Zigbee na mesa de centro ou aparelhagem da sala:
- **1 clique:** alterna todas as luzes de Natal juntas (`group.luzes_natal`).
- **Clique duplo:** aciona a cena **"Noite de Natal / Festa"** (reduz a luz principal do teto para 25%, acende a árvore, a cascata da varanda e o abajur quente).

### 3. Proteção extra contra sobrecarga (com tomada medidora)
Se você usa [tomadas com medição de energia](/pt/tomadas-com-medicao-de-energia-descubra-o-vilao-da-conta-de-luz):
- Crie um alerta de segurança: se a potência medida da árvore (que normalmente gasta 12 W) saltar repentinamente acima de 80 W ou se a temperatura interna do relé passar de 65 °C, o Home Assistant **desliga a tomada automaticamente** e envia alerta urgente no seu celular.
- De brinde, no fim de dezembro você olha no Painel de Energia exatamente quantos kWh e quantos reais a decoração inteira consumiu no mês!

### 4. Integração com o Modo Férias nas viagens de fim de ano
Vai viajar entre o Natal e o Ano Novo? Não deixe as luzes externas acesas 24h (isso avisa para a rua inteira que ninguém está em casa!). Conecte a tomada da varanda/árvore ao seu [Modo Férias](/pt/modo-ferias-simule-presenca-com-luzes-sons-e-rotinas-variaveis) para acender no pôr do sol e apagar em horário variável entre 22h15 e 23h40.

---

## Dica prática: o que fazer com as tomadas em janeiro

Não deixe tomadas inteligentes guardadas na caixa de enfeites de Natal por 11 meses! Em janeiro:
1. Desative apenas a automação `[Festas] Luzes de Natal` (não precisa apagar a automação; no próximo dezembro basta ligá-la novamente!).
2. Use o mesmo par de tomadas o resto do ano para cortar [consumo fantasma em stand-by](/pt/consumo-fantasma-desligue-stand-by-automaticamente-e-meca-a-economia) no escritório ou controlar abajures, ventiladores e cafeteira.

---

## Perguntas frequentes

### Pisca-pisca com controle de 8 funções volta no modo "pisca rápido maluco" toda vez que a tomada liga?
Sim, a maioria dos pisca-piscas baratos com caixinha de botão não tem memória de estado e volta sempre para o modo 1 (combinação frenética) quando a energia retorna. Para evitar isso, compre cordões de **LED luz fixa (branco quente)** ou modelos que especificam **"com memória de função"** na caixa: ficam muito mais elegantes e funcionam perfeitamente com tomadas inteligentes!

### Quanto custa deixar uma árvore de Natal com LEDs ligada 6 horas por noite durante 30 dias?
Um conjunto moderno com 300 LEDs consome cerca de **10 W a 15 W**. Ligado 6 horas por noite por 30 dias (180 horas), consome apenas **1,8 a 2,7 kWh no mês inteiro**: cerca de **R$ 1,80 a R$ 2,50** na conta de luz! O ganho maior da automação nesse caso é segurança contra esquecimento e praticidade diária.

### Posso usar tomadas Wi-Fi simples se eu ainda não tenho Home Assistant?
Pode sim! Mesmo uma tomada Wi-Fi certificada com agendamento local ou timer simples já resolve o liga/desliga automático. Se um dia você migrar para o Home Assistant, escolher modelos com suporte local (Zigbee, Matter ou Tasmota/ESPHome) garante que as mesmas tomadas continuem funcionando sem nuvem.

---

## Próximo passo prático

Antes de montar a decoração da próxima festa ou Natal, separe um bom filtro de linha, verifique o estado dos fios dos pisca-piscas e plugue o conjunto em uma tomada inteligente local agendada pelo pôr do sol até as 23h30. Em 5 minutos, sua casa fica iluminada toda noite sem nenhum esforço e com muito mais segurança.
