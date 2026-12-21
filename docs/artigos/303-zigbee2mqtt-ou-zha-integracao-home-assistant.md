# Zigbee2MQTT ou ZHA: qual integração Zigbee escolher no Home Assistant

**Resposta direta:** No Home Assistant, escolha ZHA se você quer instalação em 2 minutos sem containers extras, poucos dispositivos populares (lâmpadas, tomadas e sensores básicos) e manutenção mínima; escolha Zigbee2MQTT (Z2M) se você usa sensores chineses variados (Aqara, Tuya, Sonoff), quer expor recursos avançados (sensibilidade de presença, calibração, binds diretos e atualizações OTA mais amplas), deseja desacoplar a rede Zigbee dos reinícios do Home Assistant ou planeja crescer além de 25 a 30 dispositivos.

Quando você compra seu primeiro coordenador USB Zigbee para montar uma casa inteligente local, a primeira grande dúvida dentro do Home Assistant aparece imediatamente: usar a integração nativa **ZHA (Zigbee Home Automation)** ou instalar o **Zigbee2MQTT** com um broker MQTT (Mosquitto)? Ambos funcionam 100% localmente, sem nuvem e com o mesmo hardware, mas mudam bastante a flexibilidade, a compatibilidade com dispositivos baratos e a forma como você mantém sua casa no longo prazo.

## Pontos-chave

1. **ZHA** já vem nativamente no Home Assistant: plugou o dongle USB, reconheceu, pronto. Menos peças móveis, mas menos opções avançadas em dispositivos Tuya e sensores mais recentes.
2. **Zigbee2MQTT** exige apenas mais dois componentes leves (broker Mosquitto + add-on/container Z2M), mas oferece compatibilidade superior (mais de 3.800 dispositivos suportados), painel web dedicado muito claro e independência dos reinícios do Home Assistant.
3. Você **não pode** rodar ZHA e Zigbee2MQTT usando o mesmo coordenador USB ao mesmo tempo; cada integração precisa de controle exclusivo sobre o dongle.
4. Migrar de ZHA para Z2M depois exige re-parear os dispositivos um por um; por isso vale dedicar 10 minutos agora para escolher a opção certa antes de colar 30 sensores pela casa.

## Como cada integração funciona na prática

Antes de comparar recursos, entenda a diferença arquitetural simples entre as duas opções dentro da sua [automação sem nuvem](/pt/automacao-sem-nuvem-por-que-sua-casa-nao-precisa-depender-da-internet):

- **ZHA (Zigbee Home Automation):** roda diretamente dentro do próprio processo do Home Assistant. Quando o Home Assistant reinicia para uma atualização, a rede Zigbee também reinicia junto por alguns segundos.
- **Zigbee2MQTT (Z2M):** roda como um serviço independente (add-on no Home Assistant OS ou container Docker separado) que conversa com o Home Assistant usando o protocolo local MQTT (via broker Mosquitto). Se você reiniciar o Home Assistant, a rede Zigbee continua de pé e os estados voltam instantaneamente.

## Comparativo direto: ZHA vs. Zigbee2MQTT

| Critério | ZHA (Nativo) | Zigbee2MQTT (Z2M) |
| --- | --- | --- |
| Facilidade inicial | Plug-and-play (2 minutos) | Requer Mosquitto + Z2M (10 a 15 minutos) |
| Compatibilidade de marcas | Boa em grandes marcas (Hue, IKEA, Sonoff) | Excelente (incluindo sensores Tuya/Aqara raros) |
| Controles avançados por dispositivo | Básicos (depende de *quirks* no HA) | Completos (sensibilidade, LED, modo desacoplado, calibração) |
| Mapa visual da rede e LQI | Simples | Detalhado, com link quality, rotas e tabela de dispositivos |
| Atualização de firmware (OTA) | Suportada, mas menos abrangente | Muito ampla e fácil de acionar pela interface |
| Comportamento ao reiniciar o HA | Reinicia junto com o Home Assistant | Permanece online sem interromper a malha Zigbee |
| Uso de memória RAM | Muito baixo | Baixo (cerca de 80 MB a 150 MB extras) |
| Possibilidade de usar fora do HA | Não (exclusivo do Home Assistant) | Sim (qualquer sistema compatível com MQTT) |

## Quando escolher ZHA sem culpa

O ZHA evoluiu muito nos últimos anos e é a escolha mais sensata em cenários específicos:

1. **Casa pequena ou projeto inicial enxuto:** até 15 ou 20 dispositivos de marcas bem suportadas (Sonoff, Philips Hue, IKEA Tradfri, Aqara tradicionais).
2. **Quem quer zero complexidade extra:** você não quer aprender o que é broker MQTT, usuário/senha de tópicos ou configurar YAML de adaptador.
3. **Hardware muito limitado:** se você está rodando em um dispositivo bem antigo com pouca RAM, evitar containers adicionais ajuda.

Se você está dando os primeiros passos, confira também [Home Assistant para iniciantes: instalação e primeiros dispositivos](/pt/home-assistant-para-iniciantes-instalacao-e-primeiros-dispositivos).

## Quando escolher Zigbee2MQTT (a escolha favorita de quem expande)

Se você pretende automatizar vários cômodos com sensores de presença mmWave, botões sem fio baratos, tomadas com medição de energia e relés Tuya/Sonoff, o Zigbee2MQTT compensa cada minuto da instalação inicial:

- **Suporte rápido a lançamentos:** sensores chineses novos costumam ganhar suporte completo no Z2M semanas ou meses antes de receberem um *quirk* estável no ZHA.
- **Ajustes finos essenciais:** em sensores de presença mmWave ou interruptores inteligentes, o Z2M frequentemente expõe parâmetros cruciais (distância máxima de detecção, atraso de ausência, comportamento após queda de energia e modo *detached* de interruptor) que no ZHA às vezes ficam escondidos ou indisponíveis.
- **Diagnóstico superior de sinal:** quando um sensor cai da rede, o painel web do Z2M mostra exatamente qual repetidor ele está usando, o valor de LQI e os logs em tempo real. Veja como fortalecer sua malha em [Zigbee com repetidores: mapa da rede e sinal fraco](/pt/zigbee-com-repetidores-mapa-da-rede-sinal-fraco-e-dispositivos-que).
- **Backup limpo e portável:** toda a configuração dos dispositivos e nomes amigáveis fica salva em arquivos simples na pasta `zigbee2mqtt`, facilitando migrar para outro mini PC no futuro.

## Cuidados com o coordenador USB antes de instalar qualquer um dos dois

Independentemente de escolher ZHA ou Zigbee2MQTT, 80% dos problemas de instabilidade Zigbee vêm do hardware físico mal posicionado, não do software:

1. **Use sempre um cabo extensor USB de 1 a 2 metros** ligado em uma porta **USB 2.0** (portas USB 3.0 geram ruído eletromagnético exatamente na faixa de 2,4 GHz usada pelo Zigbee).
2. **Afaste o dongle do roteador Wi-Fi** (pelo menos 1 metro de distância) e verifique se o canal Zigbee (geralmente 15, 20 ou 25) não está sobreposto ao canal do seu Wi-Fi 2,4 GHz.
3. **Verifique o chip do seu coordenador:** chips Texas Instruments (CC2652P, como Sonoff Dongle-P) e Silicon Labs (EFR32MG21, como Sonoff Dongle-E ou SkyConnect/ZBT-1) funcionam muito bem hoje tanto no ZHA quanto no Z2M (com driver `ember` atualizado nos Silicon Labs).

Veja os detalhes completos de posicionamento em [coordenador Zigbee: como escolher e posicionar para a rede não falhar](/pt/coordenador-zigbee-como-escolher-e-posicionar-para-a-rede-nao-falhar).

## Passo rápido para instalar Zigbee2MQTT no Home Assistant OS

Se você decidiu ir direto de Zigbee2MQTT no Home Assistant OS, o processo leva menos de 15 minutos:

1. Instale o add-on oficial **Mosquitto broker** na loja de add-ons, crie um usuário local específico para MQTT no Home Assistant e inicie o serviço.
2. Adicione o repositório oficial do **Zigbee2MQTT** na loja de add-ons e instale o add-on.
3. Em **Configurações > Sistema > Hardware > Todo o hardware**, copie o caminho `/dev/serial/by-id/...` do seu dongle USB (nunca use `/dev/ttyUSB0`, que pode mudar ao reiniciar).
4. Cole o caminho na configuração `serial.port` do Z2M, inicie o add-on e clique em **Abrir interface web**.
5. Ative **Permit join (Permitir pareamento)** apenas enquanto estiver pareando novos sensores e desative ao terminar.

Com a rede pronta, você já pode colocar para rodar as ideias de [do zero ao útil em um fim de semana: 5 automações locais para começar](/pt/do-zero-ao-util-em-um-fim-de-semana-5-automacoes-locais-para-comecar).

## Perguntas frequentes

### Posso testar o ZHA primeiro e migrar para o Zigbee2MQTT depois?

Pode, mas saiba que não existe migração automática de um clique entre ZHA e Z2M. Se você já tiver 25 sensores colados nas portas e janelas e 15 automações prontas, migrar depois dará um trabalho considerável para re-parear tudo e ajustar nomes de entidades. Se você já sabe que vai comprar sensores variados (Tuya, Aqara, mmWave), vale começar direto no Zigbee2MQTT.

### O Zigbee2MQTT deixa o Home Assistant mais lento por passar pelo MQTT?

Não. O broker Mosquitto rodando localmente entrega mensagens MQTT em menos de 1 a 5 milissegundos. Na prática, o tempo de resposta entre apertar um botão Zigbee e acender uma luz é idêntico ao ZHA e imperceptível ao olho humano.

### Qual é melhor se eu quiser misturar dispositivos Zigbee e Matter/Thread?

Zigbee e Thread são redes diferentes. Se você pretende usar um único dongle exclusivo para Zigbee, tanto ZHA quanto Z2M funcionam perfeitamente e deixam você adicionar um segundo dongle dedicado a Thread/Matter no futuro sem conflito (evite o modo multiprotocolo experimental no mesmo dongle, que costuma causar instabilidade).
