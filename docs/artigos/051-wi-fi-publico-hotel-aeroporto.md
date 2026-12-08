# Wi-Fi público, do hotel e do aeroporto: o que fazer e o que nunca fazer

**Resposta direta:** Em redes Wi-Fi públicas (aeroportos, hotéis, cafeterias e shoppings), a maior parte do tráfego moderno de sites já circula criptografada por HTTPS, mas você ainda fica exposto a **redes falsas clonadas ("Evil Twin")**, **portais cativos maliciosos**, **bloqueio/monitoramento de domínios DNS** e **ataques na rede local contra notebooks com compartilhamento aberto**. Para navegar com tranquilidade fora de casa, prefira o **4G/5G do próprio celular (ou rotear para o notebook)** ao fazer transações bancárias, mantenha o **firewall ativado** no notebook e ligue uma **VPN confiável** (ou sua própria VPN doméstica WireGuard/Tailscale) sempre que precisar depender do Wi-Fi do hotel ou aeroporto.

## O essencial em quatro pontos

1. **O mito e a verdade do Wi-Fi público hoje:** um invasor na mesma rede **não** consegue ler facilmente sua senha dentro de um site com HTTPS verdadeiro, mas **consegue** criar uma rede falsa com o mesmo nome (`Hotel_Guest_Free`), ver quais sites você visita via DNS e tentar enganar você com uma página falsa de login ou atualização de navegador.
2. **A regra mais simples para bancos e Pix:** em aeroporto ou café, desligue o Wi-Fi por 2 minutos e use o **4G/5G direto da sua operadora** (ou o roteador pessoal do celular com senha forte) para abrir aplicativos bancários, pagar contas ou acessar o cofre de senhas.
3. **Nunca aceite "atualização obrigatória" nem instale certificados em portal cativo:** um Wi-Fi legítimo de hotel ou aeroporto pede apenas número do quarto/sobrenome ou aceite de termos; se a tela pedir para baixar um app, instalar um perfil/certificado ou fazer login com sua senha do Gmail/banco para liberar a internet, **desconecte imediatamente!**
4. **Desative o compartilhamento de arquivos e o "Conectar automaticamente"** no celular e no notebook antes de viajar, para impedir que o aparelho se conecte sozinho a redes abertas desconhecidas na mochila.

## O que realmente pode acontecer em um Wi-Fi público (sem terrorismo e sem ingenuidade)

Durante anos, anúncios de serviços pagos de VPN pintaram o Wi-Fi público como se qualquer pessoa sentada na cafeteria pudesse ver sua tela em tempo real ao conectar. A realidade técnica atual é mais nuançada, e entendê-la faz você tomar decisões muito melhores:

- **O que o HTTPS já protege:** hoje mais de 95% da web e praticamente todos os aplicativos bancários usam criptografia **TLS/HTTPS** ponta a ponta. Isso significa que o dono do roteador do hotel (ou um curioso na mesma mesa) **não** consegue ler o conteúdo das suas mensagens, e-mails ou senhas dentro de conexões HTTPS legítimas.
- **Onde continuam os 4 riscos reais em hotéis e aeroportos:**
  1. **Rede gêmea maliciosa (*Evil Twin*):** um atacante cria um ponto de acesso portátil chamado `Aeroporto_Free_WiFi` ou `Cafe_Clientes` com sinal mais forte que o original. Quando você conecta, ele controla o portal cativo e tenta aplicar phishing (pedindo login do Google/Facebook/Apple ou cartão de crédito para "plano rápido").
  2. **Ataques na mesma rede local (LAN):** redes mal configuradas de pousadas e restaurantes deixam todos os hóspedes se enxergando na mesma sub-rede. Se o seu notebook Windows/Mac está com pastas compartilhadas abertas, RDP/SSH exposto ou sistema desatualizado, outro aparelho naquela rede pode sondar suas portas abertas.
  3. **Interceptação de DNS e sites antigos sem HTTPS:** sem DNS criptografado (DoH/DoT) ou VPN, o operador da rede enxerga exatamente todos os domínios que você acessa e pode redirecionar endereços HTTP antigos para páginas falsas.
  4. **Olhar por cima do ombro (*Shoulder Surfing*):** em mesas apertadas de aeroporto e cafeteria, o risco mais subestimado é simplesmente alguém atrás de você (ou uma câmera no teto) enxergando o PIN do celular ou a senha digitada no notebook!

## Checklist direto: o que FAZER e o que NUNCA FAZER no Wi-Fi público

| Ação em viagem / café | Pode fazer no Wi-Fi público? | Como fazer do jeito seguro |
| :--- | :--- | :--- |
| Ler notícias, consultar mapas, ver horários de voo e vídeos | **Sim** (com atenção ao nome oficial da rede) | Confirme o nome exato da rede na placa ou na recepção do hotel |
| Abrir aplicativo de banco, fazer Pix ou acessar conta gov.br | **Evite no Wi-Fi aberto!** | Desligue o Wi-Fi e use o **4G/5G do celular** (ou VPN confiável já ativa) |
| Acessar sistemas de trabalho, servidor doméstico ou e-mail corporativo no notebook | **Apenas com VPN ativa + Firewall ligado** | Roteie o 4G/5G do celular (hotspot) ou conecte via VPN (WireGuard/Tailscale/VPN da empresa) |
| Aceitar "instale este perfil/certificado ou atualize o navegador para acessar o Wi-Fi" | **NUNCA!** | Feche a aba, esqueça a rede na hora e avise a recepção |
| Ignorar aviso vermelho do navegador ("Sua conexão não é particular / Certificado inválido") | **NUNCA clique em "Avançar mesmo assim"!** | Esse alerta é a principal defesa contra interceptação (*Man-in-the-Middle*); saia da rede imediatamente |
| Deixar AirDrop / Compartilhamento por Proximidade / Pastas de Rede em "Todos" | **NUNCA!** | Deixe em "Apenas contatos" ou "Desativado" e marque a rede como **Perfil Público** no Windows |

## 6 configurações rápidas no celular e no notebook ANTES de viajar

Fazer estes seis ajustes em 5 minutos antes de sair de casa protege você em qualquer viagem pelo Brasil ou exterior:

### 1. Marque redes externas como "Rede Pública" (Windows) e ative o Firewall
No Windows 10/11, ao conectar no hotel, **sempre** escolha **Não** quando perguntar *"Deseja permitir que seu computador seja descoberto por outros PCs e dispositivos nesta rede?"* (isso ativa o perfil **Rede Pública**, que bloqueia descoberta de rede e compartilhamento de pastas automaticamente). No macOS, confirme em *Ajustes do Sistema > Rede > Firewall* que o Firewall está **Ativado** e o **Modo Furtivo (Stealth Mode)** ligado.

### 2. Desative "Conectar automaticamente" em redes abertas
No Android e no iPhone, entre nas configurações de Wi-Fi e desative a conexão automática a redes abertas. E depois que sair do aeroporto ou do hotel, toque em **"Esquecer esta rede"** para o seu celular não sair procurando aquele nome de rede pela rua (o que facilita ataques de rede falsa!).

### 3. Ative DNS criptografado (DNS Privado) no celular e no navegador
- **No Android:** vá em *Configurações > Rede e internet > DNS privado* e configure um provedor confiável com criptografia TLS (como `one.one.one.one` da Cloudflare ou `dns.quad9.net` da Quad9).
- **No Chrome/Firefox/Edge:** ative **"Usar DNS seguro"** nas configurações de privacidade e segurança.
Isso impede que redes públicas espionem ou manipulem suas consultas DNS com facilidade.

### 4. Tenha uma VPN confiável pronta (ou use a VPN gratuita do seu próprio homelab!)
Se você viaja muito a trabalho e precisa usar o Wi-Fi do hotel no notebook:
- **Opção gratuita e 100% sob seu controle (melhor para quem tem homelab):** configure **WireGuard** ou **Tailscale (com Exit Node)** no seu servidor doméstico! Ao ligar no hotel, todo o tráfego do seu notebook vai criptografado direto para a internet da sua casa, sem pagar assinatura mensal e sem confiar seus dados a empresas desconhecidas.
- **Opção comercial:** se optar por VPN comercial, escolha serviços transparentes e auditados (como Mullvad, Proton VPN ou IVPN). **Fuja de "VPNs 100% grátis" desconhecidas de lojas de aplicativos**, que frequentemente lucram vendendo seu histórico de navegação ou injetando anúncios!

### 5. Use o roteador do celular (Hotspot 4G/5G) como plano A para tarefas sensíveis
No Brasil, a cobertura 4G/5G em aeroportos, shoppings e hotéis urbanos quase sempre é rápida e já tem criptografia nativa entre o seu aparelho e a torre da operadora. Precisou fechar uma transferência bancária ou assinar um contrato no notebook? Ligue o **Roteador Wi-Fi (Acesso Pessoal)** do seu celular por 5 minutos, faça a operação em paz e só depois volte ao Wi-Fi do hotel para baixar arquivos grandes ou assistir a séries.

### 6. Proteja o preenchimento de senhas e o carregamento USB
- Use um gerenciador de senhas (veja [Gerenciador de senhas para a família: comece sem travar ninguém](/pt/gerenciador-de-senhas-para-a-familia-comece-sem-travar-ninguem)) porque ele **não digita sua senha** em portais clonados e ainda evita que alguém atrás de você veja sua digitação!
- **Sobre totens USB públicos em aeroportos:** prefira sempre plugar o **seu próprio carregador na tomada elétrica comum** (em vez de ligar o cabo direto em uma porta USB desconhecida da parede ou cadeira). Se precisar usar uma porta USB pública, recuse qualquer janela perguntando *"Confiar neste computador / Permitir transferência de dados"* (deixe apenas em "Somente carregamento") ou use um adaptador bloqueador de dados USB.

## Atenção especial ao Wi-Fi de hotéis (portais cativos)

Em hotéis, o portal cativo (aquela tela que pede número do quarto e sobrenome) costuma falhar se a VPN já estiver ligada antes do login. A sequência limpa é:
1. Confirme na recepção o nome oficial exato do Wi-Fi do hotel.
2. Conecte-se, faça o login **apenas** com os dados esperados pelo hotel (nunca digite senha de e-mail pessoal ou conta de banco na tela do Wi-Fi!).
3. Assim que a internet liberar, **ative sua VPN** (se for trabalhar ou acessar contas sensíveis) e só então abra seus aplicativos.

## Perguntas frequentes

### Se o Wi-Fi do café tem senha escrita na lousa, ele já é seguro?
Não! Quando a senha é a mesma para todos os 40 clientes sentados no salão (`cafe2025`), qualquer pessoa conectada àquela rede pode interceptar o tráfego da rede local se o roteador não tiver isolamento de clientes ativado. Trate qualquer Wi-Fi com senha compartilhada ao público exatamente com os mesmos cuidados de um Wi-Fi aberto.

### Usar o modo anônimo (guia privada) do navegador me protege no Wi-Fi público?
Não! A guia anônima apenas evita salvar histórico e cookies no seu próprio computador depois que você fecha a janela. Ela **não** criptografa nada além do HTTPS normal e **não** esconde seus acessos do dono da rede Wi-Fi.

### E se aparecer o aviso "Sua conexão não é particular" no navegador ao abrir um site no aeroporto?
Existem dois motivos: ou o portal cativo do aeroporto ainda não foi aceito (tente abrir um endereço HTTP simples como `neverssl.com` ou `captive.apple.com` para forçar a tela de login oficial), **ou** alguém está tentando interceptar sua conexão! Em hipótese alguma clique em "Ignorar aviso / Continuar para o site inseguro" para acessar e-mail, banco ou redes sociais.

### Vale a pena comprar um mini roteador de viagem (*travel router*)?
Para quem viaja toda semana a trabalho com vários aparelhos (notebook, celular, tablet, Chromecast), um mini roteador de viagem com WireGuard embutido (como modelos da GL.iNet) é fantástico: você conecta apenas o roteadorzinho ao Wi-Fi do hotel uma vez, e todos os seus aparelhos se conectam à sua própria rede Wi-Fi privada já protegida por firewall e VPN!

## Fontes consultadas

- CERT.br (NIC.br): Cartilha de Segurança para Internet (capítulo de Redes Sem Fio e Mobilidade).
- CISA e FTC (Federal Trade Commission): orientações atualizadas sobre uso seguro de redes Wi-Fi públicas, HTTPS e VPN.
- Documentação de segurança de rede do Windows (Perfis Público/Privado) e macOS (Firewall e Stealth Mode).

## Próximo passo

Ative hoje o **DNS Privado** no seu celular, desligue a opção de conexão automática em redes abertas e revise os demais cuidados no [Gerador de Checklist de Segurança](/pt/ferramentas/checklist-seguranca-homelab). Em seguida, feche outra brecha crítica que quase todo mundo adia lendo [Atualizações automáticas: a defesa gratuita que quase todo mundo adia](/pt/atualizacoes-automaticas-a-defesa-gratuita-que-quase-todo-mundo-adia) e explore [Segurança Digital Prática](/pt/seguranca-digital-pratica).
