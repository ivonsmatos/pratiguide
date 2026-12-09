# Backup de fotos da família à prova de ransomware e de celular quebrado

**Resposta direta:** Sincronizar fotos automaticamente no Google Fotos, iCloud ou OneDrive protege contra um celular quebrado ou furtado, mas não protege sozinho contra ransomware, apagamento acidental sincronizado ou bloqueio súbito da sua conta na nuvem. Um backup de fotos da família verdadeiramente à prova de desastres aplica a regra 3-2-1 com imutabilidade: mantenha as fotos no celular/computador (cópia 1), tenha uma cópia local em casa com snapshots somente leitura ou HD externo que fica desconectado na gaveta após copiar (cópia 2, imune a ransomware) e uma cópia externa fora de casa (nuvem ou HD na casa de um familiar, cópia 3) revisada trimestralmente com um teste real de restauração.

## Pontos-chave

1. **Sincronização NÃO é backup:** se você apagar um álbum sem querer no celular ou se um vírus criptografar a pasta sincronizada no computador, a nuvem (iCloud/OneDrive/Google Drive) replica a exclusão ou o arquivo criptografado para todos os aparelhos em segundos.
2. **O maior inimigo oculto das fotos de família é o "falso backup" na nuvem única:** milhares de pessoas já perderam 15 anos de memórias porque tiveram a Conta Google/Apple invadida, suspensa por erro automatizado ou esqueceram de pagar o cartão vencido por meses.
3. **A defesa mais barata e 100% à prova de ransomware é o HD externo "frio" (offline):** um vírus rodando no Windows jamais consegue criptografar um HD externo que está **desplugado** dentro da gaveta!
4. **No homelab, snapshots imutáveis (ZFS/Btrfs) + Immich** entregam conveniência igual à do Google Fotos com controle total em casa, desde que complementados por uma cópia externa fora do mesmo imóvel (contra incêndio ou furto).
5. **Teste a restauração 2 vezes por ano:** escolha 3 fotos aleatórias de 2019 e 2024 no seu backup externo e confirme que abrem em resolução original (não miniaturas borradas!).

## Os 4 cenários reais que destroem décadas de fotos da família

Antes de escolher ferramentas, olhe para os quatro desastres mais comuns no dia a dia brasileiro e veja o que realmente protege contra cada um:

| Desastre real | Nuvem sincronizada (Google Fotos / iCloud) protege? | HD externo conectado 24h no PC protege? | **Estratégia 3-2-1 + Offline/Imutável protege?** |
| --- | --- | --- | --- |
| **Celular caiu no chão, na água ou foi furtado** | **Sim** (se o upload automático estava ativo e você tem acesso à conta) | Não (se você não copiou do celular recentemente) | **Sim** (upload automático local/nuvem + cópia periódica) |
| **Ransomware (vírus sequestrador) no Windows/Mac** | **Não garantido** (criptografa pastas sincronizadas e sobrescreve arquivos!) | **Não!** (ransomware criptografa todos os HDs USB e drives de rede `Z:` conectados!) | **Sim!** (HD offline na gaveta + snapshots ZFS somente leitura são intocáveis!) |
| **Conta Google/Apple invadida ou bloqueada por engano** | **Não!** (você perde o acesso à nuvem inteira de uma vez) | Sim (se as fotos foram baixadas antes) | **Sim!** (você mantém cópia independente local em arquivos JPEG/HEIC/MP4 comuns) |
| **Incêndio, enchente ou furto dentro de casa** | **Sim** (está em datacenter fora da sua casa) | **Não** (vai embora junto com o PC) | **Sim!** (cópia criptografada na nuvem ou HD guardado na casa de um familiar) |

## O plano prático em 2 níveis (escolha conforme sua estrutura)

### Nível A: Sem homelab (para qualquer família com celular + notebook)

Você não precisa saber Linux nem ter servidor para blindar todas as fotos da família gastando pouco:

1. **Cópia 1 (Dia a dia + Nuvem imediata):** mantenha o upload automático do celular em **qualidade original** no Google Fotos, iCloud Fotos ou Proton Drive (garantindo sua conta protegida com [autenticação em duas etapas](/pt/autenticacao-em-duas-etapas-app-chave-e-codigos-de-reserva-explicados) e e-mail blindado). Isso resolve o risco de celular quebrado ou roubado hoje.
2. **Cópia 2 (HD Externo Offline "na gaveta", à prova de ransomware e bloqueio de conta!):** compre 1 HD externo USB de 2 TB ou 4 TB (R$ 350 a R$ 550) exclusivo para o arquivo da família. **Uma vez por mês ou a cada 2 meses**, plugue o HD no computador, copie as fotos novas do trimestre organizadas por ano/mês (`2026/2026-03_Viagem/`) ou exporte periodicamente do Google Fotos via **Google Takeout**, confira que os arquivos abrem e **EJETE E DESPLUGUE O CABO USB**, guardando o HD em local seguro!
3. **Cópia 3 (Fora de casa):** a cada 6 meses, atualize um segundo HD externo que fica guardado na casa dos seus pais/irmão (criptografado com VeraCrypt ou BitLocker para privacidade) ou mantenha uma cópia criptografada independente em nuvem de arquivamento barata (como Backblaze B2 ou Cloudflare R2).

### Nível B: Com Homelab / NAS (autonomia total + conveniência de aplicativo)

Se você já tem um mini PC ou NAS em casa, essa é a arquitetura mais confortável e resiliente que existe:

1. **Cópia 1 (Celular + Immich no servidor local):** o aplicativo do [Immich](/pt/immich-alternativa-self-hosted-ao-google-fotos-sem-abrir-mao-da-busca) envia automaticamente todas as fotos e vídeos originais do celular da família assim que chegam no Wi-Fi de casa (sem limite artificial de 15 GB!).
2. **Cópia 2 (Snapshots imutáveis no NAS):** os datasets onde ficam as fotos rodam em OpenZFS com **snapshots diários somente leitura** (veja [ZFS para iniciantes](/pt/zfs-para-iniciantes-snapshots-scrub-e-por-que-ele-protege-dados)). Mesmo se um notebook infectado tentar apagar ou criptografar o compartilhamento SMB do NAS, você restaura tudo em 10 segundos!
3. **Cópia 3 (Backup criptografado fora de casa):** uma tarefa automatizada com **Restic**, **BorgBackup** ou **rclone crypt** envia semanalmente apenas os arquivos novos criptografados ponta a ponta para um bucket externo (Backblaze B2, Hetzner Storage Box ou NAS na casa de um familiar via Tailscale).

## 5 armadilhas que fazem famílias perderem fotos mesmo achando que tinham backup

* **Armadilha 1: Deixar o Google Fotos no modo "Economia de armazenamento" sem guardar o original.** A compressão altera permanentemente a nitidez de fotos antigas e vídeos 4K. Se puder, preserve o original ao menos na sua cópia local em HD!
* **Armadilha 2: Achar que fotos mandadas no WhatsApp estão "salvas".** O WhatsApp comprime brutalmente a resolução das fotos (removendo também data e metadados EXIF) e apaga mídias antigas se o backup do chat falhar. Para preservar memórias importantes trocadas em família, envie como **"Documento"** ou colete os arquivos originais periodicamente (confira [backup do celular](/pt/backup-do-celular-fotos-conversas-e-contatos-antes-de-perder-o)).
* **Armadilha 3: Fazer "Cortar e Colar" (Mover) em vez de "Copiar".** Se a energia cair ou o cabo USB desconectar no meio de um "Mover" do celular para o HD, você pode perder fotos nos dois lados. Sempre **copie**, confira o tamanho e a abertura dos arquivos no destino e só depois libere espaço no celular!
* **Armadilha 4: Esquecer o HD externo parado por 8 anos sem ligar.** Discos rígidos mecânicos e especialmente **SSDs/pen drives** guardados sem energia por muitos anos podem sofrer degradação de carga (especialmente flash NAND barata de pen drives e cartões SD, que **nunca** devem ser usados como arquivo único de longo prazo!). Ligue e verifique seu HD de arquivo pelo menos a cada 3 a 6 meses.
* **Armadilha 5: Pasta caótica sem organização.** Use uma convenção simples de pastas por ano e mês conforme detalhamos em [organizar o arquivo da família](/pt/organizar-o-arquivo-da-familia-nomes-de-arquivo-pastas-e-backup), facilitando achar qualquer ano na hora de imprimir um [livro da família](/pt/monte-um-livro-da-familia-simples-texto-fotos-e-arvore-para-imprimir).

## Como fazer o "Teste de Desastre" em 5 minutos duas vezes por ano

No primeiro domingo de janeiro e de julho, faça este teste rápido:

1. Escolha 1 foto de 5 anos atrás e 1 vídeo do mês passado.
2. Tente abrir ambos diretamente a partir da sua **Cópia 2 (HD offline)** e da sua **Cópia 3 (nuvem ou backup criptografado)** sem usar a galeria do celular.
3. Confirme que você ainda lembra (e tem anotada na sua folha de emergência) a senha de descriptografia do HD externo ou da nuvem! Um backup criptografado sem senha anotada com segurança é igual a não ter backup.

## Perguntas frequentes (FAQ)

### Pen drive ou cartão microSD serve para guardar backup de fotos da família por anos?

**Não use pen drive nem cartão microSD como única cópia de longo prazo.** Memórias flash baratas falham sem aviso prévio e perdem dados silenciosamente se ficarem anos na gaveta sem alimentação elétrica. Use discos rígidos externos (HDD) de marca confiável, armazenamento em nuvem confiável ou NAS com verificação de integridade (scrub ZFS), sempre em **pelo menos dois locais distintos**.

### Se eu ativar o iCloud Fotos ou Google Fotos e depois clicar em "Liberar espaço" no celular, fico só com 1 cópia?

**Sim!** Quando você usa "Liberar espaço" no celular, o arquivo original é apagado do aparelho e passa a existir **apenas na nuvem** daquela empresa (1 única cópia!). Por isso é tão importante baixar/exportar periodicamente para um HD externo offline ou usar o Immich em casa em paralelo antes de apagar do telefone.

### Como baixar todas as minhas fotos do Google Fotos de uma vez para colocar no HD externo?

Use o serviço oficial gratuito **Google Takeout** (`takeout.google.com`): desmarque tudo, marque apenas **Google Fotos** (você pode escolher anos específicos para não gerar um arquivo único gigante demais), escolha formato `.zip` em partes de 10 GB e extraia os originais diretamente para o seu HD externo offline.

### Vídeos longos do celular ocupam espaço demais: devo apagá-los ou comprimir?

Evite comprimir vídeos de momentos insubstituíveis (primeiros passos dos filhos, entrevistas dos avós) com conversores agressivos que destroem a imagem. Um HD externo de 4 TB guarda facilmente dezenas de milhares de fotos e centenas de horas de vídeo Full HD/4K por um custo único baixo. Antes de comprimir memórias boas, faça uma faxina removendo apenas vídeos duplicados, gravações acidentais de bolso e capturas de tela descartáveis!

## Fontes

* [CISA (Cybersecurity and Infrastructure Security Agency): StopRansomware Guide and Offline Immutable Backups](https://www.cisa.gov/stopransomware) (CISA)
* [CERT.br / NIC.br: Cartilha de Segurança para Internet (Backups e Proteção contra Ransomware)](https://cartilha.cert.br/) (CERT.br / NIC.br)
* [Google Takeout Help: How to Download Your Google Data](https://support.google.com/accounts/answer/3024190) (Google)
* [Immich Official Documentation: Backup and Storage Strategy](https://immich.app/docs/administration/backup-and-restore/) (Immich Project)
