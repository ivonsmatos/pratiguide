# Trabalho remoto seguro em casa: VPN da empresa, Wi-Fi e tela bloqueada

**Resposta direta:** Trabalhar de casa (home office) com segurança exige separar rigorosamente **vida pessoal** e **ambiente corporativo** em cinco pilares simples: **nunca misturar contas e arquivos da empresa no computador pessoal** (e vice-versa), manter o **Wi-Fi doméstico blindado** (ou isolar o notebook corporativo na Rede de Visitas), usar a **VPN da empresa** sempre que exigido ou ao trabalhar de cafés/viagens, travar a **tela automaticamente em 2 a 5 minutos** (`Win + L` ou `Ctrl + Cmd + Q` ao levantar) e manter **criptografia de disco (BitLocker/FileVault) + 2FA** ativos para que um roubo ou descuido em casa não vire vazamento de dados (LGPD).

## O essencial em quatro pontos

1. **Separação de ambientes evita 90% dos incidentes de home office:** nunca encaminhe planilhas confidenciais para seu Gmail pessoal para "imprimir na impressora de casa", nem deixe filhos ou familiares usarem o notebook da empresa para jogar ou baixar arquivos.
2. **A VPN da empresa protege o túnel até o servidor corporativo, mas não substitui Wi-Fi seguro nem atenção contra phishing:** mesmo conectado à VPN, se você digitar a senha do Microsoft 365 ou Google Workspace em um e-mail falso de RH, o invasor entra na sua conta.
3. **Bloquear a tela (`Win + L` / `Ctrl + Cmd + Q`) vira reflexo em 3 dias:** evita que crianças enviem mensagens acidentais no Slack/Teams, apaguem arquivos importantes ou que prestadores de serviço e visitas vejam dados confidenciais na mesa.
4. **Cuidado com áudio, vídeo e segunda tela em ambientes compartilhados:** fones com microfone direcional, câmera tampada quando fora de reunião e atenção ao reflexo ou fundo da sala evitam vazar conversas sigilosas e senhas anotadas em post-it na parede.

## Por que o home office virou alvo favorito de ataques

No escritório físico da empresa, existem firewall corporativo, controle de acesso por crachá, rede segmentada e equipe de TI no corredor ao lado. Quando você leva o notebook corporativo para casa, ele passa a dividir a mesma rede Wi-Fi com Smart TVs, celulares da família, câmeras baratas e visitas, e muitas vezes o próprio profissional relaxa hábitos básicos porque "está em casa".

As cinco falhas mais comuns em vazamentos de home office no Brasil são:

- **Uso compartilhado do computador do trabalho** por cônjuge, filhos ou visitas (basta um download de jogo pirata ou extensão de navegador para instalar um *infostealer* que rouba todos os cookies de sessão da empresa!).
- **Envio de documentos corporativos pelo WhatsApp pessoal ou e-mail particular** (gera risco direto de violação de contrato e da **LGPD** caso o celular pessoal seja roubado).
- **Queda em phishing disfarçado de TI ou RH interno** ("atualize sua VPN", "holerite disponível", "assinatura pendente no DocuSign").
- **Notebook sem criptografia de disco deixado no carro ou roubado em casa:** sem BitLocker (Windows) ou FileVault (Mac), qualquer pessoa que retirar o SSD lê todos os arquivos sem saber sua senha do Windows!
- **Senhas anotadas em post-its colados no monitor** (visíveis em videochamadas ou para qualquer pessoa que passe pela sala).

## Comparativo: o que fazer no notebook da empresa vs. no seu PC pessoal (BYOD)

| Hábito de segurança | Notebook fornecido pela empresa | Computador pessoal usado para trabalho (BYOD / freelancer) |
| :--- | :--- | :--- |
| **Contas e navegadores** | Usar **apenas** contas corporativas; evite logar banco pessoal, redes sociais e e-mail particular nele | Criar um **usuário separado no Windows/Mac** (ou no mínimo um **perfil separado do navegador**) exclusivo para trabalho |
| **Wi-Fi em casa** | Conectar no Wi-Fi principal seguro ou, melhor ainda, na **Rede de Visitas (Guest) isolada** para não cruzar tráfego com aparelhos IoT | Conectar na rede principal segura (WPA2/WPA3, senha admin do roteador trocada, sem UPnP) |
| **VPN** | Usar sempre a **VPN corporativa oficial** conforme a política da empresa (especialmente em cafés, hotéis e coworkings) | Usar VPN confiável ou túnel privado (ex.: Tailscale/WireGuard para seu servidor) ao trabalhar fora de casa |
| **Criptografia de disco** | Geralmente já gerenciada pela TI (BitLocker / FileVault); nunca desative | **Ative você mesmo hoje:** BitLocker / Criptografia de Dispositivo (Windows) ou FileVault (macOS), guardando a chave de recuperação no gerenciador de senhas |
| **Backups e arquivos** | Salvar apenas na nuvem oficial da empresa (OneDrive/Google Drive corporativo), nunca em pendrive pessoal sem criptografia | Manter backup separado dos projetos de clientes (regra 3-2-1 com criptografia) sem misturar com fotos pessoais |

## Passo a passo: configurando um home office seguro em 15 minutos

### Passo 1: Trave o bloqueio automático de tela e crie o reflexo do atalho

- **No Windows:** vá em **Configurações > Contas > Opções de entrada** e configure "Se você esteve ausente, quando o Windows deverá exigir que você entre novamente?" para **3 minutos** (e tempo de desligamento de tela em 3 a 5 minutos). Treine o atalho **`Windows + L`** toda vez que levantar para pegar água ou café!
- **No macOS:** vá em **Ajustes do Sistema > Tela Bloqueada** e defina exigir senha **imediatamente** após o protetor de tela ou desligamento do monitor (em 2 a 5 minutos). Use o atalho **`Control + Command + Q`** ao sair da mesa.

### Passo 2: Isole o notebook corporativo no Wi-Fi de casa

Aproveite as configurações de [Casa conectada segura: senhas padrão, atualizações e rede de visitas](/pt/casa-conectada-segura-senhas-padrao-atualizacoes-e-rede-de-visitas):

- Se o seu roteador tem **Rede de Visitas (Guest Wi-Fi) com isolamento de clientes** e boa estabilidade, conectar o notebook da empresa nela oferece proteção em mão dupla: nenhum aparelho IoT barato da casa alcança o notebook da empresa, e os agentes corporativos da empresa não varrem seus computadores pessoais nem seu NAS!
- Se precisar imprimir documentos da empresa com frequência, prefira enviar via serviço oficial autorizado pela TI ou usar uma impressora dedicada, evitando copiar arquivos da empresa para pendrives pessoais.

### Passo 3: Entenda o papel exato da VPN da empresa

Muitos profissionais têm dúvidas sobre quando deixar a VPN ligada:

- **O que a VPN corporativa faz:** cria um túnel criptografado do seu notebook até a rede interna da empresa (liberando acesso a sistemas internos, intranets, bancos de dados e protegendo o tráfego contra redes inseguras).
- **Quando usar obrigatoriamente:** sempre que a política da empresa exigir, ao acessar sistemas internos restritos e **100% do tempo quando trabalhar em cafés, coworkings, hotéis ou aeroportos** (revise também [Wi-Fi público do hotel e do aeroporto](/pt/wi-fi-publico-do-hotel-e-do-aeroporto-o-que-fazer-e-o-que-nunca-fazer)).
- **O que a VPN NÃO faz:** não impede golpe de phishing, não limpa vírus baixado de anexo malicioso e não impede que alguém olhe por cima do seu ombro em um café (para trabalhar em público, vale usar uma **película de privacidade** na tela!).

### Passo 4: Proteja senhas, 2FA e atualizações sem adiar

- Nunca anote senhas corporativas em post-it, bloco de notas aberto ou planilha na área de trabalho; use o [gerenciador de senhas](/pt/gerenciador-de-senhas-para-a-familia-comece-sem-travar-ninguem) aprovado pela empresa (ou um cofre separado para trabalho se for autônomo).
- Mantenha [autenticação em duas etapas (2FA)](/pt/autenticacao-em-duas-etapas-app-chave-e-codigos-de-reserva-explicados) ativa no e-mail corporativo, VPN, Git, Slack/Teams e ERP. **Atenção a golpes de fadiga de MFA:** se surgir um aviso de aprovação de login no aplicativo autenticador no domingo à noite quando você **não** tentou fazer login, **recuse imediatamente** e avise a TI da empresa!
- Nunca adie reinicializações de atualização de segurança do sistema operacional e navegador por semanas (como explicamos em [Atualizações automáticas](/pt/atualizacoes-automaticas-a-defesa-gratuita-que-quase-todo-mundo-adia)).

### Passo 5: Higiene física e de videochamadas na estação de trabalho

- **Microfone e câmera:** use fone de ouvido em reuniões com dados de clientes ou RH se houver outras pessoas em casa (ou janelas abertas para vizinhos); deixe a tampinha física da webcam fechada quando não estiver em chamada.
- **Compartilhamento de tela:** ao apresentar em reuniões (Teams, Zoom, Google Meet), compartilhe **apenas a janela do aplicativo específico** em vez da tela inteira, e ative o modo **Não Perturbe** para evitar que notificações pessoais ou mensagens privadas apareçam gravadas na tela para 20 pessoas!
- **Mesa limpa ao fim do expediente:** guarde cadernos com anotações de clientes e feche o notebook bloqueado ao terminar o trabalho.

## Perguntas frequentes

### Se eu usar minha conta pessoal de WhatsApp Web ou banco no notebook da empresa, a empresa consegue ver?

Tecnicamente, **sim**. Notebooks corporativos frequentemente possuem agentes de gerenciamento (MDM), antivírus corporativo (EDR), proxy/VPN e inspeção de tráfego que registram sites acessados, aplicativos instalados e podem até limpar ou bloquear o aparelho remotamente em caso de desligamento. Mantenha vida pessoal no celular/PC pessoal e trabalho no PC do trabalho!

### Posso usar o roteamento (hotspot) 4G/5G do meu celular quando trabalhar em um café?

Sim! Usar o **4G/5G do próprio celular** (com senha forte no hotspot) somado à **VPN corporativa** é normalmente muito mais seguro do que o Wi-Fi aberto de cafeterias ou shoppings.

### O que fazer imediatamente se o notebook da empresa for roubado ou eu clicar em um link suspeito?

**Não tente esconder por vergonha!** Comunique a equipe de TI / Segurança da Informação da empresa **nos primeiros minutos** para que revoguem sessões ativas, bloqueiem tokens de acesso e acionem o bloqueio/apagamento remoto do notebook antes que um invasor consiga explorar a conta. Agir rápido transforma um potencial incidente grave em evento contido.

### Preciso instalar antivírus extra no notebook fornecido pela empresa?

Não! Nunca instale antivírus por conta própria em máquina corporativa sem falar com a TI: dois antivírus rodando juntos causam conflitos graves e a empresa já instala a solução gerenciada adequada. Já no seu PC pessoal (BYOD), siga as orientações de [Antivírus no Windows, Mac, Android e iPhone: o que ainda é necessário](/pt/antivirus-no-windows-mac-android-e-iphone-o-que-ainda-e-necessario).

### Posso plugar meu celular pessoal no USB do notebook da empresa só para carregar?

Evite! Ao conectar por USB, o sistema pode montar o armazenamento de fotos do celular no notebook corporativo (e muitas políticas de DLP/segurança corporativa disparam alerta automático ao detectar dispositivo USB conectado!). Carregue seu celular direto na tomada da parede.

## Fontes consultadas

- [CERT.br / NIC.br: Guia de Boas Práticas de Segurança para Trabalho Remoto (Home Office)](https://cartilha.cert.br/fasciculos/trabalho-remoto/fasciculo-trabalho-remoto.pdf)
- [NIST SP 800-46 Rev. 2: Guide to Enterprise Telework, Remote Access, and Bring Your Own Device (BYOD) Security](https://csrc.nist.gov/publications/detail/sp/800-46/rev-2/final)
- [Planalto / Brasil: Lei Geral de Proteção de Dados Pessoais (LGPD - Lei nº 13.709/2018)](https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm)

## Próximo passo

Reforce a base da sua rede doméstica seguindo [Casa conectada segura: senhas padrão, atualizações e rede de visitas](/pt/casa-conectada-segura-senhas-padrao-atualizacoes-e-rede-de-visitas) e [Phishing por e-mail, SMS e WhatsApp: teste prático para reconhecer](/pt/phishing-por-e-mail-sms-e-whatsapp-teste-pratico-para-reconhecer).
