# Automação do banheiro: exaustor por umidade e luz noturna sem ofuscar

## Resposta direta
Para automatizar o banheiro sem depender da nuvem, combine um sensor Zigbee de temperatura e umidade, um sensor de presença ou movimento, um relé local para o exaustor e uma fita LED ou lâmpada dimerizável controlados pelo Home Assistant. Acione o exaustor quando a umidade subir rapidamente acima da linha de base e limite a luz noturna a 10% em tom quente entre 23h e 6h.

## Pontos-chave
- Disparar o exaustor por taxa de subida de umidade (ou diferença em relação a outro cômodo) funciona muito melhor do que usar um limite fixo como 75%.
- Uma luz noturna indireta em 2700 K com brilho de 5% a 15% evita o choque visual de madrugada e preserva o sono de quem usa o banheiro.
- Manter o interruptor físico funcionando em paralelo garante que qualquer visita ou morador consiga acender e apagar a luz mesmo se o servidor reiniciar.
- Em banheiros, respeite sempre o índice de proteção (IP44 ou superior) e nunca instale relés sem caixa fechada ou próximos ao vapor direto do box.

## Por que o banheiro é o melhor teste de automação local útil

Muita gente começa na casa inteligente automatizando a luz da sala, mas é no banheiro que a automação sem nuvem entrega conforto e manutenção preventiva todos os dias. Um exaustor esquecido desligado após o banho acumula vapor no teto, acelera mofo no rejunte e descasca a tinta; por outro lado, um exaustor esquecido ligado a tarde inteira desperdiça energia e puxa ar condicionado dos quartos.

Já a iluminação noturna resolve um incômodo universal: acordar às 3h da manhã e levar uma rajada de luz branca de 6000 K direto nos olhos. Com dois sensores locais baratos e regras bem pensadas no Home Assistant, o banheiro liga o exaustor sozinho só quando há banho real, desliga quando o ar volta ao normal e acende uma luz suave de madrugada sem você tocar em nenhum interruptor.

Se você ainda está montando a base sem nuvem da casa, comece pelo artigo pilar [Automação sem nuvem: por que sua casa não precisa depender da internet](/pt/automacao-sem-nuvem-por-que-sua-casa-nao-precisa-depender-da-internet) e compare dispositivos compatíveis no [Comparador Zigbee, Thread e Matter](/pt/ferramentas/comparador-zigbee).

## Lista de equipamentos e onde posicionar cada sensor

O segredo para a automação do banheiro não falhar com o tempo está no posicionamento físico dos sensores longe de respingos diretos, mas dentro da zona de leitura confiável.

| Equipamento | Função | Posicionamento recomendado | Cuidados obrigatórios |
| --- | --- | --- | --- |
| Sensor Zigbee de umidade/temperatura | Detectar início e fim do banho | Parede alta fora do box, longe do jato direto | Evitar colar em cima do exaustor, onde o ar seca cedo demais |
| Sensor de movimento (PIR) ou presença mmWave | Acender luz ao entrar e manter acesa durante o banho | Canto superior apontado para a porta e lavatório | PIR não enxerga através de vidro temperado do box |
| Relé inteligente Zigbee (com neutro) | Acionar o exaustor local | Dentro da caixa 4x2 do interruptor ou no forro em caixa vedada | Verificar potência do exaustor (geralmente 15 W a 40 W) |
| Lâmpada dimerizável ou fita LED 2700 K sob o gabinete | Luz noturna suave | Sob a bancada da pia ou atrás do espelho | Fonte 12 V/24 V instalada em local seco e protegido |

Um detalhe que pega muita gente de surpresa: sensores PIR comuns (infravermelho) não atravessam o vidro do box fechado. Se o banheiro tiver box de vidro, você tem duas soluções simples: combinar o sensor de movimento com o aumento de umidade (se a umidade está subindo, há alguém tomando banho e a luz não deve apagar) ou usar um sensor de presença mmWave com proteção adequada.

## Lógica certa para o exaustor: umidade relativa vs. taxa de variação

O erro mais comum em automação de exaustor é criar uma regra simples do tipo "ligar se umidade > 75%". Em dias chuvosos de verão, a umidade natural da casa inteira passa de 80% o dia todo, fazendo o exaustor ficar ligado por 12 horas seguidas sem ninguém ter tomado banho.

Existem duas estratégias muito mais inteligentes no Home Assistant:

1. **Comparação com um cômodo de referência (sensor template)**: crie um sensor que calcula `umidade_banheiro - umidade_corredor`. Quando a diferença passar de **+12 pontos percentuais**, o exaustor liga; quando cair abaixo de **+5 pontos** (ou após um limite máximo de segurança de 35 minutos), o exaustor desliga.
2. **Sensor de derivada (Derivative Helper)**: se você só tem o sensor do banheiro, crie um ajudante do tipo *Derivative* no Home Assistant medindo a taxa de variação da umidade em janela de 3 minutos. Um banho quente eleva a umidade rapidamente (mais de +2% por minuto), enquanto uma frente fria chuvosa muda a umidade muito devagar.

Adicione sempre uma trava de segurança (timeout máximo de 40 minutos) e um período mínimo ligado de 8 minutos para evitar que o relé fique ligando e desligando repetidamente na faixa limite.

## Luz noturna sem ofuscar: brilho, temperatura de cor e exceções

A iluminação inteligente só agrada toda a família quando funciona de maneira previsível. Divida a rotina em dois períodos claros:

- **Período diurno (06h00 às 22h59)**: entrada detectada aciona a luz principal (ou mantém o comando manual no interruptor) com brilho de 100% e temperatura neutra (4000 K). Tempo de desligamento automático de 5 minutos sem movimento, pausado sempre que o exaustor estiver ativo ou a umidade estiver elevada.
- **Período noturno (23h00 às 05h59)**: entrada detectada aciona apenas a luz indireta (fita LED sob a pia ou lâmpada principal em 10% de brilho e 2700 K). Desliga suavemente com transição de 3 segundos após 2 minutos sem movimento.
- **Override manual**: se alguém precisar de luz forte de madrugada (por exemplo, para limpar algo ou tomar remédio), um duplo clique no interruptor físico ou pressionar o botão novamente sobe o brilho para 100% e pausa a automação por 15 minutos.

## Passo a passo de instalação e testes no Home Assistant

1. Desligue o disjuntor de iluminação do banheiro no quadro de luz e confirme ausência de tensão com chave de teste ou multímetro.
2. Instale o relé Zigbee do exaustor respeitando fase, neutro e retorno, mantendo o interruptor paralelo para acionamento manual em caso de manutenção do servidor.
3. Pareie o relé, o sensor de umidade e o sensor de movimento no Zigbee2MQTT ou ZHA (se a malha estiver fraca atrás de paredes de azulejo, verifique o [Planejador de Malha Zigbee](/pt/planejador-malha-zigbee)).
4. Crie os ajudantes (*Helpers*) no Home Assistant: derivada de umidade e cronômetro de segurança do exaustor.
5. Teste o cenário real abrindo o chuveiro quente por 3 minutos e observe nos gráficos do histórico quantos segundos o sensor leva para registrar a subida e quanto tempo o exaustor precisa para retornar a umidade ao patamar inicial.

## Limites de segurança elétrica em áreas molhadas

Banheiro combina água, vapor condutivo e pessoas descalças. Nunca faça emendas soltas com fita isolante comum dentro do forro úmido; utilize conectores de mola (tipo Wago) dentro de caixa de derivação fechada. Se você não tem experiência com elétrica residencial ou se o banheiro não possui circuito protegido por disjuntor DR (Diferencial Residual), contrate um eletricista qualificado para a parte de fiação e faça você mesmo apenas o pareamento e as regras no Home Assistant.

Para continuar aprimorando sua casa sem nuvem, acesse a categoria [Automação Residencial Local](/pt/automacao-residencial-local-sem-nuvem) e veja mais guias práticos com testes reais.

## Perguntas frequentes (FAQ)

### Qual o melhor sensor de umidade para banheiro sem nuvem?
Sensores Zigbee compactos com boa taxa de reporte de variação (como modelos da Aqara, Sonoff SNZB-02P ou Tuya/ThirdReality com pilhas AAA) funcionam muito bem. Prefira modelos que reportam mudança imediata quando a umidade varia mais de 1% a 2%, em vez de atualizar apenas a cada 30 minutos.

### O vapor do chuveiro estraga o sensor Zigbee?
Se o sensor ficar dentro do box ou recebendo condensação contínua na placa eletrônica, a oxidação reduz bastante a vida útil. Instale-o fora da área do box, a cerca de 20 cm abaixo do teto, onde o vapor chega rápido mas não escorre água líquida sobre a carcaça.

### O que acontece se a internet cair ou o Home Assistant reiniciar?
Como toda a automação é local (Zigbee direto para o coordenador do Home Assistant), a queda de internet não afeta nada. Se o servidor Home Assistant estiver desligado para manutenção, o interruptor físico ligado ao relé continua acendendo a luz e o exaustor manualmente sem travar ninguém.

### Vale a pena usar um sensor de porta junto com o de movimento?
Sim, um sensor magnético na porta do banheiro melhora muito a detecção de ocupação (padrão conhecido como *Wasp in a Box*): se houve movimento dentro do banheiro e a porta fechou, o sistema sabe que alguém continua lá dentro mesmo que fique imóvel no box, evitando apagar a luz no meio do banho.

## Fontes
- Documentação Oficial do Home Assistant (Derivative Sensor e Automações Locais) | https://www.home-assistant.io/integrations/derivative/
- Documentação do Zigbee2MQTT (Dispositivos e Bindings Locais) | https://www.zigbee2mqtt.io/
- Norma ABNT NBR 5410 (Instalações Elétricas de Baixa Tensão e Locais Contendo Banheira ou Chuveiro) | https://www.abnt.org.br/
