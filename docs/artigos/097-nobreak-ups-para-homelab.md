# Nobreak (UPS) para homelab: como dimensionar e desligar com segurança

**Resposta direta:** O papel de um nobreak (UPS) no homelab não é manter o servidor ligado por 8 horas durante um apagão, mas sim absorver piscadas rápidas de energia e dar de **5 a 15 minutos de bateria** para que o próprio servidor (via cabo USB + software **NUT**) execute um **desligamento limpo automático** antes de a bateria acabar, evitando corromper bancos de dados, sistemas de arquivos (ZFS/EXT4) e arranjos RAID. Para dimensionar certo no Brasil, some o consumo real em **watts (W)** do servidor, NAS e roteador, adicione 30% a 50% de folga, **confira o fator de potência (W reais, não só VA)** e dê preferência a modelos com **porta USB de comunicação** e **onda senoidal pura** quando houver fontes ATX com PFC ativo.

## O essencial em quatro pontos

1. **VA não é igual a Watts (W):** um nobreak "600 VA" comum no Brasil muitas vezes entrega apenas **300 W a 360 W reais** (fator de potência 0,5 ou 0,6); sempre olhe a potência em Watts na etiqueta ou ficha técnica antes de comprar.
2. **Sem cabo USB (NUT), o nobreak resolve só metade do problema:** se a luz acabar às 3h da madrugada por 2 horas e o servidor não souber que a bateria está em 20%, ele vai desligar bruscamente do mesmo jeito quando a bateria zerar.
3. **Onda senoidal pura vs. semissenoidal importa para fontes com PFC ativo:** mini PCs com fonte externa simples e roteadores aceitam nobreaks interativos comuns; já servidores ou desktops com fonte ATX de qualidade (PFC ativo) podem desarmar ou fazer ruído com nobreaks baratos de onda quadrada/aproximada.
4. **Bateria de nobreak é item de manutenção (2 a 4 anos):** uma bateria chumbo-ácido estacionária velha perde carga silenciosamente; faça um teste real de queda de energia a cada 6 meses para não descobrir na hora do temporal que ela só dura 8 segundos.

## Por que desligamento brusco é o maior inimigo silencioso do homelab

Quando você mantém um servidor doméstico rodando 24 horas (seguindo [O que é homelab e como começar do zero com o que você já tem](/pt/o-que-e-homelab-e-como-comecar-do-zero-com-o-que-voce-ja-tem) e [SSD ou HDD no NAS: onde cada um rende mais e onde é desperdício](/pt/ssd-ou-hdd-no-nas-onde-cada-um-rende-mais-e-onde-e-desperdicio)), há escritas constantes acontecendo na memória RAM e no cache dos discos: bancos PostgreSQL do Immich e Nextcloud, SQLite do Home Assistant e Vaultwarden e metadados do sistema de arquivos.

Uma única piscada de 2 segundos na rede elétrica brasileira (tão comum em tempestades de verão) derruba os discos no meio de uma gravação, pode corromper o banco de dados de um contêiner, disparar reconstruções longas de RAID (scrub/resilver) e até queimar fontes com o pico de retorno da concessionária. O nobreak (UPS, de *Uninterruptible Power Supply*) corta esse risco pela raiz.

## Comparativo: tipos de nobreak vendidos no Brasil para homelab

| Tipo de nobreak | Tipo de onda na bateria | Compatibilidade com PFC ativo | Custo aproximado no Brasil | Melhor uso |
| :--- | :--- | :--- | :--- | :--- |
| **Interativo semissenoidal** (ex.: APC Back-UPS, Intelbras XNB/ATTIV, SMS Station) | Aproximada (degraus) | Variável (pode desarmar em algumas fontes ATX com PFC ativo sob carga) | Baixo a moderado | Mini PCs com fonte externa tipo notebook, Raspberry Pi, roteador, ONU de fibra, switch e pequenos NAS |
| **Interativo senoidal puro** (ex.: APC Smart-UPS, Intelbras SNB, SMS Manager III Senoidal, NHS Premium Senoidal) | **Senoidal pura** (igual à tomada) | **Excelente** (100% compatível com qualquer fonte ATX/servidor) | Moderado a alto | Servidores montados em gabinete ATX, NAS de 4+ baias, Proxmox com PC desktop e equipamentos sensíveis |
| **Online dupla conversão (senoidal puro)** | **Senoidal pura contínua** (tempo de comutação zero) | **Excelente** | Alto (e ventoinha barulhenta 24h) | Pequenos escritórios críticos; costuma ser exagero e barulhento demais para quarto ou sala de casa |
| **Mini UPS DC (12 V / 5 V com bateria de lítio)** | Corrente contínua direta | Não se aplica (só para aparelhos DC!) | Muito baixo | Excelente para manter ONU de fibra, roteador Wi-Fi e Raspberry Pi ligados por horas com consumo mínimo |

## Passo a passo para dimensionar seu nobreak sem errar a conta

### Passo 1: Some o consumo REAL em Watts (não o valor da fonte!)

Use o wattímetro ou os valores reais que medimos em [Quanto custa manter um homelab ligado 24h? Medindo o consumo real](/pt/quanto-custa-manter-um-homelab-ligado-24h-medindo-o-consumo-real), considerando um pico de carga (boot dos discos ou backup rodando):

- Exemplo típico 1 (homelab compacto): Mini PC N100 (20 W pico) + NAS 2 baias (30 W pico) + ONU fibra + roteador + switch (25 W) = **75 W reais**.
- Exemplo típico 2 (homelab robusto): Servidor desktop/Proxmox (80 W pico) + NAS 4 baias (60 W pico) + roteador + switch PoE com câmeras (45 W) = **185 W reais**.

### Passo 2: Converta Watts em VA respeitando o fator de potência e deixe 40% de folga

Nunca compre um nobreak para trabalhar a 95% do limite. Multiplique seus Watts reais por **1,4** (folga de 40%) e depois divida pelo **fator de potência (FP)** do nobreak (em modelos domésticos, geralmente `0,5` a `0,7`; confira na ficha técnica):

- No Exemplo 1 (`75 W x 1,4 = 105 W` necessários): qualquer nobreak de **600 VA a 700 VA** (que entregue ~300 W a 360 W reais) sobra com folga gigantesca e segura o conjunto por **30 a 50 minutos**!
- No Exemplo 2 (`185 W x 1,4 = 259 W` necessários): prefira um nobreak **senoidal puro de 1.000 VA a 1.500 VA** (entregando 600 W a 900 W reais), garantindo boa autonomia e longevidade da bateria.

### Passo 3: Exija porta USB de comunicação (ou placa de rede)

Antes de fechar a compra, olhe a foto do painel traseiro do nobreak. Confirme se existe uma **porta USB (USB-B tipo impressora ou USB-A)** ou serial compatível com o padrão **HID UPS / NUT (Network UPS Tools)**. Modelos de entrada superbaratos sem porta USB apenas seguram a energia às cegas e não avisam o servidor quando a bateria está acabando!

**Atenção ao que NUNCA ligar no nobreak:** impressora a laser (puxa pico absurdo de corrente e queima o inversor), aquecedor, cafeteira, ventilador grande ou monitor secundário que você não precisa durante uma queda de luz. Ligue nas tomadas com bateria **apenas** o que precisa sobreviver à queda: servidor, NAS, roteador/ONU e switch principal.

## Configurando o desligamento automático com NUT (Network UPS Tools)

O **NUT (Network UPS Tools)** é o padrão livre mais confiável no Linux, Proxmox, TrueNAS, Synology e Home Assistant. Ele funciona no modelo **servidor + clientes**:

1. **Conecte o cabo USB** do nobreak ao servidor principal (ou ao Raspberry Pi / mini PC que fica ligado 24h).
2. **Instale e configure o NUT em modo `netserver`:** identifique o driver do seu nobreak (`nut-scanner -U`; quase todos os APC, CyberPower e muitos modelos USB modernos usam o driver `usbhid-ups`, enquanto alguns modelos nacionais como SMS/NHS usam `blazer_usb` ou `nutdrv_qx`; sempre consulte a lista de compatibilidade do NUT antes de comprar!).
3. **Configure o gatilho de desligamento conservador:** não espere a bateria cair para 5%! Programe o NUT (ou o painel de UPS do TrueNAS/Synology) para iniciar o desligamento limpo assim que a energia faltar por **5 minutos contínuos** OU quando a bateria atingir **35% a 40%**. Isso garante tempo de sobra para todas as máquinas virtuais e discos fecharem com calma e ainda preserva a vida útil da bateria (descargas totais até 0% matam baterias chumbo-ácido rápido!).
4. **Conecte outras máquinas da casa como clientes NUT pela rede:** se você tem um mini PC (Home Assistant) e um NAS separado no mesmo nobreak, o cabo USB vai em um deles e o outro lê o status do nobreak pela rede local, desligando ambos coordenadamente!
5. **Integre o NUT ao Home Assistant:** usando a integração oficial **Network UPS Tools (NUT)** no Home Assistant, você acompanha voltagem, carga em Watts, percentual da bateria e recebe alerta imediato no celular assim que a luz da sua rua cair (enquanto o roteador ainda está segurado pelo nobreak!).

### Não esqueça a configuração na BIOS para voltar sozinho depois!

Depois que o nobreak desliga seu servidor com segurança durante um apagão de 3 horas, você quer que tudo volte a funcionar automaticamente quando a energia retornar (especialmente se você estiver viajando!). Entre na BIOS/UEFI do servidor e ajuste **Restore on AC Power Loss** para **`Power On`** (ou `Last State`), lembrando que alguns nobreaks só religam a saída quando a bateria recupera pelo menos 15% a 20% de carga para evitar um novo apagão imediato.

## Manutenção simples para o nobreak não falhar na hora H

- **Teste real a cada 6 meses:** em um sábado de manhã tranquilo (com backup atualizado), puxe o plugue do nobreak da parede (ou desligue o disjuntor daquela tomada) e observe o servidor detectar a queda, enviar alerta no Home Assistant e executar o desligamento limpo sozinho.
- **Troque a bateria a cada 2 a 4 anos:** baterias seladas VRLA (geralmente 12V 7Ah ou 12V 9Ah) custam barato em lojas de eletrônica e você mesmo troca com uma chave Phillips (sempre com o nobreak desligado da tomada e respeitando a polaridade vermelho/preto!). Descarte a bateria velha em ponto de reciclagem apropriado, nunca no lixo comum.
- **Mantenha o nobreak em local ventilado:** calor excessivo dentro de rack fechado reduz pela metade a vida útil das baterias.

## Perguntas frequentes

### Filtro de linha DPS substitui um nobreak no homelab?

Não substitui, mas complementa! Um bom filtro de linha com DPS (como Clamper) protege contra surtos de tensão e raios na rede elétrica, porém não tem bateria: se a luz piscar por 1 segundo, seu servidor apaga no susto. O ideal é ter proteção contra surtos no quadro/tomada + nobreak para o servidor e NAS.

### Posso ligar uma régua ou extensão na saída do nobreak?

Para cargas pequenas do homelab (como roteador, switch e mini PC somando menos de 150 W), usar uma régua simples de boa qualidade (sem filtro estabilizador extra nem disjuntor vagabundo) é comum quando faltam tomadas atrás do nobreak. Jamais ligue um **estabilizador** antes ou depois de um nobreak!

### Nobreak gasta muita energia elétrica ligado 24 horas?

Um nobreak interativo doméstico moderno em standby (bateria já carregada) consome cerca de **5 W a 12 W** extras de perdas internas (aproximadamente R$ 3,50 a R$ 8,50 por mês na conta de luz). Já modelos online de dupla conversão mais antigos podem gastar 30 W a 50 W extras por ficarem convertendo energia o tempo todo.

### Meu notebook antigo usado como homelab já tem bateria interna: preciso de nobreak?

Para o notebook em si, a bateria interna saudável já funciona como um excelente nobreak embutido! Porém, lembre que sem nobreak no **roteador e na ONU da fibra**, você perde acesso remoto e alertas na hora que a luz cai; nesses casos, um pequeno **Mini UPS DC de 12 V** para o roteador e a fibra resolve por um custo bem baixo.

## Fontes consultadas

- Network UPS Tools (NUT): Official Documentation and Hardware Compatibility List (https://networkupstools.org/)
- Home Assistant Official Documentation: Network UPS Tools (NUT) Integration (https://www.home-assistant.io/integrations/nut/)
- TrueNAS Documentation: Configuring UPS Service and Automated Shutdown (https://www.truenas.com/docs/)

## Próximo passo

Revise o consumo real da sua bancada em [Quanto custa manter um homelab ligado 24h? Medindo o consumo real](/pt/quanto-custa-manter-um-homelab-ligado-24h-medindo-o-consumo-real) e a arquitetura geral de discos em [SSD ou HDD no NAS: onde cada um rende mais e onde é desperdício](/pt/ssd-ou-hdd-no-nas-onde-cada-um-rende-mais-e-onde-e-desperdicio), mantendo sempre a base de [O que é homelab e como começar do zero com o que você já tem](/pt/o-que-e-homelab-e-como-comecar-do-zero-com-o-que-voce-ja-tem). Com energia e discos protegidos, aprenda a organizar seus serviços da forma mais limpa em [Containers ou máquinas virtuais? Como decidir em cada projeto](/pt/containers-ou-maquinas-virtuais-como-decidir-em-cada-projeto) ou explore [Homelab, Self-hosting e NAS](/pt/homelab-self-hosting-nas).
