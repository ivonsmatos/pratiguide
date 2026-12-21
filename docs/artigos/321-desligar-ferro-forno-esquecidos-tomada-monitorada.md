# Desligar ferro e forno esquecidos: segurança com tomada monitorada

**Resposta direta:** Para evitar o risco de deixar ferro de passar, cafeteira ou forno elétrico ligados ao sair de casa, use uma tomada inteligente local (Zigbee ou Wi-Fi local com relé dimensionado para 16 A ou 20 A) com medição de potência integrada ao Home Assistant. A automação monitora os watts consumidos, envia alerta crítico se o aparelho passar de um limite seguro de tempo (por exemplo, 45 minutos para ferro) e corta a energia automaticamente quando ninguém está em casa.

O maior erro nessa automação é comprar tomadas baratas de 10 A sem certificação e ligar nelas eletrodomésticos resistivos que puxam 1.500 W a 2.200 W. Além de derreter o relé interno, uma tomada que depende de nuvem pode falhar justamente quando a internet cai. Com o dimensionamento correto e lógica 100% local, você ganha uma camada extra real de tranquilidade.

## Pontos-chave

1. **Respeite a corrente máxima (Amperes):** em 127 V, um ferro de 1.500 W puxa cerca de 11,8 A; use sempre tomada ou módulo relé certificado para **16 A ou 20 A** com folga térmica.
2. **Nunca use em aparelhos acima da especificação:** fornos de embutir de 3.000 W+ ou chuveiros exigem contatora dedicada no quadro elétrico, nunca tomada plug-in comum.
3. **Automatize por tempo + ausência:** combine um temporizador máximo de uso contínuo com a condição de saída de casa para evitar desligar o ferro enquanto você ainda está passando roupa.
4. **Prefira protocolo local sem nuvem:** Zigbee ou ESPHome/Tasmota garantem que o desligamento automático funcione mesmo sem internet.

## Dimensionamento elétrico: o que pode e o que não pode na tomada inteligente

Antes de configurar a regra no Home Assistant (baseado nos princípios de [automação sem nuvem](/pt/automacao-sem-nuvem-por-que-sua-casa-nao-precisa-depender-da-internet)), confira a potência na etiqueta do aparelho e divida pela tensão da sua rede (127 V ou 220 V):

| Eletrodoméstico | Potência típica | Corrente em 127 V | Corrente em 220 V | Módulo seguro |
| --- | --- | --- | --- | --- |
| Ferro de passar roupa | 1.200 a 1.800 W | 9,5 a 14,2 A | 5,5 a 8,2 A | Tomada 16 A ou 20 A (pino 20 A) |
| Cafeteira elétrica | 600 a 1.000 W | 4,7 a 7,9 A | 2,7 a 4,5 A | Tomada 16 A com medidor |
| Forno elétrico de bancada | 1.500 a 2.000 W | 11,8 a 15,7 A | 6,8 a 9,1 A | Tomada 20 A (verifique pino grosso) |
| Airfryer / grill potente | 1.500 a 2.200 W | 11,8 a 17,3 A | 6,8 a 10,0 A | Tomada 20 A ou módulo relé 20 A |

Se a rede Zigbee da sua área de serviço ou cozinha tem sinal fraco, revise o posicionamento dos roteadores no [Planejador de Malha Zigbee](/pt/planejador-malha-zigbee) e compare modelos confiáveis no [Comparador Zigbee](/pt/ferramentas/comparador-zigbee).

## Passo a passo da automação no Home Assistant

### 1. Verifique o consumo em repouso vs ligado
Ligue o ferro ou forno na tomada monitorada e observe a entidade de potência (`sensor.tomada_ferro_power`). Em geral, acima de **50 W** significa resistência ativa; abaixo de **5 W** indica desligado ou stand-by.

### 2. Crie um temporizador de segurança (ex.: 45 minutos)
No Home Assistant, vá em **Configurações > Automações e cenas > Criar automação**:
- **Gatilho:** Estado numérico de `sensor.tomada_ferro_power` acima de `30` por `45 minutos` (ajuste para 60 ou 90 minutos no caso de forno elétrico).
- **Ação 1:** Enviar notificação de alta prioridade para o celular avisando que o aparelho está ligado há 45 minutos.
- **Ação 2:** Aguardar 5 minutos (ou cancelar se houver botão/confirmação) e chamar `switch.turn_off` na tomada monitorada.

### 3. Adicione a regra de "ninguém em casa"
Crie um segundo gatilho: quando o grupo `zone.home` mudar para `0` (todos saíram) **e** `sensor.tomada_ferro_power` estiver acima de `15 W` por `2 minutos`, desligue a tomada imediatamente e envie um alerta confirmando o corte automático.

### 4. Configure o comportamento pós-queda de energia
Nas configurações da tomada (Zigbee2MQTT ou ZHA), defina **Power-on behavior = OFF**. Assim, se faltar luz e a energia voltar enquanto você está fora, o ferro ou forno não volta ligado sozinho.

## Perguntas frequentes

### Posso usar adaptador "benjamim" ou T junto com a tomada inteligente?
Nunca. Adaptadores multiplicam pontos de aquecimento e folga mecânica nos pinos. Para cargas acima de 10 A, ligue o plugue diretamente na tomada inteligente compatível (pino 20 A quando o aparelho exigir) e encaixada direto na tomada de parede.

### O ferro liga e desliga o termostato durante o uso; isso não zera o contador?
Boa observação! Como o termostato cicla a resistência, monitore o estado da tomada (`switch.tomada_ferro = on`) combinado com um sensor auxiliar de "uso recente" (por exemplo, potência acima de 50 W nos últimos 10 minutos), em vez de exigir 45 minutos ininterruptos de resistência ligada.

### Essa automação substitui tirar da tomada após usar?
Não. Ela funciona como cinto de segurança para esquecimentos ocasionais. Continuar desligando fisicamente no botão ou plugue preserva os contatos do relé e aumenta a segurança. Veja mais tutoriais na categoria [Automação Residencial Local](/pt/automacao-residencial-local-sem-nuvem).
