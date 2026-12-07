# Coordenador Zigbee: como escolher e posicionar para a rede não falhar

**Resposta direta:** Um bom coordenador Zigbee precisa de chipset moderno e bem suportado (como Texas Instruments CC2652P ou Silicon Labs EFR32MG21/MG24), antena externa e conexão afastada da porta USB 3.0 do servidor usando cabo extensor USB 2.0 ou modelo ligado via rede PoE/Ethernet. Posicionar o coordenador no centro da casa, longe do roteador Wi-Fi e escolher um canal Zigbee sem sobreposição elimina mais de 80% das quedas atribuídas injustamente aos sensores.

## O essencial em quatro pontos

1. Jamais plugue um dongle Zigbee diretamente em uma porta USB 3.0 do mini PC ou Raspberry Pi: o ruído eletromagnético em 2,4 GHz derruba o alcance e trava pareamentos.
2. Coordenadores via Ethernet/PoE permitem colocar a antena no corredor central da casa enquanto o servidor fica escondido no rack ou no escritório.
3. Zigbee e Wi-Fi 2,4 GHz dividem a mesma faixa de frequência; fixar o Wi-Fi nos canais 1 ou 6 e o Zigbee no canal 25 (ou 20) evita interferência constante.
4. O coordenador inicia a rede, mas quem garante cobertura estável nos quartos são os dispositivos ligados na tomada elétrica que atuam como roteadores mesh.

## O papel real do coordenador na casa sem nuvem

Em uma casa conectada local, o coordenador Zigbee é o tradutor e maestro que liga todos os seus sensores de porta, botões sem fio, interruptores e tomadas inteligentes diretamente ao Home Assistant, sem precisar de hubs proprietários nem servidores na China ou nos EUA. Se você ainda está estruturando a arquitetura local da casa, vale começar pelo guia pilar [Automação sem nuvem: por que sua casa não precisa depender da internet](/pt/automacao-sem-nuvem-por-que-sua-casa-nao-precisa-depender-da-internet).

Existe uma regra rígida no protocolo Zigbee: cada rede tem apenas **um** coordenador. Ele cria a chave de criptografia, define o canal de rádio, autoriza novos dispositivos e coordena as tabelas de roteamento. Todos os demais aparelhos entram em um de dois papéis:
- **Roteadores (Routers):** dispositivos ligados permanentemente na energia elétrica (tomadas inteligentes, relés com fio neutro, lâmpadas ligadas direto na energia). Eles repetem o sinal para os cômodos vizinhos e mantêm a malha mesh viva.
- **Dispositivos finais (End Devices):** sensores a bateria (abertura, temperatura, presença, vazamento) e interruptores sem neutro. Eles dormem quase o tempo todo para economizar pilha e nunca repetem sinal de outros aparelhos.

Quando um iniciante reclama que o sensor de porta atrasa 5 segundos ou some da rede toda semana, o culpado quase nunca é o sensor. Na maioria esmagadora das instalações domésticas, a falha vem de uma combinação de três fatores: dongle velho ou mal escolhido, interferência de USB 3.0 / Wi-Fi 2,4 GHz ou falta de roteadores mesh espalhados pela casa.

## USB versus Ethernet/PoE: qual formato faz mais sentido

Hoje há dois formatos consolidados para coordenadores Zigbee que funcionam perfeitamente tanto no ZHA (integrado ao Home Assistant) quanto no Zigbee2MQTT.

| Critério | Dongle USB (ex.: Sonoff ZBDongle-P / ZBDongle-E) | Coordenador Ethernet / PoE (ex.: SLZB-06 / tubosZB) |
| :--- | :--- | :--- |
| Preço médio | Mais acessível | Intermediário |
| Posicionamento | Preso perto do servidor (exige cabo extensor USB 2.0) | Livre em qualquer ponto com cabo de rede pela casa |
| Virtualização (Proxmox / VM) | Requer passthrough USB bem configurado | Conecta direto por IP TCP, zero dor de cabeça com USB |
| Alimentação | Direta pela porta USB | PoE pelo cabo de rede ou USB-C em tomada comum |
| Indicação principal | Servidor já posicionado em área central da casa | Servidor no escritório/rack ou rodando em VM/Proxmox |

Se o seu Home Assistant roda em um Raspberry Pi na sala, um dongle USB com antena externa e um cabo extensor USB 2.0 de 1,5 metro resolve muito bem com baixo custo. Já se o seu servidor mora dentro de um armário fechado, no fundo da lavanderia ou dentro de uma máquina virtual no Proxmox, o coordenador Ethernet/PoE compensa logo no primeiro mês porque você leva a antena para o centro da planta e nunca mais sofre com desconexão de porta serial após reinicializações.

## Chipsets confiáveis hoje: Texas Instruments vs Silicon Labs

Evite adaptadores antigos baseados no chip CC2531 (aqueles pendrives baratinhos sem carcaça): eles têm memória minúscula, travam com pouco mais de 15 dispositivos e já estão defasados. Busque um destes dois chipsets modernos:

- **Texas Instruments CC2652P / CC2652P7 (ex.: Sonoff ZBDongle-P, SLZB-06):** reputação extremamente estável no Zigbee2MQTT há anos, excelente amplificador de sinal integrado e firmware Z-Stack muito maduro.
- **Silicon Labs EFR32MG21 / EFR32MG24 (ex.: Home Assistant SkyConnect / ZBT-1, Sonoff ZBDongle-E, SLZB-06M):** suporte oficial direto da equipe do Home Assistant (ZHA), desempenho excelente com o driver `ember` atual no Zigbee2MQTT e possibilidade de uso com Thread/Matter (embora seja fortemente recomendado dedicar um adaptador exclusivo para Zigbee e outro para Thread, em vez de rodar multiprotocolo no mesmo chip).

Para comparar coordenadores, sensores e interruptores compatíveis sem nuvem antes de comprar, consulte o [Comparador Zigbee, Thread e Matter](/pt/ferramentas/comparador-zigbee).

## O inimigo invisível: interferência de USB 3.0 e Wi-Fi 2,4 GHz

Este é o ajuste técnico que mais transforma uma rede instável em uma rede à prova de falhas. A especificação oficial da Intel documenta há anos que portas, cabos e SSDs externos **USB 3.0** irradiam ruído de banda larga exatamente na faixa de 2,4 GHz, a mesma usada pelo Zigbee. Quando você espeta o dongle Zigbee direto na traseira do mini PC ao lado de um cabo USB 3.0, o rádio fica praticamente surdo para sensores distantes.

A correção custa menos de R$ 20 e leva dois minutos:
1. Conecte o dongle em uma porta **USB 2.0** (preta) do servidor, nunca na USB 3.0 (azul).
2. Use um **cabo extensor USB 2.0 blindado** de 1 a 2 metros para afastar a antena do gabinete metálico, do HD externo e do roteador Wi-Fi.
3. Deixe a antena na vertical, em local aberto, longe de micro-ondas, aquários, espelhos grandes e paredes estruturais de concreto armado.

Em seguida, elimine a briga direta com o seu próprio Wi-Fi 2,4 GHz. No Wi-Fi, use apenas canais fixos não sobrepostos (1, 6 ou 11) em largura de 20 MHz. O Zigbee usa numeração diferente (canais 11 a 26), mas ocupa o mesmo espectro físico:
- Se o seu Wi-Fi 2,4 GHz usa **canais 1 e 6**, configure o Zigbee no **canal 25** (ou **20**).
- Se o seu Wi-Fi 2,4 GHz usa **canais 6 e 11**, configure o Zigbee no **canal 11** ou **15**.
- Atenção ao canal 26: alguns sensores antigos (especialmente modelos mais baratos) não suportam o canal 26. Os canais **15, 20 e 25** oferecem a melhor compatibilidade universal.

## Passo a passo para montar a malha na ordem certa

Muita gente comete o erro de parear primeiro todos os sensores a bateria na mesa do escritório e só depois distribuir pela casa. O resultado é que os sensores ficam presos a rotas ruins e caem quando vão para os cômodos distantes. Siga esta ordem:

1. **Posicione o coordenador** no ponto mais central possível da casa e defina o canal Zigbee antes de parear qualquer aparelho (mudar o canal depois costuma exigir re-parear parte dos dispositivos).
2. **Pareie primeiro todos os roteadores (tomadas, relés com neutro, lâmpadas sempre energizadas)** já instalados no local definitivo, começando pelos mais próximos do coordenador e avançando para os extremos da casa.
3. **Aguarde 15 a 30 minutos** para a malha consolidar as rotas entre os roteadores.
4. **Pareie os sensores a bateria por último, no local exato onde vão ficar instalados** (e, no Zigbee2MQTT, use a opção "Permit join" especificando o roteador mais próximo se quiser garantir o vínculo ideal).
5. **Conferência pelo mapa de rede:** abra o mapa de LQI no Zigbee2MQTT ou ZHA e verifique se algum cômodo distante está com sinal fraco. Se estiver, uma única tomada inteligente Zigbee instalada no corredor intermediário resolve o gargalo para vários sensores de uma vez.

## ZHA ou Zigbee2MQTT: qual escolher com seu coordenador

Os dois funcionam 100% locais e têm desempenho excelente:
- **ZHA (Zigbee Home Automation):** já vem nativo dentro do Home Assistant, configura em 3 cliques e exige zero manutenção extra de broker MQTT. Ótimo para quem quer simplicidade total.
- **Zigbee2MQTT:** roda como serviço independente (ou add-on), oferece suporte mais rápido a dispositivos novos, expõe mais configurações avançadas (como atualização de firmware OTA, calibração de sensores e *binding* direto entre botão e lâmpada) e continua funcionando mesmo se você reiniciar o Home Assistant.

Se você pretende expandir a casa para dezenas de dispositivos de marcas variadas (Aqara, Sonoff, Ikea, Tuya selecionados), o Zigbee2MQTT costuma entregar mais controle no médio prazo.

## Perguntas frequentes

### Quantos dispositivos um único coordenador Zigbee aguenta?
Um coordenador moderno (CC2652P ou EFR32MG21/MG24) gerencia facilmente mais de 100 dispositivos na rede inteira, desde que você tenha roteadores mesh suficientes (tomadas ou relés com neutro). Diretamente ligados ao coordenador sem roteadores no meio, o limite seguro fica em torno de 20 a 32 dispositivos filhos.

### Posso usar o mesmo dongle para Zigbee e Thread ao mesmo tempo?
Embora alguns chips Silicon Labs suportem firmware multiprotocolo experimental, a própria equipe do Home Assistant recomenda hoje usar um adaptador dedicado exclusivamente para Zigbee e outro separado se você quiser adicionar Thread no futuro. Isso evita instabilidades e quedas simultâneas nas duas redes.

### Preciso atualizar o firmware do coordenador antes de começar?
Sim, vale muito a pena conferir se há firmware estável mais recente antes de parear sua casa inteira, especialmente no Sonoff ZBDongle-E (driver `ember`) e nos modelos CC2652P com Z-Stack recente. Sempre faça backup da rede no Zigbee2MQTT ou ZHA antes de atualizar.

### Posso trocar de coordenador depois sem precisar parear tudo de novo?
Na maioria dos casos, sim. Tanto o ZHA quanto o Zigbee2MQTT permitem fazer backup do coordenador (incluindo o endereço IEEE em alguns fluxos) e restaurar a rede em um modelo mais novo, especialmente quando você migra entre chips da mesma família (como CC2652 para CC2652).

## Fontes consultadas

- Documentação oficial do Zigbee2MQTT sobre adaptadores suportados e boas práticas para estabilidade de rede.
- Documentação oficial do Home Assistant sobre integração ZHA e interferência de rádio em 2,4 GHz.
- White paper técnico da Intel sobre interferência eletromagnética de USB 3.0 na banda de 2,4 GHz.

## Próximo passo

Compare modelos de coordenadores, sensores e tomadas locais no [Comparador Zigbee, Thread e Matter](/pt/ferramentas/comparador-zigbee). Com o coordenador posicionado e o canal ajustado, avance para [Lâmpadas inteligentes que funcionam mesmo se a internet cair](/pt/lampadas-inteligentes-que-funcionam-mesmo-se-a-internet-cair) e explore todos os guias em [Automação Residencial Local (sem nuvem)](/pt/automacao-residencial-local-sem-nuvem).
