# Criptografia de disco no notebook: BitLocker, FileVault e LUKS sem drama

**Resposta direta:** Ativar a criptografia completa de disco no notebook (BitLocker no Windows, FileVault no macOS ou LUKS no Linux) protege 100% dos seus arquivos, fotos, planilhas financeiras e sessões salvas no navegador caso o computador seja furtado, roubado ou esquecido em um táxi ou aeroporto. Sem a criptografia, qualquer pessoa pode tirar o SSD em dois minutos, plugar em outro computador e ler tudo sem saber sua senha do Windows ou Linux; com ela ligada, o disco vira um bloco ilegível de dados embaralhados, e o único cuidado obrigatório é guardar a chave de recuperação em dois lugares seguros fora do próprio notebook.

## Pontos-chave

1. **Senha de login NÃO protege seus arquivos sozinha:** se o disco não estiver criptografado, basta dar boot por um pen drive Linux ou remover o SSD e conectar em um case USB para copiar todos os seus documentos, senhas do navegador e declarações de IRPF.
2. **Impacto de desempenho hoje é praticamente zero:** processadores modernos (Intel, AMD e Apple Silicon) trazem instruções dedicadas em hardware (AES-NI / criptografia integrada no chip), fazendo a criptografia rodar de forma transparente sem deixar o notebook lento.
3. **A chave de recuperação é o ponto que separa tranquilidade de pesadelo:** uma atualização de BIOS, falha no chip TPM ou esquecimento de senha pode pedir a chave de recuperação no boot; salve-a no seu gerenciador de senhas e em papel guardado em casa antes de qualquer outra coisa.
4. **Windows Home também tem proteção nativa ("Criptografia de Dispositivo"), mas com ressalvas:** confira nas configurações do Windows se a proteção está realmente ativa e não apenas "aguardando ativação" vinculada a uma conta Microsoft que você nem usa.
5. **Criptografia de disco protege contra acesso físico desligado, não substitui backup:** se o SSD morrer ou você perder a chave de recuperação, ninguém no mundo consegue descriptografar os dados, portanto mantenha sempre seu backup atualizado fora do notebook.

## Por que todo notebook deveria sair da caixa com disco criptografado

Muita gente confia na tela de login com senha ou digital do notebook achando que isso tranca os arquivos dentro do disco. Na verdade, a senha de login apenas impede a entrada no sistema operacional em execução. Se alguém furtar sua mochila no carro, no hotel ou no transporte público, basta abrir a tampa inferior com uma chave Philips, retirar o SSD M.2 e ligá-lo em um adaptador USB de R$ 50 em outro computador.

Em menos de cinco minutos, quem está com o disco sem criptografia acessa:

* Fotos pessoais e documentos escaneados (RG, CPF, CNH, contratos, exames médicos e declarações de Imposto de Renda).
* Perfis e bancos de dados de navegadores, cookies de sessão e arquivos baixados na pasta Downloads.
* Planilhas de trabalho, arquivos de clientes e chaves SSH ou credenciais corporativas (um risco gigante para quem faz [trabalho remoto seguro em casa](/pt/trabalho-remoto-seguro-em-casa-vpn-da-empresa-wi-fi-e-tela-bloqueada)).

Com a **criptografia de disco completo (Full Disk Encryption)** ativada, todos os dados gravados no SSD são automaticamente cifrados com algoritmo AES-128 ou AES-256. Se o disco for arrancado e plugado em outra máquina, o invasor encontra apenas ruído matemático indecifrável.

## Comparativo rápido: BitLocker, FileVault e LUKS

Cada sistema operacional principal oferece uma solução nativa, gratuita e auditada pela indústria. Você não precisa instalar programas pagos de terceiros:

| Sistema | Ferramenta nativa | Onde fica a chave padrão | Requisito principal | Melhor prática de recuperação |
| :--- | :--- | :--- | :--- | :--- |
| **Windows 10/11 Pro** | **BitLocker** | Chip TPM 2.0 + chave de 48 dígitos | TPM 2.0 (presente em quase todo PC desde 2018) | Salvar chave de 48 dígitos no gerenciador de senhas + papel em casa |
| **Windows 10/11 Home** | **Criptografia de Dispositivo** | Conta Microsoft + TPM 2.0 | Login com conta Microsoft + Modern Standby/TPM | Conferir chave em `account.microsoft.com/devices/recoverykey` + cópia offline |
| **macOS** | **FileVault** | Secure Enclave + senha do usuário | Qualquer Mac moderno (Apple Silicon ou Intel) | Guardar chave alfanumérica de recuperação fora do Mac (cofre + papel) |
| **Linux (Ubuntu, Fedora, Mint, Debian)** | **LUKS / dm-crypt** | Frase-senha digitada no boot (ou TPM2 + PIN) | Escolher "Criptografar instalação" ao instalar | Usar passphrase longa memorável + backup do cabeçalho LUKS |

## Como ativar sem drama no Windows (BitLocker e Criptografia de Dispositivo)

### Passo 1: Verifique o estado atual antes de mexer

Abra o menu Iniciar, digite **`BitLocker`** ou **`Criptografia de dispositivo`**:

* No **Windows Pro / Education / Enterprise:** clique em **Gerenciar BitLocker**. Se a unidade `C:` estiver marcada como "BitLocker desativado", clique em **Ativar BitLocker**.
* No **Windows Home:** vá em **Configurações > Privacidade e segurança > Criptografia de dispositivo**. Se o botão estiver desligado, ative-o (pode exigir entrar com uma conta Microsoft no perfil administrador para fazer o backup inicial da chave).

**Atenção ao estado "Aguardando ativação":** muitos notebooks novos vendidos no Brasil vêm com o SSD pré-criptografado de fábrica, mas com uma chave aberta ("clear key") até você vincular a conta ou concluir a ativação no BitLocker. Para ter certeza absoluta, abra o Prompt de Comando ou PowerShell como Administrador e rode:

```powershell
manage-bde -status C:
```

Procure duas linhas essenciais na saída:
* **Status da Conversão:** `Totalmente Criptografado`
* **Status da Proteção:** `Proteção Ativada`

Se `Status da Proteção` aparecer como `Proteção Desativada`, o disco **ainda não está protegido de verdade** contra furto físico!

### Passo 2: Guarde a chave de recuperação de 48 dígitos corretamente

Ao ativar o BitLocker, o Windows pergunta onde salvar a chave de recuperação de 48 números. **Nunca salve o arquivo `.txt` apenas dentro do próprio notebook criptografado!** Faça duas cópias:

1. Salve os 48 dígitos (junto com o ID da chave e o nome do notebook) como uma nota segura no seu [gerenciador de senhas da família](/pt/gerenciador-de-senhas-para-a-familia-comece-sem-travar-ninguem).
2. Imprima ou anote à mão com calma em um papel guardado na sua pasta de documentos importantes em casa (assim você recupera o acesso mesmo se perder o notebook e o celular ao mesmo tempo).

### Passo 3: Escolha o modo de criptografia

Se o notebook é novo ou você acabou de formatar, a opção **"Criptografar apenas o espaço em disco usado"** é muito mais rápida (leva poucos minutos). Se o notebook já foi usado por meses ou anos com documentos sensíveis que depois foram apagados, escolha **"Criptografar a unidade inteira"** para proteger também setores antigos marcados como livres.

### Dica extra para Windows: suspenda o BitLocker antes de atualizar BIOS

Atualizações de BIOS/UEFI ou troca de hardware podem alterar as medições de integridade do chip TPM 2.0 e fazer o Windows pedir a tela azul da chave de recuperação no boot seguinte. Se você tiver a chave salva, isso não é problema (basta digitar os 48 números uma vez). Para evitar até esse susto, em **Gerenciar BitLocker** clique em **Suspender proteção** antes de atualizar a BIOS; o Windows reativa automaticamente após o reinício.

## Como ativar sem drama no macOS (FileVault)

Nos Macs com chip Apple Silicon (M1, M2, M3, M4), o armazenamento interno já vem criptografado em hardware de fábrica, mas ativar o **FileVault** vincula essa chave diretamente à sua senha de login para que ninguém consiga extrair os dados sem autenticar.

1. Abra **Ajustes do Sistema > Privacidade e Segurança > FileVault**.
2. Clique em **Ativar**.
3. Escolha como prefere recuperar o acesso caso esqueça a senha:
   * **Criar uma chave de recuperação e não usar minha Conta Apple (iCloud):** opção recomendada para quem busca máxima privacidade e controle próprio. Anote a chave exibida na tela no seu gerenciador de senhas e em papel guardado em casa.
   * **Permitir que minha Conta Apple desbloqueie o disco:** prático para usuários menos técnicos, desde que sua Conta Apple esteja bem protegida com autenticação em duas etapas e senha única forte.
4. Confirme e pronto. Em Macs modernos a ativação é quase instantânea e não trava o uso do computador.

## Como ativar sem drama no Linux (LUKS / dm-crypt)

No Linux, a criptografia nativa usa **LUKS2 (Linux Unified Key Setup)**, extremamente madura, auditada e respeitada no mundo inteiro.

### Melhor momento: durante a instalação do sistema

Ao contrário de Windows e macOS, converter uma partição raiz Linux já instalada para LUKS sem formatar é arriscado e trabalhoso. A forma "sem drama" é:

1. Faça backup completo da sua pasta `/home` (documentos, fotos, chaves SSH) em um HD externo seguindo a lógica do [backup de fotos e arquivos à prova de desastres](/pt/backup-de-fotos-da-familia-a-prova-de-ransomware-e-de-celular-quebrado).
2. Durante o instalador do Ubuntu, Fedora, Linux Mint ou Debian, marque **"Criptografar a nova instalação para segurança" (Use LVM / ZFS with encryption)**.
3. Crie uma **frase-senha (passphrase)** forte e fácil de digitar no boot (por exemplo, quatro ou cinco palavras aleatórias separadas por hífen, conforme nosso guia de [como criar uma senha forte que você realmente consegue lembrar](/pt/como-criar-uma-senha-forte-que-voce-realmente-consegue-lembrar)).

**Atenção ao layout do teclado no boot do Linux:** antes do sistema carregar completamente, o prompt do LUKS às vezes usa layout de teclado americano (US) mesmo que você tenha instalado em ABNT2. Evite usar `ç`, acentos ou o símbolo `\` / `?` na passphrase do LUKS para não ficar trancado fora por causa de tecla trocada! Prefira letras minúsculas/maiúsculas sem acento, números e hífen `-`.

### Protegendo também o cabeçalho LUKS (dica de ouro)

No LUKS, todos os metadados que permitem desbloquear o disco ficam em uma pequena área chamada **LUKS header**. Se esse cabeçalho corromper por queda de energia ou setor defeituoso, nem a senha certa abre o disco. Faça backup dele uma vez após instalar e guarde em local seguro fora do notebook:

```bash
# Identifique a partição criptografada (ex.: /dev/nvme0n1p3)
lsblk -f

# Gere o backup do cabeçalho LUKS em um pen drive externo seguro
sudo cryptsetup luksHeaderBackup /dev/nvme0n1p3 --header-backup-file /media/usuario/PENDRIVE/luks-header-notebook.img
```

## O que a criptografia de disco NÃO faz (não caia em falsa segurança)

Entender os limites evita sustos e decisões erradas:

* **Não protege com o notebook desbloqueado e ligado:** se você sai da mesa no café ou entrega o notebook desbloqueado para assistência técnica, qualquer pessoa acessa tudo normalmente. Configure bloqueio automático de tela para **2 a 5 minutos** e sempre trave a tela (`Win + L` no Windows, `Ctrl + Cmd + Q` no Mac) ao levantar.
* **Não impede malware ou ransomware:** se você executar um arquivo malicioso logado na sua conta, o vírus lê e criptografa seus arquivos normalmente porque o disco já está montado e desbloqueado para o sistema. Mantenha [atualizações automáticas](/pt/atualizacoes-automaticas-a-defesa-gratuita-que-quase-todo-mundo-adia) e backup offline em dia.
* **Não substitui criptografia de nuvem ou HDs externos:** o BitLocker/FileVault/LUKS protege o disco interno do notebook; se você leva documentos sensíveis em pen drive ou HD externo, criptografe o disco externo também (BitLocker To Go no Windows, APFS Criptografado no Mac ou VeraCrypt para uso entre Windows/Mac/Linux).

## Checklist rápido para concluir hoje em 10 minutos

* [ ] Conferir se a criptografia de disco está **totalmente ativa** (não apenas "aguardando ativação").
* [ ] Testar uma reinicialização normal do notebook após ativar.
* [ ] Salvar a chave de recuperação (ou passphrase LUKS) em **dois locais seguros fora do notebook** (gerenciador de senhas + cópia física em casa).
* [ ] Ativar bloqueio automático de tela ao fechar a tampa e após 3 minutos de inatividade.
* [ ] Confirmar que os arquivos mais importantes do notebook existem também em backup externo atualizado.

## Perguntas frequentes (FAQ)

### Se eu ativar BitLocker ou FileVault, vou perder os arquivos que já estão no notebook?

Não. Tanto o BitLocker no Windows quanto o FileVault no macOS criptografam o disco em segundo plano preservando 100% dos seus arquivos e programas instalados. Mesmo assim, é boa prática fazer backup dos documentos mais importantes antes de ativar pela primeira vez, caso haja falta de energia ou falha de disco durante o processo.

### O que acontece se eu esquecer a senha e também perder a chave de recuperação?

Os dados ficam **permanentemente inacessíveis**. Não existe "senha mestre secreta" da Microsoft, Apple ou da assistência técnica para abrir um disco criptografado sem a chave. Você conseguirá formatar o SSD e voltar a usar o notebook normalmente, mas tudo que estava nele sem backup externo será perdido. Por isso guardar a chave de recuperação fora do notebook é obrigatório.

### Criptografar o SSD deixa o notebook mais lento ou gasta mais bateria?

Em notebooks fabricados nos últimos 10 anos, a diferença prática de velocidade e bateria é imperceptível (geralmente abaixo de 1% a 3% em testes sintéticos), porque a criptografia AES é processada diretamente por circuitos dedicados dentro do processador.

### Preciso desativar a criptografia antes de levar o notebook na assistência técnica?

Se o reparo não exige acesso ao sistema operacional (como troca de tela, bateria, dobradiça ou limpeza interna), **mantenha a criptografia ligada** e apenas faça um backup antes de entregar a máquina. Se o técnico precisar testar o sistema, prefira criar uma conta temporária sem dados pessoais ou retirar/clonar o SSD antes quando possível, nunca entregando sua chave de recuperação.

## Fontes

* [Microsoft Learn: BitLocker Overview and Recovery Key Guide](https://learn.microsoft.com/en-us/windows/security/operating-system-security/data-protection/bitlocker/) (Microsoft)
* [Apple Support: Protect Data on Your Mac with FileVault](https://support.apple.com/guide/mac-help/protect-data-on-your-mac-with-filevault-mh11785/mac) (Apple)
* [ArchWiki / cryptsetup: dm-crypt and LUKS Disk Encryption Best Practices](https://wiki.archlinux.org/title/Dm-crypt) (Arch Linux Documentation)
* [CERT.br / NIC.br: Cartilha de Segurança para Internet (Criptografia e Proteção de Dispositivos)](https://cartilha.cert.br/) (CERT.br / NIC.br)
