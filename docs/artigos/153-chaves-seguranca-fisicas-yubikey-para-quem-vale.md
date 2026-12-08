# Chaves de segurança físicas (YubiKey e similares): para quem vale a pena

**Resposta direta:** Uma chave de segurança física FIDO2/WebAuthn (como YubiKey 5, YubiKey Security Key ou Google Titan) é o nível mais forte de proteção contra phishing que existe hoje porque valida criptograficamente o domínio real do site antes de liberar o login, tornando impossível cair em páginas falsas mesmo se você digitar a senha correta. Ela vale muito a pena para proteger contas de altíssimo impacto (seu e-mail principal, cofre de senhas, nuvem, GitHub, redes sociais profissionais e corretoras), mas exige obrigatoriamente comprar um par (duas chaves: uma principal e uma de reserva guardada em casa) para não se trancar fora das próprias contas em caso de perda ou furto.

## Pontos-chave

1. Diferente do SMS e até do código de 6 dígitos de aplicativo autenticador (TOTP), uma chave física FIDO2 não funciona em sites falsos (phishing): se o endereço for `g00gle.com` em vez de `google.com`, a chave simplesmente recusa assinar o login.
2. Nunca compre apenas 1 chave física se pretende usá-la como fator principal: compre sempre **2 chaves** (registre ambas em todas as contas importantes e guarde a segunda em local seguro em casa).
3. Para quem não quer gastar R$ 350 a R$ 900 em um par de chaves no Brasil, as **passkeys sincronizadas** no celular/gerenciador de senhas já entregam proteção antiphishing muito próxima a custo zero.
4. Nem todo banco brasileiro ou serviço local aceita chaves FIDO2 hoje; o uso mais inteligente é blindar primeiro a "raiz" da sua vida digital: e-mail principal, gerenciador de senhas, Apple/Google/Microsoft e contas de trabalho.
5. Chaves de linha básica (como YubiKey Security Key NFC, apenas FIDO2/U2F) custam menos da metade da YubiKey 5 Series e já resolvem 95% das necessidades domésticas.

## O que uma chave de segurança física faz que o aplicativo autenticador não faz

Quem já usa [autenticação em duas etapas com app e códigos de reserva](/pt/autenticacao-em-duas-etapas-app-chave-e-codigos-de-reserva-explicados) já está muito mais seguro do que quem usa SMS ou só senha. Porém, existe um ataque cada vez mais comum chamado **phishing em tempo real (AiTM, Adversary-in-the-Middle)**: você clica em um link falso idêntico ao Gmail ou Microsoft, digita sua senha e ainda digita o código de 6 dígitos do aplicativo autenticador; o servidor do golpista repassa tudo no mesmo segundo para o site verdadeiro e rouba sua sessão logada.

É exatamente esse golpe que a chave física (protocolo **FIDO2 / WebAuthn**) mata pela raiz. Quando você encosta a chave na porta USB ou no NFC do celular e toca o dedo no sensor metálico:

1. O navegador informa à chave o domínio exato da página aberta na barra de endereços.
2. A chave verifica internamente se possui uma credencial criptográfica vinculada àquele domínio exato.
3. A chave privada **nunca sai do chip interno** e você não digita código nenhum que possa ser copiado por um golpista. Se o site for um clone fraudulento, a chave não responde e o golpe falha mesmo que você tenha caído na isca visual.

## Para quem vale a pena comprar (e para quem não precisa gastar ainda)

No Brasil, chaves de segurança importadas têm custo relevante (entre R$ 180 e R$ 550 por unidade dependendo do modelo e dos impostos). Por isso, vale separar claramente quem realmente ganha retorno imediato desse investimento:

| Perfil de uso | Vale comprar chave física agora? | O que priorizar primeiro |
| --- | --- | --- |
| **Usuário comum que ainda repete senhas** | Ainda não | Instale um [gerenciador de senhas](/pt/gerenciador-de-senhas-para-a-familia-comece-sem-travar-ninguem), ative 2FA por app e crie [passkeys gratuitas](/pt/passkeys-sem-misterio-o-que-sao-e-como-ativar-nas-contas-principais) |
| **Quem gerencia finanças, patrimônio, CNPJ, criador de conteúdo ou dev** | **Sim, vale muito** | Um par de chaves FIDO2 na conta Google/Apple/Microsoft, e-mail principal, cofre de senhas, GitHub, Cloudflare e redes sociais |
| **Jornalistas, advogados, executivos ou pessoas visadas por golpes direcionados** | **Altamente recomendado** | Programa de Proteção Avançada do Google ou bloqueio estrito por FIDO2 com 2 ou 3 chaves |
| **Quem quer proteger a casa toda com baixo orçamento** | Opcional | Um único par de chaves só para a conta de e-mail principal e o cofre de senhas da família já blinda toda a recuperação |

Se você ainda não blindou o e-mail que recupera todas as suas contas, leia primeiro [o e-mail principal é a chave de tudo](/pt/e-mail-principal-e-a-chave-de-tudo-como-blindar-a-conta-de-recuperacao).

## Chave física vs. Passkey no celular: qual é a diferença real?

Muita gente fica em dúvida porque hoje tanto o Android/Google, quanto o iPhone/iCloud e gerenciadores como Bitwarden e 1Password oferecem **passkeys** usando exatamente o mesmo padrão criptográfico FIDO2/WebAuthn sem precisar comprar hardware extra.

* **Passkey sincronizada (no celular/cofre):** gratuita, superprática e também resistente a phishing. Porém, ela depende da segurança da sua conta na nuvem (Apple ID, Conta Google ou cofre de senhas) e do desbloqueio do aparelho.
* **Chave física dedicada (YubiKey / Titan / Token2):** fica completamente isolada do sistema operacional, não pode ser copiada nem sincronizada para fora do chip, funciona em qualquer computador emprestado ou recém-formatado (sem precisar logar na sua conta Apple/Google antes) e serve como **chave de entrada para o próprio cofre de senhas e para a conta Google/Apple** (resolvendo o dilema do ovo e da galinha!).

Na prática, os dois trabalham melhor juntos: use o **par de chaves físicas** nas 5 a 10 contas-raiz mais críticas (e-mail, gerenciador de senhas, conta Google/Apple/Microsoft, Cloudflare, GitHub, corretoras compatíveis) e use **passkeys + senhas do cofre** nas outras dezenas de sites do dia a dia.

## Como escolher o modelo certo sem pagar por recursos que você não vai usar

Antes de comprar, evite o erro mais comum: pagar o dobro pela YubiKey topo de linha achando que a versão básica é "menos segura" para login web. A criptografia FIDO2 é igual nas duas.

| Modelo / Família | Protocolos principais | Conectores | Faixa típica no Brasil (unidade) | Para quem serve |
| --- | --- | --- | --- | --- |
| **YubiKey Security Key (C NFC ou NFC)** | FIDO2 / WebAuthn + U2F | USB-C + NFC (ou USB-A + NFC) | R$ 180 a R$ 280 | **Melhor custo-benefício para 95% das pessoas** (e-mail, cofre, redes, Google, Microsoft, GitHub) |
| **YubiKey 5 Series (5C NFC / 5 NFC)** | FIDO2 + TOTP (32 a 64 slots) + OpenPGP + Smart Card PIV + SSH | USB-C + NFC ou USB-A + NFC | R$ 380 a R$ 580 | Profissionais de TI, administradores de servidor, assinatura GPG/SSH e quem quer guardar códigos TOTP na chave |
| **Google Titan Security Key** | FIDO2 / WebAuthn + U2F | USB-C + NFC ou USB-A + NFC | R$ 200 a R$ 350 | Simples e confiável, ótima integração com Conta Google e FIDO2 padrão |
| **Token2 / SoloKeys / Nitrokey (open source)** | FIDO2 (e TOTP/PGP em modelos específicos) | USB-C / NFC | R$ 160 a R$ 400 (geralmente importação) | Entusiastas de hardware/firmware aberto |

**Dica prática de conector:** hoje quase todo notebook recente e celular Android/iPhone 15+ usa **USB-C**, e praticamente todo smartphone moderno tem **NFC**. Comprar uma chave **USB-C + NFC** (e manter um adaptador USB-C para USB-A barato de R$ 15 na mochila para desktops antigos) costuma ser a escolha mais longeva.

## A regra obrigatória das 2 chaves (e como configurar sem se trancar fora)

O maior perigo de uma chave de segurança física não é um hacker quebrá-la: é **você perder a única chave junto com o chaveiro** e descobrir que desativou todos os outros métodos de recuperação.

Siga este protocolo à risca:

1. **Compre sempre 2 chaves (pode até misturar uma YubiKey 5 principal + uma Security Key mais barata de reserva).**
2. **Identifique fisicamente as duas:** coloque um anel colorido ou etiqueta discreta marcando qual é a **Chave A (uso diário)** e qual é a **Chave B (reserva em casa)**.
3. **Cadastre as duas chaves na mesma sessão em cada conta:** toda vez que adicionar a Chave A no Gmail, Bitwarden, Microsoft ou GitHub, cadastre a Chave B nos 30 segundos seguintes e nomeie claramente no painel da conta (`YubiKey-A-Chaveiro` e `YubiKey-B-CofreCasa`).
4. **Defina um PIN FIDO2 forte** (6 a 8 caracteres ou números não óbvios) na chave: assim, mesmo que alguém furte fisicamente a sua chave na rua, não consegue usar as credenciais *discoverable* (passkeys gravadas dentro dela) sem saber o PIN. Após 8 tentativas erradas de PIN, a chave se bloqueia automaticamente.
5. **Guarde a Chave B junto com os códigos de recuperação impressos** em um local seguro em casa (ou na casa de um familiar de confiança total, fora do mesmo imóvel em caso de incêndio ou furto residencial).
6. **Faça um teste real em aba anônima:** antes de remover o SMS ou o método antigo, abra uma janela anônima do navegador e confirme que consegue fazer login tanto com a Chave A quanto com a Chave B.

## Onde comprar com segurança (evite falsificações)

Nunca compre chaves de segurança usadas ou de vendedores desconhecidos em anúncios muito abaixo do preço oficial. Embora chaves FIDO2 legítimas possuam atestação criptográfica verificável (a própria Yubico oferece página oficial para verificar autenticidade do dispositivo), comprar diretamente da loja oficial do fabricante, distribuidores autorizados ou varejistas oficiais elimina o risco de hardware adulterado ou golpe.

## Perguntas frequentes (FAQ)

### Chaves físicas funcionam nos aplicativos de bancos brasileiros?

Na maioria dos bancos brasileiros (Itaú, Bradesco, Banco do Brasil, Nubank, Inter, Santander), o acesso ainda depende de aplicativo próprio, biometria do celular e token interno do banco, sem suporte a FIDO2. Mesmo assim, a chave física protege o **e-mail principal**, a **conta Google/Apple do aparelho** e o **gerenciador de senhas**, que são justamente os alvos usados para assumir contas e redefinir acessos.

### A chave de segurança física tem bateria? Ela estraga com o tempo?

Não tem bateria: ela puxa energia mínima da porta USB ou do campo eletromagnético do leitor NFC do celular apenas no segundo em que você encosta. Os modelos padrão da Yubico e similares são selados em plástico reforçado, resistentes à água (IP68) e esmagamento, durando facilmente 5 a 10 anos no chaveiro.

### Se eu perder minha chave principal na rua, quem achar consegue entrar nas minhas contas?

Não facilmente, por três camadas: primeiro, a chave não tem seu e-mail nem lista de sites escrita do lado de fora; segundo, para contas que ainda pedem senha + chave, o invasor não tem sua senha; terceiro, para contas com passkey residente na chave, o **PIN FIDO2** bloqueia o chip após 8 erros. Mesmo assim, assim que notar a perda, entre nas suas contas usando a **Chave B (reserva)** e revogue a Chave A perdida.

### Posso usar a mesma chave física em dezenas de sites diferentes?

Sim. No modo FIDO2 não residente (segundo fator clássico), uma única chave funciona em **número ilimitado** de sites porque o segredo é derivado por credencial. Já para passkeys residentes (*discoverable credentials*, login sem digitar usuário), chaves atuais armazenam de 25 a 100 credenciais internas (a linha YubiKey 5 com firmware 5.7+ suporta até 100 passkeys residentes).

## Fontes

* [FIDO Alliance: How FIDO2 and WebAuthn Prevent Phishing](https://fidoalliance.org/fido2/) (FIDO Alliance)
* [NIST SP 800-63B: Phishing-Resistant Authenticators (AAL3)](https://pages.nist.gov/800-63-4/sp800-63b.html) (NIST)
* [Yubico Documentation: Choosing a YubiKey and Genuine Verification](https://www.yubico.com/genuine/) (Yubico)
* [Google Safety Center: Advanced Protection Program and Titan Security Keys](https://landing.google.com/advancedprotection/) (Google)
