# SMART do disco rígido: os sinais de que o HD vai morrer

**Resposta direta:** Não confie no selo genérico **"PASSED / Saudável"** do S.M.A.R.T., porque muitos HDs já estão agonizando mesmo mostrando status "OK". Para prever a morte de um disco rígido antes de perder arquivos, acompanhe os **valores brutos (`RAW_VALUE`) de cinco atributos críticos** apontados nos estudos de larga escala da Backblaze: **ID 5 (`Reallocated_Sector_Ct`)**, **ID 187 (`Reported_Uncorrect`)**, **ID 188 (`Command_Timeout`)**, **ID 197 (`Current_Pending_Sector`)** e **ID 198 (`Offline_Uncorrectable`)**. Se qualquer um desses cinco números sair de zero e começar a subir ao longo dos dias (ou se surgir **ID 199 `UDMA_CRC_Error_Count`** indicando cabo SATA ruim), copie seus dados imediatamente e prepare a substituição do disco.

## O essencial em quatro pontos

1. **Olhe sempre o `RAW_VALUE` (valor bruto), não o `VALUE` normalizado:** as colunas `VALUE`, `WORST` e `THRESH` variam conforme o fabricante e confundem iniciantes; o que diz quantos setores já falharam de verdade é o `RAW_VALUE` na última coluna do relatório `smartctl`.
2. **Cinco atributos preveem quase todas as mortes evitáveis de HD:** setores realocados (`5`), erros incorrigíveis (`187`), timeouts de comando (`188`), setores pendentes (`197`) e setores offline irrecuperáveis (`198`) são os alarmes reais; já erros de `UDMA_CRC` (`199`) quase sempre são apenas cabo SATA frouxo ou oxidado.
3. **Sem teste longo mensal, o S.M.A.R.T. não enxerga setores podres em arquivos parados:** um HD só descobre setores defeituosos em fotos antigas quando tenta lê-las; agendar **teste curto semanal** e **teste longo mensal** (mais *Scrub* no ZFS/RAID) força a leitura completa da superfície.
4. **S.M.A.R.T. compra tempo, mas não substitui backup:** cerca de 20% a 30% dos HDs morrem subitamente por falha eletrônica da placa lógica ou travamento mecânico sem nenhum aviso prévio no S.M.A.R.T.; por isso [Backup 3-2-1 no homelab](/pt/backup-3-2-1-no-homelab-a-regra-que-evita-perder-tudo-de-uma-vez) continua inegociável.

## O que é S.M.A.R.T. e por que o status "PASSED" engana muita gente

**S.M.A.R.T.** (*Self-Monitoring, Analysis and Reporting Technology*) é o sistema interno de autodiagnóstico gravado no firmware de praticamente todo HD mecânico (SATA/SAS) e SSD moderno (SATA/NVMe). Ele registra horas ligado, ciclos de energia, temperatura, quantidade de tentativas de leitura e quantos setores danificados o disco precisou isolar.

O problema é que o resumo geral (`SMART overall-health self-assessment test result: PASSED`) só muda para `FAILED` quando um atributo ultrapassa o limite catastrófico definido pelo fabricante (muitas vezes depois que dezenas ou centenas de setores já foram perdidos!). Em um NAS ou servidor caseiro montado conforme [NAS caseiro: o que é e quando vale a pena montar](/pt/nas-caseiro-o-que-e-para-que-serve-e-quando-vale-a-pena-montar) ou [RAID 0, 1, 5, 6 e 10 explicado](/pt/raid-0-1-5-6-e-10-explicado-qual-protege-seus-arquivos-de-verdade), esperar o disco acusar `FAILED` significa arriscar que o segundo disco falhe durante a reconstrução (rebuild) do RAID!

## Os 7 atributos S.M.A.R.T. que você precisa saber ler (e o que fazer em cada um)

| ID S.M.A.R.T. | Nome técnico | O que significa na prática | Nível de risco se `RAW_VALUE > 0` | Ação recomendada |
| :--- | :--- | :--- | :--- | :--- |
| **5** | `Reallocated_Sector_Ct` | Setores magnéticos danificados que o HD abandonou e substituiu por setores reserva | **ALTO** (especialmente se o número aumentar em dias/semanas) | Faça backup imediato; se continuar crescendo, troque o HD |
| **187** | `Reported_Uncorrect` | Erros de leitura que nem o sistema de correção interna (ECC) conseguiu recuperar | **CRÍTICO** | Risco iminente de perda de arquivos; substitua o disco o quanto antes |
| **188** | `Command_Timeout` | Comandos cancelados porque o disco congelou ou demorou demais para responder | **ALTO** | Cheque cabo SATA e cabo de energia da fonte; se persistir, troque o HD |
| **197** | `Current_Pending_Sector` | Setores instáveis que falharam na leitura e aguardam remapeamento | **CRÍTICO** | Rode backup na hora; se não zerar após reescrita ou virar ID 5 crescente, aposente o HD |
| **198** | `Offline_Uncorrectable` | Setores irrecuperáveis detectados em varredura de superfície | **CRÍTICO** | Disco com degradação física real; substitua imediatamente |
| **199** | `UDMA_CRC_Error_Count` | Erros de comunicação elétrica entre a placa-mãe/controladora e o disco | **BAIXO para o HD** (quase sempre cabo SATA ruim ou mal encaixado!) | **Troque o cabo SATA** e observe se o contador para de subir (o número nunca zera, só para de crescer) |
| **194** | `Temperature_Celsius` | Temperatura interna atual do disco rígido | **MÉDIO se > 48 °C constantes** | Melhore fluxo de ar no gabinete (faixa ideal de HD mecânico: **30 °C a 42 °C**) |

*(Atenção a um falso alarme clássico em HDs **Seagate**: os atributos **ID 1 `Raw_Read_Error_Rate`** e **ID 7 `Seek_Error_Rate`** em discos Seagate mostram números brutos enormes de 8 ou 9 dígitos porque a Seagate codifica dois contadores diferentes em um campo de 48 bits! Não entre em pânico com ID 1 e ID 7 altos em Seagate; foque nos cinco atributos críticos 5, 187, 188, 197 e 198.)*

## Como ler S.M.A.R.T. de SSDs (SATA e NVMe)

SSDs não têm pratos girando nem agulha magnética, mas também se desgastam porque cada célula de memória flash suporta um número finito de gravações (TBW). No relatório NVMe (`smartctl -a /dev/nvme0`), olhe quatro linhas principais:

- **`Critical Warning`:** deve ser sempre **`0x00`**. Qualquer valor diferente de zero exige backup e troca imediata.
- **`Media and Data Integrity Errors`:** deve ser **`0`**. Se começar a subir, a memória NAND está falhando.
- **`Percentage Used`:** indica quanto da vida útil estimada de escrita (TBW) já foi consumida (ex.: `12%` = ainda muito novo; perto de `90%` a `100%` = planeje a troca preventiva).
- **`Available Spare`:** porcentagem de blocos reserva livres para substituir células gastas; quando despenca abaixo do `Available Spare Threshold`, o SSD pode entrar em modo somente leitura a qualquer momento.

## Passo a passo: como checar seus discos hoje no Linux, Windows e NAS

### No Linux / Proxmox VE / Homelab (linha de comando)

1. Instale o pacote oficial `smartmontools` (`sudo apt install smartmontools`).
2. Liste seus discos com `lsblk -o NAME,MODEL,SIZE,TYPE` para descobrir o caminho (`/dev/sda`, `/dev/sdb`, `/dev/nvme0`).
3. Leia o relatório completo com `sudo smartctl -a /dev/sda` (para HD SATA) ou `sudo smartctl -a /dev/nvme0` (para SSD NVMe).
4. Inicie um teste de diagnóstico manual sempre que comprar um disco usado ou suspeitar de lentidão:
   - **Teste curto (2 minutos):** `sudo smartctl -t short /dev/sda`
   - **Teste longo (várias horas, lê 100% da superfície sem apagar dados):** `sudo smartctl -t long /dev/sda`
5. Para automatizar gráficos, histórico e alertas no Telegram sem precisar digitar comandos, instale o **Scrutiny** conforme mostramos em [Monitoramento do homelab: temperatura, disco e alertas antes da falha](/pt/monitoramento-do-homelab-temperatura-disco-e-alertas-antes-da-falha).

### No Windows (PC de casa ou desktop)

Baixe o programa gratuito e confiável **CrystalDiskInfo** (versão Standard). Ele exibe a saúde em português, temperatura e a tabela completa de valores brutos (vá em **Função > Recursos Avançados > Valor Bruto > 10 [DEC]** para ler os números em decimal em vez de hexadecimal!).

### No TrueNAS / OpenMediaVault

Vá na aba **Tasks > S.M.A.R.T. Tests** e crie duas tarefas automáticas para todos os discos: **Short Test** toda semana (ex.: domingo às 3h) e **Long Test** uma vez por mês (ex.: dia 1º às 4h), ativando notificação por e-mail ou webhook caso qualquer erro apareça.

## Sinais físicos (fora do S.M.A.R.T.) de que o HD está morrendo agora

Nem sempre você precisa de software para ouvir um pedido de socorro mecânico. Desligue tarefas pesadas e copie os arquivos mais importantes imediatamente (sem rodar desfragmentação nem testes pesados que aceleram a quebra!) se notar:

- **Estalos repetitivos rítmicos ("clique da morte"):** a cabeça de leitura tentando calibrar e batendo no batente repetidamente.
- **Ruído metálico agudo ou raspagem contínua:** dano físico no rolamento do motor ou no prato magnético.
- **Congelamentos de 10 a 30 segundos ao abrir pastas normais:** o HD está tentando reler repetidamente setores degradados.
- **O disco some e reaparece sozinho no sistema operacional:** pode ser cabo/fonte fraca ou placa lógica falhando (teste primeiro outro cabo SATA e outra porta de alimentação da fonte!).

## Perguntas frequentes

### Um HD com 1 ou 2 setores realocados (`ID 5 = 2`) precisa ir para o lixo na mesma hora?

Não obrigatoriamente no minuto seguinte, mas ele **perdeu a confiança para guardar dados únicos sem redundância**. Se o valor for muito baixo (1 a 5), **estabilizar e não crescer** após dois testes longos seguidos, você pode usá-lo temporariamente para arquivos descartáveis (mídia que pode ser baixada novamente) mantendo monitoramento ativo. Se subir de 2 para 8 e depois para 20, aposente o disco imediatamente.

### O que fazer com um HD antigo que começou a dar bad blocks? Posso "consertar" com programa de reparo?

Nenhum software "conserta" fisicamente a superfície magnética riscada ou degradada de um HD. Programas de preenchimento com zeros (*zero-fill*) apenas forçam o firmware do disco a realocar setores pendentes (`ID 197`) para a área reserva (`ID 5`), escondendo temporariamente o sintoma enquanto a degradação continua avançando. Nunca confie fotos da família ou backups em um HD que já apresentou bad blocks crescentes.

### HD externo USB também mostra dados S.M.A.R.T.?

A maioria mostra sim, tanto no CrystalDiskInfo quanto no `smartctl -d sat -a /dev/sdX`. Alguns cases USB muito baratos bloqueiam a passagem de comandos S.M.A.R.T. (SAT passthrough); se o comando retornar erro de ponte USB, basta testar a flag `-d sat` ou conectar o disco temporariamente direto via SATA interno.

### Quantas horas de uso (`Power_On_Hours`) significam que um HD está velho demais?

A idade sozinha não condena o disco, mas a curva de falha da Backblaze mostra que HDs costumam ter falhas precoces nos primeiros meses (mortalidade infantil), passam por anos muito estáveis entre **1 e 4 anos**, e começam a elevar a taxa de falha acima de **40.000 a 50.000 horas ligados** (cerca de 4,5 a 6 anos rodando 24 horas por dia). A partir de 40.000 horas, redobre a atenção nos testes longos mensais e no backup externo.

### Se o meu NAS usa RAID 1 ou RAID 5, preciso mesmo monitorar o S.M.A.R.T.?

**Mais ainda!** O RAID protege a disponibilidade quando **um** disco falha, mas se você não monitorar o S.M.A.R.T., pode ficar meses rodando com o array degradado (ou com o segundo disco cheio de setores pendentes) e perder o pool inteiro justamente durante o estresse de reconstrução do disco novo.

## Fontes consultadas

- [Backblaze: What SMART Stats Indicate Hard Drive Failures](https://www.backblaze.com/blog/what-smart-stats-indicate-hard-drive-failures/)
- [smartmontools Official Documentation and Wiki (`smartctl` and `smartd`)](https://www.smartmontools.org/)
- [NVM Express Official Specification: NVMe SMART / Health Information Log](https://nvmexpress.org/)

## Próximo passo

Automatize a leitura S.M.A.R.T. e alertas no celular com [Monitoramento do homelab: temperatura, disco e alertas antes da falha](/pt/monitoramento-do-homelab-temperatura-disco-e-alertas-antes-da-falha) e simule redundância segura na nossa [Calculadora de NAS e RAID](/pt/ferramentas/calculadora-nas-raid).
