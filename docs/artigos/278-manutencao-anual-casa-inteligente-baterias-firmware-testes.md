# Manutenção anual da casa inteligente: baterias, firmware e testes de falha

**Resposta direta:** Uma casa inteligente 100% local quase não dá trabalho no dia a dia, mas não é zero manutenção para sempre: pilhas moeda enfraquecem no inverno, sensores descalibram, bancos de dados crescem sem limite e backups que nunca foram testados podem falhar bem no dia em que o SSD do mini PC morrer. Reservar 2 horas uma única vez por ano para revisar baterias, atualizar firmwares estáveis com backup prévio, limpar entidades fantasmas e simular uma falha de internet e energia mantém a automação redonda, rápida e confiável para a família inteira.

---

## Pontos-chave

1. **Nunca atualize tudo de uma vez sem backup testado:** faça sempre um snapshot/backup completo do Home Assistant fora do servidor **antes** de atualizar core, sistema operacional ou firmware do coordenador Zigbee.
2. **Troque baterias de forma preventiva e monitore quedas:** crie um único alerta no Home Assistant para baterias abaixo de 15% e aproveite a revisão anual para trocar pilhas de sensores críticos (vazamento de água, fumaça, fechadura e porta principal).
3. **Teste o "Modo Falha" de propósito uma vez por ano:** puxe o cabo da internet externa por 10 minutos e teste todos os interruptores, sensores e cenas: se algo parou de funcionar sem internet, você descobriu uma dependência escondida de nuvem!
4. **Faxina de banco de dados e automações mortas:** remover integrações antigas, entidades `unavailable` e logs desnecessários no Recorder devolve velocidade ao dashboard e prolonga a vida útil do SSD.

---

## Por que uma revisão anual de 2 horas evita 99% dos imprevistos

Quem montou o Home Assistant há dois anos sabe como o sistema vai acumulando pequenas sujeiras invisíveis: um sensor de temperatura cuja pilha morreu há 4 meses atrás da geladeira, uma tomada que você mudou de cômodo e deixou uma automação gerando erro no log a cada 10 minutos, ou um firmware de fechadura que recebeu correção importante de estabilidade.

Em vez de esperar a casa "dar pau" bem na véspera de uma viagem, transforme a revisão em um ritual leve de 2 horas uma vez por ano (por exemplo, sempre no primeiro sábado de outubro ou janeiro).

---

## O checklist anual em 6 blocos (2 horas no total)

| Bloco da revisão | Tempo médio | O que fazer na prática |
| :--- | :--- | :--- |
| **1. Backup e teste de restauração** | 25 min | Conferir backup automático externo (NAS/nuvem) e validar que o arquivo abre íntegro (veja [backup do Home Assistant](/pt/backup-do-home-assistant-restaure-toda-a-automacao-em-um-pc-novo)) |
| **2. Baterias críticas e mapa Zigbee** | 25 min | Conferir nível de bateria de todos os sensores, trocar pilhas de **fechadura, sensor de vazamento e porta principal** e verificar dispositivos com sinal (`LQI`) muito baixo |
| **3. Atualizações seguras (HA + Add-ons + Firmware)** | 30 min | Ler breaking changes, atualizar Home Assistant, Zigbee2MQTT/ESPHome e firmwares de dispositivos com correções reais (sem pressa!) |
| **4. Faxina de entidades e logs** | 15 min | Remover dispositivos antigos desconectados (`unavailable`), corrigir avisos recorrentes no Log do Home Assistant e checar tamanho do banco (`home-assistant_v2.db`) |
| **5. Teste real de falha (Internet + Energia)** | 15 min | Desconectar o cabo da internet da rua por 10 min e testar luzes/interruptores/cenas; testar o desligamento limpo do nobreak (UPS) |
| **6. Revisão de usabilidade com a família** | 10 min | Perguntar aos moradores: *"Tem alguma luz, sensor ou cena que está irritando vocês?"* e ajustar na hora |

---

## 1. Baterias: o alerta automático que trabalha o ano inteiro

Não espere descobrir que o sensor de vazamento debaixo da pia morreu há seis meses só quando a cozinha alagar!
- No Home Assistant, crie um cartão simples no painel de administração (ou use um blueprint pronto de **"Low Battery Level Detection"**) que manda **1 única notificação semanal aos domingos** listando qualquer dispositivo com bateria abaixo de 15% ou que não reporta estado há mais de 48 horas.
- **Na revisão anual:** troque preventivamente as baterias dos **3 itens mais críticos da casa**:
  1. **Fechadura eletrônica** (use sempre pilhas alcalinas de boa marca, nunca recarregáveis de 1,2 V se o manual exigir 1,5 V!).
  2. **Sensores de vazamento de água e fumaça/gás.**
  3. **Botões de emergência / cabeceira e sensor da porta principal.**

---

## 2. Firmware de dispositivos: quando atualizar (e quando deixar quieto)

Existe uma regra de ouro na engenharia de automação residencial: **se um interruptor ou sensor local sem acesso à internet está funcionando 100% perfeito há um ano, você NÃO é obrigado a atualizar o firmware dele só porque saiu um número novo.**

- **Atualize SIM quando:** houver correção de segurança em roteadores/câmeras/Home Assistant, correção de bug real (como sensor desconectando ou drenando bateria rápido) ou novo recurso que você realmente vai usar.
- **Cuidado especial com o [coordenador Zigbee](/pt/coordenador-zigbee-como-escolher-e-posicionar-para-a-rede-nao-falhar):** faça backup da rede Zigbee (`coordinator_backup.json` no Zigbee2MQTT) antes de qualquer atualização do dongle, e só atualize o firmware do coordenador se houver motivo técnico claro.
- **Para o Home Assistant:** siga sempre o método seguro de [atualizar o Home Assistant sem medo](/pt/atualizar-o-home-assistant-sem-medo-backup-changelog-e-janela-de) (espere a versão `.2` ou `.3` do mês, leia as *Breaking Changes* e atualize em um dia calmo, nunca sexta à noite antes de viajar!).

---

## 3. O "Teste do Cabo Desplugado" (o teste que revela a verdade)

Uma vez por ano, faça este teste de 10 minutos que separa uma casa realmente local de uma casa presa à nuvem:
1. Desconecte o cabo de internet que entra no roteador (mantendo o Wi-Fi interno e o servidor ligados).
2. Teste fisicamente:
   - Todos os interruptores de parede acendem e apagam normalmente?
   - Os sensores de presença do banheiro, corredor e escritório continuam funcionando?
   - O dashboard local no tablet e no celular na rede Wi-Fi continua abrindo?
   - O ar-condicionado e as cortinas respondem?
3. Em seguida, desligue temporariamente o servidor do Home Assistant por 2 minutos e teste **os interruptores físicos da parede**: as luzes essenciais continuam acendendo no clique físico mesmo sem o servidor? Se algum cômodo ficar no escuro total, planeje corrigir com fallback local ou interruptor com relé físico!

---

## 4. Limpeza do banco de dados e saúde do SSD

Com o passar dos meses, sensores que atualizam a cada segundo (como tomadas medidoras de potência em watts ou sensores de distância mmWave) podem inflar o banco de dados do Home Assistant para vários gigabytes, deixando o backup lento e desgastando o SSD.
- Confira o tamanho do arquivo `home-assistant_v2.db` (o ideal em casas normais é ficar abaixo de 1 a 2 GB).
- Ajuste o `recorder` para manter o histórico detalhado (`purge_keep_days: 10` ou `14` dias: as estatísticas de longo prazo de energia e temperatura continuam salvas por anos em formato super compacto!).
- Confira os logs em **Configurações > Sistema > Registros** e elimine erros repetitivos causados por entidades antigas que você já removeu ou renomeou (veja [como nomear dispositivos do jeito certo](/pt/nomear-dispositivos-e-comodos-do-jeito-certo-desde-o-primeiro-dia)).

---

## Perguntas frequentes

### Preciso trocar o cartão microSD do Raspberry Pi preventivamente na revisão anual?
Se você ainda roda o Home Assistant em Raspberry Pi com cartão microSD, **sim**: cartões microSD desgastam rápido com escrita contínua de banco de dados. Melhor ainda: aproveite a revisão anual para migrar para um **SSD USB ou um mini PC usado**, eliminando quase totalmente o risco de corrupção súbita.

### Como testar o sensor de vazamento de água sem alagar a cozinha?
Encoste um **papel-toalha úmido** (ou dois dedos molhados) nos contatos metálicos embaixo do sensor de vazamento por 3 segundos. Confirme se o Home Assistant disparou o alerta no celular (e fechou a válvula, se houver) e seque bem o sensor logo em seguida!

### E se a família reclamar que alguma automação está chata ou falhando?
Ouça sem defender o código! Se alguém diz *"a luz do lavabo apagou comigo lá dentro"* ou *"a persiana abriu cedo demais"*, ajuste o temporizador ou a condição imediatamente (veja [erros que fazem a automação falhar com visitas](/pt/erros-que-fazem-a-automacao-falhar-com-visitas-em-casa-e-como-evitar)). Uma automação só é boa quando quem mora na casa gosta de conviver com ela.

---

## Próximo passo prático

Agende hoje no seu calendário anual um evento recorrente de 2 horas chamado **"Revisão Anual da Casa Inteligente"** com os 6 blocos deste guia. Fazer essa manutenção em dia tranquilo garante 365 dias de automação silenciosa, rápida e sem surpresas.
