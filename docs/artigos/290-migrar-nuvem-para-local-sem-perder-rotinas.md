# Migrar da nuvem para o local sem perder rotinas: plano em etapas

**Resposta direta:** Para migrar sua casa inteligente da nuvem (Alexa, Google Home, Tuya ou eWeLink) para controle 100% local sem derrubar rotinas da família, faça a transição em cinco etapas graduais ao longo de 4 a 6 semanas: instale o Home Assistant em paralelo sem desligar nada, integre primeiro os dispositivos que já suportam controle local, migre sensores críticos e iluminação de passagem para Zigbee/Matter local, recrie e teste as rotinas principais mantendo o sistema antigo apenas como reserva temporária e, por último, desative os aplicativos de nuvem quando cada cômodo estiver estável por pelo menos 7 dias.

O maior erro ao sair da automação em nuvem é tentar fazer um "corte seco" no sábado à tarde: desconectar dezenas de tomadas e lâmpadas do aplicativo antigo, apagar todas as rotinas da Alexa ou do Google Home e tentar reconstruir tudo de uma vez. Quando algo dá errado às 21h, ninguém consegue apagar a luz do quarto e a família pede para voltar tudo como era antes. Uma migração em fases mantém a casa funcionando normalmente em todos os dias do processo.

## Pontos-chave

1. Nunca desmonte a automação antiga antes de ter o servidor local (Home Assistant) rodando estável e com backup configurado.
2. Mapeie seus dispositivos em três grupos: compatíveis com controle local via LAN, migráveis para Zigbee/Matter e dependentes exclusivos de nuvem que serão substituídos aos poucos.
3. Migre um cômodo ou uma função por semana (começando por sensores e luzes secundárias) e só apague a rotina antiga na nuvem depois de 7 dias sem falhas no sistema local.
4. Você pode manter comandos de voz durante a transição enquanto a lógica, os horários e as automações reais já rodam 100% dentro da sua casa.

## Por que migrar aos poucos protege sua rotina

Em uma casa habitada, previsibilidade vale mais do que pureza técnica no dia 1. Entender os benefícios reais ajuda a manter o foco durante a transição: menor latência, privacidade, imunidade a quedas de internet e fim do risco de um fabricante descontinuar o servidor. Se quiser revisar os fundamentos, consulte [automação sem nuvem: por que sua casa não precisa depender da internet](/pt/automacao-sem-nuvem-por-que-sua-casa-nao-precisa-depender-da-internet).

A regra central deste plano é **convivência temporária**: o sistema novo (Home Assistant local) entra ao lado do antigo, assume uma rotina de cada vez e só aposenta a nuvem quando já provou que funciona melhor.

## Etapa 1 (Semana 1): inventário e base local em paralelo

Antes de desconectar qualquer tomada ou interruptor da parede, prepare o terreno:

1. **Liste todas as rotinas ativas hoje** na Alexa, Google Home, Smart Life/Tuya ou eWeLink (por exemplo: "luz da varanda ao pôr do sol", "desligar tudo às 23h", "aviso de porta aberta").
2. **Classifique cada dispositivo que você já possui:**
   - **Prontos para local:** dispositivos Zigbee, Matter over Wi-Fi/Thread, Shelly, Sonoff com modo LAN/ESPHome, TVs e mídia com API local.
   - **Híbridos (nuvem hoje, local com ponte):** dispositivos Tuya Wi-Fi que suportam LocalTuya/Tuya Local (funcionam em LAN, mas dão um pouco mais de trabalho inicial).
   - **Presos à nuvem:** lâmpadas e sensores Wi-Fi proprietários sem API local. Não jogue fora no primeiro dia; deixe para substituir quando queimarem ou quando sobrar orçamento.
3. **Suba o Home Assistant em hardware dedicado** (mini PC com SSD + coordenador Zigbee USB com cabo extensor). Se ainda não montou a base, siga [home assistant server em mini PC: instalação local do zero](/pt/home-assistant-server-em-mini-pc-instalacao-local-do-zero).
4. **Configure o backup automático logo na primeira semana** usando o roteiro de [backup do Home Assistant](/pt/backup-do-home-assistant-restaure-toda-a-automacao-em-um-pc-novo).

Ao final da Semana 1, nada mudou para os moradores, mas o cérebro local já está pronto.

## Etapa 2 (Semana 2): traga a lógica para o local mantendo os aparelhos atuais

Nesta fase, o objetivo é tirar a "inteligência" dos servidores externos.

- Integre no Home Assistant os dispositivos que já funcionam localmente na sua rede (Shelly, Zigbee, emissores infravermelhos locais, tomadas com firmware aberto ou integração LAN).
- Para aparelhos que ainda estão na nuvem (como uma conta Tuya ou ar-condicionado antigo), conecte temporariamente para ter tudo em um só painel, mas **não crie novas automações no aplicativo do fabricante**.
- Recrie no Home Assistant as rotinas mais simples baseadas em horário (como acender a luz externa ao pôr do sol e apagar às 23h) e desative apenas essas rotinas específicas no app antigo.

Se você tiver ar-condicionado controlado por app de nuvem lento, já vale migrar para controle local conforme [ar-condicionado antigo no Home Assistant com infravermelho local](/pt/ar-condicionado-antigo-no-home-assistant-com-infravermelho-local).

## Etapa 3 (Semanas 3 e 4): migre sensores e iluminação por cômodo

Sensores a bateria Wi-Fi na nuvem são os campeões de atraso (3 a 8 segundos para acender uma luz) e consumo de pilha. Substituí-los por sensores Zigbee locais traz o maior salto perceptível de qualidade.

- **Comece por um cômodo de alto impacto e baixo risco:** corredor, lavabo ou área de serviço.
- Pareie os sensores Zigbee (presença, porta/janela, vazamento) e crie as automações locais equivalentes. Se precisar de ideias testadas, veja [do zero ao útil em um fim de semana: 5 automações locais para começar](/pt/do-zero-ao-util-em-um-fim-de-semana-5-automacoes-locais-para-comecar).
- **Teste de 7 dias:** deixe a rotina rodar localmente por uma semana inteira. Ajuste tempos de desligamento e brilho noturno com base no feedback de quem mora com você.
- Só depois de 7 dias lisos, remova o sensor antigo da nuvem e passe para o próximo cômodo (sala, cozinha ou quartos).

## Etapa 4 (Semana 5): substitua gatilhos de voz por controles físicos e rotinas locais

Muita gente acha que depende da Alexa ou do Google Assistente porque usa voz para acionar cenas de "Bom dia" e "Boa noite". Na prática, botões físicos Zigbee e sensores tornam a casa mais rápida e silenciosa.

- Instale um botão físico Zigbee na cabeceira e outro perto da porta principal para acionar cenas locais sem falar nada. Veja exemplos práticos em [rotina de bom dia e boa noite 100% local](/pt/rotina-de-bom-dia-e-boa-noite-100-local-sem-assistente-de-voz-na-nuvem).
- Se ainda quiser comando de voz, você tem dois caminhos saudáveis: manter a caixinha de voz apenas como "microfone" acionando cenas já locais do Home Assistant, ou testar o assistente de voz local do próprio Home Assistant (Assist). Confira o estado atual em [controle por voz local no Home Assistant](/pt/controle-por-voz-local-no-home-assistant-o-que-ja-funciona-em).

## Etapa 5 (Semana 6): teste de desconexão da internet e limpeza final

O teste definitivo de uma casa verdadeiramente local leva 15 minutos em um domingo de manhã:

1. Desconecte o cabo de internet (WAN) do seu roteador, mantendo o Wi-Fi interno e o servidor local ligados.
2. Ande pela casa testando: luzes de presença acendem? Botão de boa-noite funciona? Sensores de porta e vazamento registram no painel local? Interruptores físicos respondem normalmente?
3. Anote qualquer dispositivo que parou de responder sem internet. Esses são os últimos itens que ainda dependem de nuvem.
4. Reconecte a internet, desinstale os aplicativos redundantes de nuvem do celular (ou revogue permissões antigas) e atualize seu mapa de dispositivos.

## Cronograma resumido de migração sem sustos

| Etapa | Duração | Foco principal | Critério para avançar |
| --- | --- | --- | --- |
| 1. Base paralela | Semana 1 | Home Assistant + Zigbee + backup | Servidor 7 dias sem travar |
| 2. Lógica local | Semana 2 | Integrar LAN + migrar horários | Rotinas básicas rodando no HA |
| 3. Por cômodo | Semanas 3–4 | Sensores e luzes Zigbee/Matter | 7 dias sem falhas por cômodo |
| 4. Botões e cenas | Semana 5 | Botões físicos e cenas locais | Família confortável sem app antigo |
| 5. Teste offline | Semana 6 | Tirar cabo WAN e validar tudo | Casa funciona 100% sem internet |

## O que fazer com dispositivos antigos presos na nuvem

Você não precisa jogar dinheiro fora substituindo tudo de uma vez. Use uma regra prática de substituição gradual:

- **Troque logo:** sensores de movimento/porta Wi-Fi lentos, sensores de vazamento e relés de iluminação principal que falham quando a internet cai.
- **Mantenha até o fim da vida útil:** lâmpadas decorativas secundárias, tomadas usadas raramente (como árvore de Natal ou ventilador eventual) e eletrodomésticos com app próprio que não interferem na rotina central.

## Perguntas frequentes

### Preciso trocar todos os meus interruptores e lâmpadas Wi-Fi para migrar para o local?

Não. Muitos dispositivos Wi-Fi (como linha Shelly, dispositivos com Matter ou modelos compatíveis com ESPHome/Tasmota) já funcionam 100% localmente sem trocar o hardware. Para aparelhos presos à nuvem, mantenha-os em funções secundárias e substitua por Zigbee ou Matter apenas conforme a necessidade ou quando precisar repor uma peça.

### E se a minha família continuar querendo usar o celular fora de casa para controlar luzes ou ver sensores?

Migrar para automação local não significa perder o acesso remoto. Você pode acessar seu Home Assistant fora de casa com segurança usando uma VPN pessoal (como Tailscale ou WireGuard) ou o serviço opcional Nabu Casa, mantendo toda a execução das automações dentro da sua casa e seus dados sob seu controle.

### Quanto tempo demora uma migração completa para uma casa com 20 a 30 dispositivos?

Seguindo o plano gradual de um cômodo ou grupo por semana, uma casa típica de 20 a 30 dispositivos completa a transição em 4 a 6 semanas dedicando apenas 1 a 2 horas por fim de semana, sem nenhuma noite sem luz e sem estresse para quem mora junto.
