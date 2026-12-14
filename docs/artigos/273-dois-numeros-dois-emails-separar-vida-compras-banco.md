# Dois números, dois e-mails: separar vida pessoal, compras e banco

**Resposta direta:** Usar o mesmo e-mail e o mesmo número de celular para o banco, o Gov.br, as redes sociais, o cadastro da farmácia e lojas online cria um único ponto de falha: quando qualquer loja pequena vaza sua base de dados, golpistas já sabem exatamente qual e-mail e telefone atacarem para tentar invadir seu banco ou aplicar golpes no WhatsApp. Separar sua vida digital em dois (ou três) e-mails e, quando possível, dois números (ou aliases) reduz drasticamente o spam, facilita identificar golpes na hora e blinda suas contas financeiras contra vazamentos do dia a dia.

---

## Pontos-chave

1. **Separação mínima que qualquer pessoa consegue manter em 15 minutos:** tenha um **E-mail Cofre (Bancos, Gov.br e Imposto de Renda)** que nunca é digitado em lojas nem redes sociais, e um **E-mail Dia a Dia (Compras, Streaming, Newsletters e Cadastros)**.
2. **Use aliases de e-mail para lojas e testes:** serviços como SimpleLogin, Addy.io, Apple "Ocultar Meu E-mail" ou o recurso `+etiqueta` (`nome+loja@gmail.com`) permitem descobrir exatamente qual empresa vazou seu endereço e desligar o spam com um clique.
3. **Um segundo número (chip pré-pago barato ou eSIM dedicado) para bancos e 2FA**: que nunca fica no seu WhatsApp público nem em anúncios de classificados: bloqueia ataques de troca de chip (SIM swap) direcionados e ligações falsas de "central do banco".
4. **A regra da reação imediata:** se chegar um e-mail dizendo "Seu banco bloqueou sua conta" na sua caixa de **Compras**, você já sabe em 1 segundo que é **100% phishing**, sem nem precisar abrir a mensagem!

---

## Por que separar contas funciona melhor do que só ter senha forte

Mesmo quem usa um [gerenciador de senhas para a família](/pt/gerenciador-de-senhas-para-a-familia-comece-sem-travar-ninguem) sofre com vazamentos de cadastros de varejo, academias, aplicativos de entrega e sites antigos. Quando seu e-mail principal e seu número de WhatsApp estão espalhados em 200 bancos de dados:
- Sua caixa de entrada vira uma enxurrada de promoções, boletos falsos e phishing misturados com avisos reais do banco.
- Golpistas cruzam seu telefone de classificados/WhatsApp com seu CPF para tentar engenharia social na operadora (SIM swap) ou mandar cobranças convincentes.
- Se uma loja vaza seu e-mail, robôs imediatamente testam invasão no seu e-mail bancário.

A estratégia de **compartimentalização** (separar por nível de risco) resolve esse problema de forma simples e permanente.

---

## A arquitetura simples de 2 (ou 3) e-mails

Você não precisa gerenciar dez contas complicadas. Apenas **duas contas bem separadas** (ou três, se quiser isolar ainda mais o spam) já colocam você no topo da segurança digital prática:

| Camada | O que cadastrar aqui | Onde NUNCA digitar | Proteção obrigatória |
| :--- | :--- | :--- | :--- |
| **1. E-mail Cofre (Financeiro e Governo)** | Bancos, corretoras, Gov.br, Receita Federal, plano de saúde, seguro, gerenciador de senhas | Lojas online, redes sociais, cupons, Wi-Fi de shopping, newsletters, fóruns | Senha longa única + 2FA por app/chave física + códigos de reserva impressos (veja [blindar o e-mail principal](/pt/e-mail-principal-e-a-chave-de-tudo-como-blindar-a-conta-de-recuperacao)) |
| **2. E-mail Pessoal / Trabalho** | Família, amigos, escola dos filhos, médico, trabalho e serviços essenciais confiáveis | Sorteios, sites desconhecidos, downloads grátis | Senha única + 2FA por aplicativo |
| **3. E-mail Compras & Cadastros (ou Aliases)** | Lojas online, delivery, streaming, farmácia, ingressos, clubes de pontos, sites novos | Bancos, corretoras, Gov.br | Senha única + filtro automático de promoções |

**O efeito colateral maravilhoso:** sua caixa do **E-mail Cofre** recebe apenas 5 a 10 mensagens por mês (extratos, avisos legítimos de segurança e notas importantes). Zero spam. E qualquer aviso "do banco" que cair no e-mail de Compras é descartado na hora como golpe!

---

## Aliases de e-mail: o superpoder gratuito para compras e cadastros

Se você quer ir um passo além sem criar várias caixas de entrada, use **aliases (apelidos que encaminham para seu e-mail de Compras)**:
- **No iCloud+ (Apple):** o recurso **"Ocultar Meu E-mail"** gera um endereço aleatório único para cada loja com 1 toque no Safari/iPhone. Se aquela loja começar a mandar spam ou vazar seus dados, você desativa só aquele endereço.
- **No Android / Windows / qualquer provedor:** serviços como **SimpleLogin** (integrado ao Proton), **Addy.io** ou **Firefox Relay** oferecem planos gratuitos com aliases ilimitados ou dezenas de apelidos redirecionados para sua caixa de Compras.
- **Truque rápido no Gmail/Outlook (sem instalar nada):** `seunome+mercadolivre@gmail.com` entrega na mesma caixa `seunome@gmail.com`, mas permite criar filtros automáticos (embora golpistas modernos às vezes removam a parte do `+`, ainda ajuda muito a organizar recibos e [auditar assinaturas](/pt/assinaturas-e-cobrancas-escondidas-audite-apps-cartoes-e-operadora)).

---

## E os dois números de celular: como funciona na prática sem gastar caro

Hoje, quase todo smartphone moderno suporta **Dual SIM (1 chip físico + 1 eSIM)**. Isso permite aplicar a mesma lógica ao telefone:

1. **Número Público (WhatsApp, família, trabalho, cadastros, entregas, classificados):**
   - É o número que todo mundo conhece e que você coloca no cartão de visita, delivery e cadastros comuns.
2. **Número Privado / Bancário (chip secundário pré-pago ou eSIM de baixo custo):**
   - **Nunca é divulgado em redes sociais, WhatsApp comercial, OLX nem lojas.**
   - Cadastrado apenas nos bancos, corretoras e recuperação de contas críticas (sempre lembrando que, onde houver opção, **2FA por aplicativo autenticador ou Passkey** é ainda melhor do que SMS!).
   - **Cuidado essencial em chip pré-pago:** coloque um lembrete recorrente no calendário para fazer uma recarga mínima (ex.: R$ 10 a R$ 15) a cada 60 a 90 dias para a operadora **nunca cancelar e reciclar** o seu número secundário!
   - **Bônus de proteção contra furto:** se você tem um celular antigo confiável guardado em casa (o famoso "celular do banco em casa"), deixar esse chip bancário em casa reduz ainda mais o risco em caso de assalto na rua (veja [como proteger a conta do banco](/pt/proteja-a-conta-do-banco-limites-notificacoes-e-aparelho-confiavel)).

---

## Como migrar sem bagunçar tudo em um dia só

Não tente alterar 150 cadastros hoje à tarde. Faça a transição leve em 2 semanas:
1. **Dia 1 (15 minutos):** crie o seu novo **E-mail Cofre** (escolha um nome discreto que não seja fácil de adivinhar, sem usar seu ano de nascimento ou nome completo óbvio) com senha longa no gerenciador e 2FA por aplicativo.
2. **Semana 1 (30 minutos):** atualize o e-mail de cadastro **apenas nas 5 contas mais críticas** (seu banco principal, corretora, Gov.br, gerenciador de senhas e Apple/Google).
3. **Semana 2 em diante:** deixe seu e-mail antigo continuar sendo o e-mail de **Compras e Cadastros** (assim você não precisa alterar 100 lojas antigas!) e passe a usar aliases para qualquer site novo daqui para frente.

---

## Perguntas frequentes

### Vale a pena usar um provedor diferente para o E-mail Cofre (por exemplo, Gmail para compras e Proton/Tuta/Outlook para bancos)?
Sim! Usar provedores diferentes traz uma vantagem extra: se uma conta tiver problema temporário ou bloqueio automático, a outra continua 100% independente e funcional.

### Se eu criar o E-mail Cofre, devo deixá-lo logado no aplicativo de e-mail do celular que levo na rua?
Se você quer proteção extra contra furto de celular desbloqueado na rua, o ideal é **não deixar o E-mail Cofre aberto sem senha no celular da rua** (ou proteger o app de e-mail com bloqueio biométrico/pasta segura, ou acessá-lo apenas no computador de casa / celular secundário de casa).

### Preciso mesmo de dois chips se meus bancos já não usam SMS?
Se todos os seus bancos e contas críticas já usam token no aplicativo + biometria + 2FA por app autenticador (sem depender de SMS), ter um segundo chip torna-se **opcional** (embora continue útil para isolar cadastros e evitar ligações de spam/golpes no número bancário). Já os **dois e-mails** valem a pena para 100% das pessoas, custam zero reais e trazem benefício imediato.

---

## Próximo passo prático

Crie hoje o seu **E-mail Cofre** (gratuito, com nome discreto, senha longa salva no gerenciador e 2FA por aplicativo) e migre apenas seus bancos e o Gov.br para ele esta semana. Seu e-mail antigo vira automaticamente a caixa de compras e cadastros: em 20 minutos, você separa o que é vital do ruído diário da internet.
