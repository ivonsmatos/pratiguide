# Phishing por e-mail, SMS e WhatsApp: teste prático para reconhecer

**Resposta direta:** Para reconhecer phishing em menos de 15 segundos, ignore o logotipo e o tom alarmista da mensagem e faça o **teste dos 3 pontos**: confira o domínio real do link (olhando o que vem imediatamente antes da primeira barra `/`), verifique se há urgência artificial exigindo clique imediato e **nunca use o link recebido** para conferir um problema real. Em vez disso, feche a mensagem e abra o aplicativo oficial do banco, dos Correios ou do serviço digitando o endereço você mesmo.

## O essencial em quatro pontos

1. Phishing não precisa mais ter erros grosseiros de português: hoje os golpistas copiam o visual exato de bancos, Correios, Receita Federal, operadoras e streamings.
2. O sinal mais confiável está no **domínio real** do remetente e do link: `banco-seguro.atualiza-cpf.com` pertence a `atualiza-cpf.com`, nunca ao banco.
3. Um gerenciador de senhas atua como detector automático de phishing: ele **se recusa a preencher sua senha** em sites falsos mesmo quando a página parece idêntica à original.
4. Clicar por engano em um link de phishing raramente infecta um celular atualizado sozinho; o perigo real acontece quando você digita senhas, códigos SMS, dados do cartão ou instala um arquivo APK fora da loja oficial.

## Como o phishing funciona hoje (e por que o olho nu falha)

Durante muitos anos, a dica padrão para identificar golpes era procurar textos mal escritos e logotipos borrados. Esse tempo acabou. Hoje, páginas falsas de bancos, portais `.gov.br`, cobranças de pedágio, entregas dos Correios e avisos de bloqueio de conta são clonadas pixel por pixel em poucos minutos e disparadas em massa por e-mail, SMS (*smishing*) e WhatsApp.

O objetivo do phishing é quase sempre um de três:
1. **Roubar credenciais:** convencer você a digitar seu e-mail, senha e código 2FA em uma página clonada.
2. **Roubar dinheiro ou dados de cartão:** cobrar uma "taxa de liberação alfandegária" falsa via Pix ou cartão de crédito (muito comum no golpe das encomendas retidas).
3. **Instalar malware ou acesso remoto:** induzir o download de um arquivo `.apk` no Android, um falso "boleto.zip" ou "nota-fiscal.exe" no Windows.

Como o visual da mensagem não prova mais autenticidade, você precisa de um método objetivo e mecânico que funcione igual no computador e no celular.

## O teste prático de 15 segundos para qualquer mensagem suspeita

Antes de tocar em qualquer botão ou link recebido por e-mail, SMS ou WhatsApp, passe a mensagem por este checklist rápido:

| Verificação | O que parece legítimo | Sinal claro de phishing |
| :--- | :--- | :--- |
| 1. Domínio real do link | `correios.com.br/rastreamento` ou `gov.br/receitafederal` | `correios-taxa-entrega.net`, `gov-br-regulariza.xyz` ou encurtadores (`bit.ly`) |
| 2. E-mail do remetente | Endereço oficial curto (`@banco.com.br`), mesmo expandindo os detalhes | Nome de exibição "Suporte Banco", mas e-mail real `suporte194@gmail.com` ou domínio estranho |
| 3. Pressão de tempo | Aviso informativo que pede para conferir direto no app oficial | "Sua conta/CPF será bloqueado em 2 horas", "Última chance antes de multa" |
| 4. Tipo de pedido | Nunca pede senha, token SMS nem taxa surpresa por link de SMS | Pede senha do app, código de 6 dígitos, foto de documento ou Pix urgente |
| 5. Formato do anexo | Fatura consultada dentro do portal oficial ou PDF esperado de remetente conhecido | Arquivos `.zip`, `.rar`, `.html`, `.exe`, `.scr` ou `.apk` enviados de surpresa |

## Como ler um endereço (URL) do jeito certo para nunca ser enganado

Os golpistas contam com o fato de as pessoas lerem endereços da esquerda para a direita. Aprenda a regra de ouro das URLs: **o dono verdadeiro do site é sempre o bloco imediatamente antes da primeira barra simples (`/`)** depois de `https://`.

Compare estes três exemplos reais de truques usados todos os dias:
- `https://www.meubanco.com.br/seguranca/login` -> O domínio real é **`meubanco.com.br`** (oficial).
- `https://meubanco.com.br.confirmacao-dados.top/login` -> Olhe antes da barra `/`: o domínio real é **`confirmacao-dados.top`** (golpe! O `meubanco.com.br` no começo é apenas um subdomínio falso).
- `https://meu-banco-oficial.com/verificacao` -> Hífens extras ou troca de `.com.br` por `.com`, `.info`, `.online`, `.site` ou `.xyz` são clássicos de phishing.

E atenção ao cadeado verde/cinza (`HTTPS`) no navegador! **O cadeado NÃO significa que o site é honesto ou oficial.** Ele indica apenas que a conexão entre você e o servidor está criptografada. Hoje, mais de 90% dos sites de phishing também têm cadeado HTTPS gratuito.

## Os 4 cenários mais comuns no Brasil hoje (e como testar cada um)

### 1. SMS dos "Correios" ou transportadora com taxa de liberação
Você recebe um SMS dizendo que sua encomenda foi taxada ou ficou retida na alfândega e tem 24 horas para pagar R$ 47,90 em um link como `rastreio-postal-br.com`.
**Como testar:** não clique no SMS. Abra o aplicativo oficial dos Correios ou digite manualmente `correios.com.br` no navegador e entre no portal **Minhas Importações** com seu CPF. Se houver taxa verdadeira, ela aparecerá lá dentro.

### 2. E-mail da Receita Federal, Detran ou "Multa / CNH suspensa"
Chega um e-mail assustador citando seu nome completo e CPF (dados que infelizmente já vazaram em megavazamentos antigos) avisando sobre irregularidade no CPF, malha fina ou suspensão da carteira de motorista, com um botão azul "Regularizar agora".
**Como testar:** a Receita Federal **não envia** links por e-mail ou SMS para regularização nem envia anexos executáveis. Feche o e-mail e acesse diretamente o portal oficial **gov.br** (ou o aplicativo oficial Carteira Digital de Trânsito / Meu Imposto de Renda) digitando o endereço na barra.

### 3. Aviso de "Compra aprovada" ou "Acesso suspeito" no WhatsApp ou SMS
Uma mensagem pede para clicar em um link ou ligar para um 0800 falso para cancelar uma compra de R$ 3.400 que você nunca fez. Esse golpe costuma ser a porta de entrada para a engenharia social detalhada em [Golpe do Pix: os roteiros mais usados e como interromper a conversa](/pt/golpe-do-pix-os-roteiros-mais-usados-e-como-interromper-a-conversa).
**Como testar:** abra diretamente o aplicativo do seu banco (sem clicar em nada da mensagem) e olhe a fatura em tempo real. Se não há compra lá, apague e bloqueie o remetente.

### 4. Mensagem no WhatsApp pedindo "voto", "cupom" ou "código de confirmação"
Um conhecido (que teve o WhatsApp clonado) manda um link pedindo para confirmar um código SMS de 6 dígitos que acabou de chegar no seu celular ou clicar em uma pesquisa premiada.
**Como testar:** jamais informe códigos SMS para ninguém, nem para amigos ou parentes. Esses códigos servem justamente para sequestrar sua conta ou aprovar logins em outro aparelho.

## A defesa técnica que protege até quando você está cansado

Confiar 100% na nossa atenção humana em um dia corrido é arriscado. Combine o hábito de checagem com três escudos técnicos automáticos:

1. **Use um gerenciador de senhas:** além de criar senhas únicas para cada serviço, ferramentas como Bitwarden ou 1Password conferem o domínio exato do site antes de oferecer o preenchimento automático. Se você clicar sem querer em `g00gle-login.net` achando que era o Google, o gerenciador simplesmente não mostra sua senha, acendendo o alerta vermelho na hora. Veja como configurar no guia pilar [Gerenciador de senhas para a família: comece sem travar ninguém](/pt/gerenciador-de-senhas-para-a-familia-comece-sem-travar-ninguem).
2. **Ative Passkeys ou chaves físicas (FIDO2) nas contas principais:** passkeys são criptograficamente vinculadas ao domínio oficial real. Mesmo que você tente fazer login em um site clonado perfeito, a passkey tecnicamente não funciona na página falsa.
3. **Bloqueie instalação de fontes desconhecidas no Android:** mantenha desativada a permissão para o WhatsApp e o navegador instalarem aplicativos `.apk`. Só instale aplicativos diretamente pela Google Play Store ou App Store.

## Cliquei no link de phishing sem querer! O que fazer agora?

Não entre em pânico. A gravidade depende do que aconteceu **depois** do clique:

- **Cenário A (apenas abriu a página, percebeu e fechou sem digitar nada nem baixar arquivo):** em um celular ou computador com sistema e navegador atualizados, o risco de infecção apenas por abrir uma página é muito baixo. Feche a aba, limpe o cache se quiser e siga tranquilo.
- **Cenário B (digitou e-mail e senha na página falsa):** troque imediatamente a senha daquela conta acessando o site oficial verdadeiro (e troque também em qualquer outro site onde você usava a mesma senha!). Encerre todas as sessões ativas ("Sair de todos os dispositivos") e ative a autenticação em duas etapas.
- **Cenário C (digitou dados do cartão de crédito):** entre no aplicativo do banco agora mesmo, bloqueie/cancele o cartão (ou apague o cartão virtual) e solicite uma nova via.
- **Cenário D (baixou e instalou um arquivo `.apk` ou `.exe`):** desconecte o aparelho da internet (modo avião), desinstale o aplicativo suspeito (ou restaure para o padrão de fábrica se ele resistir ou pedir permissão de acessibilidade), e troque as senhas de e-mail e bancos usando **outro dispositivo limpo**.

## Perguntas frequentes

### Se o e-mail traz meu nome completo e meu CPF certinho, não prova que é oficial?
Não. Grandes vazamentos de dados no Brasil expuseram nomes, CPFs, telefones e endereços de milhões de brasileiros. Golpistas usam essas listas justamente para personalizar mensagens de phishing e parecerem instituições reais.

### Como visualizar o destino real de um link sem clicar nele?
No computador, passe o cursor do mouse sobre o link (sem clicar) e olhe o endereço completo exibido no canto inferior esquerdo da janela do navegador. No celular, evite clicar em links recebidos por SMS/WhatsApp; se precisar inspecionar, segure o dedo sobre o link até abrir o menu de pré-visualização ou "Copiar link" para ler em um bloco de notas sem abrir no navegador.

### Devo responder ao e-mail ou clicar em "Cancelar inscrição" em um e-mail de phishing?
Não. Em mensagens de golpe, até o link de "descadastrar" pode servir para confirmar que seu e-mail está ativo ou redirecionar para outra página maliciosa. Use apenas o botão **"Denunciar phishing / spam"** do próprio provedor de e-mail (Gmail, Outlook, Apple Mail).

### O antivírus do computador bloqueia 100% dos links de phishing?
Não. Novos domínios falsos são registrados e derrubados em poucas horas, muitas vezes antes de entrarem nas listas de bloqueio dos antivírus. Por isso, o hábito de nunca logar por links recebidos e usar gerenciador de senhas + passkeys é muito mais eficaz do que confiar apenas em antivírus.

## Fontes consultadas

- CERT.br (NIC.br): Fascículo de Phishing e Outros Golpes da Cartilha de Segurança para Internet.
- CISA: guia de reconhecimento e resposta a ataques de phishing e engenharia social.
- Banco Central do Brasil e Receita Federal: alertas oficiais sobre canais legítimos de comunicação com o cidadão.

## Próximo passo

Aplique agora os itens de proteção de conta e navegador no [Gerador de Checklist de Segurança](/pt/ferramentas/checklist-seguranca-homelab). Em seguida, garanta que suas fotos, conversas e contatos estejam protegidos antes de qualquer imprevisto lendo [Backup do celular: fotos, conversas e contatos antes de perder o aparelho](/pt/backup-do-celular-fotos-conversas-e-contatos-antes-de-perder-o) e explore todos os guias em [Segurança Digital Prática](/pt/seguranca-digital-pratica).
