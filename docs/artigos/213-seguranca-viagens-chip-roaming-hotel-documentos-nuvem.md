# Segurança em viagens: chip, roaming, hotel e documentos na nuvem

**Resposta direta:** Viajar com tranquilidade digital depende muito mais de 20 minutos de preparo antes de sair de casa do que de comprar aplicativos milagrosos no aeroporto: antes de embarcar, troque o 2FA por SMS das suas contas críticas para aplicativo autenticador (porque sem o chip brasileiro ativo em viagem internacional você fica trancado fora dos seus bancos e e-mails!), configure eSIM confiável ou roaming oficial em vez de depender de Wi-Fi aberto, proteja sua conexão no hotel com VPN auditada ou dados móveis, leve cópias criptografadas de passaporte/RG/seguro acessíveis offline no celular e em cofre na nuvem, e ative travas de tela e bloqueio remoto caso o aparelho seja furtado ou perdido longe de casa.

## Pontos-chave

1. **O erro nº 1 de quem viaja ao exterior é ficar preso sem receber SMS do Brasil:** se você tirar o chip brasileiro físico para colocar um chip local na Europa ou EUA, perde na hora o recebimento de códigos SMS de bancos, Gov.br e cartões; usar **eSIM de dados mantendo o chip brasileiro ativo só para receber SMS gratuito** (com dados em roaming desligados!) evita esse pesadelo.
2. **Wi-Fi de hotel e aeroporto não é confiável para banco e trabalho:** redes abertas e portais cativos facilitam interceptação e redes gêmeas falsas (*Evil Twin*); use dados móveis (4G/5G) para transações bancárias ou ative uma VPN auditada antes de trafegar dados sensíveis no Wi-Fi do hotel.
3. **Nunca plugue seu celular direto na porta USB da parede do aeroporto, avião ou hotel:** use sempre o **seu próprio carregador na tomada elétrica** ou um pequeno adaptador *USB data blocker* (que bloqueia os pinos de dados) para eliminar riscos de transferência indevida ou surto elétrico.
4. **Cópias de documentos precisam existir em dois formatos: offline criptografado + nuvem protegida:** se seu passaporte e celular sumirem juntos no exterior, você consegue acessar seu cofre de senhas/nuvem em um computador seguro do consulado ou hotel para imprimir passaporte, apólice de seguro e passagens!
5. **Deixe um "contato de emergência digital" em casa:** avise um familiar de confiança qual banco e operadora você usa para que ele ajude a bloquear o chip ou acionar o banco rapidamente se você ficar sem telefone em outro fuso horário.

## Antes de fazer as malas: o checklist digital de 20 minutos

Resolver cinco detalhes em casa (com calma e Wi-Fi seguro) evita 95% dos sufocos digitais em viagens nacionais e internacionais:

1. **Audite o 2FA das suas contas críticas (e-mail principal, bancos, companhias aéreas e nuvem):** migre tudo que ainda depende de SMS para **aplicativo autenticador (Ente Auth, Aegis, 2FAS, Google Authenticator)** ou chave física, e salve os **códigos de recuperação** dentro do seu [gerenciador de senhas da família](/pt/gerenciador-de-senhas-para-a-familia-comece-sem-travar-ninguem).
2. **Ative o PIN do chip (SIM PIN) na operadora:** se furtarem seu celular na viagem, o PIN do chip impede o ladrão de colocar seu SIM em outro aparelho para roubar códigos SMS de bancos e WhatsApp! (Anote o PIN no seu gerenciador de senhas para não bloquear o próprio chip.)
3. **Faça um backup completo atualizado antes de embarcar:** siga o roteiro de [backup do celular: fotos, conversas e contatos antes de perder o aparelho](/pt/backup-do-celular-fotos-conversas-e-contatos-antes-de-perder-o) e ative o **Buscar / Encontre Meu Dispositivo** (Apple Find My / Google Find My Device) com bloqueio remoto testado.
4. **Atualize o sistema e os apps antes de sair:** instale todas as [atualizações automáticas](/pt/atualizacoes-automaticas-a-defesa-gratuita-que-quase-todo-mundo-adia) do celular e do notebook ainda em casa, nunca pelo Wi-Fi de aeroporto!
5. **Ative criptografia de disco no notebook:** se vai levar computador para trabalhar viajando, confira que BitLocker, FileVault ou LUKS está 100% ativo seguindo [criptografia de disco no notebook](/pt/criptografia-de-disco-no-notebook-bitlocker-filevault-e-luks-sem-drama).

## Chip, eSIM e Roaming: como ter internet fora sem perder acesso aos bancos

Um dos maiores perrengues em viagens internacionais acontece quando o viajante tira o chip brasileiro do celular no avião para colocar um chip pré-pago local, e três dias depois o banco bloqueia o cartão por "compra suspeita no exterior" e manda um SMS de liberação para o número brasileiro que está solto dentro da carteira!

Compare as três estratégias mais seguras:

| Opção de conectividade | Custo típico | Mantém SMS do Brasil ativo? | Prós e cuidados de segurança |
| :--- | :--- | :--- | :--- |
| **1. eSIM de dados de viagem + Chip brasileiro ativo (Dual SIM)** | Baixo a moderado (por GB/dias) | **Sim!** (receber SMS no exterior geralmente é gratuito; basta **desligar "Dados em Roaming"** na linha brasileira!) | **Melhor equilíbrio hoje:** você navega no eSIM local com 4G/5G rápido e continua recebendo SMS de emergência do Brasil no chip principal |
| **2. Roaming oficial da operadora brasileira (Passaporte Américas/Europa)** | Moderado (muitas vezes já incluso em planos pós-pagos) | **Sim, 100% nativo** | Zero configuração extra, sem risco de perder o chip físico; apenas confira antes se o país de destino está coberto para não pagar tarifa avulsa absurda |
| **3. Chip físico local comprado no destino** | Econômico | **Não** (a menos que o celular tenha 2 gavetas físicas de SIM!) | Se precisar tirar o chip brasileiro, guarde-o em um porta-chip seguro e tenha um celular reserva simples ou 2FA 100% sem SMS |

**Dica de ouro contra susto na conta:** ao configurar Dual SIM (Chip Brasil + eSIM Viagem), vá nas configurações de Rede Móvel do celular e garanta que:
* **Dados Móveis:** apontando exclusivamente para o **eSIM de viagem** (com "Permitir alternância de dados" **DESLIGADO**!).
* **Linha brasileira:** **Roaming de Dados DESLIGADO**, apenas ativa para receber SMS passivo (e não atenda ligações de voz comuns se não tiver pacote de voz internacional!).

## Wi-Fi de hotel, aeroporto, café e TV do quarto: os riscos reais

Já detalhamos os cuidados técnicos em [Wi-Fi público do hotel e do aeroporto: o que fazer e o que nunca fazer](/pt/wi-fi-publico-do-hotel-e-do-aeroporto-o-que-fazer-e-o-que-nunca-fazer), mas vale lembrar quatro hábitos específicos de viagem:

* **Desative conexão automática em redes abertas:** desligue a opção "Conectar automaticamente" em redes de aeroportos e cafeterias (e esqueça a rede do hotel ao fazer check-out!).
* **Use VPN confiável ou 4G/5G para banco e trabalho:** no Wi-Fi do hotel, ligue uma VPN auditada com WireGuard (veja [VPN: quando protege e como escolher](/pt/vpn-quando-protege-quando-e-so-propaganda-e-como-escolher)) ou sua própria VPN doméstica (WireGuard/Tailscale). Nunca baixe "VPN grátis" desconhecida no aeroporto!
* **Jamais faça login na sua conta Netflix/YouTube/Google na Smart TV do hotel:** hóspedes frequentemente esquecem a conta logada na TV do quarto ao sair, entregando acesso ao próximo hóspede! Se precisar assistir, leve um cabo HDMI curto ou um pequeno Chromecast/Fire TV de viagem (ou faça logout completo antes do check-out e revogue sessões antigas na conta Google/Netflix!).
* **Atenção a portais cativos falsos:** a tela de login do Wi-Fi do hotel geralmente pede apenas **número do quarto + sobrenome** (nunca pede senha do seu Gmail, senha do Instagram nem dados de cartão de crédito!). Se um portal de Wi-Fi pedir login do Facebook/Google ou cartão para "verificação gratuita", feche imediatamente.

## Documentos na nuvem e offline: o kit de sobrevivência se perder tudo

Se sua mochila ou bolsa for furtada com passaporte, carteira e celular juntos, ter cópias seguras acessíveis transforma um desespero de dias em um procedimento organizado no consulado ou delegacia.

### Quais documentos digitalizar antes da viagem (em PDF/JPG legível)
* Página de identificação do **Passaporte** e eventuais **vistos** vigentes.
* **RG / CNH** e **Certificado Internacional de Vacinação (CIVP)** (se exigido pelo destino).
* **Apólice do Seguro Viagem** com telefone de emergência internacional (WhatsApp/0800 a cobrar).
* **Reservas de hotel, passagens aéreas e comprovante de aluguel de carro**.
* Lista curta com **telefones de bloqueio dos seus bancos** (do exterior a cobrar) e contato de 2 familiares.

### Onde guardar com segurança (sem deixar solto na galeria!)
Siga o método detalhado em [documentos no celular: RG, CNH e exames com cópia segura e criptografada](/pt/documentos-no-celular-rg-cnh-e-exames-com-copia-segura-e-criptografada):
1. **Cópia 1 (No celular, acessível offline):** dentro de uma pasta protegida/cofre (como os anexos do seu gerenciador de senhas Bitwarden/1Password ou Pasta Trancada / Cryptomator offline), para abrir mesmo sem internet na imigração.
2. **Cópia 2 (Na nuvem segura):** em uma pasta criptografada (ou cofre protegido por 2FA) na sua nuvem pessoal ou no seu servidor Nextcloud/homelab.
3. **Cópia 3 (Papel dobrado separado do passaporte!):** leve 1 cópia impressa simples da página do passaporte e do seguro viagem **dentro da mala despachada** (longe da bolsa de mão), além de deixar uma cópia digital com um familiar de confiança no Brasil.

**Nunca faça isso:** nunca deixe fotos de passaporte, frente/verso de cartão de crédito e senhas soltas em uma conversa "Mensagens Salvas" do WhatsApp ou em um rascunho aberto do Gmail sem proteção!

## Segurança física do celular, notebook e cartões durante o passeio

* **Reduza o prejuízo de furto de celular na rua:** configure bloqueio de tela em **30 segundos a 1 minuto**, oculte notificações sensíveis (códigos SMS e mensagens de banco) na tela bloqueada, e revise o roteiro de emergência em [celular roubado: as primeiras 2 horas na ordem certa](/pt/celular-roubado-roteiro-das-primeiras-2-horas-na-ordem-certa).
* **Leve 2 cartões em lugares separados (e use carteira digital com biometria):** deixe o cartão físico principal ou reserva trancado no cofre do quarto e pague no dia a dia usando **Apple Pay / Google Wallet** (que gera número tokenizado e exige biometria/Face ID a cada compra, evitando clonagem de tarja/chip em maquininhas suspeitas!).
* **Notebook no quarto do hotel:** não deixe o notebook aberto em cima da mesa enquanto sai para passear; desligue completamente (para ativar a criptografia de disco no boot!) e guarde trancado na mala com cadeado TSA ou no cofre do quarto.
* **Desative compartilhamento automático de localização em tempo real nas redes sociais:** poste fotos da viagem depois que sair do local ou quando voltar para casa, evitando anunciar para desconhecidos que sua residência está vazia por 15 dias (veja [redes sociais sem oversharing](/pt/redes-sociais-sem-oversharing-localizacao-rotina-e-fotos-de-criancas)).

## Perguntas frequentes (FAQ)

### Vale a pena levar um "celular secundário" só para bancos ou para sair na rua?

Em viagens longas ou destinos com alto índice de furto de celular na rua, levar um celular reserva mais simples (guardado no cofre do hotel com os apps de banco principal e cópia do autenticador 2FA, enquanto você sai na rua apenas com o celular principal contendo saldo limitado em conta de viagem) reduz drasticamente o estresse e o impacto financeiro em caso de furto.

### Posso carregar o celular na porta USB do avião ou do quarto de hotel?

Por precaução contra ataques de transferência de dados via USB (*juice jacking*) e contra portas USB danificadas que queimam a placa do celular, prefira **sempre usar a tomada elétrica comum com seu próprio carregador original** (ou um power bank pessoal). Se só houver porta USB disponível, use um cabo **somente energia (charge-only)** ou um pequeno adaptador *USB data blocker* que custa cerca de R$ 25.

### Se eu ativar uma VPN durante a viagem, os aplicativos de banco brasileiro podem bloquear minha conta?

Alguns aplicativos bancários brasileiros e portais governamentais (como Gov.br ou bancos tradicionais) podem estranhar acesso vindo de um IP de VPN estrangeira conhecida ou alternando de país em 1 minuto. Para acessar apps de banco no exterior, o ideal é usar **dados móveis (eSIM/roaming)** diretamente, ou conectar na **sua própria VPN residencial** (WireGuard/Tailscale saindo pelo IP da sua casa no Brasil!).

### Devo avisar o banco antes de viajar para o exterior?

Sim! Hoje a maioria dos bancos permite ativar o **"Aviso Viagem"** em 30 segundos direto no aplicativo oficial (informando países e datas). Isso evita que o antifraude bloqueie seu cartão no meio de um restaurante ou hotel e obrigue você a fazer ligação internacional para desbloquear.

## Fontes

* [CERT.br / NIC.br: Cartilha de Segurança para Internet (Uso Seguro em Viagens e Redes Públicas)](https://cartilha.cert.br/) (CERT.br / NIC.br)
* [FCC (Federal Communications Commission): Juice Jacking and Public USB Charging Safety Tips](https://www.fcc.gov/juice-jacking-tips-to-avoid-it) (FCC)
* [CISA: Cybersecurity While Traveling (Devices, Wi-Fi and Account Protection)](https://www.cisa.gov/resources-tools/resources/cybersecurity-while-traveling) (CISA)
* [Ministério das Relações Exteriores (Brasil): Portal Consular e Orientações sobre Perda de Passaporte no Exterior](https://www.gov.br/mre/pt-br/assuntos/portal-consular) (Itamaraty / Gov.br)
