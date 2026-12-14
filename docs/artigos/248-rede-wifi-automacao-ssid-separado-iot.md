# Rede Wi-Fi para automação: SSID separado para IoT sem complicar a casa

**Resposta direta:** Criar um segundo nome de rede Wi-Fi (SSID) exclusivo em 2,4 GHz apenas para dispositivos de automação (tomadas, interruptores, lâmpadas, aspirador robô e câmeras) resolve quase todos os problemas de pareamento em roteadores modernos e protege seus computadores caso algum aparelho barato fique sem atualização. Você não precisa de equipamentos corporativos caros para começar: mesmo em roteadores domésticos simples, separar o SSID de IoT (com WPA2-PSK e senha própria) já elimina conflitos de banda e facilita futuras trocas de roteador.

---

## Pontos-chave

1. A imensa maioria dos dispositivos IoT Wi-Fi (ESP32, Tuya, Shelly, Sonoff, aspiradores) suporta **apenas 2,4 GHz** e trava durante a configuração em redes unificadas (Band Steering) ou configuradas exclusivamente em WPA3.
2. Ter um SSID fixo dedicado para IoT (como `Casa-IoT`) permite trocar a senha do Wi-Fi principal da família ou trocar de roteador no futuro **sem precisar resetar e parear 30 tomadas inteligentes uma por uma**.
3. **Sem complicar a vida:** se você quer simplicidade total, comece separando o SSID em 2,4 GHz com boa estabilidade; se o seu roteador suportar VLAN/firewall (como OpenWrt, UniFi, MikroTik ou Omada), dê o segundo passo bloqueando o acesso da rede IoT à internet externa e aos seus computadores pessoais.
4. Sempre que possível, prefira sensores e interruptores **Zigbee ou Thread** para tirar peso do Wi-Fi e deixe no SSID IoT apenas o que realmente precisa de Wi-Fi (câmeras locais, ESPHome, aspirador e tomadas específicas).

---

## Por que dispositivos IoT dão tanta dor de cabeça no Wi-Fi principal

Todo mundo que já comprou uma tomada ou interruptor Wi-Fi passou por isso: o aplicativo fica girando em "Procurando dispositivo..." e falha três vezes seguidas. Quase sempre a culpa é de um destes quatro ajustes padrão dos roteadores modernos:

1. **Band Steering (2,4 GHz e 5 GHz com o mesmo nome):** seu celular conecta em 5 GHz, tenta passar as credenciais para a tomada que só enxerga 2,4 GHz, e o pareamento trava.
2. **WPA3 obrigatório:** módulos ESP8266 e chips IoT mais antigos só entendem **WPA2-PSK (AES)** e recusam conexão em redes configuradas como "Somente WPA3".
3. **Troca da senha do Wi-Fi da família:** se um dia você troca a senha do Wi-Fi principal (ou troca de operadora/roteador), 25 dispositivos espalhados pela casa caem ao mesmo tempo e exigem reset físico um por um (alguns dentro da caixa do interruptor na parede!).
4. **Segurança e "barulho" na rede:** aparelhos IoT baratos raramente recebem atualizações de segurança e adoram mandar tráfego constante para servidores externos.

Criar um SSID dedicado (`Casa-IoT`) resolve os quatro problemas de uma vez.

---

## Dois níveis de separação: escolha o que cabe no seu roteador

Você não precisa virar administrador de redes corporativas para melhorar sua casa hoje. Escolha o nível compatível com o equipamento que você já tem:

| Nível | O que você precisa | O que resolve na prática | Dificuldade |
| :--- | :--- | :--- | :--- |
| **Nível 1: SSID 2,4 GHz dedicado (mesma sub-rede)** | Qualquer roteador doméstico que permita criar 2º SSID ou separar 2,4 GHz / 5 GHz | Resolve 100% dos erros de pareamento, separa senha da família dos dispositivos IoT e mantém Home Assistant enxergando tudo direto sem configurar mDNS/firewall | **Fácil (5 min)** |
| **Nível 2: SSID IoT em VLAN isolada (segurança máxima)** | Roteador/AP com suporte a VLAN (UniFi, TP-Link Omada, MikroTik, OpenWrt, pfSense/OPNsense) | Além de tudo do Nível 1, **impede que um dispositivo IoT comprometido acesse seu notebook, NAS ou celular**, e permite bloquear a saída de câmeras/dispositivos locais para a internet | **Intermediário (30 min)** |

*(Se quiser aprofundar na parte de VLANs e regras de firewall, veja nosso guia completo de [VLANs em casa sem complicar](/pt/vlans-em-casa-sem-complicar-separar-iot-visitas-e-computadores).)*

---

## Configurações perfeitas para o seu SSID de IoT (evite falhas)

Ao criar a rede dedicada para automação (por exemplo, `MinhaCasa-IoT`), aplique exatamente estes ajustes técnicos:

1. **Banda exclusiva:** **somente 2,4 GHz** (desative 5 GHz e 6 GHz nesse SSID).
2. **Largura de canal:** **20 MHz** (nunca 40 MHz em 2,4 GHz! 20 MHz tem muito menos interferência dos vizinhos e maior estabilidade para dispositivos distantes).
3. **Canal fixo limpo:** escolha manualmente o canal **1, 6 ou 11** (evite deixar em "Automático" se você também tem rede [Zigbee](/pt/coordenador-zigbee-como-escolher-e-posicionar-para-a-rede-nao-falhar), para que o Wi-Fi não pule para cima do canal do seu coordenador Zigbee!).
4. **Segurança:** **WPA2-PSK (AES)** (ou WPA2/WPA3 misto apenas se você confirmar que todos os seus dispositivos conectam bem; na dúvida, WPA2 puro é o campeão de compatibilidade em IoT).
5. **Nome e senha simples (sem caracteres exóticos):** use apenas letras e números na senha do SSID IoT (evite emojis, acentos, aspas ou espaços no nome da rede, pois firmwares simples de tomadas e câmeras travam ao ler caracteres especiais).
6. **IP fixo (reserva DHCP) para dispositivos locais críticos:** reserve um IP fixo no roteador para o Home Assistant, câmeras locais, ESPHome e relés Shelly. Isso evita que o IP mude depois de uma queda de luz e quebre a integração.

---

## Cuidado: a armadilha da "Rede de Visitantes" do roteador comum

Muita gente tenta usar a função pronta de **"Wi-Fi para Visitantes (Guest Wi-Fi)"** do roteador da operadora para colocar os dispositivos de automação. **Atenção:** a maioria das redes de visitantes liga automaticamente o **Isolamento de Clientes (AP Isolation)**, que bloqueia a comunicação entre aparelhos locais.

Se você colocar tomadas ESPHome, Shelly ou câmeras RTSP numa rede com Isolamento de Clientes ativado, **o seu [Home Assistant](/pt/home-assistant-para-iniciantes-instalacao-e-primeiros-dispositivos) não conseguirá conversar com eles localmente**! Use a Rede de Visitantes apenas para hóspedes e crie o SSID IoT sem isolamento em relação ao servidor do Home Assistant.

---

## Quando usar Zigbee/Thread em vez de encher o Wi-Fi de IoT

Mesmo com um SSID dedicado excelente, roteadores domésticos simples começam a engasgar quando passam de **30 a 40 clientes Wi-Fi simultâneos** (entre celulares, TVs, notebooks e dezenas de lâmpadas).

A divisão mais saudável para qualquer casa inteligente é:
- **No Zigbee / Thread:** sensores de porta, presença, temperatura, botões sem fio, interruptores e lâmpadas (zero peso no Wi-Fi, bateria dura anos e malha própria).
- **No SSID `Casa-IoT` (Wi-Fi 2,4 GHz):** câmeras com gravação local, aspirador robô, dispositivos ESPHome específicos, climatização/IR e tomadas de medição de energia onde o Zigbee não chega.

---

## Perguntas frequentes

### Se eu criar o SSID IoT, meu celular no Wi-Fi 5 GHz ainda controla tudo pelo Home Assistant?
Sim! No Nível 1 (mesma sub-rede), seu celular em 5 GHz conversa normalmente com o Home Assistant e com todos os dispositivos IoT. No Nível 2 (com VLAN), basta liberar a regra permitindo que a rede principal (`LAN`) inicie conexões para o Home Assistant (e, se precisar de descoberta mDNS/AirPlay, ativar o refletor mDNS), mantendo o bloqueio no sentido inverso (IoT -> LAN).

### Ocultar o nome do SSID IoT (Hidden SSID) aumenta a segurança?
Não. Ocultar o SSID não esconde a rede de nenhum scanner simples, piora a compatibilidade com vários módulos ESP32/Tuya e faz os dispositivos gastarem mais energia procurando a rede. Mantenha o SSID visível e protegido por uma senha longa (16+ caracteres).

### Preciso trocar o roteador da operadora para fazer isso?
Para o **Nível 1**, muitos roteadores de operadora já permitem desabilitar o Band Steering e deixar um SSID exclusivo em 2,4 GHz. Se o aparelho da operadora for totalmente travado ou instável com mais de 15 dispositivos, colocar o modem da operadora em modo *Bridge* e usar um roteador próprio de boa qualidade (como modelos compatíveis com OpenWrt, Asus, UniFi ou TP-Link Omada) é o melhor upgrade de estabilidade que você pode fazer na sua casa conectada.

---

## Próximo passo prático

Entre hoje no painel do seu roteador, confira se a banda de 2,4 GHz está travada em **20 MHz** em um canal fixo (1, 6 ou 11) longe do seu Zigbee, e crie um SSID dedicado `Casa-IoT` em WPA2-PSK. A partir do próximo dispositivo que você comprar, pareie direto nessa rede e dê adeus aos erros de configuração e às trocas de senha traumáticas.
