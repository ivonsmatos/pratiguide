# Atualizar o Home Assistant sem medo: backup, changelog e janela de manutenção

**Resposta direta:** Atualizar o Home Assistant sem quebrar a casa exige quatro hábitos simples que levam menos de 10 minutos: nunca instalar o lançamento inicial (.0) no primeiro dia, ler a seção Backward-incompatible changes do changelog oficial, confirmar que existe um backup completo baixado fora da máquina (ou snapshot de VM no Proxmox) e fazer o update em uma janela tranquila em que ninguém dependa imediatamente de luzes ou alarmes. Quando algo dá errado, você restaura a versão anterior em minutos e investiga com calma.

## Pontos-chave

1. Espere pela versão ponto-dois ou ponto-três (por exemplo, `2025.X.2` ou `.3`) antes de atualizar a casa em produção: os bugs críticos dos primeiros dias costumam ser resolvidos nessa janela.
2. Leia sempre a seção de mudanças incompatíveis (Backward-incompatible changes) filtrando pelos nomes das integrações que você realmente usa.
3. Nunca confie apenas no backup automático salvo dentro do próprio disco do Home Assistant: copie o arquivo para outro dispositivo ou use snapshot da VM antes de clicar em Instalar.
4. Atualize uma camada por vez (Supervisor/OS, Core e integrações HACS separadamente) para saber exatamente qual atualização causou eventual falha.
5. Tenha um plano de reversão (rollback) testado via interface, CLI (`ha core update --version ...`) ou restauração de snapshot.

## Por que atualizar o Home Assistant dá frio na barriga (e por que você não deve adiar para sempre)

Quem já viu as luzes do corredor pararem de responder ou o ar-condicionado sumir do painel depois de um clique apressado em "Atualizar" sabe de onde vem o trauma. O Home Assistant tem um ritmo acelerado: todo mês sai uma versão principal na primeira quarta-feira, acompanhada de vários lançamentos corretivos ao longo das semanas seguintes.

Por outro lado, travar o sistema por 10 ou 12 meses sem atualizar é uma armadilha ainda pior. Quando você finalmente precisa atualizar para adicionar um dispositivo Zigbee novo, corrigir uma falha de segurança ou manter uma integração funcionando, acumula dezenas de mudanças incompatíveis de uma só vez. Migrar 1 mês de alterações leva 5 minutos; migrar 1 ano inteiro pode consumir o fim de semana.

O segredo é trocar o impulso de atualizar na hora por uma rotina previsível e entediante. Se você ainda está organizando sua estratégia de cópias de segurança, vale ler primeiro o guia completo de [backup do Home Assistant](/pt/backup-do-home-assistant-restaure-toda-a-automacao-em-um-pc-novo).

## A regra da versão .2 ou .3: deixe os apressados testarem primeiro

A numeração do Home Assistant segue o padrão `ANO.MÊS.CORREÇÃO`. Quando sai uma versão terminada em `.0` (por exemplo, `2025.12.0`), ela acabou de sair do beta para centenas de milhares de casas reais com combinações infinitas de hardware, add-ons e componentes personalizados do HACS.

Nas primeiras 72 horas costumam aparecer os pequenos consertos de emergência (`.1` e `.2`). Adotar a política de só atualizar o Home Assistant Core a partir da versão `.2` ou `.3` (geralmente 10 a 15 dias após o lançamento mensal) elimina a grande maioria dos sustos sem deixar o sistema defasado. A única exceção é quando a equipe publica um alerta explícito de correção crítica de segurança.

## Como ler o changelog em 3 minutos sem ler a página inteira

As notas de lançamento oficiais do Home Assistant são longas, mas você não precisa ler tudo. Faça uma triagem cirúrgica:

1. **Abra o blog oficial de lançamento** no link que aparece dentro do próprio card de atualização do Home Assistant.
2. **Pule direto para a seção Backward-incompatible changes** (antiga Breaking Changes).
3. **Use `Ctrl + F` no navegador** procurando pelas suas peças-chave: `Zigbee`, `ZHA`, `MQTT`, `ESPHome`, `Template`, `Tuya`, `Modbus`, `Matter`, nomes de marcas dos seus equipamentos e qualquer integração de câmera ou ar-condicionado.
4. **Cheque a aba de Reparos (Settings -> System -> Repairs)** dentro do próprio Home Assistant *antes* de atualizar. Muitas remoções futuras já aparecem ali com meses de antecedência avisando exatamente qual automação ou sintaxe YAML vai deixar de existir na próxima versão.
5. **Confira os componentes do HACS:** integrações customizadas (como cartões de dashboard ou pontes de terceiros) são a causa mais frequente de erro após update do Core. Atualize primeiro os componentes do HACS que trouxerem compatibilidade com a nova versão do Core, ou leia as Issues recentes no GitHub do componente antes de subir o Core.

## Checklist de 5 minutos antes de clicar em Atualizar

| Etapa | O que verificar | Como conferir rápido |
| --- | --- | --- |
| 1. Espaço livre em disco | Mínimo de 20% ou 4 GB livres | Configurações -> Sistema -> Armazenamento |
| 2. Backup fora da máquina | Cópia recente no NAS, PC ou nuvem criptografada | Baixar o último backup completo ou conferir sincronização externa |
| 3. Snapshot de VM (se usar Proxmox) | Ponto de retorno instantâneo antes do update | No Proxmox: VM -> Snapshots -> Take Snapshot |
| 4. Avisos em Reparos | Nenhuma pendência crítica de depreciação ignorada | Configurações -> Sistema -> Reparos |
| 5. Janela de manutenção | 30 a 45 minutos livres sem ninguém precisando da casa | Evite sexta-feira à noite, véspera de viagem ou horário de dormir |

Se o seu Home Assistant roda dentro de uma máquina virtual conforme mostramos em [Home Assistant em mini PC](/pt/home-assistant-server-em-mini-pc-instalacao-local-do-zero), tirar um snapshot no Proxmox leva 10 segundos. Caso o update trave ou quebre alguma automação essencial, o rollback devolve a VM exatamente ao estado anterior em menos de 1 minuto.

## A ordem segura para atualizar cada camada

Nunca clique em "Atualizar tudo" de uma vez quando houver atualização pendente de Sistema Operacional (HAOS), Core, Add-ons (como Zigbee2MQTT ou Mosquitto) e HACS simultaneamente. Se algo parar de funcionar, você não saberá quem foi o culpado.

Siga esta ordem testada:

1. **Passo 1: Add-ons individuais** (Mosquitto broker, Zigbee2MQTT, Matter Server, MariaDB). Atualize um por vez, aguarde o serviço reiniciar e verifique o log do add-on por 1 minuto.
2. **Passo 2: Integrações e cartões do HACS.** Leia as notas rápidas no card do HACS, atualize e recarregue o navegador com limpeza de cache (`Ctrl + Shift + R`).
3. **Passo 3: Home Assistant Core.** Marque a caixa de criar backup antes da atualização (caso use HAOS/Supervised), clique em Instalar e acompanhe o reinício.
4. **Passo 4: Home Assistant OS (HAOS).** Como o HAOS reinicia o kernel Linux e a máquina inteira, deixe-o por último, quando o Core já estiver estável. Aguarde a volta completa do coordenador Zigbee/Thread na porta USB.

## O que testar nos 5 minutos após o reinício

Assim que a interface voltar ao ar, não feche o navegador achando que acabou. Faça um teste rápido de fumaça:

* **Abra Configurações -> Sistema -> Logs:** filtre por erros (`Error`) vermelhos. Alguns avisos amarelos (`Warning`) são normais na inicialização, mas erros repetidos em integrações críticas pedem atenção imediata.
* **Verifique a tela de Dispositivos e Serviços:** confirme se nenhuma integração apareceu com status vermelho ("Falha ao configurar") ou entidades `unavailable`.
* **Teste uma automação física de cada tipo:** acione um interruptor Zigbee, confira a leitura de um sensor crítico como o [sensor de vazamento de água](/pt/sensor-de-vazamento-de-agua-automacao-barata-que-evita-prejuizo-grande) e dispare um comando no [ar-condicionado local](/pt/ar-condicionado-antigo-no-home-assistant-com-infravermelho-local) ou nas [cortinas automatizadas](/pt/cortinas-e-persianas-automatizadas-motores-trilhos-e-integracao-local).
* **Recarregue o aplicativo no celular:** dashboards personalizados às vezes exibem erro visual apenas por cache antigo no app Companion; limpar o cache do app resolve sem precisar mexer no servidor.

## Deu ruim: como voltar atrás em 3 minutos (Rollback)

Saber voltar atrás tira 90% da ansiedade de qualquer atualização. Você tem três rotas de resgate dependendo da gravidade:

### Rota 1: Reverter apenas o Home Assistant Core pela linha de comando

Se a interface web não carregou ou uma integração essencial quebrou, acesse o terminal (via add-on Terminal & SSH ou console direto no mini PC/Proxmox) e execute o comando informando a versão exata que estava funcionando antes:

```bash
ha core update --version 2025.11.3
```

Esse comando baixa novamente o container da versão anterior sem apagar o histórico de sensores gravado no banco de dados. Em 2 a 4 minutos o Home Assistant volta exatamente como estava.

### Rota 2: Restaurar o backup pré-atualização

Se a atualização alterou o esquema do banco de dados ou afetou add-ons, restaure o backup completo gerado logo antes do update pela tela de **Configurações -> Sistema -> Backups** ou pelo CLI:

```bash
ha backups list
ha backups restore <SLUG_DO_BACKUP>
```

### Rota 3: Reverter o snapshot da VM no Proxmox

Para quem roda HAOS virtualizado no Proxmox VE, basta abrir a aba **Snapshots**, selecionar o snapshot criado 5 minutos antes e clicar em **Rollback**. É o retorno mais limpo e rápido que existe. Só lembre de apagar o snapshot antigo depois de 3 ou 4 dias de estabilidade para não consumir espaço extra no SSD.

## O perigo de atualizar antes de viajar

Regra de ouro em automação residencial: **nunca atualize o Home Assistant nas 48 horas anteriores a uma viagem** nem remotamente estando longe de casa, a menos que seja uma falha de segurança urgente. Se o sistema não subir após o reinício ou se o dongle Zigbee precisar de um reconectar físico na USB, você fica sem acesso ao [modo férias com simulação de presença](/pt/modo-ferias-simule-presenca-com-luzes-sons-e-rotinas-variaveis) e sem monitoramento de sensores exatamente quando mais precisa deles.

## Perguntas frequentes (FAQ)

### Devo ativar atualizações automáticas no Home Assistant?

Para o Home Assistant Core e para o HAOS, a recomendação prática é manter a atualização **manual**. Uma atualização automática no meio da madrugada pode aplicar uma mudança incompatível sem que você tenha visto o changelog e deixar a casa sem automações logo cedo. Deixe automático apenas o **backup**, nunca o upgrade principal.

### Quantas versões posso pular se fiquei meses sem atualizar?

Se você ficou 3 a 6 meses parado, o caminho mais seguro é ler as seções de *Backward-incompatible changes* de cada mês intermediário antes de dar o salto. Em intervalos maiores que 1 ano, às vezes vale subir em passos trimestrais (por exemplo, a última versão `.X` de cada 3 meses) via `ha core update --version` para que as migrações automáticas do banco de dados ocorram sem sustos.

### A atualização do Home Assistant apaga minhas automações ou histórico?

Não. Atualizações normais substituem apenas o código do sistema e mantêm `/config`, automações, dashboards, entidades e o banco de dados intactos. Mesmo assim, o backup prévio é indispensável para se proteger contra falhas de energia durante a escrita ou corrupção de banco em atualizações grandes.

### Por que alguns cartões do painel quebram mesmo quando o Core atualizou sem erro?

Quase sempre o culpado é um cartão personalizado instalado via HACS que usava algum componente interno do frontend alterado pela equipe do Home Assistant. Antes de fazer rollback do Core, abra o HACS, atualize o cartão afetado e limpe o cache do navegador ou do app Companion.

## Fontes

* [Home Assistant Documentation: Updating Home Assistant](https://www.home-assistant.io/common-tasks/os/#updating-home-assistant) (Home Assistant)
* [Home Assistant Documentation: Common Tasks and CLI Commands](https://www.home-assistant.io/common-tasks/os/#home-assistant-via-the-command-line) (Home Assistant)
* [Home Assistant Blog: Release Notes and Backward-Incompatible Changes](https://www.home-assistant.io/blog/categories/release-notes/) (Home Assistant)
* [Home Assistant Documentation: Backups and Restoration](https://www.home-assistant.io/common-tasks/os/#backups) (Home Assistant)
