# Rotina mensal de manutenção do homelab em menos de uma hora

**Resposta direta:** Uma rotina mensal de manutenção do homelab em menos de uma hora se divide em cinco blocos cronometrados: conferir alertas de saúde de discos SMART e scrub de ZFS (10 minutos), validar espaço em disco, uso de RAM e logs de erro (10 minutos), testar a restauração real de um arquivo do backup 3-2-1 (15 minutos), aplicar atualizações de segurança do sistema operacional e containers com snapshot prévio (15 minutos) e inspecionar fisicamente poeira, temperatura e bateria do nobreak (10 minutos).

Um homelab bem montado não precisa exigir noites inteiras de administração. Na verdade, o maior erro de quem roda serviços em casa é alternar entre meses de abandono total e finais de semana de pânico tentando recuperar um servidor que parou sem aviso. Quando você transforma a manutenção em um ritual mensal curto, previsível e cronometrado, os problemas pequenos aparecem antes de virarem perda de dados ou indisponibilidade prolongada.

## Pontos-chave

1. Reserve um bloco fixo de 50 a 60 minutos no mesmo dia do mês (por exemplo, primeiro domingo pela manhã) e siga a mesma ordem de checagem.
2. Nunca atualize sistema operacional, Proxmox ou containers Docker sem confirmar antes que existe um backup ou snapshot recente e testado.
3. Um backup só existe de verdade depois que você testa restaurar pelo menos um arquivo real ou uma VM pequena em um ambiente isolado.
4. A inspeção física rápida (filtros de poeira, ventoinhas, temperatura e autoteste do nobreak) evita falhas silenciosas que nenhum painel web mostra sozinho.

## Por que uma rotina curta funciona melhor do que manutenção eventual

Quem deixa o homelab rodando "enquanto funciona" costuma descobrir três problemas juntos no pior dia possível: um disco com setores realocados há quatro meses, um backup automático que parou de rodar porque a senha da nuvem expirou e um container desatualizado que travou o espaço em disco com logs gigantes.

Com uma janela mensal de menos de uma hora, você não tenta reinventar sua arquitetura nem testar projetos novos. O objetivo é exclusivamente manter o que já está em produção saudável, seguro e recuperável. Deixe experimentos e migrações grandes para outro dia, separados da manutenção preventiva.

## Bloco 1 (10 minutos): saúde dos discos, SMART e integridade de dados

Armazenamento é o componente mais caro de recuperar em caso de falha. Comece sempre verificando se todos os HDDs, SSDs SATA e NVMe estão íntegros.

1. Abra o painel do Proxmox, TrueNAS, OpenMediaVault ou rode `smartctl -H /dev/sdX` no terminal para conferir o status geral de cada disco.
2. Observe os contadores críticos de HDDs: `Reallocated_Sector_Ct`, `Current_Pending_Sector` e `Offline_Uncorrectable`. Qualquer valor acima de zero pede atenção imediata e plano de troca. Para entender em detalhes cada atributo, consulte o guia sobre [SMART do disco rígido e sinais de falha](/pt/smart-do-disco-rigido-os-sinais-de-que-o-hd-vai-morrer).
3. Em SSDs e NVMe, confira o percentual de desgaste (`Percentage Used` ou `Wear Leveling Count`) e a temperatura máxima registrada no mês.
4. Se você usa ZFS, execute `zpool status` e verifique se o último scrub mensal terminou com `0 errors` e se a pool não ultrapassou 80% de ocupação. Veja também como funciona a proteção em [ZFS para iniciantes: snapshots e scrub](/pt/zfs-para-iniciantes-snapshots-scrub-e-por-que-ele-protege-dados).

Se todos os discos estiverem limpos e frios, siga direto para o próximo bloco sem perder tempo ajustando parâmetros avançados.

## Bloco 2 (10 minutos): espaço em disco, memória, logs e alertas

Disco cheio é a causa número um de travamentos inesperados em servidores Linux, bancos de dados corrompidos e falhas de atualização em containers.

- Rode `df -h` no host principal e nas VMs críticas. Mantenha pelo menos 20% livres na partição raiz (`/`) e no diretório `/var/lib/docker`.
- Confira o tamanho dos logs do sistema (`journalctl --disk-usage`) e, se necessário, limite o histórico com `journalctl --vacuum-time=30d`.
- Verifique se o painel de monitoramento enviou alertas ignorados durante o mês: picos de CPU, swaps constantes ou quedas breves de rede. Se ainda não tem alertas configurados, vale estruturar o [monitoramento do homelab com temperatura e disco](/pt/monitoramento-do-homelab-temperatura-disco-e-alertas-antes-da-falha).
- No Docker, cheque imagens órfãs e volumes abandonados com `docker system df`. Só rode `docker image prune` depois de confirmar que todos os containers essenciais estão rodando normalmente.

## Bloco 3 (15 minutos): teste real de restauração do backup 3-2-1

Conferir um e-mail dizendo "Backup concluído com sucesso" não garante que os dados podem ser lidos. Uma vez por mês, dedique 15 minutos para validar a recuperação na prática.

1. Confirme a data da última cópia nos três destinos da estratégia: local (NAS ou disco separado), externo (HD USB guardado desligado ou segunda máquina) e remoto/nuvem criptografada. Revise a estrutura completa no artigo de [backup 3-2-1 no homelab](/pt/backup-3-2-1-no-homelab-a-regra-que-evita-perder-tudo-de-uma-vez).
2. Escolha um serviço diferente a cada mês (em janeiro o cofre de senhas, em fevereiro o Home Assistant, em março as fotos ou um banco de dados) e restaure um arquivo ou snapshot para uma pasta temporária `/tmp/teste-restore`.
3. Abra o arquivo restaurado e confira se o conteúdo está íntegro e legível.
4. Verifique se a chave de criptografia do Restic, Borg ou Proxmox Backup Server está acessível no seu gerenciador de senhas e na cópia física de emergência.
5. Apague a pasta temporária de teste ao terminar.

Esse hábito de 15 minutos elimina o risco de descobrir, depois de um defeito no SSD, que o backup estava gravando uma pasta vazia ou usando uma senha que você esqueceu.

## Bloco 4 (15 minutos): atualizações de segurança com segurança

Atualizar tudo às cegas no meio da semana gera estresse; nunca atualizar abre brechas conhecidas. A solução é concentrar atualizações controladas nesse bloco mensal.

1. Antes de atualizar qualquer coisa, crie um snapshot rápido da VM no [Proxmox VE](/pt/proxmox-ve-passo-a-passo-virtualizacao-gratuita-em-casa) ou copie o diretório `compose.yaml` e volumes críticos dos seus containers.
2. Atualize pacotes do sistema operacional (`apt update && apt upgrade`) nos hosts Linux e reinicie apenas se houver atualização de kernel (o arquivo `/var/run/reboot-required` indica quando o reboot é necessário).
3. Para serviços em [Docker](/pt/docker-para-iniciantes-seu-primeiro-container-em-30-minutos), leia rapidamente as notas de versão de containers sensíveis (como bancos de dados, proxy reverso, Vaultwarden ou Home Assistant) antes de rodar `docker compose pull && docker compose up -d`.
4. Evite atualizar tudo com ferramentas totalmente cegas para tags `latest` em serviços críticos; fixe versões principais (por exemplo, `postgres:16`) e suba versões menores de forma consciente.
5. Teste os 3 ou 4 serviços que sua família realmente usa (DNS local, automação, fotos, acesso remoto) imediatamente após o restart.

## Bloco 5 (10 minutos): inspeção física, temperatura e nobreak

Muitos homelabs morrem por motivos banais fora do software: poeira bloqueando a entrada de ar de um mini PC, fonte esquentando em nicho fechado ou bateria de nobreak que perdeu autonomia sem avisar.

- Passe um pincel seco ou ar comprimido suave nas telas e filtros de poeira do gabinete ou mini PC (com o equipamento desligado apenas se for abrir a tampa; filtros externos podem ser limpos sem desligar).
- Confira visualmente se todas as ventoinhas estão girando sem ruído metálico ou vibração excessiva.
- Verifique os cabos de rede, energia e USB: conectores frouxos de HDs externos são uma fonte clássica de desconexões aleatórias.
- No nobreak (UPS), confira no NUT/apcupsd o tempo estimado de bateria e faça um autoteste breve ou simule uma queda controlada uma vez por trimestre para garantir que o desligamento automático está funcionando. Veja como configurar corretamente no guia de [nobreak UPS para homelab](/pt/nobreak-ups-para-homelab-como-dimensionar-e-desligar-com-seguranca).

## Checklist enxuto de 1 página para repetir todo mês

| Bloco | Tempo | O que conferir | Sinal de alerta |
| --- | --- | --- | --- |
| 1. Discos | 10 min | SMART, temperatura, ZFS scrub | Setor realocado > 0 ou pool > 80% |
| 2. Sistema | 10 min | `df -h`, RAM, logs, alertas | Partição > 80% ou swap constante |
| 3. Backup | 15 min | Restaurar 1 arquivo ou VM de teste | Falha de descriptografia ou cópia antiga |
| 4. Updates | 15 min | Snapshot + OS + Docker + teste | Container em loop de restart |
| 5. Físico | 10 min | Poeira, ventoinhas, cabos, UPS | Temperatura > 75 °C em idle ou bateria fraca |

## Erros comuns que transformam 1 hora em um dia perdido

- **Misturar manutenção com projetos novos:** instalar um serviço novo no meio da rotina mensal impede saber se uma falha veio da atualização ou do experimento.
- **Atualizar sem janela de reversão:** pular o snapshot prévio faz você gastar horas depurando uma quebra de configuração que seria revertida em 30 segundos.
- **Ignorar o espaço do servidor de backup:** muitas vezes o servidor principal está saudável, mas o disco de backup encheu e parou de receber cópias novas há semanas.
- **Não registrar pequenas mudanças:** manter um arquivo simples `CHANGELOG.md` ou uma nota datada com o que foi atualizado economiza muito tempo se algum comportamento estranho aparecer dias depois.

## Perguntas frequentes

### Preciso fazer manutenção toda semana no meu homelab?

Não. Para um homelab doméstico estável, alertas automáticos (disco, temperatura e falha de backup) cobrem o dia a dia, e uma rotina presencial de 50 a 60 minutos uma vez por mês é mais do que suficiente. Só vale intervir fora da janela mensal se surgir uma correção crítica de segurança em um serviço exposto à internet.

### Devo ativar atualizações automáticas sem supervisão no servidor?

Para correções de segurança do sistema operacional (como `unattended-upgrades` no Debian/Ubuntu), sim, especialmente se não reiniciarem a máquina no meio de uma tarefa crítica. Já para containers com bancos de dados, automação residencial ou proxy reverso, é muito mais seguro atualizar manualmente dentro da sua janela mensal com snapshot prévio.

### O que fazer se um disco apresentar erro SMART durante a rotina mensal?

Não entre em pânico e não rode testes de estresse pesados no disco suspeito. Confirme primeiro que o backup 3-2-1 está atualizado e íntegro, encomende o disco substituto imediatamente e monitore se os contadores de setores pendentes continuam subindo. Se o disco faz parte de um espelho (RAID 1 ou ZFS mirror), substitua assim que o novo chegar e acompanhe o resilver completo.
