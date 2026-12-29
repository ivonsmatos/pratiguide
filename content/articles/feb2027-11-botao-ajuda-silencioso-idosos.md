# Botão de ajuda silencioso para idosos: socorro local sem mensalidade

## Resposta direta
Você pode montar um botão de ajuda silencioso para idosos sem pagar mensalidade usando um botão Zigbee sem fio (de pulso ou colado ao lado da cama e do banheiro) conectado ao Home Assistant local, configurado para disparar alertas imediatos no celular dos familiares, acender luzes de apoio e acionar uma campainha interna. Esse sistema complementa o cuidado diário, mas não substitui atendimento médico de emergência (SAMU 192).

## Pontos-chave
- Um botão Zigbee simples custa pouco, tem bateria que dura mais de um ano e funciona mesmo se o Wi-Fi da casa cair, desde que o servidor local esteja em nobreak.
- O alerta pode ser silencioso no quarto do idoso (evitando pânico) enquanto toca com som crítico no celular dos cuidadores ou em um aviso luminoso na sala.
- Nunca dependa de um único canal: combine notificação push crítica no celular com aviso local (lâmpada piscando ou alto-falante interno) caso a internet falhe.
- Teste o botão junto com o idoso uma vez por semana para confirmar bateria, alcance de sinal e facilidade de apertar em momentos de tontura ou queda.

## Quando um botão de ajuda local faz diferença na rotina familiar

Cuidar de pais ou avós que ainda moram sozinhos ou passam parte do dia em outro cômodo da casa traz uma preocupação constante: e se a pessoa escorregar no banheiro, sentir uma tontura ao levantar da cama de madrugada ou precisar de ajuda rápida sem alcançar o telefone?

Serviços comerciais de teleassistência com pulseira costumam cobrar mensalidades elevadas e dependem de centrais terceirizadas. Com automação residencial local (Home Assistant + Zigbee), é possível montar um sistema de pedido de ajuda confiável, imediato, sem assinatura mensal e adaptado aos hábitos reais da casa.

Para entender a base de funcionamento sem dependência de nuvem, leia o guia pilar [Automação sem nuvem: por que sua casa não precisa depender da internet](/pt/automacao-sem-nuvem-por-que-sua-casa-nao-precisa-depender-da-internet) e compare botões e coordenadores compatíveis no [Comparador Zigbee, Thread e Matter](/pt/ferramentas/comparador-zigbee).

## Onde instalar os botões e qual modelo escolher

Um único botão solto sobre a mesa raramente está ao alcance na hora da necessidade. A abordagem mais segura combina pontos fixos estratégicos com uma opção portátil leve:

| Local de instalação | Tipo de botão recomendado | Altura ou fixação ideal | Por que funciona |
| --- | --- | --- | --- |
| Cabeceira da cama | Botão Zigbee grande com clique tátil firme | Ao alcance da mão deitada, colado na lateral | Fácil de achar no escuro sem precisar de óculos |
| Banheiro (fora do box e perto do vaso) | Botão Zigbee com proteção contra respingos (IPX4+) | A 40 cm do piso (alcance mesmo sentado ou caído) | Banheiro é o local com maior risco de escorregão |
| Uso pessoal (pescoço ou bolso) | Botão SOS Zigbee leve com cordão de soltura rápida | Cordão antissufocamento ou clipe de bolso | Acompanha o idoso pela sala, cozinha e quintal |
| Corredor / quarto do cuidador | Lâmpada ou sirene/campainha local suave | Em tomada alimentada pela rede | Garante alerta dentro de casa mesmo sem celular por perto |

Prefira botões grandes, com relevo fácil de sentir pelo tato e cor contrastante (vermelho ou adesivo fosforescente na borda). Evite botões que exigem "duplo clique rápido" ou "segurar por 5 segundos", pois em situações de fraqueza ou tremor nas mãos, o único gesto confiável é **um clique simples**.

## Como montar o fluxo de alerta em camadas (sem falhar)

O erro clássico ao configurar alertas domésticos é depender exclusivamente de uma mensagem no WhatsApp ou de uma notificação comum que fica silenciada no modo "Não Perturbe" do celular do filho. Monte o acionamento em três camadas simultâneas no Home Assistant:

1. **Alerta local instantâneo (100% sem internet)**: ao pressionar o botão, uma lâmpada no quarto do cuidador (ou na sala) acende em cor vermelha/laranja e um alto-falante local ou campainha Zigbee emite um aviso sonoro claro ("Pedido de ajuda no banheiro"). No quarto do idoso, apenas uma confirmação visual discreta (como acender a luz do abajur em 30%) mostra que o chamado foi recebido sem assustar.
2. **Notificação crítica no celular dos familiares**: use o aplicativo oficial do Home Assistant com canal de **alerta crítico** (`priority: high`, `ttl: 0` no Android e `critical: 1` no iOS), que fura o modo silencioso e o "Não Perturbe" de quem está fora de casa, informando exatamente qual botão foi apertado e a hora.
3. **Confirmação e repetição**: se ninguém tocar no botão "Estou a caminho / Confirmar" na notificação em 2 minutos, a automação reenvia o alerta para um segundo familiar ou vizinho de confiança cadastrado.

## Resiliência: energia, alcance Zigbee e aviso de bateria fraca

Um sistema de auxílio só merece confiança se continuar operando nos piores dias:

- **Nobreak (UPS) no roteador e no servidor Home Assistant**: um nobreak simples de 600 VA mantém o mini PC, o coordenador Zigbee e o modem de fibra ligados por horas durante uma queda de energia. Você pode calcular a autonomia exata na [Calculadora de Nobreak (UPS)](/pt/calculadora-de-nobreak).
- **Malha Zigbee sólida até o banheiro e quartos**: paredes de azulejo atenuam sinal sem fio. Instale pelo menos uma tomada ou lâmpada Zigbee (roteador ligado na energia) no corredor próximo ao banheiro. Verifique o dimensionamento no [Planejador de Malha Zigbee](/pt/planejador-malha-zigbee).
- **Monitoramento automático de bateria e disponibilidade**: crie uma automação separada no Home Assistant para avisar o cuidador no celular sempre que a bateria de qualquer botão cair abaixo de 25% ou se o dispositivo ficar mais de 12 horas sem reportar sinal (`unavailable`).

## Rotina de teste semanal e limites claros de segurança

Combine um hábito leve toda semana (por exemplo, domingo após o almoço): peça para o idoso apertar o botão como treino e confirme que a luz e a notificação tocaram no celular. Além de validar a parte técnica, esse hábito cria memória muscular para que ele não hesite em usar o botão quando precisar.

**Limite importante**: automação residencial local é uma ferramenta de apoio familiar, **não um dispositivo médico certificado**. Em casos de dor no peito, falta de ar, suspeita de AVC, desmaio ou queda com lesão grave, acione imediatamente o **SAMU (192)** ou o **Corpo de Bombeiros (193)** e mantenha sempre um telefone acessível como meio principal de emergência.

Veja mais ideias práticas de casa inteligente útil em [Automação Residencial Local](/pt/automacao-residencial-local-sem-nuvem).

## Perguntas frequentes (FAQ)

### O botão funciona fora de casa, na rua ou na padaria?
Não. Botões Zigbee operam apenas dentro da cobertura da malha sem fio da residência (geralmente toda a casa ou apartamento com roteadores Zigbee bem posicionados). Para proteção fora de casa, é necessário celular com ligação de emergência ou smartwatch com detecção de queda e chip celular próprio.

### E se o idoso apertar o botão sem querer?
Isso acontece e deve ser tratado com naturalidade, sem bronca, para que a pessoa não fique com receio de usar o recurso. Como o alerta é silencioso no cômodo dele e chega apenas ao cuidador, basta ir conferir ou ligar para ver se está tudo bem e apertar "Cancelar alerta" no aplicativo.

### Qual a duração real da bateria de um botão Zigbee?
Botões Zigbee com pilha moeda CR2032 ou CR2450 costumam durar entre 12 e 24 meses em uso normal, pois só transmitem rádio no instante do clique e em breves sinais periódicos de status. Mesmo assim, configure alerta automático de bateria abaixo de 25% e troque preventivamente uma vez por ano.

### Posso integrar também um sensor de abertura na porta ou sensor de movimento?
Sim. Muitas famílias complementam o botão com uma regra simples de inatividade: se não houver movimento detectado na cozinha ou corredor entre 7h e 10h da manhã, o Home Assistant envia um aviso discreto para o familiar ligar e conferir se está tudo bem.

## Fontes
- Documentação Oficial do Home Assistant (Critical Notifications Android e iOS) | https://companion.home-assistant.io/docs/notifications/critical-notifications/
- Documentação do Zigbee2MQTT (Botões e Dispositivos de Alerta Local) | https://www.zigbee2mqtt.io/
- Orientações de Prevenção de Quedas em Idosos no Ambiente Doméstico (Ministério da Saúde) | https://www.gov.br/saude/
