# Chaves SSH e acesso sem senha fraca: segurança nos servidores de casa

**Resposta direta:** Substituir o login por senha no SSH por chaves criptográficas Ed25519 elimina ataques de força bruta no seu homelab e torna o acesso diário muito mais rápido: basta gerar um par de chaves no seu computador com `ssh-keygen -t ed25519`, copiar a chave pública para o servidor com `ssh-copy-id`, testar o login em uma nova aba sem fechar a sessão atual e só então desativar `PasswordAuthentication` e `PermitRootLogin` no `/etc/ssh/sshd_config`.

Quem administra mini PCs, Raspberry Pi, Proxmox ou máquinas virtuais Linux em casa costuma começar digitando a mesma senha curta toda vez que abre o terminal. Mesmo em rede local, manter login SSH por senha abre espaço para movimentação lateral se algum computador da casa for infectado, e se a porta SSH algum dia for alcançada por engano, robôs testam milhares de senhas por hora. Com chaves SSH, você ganha segurança de nível profissional em menos de 10 minutos e nunca mais precisa ficar decorando senhas de servidor.

## Pontos-chave

1. Use o algoritmo moderno **Ed25519** (`ssh-keygen -t ed25519`), mais rápido, curto e seguro do que chaves RSA antigas.
2. Proteja a chave privada com uma **passphrase** salva no seu gerenciador de senhas: mesmo se alguém copiar seu notebook, a chave continua inutilizável sem a frase secreta.
3. **Regra de ouro contra bloqueio:** nunca feche o terminal SSH atual enquanto altera `/etc/ssh/sshd_config`; abra uma segunda janela, teste o login com chave e só então encerre a sessão antiga.
4. Combine chaves SSH com acesso remoto via VPN privada (WireGuard ou Tailscale) em vez de expor a porta 22 na internet.

## Como funcionam as chaves SSH (em 30 segundos)

Uma chave SSH vem sempre em par:

- **Chave privada (`~/.ssh/id_ed25519`):** fica guardada exclusivamente no seu computador pessoal. Nunca envie esse arquivo por e-mail, WhatsApp ou Git.
- **Chave pública (`~/.ssh/id_ed25519.pub`):** você pode copiar à vontade para quantos servidores quiser dentro do arquivo `~/.ssh/authorized_keys`.

Quando você se conecta, o servidor desafia seu computador matematicamente; só quem possui a chave privada correspondente consegue provar a identidade sem jamais transmitir o segredo pela rede. Se está montando sua infraestrutura agora, vale alinhar este passo com [o que é homelab e como começar do zero](/pt/o-que-e-homelab-e-como-comecar-do-zero-com-o-que-voce-ja-tem).

## Passo 1: gere seu par de chaves Ed25519 no computador pessoal

No Windows (PowerShell), macOS ou Linux, rode:

```bash
ssh-keygen -t ed25519 -C "notebook-principal-homelab"
```

1. Pressione **Enter** para aceitar o caminho padrão (`~/.ssh/id_ed25519`).
2. Digite uma **passphrase forte** (recomendado) e guarde-a no seu gerenciador de senhas. Em sistemas com `ssh-agent`, você só digita a passphrase uma vez por sessão.
3. Confirme que dois arquivos foram criados: `id_ed25519` (privada) e `id_ed25519.pub` (pública).

## Passo 2: envie a chave pública para o servidor

### No Linux ou macOS
```bash
ssh-copy-id -i ~/.ssh/id_ed25519.pub usuario@192.168.1.50
```

### No Windows (PowerShell)
Como o Windows não inclui `ssh-copy-id` nativamente, use este comando único:

```powershell
type $env:USERPROFILE\.ssh\id_ed25519.pub | ssh usuario@192.168.1.50 "mkdir -p ~/.ssh && chmod 700 ~/.ssh && cat >> ~/.ssh/authorized_keys && chmod 600 ~/.ssh/authorized_keys"
```

### Teste imediato antes de mexer em qualquer configuração
Abra um novo terminal e rode:

```bash
ssh usuario@192.168.1.50
```

Se entrou direto (pedindo apenas a passphrase da chave local, e não a senha da conta Linux do servidor), a chave pública está funcionando corretamente.

## Passo 3: desative login por senha e root direto com segurança

Agora que a chave funciona, endureça o daemon SSH no servidor **mantendo uma segunda sessão aberta como rede de segurança**:

1. Crie um arquivo limpo em `/etc/ssh/sshd_config.d/99-homelab-hardening.conf` (em Ubuntu 22.04+, Debian 12+ e Proxmox, arquivos `.conf` nessa pasta têm precedência limpa sem bagunçar o arquivo principal):

```text
PasswordAuthentication no
KbdInteractiveAuthentication no
PermitRootLogin prohibit-password
PubkeyAuthentication yes
MaxAuthTries 3
```

2. Valide a sintaxe antes de reiniciar o serviço (se houver erro de digitação, ele avisa na hora):

```bash
sudo sshd -t
```

3. Se não retornou nenhum erro, recarregue o serviço:

```bash
sudo systemctl reload ssh
```
*(Em algumas distribuições como Debian/Arch, o nome do serviço é `sshd`.)*

4. **Sem fechar a sessão atual**, abra um **novo terminal** no seu computador e teste:
   - Login normal com chave (`ssh usuario@192.168.1.50`) -> deve funcionar.
   - Tentativa forçada sem chave (`ssh -o PubkeyAuthentication=no usuario@192.168.1.50`) -> deve retornar `Permission denied (publickey)`.

## Passo 4: organize apelidos no `~/.ssh/config`

Para não decorar IPs nem portas de cada máquina do homelab, crie ou edite `~/.ssh/config` no seu computador pessoal:

```text
Host proxmox
  HostName 192.168.1.50
  User root
  IdentityFile ~/.ssh/id_ed25519

Host docker-vm
  HostName 192.168.1.51
  User admin
  IdentityFile ~/.ssh/id_ed25519
```

A partir de agora, basta digitar `ssh docker-vm` no terminal para entrar com segurança em menos de 1 segundo.

## Boas práticas extras para servidores domésticos

| Camada | Recomendação prática | Por que importa |
| --- | --- | --- |
| Exposição externa | Nunca abra porta 22 no roteador | Use VPN privada ([WireGuard ou Tailscale](/pt/acesso-remoto-seguro-ao-homelab-vpn-tailscale-e-o-que-evitar-expor)) |
| Chave reserva | Cadastre 2 chaves (PC principal + celular/chave física) | Evita ficar trancado se o notebook quebrar |
| Usuário dedicado | Use usuário comum com `sudo` em vez de `root` | Melhor rastreabilidade e menos erro acidental |
| Backup | Salve a chave privada criptografada no cofre de senhas | Recuperação imediata ao trocar de computador |
| Auditoria | Revise `~/.ssh/authorized_keys` a cada 6 meses | Remove chaves de aparelhos antigos ou vendidos |

Combine essa proteção com a [rotina mensal de manutenção do homelab](/pt/rotina-mensal-de-manutencao-do-homelab-em-menos-de-uma-hora) e mantenha seus backups em dia conforme [backup 3-2-1 no homelab](/pt/backup-3-2-1-no-homelab-a-regra-que-evita-perder-tudo-de-uma-vez).

## Perguntas frequentes

### Se eu perder meu notebook, fico trancado fora do servidor para sempre?

No homelab físico, não: você sempre tem acesso pelo console físico (monitor + teclado no mini PC) ou pelo console web do [Proxmox VE](/pt/proxmox-ve-passo-a-passo-virtualizacao-gratuita-em-casa) nas VMs. Ainda assim, manter uma segunda chave pública reserva cadastrada (ou a chave privada com passphrase salva no seu gerenciador de senhas) economiza muito tempo em caso de troca de aparelho.

### Posso usar a mesma chave pública em todas as minhas VMs e servidores de casa?

Para um homelab doméstico, usar uma chave Ed25519 por **dispositivo cliente** (uma chave do seu notebook, outra do desktop, outra do celular) em todos os seus servidores internos é uma prática limpa e fácil de revogar: se perder o celular, basta apagar a linha dele no `authorized_keys` dos servidores sem mexer nas chaves do notebook.

### Preciso trocar a porta padrão 22 do SSH depois de ativar chaves?

Se o SSH fica restrito à rede local e à sua VPN (sem porta aberta no roteador), mudar da porta 22 para outra porta não adiciona segurança real e só atrapalha sua memória. A proteção verdadeira vem de desativar senhas (`PasswordAuthentication no`), usar chaves Ed25519 e manter o servidor fora da internet pública.
