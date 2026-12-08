# Bluetooth, QR Code e carregador público: riscos reais e mitos comuns

**Resposta direta:** Entre os três alertas virais que circulam no WhatsApp, o **maior risco cotidiano real no Brasil hoje é o QR Code falso (Quishing)** colado em boletos, mesas de restaurante, estacionamentos e totens de pagamento Pix, levando você a sites de phishing ou transferências para laranjas. Já o **Bluetooth ligado** em celulares atualizados tem risco baixo (mas merece ficar desligado quando fora de uso para evitar conexões indevidas e rastreamento), e o famoso **roubo de dados em carregador USB público (juice jacking)** é hoje bloqueado por padrão em Android e iOS modernos, mas ainda vale usar **sua própria tomada AC ou power bank** para evitar cabos adulterados ou prompts enganosos de "Confiar neste computador".

## O essencial em quatro pontos

1. **QR Code não tem magia nem "vírus automático", mas esconde o link real:** apontar a câmera só lê um texto/URL ou código Pix; o golpe acontece quando você **abre o link falso e digita senha/cartão** ou **confirma um Pix sem conferir o nome do beneficiário e o banco**.
2. **Bluetooth em celular atualizado não "invade seu banco" ao passar no metrô:** falhas antigas (como BlueBorne) foram corrigidas há anos; o cuidado prático é manter o sistema atualizado, nunca aceitar pareamento desconhecido e desativar o compartilhamento aberto ("Todos") no AirDrop/Quick Share.
3. **Carregador USB público raramente rouba dados sozinho hoje, mas o risco é fácil de zerar:** tanto o Android (modo "Apenas carregamento") quanto o iPhone (aviso "Confiar neste computador?") bloqueiam transferência de dados por padrão; mesmo assim, prefira **tomada elétrica comum (com seu carregador)**, **power bank** ou um **adaptador bloqueador de dados USB** barato.
4. **Higiene digital simples neutraliza os 3 vetores de uma vez:** atualizações automáticas ativas, pausa de 5 segundos para ler domínio/beneficiário antes de confirmar e nunca instalar apps (`.apk`) vindos de links ou QR Codes.

## Separando perigo real de pânico de corrente de WhatsApp

Mensagens alarmistas dizendo *"nunca ligue o Bluetooth no shopping ou vão clonar seu celular em 3 segundos"* atrapalham mais do que ajudam: quem fica paranoico com mitos acaba cansando e ignora justamente os golpes reais que acontecem todos os dias no Brasil.

Vamos colocar cada um dos três temas sob a lupa técnica real, comparando o que é **ameaça ativa frequente** e o que é **risco teórico ou mito exagerado**:

| Vetor | Nível de risco real hoje | O que REALMENTE pode acontecer | O que é mito exagerado | Defesa prática que funciona |
| :--- | :--- | :--- | :--- | :--- |
| **QR Code falso (Quishing)** | **ALTO (golpe diário no Brasil)** | Etiqueta falsa colada sobre o QR Code original direcionando para site falso de phishing, pagamento Pix para laranja ou download de app malicioso | "Só apontar a câmera já instala vírus automaticamente" (falso em celulares atualizados; o golpe exige que você clique/confirme/baixe algo) | **Ler a prévia da URL** antes de abrir, conferir **nome/CNPJ real no Pix** e verificar se não há adesivo colado por cima |
| **Carregador USB público (Juice Jacking)** | **BAIXO a MÉDIO** (baixo em celular atualizado bloqueado; médio com cabos adulterados / clique em "Confiar") | Um cabo USB adulterado (ex.: cabo tipo O.MG) pode simular um teclado se o aparelho estiver desbloqueado, ou um totem malicioso pedir permissão de dados/USB | "Plugar 2 segundos na tomada USB do aeroporto rouba todas as senhas do banco" (Android e iOS modernos bloqueiam transferência de dados por padrão) | Usar **tomada AC comum + seu carregador**, levar **power bank** ou usar **bloqueador de dados USB** (~R$ 20 a R$ 40) |
| **Bluetooth ligado na rua** | **BAIXO** (em aparelhos com atualizações em dia) | Rastreamento comercial por beacons em shoppings, spam de pareamento (pop-ups irritantes), ou exploração de falhas antigas em celulares **sem atualização há anos** | "Ladrão no ônibus entra no app do banco só porque seu Bluetooth está ligado" | Manter **atualizações automáticas ligadas**, nunca aceitar pareamento desconhecido e ajustar AirDrop/Quick Share para **Apenas contatos** |

## 1. QR Code (Quishing): o risco nº 1 para prestar atenção

O QR Code nada mais é do que um **link ou código Pix desenhado em quadradinhos** que o olho humano não consegue ler antes de apontar a câmera. Golpistas exploram exatamente essa cegueira visual de quatro formas muito comuns no Brasil:

- **Adesivo colado por cima:** o criminoso imprime um adesivo idêntico e cola em cima do QR Code de pagamento da mesa do bar, do estacionamento, do parquímetro ou do cartaz de doação.
- **QR Code falso em e-mail ou carta corporativa (Quishing):** como filtros antispam bloqueiam links suspeitos em texto, golpistas colocam o link falso dentro de uma imagem QR Code pedindo "valide seu 2FA" ou "atualize seus dados bancários" no celular (que geralmente tem menos proteção corporativa que o PC).
- **QR Code de Pix com valor ou destinatário alterado:** você escaneia achando que está pagando a loja ou conta de luz, mas o nome que aparece na tela de confirmação é uma pessoa física desconhecida ou uma conta intermediária suspeita.
- **QR Code forçando download de `.apk` no Android:** promete cardápio, cupom ou rastreio de entrega, mas tenta baixar um arquivo instalador fora da Play Store.

### 4 hábitos que zeram o golpe do QR Code

1. **Olhe fisicamente para o papel/placa:** passe o dedo ou olhe de lado para ver se não há um **adesivo colado por cima** do QR Code impresso na mesa ou totem.
2. **Leia o endereço completo na prévia da câmera antes de tocar:** tanto a câmera nativa do Android quanto do iPhone mostram o domínio (ex.: `cardapio.restaurante.com.br` vs. `promo-pagamento-seguro.xyz`). Se o domínio for estranho ou encurtado (`bit.ly`, `tinyurl`) para algo que pede senha ou dinheiro, **não abra** (veja como reconhecer páginas falsas em [Phishing por e-mail, SMS e WhatsApp](/pt/phishing-por-e-mail-sms-e-whatsapp-teste-pratico-para-reconhecer)).
3. **Em pagamento Pix por QR Code, confira 3 itens antes da senha:** **nome completo / razão social**, **CNPJ ou CPF mascarado** e **instituição financeira** na tela do seu banco. Na dúvida, pergunte ao atendente antes de confirmar (como reforçamos em [Golpe do Pix](/pt/golpe-do-pix-os-roteiros-mais-usados-e-como-interromper-a-conversa)).
4. **Jamais digite senha de banco ou instale aplicativo vindo de QR Code de rua:** cardápio de restaurante nunca precisa baixar aplicativo nem pedir login do Google ou CPF.

## 2. Carregador público (USB): como carregar na viagem sem risco

Em aeroportos, rodoviárias, cafés e aviões, existem dois tipos de pontos de energia muito diferentes:

- **Tomada elétrica comum (AC de 2 ou 3 pinos):** transporta **somente energia elétrica**; não existe fio de dados na parede! Plugar **seu próprio carregador** na tomada da parede é 100% seguro contra invasão digital.
- **Porta USB direta na parede/poltrona ou cabo já plugado deixado por terceiros:** transporta energia + pinos de dados (`D+` e `D-`). Embora o Android (desde o Android 10+) e o iPhone exijam desbloqueio e confirmação explícita do usuário para transferir arquivos, cabos fisicamente modificados podem simular um teclado USB (HID) se o celular estiver desbloqueado.

### Regras simples para carregar fora de casa

- **Opção 1 (melhor):** leve um **power bank** carregado na mochila e use seu próprio cabo.
- **Opção 2:** plugue **seu próprio carregador de tomada** na tomada elétrica comum (AC).
- **Opção 3 (se só existir porta USB):** use um **adaptador bloqueador de dados USB** (conhecido como *USB Data Blocker*, que fisicamente não possui os pinos de dados, apenas energia), mantenha o celular **bloqueado** enquanto carrega e **nunca toque em "Confiar" ou "Transferência de arquivos"** se surgir um pop-up na tela.

## 3. Bluetooth: mitos, riscos reais e configuração correta

Você não precisa viver ligando e desligando o Bluetooth a cada 5 minutos se usa relógio inteligente, fone sem fio ou precisa dos [alertas nativos de rastreadores e AirTag](/pt/rastreadores-e-airtag-usados-contra-voce-como-detectar-no-android-e) (que dependem do Bluetooth ligado para detectar tags escondidas!). O risco real do Bluetooth hoje se concentra em três pontos fáceis de controlar:

- **Aparelhos sem atualização de segurança:** vulnerabilidades críticas de Bluetooth (como ataques de injeção de teclado em pilhas antigas) atingem principalmente celulares antigos que pararam de receber patches há anos. Mantenha [atualizações automáticas ligadas](/pt/atualizacoes-automaticas-a-defesa-gratuita-que-quase-todo-mundo-adia).
- **AirDrop (iPhone) e Quick Share (Android) abertos para "Todos":** deixe ambos configurados para **Apenas contatos** (ou **Recepção desativada**), evitando receber fotos indesejadas, spam ou tentativas de engenharia social no transporte público.
- **Pareamento acidental em carro alugado ou caixa de som pública:** ao devolver um **carro alugado**, lembre-se sempre de entrar na multimídia do carro e **excluir seu celular da lista de Bluetooth** (muitos carros sincronizam sua agenda de contatos e histórico de chamadas ao parear!).

## Checklist rápido de 60 segundos antes de sair para viajar

- **AirDrop / Quick Share** ajustados para **Apenas contatos** ou **Desativado**.
- **Atualizações do Android/iOS** em dia e tela com bloqueio biométrico + PIN forte.
- **Power bank** ou **carregador próprio de tomada AC** na mochila (evitando cabos USB desconhecidos).
- **Regra de ouro no QR Code:** conferir domínio na prévia, checar adesivo sobreposto e validar razão social/CNPJ antes de confirmar qualquer Pix.
- **Wi-Fi público:** revisar as regras em [Wi-Fi público do hotel e do aeroporto: o que fazer e o que nunca fazer](/pt/wi-fi-publico-do-hotel-e-do-aeroporto-o-que-fazer-e-o-que-nunca-fazer).

## Perguntas frequentes

### Se eu escanear um QR Code falso sem querer, mas NÃO abrir o link nem baixar nada, meu celular foi infectado?

Não. Em celulares Android e iOS atualizados, apenas ler o QR Code com a câmera nativa mostra o endereço de destino na tela e espera seu toque para abrir. Se você percebeu que o link era estranho e fechou a câmera sem clicar (ou fechou o navegador sem digitar dados nem instalar arquivos), não há infecção.

### Preciso instalar um aplicativo "leitor de QR Code com antivírus" da loja?

Não! Na verdade, muitos aplicativos gratuitos de "Leitor de QR Code" nas lojas de apps são cheios de anúncios enganosos ou rastreadores invasivos. Use sempre o **leitor nativo já embutido na câmera do iPhone ou do Android**, que exibe a prévia limpa do link antes de abrir.

### Posso deixar o Bluetooth ligado o tempo todo por causa do meu fone e do alerta de AirTag?

Sim, em celulares modernos com patches de segurança em dia o risco de manter o Bluetooth ativo é muito baixo, e ele traz benefícios reais (como os alertas de rastreadores desconhecidos). Basta **nunca aceitar pedidos de pareamento de dispositivos que você não iniciou** e manter AirDrop/Quick Share fechados para estranhos.

### Carregar o celular na porta USB do Uber, do ônibus ou da poltrona do avião é seguro?

O risco real de um motorista ou companhia aérea instalar hardware de ataque é baixíssimo, mas portas USB públicas sofrem desgaste físico, picos de tensão mal regulados e eventualmente deixam o celular em modo de dados se você clicar errado. Levar um **power bank** ou um **USB Data Blocker** de R$ 25 resolve tanto o risco de dados quanto a proteção elétrica da bateria.

### E o NFC (pagamento por aproximação do cartão ou celular)? Alguém consegue passar uma maquininha na minha bolsa no metrô?

O NFC funciona apenas a **menos de 2 a 4 centímetros de distância** e, no celular (Apple Pay / Google Wallet), **exige desbloqueio por biometria ou senha** para autorizar o pagamento (não funciona com a tela bloqueada!). No cartão físico com aproximação, você pode ajustar o limite de pagamento sem senha no app do banco ou guardar o cartão em carteira com proteção simples se isso te der mais tranquilidade.

## Fontes consultadas

- [CERT.br / NIC.br: Cartilha de Segurança para Internet (Dispositivos Móveis, Bluetooth e Phishing)](https://cartilha.cert.br/)
- [FCC / CISA: Consumer Advisories on Public USB Charging Stations and QR Code Phishing (Quishing)](https://www.cisa.gov/)
- [Banco Central do Brasil: Orientações de Segurança em Pagamentos com Pix e QR Code](https://www.bcb.gov.br/)

## Próximo passo

Complete sua rotina de segurança fora de casa lendo [Wi-Fi público do hotel e do aeroporto: o que fazer e o que nunca fazer](/pt/wi-fi-publico-do-hotel-e-do-aeroporto-o-que-fazer-e-o-que-nunca-fazer) e [Rastreadores e AirTag usados contra você: como detectar no Android e no iPhone](/pt/rastreadores-e-airtag-usados-contra-voce-como-detectar-no-android-e).
