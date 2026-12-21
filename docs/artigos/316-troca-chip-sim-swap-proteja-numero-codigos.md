# Troca de chip (SIM swap): proteja o número que recebe os seus códigos

**Resposta direta:** No golpe da troca de chip (SIM swap), criminosos convencem a operadora de celular a transferir sua linha para um chip em poder deles (via engenharia social, dados vazados ou fraude interna), fazendo seu celular perder sinal subitamente enquanto eles recebem seus códigos SMS de bancos, WhatsApp e recuperação de e-mail. A defesa definitiva tem duas partes: retirar o SMS como segundo fator de todas as suas contas importantes (migrando para aplicativo autenticador, passkeys ou chave física) e proteger sua linha na operadora com senha de atendimento, PIN do chip e alertas imediatos caso o sinal caia sem motivo.

Muita gente acredita que o número de celular é uma "chave segura" porque o aparelho está no próprio bolso. O problema é que você não controla a rede da operadora: se alguém consegue portar ou emitir uma segunda via do seu chip (físico ou eSIM) em outra cidade, todos os SMS e ligações do seu número passam a cair no celular do golpista em questão de minutos. A boa notícia é que você pode neutralizar esse golpe hoje mesmo sem depender da operadora ser perfeita.

## Pontos-chave

1. **A melhor defesa contra SIM swap é não usar SMS para segurança:** migre e-mail principal, bancos, Apple/Google, Gov.br e redes sociais para aplicativo autenticador (TOTP) ou passkeys.
2. **Sinal de alerta imediato:** se o seu celular ficar subitamente em "Sem serviço" ou "Somente chamadas de emergência" em um local onde sempre há sinal (enquanto outras pessoas da mesma operadora estão normais), aja na mesma hora como possível SIM swap.
3. **Proteja a conta da operadora:** crie senha forte e única no aplicativo da Vivo, Claro ou TIM, ative 2FA na conta da operadora e, se disponível, solicite bloqueio de troca de chip sem validação presencial/biométrica.
4. **Blinde o WhatsApp e o e-mail principal:** com PIN de confirmação em duas etapas no WhatsApp e 2FA sem SMS no e-mail, mesmo que o chip seja clonado, o invasor bate em um muro.

## Como funciona o ataque de SIM swap na prática

O golpe quase sempre combina vazamento de dados pessoais com engenharia social na operadora:

1. O criminoso reúne seu nome completo, CPF, data de nascimento e endereço (dados comuns em vazamentos antigos).
2. Ele entra em contato com a operadora (ou usa um cúmplice em loja/revenda) alegando que "perdeu o celular" e solicita a emissão de um novo chip físico ou a ativação de um **eSIM** com o seu número.
3. Assim que a operadora conclui a transferência, o seu chip original perde sinal instantaneamente.
4. O golpista coloca o novo chip no aparelho dele e dispara "Esqueci minha senha" no seu e-mail, redes sociais, carteiras digitais e bancos que ainda aceitam redefinição por SMS.

## Camada 1 (A mais importante): elimine o SMS das contas críticas

Se nenhuma das suas contas importantes confia em SMS para entrar ou redefinir senha, o SIM swap perde quase todo o poder de destruição. Faça esta migração em 20 minutos:

1. **E-mail principal (Gmail, Outlook, iCloud, Proton):** remova o SMS como método principal de 2FA e ative aplicativo autenticador (Aegis, 2FAS, Ente Auth) ou [passkeys](/pt/passkeys-sem-misterio-o-que-sao-e-como-ativar-nas-contas-principais). Veja o roteiro completo em [e-mail principal é a chave de tudo](/pt/e-mail-principal-e-a-chave-de-tudo-como-blindar-a-conta-de-recuperacao).
2. **Contas bancárias e corretoras:** prefira token gerado dentro do próprio aplicativo do banco (protegido por biometria), reduza limites de Pix e ative notificações por e-mail/push conforme [proteja a conta do banco](/pt/proteja-a-conta-do-banco-limites-notificacoes-e-aparelho-confiavel).
3. **WhatsApp:** ative a **Confirmação em duas etapas (PIN de 6 dígitos + e-mail)** para impedir que o golpista registre sua conta mesmo recebendo o SMS.
4. **Gerenciador de senhas:** nunca use SMS como 2FA do seu [gerenciador de senhas](/pt/gerenciador-de-senhas-para-a-familia-comece-sem-travar-ninguem); use aplicativo autenticador ou chave física FIDO2.

## Camada 2: reforce a segurança na operadora e no aparelho

Mesmo retirando o SMS das contas críticas, você ainda quer dificultar ao máximo que alguém tome sua linha telefônica:

- **Acesso ao app da operadora:** use senha longa e única (gerada no cofre de senhas) no app Meu Vivo, Minha Claro ou Meu TIM, evitando que alguém entre no portal da operadora para pedir eSIM online.
- **Senha de atendimento / palavra de segurança:** verifique no atendimento da operadora se há opção de cadastrar senha de segurança ou trava extra para troca de chip e portabilidade.
- **Não exponha seu número principal em todo lugar:** evite publicar o número vinculado aos bancos em anúncios de classificados, currículos públicos ou cadastros de Wi-Fi de shopping.
- **Ative o PIN do chip SIM:** embora o PIN do SIM proteja contra roubo físico do aparelho (evitando que tirem o chip do seu celular roubado e coloquem em outro, complemento importante de [celular roubado: roteiro das primeiras 2 horas](/pt/celular-roubado-roteiro-das-primeiras-2-horas-na-ordem-certa)), ele é rápido de configurar e fecha a brecha física.

## O que fazer na hora se o seu sinal cair de forma suspeita

Se o celular perder sinal do nada em um lugar com cobertura normal (e reiniciar o aparelho não resolver em 2 minutos):

1. **Use o Wi-Fi imediatamente** para abrir seu e-mail principal e conferir se chegaram avisos de "troca de chip solicitada", "código de verificação" ou "novo login detectado".
2. **Ligue para a operadora de outro telefone** (de um familiar ou colega) e pergunte diretamente se houve solicitação de segunda via de chip, eSIM ou portabilidade na sua linha. Se houve, exija bloqueio imediato por fraude e anote o protocolo.
3. **Verifique seus bancos e encerre sessões ativas** nas contas que usam SMS, seguindo a ordem de contenção de [o que fazer nas primeiras 24h após um vazamento dos seus dados](/pt/o-que-fazer-nas-primeiras-24h-apos-um-vazamento-dos-seus-dados).
4. **Registre Boletim de Ocorrência e reclamação na Anatel** (pelo app Anatel Consumidor) com o protocolo da operadora caso a troca de chip tenha sido autorizada sem seu consentimento.

## Comparativo: SMS vs. alternativas resistentes a SIM swap

| Método de 2FA | Protege contra SIM swap? | Facilidade no dia a dia |
| --- | --- | --- |
| Código por SMS / ligação | Não (vulnerável a troca de chip) | Alta, mas insegura |
| App autenticador (TOTP: Aegis, 2FAS) | Sim (fica só no seu aparelho) | Alta e gratuita |
| Passkey (biometria do aparelho) | Sim (também bloqueia phishing) | Muito alta |
| Chave física USB/NFC (FIDO2) | Sim (máxima proteção) | Média (requer comprar par) |

## Perguntas frequentes

### Trocar o chip físico por eSIM impede o golpe de SIM swap?

Não impede completamente. O eSIM protege muito bem contra o **roubo físico do chip** (ninguém consegue ejetar a gavetinha do chip de um celular roubado e colocar em outro aparelho), mas o golpe de SIM swap acontece dentro do sistema da operadora, que pode emitir um novo QR Code de eSIM para o golpista se houver fraude. Por isso, sair do SMS como 2FA continua sendo a proteção mais forte.

### O plano pós-pago ou pré-pago é mais seguro contra troca de chip?

Nenhum dos dois é imune sozinho. Planos pós-pagos e controle costumam ter mais dados cadastrais e histórico de protocolos, mas também são alvos frequentes porque golpistas associam pós-pago a clientes com limite bancário maior. A segurança real vem de remover o SMS das contas financeiras e do e-mail principal.

### E se um banco ou serviço do governo só oferecer 2FA por SMS?

Quando um serviço ainda não suporta app autenticador ou passkey (infelizmente alguns ainda existem), minimize o impacto mantendo seu e-mail principal blindado sem SMS, reduzindo limites de transação nesse banco e ativando alertas de login por e-mail para perceber qualquer tentativa em segundos.
