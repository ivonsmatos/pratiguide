# RAID 0, 1, 5, 6 e 10 explicado: qual protege seus arquivos de verdade

**Resposta direta:** Nenhum nível de RAID substitui backup, porque RAID protege contra falha física de disco e mantém o servidor no ar, mas replica instantaneamente arquivos apagados, sobrescritos ou criptografados por ransomware. Em casa, RAID 1 (2 discos) e RAID 5 ou RAID 10 (3 a 4 discos) entregam o melhor equilíbrio entre custo, capacidade útil e segurança contra parada, sempre combinados com uma cópia externa independente.

## O essencial em quatro pontos

1. RAID entrega disponibilidade e tolerância a falha de hardware, nunca proteção contra exclusão acidental, erro humano ou ransomware.
2. RAID 0 multiplica o risco de perda total e só faz sentido para arquivos temporários ou cache que você pode descartar sem prejuízo.
3. Em NAS doméstico de 2 baias, RAID 1 é a escolha mais simples e segura; com 4 baias, escolha entre RAID 5 (mais espaço) e RAID 10 (reconstrução muito mais rápida).
4. Antes de comprar os discos, simule capacidade útil em TB e TiB e espaço perdido em paridade na [Calculadora de NAS e RAID](/pt/ferramentas/calculadora-nas-raid).

## O que o RAID realmente faz no seu homelab

Quando alguém monta o primeiro servidor caseiro, quase sempre ouve a mesma frase: coloca em RAID que seus arquivos ficam salvos. Essa frase simplificada já custou anos de fotos de família a muita gente. A sigla RAID vem de *Redundant Array of Independent Disks* (conjunto redundante de discos independentes). Na prática, o controlador ou o sistema de arquivos combina dois ou mais HDs ou SSDs físicos para que o sistema operacional enxergue um único volume lógico.

O objetivo principal do RAID é impedir que a morte repentina de um disco paralise o servidor ou apague o volume inteiro no instante da pane. Se você tem um NAS gravando câmeras locais, hospedando sua biblioteca de fotos e sincronizando documentos da família, um disco que pifa no sábado à noite não derruba os serviços enquanto você compra a peça de reposição.

O problema começa quando se confunde redundância em tempo real com backup. Se alguém da casa apaga a pasta de documentos por engano, o arranjo espelha ou calcula a exclusão nos outros discos em milissegundos. O mesmo vale para um arquivo corrompido por queda de energia sem nobreak ou para um computador infectado por ransomware conectado por rede SMB. Por isso, todo projeto sério une dois mundos: RAID para continuidade no dia a dia e cópias isoladas seguindo o [Backup 3-2-1 no homelab: a regra que evita perder tudo de uma vez](/pt/backup-3-2-1-no-homelab-a-regra-que-evita-perder-tudo-de-uma-vez).

## Comparativo direto entre RAID 0, 1, 5, 6 e 10

Antes de mergulhar em cada nível, vale olhar a matemática fria. Considere um exemplo real com discos idênticos de 4 TB (lembrando que 4 TB comerciais equivalem a cerca de 3,63 TiB reais no sistema operacional).

| Nível RAID | Mínimo de discos | Tolerância a falha | Capacidade útil (com 4x 4 TB) | Leitura / Escrita | Melhor uso doméstico |
| :--- | :--- | :--- | :--- | :--- | :--- |
| RAID 0 | 2 | 0 discos (perda total) | 100% (16 TB) | Muito rápida / Muito rápida | Cache, edição temporária, nunca arquivos únicos |
| RAID 1 | 2 | 1 disco (em par) | 50% (4 TB em 2x 4 TB) | Rápida / Normal | NAS de 2 baias, documentos e fotos importantes |
| RAID 5 | 3 | 1 disco | 75% (12 TB) | Rápida / Moderada | NAS de 3 ou 4 baias para mídia, fotos e uso geral |
| RAID 6 | 4 | 2 discos simultâneos | 50% (8 TB) | Rápida / Mais lenta | Arranjos de 6+ discos grandes (8 TB ou mais) |
| RAID 10 | 4 (par) | 1 disco por espelho | 50% (8 TB) | Muito rápida / Rápida | Máquinas virtuais, bancos de dados e reconstrução ágil |

Se quiser testar sua própria combinação de baias e tamanhos em TB e TiB antes de fechar o carrinho, abra a [Calculadora de NAS e RAID](/pt/ferramentas/calculadora-nas-raid) e compare o custo por terabyte útil de cada arranjo.

## RAID 0: velocidade máxima e risco multiplicado

O RAID 0 divide os dados em blocos (*striping*) e grava partes alternadas em cada disco ao mesmo tempo. Com dois discos, o sistema lê e grava quase no dobro da velocidade de um disco sozinho, usando 100% da soma das capacidades.

O preço dessa velocidade é brutal: não existe redundância alguma. Se você junta quatro discos em RAID 0, a chance de perder todos os dados do volume é aproximadamente quatro vezes maior do que em um disco isolado. Basta um único HD apresentar falha mecânica ou setores críticos irrecuperáveis para o volume inteiro se tornar ilegível.

Quando faz sentido usar RAID 0 em casa? Apenas como disco de trabalho temporário para renderização de vídeo, cache de downloads ou ambiente descartável de testes em laboratório. Para qualquer arquivo que você não possa baixar de novo em minutos, passe longe do RAID 0.

## RAID 1: o espelho simples que salva o NAS de 2 baias

O RAID 1 grava exatamente os mesmos dados em dois discos ao mesmo tempo (*mirroring*). Com dois HDs de 4 TB, você terá 4 TB úteis e 4 TB usados como cópia idêntica em tempo real. Se um disco morre hoje, o outro continua operando normalmente sem interromper o acesso aos arquivos.

Além da simplicidade, o RAID 1 tem duas vantagens pouco comentadas por quem só olha a perda de 50% de espaço:
- **Reconstrução leve e previsível:** ao trocar o disco defeituoso por um novo, o sistema apenas copia os dados sequencialmente do disco saudável, sem exigir cálculo intenso de paridade nem estressar vários HDs antigos ao mesmo tempo.
- **Recuperação descomplicada:** mesmo que a placa-mãe do NAS queime, em sistemas baseados em Linux (`mdadm` ou ZFS) costuma ser direto conectar o disco sobrevivente em outro PC Linux e montar a partição para resgatar os arquivos.

Para quem está começando com um mini servidor ou NAS de duas baias, seguindo a linha do guia [O que é homelab e como começar do zero com o que você já tem](/pt/o-que-e-homelab-e-como-comecar-do-zero-com-o-que-voce-ja-tem), o RAID 1 é quase sempre a opção mais tranquila e com menos surpresas.

## RAID 5: o favorito de 3 e 4 baias e seu ponto fraco escondido

O RAID 5 exige pelo menos três discos e combina velocidade com paridade distribuída. Em vez de dedicar um HD inteiro apenas para guardar a paridade, o sistema espalha blocos de verificação entre todos os discos. O espaço útil segue a fórmula $(N - 1) \times \text{menor disco}$. Com 4 discos de 4 TB, você aproveita 12 TB úteis e tolera a falha de qualquer disco único.

O ponto de atenção do RAID 5 aparece na hora do *rebuild* (reconstrução). Quando um disco de 8 TB, 12 TB ou 16 TB falha e você instala o substituto, o controlador precisa ler 100% de todos os discos restantes para recalcular a paridade bloco por bloco. Em HDs mecânicos grandes, esse processo pode levar de 12 a 36 horas de leitura contínua pesada.

Se os discos foram comprados no mesmo dia e pertencem ao mesmo lote de fabricação, o estresse térmico e mecânico da reconstrução pode disparar um erro de leitura irrecuperável (*URE*) ou derrubar um segundo disco antes de terminar. Se um segundo disco falhar durante o rebuild do RAID 5, todo o arranjo se perde. Por isso, o RAID 5 brilha em 3 a 4 discos de até 6 TB ou 8 TB com backup externo em dia, mas perde fôlego quando o volume cresce demais.

## RAID 6: dupla paridade para coleções grandes

O RAID 6 leva a ideia do RAID 5 um passo adiante: grava dois conjuntos independentes de paridade distribuída e exige no mínimo quatro discos. A fórmula de espaço útil passa a ser $(N - 2) \times \text{menor disco}$, e o arranjo sobrevive à perda simultânea de até dois discos quaisquer.

Com apenas quatro discos, perder 50% da capacidade para paridade dupla e ainda pagar a penalidade de escrita mais pesada raramente compensa em comparação ao RAID 10. O RAID 6 passa a fazer muito sentido em gabinetes de 6, 8 ou mais baias usando discos grandes de 8 TB a 20 TB, onde o tempo de reconstrução é longo e perder dois discos durante um fim de semana é um risco concreto.

## RAID 10: espelho com velocidade e reconstrução rápida

O RAID 10 (ou RAID 1+0) cria primeiro pares espelhados (RAID 1) e depois distribui os dados em *striping* (RAID 0) entre esses pares. Ele exige no mínimo quatro discos (sempre em número par) e entrega 50% da capacidade total bruta.

Na prática doméstica com 4 baias, o RAID 10 costuma ser a escolha preferida de quem roda máquinas virtuais no Proxmox, bancos de dados de contêineres Docker ou edição direta pela rede. O motivo é duplo:
- **Escrita aleatória muito mais ágil:** não existe cálculo complexo de paridade como no RAID 5 e no RAID 6.
- **Reconstrução muito menos arriscada:** quando um disco falha, apenas o seu par espelhado precisa ser lido para reconstruir o novo disco, deixando o outro par livre do estresse pesado.

Atenção ao detalhe da tolerância a falhas: em um RAID 10 de 4 discos, você suporta com certeza a falha de 1 disco; suportará 2 discos falhando ao mesmo tempo apenas se eles estiverem em pares espelhados diferentes. Se os dois discos do mesmo par falharem juntos, o arranjo cai.

## ZFS (RAIDZ1 e RAIDZ2), Unraid e SHR: além do RAID clássico

Quem monta o NAS em casa hoje raramente usa uma placa controladora RAID proprietária cara. A maioria escolhe soluções em software muito mais transparentes:
- **ZFS (TrueNAS):** chama o equivalente ao RAID 5 de `RAIDZ1`, o equivalente ao RAID 6 de `RAIDZ2` e o espelho de `Mirror`. O diferencial real do ZFS é o *checksum* fim a fim de cada bloco gravado: ao detectar degradação silenciosa (*bit rot*), o próprio sistema corrige o arquivo lendo a cópia íntegra na redundância.
- **SHR (Synology Hybrid RAID):** automatiza o arranjo permitindo misturar discos de tamanhos diferentes com menos desperdício do que o RAID tradicional, que sempre nivela tudo pelo menor disco.
- **Unraid:** usa um ou dois discos dedicados de paridade enquanto cada disco de dados guarda seu próprio sistema de arquivos independente. Se falharem mais discos do que a paridade suporta, você perde apenas o conteúdo dos discos mortos, e os demais continuam legíveis individualmente.

## Três erros que derrubam arranjos RAID em casa

1. **Misturar discos SMR em arranjos RAID ou ZFS:** discos com gravação sobreposta (*Shingled Magnetic Recording*) sofrem quedas drásticas de velocidade durante gravações contínuas longas e podem ser expulsos do arranjo pelo controlador no meio de um rebuild. Sempre confirme na ficha do fabricante que o disco é CMR (como linhas voltadas a NAS, tipo WD Red Plus ou Seagate IronWolf).
2. **Usar todos os discos sem nobreak (UPS):** quedas bruscas de energia durante gravações podem causar inconsistência de paridade (*write hole*) em arranjos clássicos. Um nobreak básico com cabo USB conectado ao servidor para desligamento automático seguro vale cada centavo.
3. **Nunca rodar testes SMART nem scrub periódico:** um disco costuma dar sinais de desgaste semanas antes de morrer (setores realocados ou pendentes). Agende testes SMART mensais e verificação de integridade (*scrub*) com alerta por e-mail ou aplicativo local.

## Perguntas frequentes

### Se eu usar RAID 1 ou RAID 5, posso dispensar backup externo?
Não. O RAID protege contra pane física de disco, mas não impede que arquivos apagados, sobrescritos por erro ou atacados por ransomware desapareçam imediatamente de todos os discos do conjunto. Mantenha sempre pelo menos uma cópia externa desconectada ou fora de casa.

### Posso misturar discos de marcas e tamanhos diferentes no RAID?
No RAID tradicional (1, 5, 6 e 10) você pode misturar marcas, mas o arranjo sempre nivela todos os discos pela capacidade do menor. Se juntar um HD de 2 TB com um de 4 TB em RAID 1, terá apenas 2 TB úteis e desperdiçará os 2 TB extras. Para aproveitar tamanhos mistos, prefira SHR (Synology) ou Unraid.

### Qual RAID escolher para um NAS doméstico de 4 baias?
Se a prioridade é maximizar espaço para fotos, vídeos e documentos com backup externo em dia, RAID 5 (ou RAIDZ1) entrega 75% de aproveitamento. Se você roda máquinas virtuais, bancos de dados ou quer reconstruções mais rápidas e leves, escolha RAID 10 com 50% de aproveitamento.

### Quanto tempo dura a reconstrução de um disco em RAID?
Depende do tamanho do disco, do nível de RAID e do uso simultâneo do servidor. Em HDs mecânicos de 4 TB em RAID 1 ou RAID 10, costuma levar entre 5 e 10 horas. Em RAID 5 com discos de 8 TB a 16 TB, o rebuild pode passar de 24 horas.

## Fontes consultadas

- Documentação oficial do OpenZFS sobre topologias de VDEV (Mirror, RAIDZ1 e RAIDZ2) e integridade de dados.
- Manual do Linux Kernel `mdadm` sobre níveis de RAID em software e gerenciamento de reconstrução.
- Guias técnicos da TrueNAS e Synology sobre escolha de discos CMR versus SMR em ambientes NAS.

## Próximo passo

Simule quantos terabytes úteis e qual tolerância a falhas você terá antes de comprar seus HDs usando a [Calculadora de NAS e RAID](/pt/ferramentas/calculadora-nas-raid). Depois de definir o arranjo do seu servidor, complete a proteção dos seus arquivos lendo [Backup 3-2-1 no homelab: a regra que evita perder tudo de uma vez](/pt/backup-3-2-1-no-homelab-a-regra-que-evita-perder-tudo-de-uma-vez) e explore os demais tutoriais em [Homelab / Self-hosting / NAS](/pt/homelab-self-hosting-nas).
