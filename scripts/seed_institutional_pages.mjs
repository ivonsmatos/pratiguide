import { readFileSync } from 'node:fs'
import process from 'node:process'
import { getPayload } from 'payload'

if (!process.env.DATABASE_URI) {
  const envRaw = readFileSync('.env', 'utf8')
  for (const line of envRaw.split(/\r?\n/)) {
    const m = line.match(/^([A-Z0-9_]+)=(.*)$/)
    if (!m) continue
    let val = m[2].trim().replace(/^["']|["']$/g, '')
    if (m[1] === 'DATABASE_URI') {
      val = val.replace('@db:', '@127.0.0.1:').replace('@postgres:', '@127.0.0.1:')
    }
    if (!process.env[m[1]]) process.env[m[1]] = val
  }
} else {
  process.env.DATABASE_URI = process.env.DATABASE_URI.replace('@db:', '@127.0.0.1:').replace('@postgres:', '@127.0.0.1:')
}

const { default: configPromise } = await import('../src/payload.config.ts')
const payload = await getPayload({ config: configPromise })

function textNode(text, format = 0) {
  return { mode: 'normal', text, type: 'text', style: '', detail: 0, format, version: 1 }
}

function paragraph(text) {
  return {
    type: 'paragraph',
    format: '',
    indent: 0,
    version: 1,
    children: [textNode(text)],
    direction: null,
    textFormat: 0,
    textStyle: '',
  }
}

function heading(text, tag = 'h2') {
  return {
    tag,
    type: 'heading',
    format: '',
    indent: 0,
    version: 1,
    children: [textNode(text)],
    direction: null,
  }
}

function richText(items) {
  const children = items.map((item) => (item.h2 ? heading(item.h2, 'h2') : paragraph(item.p)))
  return {
    root: {
      type: 'root',
      format: '',
      indent: 0,
      version: 1,
      children,
      direction: null,
    },
  }
}

// 7 official institutional pages from paginas-institucionais-pratiguide.pdf, ZERO em-dashes (—), in PT, EN, and ES
const institutionalPages = [
  {
    pt: {
      slug: 'sobre',
      title: 'Sobre o PratiGuide: guias práticos para você resolver sozinho',
      metaTitle: 'Sobre o PratiGuide: guias práticos que resolvem de verdade',
      metaDescription: 'Conheça o PratiGuide: guias práticos e testados em homelab, automação local, segurança, genealogia, reparo e abelhas, com resposta direta e fontes.',
      directAnswer: 'O PratiGuide é um portal de guias práticos para você resolver sozinho, em casa e no seu próprio equipamento, sem depender de nuvem ou de serviço pago quando existe alternativa local. Cada artigo começa com a resposta direta, traz passos verificáveis, fontes abertas e um próximo passo claro, em português, inglês e espanhol.',
      body: [
        { h2: 'Você não precisa de mais uma opinião. Precisa terminar o que começou.' },
        { p: 'Montar um servidor em casa, fazer a automação funcionar sem internet, proteger as contas da família, encontrar um documento de um antepassado, consertar o que quebrou e cuidar de um enxame de abelhas sem ferrão têm algo em comum: a informação existe, mas está espalhada, desatualizada ou escrita para quem já sabe. O PratiGuide junta isso em um guia só, na ordem em que o trabalho acontece.' },
        { h2: 'O que você encontra aqui' },
        { p: 'Homelab, self-hosting e NAS: seu servidor e seus dados sob seu controle.' },
        { p: 'Automação residencial local: casa inteligente que continua funcionando sem nuvem e sem internet.' },
        { p: 'Segurança digital prática: senhas, autenticação, backup e privacidade, sem paranoia e sem jargão.' },
        { p: 'Genealogia e história da família: método, fontes e documentos para reconstruir sua história.' },
        { p: 'Reparo doméstico: diagnóstico antes da troca, com segurança e custo na conta.' },
        { p: 'Meliponicultura: criação de abelhas sem ferrão com manejo responsável e base técnica.' },
        { h2: 'O que o PratiGuide não é' },
        { p: 'Não é um portal de notícias de última hora, não é uma loja e não é um fórum. Não publicamos rumor, lançamento sem conferência nem lista feita para vender produto. Quando um tema pede um profissional habilitado (elétrica, gás ou estrutura), o guia diz isso no começo, não no rodapé.' },
        { h2: 'Por que em três idiomas' },
        { p: 'Boa parte do melhor material prático nesses temas está em inglês ou espanhol, e boa parte de quem precisa dele lê português. O PratiGuide nasce em português e publica também em inglês e espanhol, com URL e busca próprios em cada idioma, para que o mesmo guia ajude quem está do outro lado da fronteira.' },
        { p: 'Próximo passo: comece pelo guia pilar do seu tema ou use uma das nossas ferramentas gratuitas (a calculadora de NAS e RAID, o comparador Zigbee e o gerador de checklist de segurança).' },
      ],
    },
    en: {
      slug: 'about',
      title: 'About PratiGuide: practical guides to solve it yourself',
      metaTitle: 'About PratiGuide: practical guides that solve real problems',
      metaDescription: 'Meet PratiGuide: tested practical guides for homelab, local smart home, digital security, genealogy, home repair, and stingless bees with verified sources.',
      directAnswer: 'PratiGuide is a practical-guides portal built to help you solve real tasks at home on your own hardware, without relying on cloud services when a local alternative exists. Every article opens with a direct answer, verifiable steps, official sources, and one clear next step in Portuguese, English, and Spanish.',
      body: [
        { h2: 'You do not need another opinion. You need to finish what you started.' },
        { p: 'Setting up a home server, running smart home automations offline, securing family accounts, finding historical records, fixing household leaks, and caring for stingless bees all share one problem: good instructions are scattered or outdated. PratiGuide puts the full sequence in one place.' },
        { h2: 'What PratiGuide is not' },
        { p: 'We are not a rumor site, a store, or a forum. Whenever a task requires a licensed professional (electrical wiring, gas lines, or structural work), the guide states that limit upfront.' },
      ],
    },
    es: {
      slug: 'sobre-nosotros',
      title: 'Sobre PratiGuide: guías prácticas para resolver por tu cuenta',
      metaTitle: 'Sobre PratiGuide: guías prácticas que resuelven de verdad',
      metaDescription: 'Conoce PratiGuide: guías prácticas y verificadas sobre homelab, automatización local, seguridad digital, genealogía, reparaciones y abejas sin aguijón.',
      directAnswer: 'PratiGuide es un portal de guías prácticas para resolver tareas reales en casa y en tu propio equipo, sin depender de la nube cuando existe una alternativa local. Cada guía abre con respuesta directa, pasos verificables, fuentes oficiales y un próximo paso claro en portugués, inglés y español.',
      body: [
        { h2: 'No necesitas otra opinión. Necesitas terminar lo que empezaste.' },
        { p: 'Montar un servidor casero, automatizar sin internet, proteger las cuentas de la familia, investigar documentos familiares, reparar averías y criar abejas nativas comparten el mismo obstáculo: la información útil está dispersa. PratiGuide la reúne en orden práctico.' },
        { h2: 'Qué no es PratiGuide' },
        { p: 'No somos una tienda ni un portal de rumores. Cuando un procedimiento requiere un profesional habilitado (electricidad, gas o estructura), la guía lo indica desde el principio.' },
      ],
    },
  },
  {
    pt: {
      slug: 'como-trabalhamos',
      title: 'Como trabalhamos: o método por trás de cada guia',
      metaTitle: 'Como trabalhamos no PratiGuide: método, testes e fontes',
      metaDescription: 'Veja como o PratiGuide testa, cita fontes, verifica fatos e atualiza cada guia, com resposta direta, data de checagem e correções visíveis ao leitor.',
      directAnswer: 'Cada guia do PratiGuide segue o mesmo método: começa com a resposta direta, descreve os passos na ordem em que funcionam, cita a fonte de cada afirmação importante, registra a data da última verificação e é atualizado quando um preço, uma versão ou um procedimento muda.',
      body: [
        { h2: '1. A resposta vem primeiro' },
        { p: 'Todo artigo abre com uma resposta direta de poucas linhas, seguida dos pontos principais. Quem só precisa da resposta sai em menos de um minuto. Quem precisa fazer, continua e encontra o passo a passo completo logo abaixo.' },
        { h2: '2. Passo testado é descrito como teste' },
        { p: 'Quando escrevemos "testamos" ou "medimos", dizemos em quê: equipamento, versão do software e data. Quando um passo vem de documentação oficial ou de manual do fabricante, a fonte aparece no mesmo parágrafo. Não transformamos documentação em experiência própria.' },
        { h2: '3. Fonte ao lado da afirmação' },
        { p: 'Preço, versão, especificação e procedimento têm fonte: documentação oficial, manual do fabricante, órgão público ou instituição de pesquisa do tema, como Embrapa, Arquivo Nacional e CERT.br. Cada guia mostra a data da última verificação dos fatos, e preço sempre aparece com moeda e data de checagem.' },
        { h2: '4. Atualizar vale mais que publicar de novo' },
        { p: 'Software muda de versão, preço muda e procedimento é substituído. Quando isso acontece, atualizamos o guia existente, ajustamos a data e, se a mudança for relevante, registramos o que mudou. Um guia desatualizado é retirado ou marcado, nunca deixado como se estivesse atual.' },
        { h2: '5. Ferramenta quando o texto não basta' },
        { p: 'Conta de RAID, escolha de dispositivo e checklist não se resolvem bem em parágrafo. Por isso os temas centrais têm ferramentas gratuitas que acompanham o guia: a calculadora de NAS e RAID, o comparador Zigbee e o gerador de checklist de segurança. A ferramenta não pede cadastro para ser usada.' },
        { h2: '6. Tradução automática, com glossário protegido' },
        { p: 'Os guias nascem em português e são traduzidos automaticamente para inglês e espanhol. Comandos, código, nomes de produtos e termos do glossário não são traduzidos. A revisão das traduções é feita por amostragem, e qualquer erro apontado por um leitor entra na fila de correção como qualquer outro.' },
        { p: 'Próximo passo: encontrou algo diferente no seu equipamento? Conte para nós na página de Contato. Correção de leitor é a forma mais rápida de um guia melhorar.' },
      ],
    },
    en: {
      slug: 'how-we-work',
      title: 'How we work: the method behind every guide',
      metaTitle: 'How we work at PratiGuide: method, testing, and sources',
      metaDescription: 'Learn how PratiGuide tests procedures, cites official sources, verifies facts, and keeps guides updated with visible fact-check dates.',
      directAnswer: 'Every PratiGuide article follows the same method: it opens with a direct answer, lists steps in execution order, links every key claim to an official source, shows its last verification date, and is updated when versions, prices, or procedures change.',
      body: [
        { h2: 'Answer first, sources beside every claim' },
        { p: 'We separate direct hands-on tests from official documentation. Tools like our NAS and RAID calculator, Zigbee comparator, and security checklist work free without signup.' },
      ],
    },
    es: {
      slug: 'como-trabajamos',
      title: 'Cómo trabajamos: el método detrás de cada guía',
      metaTitle: 'Cómo trabajamos en PratiGuide: método, pruebas y fuentes',
      metaDescription: 'Conoce cómo PratiGuide prueba procedimientos, cita fuentes oficiales, verifica hechos y mantiene cada guía actualizada con fecha visible.',
      directAnswer: 'Cada guía de PratiGuide sigue el mismo método: abre con respuesta directa, ordena los pasos reales, enlaza cada dato clave a su fuente oficial, muestra la fecha de verificación y se actualiza cuando cambian versiones, precios o reglas.',
      body: [
        { h2: 'Respuesta directa y fuente junto a cada afirmación' },
        { p: 'Separamos pruebas propias de documentación oficial y complementamos las guías con herramientas gratuitas sin registro.' },
      ],
    },
  },
  {
    pt: {
      slug: 'politica-editorial',
      title: 'Política editorial do PratiGuide',
      metaTitle: 'Política editorial do PratiGuide: regras e correções',
      metaDescription: 'Entenda a política editorial do PratiGuide: independência, critérios de escolha de temas, uso de inteligência artificial e como pedimos correções.',
      directAnswer: 'O PratiGuide escolhe os temas pelas dúvidas reais dos leitores, não por anunciante. Nenhuma marca paga para entrar em um guia, aprova texto ou muda uma recomendação. Erros são corrigidos no próprio artigo, com o registro do que mudou, e qualquer leitor pode pedir uma correção.',
      body: [
        { h2: 'Como um tema vira pauta' },
        { p: 'A dúvida aparece de forma recorrente em buscas, comentários ou mensagens de leitores. A resposta existente na internet está incompleta, desatualizada ou errada em um ponto que importa. O tema cabe em um dos seis nichos do portal e pode ser resolvido pelo próprio leitor, com segurança.' },
        { p: 'Tema fora dos nichos, tema que depende de rumor e tema que só interessa a quem vende o produto não entram, mesmo que tragam audiência.' },
        { h2: 'Independência' },
        { p: 'Produtos e serviços citados são escolhidos por critério técnico e de custo para o leitor. Receber um produto para teste, quando acontecer, será dito no próprio artigo, e o produto não compra conclusão favorável. Comparativos mostram o critério antes do veredito, e a recomendação muda quando o critério muda.' },
        { h2: 'Uso de inteligência artificial' },
        { p: 'Usamos ferramentas automáticas onde elas ajudam sem decidir por nós: tradução entre os três idiomas, organização de pauta e revisão de consistência. A decisão sobre o que publicar, o que recomendar e o que corrigir é editorial e humana. Nenhum guia é publicado como experiência de teste sem que o teste tenha sido descrito com equipamento, versão e data.' },
        { h2: 'Correções, no aberto' },
        { p: 'Erro de fato (versão, preço, especificação ou procedimento): corrigido no texto, com a data da correção. Erro que muda a recomendação: corrigido no texto e registrado em nota visível no início do artigo. Erro de tradução: corrigido no idioma afetado e revisado nos demais. Conteúdo desatualizado sem correção possível: o artigo é retirado e a URL passa a apontar para o guia que o substitui.' },
        { p: 'Para pedir uma correção, use a página de Contato e informe o endereço do artigo, o trecho e, se tiver, a fonte. Pedidos de correção têm prioridade sobre sugestões de pauta.' },
        { h2: 'Autoria e responsabilidade' },
        { p: 'Cada artigo mostra o autor ou a equipe responsável, a data de publicação e a data da última atualização. Conteúdo de colaborador convidado é identificado como tal e passa pela mesma revisão.' },
        { p: 'Próximo passo: leia também como o portal ganha dinheiro, na página de Transparência. As duas páginas foram escritas para serem lidas juntas.' },
      ],
    },
    en: {
      slug: 'editorial-policy',
      title: 'PratiGuide Editorial Policy and Corrections',
      metaTitle: 'PratiGuide Editorial Policy: independence and corrections',
      metaDescription: 'Read PratiGuide editorial standards: topic selection, independence from brands, transparent AI usage, and open correction policy.',
      directAnswer: 'PratiGuide selects topics based on real reader problems, never advertisers. No brand pays to be included, approves copy, or changes a verdict. Errors are fixed directly in the article with a visible date, and any reader can submit a correction.',
      body: [
        { h2: 'Independence and open corrections' },
        { p: 'Correction requests take priority over new topic suggestions. Use our Contact page with the article URL, passage, and reference source.' },
      ],
    },
    es: {
      slug: 'politica-editorial',
      title: 'Política editorial y correcciones de PratiGuide',
      metaTitle: 'Política editorial de PratiGuide: reglas y correcciones',
      metaDescription: 'Conoce la política editorial de PratiGuide: independencia, criterios de temas, uso transparente de IA y política abierta de correcciones.',
      directAnswer: 'PratiGuide elige sus temas según dudas reales de los lectores, nunca por anunciantes. Ninguna marca paga para aparecer ni cambia una recomendación. Los errores se corrigen en el propio artículo con registro visible.',
      body: [
        { h2: 'Independencia y correcciones abiertas' },
        { p: 'Los pedidos de corrección tienen prioridad sobre nuevas pautas. Envía el enlace del artículo y la fuente desde nuestra página de Contacto.' },
      ],
    },
  },
  {
    pt: {
      slug: 'transparencia',
      title: 'Transparência: como o PratiGuide ganha dinheiro',
      metaTitle: 'Transparência, afiliados e publicidade | PratiGuide',
      metaDescription: 'Saiba como o PratiGuide ganha dinheiro: links de afiliados com divulgação, publicidade identificada e por que isso não muda nenhuma recomendação.',
      directAnswer: 'O PratiGuide é gratuito para quem lê e se sustenta com links de afiliados e, quando houver, publicidade identificada. Alguns links geram uma comissão paga pela loja, sem custo extra para você. A comissão não muda o que recomendamos, a ordem dos produtos nem o veredito de um comparativo.',
      body: [
        { h2: 'Links de afiliados' },
        { p: 'Quando um artigo contém links de afiliados, isso é avisado no início do artigo, antes do primeiro link. O preço que você paga é o mesmo com ou sem o nosso link. A comissão sai da margem da loja. Produto sem link de afiliado continua sendo recomendado quando é a melhor opção, e links levam direto à loja indicada sem encurtador disfarçado.' },
        { h2: 'Publicidade e conteúdo patrocinado' },
        { p: 'Anúncio, quando existir, aparece identificado como publicidade e separado do conteúdo editorial. Não publicamos artigo patrocinado disfarçado de guia. Conteúdo feito em parceria, se um dia existir, será identificado no título da página e não entrará em comparativos nem em recomendações.' },
        { h2: 'O que não fazemos' },
        { p: 'Não vendemos posição em ranking, comparativo ou lista de melhores. Não vendemos dados de leitores, lista de e-mails ou comportamento de navegação. Não usamos pop-up que impeça a leitura, contagem regressiva falsa ou escassez inventada. Não aceitamos pagamento para remover uma crítica ou um limite de produto.' },
        { h2: 'Newsletter e produtos próprios' },
        { p: 'A newsletter do PratiGuide é gratuita. Materiais de apoio, como checklists e planilhas, são oferecidos como complemento dos guias. Se no futuro houver um produto pago, ele será vendido em página própria, com preço e condições claros, e os guias continuarão gratuitos.' },
        { h2: 'Conflito de interesse' },
        { p: 'Se quem escreveu um guia tiver qualquer relação com um produto citado (uso prolongado, produto recebido ou trabalho anterior para a marca), isso é declarado no próprio artigo, junto da recomendação.' },
        { p: 'Próximo passo: viu um link sem aviso ou uma recomendação que pareceu comprada? Avise pela página de Contato. Esse tipo de relato é tratado como correção editorial.' },
      ],
    },
    en: {
      slug: 'transparency',
      title: 'Transparency: how PratiGuide makes money',
      metaTitle: 'Transparency, affiliate links, and advertising | PratiGuide',
      metaDescription: 'Learn how PratiGuide stays free: clearly disclosed affiliate links, labeled ads, and strict editorial independence.',
      directAnswer: 'PratiGuide is free to read and supported by clearly disclosed affiliate links and labeled advertising when present. Commissions never increase your price and never change our recommendations or comparison verdicts.',
      body: [
        { h2: 'What we never do' },
        { p: 'We never sell rankings, never sell reader data, never use intrusive pop-ups, and never accept payment to hide product limitations.' },
      ],
    },
    es: {
      slug: 'transparencia',
      title: 'Transparencia: cómo se financia PratiGuide',
      metaTitle: 'Transparencia, afiliados y publicidad | PratiGuide',
      metaDescription: 'Conoce cómo se sostiene PratiGuide: enlaces de afiliados con aviso visible, publicidad identificada e independencia editorial total.',
      directAnswer: 'PratiGuide es gratuito y se sostiene con enlaces de afiliados claramente identificados y publicidad señalada cuando exista. Las comisiones no añaden costo para ti ni cambian nuestras recomendaciones.',
      body: [
        { h2: 'Lo que nunca hacemos' },
        { p: 'No vendemos posiciones en comparativas, no vendemos datos de lectores y no usamos ventanas emergentes que bloqueen la lectura.' },
      ],
    },
  },
  {
    pt: {
      slug: 'contato',
      title: 'Fale com o PratiGuide',
      metaTitle: 'Contato PratiGuide: correções, pautas e dúvidas gerais',
      metaDescription: 'Fale com o PratiGuide para corrigir um guia, sugerir uma pauta, pedir um direito sobre seus dados ou propor parceria. Veja prazos e o que enviar.',
      directAnswer: 'Para falar com o PratiGuide, use o formulário desta página e escolha o assunto: correção, sugestão de pauta, dúvida sobre um guia, seus dados ou parceria. Correções são lidas primeiro. Respondemos em até 5 dias úteis; pedidos sobre dados pessoais seguem o prazo da página de Privacidade.',
      body: [
        { h2: 'Escolha o assunto certo para sua mensagem andar mais rápido' },
        { p: 'Correção em um guia: informe o endereço do artigo, o trecho com o problema e, se tiver, a fonte ou foto que mostra o correto.' },
        { p: 'Sugestão de pauta: descreva o problema que você tentou resolver, o que já testou e onde travou.' },
        { p: 'Dúvida sobre um guia: indique o artigo, o passo onde travou e seu equipamento ou versão.' },
        { p: 'Meus dados (LGPD): informe o e-mail usado na newsletter ou no contato e se deseja acesso, correção ou exclusão.' },
        { p: 'Parceria e imprensa: diga quem você é, o que propõe e o prazo. Lembre: recomendação não está à venda (veja Transparência).' },
        { h2: 'O que este canal não faz' },
        { p: 'Não é suporte técnico individual: não configuramos equipamentos remotamente nem assumimos projetos. Não é canal de emergência: vazamento de gás, risco elétrico e problema de segurança grave pedem profissional habilitado ou serviço de emergência local. Também não recebemos currículo nem artigo pronto sem contato prévio.' },
        { h2: 'Antes de enviar, uma checagem rápida' },
        { p: 'Muita dúvida já está respondida na seção de perguntas frequentes ao final do próprio guia ou no glossário do nicho. Seus dados neste formulário são usados só para responder à sua mensagem, conforme a Política de Privacidade.' },
      ],
    },
    en: {
      slug: 'contact',
      title: 'Contact PratiGuide',
      metaTitle: 'Contact PratiGuide: corrections, topics, and questions',
      metaDescription: 'Contact PratiGuide to report a correction, suggest a topic, ask about a guide, or exercise your data privacy rights.',
      directAnswer: 'Use the form below and select the right subject: correction, topic suggestion, guide question, personal data request, or partnership. Corrections are prioritized and answered within 5 business days.',
      body: [
        { h2: 'What this channel is not' },
        { p: 'This is not individual remote tech support or an emergency channel. For electrical, gas, or safety emergencies, contact local emergency services or a licensed technician immediately.' },
      ],
    },
    es: {
      slug: 'contacto',
      title: 'Habla con PratiGuide',
      metaTitle: 'Contacto PratiGuide: correcciones, temas y dudas',
      metaDescription: 'Contacta con PratiGuide para reportar una corrección, sugerir un tema, consultar una guía o ejercer tus derechos de privacidad.',
      directAnswer: 'Usa el formulario de esta página y elige el asunto correcto: corrección, sugerencia de tema, duda sobre una guía, tus datos o alianza. Las correcciones tienen prioridad y respondemos en hasta 5 días hábiles.',
      body: [
        { h2: 'Qué no cubre este canal' },
        { p: 'No ofrecemos soporte técnico remoto individual ni atención de emergencias eléctricas o de gas.' },
      ],
    },
  },
  {
    pt: {
      slug: 'privacidade',
      title: 'Política de Privacidade do PratiGuide',
      metaTitle: 'Política de Privacidade do PratiGuide | Seus dados',
      metaDescription: 'Leia como o PratiGuide coleta, usa e protege seus dados na newsletter, no contato e nas métricas de acesso, e como exercer seus direitos na LGPD.',
      directAnswer: 'O PratiGuide coleta o mínimo para funcionar: o e-mail de quem assina a newsletter, os dados que você escreve no formulário de contato e métricas de acesso agregadas, sem perfil publicitário. Não vendemos dados. Você pode pedir acesso, correção ou exclusão a qualquer momento, pela página de Contato.',
      body: [
        { p: 'Última atualização: 06 de dezembro de 2026. Controlador: Administração editorial do portal pratiguide.com (preencher razão social definitiva antes da abertura comercial). Encarregado de dados: atendimento pela página de Contato, assunto "Meus dados (LGPD)".' },
        { h2: 'Quais dados coletamos e para quê' },
        { p: 'E-mail da newsletter: usado exclusivamente para enviar os e-mails que você assinou (base legal: consentimento), mantido até você cancelar pelo link presente em toda edição.' },
        { p: 'Nome, e-mail e mensagem do formulário de contato: usados para responder à sua solicitação (atendimento ao titular e legítimo interesse), excluídos após a conclusão, salvo registro de correção editorial.' },
        { p: 'Métricas de acesso e registros técnicos: dados agregados sem identificação individual para entender quais guias ajudam e manter a segurança contra abusos.' },
        { h2: 'Métricas sem rastreamento publicitário e compartilhamento' },
        { p: 'Não usamos cookies de publicidade comportamental por padrão e não vendemos, alugamos ou cedemos dados para marketing de terceiros. Dados transitam apenas pelos serviços estritamente necessários à operação técnica (hospedagem, envio de e-mail e métricas agregadas).' },
        { h2: 'Seus direitos na LGPD' },
        { p: 'Pela Lei Geral de Proteção de Dados (Lei nº 13.709/2018), você pode pedir acesso, correção, exclusão, portabilidade, informação sobre compartilhamentos e revogação do consentimento pela página de Contato, assunto "Meus dados (LGPD)". Respondemos em até 15 dias.' },
      ],
    },
    en: {
      slug: 'privacy',
      title: 'PratiGuide Privacy Policy',
      metaTitle: 'PratiGuide Privacy Policy | Your data and rights',
      metaDescription: 'Read how PratiGuide collects, uses, and protects your email in the newsletter, contact form, and aggregated analytics.',
      directAnswer: 'PratiGuide collects the bare minimum needed to run the site: your email when you subscribe to the newsletter, messages sent through the contact form, and aggregated privacy-first analytics without ad profiling. We never sell personal data.',
      body: [
        { h2: 'Your privacy rights' },
        { p: 'You can request access, correction, or deletion of your data at any time through our Contact page under the personal data subject. We respond within 15 days.' },
      ],
    },
    es: {
      slug: 'privacidad',
      title: 'Política de Privacidad de PratiGuide',
      metaTitle: 'Política de Privacidad de PratiGuide | Tus datos',
      metaDescription: 'Lee cómo PratiGuide recopila, usa y protege tus datos en la newsletter, el formulario de contacto y las métricas agregadas.',
      directAnswer: 'PratiGuide recopila el mínimo necesario: el correo de suscripción a la newsletter, los datos enviados en el formulario de contacto y métricas agregadas sin perfil publicitario. No vendemos datos personales.',
      body: [
        { h2: 'Tus derechos' },
        { p: 'Puedes solicitar acceso, corrección o eliminación de tus datos en cualquier momento desde la página de Contacto. Respondemos en hasta 15 días.' },
      ],
    },
  },
  {
    pt: {
      slug: 'termos-de-uso',
      title: 'Termos de Uso do PratiGuide',
      metaTitle: 'Termos de Uso do PratiGuide: regras claras do portal',
      metaDescription: 'Conheça os Termos de Uso do PratiGuide: o que você pode fazer com os guias e ferramentas, limites de responsabilidade e regras de uso do conteúdo.',
      directAnswer: 'Os guias e ferramentas do PratiGuide são gratuitos para uso pessoal. Você pode seguir, salvar e compartilhar o link dos artigos, sempre com crédito. O conteúdo orienta, mas não substitui profissional habilitado, e a decisão e o risco de executar um procedimento são de quem executa.',
      body: [
        { p: 'Última atualização: 06 de dezembro de 2026. Ao usar o pratiguide.com, você concorda com estes termos.' },
        { h2: '1. O que você pode fazer' },
        { p: 'Você pode usar guias, checklists e ferramentas para fins pessoais e não comerciais, compartilhar links e citar trechos curtos com crédito ao PratiGuide e link para o artigo original, além de imprimir guias para uso próprio em casa ou na sua bancada.' },
        { h2: '2. O que você não pode fazer' },
        { p: 'Não é permitido reproduzir artigos inteiros, traduzir ou republicar o conteúdo como se fosse seu, extrair conteúdo em massa para republicação concorrente, sobrecarregar as ferramentas ou remover avisos de afiliados, segurança ou autoria ao citar trechos.' },
        { h2: '3. Segurança vem antes do guia' },
        { p: 'Alguns temas envolvem risco real: eletricidade, gás, ferramentas de corte, produtos químicos, segurança de contas e manejo de animais. Desligue a energia, use equipamento de proteção e, na dúvida sobre executar com segurança, pare e chame um profissional habilitado. Nenhuma economia compensa um acidente.' },
        { h2: '4. Limites de responsabilidade e ferramentas gratuitas' },
        { p: 'Trabalhamos para manter os guias corretos com fontes e data de verificação, mas equipamentos, versões e preços mudam. As ferramentas (calculadora de NAS e RAID, comparador Zigbee e gerador de checklist) fornecem estimativas de apoio ao planejamento; confira sempre a documentação do fabricante antes de comprar ou executar.' },
        { h2: '5. Alterações e foro' },
        { p: 'Estes termos podem ser atualizados com nova data no topo e são regidos pelas leis do Brasil, ressalvada a competência legal do consumidor. Próximo passo: em caso de dúvida sobre estes termos, fale pela página de Contato.' },
      ],
    },
    en: {
      slug: 'terms',
      title: 'PratiGuide Terms of Use',
      metaTitle: 'PratiGuide Terms of Use: clear rules for readers',
      metaDescription: 'Review PratiGuide Terms of Use: permitted personal use, safety limits, free tools disclaimer, and content rules.',
      directAnswer: 'PratiGuide guides and tools are free for personal, non-commercial use. You may share links and short credited quotes. Our content provides guidance but does not replace a licensed professional, and execution risk belongs to the reader.',
      body: [
        { h2: 'Safety comes before any guide' },
        { p: 'Tasks involving electricity, gas, power tools, security, or live colonies carry real risks. Stop and hire a licensed professional whenever safety is uncertain.' },
      ],
    },
    es: {
      slug: 'terminos',
      title: 'Términos de Uso de PratiGuide',
      metaTitle: 'Términos de Uso de PratiGuide: reglas claras del portal',
      metaDescription: 'Conoce los Términos de Uso de PratiGuide: uso personal permitido, límites de responsabilidad y reglas de seguridad.',
      directAnswer: 'Las guías y herramientas de PratiGuide son gratuitas para uso personal. Puedes compartir enlaces y citas breves con crédito. El contenido orienta, pero no sustituye a un profesional habilitado.',
      body: [
        { h2: 'La seguridad va primero' },
        { p: 'Las tareas con electricidad, gas, herramientas o manejo de colonias implican riesgos reales. Ante cualquier duda, detente y consulta a un profesional habilitado.' },
      ],
    },
  },
]

let createdCount = 0
let updatedCount = 0

for (const pageDef of institutionalPages) {
  const existing = await payload.find({
    collection: 'pages',
    locale: 'pt',
    where: { slug: { equals: pageDef.pt.slug } },
    limit: 1,
    overrideAccess: true,
  })

  let pageId
  const ptData = {
    title: pageDef.pt.title,
    slug: pageDef.pt.slug,
    body: richText(pageDef.pt.body),
    seo: {
      metaTitle: pageDef.pt.metaTitle.slice(0, 60),
      metaDescription: pageDef.pt.metaDescription.slice(0, 160),
      noIndex: false,
    },
    answer: {
      directAnswer: pageDef.pt.directAnswer,
    },
    _status: 'published',
  }

  if (existing.docs[0]) {
    const updated = await payload.update({
      collection: 'pages',
      id: existing.docs[0].id,
      locale: 'pt',
      data: ptData,
      draft: false,
      overrideAccess: true,
    })
    pageId = updated.id
    updatedCount++
  } else {
    const created = await payload.create({
      collection: 'pages',
      locale: 'pt',
      data: ptData,
      draft: false,
      overrideAccess: true,
    })
    pageId = created.id
    createdCount++
  }

  for (const loc of ['en', 'es']) {
    const d = pageDef[loc]
    await payload.update({
      collection: 'pages',
      id: pageId,
      locale: loc,
      data: {
        title: d.title,
        slug: d.slug,
        body: richText(d.body),
        seo: {
          metaTitle: d.metaTitle.slice(0, 60),
          metaDescription: d.metaDescription.slice(0, 160),
          noIndex: false,
        },
        answer: {
          directAnswer: d.directAnswer,
        },
        _status: 'published',
      },
      draft: false,
      overrideAccess: true,
    })
  }
}

console.log('INSTITUTIONAL_PAGES_SYNCED:', { createdCount, updatedCount, total: institutionalPages.length })
process.exit(0)
