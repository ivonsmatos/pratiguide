# Como testar seu backup: restauração simulada antes de precisar dele

**Resposta direta:** Um backup que nunca passou por um teste de restauração é apenas uma hipótese otimista. Para validar sua estratégia de forma real, monte uma restauração simulada trimestral em um diretório temporário, disco avulso ou máquina virtual isolada: verifique a integridade criptográfica do repositório (como `restic check`, `borg check` ou `zfs scrub`), restaure arquivos críticos e bancos de dados reais, valide se abrem sem erro e anote o tempo total até o serviço voltar ao ar.

## Pontos-chave

1. Log de backup bem-sucedido não prova restauração: pastas desmontadas, dumps corrompidos e chaves inacessíveis só aparecem no teste prático.
2. Nunca restaure por cima da produção: use uma pasta temporária, disco avulso ou máquina virtual isolada com a placa de rede desconectada.
3. Combine checagem de integridade mensal (`restic check`, `borg check` ou `zfs scrub`) com restauração de arquivos e bancos reais a cada trimestre.
4. Teste também a folha de emergência (acesso à nuvem e senha de descriptografia) simulando perda total do servidor e do computador principal.

---

## Por que o log "Backup concluído com sucesso" engana tanta gente

Quem monta um homelab, um NAS caseiro ou um fluxo de [backup 3-2-1 no homelab](/pt/backup-3-2-1-no-homelab-a-regra-que-evita-perder-tudo-de-uma-vez) costuma relaxar assim que vê o ícone verde no painel ou recebe o e-mail diário dizendo que a rotina terminou sem erros. Esse conforto é perigoso. O agendador confirma apenas que o processo rodou e devolveu código zero, mas não prova que os dados úteis realmente foram copiados nem que você conseguiria abrir esses arquivos em outra máquina depois de uma falha grave.

Na prática doméstica, os problemas mais frequentes só aparecem na hora do desespero:

- **Pasta vazia ou caminho errado:** o script aponta para um ponto de montagem que desmontou após uma queda de energia, copiando 0 bytes todo dia sem disparar alerta.
- **Banco de dados corrompido no meio da escrita:** copiar os arquivos de um banco PostgreSQL, SQLite ou MariaDB enquanto o container está gravando gera uma cópia inconsistente que não sobe quando restaurada.
- **Chave de criptografia inacessível:** o repositório está íntegro na nuvem ou no HD externo, mas a senha mestra ou o arquivo de chave ficou salvo somente dentro do próprio servidor que queimou.
- **Permissões e links simbólicos quebrados:** os arquivos restauram, mas o serviço em container trava porque perdeu o dono (`UID/GID`), variáveis `.env` ou segredos fora do volume principal.
- **Degradação silenciosa (bit rot):** um disco externo guardado na gaveta desenvolve setores ilegíveis ao longo de meses sem que ninguém perceba.

Se você já organiza [foto e vídeo da família no NAS](/pt/foto-e-video-da-familia-no-nas-fluxo-de-backup-automatico-do-celular), documentos pessoais, containers e configurações de automação, a restauração simulada (também chamada de *restore drill*) é o hábito que separa um arquivo seguro de um susto irreversível.

---

## Os quatro níveis de teste de backup (do rápido ao completo)

Você não precisa formatar seu servidor principal todo mês para testar seus backups. A forma mais sustentável é dividir a validação em quatro níveis de profundidade, combinando checagens automáticas leves com ensaios reais periódicos.

| Nível | O que valida | Frequência sugerida | Tempo médio | Risco ao ambiente atual |
| :--- | :--- | :--- | :--- | :--- |
| **1. Verificação de integridade** | Checksums, blocos, metadados e índice do repositório | Mensal (automático) | 5 a 20 min | Zero |
| **2. Restauração de arquivo avulso** | Recuperar 3 a 5 arquivos reais em pasta temporária | Mensal | 5 min | Zero |
| **3. Restauração de serviço ou banco** | Subir dump de banco ou container em VM/pasta isolada | Trimestral | 20 a 40 min | Muito baixo |
| **4. Simulação de perda total (Bare-metal)** | Recuperar acesso, chaves e dados a partir do zero em outro equipamento | Anual | 1 a 3 horas | Baixo (em hardware secundário) |

Essa escada evita dois extremos comuns: o perfeccionismo que nunca sai do papel porque dá trabalho demais e a checagem superficial que só olha o tamanho da pasta no gerenciador de arquivos.

---

## Passo a passo da restauração simulada segura

O segredo de um teste sem estresse é uma regra simples: **nunca restaure por cima dos arquivos em produção**. Sempre aponte a restauração para uma pasta temporária (`/tmp/teste-restore`), um SSD USB avulso ou uma máquina virtual de descarte no [Proxmox VE](/pt/proxmox-ve-passo-a-passo-virtualizacao-gratuita-em-casa).

### 1. Separe o alvo do teste em três categorias reais

Em vez de testar apenas um arquivo `.txt` de exemplo, escolha um representante de cada grupo sensível do seu servidor:

1. **Um arquivo binário pesado e recente:** uma foto RAW/JPEG da última semana ou um vídeo curto gravado no celular.
2. **Um documento editável ou PDF importante:** imposto de renda, contrato ou planilha da casa.
3. **Um dado estruturado de aplicação:** o dump SQL do banco de um serviço (como [Immich](/pt/immich-alternativa-self-hosted-ao-google-fotos-sem-abrir-mao-da-busca), Nextcloud ou Vaultwarden) junto com o arquivo `docker-compose.yml` e `.env`.

### 2. Teste a integridade do repositório antes de copiar

Cada ferramenta tem um comando próprio para conferir se os blocos salvos batem com os hashes gravados:

- **Restic:** rode `restic check --read-data-subset=10%` mensalmente. O parâmetro `--read-data-subset` evita baixar o repositório inteiro da nuvem de uma vez (economizando banda), mas valida blocos reais a cada ciclo até cobrir 100% ao longo do ano.
- **BorgBackup:** use `borg check --verify-data` em backups locais ou `borg check` rápido na rotina semanal.
- **ZFS (TrueNAS ou Proxmox):** acompanhe o resultado do `zpool status` após o agendamento de [scrub no ZFS](/pt/zfs-para-iniciantes-snapshots-scrub-e-por-que-ele-protege-dados) para confirmar zero erros de leitura, escrita ou checksum.
- **Backup em HD externo simples (rsync):** compare a origem e o destino com `rsync -avnc --delete` (o `-n` faz simulação sem alterar nada e o `-c` compara checksum em vez de confiar só na data).

### 3. Restaure em ambiente isolado e abra o conteúdo de verdade

Depois da checagem estrutural, execute a restauração para o diretório temporário:

- No **Restic**, use `restic restore latest --target /tmp/teste-restore --include /caminho/da/pasta`.
- No **Borg**, navegue até `/tmp/teste-restore` e execute `borg extract /caminho/repo::ultimo-snapshot caminho/da/pasta`.
- No **Proxmox Backup Server (PBS)** ou dumps do Proxmox, restaure a VM com um **novo ID livre** e com a **placa de rede desconectada** na primeira inicialização. Desconectar a rede impede conflito de IP com a VM real e evita que o serviço restaurado dispare webhooks, e-mails ou sincronizações duplicadas.

Ao finalizar a cópia, não basta confirmar que o arquivo existe:

- Abra a foto e o vídeo em um player local e avance até o meio do arquivo.
- Abra o PDF ou planilha e confira se não há páginas em branco ou erro de leitura.
- No caso de banco de dados, importe o `.dump` ou `.sql` em um banco temporário e rode um `SELECT count(*)` nas tabelas principais para provar que os registros estão íntegros.

### 4. Cronometre o RTO e anote os atritos

No mundo de infraestrutura existem duas siglas muito úteis até para um servidor doméstico:

- **RPO (Recovery Point Objective):** quanto tempo de trabalho você aceita perder entre um backup e outro (por exemplo, até 24 horas em backups diários).
- **RTO (Recovery Time Objective):** quanto tempo você leva desde perceber a falha até o serviço voltar a funcionar.

Anote o tempo real do seu ensaio. Se restaurar 500 GB da nuvem levou 9 horas na sua conexão residencial, você descobre agora (sem pânico) que precisa manter uma cópia local rápida em HD externo para reduzir esse tempo para menos de 1 hora.

---

## O teste que quase todo mundo esquece: a folha de emergência

De nada adianta um backup criptografado perfeito se, no dia em que o servidor e o notebook falharem juntos, você não lembrar onde está a senha do repositório.

Inclua no teste anual um cenário de **máquina zerada**: imagine que seu NAS e seu computador principal pararam hoje. Pegue um notebook emprestado ou uma sessão limpa e responda:

1. Você consegue acessar a conta da nuvem onde está o backup externo sem depender do computador que morreu?
2. A senha de descriptografia do Restic, Borg ou disco criptografado está salva em um cofre acessível (e em uma cópia física guardada em local seguro na casa)?
3. Você tem anotados os comandos básicos de restauração ou um pequeno documento `LEIA-ME-RESTORE.md` fora do servidor?

Quem guarda todos os segredos dentro do próprio homelab sem uma saída de emergência cria um ciclo fechado: precisa do servidor funcionando para conseguir restaurar o servidor. Um documento simples impresso em papel (ou guardado em cofre de senhas com [autenticação em duas etapas e códigos de reserva](/pt/autenticacao-em-duas-etapas-app-chave-e-codigos-de-reserva-explicados)) resolve esse ponto cego de uma vez.

---

## Como testar backups de bancos de dados e containers sem dor de cabeça

O erro mais comum em homelabs com Docker é fazer backup apenas da pasta do volume do banco (`/var/lib/postgresql/data` ou similar) com o banco rodando. Em muitos casos, o arquivo até copia sem reclamar, mas na hora de subir em outro lugar o PostgreSQL ou SQLite recusa a inicialização por inconsistência de escrita.

Para evitar essa surpresa:

- **Gere dumps lógicos antes do backup principal:** um script agendado antes da cópia diária executa `pg_dump -Fc` (PostgreSQL), `mariadb-dump` (MariaDB) ou `sqlite3 banco.db ".backup /tmp/banco.bak"` (SQLite).
- **Valide o dump restaurando em um container descartável:** suba um container temporário do mesmo banco em outra porta, importe o arquivo restaurado e rode uma consulta simples.
- **Inclua os arquivos de definição no mesmo pacote:** além dos volumes de dados, faça backup do `docker-compose.yml`, arquivos `.env` e configurações de proxy reverso. Restaurar os dados sem saber quais versões de imagem e variáveis estavam ativas dobra o trabalho de reconstrução.

---

## Checklist enxuto de restauração trimestral (15 a 30 minutos)

Guarde esta lista junto às notas do seu servidor e marque cada item quatro vezes por ano:

- [ ] Conferir a data do último backup bem-sucedido no destino local (NAS ou HD externo) e no destino externo (nuvem ou casa de parente).
- [ ] Verificar espaço livre nos discos de destino (backups travam silenciosamente quando o disco chega perto de 100%).
- [ ] Rodar verificação de integridade (`restic check`, `borg check`, `zpool status` ou comparação de checksums).
- [ ] Restaurar pelo menos 1 foto recente, 1 documento importante e 1 arquivo de configuração ou dump de banco para uma pasta temporária.
- [ ] Abrir os arquivos restaurados e confirmar que o conteúdo está legível e atualizado.
- [ ] Conferir se a senha de descriptografia e os códigos de acesso da nuvem continuam funcionando.
- [ ] Remover a pasta temporária do teste para não deixar cópias soltas consumindo disco.
- [ ] Registrar em uma linha de log: data do teste, tempo gasto e qualquer ajuste necessário.

---

## Erros clássicos que transformam o teste em falsa sensação de segurança

- **Testar só o arquivo mais antigo:** às vezes o backup inicial funcionou perfeitamente há um ano, mas a rotina incremental parou de incluir novas pastas há três meses. Sempre restaure algo criado ou modificado nos últimos 7 dias.
- **Confiar em sincronização como se fosse backup:** ferramentas de espelhamento em tempo real replicam arquivos deletados ou corrompidos em segundos. Se você apagar uma pasta sem querer, o espelho apaga também. Backup de verdade precisa de versionamento (snapshots imutáveis ou histórico por data).
- **Esquecer o disco externo desligado no armário:** um HD externo que fica 11 meses sem ser plugado pode nem girar quando você precisar dele, além de estar desatualizado demais. Conecte, atualize e verifique o status SMART periodicamente.
- **Não testar o backup do celular:** muita gente valida o servidor e esquece que fotos novas, conversas e contatos ainda dependem do [backup do celular](/pt/backup-do-celular-fotos-conversas-e-contatos-antes-de-perder-o) chegar inteiro ao destino antes de entrar na rotina do NAS.

---

## Perguntas frequentes

### Com que frequência preciso testar meus backups domésticos?
Uma verificação rápida de integridade e restauração de 2 ou 3 arquivos por mês (5 minutos) combinada com um teste de serviço/banco a cada trimestre já coloca sua casa muito acima da média de segurança. Um ensaio completo de recuperação de emergência uma vez por ano fecha o ciclo.

### Testar o backup na nuvem vai gerar custo extra de download?
Depende do provedor. Serviços com cobrança de saída de dados (egress) podem cobrar se você baixar centenas de gigabytes inteiros todo mês. Por isso, use restauração seletiva de poucos arquivos e `restic check --read-data-subset=5%` ou `10%`, mantendo o tráfego mínimo e previsível. Provedores sem taxa de egress (como Cloudflare R2) facilitam ainda mais testes frequentes.

### Posso usar o mesmo HD externo para testar a restauração?
Pode criar uma pasta temporária no computador principal ou em um pendrive/SSD sobressalente para receber os arquivos restaurados a partir do HD externo. Evite gravar a restauração dentro do próprio HD de backup para não misturar arquivos de teste com o repositório nem arriscar sobrescrever dados.

### O que faço se o teste de backup falhar?
Encare uma falha no teste como uma excelente notícia: você descobriu o problema enquanto os dados originais ainda existem. Corrija a causa (disco com erro SMART, caminho errado, dump quebrado ou retenção mal configurada), rode um novo backup limpo e repita o teste de restauração até passar sem avisos.

---

## Resumo prático para aplicar hoje

Escolha um horário tranquilo neste fim de semana, crie uma pasta `/tmp/teste-backup` e restaure três arquivos reais da última semana a partir da sua cópia mais importante. Abra cada um deles, anote quanto tempo levou e confira se você conseguiria repetir o processo sem o seu computador principal. Em menos de meia hora, seu backup deixa de ser uma promessa e passa a ser uma garantia testada.
