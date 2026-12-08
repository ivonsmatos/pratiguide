# Senhas vazadas: como descobrir se a sua apareceu e o que trocar primeiro

**Resposta direta:** Para saber com segurança se seu e-mail ou alguma senha antiga apareceu em vazamentos conhecidos, consulte serviços auditados e reconhecidos como o **Have I Been Pwned (`haveibeenpwned.com`)** e o verificador nativo do seu **gerenciador de senhas** (Bitwarden, 1Password, Apple Senhas ou Gerenciador do Google). Se confirmar exposição, não precisa entrar em pânico nem trocar 100 contas de uma vez: aja por ordem de impacto, trocando imediatamente o **e-mail principal**, **bancos/pagamentos**, **cofre de senhas** e qualquer site onde você **reutilizou a mesma senha**, sempre ativando 2FA ou passkey em seguida.

## O essencial em quatro pontos

1. **Quase todo brasileiro com e-mail antigo já apareceu em pelo menos um vazamento** de loja, fórum ou aplicativo de anos atrás; o perigo real não é o vazamento isolado, mas o **reaproveitamento da mesma senha** em vários sites (*credential stuffing*).
2. **Nunca digite sua senha atual em sites aleatórios desconhecidos** que prometem "testar se sua senha é segura"; use apenas ferramentas confiáveis com consulta anônima por prefixo de hash (*k-anonymity*), como o *Pwned Passwords* do Have I Been Pwned ou o relatório interno do seu gerenciador de senhas.
3. **Ordem de prioridade importa:** trocar a senha de uma loja de roupas antes de trocar a senha do seu **e-mail principal** (usado para recuperar todas as outras contas) deixa a porta principal escancarada.
4. Depois de limpar a crise, elimine o risco pela raiz adotando uma senha exclusiva gerada por máquina para cada conta seguindo [Gerenciador de senhas para a família: comece sem travar ninguém](/pt/gerenciador-de-senhas-para-a-familia-comece-sem-travar-ninguem).

## Por que uma senha vazada em um site pequeno derruba sua conta importante

Quando uma loja online antiga ou um aplicativo de entregas sofre invasão, os invasores roubam o banco de dados de e-mails e senhas e vendem ou publicam essas listas em fóruns clandestinos. Em seguida, programas automatizados pegam cada par `seu-email@gmail.com + MinhaSenha123` e testam automaticamente em centenas de serviços valiosos (Gmail, Mercado Livre, Amazon, Netflix, Instagram, corretoras e bancos).

Esse ataque automático se chama **credential stuffing** (preenchimento de credenciais). Se você usava a mesma senha (ou variações óbvias como `Casa2023!` e `Casa2024!`) no site vazado e no seu e-mail ou Instagram, os robôs entram na sua conta em segundos sem precisar quebrar criptografia alguma.

## Como verificar com segurança se seus dados vazaram (3 métodos confiáveis)

| Ferramenta confiável | O que verifica | Como funciona com privacidade |
| :--- | :--- | :--- |
| Have I Been Pwned (`haveibeenpwned.com`) | Se o seu **endereço de e-mail** apareceu em bancos de dados vazados (mostra qual empresa vazou, em que ano e quais campos saíram: e-mail, senha, telefone, endereço) | Você informa apenas o endereço de e-mail; nunca pede sua senha! Mantido pelo pesquisador de segurança Troy Hunt e usado por governos e empresas |
| Pwned Passwords (`haveibeenpwned.com/Passwords`) ou relatório do Bitwarden / 1Password | Se uma **senha específica** já apareceu em listas vazadas (mesmo que não ligada ao seu e-mail) | Usa o protocolo *k-anonymity*: envia apenas os primeiros 5 caracteres do hash SHA-1, sem jamais revelar sua senha completa pela rede |
| Verificação de Senhas do Google / Apple Senhas / Firefox Monitor | Alerta automaticamente se alguma senha salva no seu navegador ou iCloud apareceu em novos vazamentos | Roda integrado ao próprio cofre do navegador ou sistema operacional |

**Alerta vermelho:** desconfie de anúncios em redes sociais ou mensagens de WhatsApp oferecendo "verifique seu CPF e senhas vazadas clicando aqui" pedindo cadastro completo ou pagamento via Pix. O Have I Been Pwned e os alertas nativos do seu navegador/gerenciador de senhas são gratuitos e oficiais.

## Apareceu em vazamentos? Siga a ordem de troca em 4 níveis

Ao consultar seu e-mail no Have I Been Pwned, não se assuste se aparecerem 4, 6 ou 10 vazamentos antigos (como Adobe 2013, Canva 2019, Wattpad 2020, Deezer etc.). Olhe primeiro a coluna **"Compromised data"** (dados comprometidos): se vazou apenas e-mail e nome (sem senha), o risco principal é aumento de spam e tentativas de phishing. Se vazou **Passwords (senhas)**, siga rigorosamente esta escada de prioridades:

### Nível 1: Troque HOJE (primeiros 15 minutos)
1. **Seu e-mail principal e e-mail de recuperação** (Gmail, Outlook, iCloud, Proton): quem controla seu e-mail pode redefinir a senha de praticamente qualquer conta da sua vida!
2. **Seu gerenciador de senhas** (caso suspeite de qualquer exposição da senha-mestra).
3. **Contas financeiras, bancos, corretoras e carteiras digitais** (Mercado Pago, PicPay, PayPal, apps de banco).
4. **Conta `gov.br`:** ela dá acesso a Receita Federal, INSS, assinatura digital, CNH e dados sensíveis.

### Nível 2: Troque ainda esta semana
5. **Lojas onde há cartão de crédito salvo** (Amazon, Mercado Livre, Shopee, iFood, Uber, companhias aéreas e programas de milhas).
6. **Redes sociais e mensageiros** (Instagram, Facebook, LinkedIn, WhatsApp PIN, Telegram) para impedir sequestro de perfil e golpes contra seus contatos.
7. **Conta da operadora de celular e provedor de internet:** criminosos usam acessos de operadora para aplicar golpe de troca de chip (*SIM swap*).

### Nível 3: Troque ou encerre a conta
8. **O próprio site que sofreu o vazamento:** se você ainda usa o serviço, coloque uma senha única nova. Se é uma conta velha de 2016 que você nunca mais vai usar, entre lá, solicite a exclusão da conta (direito garantido pela LGPD) e remova seus dados salvos.

### Nível 4: Encerre sessões ativas e ative 2FA / Passkey
Trocar a senha às vezes **não desconecta automaticamente** quem já estava logado no aplicativo ou navegador! Em cada conta do Nível 1 e Nível 2:
- Procure a opção **"Sair de todos os dispositivos"** ou **"Gerenciar dispositivos conectados"** e remova qualquer aparelho desconhecido.
- Confira se não criaram **regras de encaminhamento automático de e-mail** no seu Gmail/Outlook (um truque comum de invasores para continuar lendo seus códigos de recuperação mesmo depois que você troca a senha!).
- Ative **autenticação em duas etapas (2FA por aplicativo autenticador ou chave física)** ou **Passkey**.

## Como criar uma senha nova que você não vai esquecer nem reutilizar

Esqueça regras ultrapassadas de 2005 como "trocar `a` por `@` e colocar o ano no fim" (`M@ria2025!`). Tanto o NIST (Instituto Nacional de Padrões e Tecnologia dos EUA) quanto o CERT.br recomendam duas práticas muito mais fortes:

1. **Para todas as contas do dia a dia:** deixe o seu **gerenciador de senhas** gerar uma senha totalmente aleatória de **16 a 20 caracteres** exclusiva para cada site. Você nunca precisa memorizá-la.
2. **Para as 2 ou 3 senhas que você realmente precisa digitar de cabeça** (senha-mestra do cofre, e-mail principal, desbloqueio do computador): use uma **frase-senha (passphrase)** longa com 4 ou 5 palavras aleatórias sem ligação lógica entre si (por exemplo: `tucano-telhado-caneca-nuvem-84`). Ela é facilíssima de digitar, quase impossível de quebrar por força bruta e 100% única.

## Cuidado com e-mails de chantagem citando sua senha vazada antiga

Se você receber um e-mail assustador dizendo *"Eu invadi sua webcam, gravei você e aqui está a prova: sua senha é XXXXX; pague US$ 900 em Bitcoin em 24 horas"*, respire fundo e **não pague nada!**

Esse é o golpe clássico de **sextortion automatizado**: o golpista apenas baixou uma lista antiga de senhas vazadas de 2016 ou 2019 e disparou o mesmo texto para 500 mil pessoas inserindo a senha antiga no cabeçalho para provocar pânico. Ninguém invadiu sua câmera. Apenas confira se você ainda usa aquela senha antiga em algum lugar (se usar, troque na hora!), marque o e-mail como spam/phishing e siga em paz.

## Perguntas frequentes

### Devo trocar todas as minhas senhas a cada 90 dias mesmo sem vazamento?
Não! As diretrizes atuais do NIST (SP 800-63B) abandonaram a recomendação antiga de troca periódica obrigatória a cada 3 meses, porque isso levava as pessoas a escolherem senhas mais fracas e previsíveis (`Senha1`, `Senha2`, `Senha3`). Hoje a regra de ouro é: **use senhas longas e exclusivas para cada site + 2FA, e troque imediatamente apenas quando houver indício de vazamento ou comprometimento**.

### O Have I Been Pwned mostra qual foi a minha senha que vazou?
Não, por segurança! O site mostra apenas **em qual vazamento** seu e-mail apareceu, a data do incidente e quais tipos de dados estavam no pacote (ex.: senhas, nomes, telefones). Se quiser saber se uma senha específica sua está em listas públicas, use o campo separado *Pwned Passwords* ou o relatório interno do seu gerenciador de senhas.

### Posso pedir para remover meu e-mail de um vazamento antigo?
Infelizmente, uma vez que um banco de dados foi copiado e espalhado pela internet, não existe botão mágico para "apagar" essas cópias do mundo. O que torna o vazamento inofensivo é **nunca reutilizar aquela senha** (assim a senha vazada não abre mais nenhuma porta), manter **2FA / Passkeys ativos** e desconfiar de e-mails ou SMS suspeitos que usem seus dados vazados para tentar aplicar golpes.

### O que fazer se eu descobrir agora que invadiram meu e-mail ou Instagram?
Troque imediatamente a senha por outro aparelho seguro, encerre todas as sessões ativas, verifique números de telefone e e-mails de recuperação cadastrados (para ter certeza de que o invasor não colocou o e-mail dele como recuperação!), revise regras de encaminhamento no webmail e ative 2FA por aplicativo. Se houve furto físico do aparelho envolvido, siga também [Celular roubado: roteiro das primeiras 2 horas, na ordem certa](/pt/celular-roubado-roteiro-das-primeiras-2-horas-na-ordem-certa).

## Fontes consultadas

- Have I Been Pwned (`haveibeenpwned.com`): banco público auditado de violações de dados e protocolo *k-anonymity* do Pwned Passwords.
- NIST Special Publication 800-63B (Digital Identity Guidelines): recomendações modernas sobre comprimento de senhas, ausência de rotação arbitrária e checagem contra listas de senhas comprometidas.
- CERT.br (NIC.br): Fascículo de Autenticação em Duas Etapas e Senhas da Cartilha de Segurança para Internet.

## Próximo passo

Digite agora seus endereços de e-mail pessoais no `haveibeenpwned.com`, anote qualquer conta crítica que ainda use senha repetida e complete sua revisão usando o [Gerador de Checklist de Segurança](/pt/ferramentas/checklist-seguranca-homelab). Em seguida, proteja sua conexão fora de casa lendo [Wi-Fi público, do hotel e do aeroporto: o que fazer e o que nunca fazer](/pt/wi-fi-publico-do-hotel-e-do-aeroporto-o-que-fazer-e-o-que-nunca-fazer) e explore [Segurança Digital Prática](/pt/seguranca-digital-pratica).
