# Homelab com energia solar ou bateria: o que faz sentido e o que é exagero

**Resposta direta:** Montar uma usina solar off-grid dedicada exclusivamente para alimentar um mini PC de 15 W quase nunca se paga financeiramente (a conta de luz desse servidor mal passa de R$ 10 a R$ 15 por mês, enquanto painéis, controlador e bateria LiFePO4 custam milhares de reais). O que realmente faz sentido na prática doméstica é usar um bom nobreak (UPS) com desligamento automático (NUT) para proteger dados e manter o roteador/Wi-Fi vivos por algumas horas, ou aproveitar a energia solar já instalada na casa inteira (on-grid ou híbrida) agendando backups e tarefas pesadas para o horário de sol.

---

## Pontos-chave

1. Antes de investir em energia solar ou bancos de bateria para o homelab, meça o consumo real em watts: um mini PC Intel N100 + roteador costuma gastar entre **15 W e 30 W** (cerca de R$ 10 a R$ 20/mês na tarifa elétrica comum).
2. **Nobreak (UPS) senoidal ou Mini-UPS DC 12V** para roteador, switch e mini PC é o melhor custo-benefício para sobreviver a quedas de luz sem corromper discos nem derrubar reuniões de trabalho.
3. Uma **estação de energia portátil LiFePO4** (300 Wh a 1.000 Wh com função UPS/EPS) faz sentido em regiões com apagões frequentes de várias horas, podendo manter internet + automação local + notebook funcionando por meio dia inteiro.
4. Painel solar off-grid exclusivo só para o servidor faz sentido como **projeto educativo/hobby ou em sítio sem rede elétrica**, não para "economizar na conta de luz".

---

## A matemática sincera: quanto custa rodar seu homelab na tomada

Muita gente se empolga vendo vídeos de racks rodando "100% no solar" e esquece de fazer a conta básica de retorno financeiro (veja também [quanto custa manter um homelab ligado 24h](/pt/quanto-custa-manter-um-homelab-ligado-24h-medindo-o-consumo-real)).

Vamos comparar três perfis reais de homelab a uma tarifa residencial média de R$ 0,90/kWh:

| Perfil de homelab | Consumo contínuo médio | Consumo mensal | Conta de luz anual | Payback de um kit off-grid de R$ 3.500 |
| :--- | :--- | :--- | :--- | :--- |
| **Enxuto:** Mini PC N100 + modem + roteador | 20 W | 14,4 kWh | ~R$ 155/ano | **Mais de 22 anos** (bateria morre antes!) |
| **Intermediário:** Mini PC + NAS 4 baias + switch PoE | 55 W | 39,6 kWh | ~R$ 428/ano | **Mais de 8 anos** |
| **Pesado:** Servidor rack antigo / 2 PCs + 8 HDDs | 160 W | 115,2 kWh | ~R$ 1.244/ano | **~3 a 4 anos** (mas sai muito mais barato trocar por hardware moderno de 30 W!) |

Perceba a lição imediata: **reduzir o consumo do hardware (trocando um servidor antigo beberrão por um [mini PC eficiente](/pt/mini-pc-ou-pc-antigo-para-homelab-como-escolher-sem-gastar-a-toa)) quase sempre economiza muito mais dinheiro do que montar um sistema solar dedicado.**

---

## O que REALMENTE faz sentido para cada casa

### 1. Nobreak (UPS) tradicional com USB + NUT (o básico indispensável)
Se o seu objetivo é **proteger o NAS, o ZFS e os bancos de dados contra corrupção** em quedas de energia rápidas (5 a 30 minutos):
- Um [nobreak (UPS) bem dimensionado](/pt/nobreak-ups-para-homelab-como-dimensionar-e-desligar-com-seguranca) com porta USB ligado ao servidor via **NUT (Network UPS Tools)** detecta a falta de luz, segura picos rápidos e, se a bateria cair para 25%, desliga o NAS e o Proxmox de forma 100% limpa antes de a energia acabar.
- **Custo típico:** R$ 400 a R$ 900. Retorno imediato em tranquilidade e vida útil dos discos.

### 2. Mini-UPS DC 12V para modem de fibra, roteador e Home Assistant
Sabe quando cai a luz e o nobreak comum faz um barulho alto de apito e dura só 20 minutos porque desperdiça energia convertendo 12V -> 127V/220V -> 12V da fonte do roteador?
- Um **Mini-UPS DC** (com baterias de lítio internas e saídas diretas em 12V / 9V / 5V) elimina a dupla conversão ineficiente e segura o **modem de fibra + roteador + Raspberry Pi/mini PC 12V** por **3 a 6 horas** em silêncio absoluto custando cerca de R$ 150 a R$ 300!

### 3. Estação de energia portátil LiFePO4 (para regiões com apagões longos)
Se no seu bairro ou chácara a luz cai por 4 a 8 horas toda vez que chove forte e você trabalha de casa:
- Uma estação portátil **LiFePO4** (bateria de fosfato de ferro-lítio, que dura mais de 3.000 ciclos contra ~300 ciclos de chumbo-ácido comum) de 500 Wh a 1.000 Wh com chaveamento rápido UPS (10 a 20 ms) mantém um homelab de 25 W + internet fibra funcionando por **15 a 30 horas seguidas**.
- E, se o apagão passar de um dia inteiro, você pode plugar um painel solar portátil dobrável de 100 W ou 200 W na varanda apenas na emergência!

### 4. Energia solar da casa inteira (on-grid ou híbrida) + agendamento inteligente
Se sua residência já possui energia solar no telhado:
- Aproveite a geração gratuita do meio-dia agendando tarefas pesadas do homelab (como **scrub do ZFS**, **reindexação/reconhecimento facial do Immich**, **transcodificação** e **verificações de backup**) para rodar entre **10h e 15h**, quando sobra sol no inversor, em vez das 3h da manhã.

---

## O que costuma ser exagero (e armadilha técnica)

- **Usar bateria automotiva comum dentro de casa:** baterias de carro não foram feitas para descarga profunda (morrem rápido) e podem liberar gases inflamáveis/corrosivos em ambientes fechados sem ventilação. Para uso interno, prefira baterias estacionárias seladas (VRLA/AGM) ou **LiFePO4**.
- **Esquecer o consumo ocioso do inversor:** um inversor barato de 1.000 W ligado 24h consome sozinho **15 W a 25 W em vazio**: às vezes mais do que o próprio mini PC que ele está alimentando! Em projetos off-grid pequenos, alimentar equipamentos diretamente em corrente contínua (DC 12V/19V com reguladores adequados) é muito mais eficiente.
- **Colocar impressora laser ou aquecedor no mesmo nobreak do servidor:** impressoras laser têm picos instantâneos acima de 1.000 W que desarmam ou queimam o nobreak doméstico na hora.

---

## Perguntas frequentes

### Se acabar a luz no meu bairro, a internet fibra continua funcionando se eu ligar o modem na bateria?
Na grande maioria dos casos, **sim**! As centrais ópticas (OLTs) das operadoras de fibra contam com bancos de baterias e geradores próprios, e a rede óptica até a sua casa (GPON) é passiva (não precisa de energia elétrica nos postes). Mantendo apenas a ONU/modem e o roteador ligados em um Mini-UPS DC, sua internet fibra costuma continuar ativa por horas mesmo com o quarteirão inteiro no escuro.

### Qual a diferença de vida útil entre nobreak comum (chumbo-ácido) e bateria LiFePO4?
Baterias de chumbo-ácido seladas de nobreaks comuns duram em média **2 a 3 anos** (e perdem capacidade rápido se descarregarem totalmente várias vezes). Baterias **LiFePO4** suportam mais de **3.000 ciclos completos** (facilmente 8 a 10 anos de uso), pesam menos e entregam muito mais energia útil por tamanho.

### Posso ligar o NAS de 4 baias em uma estação portátil LiFePO4 como nobreak permanente?
Verifique na ficha técnica se o modelo suporta modo **UPS / passagem direta (pass-through)** com tempo de transferência **abaixo de 15 ms** (ideal <= 10 ms). Estações mais antigas com tempo de chaveamento de 30 ms podem fazer fontes de PC mais sensíveis reiniciarem na troca da tomada para a bateria.

---

## Próximo passo prático

Meça hoje o consumo real em watts do seu roteador + servidor. Se o seu foco é proteger dados em quedas curtas, invista em um **UPS com USB + NUT** (ou Mini-UPS DC para o modem/roteador); se enfrenta apagões longos trabalhando em casa, considere uma **estação LiFePO4**. Deixe o solar off-grid dedicado apenas para sítios isolados ou como projeto de aprendizado consciente do custo.
