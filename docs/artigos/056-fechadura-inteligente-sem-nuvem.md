# Fechadura inteligente sem nuvem: segurança, bateria e plano B sem chave

**Resposta direta:** Uma fechadura inteligente verdadeiramente confiável para a porta de entrada precisa funcionar **100% offline na abertura diária** (biometria, senha numérica e tag NFC gravadas localmente na própria fechadura), integrar ao Home Assistant por **Zigbee, Z-Wave ou Matter sobre Thread** sem depender de internet e oferecer **dois planos B obrigatórios** para emergência: **chave mecânica física escondida fora de casa** (ou com familiar) e **entrada USB-C externa (ou terminais 9 V)** para energizar a fechadura por fora se as pilhas acabarem de vez.

## O essencial em quatro pontos

1. **Regra número um da porta de entrada:** nunca compre uma fechadura que dependa de servidor na nuvem ou do Wi-Fi funcionando para liberar sua entrada; biometria, PIN e chaves devem rodar no chip interno da fechadura mesmo sem internet e sem energia na casa!
2. **Atenção ao tipo de porta e de mecanismo antes de comprar:** portas de madeira maciça, alumínio estreito, vidro temperado ou ferro pedem modelos completamente diferentes; meça sempre a **espessura da folha (mm)** e a **distância de broca (*backset*)** da fechadura atual antes de fechar o pedido.
3. **Pilhas alcalinas boas versus bateria recarregável:** fechaduras Zigbee/Thread de boa qualidade rodam **6 a 12 meses** com 4 ou 8 pilhas AA alcalinas de marca (evite pilhas comuns baratas que vazam ácido e corroem a placa!) e avisam semanas antes no painel do Home Assistant quando chegam a 20%.
4. **Plano B sem chave não significa "sem chave nenhuma":** ter um modelo com **cilindro mecânico de emergência** (guardando a chave física no carro ou na casa de um parente próximo) mais **alimentação de emergência USB-C externa** garante que ninguém da família fique trancado do lado de fora!

## O que diferencia uma fechadura smart segura de uma dor de cabeça

Na automação residencial alinhada a [Automação sem nuvem: por que sua casa não precisa depender da internet](/pt/automacao-sem-nuvem-por-que-sua-casa-nao-precisa-depender-da-internet), a fechadura da porta principal é o equipamento mais crítico da casa: se uma lâmpada falha, você aperta o interruptor; se a fechadura trava às 23h em dia de chuva, o prejuízo e o estresse são imediatos.

Por isso, avalie qualquer fechadura inteligente por cinco critérios objetivos antes de olhar apenas o design:

| Critério técnico | O que buscar (seguro e local) | O que evitar |
| :--- | :--- | :--- |
| Protocolo de integração | **Zigbee 3.0**, **Matter sobre Thread** ou **Z-Wave** (baixo consumo + controle local no Home Assistant) | Modelos apenas Wi-Fi dependentes de nuvem proprietária (comem pilhas em 2 meses e param sem internet) |
| Formas de abertura offline | Biometria (dedo) + Senha numérica (com função senha anti-espião) + Cartão/Tag NFC + Chave mecânica oculta | Modelos que dependem apenas de aplicativo Bluetooth no celular para abrir |
| Emergência de bateria | Porta **USB-C externa** na parte inferior (aceita qualquer power bank comum) ou contatos 9 V + chave física | Modelos sem entrada externa de energia nem cilindro físico de emergência |
| Estrutura física | Corpo metálico robusto (aço/liga de zinco), lingueta de aço reforçado (tranca automática ou multiponto) e certificação IP se pegar chuva | Fechaduras plásticas ultrabaratas ou modelos internos instalados em portões expostos à chuva |
| Gestão de usuários | Múltiplas senhas locais (moradores, diarista com horário restrito, senha temporária de visita) | Senha única compartilhada com todo mundo (impossível revogar acesso de prestadores depois) |

Para filtrar modelos compatíveis com automação 100% local, consulte também o [Comparador Zigbee, Thread e Matter](/pt/ferramentas/comparador-zigbee).

## Os 3 tipos de fechadura inteligente (qual combina com sua porta)

1. **Fechadura de embutir completa (substitui toda a máquina interna e maçanetas):**
   - Visual mais limpo e robusto, com maçaneta integrada, biometria no próprio puxador e tranca multiponto em modelos superiores (como modelos Aqara A100/U100/D100 Zigbee/Matter, Yale com módulo Zigbee ou Intelbras com linha compatível).
   - **Cuidado:** exige furação exata na porta de madeira ou metal (espessura típica entre **35 mm e 55 mm**). Se você não tem prática com serra-copo e formão, contratar um chaveiro ou marceneiro experiente por 1 hora evita estragar uma porta cara!
2. **Fechadura de sobrepor (para portas finas, vidro ou complemento):**
   - Parafusada sobre a face interna da porta (com furo circular simples para o painel externo), mantendo sua maçaneta comum existente. Muito usada em portas de apartamentos ou portas com espessura reduzida.
3. **Fechadura *Retrofit* (gira o miolo/trava interna atual, ex.: Aqara U200, Nuki, SwitchBot Lock):**
   - Instalada apenas pelo lado de dentro sobre o cilindro/chave existente, **sem furar a porta nem trocar o acabamento externo do condomínio**! Excelente para apartamentos alugados ou prédios com regra rígida de fachada padronizada no hall!

## Segurança de verdade: 5 detalhes que quase ninguém observa

- **Função "Senha Anti-Espião" (PIN mascarado):** permite digitar números aleatórios antes e depois da sua senha real (ex.: se sua senha é `482910`, você pode digitar `91748291035` e a porta abre!). Isso impede que alguém atrás de você no corredor ou olhando marcas de dedo na tela descubra o código!
- **Bloqueio temporário após tentativas erradas:** boas fechaduras travam o teclado por 3 a 5 minutos (e disparam alerta no Home Assistant!) após 5 senhas ou digitais incorretas seguidas.
- **Trava mecânica física por dentro (Modo Privacidade / Não Perturbe):** um botão físico interno que impede abertura por senha ou biometria de fora enquanto a família dorme (liberando apenas pela chave mestra ou por dentro).
- **Trancamento automático só quando a porta realmente fechou:** nunca ative "trancar após 10 segundos" cego sem sensor de porta fechada! Se a porta ficar encostada e a lingueta saltar para fora antes de fechar, ela pode bater e danificar o batente. Prefira modelos com sensor magnético integrado (ou combine com um sensor de porta Zigbee no Home Assistant!).
- **Não crie automação de "destrancar a porta sozinha por GPS" sem confirmação:** a localização GPS do celular às vezes "pula" 100 metros de madrugada e pode destrancar sua porta da rua enquanto você dorme! Use GPS apenas para **avisar se você saiu e esqueceu a porta destrancada**, nunca para abrir a porta automaticamente sem sua ação.

## O plano B à prova de falhas (para nunca ficar preso do lado de fora)

Antes mesmo de comemorar a instalação da fechadura nova, monte seu protocolo de contingência em três pontos:

1. **Alerta antecipado de bateria no Home Assistant:** configure uma notificação automática no celular assim que a bateria da fechadura cair para **25%** (e outra urgente em **15%**). Com isso você troca as pilhas semanas antes de sequer ver o LED vermelho na porta.
2. **Guarde 1 cópia da chave mecânica de emergência FORA do imóvel:** deixe uma chave na casa dos pais, de um irmão próximo, no porta-luvas bem guardado ou em um pequeno cofre de chaves de combinação oculto (nunca debaixo do tapete nem dentro do vaso de planta!).
3. **Teste o power bank na entrada USB-C externa no dia da instalação:** tire as pilhas da fechadura de propósito (com a porta aberta!), conecte um carregador portátil USB-C nos terminais externos e confirme que o teclado acende e aceita sua senha. Testar com a porta aberta evita surpresas numa emergência real!

## Automações úteis (e seguras) no Home Assistant

Com a fechadura integrada localmente (Zigbee/Thread/Matter), você ganha automações práticas sem comprometer a segurança:
- **Identificação de quem chegou:** o Home Assistant sabe *qual* usuário (ID de digital ou senha) abriu a porta e pode acender a luz do hall ao anoitecer ou enviar aviso discreto *"Filho chegou da escola às 17h15"*.
- **Trancar automaticamente às 22h30:** toda noite, se o sensor da porta indicar `fechada` e a fechadura estiver `destrancada`, o sistema tranca automaticamente e envia confirmação no painel.
- **Modo Férias / Alarme:** se a fechadura for acionada ou sofrer 5 tentativas erradas quando o modo `Ausente` está ativo, acende todas as luzes da sala e dispara alerta prioritário no celular.

## Perguntas frequentes

### Se acabar a energia elétrica na rua, eu fico trancado para fora ou para dentro?
Nem um nem outro! Toda fechadura inteligente residencial funciona por **pilhas/baterias internas próprias** (independentes da rede elétrica da casa). Por dentro, a maçaneta mecânica sempre abre livremente em qualquer emergência (antipânico), e por fora você entra normalmente com digital, senha ou tag mesmo em um apagão total do bairro.

### Posso usar pilhas recarregáveis (NiMH) na fechadura inteligente?
Confira sempre o manual do fabricante! A maioria das fechaduras inteligentes pede **pilhas alcalinas de 1,5 V** de boa marca (como Duracell ou Energizer), porque pilhas recarregáveis NiMH comuns têm tensão nominal menor (1,2 V) e fazem a fechadura acusar bateria fraca muito cedo ou perder força no motor da lingueta. (Exceção: pilhas de lítio 1,5 V reguladas ou baterias de íon-lítio originais do próprio fabricante).

### Meu condomínio permite instalar fechadura inteligente?
A maioria dos condomínios permite, mas muitos exigem manter a estética padrão da porta pelo lado do corredor (cor da folha ou ausência de mudanças bruscas). Antes de furar a porta, confira o regimento interno; se houver restrição estética no lado externo, os modelos **Retrofit** (instalados apenas do lado interno da porta) resolvem sem alterar um milímetro da aparência do corredor!

### Fechadura inteligente serve para portão externo que pega sol e chuva?
Somente modelos projetados explicitamente para área externa com grau de proteção adequado (**IP54/IP65** contra jatos de chuva e sol direto) ou instalados sob abrigo/caixa protetora. Instalar fechadura interna de apartamento em portão aberto na chuva oxida a placa eletrônica em poucos meses.

## Fontes consultadas

- Documentação oficial do Home Assistant sobre integração local de fechaduras (`lock` entity, Matter-over-Thread e ZHA/Zigbee2MQTT).
- Guias técnicos de especificação de fechaduras digitais (espessura de porta, *backset* e alimentação de emergência) de fabricantes como Aqara, Yale e Intelbras.
- Boas práticas de segurança física e prevenção de automações inseguras baseadas em geolocalização (OWASP IoT / Home Assistant).

## Próximo passo

Meça hoje a espessura da sua porta e verifique as regras do seu condomínio, comparando protocolos locais (Zigbee e Matter/Thread) no [Comparador Zigbee, Thread e Matter](/pt/ferramentas/comparador-zigbee). Em seguida, descubra como automatizar um aparelho que quase toda casa já tem sem comprar um modelo novo em [Ar-condicionado antigo no Home Assistant com infravermelho local](/pt/ar-condicionado-antigo-no-home-assistant-com-infravermelho-local) e explore [Automação Residencial Local (sem nuvem)](/pt/automacao-residencial-local-sem-nuvem).
