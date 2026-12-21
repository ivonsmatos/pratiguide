# Disco do RAID falhou: troca e reconstrução do array sem perder dados

**Resposta direta:** Quando um disco falha em um array RAID (1, 5, 6 ou 10) ou ZFS, o volume entra em modo degradado mas continua acessível. A prioridade imediata é confirmar que seu backup externo está atualizado antes de mexer no hardware, identificar o número de série exato do disco defeituoso, substituí-lo por uma unidade de capacidade igual ou superior (preferencialmente CMR, nunca SMR em RAID) e acompanhar a reconstrução (rebuild/resilver) sem desligar o servidor nem sobrecarregar o NAS com gravações pesadas.

O pânico faz mais estragos em um NAS doméstico do que a falha física em si. Puxar a gaveta errada enquanto o array está degradado derruba todo o volume na hora em RAID 1 ou RAID 5. Com um roteiro calmo e metódico, a troca leva poucos minutos e o sistema volta à redundância completa sem perda de arquivos.

## Pontos-chave

1. **Verifique o backup antes do rebuild:** a reconstrução lê 100% dos setores dos discos sobreviventes; se um segundo disco antigo falhar durante essa leitura intensa, só o backup salva seus dados.
2. **Identifique o disco pelo número de série (S/N), nunca só pela letra `/dev/sdX`:** letras de dispositivo podem mudar após reinicializações, mas o serial físico impresso na etiqueta é único.
3. **Evite discos SMR no substituto:** discos SMR (Shingled Magnetic Recording) têm quedas bruscas de escrita aleatória e frequentemente causam timeouts durante a reconstrução do RAID ou ZFS.
4. **Mantenha o servidor refrigerado e sem carga pesada durante o resilver:** pause torrents, transcodificações e backups locais até o array voltar ao status saudável (`clean` ou `ONLINE`).

## Passo a passo seguro para trocar o disco defeituoso

Se você está montando ou revisando seu servidor caseiro, vale alinhar este procedimento com o guia pilar de [o que é homelab e como começar do zero](/pt/o-que-e-homelab-e-como-comecar-do-zero-com-o-que-voce-ja-tem) e simular a tolerância a falhas na [Calculadora NAS/RAID](/pt/calculadora-nas-raid).

### 1. Confirme o estado do array e salve o essencial
Antes de abrir o gabinete, cheque o painel do NAS (TrueNAS, Synology DSM, OpenMediaVault) ou rode no terminal:

```bash
cat /proc/mdstat
sudo zpool status -x
```

Se houver arquivos críticos que mudaram desde o último backup noturno, copie-os agora para um HD externo USB ou nuvem (use o [Planejador de Backup 3-2-1](/pt/planejador-backup-3-2-1) para revisar se nenhuma cópia única ficou desprotegida).

### 2. Descubra o número de série exato do disco que falhou
No Linux/TrueNAS, liste o serial de cada disco:

```bash
lsblk -o NAME,SIZE,MODEL,SERIAL
sudo smartctl -i /dev/sdX | grep -i serial
```

Anote os últimos 4 dígitos do serial do disco marcado como `FAULTED` ou `FAILED`. Em gabinetes com LED de atividade por baia, você também pode piscar o LED de localização ou desligar o servidor, abrir a tampa e conferir a etiqueta física de cada HD.

### 3. Escolha o disco substituto certo

| Critério | Recomendação segura | Erro comum a evitar |
| --- | --- | --- |
| Capacidade | Igual ou maior que o disco original | Comprar disco "nominalmente igual" com menos setores reais |
| Tecnologia de gravação | CMR (WD Red Plus/Pro, Seagate IronWolf, Toshiba N300) | Usar HD SMR de desktop/arquivo em array RAID ou ZFS |
| Velocidade / perfil | Linha NAS ou Enterprise (vibração controlada) | Misturar disco de notebook 5400 RPM antigo com NAS 24/7 |

### 4. Substitua o disco e inicie a reconstrução
- **Em NAS com hot-swap:** marque o disco como offline no painel, aguarde o motor parar por alguns segundos, remova a gaveta correta, parafuse o disco novo e reinsira.
- **Em mini PC ou gabinete comum:** desligue o sistema corretamente (`sudo poweroff`), retire o cabo de força, troque o HD confirmando o serial na etiqueta e ligue novamente.

Depois de reconhecido, dispare a reconstrução no painel (ou via `mdadm --add` / `zpool replace`).

### 5. Acompanhe o rebuild e rode um scrub ao final
Em discos de 4 TB a 8 TB, a reconstrução pode levar de 8 a 24 horas. Evite gravações intensas durante esse período e monitore temperatura dos discos (ideal abaixo de 45 °C). Ao terminar, confirme status `ONLINE`/`clean` e agende uma verificação de integridade (`scrub`).

## Erros comuns que fazem um rebuild virar perda total

Mesmo quem usa RAID há anos costuma tropeçar em quatro armadilhas previsíveis quando um disco acende alerta vermelho:

1. **Forçar a reentrada do disco antigo só porque ele "voltou a responder":** um HD que já apresentou setores realocados (`Reallocated_Sector_Ct`) ou erros de leitura pendentes (`Current_Pending_Sector`) tende a falhar novamente sob carga. Se o SMART confirmou degradação física, substitua a unidade em vez de tentar "reaproveitar".
2. **Esquecer de testar o disco novo antes de colocar no array (burn-in rápido):** discos recém-saídos da caixa sofrem mortalidade infantil nas primeiras 48 horas. Um teste SMART longo (`smartctl -t long`) ou uma passada rápida de leitura/escrita antes de adicionar ao pool evita colocar uma peça defeituosa no lugar de outra.
3. **Confundir falha de cabo SATA ou fonte com falha de HD:** antes de descartar um disco que sumiu de repente, cheque `UDMA_CRC_Error_Count` no SMART. Se esse contador subir rapidamente, o culpado quase sempre é um cabo SATA frouxo, backplane empoeirado ou conector de energia oxidado.
4. **Rodar o rebuild sem nobreak (UPS) em semana de chuva:** uma queda brusca de energia no meio da reconstrução pode corromper metadados em arrays sem proteção de escrita. Se a rede elétrica da sua casa oscila, aguarde um horário estável ou mantenha o NAS ligado em nobreak configurado com desligamento automático via NUT.

## Checklist rápido pós-reconstrução

- Conferir `zpool status` ou `cat /proc/mdstat` mostrando 100% dos discos ativos sem erros de leitura, escrita ou checksum.
- Registrar em uma nota ou etiqueta na tampa do gabinete a data da troca e os últimos 4 dígitos do serial do disco novo.
- Validar que o agendamento de testes SMART semanais e alertas por e-mail/Telegram está ativo para a nova unidade.
- Confirmar que a rotina de backup externo voltou a executar normalmente após o fim do rebuild.

## Perguntas frequentes

### Posso continuar usando o NAS enquanto o disco está sendo reconstruído?
Sim para leituras leves, mas o desempenho ficará mais lento e qualquer gravação pesada disputa I/O com a reconstrução. O mais seguro é pausar serviços pesados até o rebuild concluir 100%.

### E se o disco substituto for maior que os demais do array?
Ele funciona normalmente, mas o RAID clássico (e o ZFS vdev) só usará a capacidade equivalente à do menor disco do conjunto até que todos os outros discos do mesmo grupo sejam trocados por unidades maiores.

### Como evitar que outro disco falhe no meio da reconstrução?
Mantenha testes SMART curtos semanais e longos mensais, evite comprar todos os HDs do mesmo lote de fabricação quando possível e nunca confie no RAID como substituto de um backup fora de casa. Veja mais guias na categoria [Homelab, Self-hosting e NAS](/pt/homelab-self-hosting-nas).
