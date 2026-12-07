export type Locale = 'pt' | 'en' | 'es'

export const LOCALES: Locale[] = ['pt', 'en', 'es']

export function isLocale(value: string): value is Locale {
  return value === 'pt' || value === 'en' || value === 'es'
}

export function getSiteUrl(): string {
  return (process.env.NEXT_PUBLIC_SERVER_URL ?? 'https://pratiguide.com').replace(/\/$/, '')
}

export function formatSeoTitle(rawTitle: string): { absolute: string } {
  const cleaned = rawTitle.replace(/\s*—\s*/g, ': ').trim()
  if (/pratiguide/i.test(cleaned)) {
    return { absolute: cleaned.replace(/pratiguide/gi, 'PratiGuide') }
  }
  return { absolute: `${cleaned} | PratiGuide` }
}

export function formatDateByLocale(dateInput: string | Date | null | undefined, locale: Locale, short = false): string {
  const date = dateInput ? new Date(dateInput) : new Date()
  if (Number.isNaN(date.getTime())) return ''
  const intlLocale = locale === 'en' ? 'en-US' : locale === 'es' ? 'es-ES' : 'pt-BR'
  return new Intl.DateTimeFormat(intlLocale, {
    day: '2-digit',
    month: short ? 'short' : 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date)
}

export type CoverInfo = {
  src: string
  alt: string
}

const EXACT_COVER_BY_SLUG: Record<string, CoverInfo> = {
  'o-que-e-homelab-e-como-comecar-do-zero-com-o-que-voce-ja-tem': {
    src: '/images/covers/homelab-server.jpg',
    alt: 'Bancada de homelab com mini PC cabeado e serviços locais no guia O que é homelab',
  },
  'automacao-sem-nuvem-por-que-sua-casa-nao-precisa-depender-da-internet': {
    src: '/images/covers/smarthome-zigbee-sensors.jpg',
    alt: 'Coordenador Zigbee e sensores residenciais sem nuvem no guia Automação sem nuvem',
  },
  'gerenciador-de-senhas-para-a-familia-comece-sem-travar-ninguem': {
    src: '/images/covers/security-passwords-2fa.jpg',
    alt: 'Chave USB de segurança, smartphone protegido e caderno físico para o gerenciador de senhas para a família',
  },
  'arvore-genealogica-do-zero-comece-por-voce-e-avance-uma-geracao-por': {
    src: '/images/covers/genealogy-family-tree.jpg',
    alt: 'Fotografias antigas de família, caderno de linhagem e óculos sobre mesa de madeira para árvore genealógica do zero',
  },
  'torneira-pingando-troque-o-vedante-courinho-em-20-minutos': {
    src: '/images/covers/repair-plumbing.jpg',
    alt: 'Torneira cromada, chave inglesa, fita veda-rosca e vedantes de borracha sobre bancada para consertar torneira pingando',
  },
  'abelhas-sem-ferrao-para-iniciantes-o-que-sao-e-por-que-criar-em-casa': {
    src: '/images/covers/bees-stingless-hive.jpg',
    alt: 'Caixa racional de madeira com abelhas nativas sem ferrão jataí em jardim brasileiro para abelhas sem ferrão para iniciantes',
  },
  'mini-pc-ou-pc-antigo-para-homelab-como-escolher-sem-gastar-a-toa': {
    src: '/images/covers/homelab-minipc-vs-desktop.jpg',
    alt: 'Comparação de mini PC compacto ao lado de desktop antigo e medidor de energia para escolher mini PC ou PC antigo para homelab',
  },
  'home-assistant-para-iniciantes-instalacao-e-primeiros-dispositivos': {
    src: '/images/covers/smarthome-ha-setup.jpg',
    alt: 'Placa Raspberry Pi 4 com porta Ethernet e entradas USB pronta para instalar Home Assistant para iniciantes',
  },
  'autenticacao-em-duas-etapas-app-chave-e-codigos-de-reserva-explicados': {
    src: '/images/covers/security-2fa-keys.jpg',
    alt: 'Chave física de segurança USB-C ao lado de chaveiro sobre mesa escura para proteger contas com autenticação em duas etapas',
  },
  'entreviste-seus-avos-hoje-20-perguntas-que-salvam-historias-que-se': {
    src: '/images/covers/genealogy-grandparents-interview.jpg',
    alt: 'Caderno aberto, caneta e xícara de café sobre mesa de madeira prontos para o roteiro de entreviste seus avós hoje',
  },
  'vaso-sanitario-vazando-ou-com-descarga-fraca-diagnostico-por-sintomas': {
    src: '/images/covers/repair-toilet-flush.jpg',
    alt: 'Acionador duplo de válvula de descarga em parede azulejada ilustrando vaso sanitário vazando ou com descarga fraca',
  },
  'jatai-mandacaia-ou-urucu-qual-especie-combina-com-sua-regiao-e-espaco': {
    src: '/images/covers/bees-species-comparison.jpg',
    alt: 'Abelhas nativas sem ferrão mandaçaia trabalhando nos potes de cerume para comparar jataí, mandaçaia ou uruçu',
  },
  'nas-caseiro-o-que-e-para-que-serve-e-quando-vale-a-pena-montar': {
    src: '/images/covers/homelab-nas-raid.jpg',
    alt: 'Servidor NAS caseiro de quatro baias com cabo Ethernet conectado sobre mesa de madeira',
  },
  'zigbee-z-wave-thread-e-matter-os-protocolos-explicados-sem-jargao': {
    src: '/images/covers/smarthome-protocols-mesh.jpg',
    alt: 'Lâmpada inteligente de filamento acesa em luminária metálica ilustrando Zigbee, Z-Wave, Thread e Matter em casa local',
  },
  'passkeys-sem-misterio-o-que-sao-e-como-ativar-nas-contas-principais': {
    src: '/images/covers/security-scam-privacy.jpg',
    alt: 'Mão segurando smartphone desbloqueado em mesa iluminada ilustrando login biométrico no guia passkeys sem mistério',
  },
  'certidoes-de-nascimento-casamento-e-obito-onde-pedir-cada-uma-no': {
    src: '/images/covers/genealogy-archives.jpg',
    alt: 'Livros antigos abertos em arquivo histórico para pesquisa de certidões de nascimento, casamento e óbito no Brasil',
  },
  'sifao-vazando-ou-com-mau-cheiro-limpeza-vedacao-e-troca-simples': {
    src: '/images/covers/repair-sink-siphon.jpg',
    alt: 'Lavatório moderno com sifão metálico aparente sob a cuba ilustrando o guia sifão vazando ou com mau cheiro',
  },
  'caixa-racional-para-abelhas-nativas-modelos-medidas-e-materiais': {
    src: '/images/covers/bees-rational-hive-box.jpg',
    alt: 'Abelhas nativas uruçu sobre discos de cria internos em caixa racional para abelhas nativas de madeira',
  },
}

export function getCoverForArticle(params: {
  title?: string | null
  slug?: string | null
  categorySlug?: string | null
  categoryName?: string | null
  locale?: Locale
}): CoverInfo {
  const cleanSlug = (params.slug ?? '').trim().toLowerCase()
  if (cleanSlug && EXACT_COVER_BY_SLUG[cleanSlug]) {
    return EXACT_COVER_BY_SLUG[cleanSlug]
  }

  const haystack = `${params.slug ?? ''} ${params.title ?? ''} ${params.categorySlug ?? ''} ${params.categoryName ?? ''}`
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
  const title = String(params.title ?? 'Guia prático').replace(/\s*—\s*/g, ': ')

  // Specific topic matching first so every cover matches the actual article subject
  if (/mini-pc|pc-antigo|consumo|energia|watt|hardware/.test(haystack) && /homelab|servidor|self-hosting/.test(haystack)) {
    return {
      src: '/images/covers/homelab-minipc-vs-desktop.jpg',
      alt: `Comparação de mini PC e desktop reciclado para servidor doméstico no guia ${title}`,
    }
  }
  if (/immich|jellyfin|plex|midia|fotos|galeria|nextcloud/.test(haystack) && !/genealogia|antigas|digitalizar|familia|celular/.test(haystack)) {
    return {
      src: '/images/covers/homelab-media-photos.jpg',
      alt: `Servidor doméstico para biblioteca de fotos e mídia local no guia ${title}`,
    }
  }
  if (/nas|raid|truenas|zfs|disco|hd|ssd|armazenamento|backup-3-2-1|baia/.test(haystack)) {
    return {
      src: '/images/covers/homelab-nas-raid.jpg',
      alt: `Servidor NAS doméstico com discos em RAID e backup local no guia ${title}`,
    }
  }
  if (/docker|proxmox|container|virtualiz|pi-hole|vaultwarden|homelab|self-hosting|mini-pc|rede-2-5|vlan|wireguard|tailscale|caddy|nginx|monitoramento|ups|nobreak/.test(haystack)) {
    return {
      src: '/images/covers/homelab-server.jpg',
      alt: `Bancada de homelab com mini PC cabeado e serviços locais no guia ${title}`,
    }
  }
  if (/home-assistant|onboarding|instalacao|painel|dashboard/.test(haystack) && /automacao|home-assistant|casa-inteligente/.test(haystack)) {
    return {
      src: '/images/covers/smarthome-ha-setup.jpg',
      alt: `Hardware dedicado com porta Ethernet para automação residencial local no guia ${title}`,
    }
  }
  if (/zigbee|thread|matter|z-wave|coordenador|sensor|presenca|movimento|vazamento|porta-e-janela|tomada.*energia/.test(haystack)) {
    return {
      src: '/images/covers/smarthome-zigbee-sensors.jpg',
      alt: `Coordenador Zigbee e sensores residenciais sem nuvem no guia ${title}`,
    }
  }
  if (/home-assistant|automacao|lampada|interruptor|fechadura|cortina|persiana|ar-condicionado|irrigacao|aquario|casa-inteligente/.test(haystack)) {
    return {
      src: '/images/covers/smarthome-zigbee-sensors.jpg',
      alt: `Central de automação residencial local rodando sem internet no guia ${title}`,
    }
  }
  if (/chave-fisica|yubikey|fido|2fa|duas-etapas|passkey/.test(haystack)) {
    return {
      src: '/images/covers/security-2fa-keys.jpg',
      alt: `Chave física de segurança e autenticação em duas etapas no guia ${title}`,
    }
  }
  if (/pix|phishing|golpe|fraude|roubado|celular|whatsapp|wi-fi-publico|privacidade|antivirus|crianca|idoso/.test(haystack)) {
    return {
      src: '/images/covers/security-scam-privacy.jpg',
      alt: `Proteção prática contra golpes digitais e privacidade em dispositivos no guia ${title}`,
    }
  }
  if (/senha|passkey|autenticacao|duas-etapas|2fa|seguranca-digital|backup-do-celular|criptografia|vazadas|atualizacoes/.test(haystack)) {
    return {
      src: '/images/covers/security-passwords-2fa.jpg',
      alt: `Gerenciador de senhas, chave física e autenticação em duas etapas no guia ${title}`,
    }
  }
  if (/entrevist|avos|historia-oral|memorias/.test(haystack)) {
    return {
      src: '/images/covers/genealogy-grandparents-interview.jpg',
      alt: `Caderno, caneta e café preparados para entrevista de história familiar no guia ${title}`,
    }
  }
  if (/igreja|paroqu|batismo|imigracao|navio|italiana|portuguesa|japonesa|alema|africanos|cemiterio|certid|cartorio|arquivo-nacional|paleografia/.test(haystack)) {
    return {
      src: '/images/covers/genealogy-archives.jpg',
      alt: `Livros antigos de registros históricos, certidões e pesquisa documental no guia ${title}`,
    }
  }
  if (/genealog|arvore|avos|entrevist|sobrenome|fotos-antigas|digitalizar|ancestral|historia-da-familia|familysearch/.test(haystack)) {
    return {
      src: '/images/covers/genealogy-family-tree.jpg',
      alt: `Pesquisa genealógica com fotografias de família, caderno e árvore documental no guia ${title}`,
    }
  }
  if (/torneira|vaso|sifao|ralo|caixa-d-agua|vazamento|hidraul|vedacao|silicone|rejunte|goteira|infiltracao/.test(haystack)) {
    return {
      src: '/images/covers/repair-plumbing.jpg',
      alt: `Ferramentas e peças de reparo hidráulico doméstico na bancada para ${title}`,
    }
  }
  if (/chuveiro|tomada|disjuntor|eletric|fia|interruptor/.test(haystack) && /reparo|manutencao|casa|chuveiro|tomada|disjuntor/.test(haystack)) {
    return {
      src: '/images/covers/repair-electrical.jpg',
      alt: `Ferramentas isoladas e multímetro para diagnóstico elétrico seguro em ${title}`,
    }
  }
  if (/pintura|mofo|parede|furadeira|prateleira|porta|dobradica|fechadura|bucha|broca|ferramenta|reparo|manutencao/.test(haystack)) {
    return {
      src: '/images/covers/repair-tools-home.jpg',
      alt: `Bancada organizada de manutenção residencial com furadeira, nível e brocas para ${title}`,
    }
  }
  if (/mel|pote|polen|propolis|geopropolis|colheita|flor|planta|pastagem|alimentacao/.test(haystack)) {
    return {
      src: '/images/covers/bees-honey-flowers.jpg',
      alt: `Potes naturais de mel e flores nativas para abelhas sem ferrão no guia ${title}`,
    }
  }
  if (/abelha|jatai|mandacaia|urucu|melipon|enxame|colonia|caixa-racional|isca|forideo|divisao|rainha/.test(haystack)) {
    return {
      src: '/images/covers/bees-stingless-hive.jpg',
      alt: `Caixa racional de madeira para criação responsável de abelhas sem ferrão no guia ${title}`,
    }
  }

  // Fallback by category slug
  switch (params.categorySlug) {
    case 'homelab-self-hosting-nas':
      return { src: '/images/covers/homelab-server.jpg', alt: `Bancada de homelab e servidor doméstico no guia ${title}` }
    case 'automacao-residencial-local-sem-nuvem':
      return { src: '/images/covers/smarthome-zigbee-sensors.jpg', alt: `Sistema de automação residencial local sem nuvem no guia ${title}` }
    case 'seguranca-digital-pratica':
      return { src: '/images/covers/security-passwords-2fa.jpg', alt: `Práticas de segurança digital, senhas e autenticação no guia ${title}` }
    case 'genealogia-historia-da-familia':
      return { src: '/images/covers/genealogy-family-tree.jpg', alt: `Documentos e registros para pesquisa de genealogia no guia ${title}` }
    case 'reparo-domestico-manutencao-da-casa':
      return { src: '/images/covers/repair-tools-home.jpg', alt: `Ferramentas de manutenção e reparo doméstico seguro no guia ${title}` }
    case 'meliponicultura-abelhas-sem-ferrao':
      return { src: '/images/covers/bees-stingless-hive.jpg', alt: `Manejo responsável de abelhas sem ferrão em caixa racional no guia ${title}` }
    default:
      return { src: '/images/covers/homelab-server.jpg', alt: `Guia prático ilustrado do PratiGuide: ${title}` }
  }
}

export const uiCopy: Record<
  Locale,
  {
    edition: string
    tagline: string
    searchPlaceholder: string
    searchButton: string
    home: string
    allGuides: string
    glossary: string
    tools: string
    about: string
    howWeWork: string
    editorialPolicy: string
    transparency: string
    contact: string
    privacy: string
    terms: string
    newsletter: string
    explore: string
    institutional: string
    directAnswer: string
    keyTakeaways: string
    onThisPage: string
    practicalGuide: string
    practicalGuideDesc: string
    categoryLabel: string
    viewCategoryGuides: string
    newsletterTitle: string
    newsletterDesc: string
    newsletterCta: string
    publishedOn: string
    verifiedOn: string
    authorTeam: string
    affiliateDisclosure: string
    footerTagline: string
    footerLanguages: string
    categoryKicker: string
    articleCount: (n: number) => string
    emptyCategory: string
    readGuide: string
    minRead: string
    latest: string
    categories: string
    trending: string
    freshGuides: string
    popular: string
    recent: string
    newsletterHero: string
    newsletterSub: string
    newsletterInputPlaceholder: string
    newsletterSubmit: string
    pages: {
      about: string
      howWeWork: string
      editorialPolicy: string
      transparency: string
      contact: string
      privacy: string
      terms: string
    }
  }
> = {
  pt: {
    edition: 'Edição independente',
    tagline: 'Guias práticos para você resolver sozinho, com fontes e passo a passo.',
    searchPlaceholder: 'Buscar guias e termos',
    searchButton: 'Buscar',
    home: 'Início',
    allGuides: 'Todos os guias',
    glossary: 'Glossário',
    tools: 'Ferramentas',
    about: 'Sobre',
    howWeWork: 'Como trabalhamos',
    editorialPolicy: 'Política editorial',
    transparency: 'Transparência',
    contact: 'Contato',
    privacy: 'Privacidade',
    terms: 'Termos de Uso',
    newsletter: 'Newsletter',
    explore: 'Explorar',
    institutional: 'Institucional',
    directAnswer: 'Resposta direta',
    keyTakeaways: 'O essencial em quatro pontos',
    onThisPage: 'Nesta página',
    practicalGuide: 'Guia prático',
    practicalGuideDesc: 'Passos claros, fontes verificáveis e limites declarados antes de executar.',
    categoryLabel: 'Categoria',
    viewCategoryGuides: 'Ver todos os guias do tema',
    newsletterTitle: 'Um guia útil por semana.',
    newsletterDesc: 'Sem spam e sem ruído. Apenas decisões práticas para estudar, guardar e aplicar.',
    newsletterCta: 'Quero receber',
    publishedOn: 'Publicado em',
    verifiedOn: 'Verificado em',
    authorTeam: 'Equipe PratiGuide',
    affiliateDisclosure:
      'Aviso de transparência: este guia contém links de afiliados. Se você comprar por eles, podemos receber comissão sem custo extra para você. Isso não altera nossas recomendações.',
    footerTagline: 'Guias práticos e testados para você resolver sozinho, com resposta direta, fontes e próximo passo claro.',
    footerLanguages: 'Conteúdo em PT, EN e ES',
    categoryKicker: 'Categoria',
    articleCount: (n) => `${n} ${n === 1 ? 'guia publicado' : 'guias publicados'}`,
    emptyCategory: 'Ainda não há guias publicados nesta categoria.',
    readGuide: 'Ler guia',
    minRead: 'min de leitura',
    latest: 'Últimas publicações',
    categories: 'Categorias',
    trending: 'Guias em destaque',
    freshGuides: 'Novidades do portal',
    popular: 'Destaques',
    recent: 'Recentes',
    newsletterHero: 'Uma dose útil de prática, sem ruído.',
    newsletterSub: 'Guias, ferramentas gratuitas e atualizações verificadas uma vez por semana.',
    newsletterInputPlaceholder: 'seu@email.com',
    newsletterSubmit: 'Quero receber',
    pages: {
      about: 'sobre',
      howWeWork: 'como-trabalhamos',
      editorialPolicy: 'politica-editorial',
      transparency: 'transparencia',
      contact: 'contato',
      privacy: 'privacidade',
      terms: 'termos-de-uso',
    },
  },
  en: {
    edition: 'Independent edition',
    tagline: 'Practical guides to solve real problems yourself, with sources and clear steps.',
    searchPlaceholder: 'Search guides and terms',
    searchButton: 'Search',
    home: 'Home',
    allGuides: 'All guides',
    glossary: 'Glossary',
    tools: 'Tools',
    about: 'About',
    howWeWork: 'How we work',
    editorialPolicy: 'Editorial policy',
    transparency: 'Transparency',
    contact: 'Contact',
    privacy: 'Privacy',
    terms: 'Terms of Use',
    newsletter: 'Newsletter',
    explore: 'Explore',
    institutional: 'Institutional',
    directAnswer: 'Direct answer',
    keyTakeaways: 'Key takeaways',
    onThisPage: 'On this page',
    practicalGuide: 'Practical guide',
    practicalGuideDesc: 'Clear steps, verifiable sources, and explicit safety limits before you act.',
    categoryLabel: 'Category',
    viewCategoryGuides: 'View all guides on this topic',
    newsletterTitle: 'One practical guide per week.',
    newsletterDesc: 'No spam and no noise. Practical decisions to study, bookmark, and apply.',
    newsletterCta: 'Subscribe',
    publishedOn: 'Published on',
    verifiedOn: 'Fact checked on',
    authorTeam: 'PratiGuide Team',
    affiliateDisclosure:
      'Transparency notice: this guide includes affiliate links. If you purchase through them, we may earn a commission at no extra cost to you. Recommendations remain independent.',
    footerTagline: 'Practical, tested guides to solve tasks on your own hardware, with direct answers and verifiable sources.',
    footerLanguages: 'Available in PT, EN, and ES',
    categoryKicker: 'Category',
    articleCount: (n) => `${n} ${n === 1 ? 'published guide' : 'published guides'}`,
    emptyCategory: 'No published guides in this category yet.',
    readGuide: 'Read guide',
    minRead: 'min read',
    latest: 'Latest guides',
    categories: 'Categories',
    trending: 'Featured guides',
    freshGuides: 'Fresh from the portal',
    popular: 'Popular',
    recent: 'Recent',
    newsletterHero: 'A practical dose of technology, without noise.',
    newsletterSub: 'Guides, free tools, and verified updates once a week.',
    newsletterInputPlaceholder: 'you@email.com',
    newsletterSubmit: 'Subscribe',
    pages: {
      about: 'about',
      howWeWork: 'how-we-work',
      editorialPolicy: 'editorial-policy',
      transparency: 'transparency',
      contact: 'contact',
      privacy: 'privacy',
      terms: 'terms',
    },
  },
  es: {
    edition: 'Edición independiente',
    tagline: 'Guías prácticas para resolver por tu cuenta, con fuentes y paso a paso.',
    searchPlaceholder: 'Buscar guías y términos',
    searchButton: 'Buscar',
    home: 'Inicio',
    allGuides: 'Todas las guías',
    glossary: 'Glosario',
    tools: 'Herramientas',
    about: 'Sobre',
    howWeWork: 'Cómo trabajamos',
    editorialPolicy: 'Política editorial',
    transparency: 'Transparencia',
    contact: 'Contacto',
    privacy: 'Privacidad',
    terms: 'Términos de Uso',
    newsletter: 'Newsletter',
    explore: 'Explorar',
    institutional: 'Institucional',
    directAnswer: 'Respuesta directa',
    keyTakeaways: 'Puntos clave',
    onThisPage: 'En esta página',
    practicalGuide: 'Guía práctica',
    practicalGuideDesc: 'Pasos claros, fuentes verificables y límites declarados antes de empezar.',
    categoryLabel: 'Categoría',
    viewCategoryGuides: 'Ver todas las guías del tema',
    newsletterTitle: 'Una guía útil por semana.',
    newsletterDesc: 'Sin spam ni ruido. Decisiones prácticas para estudiar, guardar y aplicar.',
    newsletterCta: 'Suscribirme',
    publishedOn: 'Publicado el',
    verifiedOn: 'Verificado el',
    authorTeam: 'Equipo PratiGuide',
    affiliateDisclosure:
      'Aviso de transparencia: esta guía incluye enlaces de afiliados. Si compras mediante ellos, podemos recibir una comisión sin costo adicional para ti. Las recomendaciones siguen siendo independientes.',
    footerTagline: 'Guías prácticas y probadas para resolver en casa, con respuesta directa, fuentes verificables y próximo paso claro.',
    footerLanguages: 'Contenido en PT, EN y ES',
    categoryKicker: 'Categoría',
    articleCount: (n) => `${n} ${n === 1 ? 'guía publicada' : 'guías publicadas'}`,
    emptyCategory: 'Todavía no hay guías publicadas en esta categoría.',
    readGuide: 'Leer guía',
    minRead: 'min de lectura',
    latest: 'Últimas publicaciones',
    categories: 'Categorías',
    trending: 'Guías destacadas',
    freshGuides: 'Novedades del portal',
    popular: 'Destacados',
    recent: 'Recientes',
    newsletterHero: 'Una dosis práctica de tecnología, sin ruido.',
    newsletterSub: 'Guías, herramientas gratuitas y actualizaciones verificadas una vez por semana.',
    newsletterInputPlaceholder: 'tu@email.com',
    newsletterSubmit: 'Suscribirme',
    pages: {
      about: 'sobre-nosotros',
      howWeWork: 'como-trabajamos',
      editorialPolicy: 'politica-editorial',
      transparency: 'transparencia',
      contact: 'contacto',
      privacy: 'privacidad',
      terms: 'terminos',
    },
  },
}
