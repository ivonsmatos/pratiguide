# Como apagar de verdade um celular, notebook ou HD antes de vender

**Resposta direta:** Apenas deletar arquivos ou formatar rápido não apaga seus dados de forma definitiva. Antes de vender, doar ou reciclar um aparelho, faça o backup completo, desconecte todas as contas e travas antirroubo (Buscar iPhone, Conta Google, Microsoft), apague o dispositivo pelo método adequado ao tipo de armazenamento (redefinição de fábrica em celulares modernos criptografados, apagamento seguro/criptográfico em SSDs ou sobrescrita completa em HDs mecânicos) e confira na tela inicial de boas-vindas se nenhuma conta permaneceu vinculada.

---

## Pontos-chave

1. Em celulares modernos (Android e iPhone) e Macs com chip Apple Silicon/T2, o armazenamento já é criptografado por padrão: a redefinição de fábrica destrói a chave de criptografia, tornando os dados irrecuperáveis na prática.
2. Nunca pule a remoção das contas e travas de ativação (iCloud/Buscar, Proteção de Redefinição de Fábrica do Google e BitLocker/Conta Microsoft), ou o comprador não conseguirá usar o aparelho e pedirá devolução.
3. Em SSDs e notebooks Windows/Linux, prefira **criptografar o disco inteiro antes de formatar** (ou usar o comando **Secure Erase / Sanitize** do fabricante) em vez de fazer múltiplas passadas de sobrescrita que desgastam o SSD sem garantia total.
4. Em HDs mecânicos (HDDs) antigos não criptografados, a formatação rápida apenas apaga o índice: faça uma formatação completa com sobrescrita de zeros (`format /p:1`, `dd`/`shred` ou ferramenta do fabricante) antes de passar adiante.

---

## Por que "apagar tudo e esvaziar a lixeira" não protege você

Quando você exclui uma foto ou faz uma **formatação rápida** em um HD antigo, o sistema operacional não limpa os dados gravados no disco. Ele apenas marca aquele espaço como "disponível para uso futuro". Até que arquivos novos passem exatamente por cima daqueles blocos, qualquer programa gratuito de recuperação de arquivos consegue restaurar documentos, comprovantes bancários, fotos da família e credenciais salvas em poucos minutos.

O detalhe que muita gente não sabe é que **o método certo de apagamento depende do tipo de mídia** (celular, SSD ou HD mecânico). Aplicar técnica antiga de HD em SSD pode desgastar a unidade sem limpar blocos reservados; já esquecer de sobrescrever um HD antigo entrega seus arquivos de bandeja.

---

## Regra zero: o que fazer ANTES de apagar qualquer aparelho

Antes de clicar em "Apagar tudo", passe por estes cinco itens para não perder dados próprios nem travar o comprador:

1. **Faça e confira o backup:** salve fotos, documentos, conversas de WhatsApp e chaves de acesso seguindo a rotina de [backup do celular](/pt/backup-do-celular-fotos-conversas-e-contatos-antes-de-perder-o). Só apague o aparelho antigo depois de confirmar que o backup abriu corretamente no aparelho novo ou no computador.
2. **Transfira seus aplicativos autenticadores (2FA):** se você usa Google Authenticator, Authy, Aegis, Microsoft Authenticator ou token de banco, migre as contas e confirme que os códigos estão funcionando no celular novo antes de resetar o antigo.
3. **Retire o chip físico (SIM), o cartão microSD e remova o eSIM:** é muito comum vender celular esquecendo um cartão microSD de 128 GB cheio de fotos no slot lateral.
4. **Desative o bloqueio de ativação e desvincule o aparelho da sua conta:** se você formatar pelo modo de recuperação sem remover a conta Google ou Apple antes, o aparelho fica bloqueado para o comprador.
5. **Desative aplicativos bancários e desautorize o dispositivo:** remova o aparelho antigo da lista de dispositivos confiáveis do banco, e-mail principal e WhatsApp.

---

## Como apagar um iPhone ou iPad com segurança

Os iPhones usam criptografia de hardware permanente. Ao executar o apagamento oficial, o sistema destrói as chaves criptográficas internas e elimina o acesso aos dados de forma definitiva.

1. Vá em **Ajustes > [Seu nome] > Buscar > Buscar iPhone** e desative (será pedida sua senha da Conta Apple).
2. Volte para **Ajustes > [Seu nome]** e toque em **Finalizar Sessão** (sair do iCloud).
3. Se estiver trocando para Android, desative também o **iMessage** e o **FaceTime** nos ajustes para não perder SMS depois.
4. Vá em **Ajustes > Geral > Transferir ou Redefinir o iPhone > Apagar Conteúdo e Ajustes**.
5. Confirme a remoção de eSIM (se não for mantê-lo) e aguarde o aparelho reiniciar na tela branca de **"Olá" (Hello)**.

Quando aparecer a tela "Olá" sem pedir sua senha do iCloud, o iPhone está limpo e pronto para entrega.

---

## Como apagar um celular Android com segurança

Os celulares Android modernos (a partir do Android 10 em diante) vêm com criptografia baseada em arquivo habilitada de fábrica. O cuidado principal aqui é remover a Conta Google antes do reset para não disparar o **FRP (Factory Reset Protection)**.

1. Confirme que a criptografia está ativa (em **Configurações > Segurança**, aparelhos modernos já vêm criptografados por padrão).
2. Desative o bloqueio de tela (PIN/biometria) e remova sua **Conta Google** (e Conta Samsung/Xiaomi, se houver) em **Configurações > Contas**.
3. Retire o chip físico e o cartão microSD.
4. Vá em **Configurações > Sistema > Opções de redefinição > Limpar todos os dados (redefinição para configuração original)** (em Samsung: **Gerenciamento geral > Restaurar > Restaurar padrão de fábrica**).
5. Aguarde reiniciar até a tela inicial de escolha de idioma ("Bem-vindo").

Se o aparelho for um Android muito antigo (anterior ao Android 6, sem criptografia nativa), ative a criptografia nas configurações de segurança *antes* de fazer a redefinição de fábrica.

---

## Como apagar um notebook Windows (SSD ou HD)

No Windows 10 e 11, o processo seguro envolve dois passos simples: limpar a unidade com limpeza de dados ativa e desvincular o PC da sua Conta Microsoft.

### Passo 1: Ative a criptografia (BitLocker / Criptografia de Dispositivo) se ainda não estiver ativa
Se o disco do notebook nunca foi criptografado, ativar a **Criptografia de Dispositivo** ou o **BitLocker** antes da formatação (ou usar a opção de limpeza completa abaixo) impede recuperação residual.

### Passo 2: Use a restauração do Windows com "Limpar dados" ativado
1. Vá em **Configurações > Sistema > Recuperação > Restaurar o PC** (no Windows 10: **Atualização e Segurança > Recuperação**).
2. Escolha **Remover tudo**.
3. Na tela de configurações adicionais, clique em **Alterar configurações** e ative **"Limpar dados?"** (isso leva mais tempo do que o reset rápido, mas limpa a unidade para impedir recuperação fácil).
4. Se o Windows pedir, escolha **Reinstalação local** ou **Download na nuvem** e conclua até aparecer a tela inicial de configuração de região/idioma. Nesse ponto, **desligue o notebook** (não faça login novamente).

### Passo 3: Remova o notebook da sua Conta Microsoft
Acesse `account.microsoft.com/devices` pelo navegador do celular ou outro PC e clique em **Remover dispositivo** para desvincular a máquina da sua conta e do "Localizar meu dispositivo".

---

## Como apagar um Mac (Apple Silicon ou Intel)

- **Macs com chip Apple Silicon (M1, M2, M3, M4) ou Intel com chip T2 (macOS Monterey ou superior):**
  1. Saia do iCloud / Buscar Mac (**Ajustes do Sistema > [Seu nome] > Finalizar Sessão**).
  2. Vá em **Ajustes do Sistema > Geral > Transferir ou Redefinir > Apagar Conteúdo e Ajustes**.
  3. O Assistente de Apagamento destrói criptograficamente o volume de dados e reinicia o Mac pronto para o novo dono em poucos minutos.
- **Macs Intel mais antigos (sem chip T2):** saia do iCloud, iMessage e Buscar, reinicie em **Modo de Recuperação (`Cmd + R`)**, abra o **Utilitário de Disco**, apague o disco principal (ativando FileVault antes se nunca esteve criptografado) e reinstale o macOS.

---

## Como apagar HDs externos, HDDs internos e SSDs avulsos

Quando você vai vender ou doar um disco solto, escolha o método exato para a tecnologia dele:

| Tipo de mídia | Método seguro recomendado | O que NÃO fazer |
| :--- | :--- | :--- |
| **HDD mecânico (HD tradicional)** | Formatação completa (desmarcar "Formatação rápida") com 1 passada de zeros (`format X: /fs:ntfs /p:1` no Windows ou `shred -n 1 -z` / `dd if=/dev/zero` no Linux) | Formatação rápida apenas (deixa os dados recuperáveis) |
| **SSD (SATA ou NVMe)** | **ATA Secure Erase / NVMe Format (Sanitize)** via utilitário do fabricante (Samsung Magician, Crucial Storage Executive, Kingston SSD Manager, `nvme format`) ou criptografia prévia + destruição da chave | Rodar 7 passadas de `shred` (desgasta o SSD e não alcança blocos reservados de *over-provisioning*) |
| **Pendrive / Cartão microSD** | Criptografar e formatar, ou sobrescrever 1 vez o espaço livre completo (se continha documentos muito sensíveis, prefira não vender mídia barata usada) | Confiar apenas em apagar os arquivos no Windows Explorer |
| **HD ou SSD com defeito / morto** | Se o disco não liga mais para ser apagado e tinha dados sensíveis (IR, senhas, fotos íntimas), faça **destruição física** antes de enviar para descarte eletrônico | Vender disco "com defeito para retirada de peças" contendo dados não criptografados |

Uma única passada de zeros em um HDD moderno já torna os dados irrecuperáveis por qualquer software comercial ou doméstico; não há necessidade de rodar "35 passadas" que levam dias inteiros.

---

## Checklist final de 2 minutos antes de entregar o aparelho

- [ ] Backup conferido e abrindo corretamente em outro dispositivo.
- [ ] Aplicativos 2FA (autenticadores) e tokens bancários migrados para o aparelho novo.
- [ ] Chip físico (SIM), eSIM e cartão microSD removidos.
- [ ] Contas Apple / Google / Microsoft desvinculadas e "Buscar" desativado.
- [ ] Aparelho apagado pelo método adequado (fábrica/criptográfico/sobrescrita) e parado na tela inicial de boas-vindas ("Olá" / "Bem-vindo" / escolha de idioma).

---

## Perguntas frequentes

### Vale a pena usar programas pagos que prometem "apagamento militar de 35 passadas"?
Não. Em HDs mecânicos modernos, uma única passada completa de zeros já sobrescreve os dados de forma eficaz; em SSDs, várias passadas apenas desgastam as células de memória flash sem limpar áreas internas de realocação, onde o comando **Secure Erase / Sanitize** (ou criptografia de disco completo) é muito superior e gratuito.

### Se o meu HD já estava criptografado com BitLocker, FileVault ou LUKS, ainda preciso sobrescrever?
Se a criptografia cobria o **disco inteiro** desde o início (e não apenas o espaço usado depois de anos de uso sem criptografia), destruir o cabeçalho/chave criptográfica e formatar já deixa o conteúdo ilegível como ruído aleatório. Ainda assim, rodar um Secure Erase rápido em SSD ou 1 passada de zeros em HDD traz tranquilidade extra se você tiver tempo.

### Posso doar ou reciclar um HD antigo que já está fazendo barulho (batendo agulha)?
Se o disco continha dados pessoais sem criptografia e não permite mais ser apagado por software, **não entregue inteiro**. Em HDs mecânicos, abrir a carcaça e danificar/riscar os pratos internos (com óculos de proteção, pois alguns pratos de notebook são de vidro e estilhaçam) ou perfurar a unidade antes de levar ao ponto de coleta de lixo eletrônico garante que ninguém recupere seus arquivos.

---

## Conclusão prática

Apagar um aparelho antes de vender leva menos tempo do que lidar com o risco de exposição de fotos, documentos e contas. Siga a ordem fixa: **backup conferido > desvinculação de contas e 2FA > remoção de SIM/microSD > apagamento adequado ao tipo de disco > confirmação na tela de boas-vindas**. Assim você entrega o equipamento pronto para o novo dono e dorme tranquilo.
