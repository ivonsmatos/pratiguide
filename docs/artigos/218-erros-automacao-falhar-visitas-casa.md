# Erros que fazem a automação falhar com visitas em casa e como evitar

**Resposta direta:** A automação residencial falha com visitas quando assume que todo mundo na casa sabe comandos de voz, usa o aplicativo do morador ou segue a mesma rotina de horários. Para evitar constrangimentos e luzes desligando sozinhas, mantenha controle físico intuitivo em todos os interruptores, crie um "Modo Visitas" simples no Home Assistant que pause rotinas agressivas e evite sensores que apaguem a luz do banheiro ou do quarto de hóspedes sem confirmação real de saída.

## Pontos-chave

1. Mantenha interruptores físicos responsivos em áreas comuns e quartos de hóspedes, evitando lâmpadas smart que quebram a rede quando o botão da parede é desligado.
2. Crie um ajudante `Modo Visitas` no Home Assistant para pausar automações de ausência por GPS, desligamento agressivo de luzes e anúncios por voz (TTS).
3. No banheiro social, combine sensor de movimento com sensor de porta ou use sensor de presença mmWave com temporizador estendido para não apagar a luz com alguém dentro.
4. Forneça Wi-Fi de visitantes isolado em rede separada e controles simples (etiquetas ou tablet em modo quiosque) para eliminar atritos com hóspedes.

---

## Por que a visita é o melhor teste de usabilidade da casa inteligente

Quem mora na casa decorou cada detalhe da própria automação: sabe que o interruptor da esquerda aciona a cena de leitura, que dois cliques ligam o abajur e que basta falar uma frase específica para abrir a cortina. Para uma visita (pais, sogros, amigos ou diarista), esse conhecimento invisível não existe.

Quando alguém entra no banheiro e a luz apaga depois de dois minutos porque ficou parado no box, ou quando tenta dormir no quarto de hóspedes e não acha como desligar a fita de LED sem pedir ajuda, a automação deixa de ser conforto e vira fonte de vergonha. Uma casa bem automatizada deve funcionar de forma ainda mais simples para quem nunca pisou ali antes do que para quem a programou.

---

## Os 7 erros mais comuns com visitas (e como corrigir cada um)

### 1. Trocar interruptores por lâmpadas smart sem controle físico previsível

Esse é o campeão absoluto de falhas. Se a visita aperta o interruptor da parede para apagar a luz, corta a energia da lâmpada smart e derruba toda a malha Zigbee ou Wi-Fi daquele cômodo. Na hora seguinte, ninguém consegue acender pelo celular nem pela voz, e a pessoa acha que quebrou alguma coisa.

**Como evitar:** sempre que possível, priorize [interruptores smart ou relés atrás do botão](/pt/interruptores-ou-lampadas-smart-a-decisao-que-muda-custo-e-praticidade) em vez de depender só de lâmpadas inteligentes em áreas comuns e quartos de hóspedes. O botão na parede precisa responder imediatamente ao toque comum (ligar e desligar), mesmo que a internet caia ou o servidor reinicie. Se houver lâmpada smart por necessidade de cor ou dimerização, use modo desacoplado (decoupled) com fallback local para que o clique físico sempre funcione.

### 2. Sensor de movimento simples no banheiro de visitas

Sensores PIR comuns detectam apenas movimento amplo. Se a visita entra no lavabo ou no box do banheiro social, fica parada por 90 segundos e a luz apaga de repente, a experiência é péssima: a pessoa precisa acenar no escuro para a iluminação voltar.

**Como evitar:** há duas soluções confiáveis. A primeira é combinar o sensor de movimento com um sensor magnético de abertura na porta (lógica de "wasp in a box"): se a porta fechou após detectar movimento dentro, a luz não apaga enquanto a porta não abrir novamente. A segunda é usar um [sensor de presença mmWave](/pt/sensor-de-presenca-ou-de-movimento-automacao-de-luz-que-nao-irrita) bem calibrado ou simplesmente aumentar o temporizador de desligamento para 15 a 20 minutos quando o Modo Visitas estiver ativo.

### 3. Automação de "ninguém em casa" baseada só no celular dos moradores

Muita gente configura o [Home Assistant](/pt/home-assistant-para-iniciantes-instalacao-e-primeiros-dispositivos) para desligar luzes, ar-condicionado, TV e armar o alarme assim que os celulares dos moradores saem da zona geográfica da residência. O problema acontece no dia em que você sai rapidinho na padaria ou vai trabalhar deixando um familiar hospedado: cinco minutos depois, a casa apaga tudo, corta o ar-condicionado e dispara a sirene na cabeça da visita.

**Como evitar:** toda automação de saída ("Away") precisa verificar uma condição obrigatória antes de agir: `input_boolean.modo_visitas == off`. Enquanto o Modo Visitas estiver ligado, a casa nunca entra em modo vazio automaticamente apenas porque o celular dos moradores saiu do bairro.

### 4. Rotinas de horário rígidas no quarto de hóspedes e na sala

Acordar um convidado às 6h30 porque a persiana abriu sozinha, ou desligar a televisão da sala às 23h porque a automação de "Boa Noite" assumiu que todo mundo foi dormir, transforma a casa em um ambiente hostil.

**Como evitar:** separe as rotinas por cômodo e por perfil. O quarto de hóspedes nunca deve ter abertura automática de [cortinas e persianas](/pt/cortinas-e-persianas-automatizadas-motores-trilhos-e-integracao-local) por horário fixo. E a rotina noturna da sala deve verificar se a TV está desligada (via consumo de energia na tomada ou estado do reprodutor de mídia) e se não há presença recente antes de apagar tudo.

### 5. Mensagens de voz inesperadas e anúncios invasivos

Alto-falantes inteligentes anunciando em volume alto "Máquina de lavar terminou", "Fulano chegou em casa" ou "Porta da varanda aberta" assustam quem não espera ouvir uma voz saindo do nada no corredor, especialmente tarde da noite.

**Como evitar:** restrinja anúncios por voz (TTS) a horários diurnos e desative alertas não urgentes quando o Modo Visitas estiver ligado. Notificações operacionais de rotina funcionam muito melhor no celular dos moradores do que em caixas de som na sala.

### 6. Controles espalhados só no celular do dono da casa

Se a visita precisa mandar mensagem para você perguntando como liga o ar-condicionado, qual é a senha do Wi-Fi ou como acende a luz da varanda, faltou interface local pensada para terceiros.

**Como evitar:** deixe um controle físico dedicado (como um pequeno botão Zigbee etiquetado na cabeceira do quarto de hóspedes) ou um [dashboard da casa no tablet](/pt/dashboard-da-casa-no-tablet-painel-simples-para-a-familia-inteira-usar) em modo quiosque na parede da sala, exibindo apenas os controles essenciais das áreas comuns e um QR Code para a rede Wi-Fi de visitantes.

### 7. Colocar visitas na mesma rede dos dispositivos de automação

Entregar a senha da rede principal para qualquer convidado parece inofensivo, mas basta alguém clicar sem querer no ícone de transmissão (Cast) para interromper o vídeo da TV da sala ou acessar páginas locais de roteadores e hubs sem proteção.

**Como evitar:** crie uma rede Wi-Fi separada com isolamento de clientes (Guest Wi-Fi ou [VLAN de visitas](/pt/vlans-em-casa-sem-complicar-separar-iot-visitas-e-computadores)), garantindo internet rápida para o convidado sem expor o Home Assistant, o NAS nem as câmeras internas.

---

## Como montar um "Modo Visitas" impecável no Home Assistant

O Modo Visitas é uma única chave virtual (`input_boolean`) que adapta o comportamento inteiro da casa com um toque. Você pode criá-lo em 2 minutos em **Configurações > Dispositivos e Serviços > Ajudantes > Alternar (Toggle)** com o nome `Modo Visitas`.

Veja o que muda na prática quando essa chave está ativada:

| Área da casa | Comportamento normal (só moradores) | Comportamento com Modo Visitas ligado |
| :--- | :--- | :--- |
| **Saída de casa (GPS)** | Apaga luzes, desliga clima e arma alarme | Ignora GPS dos moradores; exige acionamento manual |
| **Banheiro social** | Apaga após 5 min sem movimento | Aumenta tempo para 20 min ou desativa desligamento automático |
| **Quarto de hóspedes** | Cortina/luz segue rotina de conservação | Controle 100% manual no interruptor e no botão de cabeceira |
| **Rotina "Boa Noite"** | Apaga sala e corredor às 23h | Só desliga áreas sem TV ativa e sem movimento nos últimos 15 min |
| **Anúncios por voz (TTS)** | Avisos de entregas e tarefas na sala | Silenciados; alertas enviados só para o celular dos moradores |
| **Fechadura eletrônica** | Trancamento automático em 30 segundos | Tempo ampliado para 3 minutos ou código temporário ativo |

### Como evitar esquecer o Modo Visitas ligado para sempre

Um detalhe pequeno que faz grande diferença: crie uma automação de lembrete. Se o Modo Visitas estiver ligado há mais de 48 horas (ou se você chegou ao domingo à noite), o Home Assistant envia uma notificação silenciosa no seu celular perguntando: *"O Modo Visitas ainda está ativo. Deseja desativar agora?"* com um botão de ação direta na própria notificação.

---

## O guia de 30 segundos para o quarto de hóspedes

Para hóspedes que passam a noite, três cuidados simples eliminam 90% das dúvidas:

1. **Interruptor de cabeceira claro:** um botão físico simples perto da cama com etiqueta discreta (por exemplo: "Luz do quarto" e "Abajur"), sem exigir combinações de clique duplo ou segurar por 3 segundos.
2. **Controle tradicional do ar-condicionado acessível:** mesmo que você controle o aparelho pelo Home Assistant via [infravermelho local](/pt/ar-condicionado-antigo-no-home-assistant-com-infravermelho-local), deixe o controle remoto físico no criado-mudo. Se o sensor de IR tiver retorno bidirecional ou monitoramento de consumo, o sistema acompanha sem brigar com a pessoa.
3. **Cartão discreto com Wi-Fi de visitantes:** um pequeno cartão impresso com o nome da rede, a senha e um QR Code na mesa evita perguntas repetidas e já direciona o celular do convidado para a rede isolada.

---

## Teste rápido de 5 minutos antes de receber alguém

Antes de um jantar ou fim de semana com família em casa, faça este percurso como se nunca tivesse entrado no imóvel:

- [ ] Aperte todos os interruptores da sala, cozinha, lavabo e quarto de hóspedes: todos acendem e apagam no primeiro clique?
- [ ] Entre no lavabo, feche a porta e fique imóvel por 3 minutos: a luz permaneceu acesa?
- [ ] Ative o **Modo Visitas** e confira no histórico se o alarme automático e a rotina de saída foram pausados.
- [ ] Verifique se o Wi-Fi de visitantes está ativo e com internet funcionando.
- [ ] Confira se o controle remoto da TV e do ar-condicionado está visível e com pilhas boas.
- [ ] Se houver fechadura digital, crie um PIN temporário exclusivo com data de expiração em vez de passar sua senha principal.

---

## Perguntas frequentes

### Vale a pena colocar etiquetas nos interruptores inteligentes?
Em painéis com 3 ou 4 teclas lado a lado (muito comuns em salas integradas), pequenos ícones gravados a laser ou etiquetas discretas ajudam tanto visitas quanto moradores. O ideal, porém, é que a posição dos botões siga a ordem espacial das luzes da parede para ficar intuitiva mesmo no escuro.

### Posso automatizar a ativação do Modo Visitas?
Pode, mas com cautela. Algumas pessoas ativam o Modo Visitas automaticamente quando um código PIN temporário da fechadura é usado ou quando um dispositivo novo conecta no Wi-Fi de visitantes. Isso funciona muito bem para ligar o modo, mas deixe o desligamento manual (ou por confirmação no celular) para evitar desativar enquanto o convidado está com o celular sem bateria.

### E se a diarista ou prestador de serviço vier quando não estou em casa?
Crie um segundo ajudante simples chamado **Modo Serviço** (ou use o mesmo Modo Visitas) ativado pelo PIN exclusivo da pessoa na fechadura. Assim, o alarme desarma apenas para aquele período, a luz dos cômodos não apaga enquanto ela trabalha e você recebe uma notificação discreta de chegada e saída sem depender do GPS do seu celular.

### Automação local sem nuvem ajuda com visitas?
Sim, e muito. Quando toda a iluminação e os interruptores respondem localmente sem depender da internet externa, o tempo de resposta fica instantâneo (abaixo de 100 ms). Para uma visita, não há nada mais confuso do que apertar um botão, nada acontecer por 3 segundos, ela apertar de novo e a luz piscar duas vezes.

---

## Conclusão prática

A melhor automação residencial é aquela que a visita nem percebe que existe, porque tudo responde exatamente como uma casa normal responderia, só que com mais conforto. Comece criando o botão **Modo Visitas** hoje mesmo, revise a regra de ausência por GPS e garanta que o lavabo e o quarto de hóspedes nunca briguem com quem está usando o espaço.
