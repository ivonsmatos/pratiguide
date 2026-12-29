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
  'raid-0-1-5-6-e-10-explicado-qual-protege-seus-arquivos-de-verdade': {
    src: '/images/covers/homelab-media-photos.jpg',
    alt: 'Servidor doméstico com armazenamento redundante e discos configurados para RAID no homelab',
  },
  'coordenador-zigbee-como-escolher-e-posicionar-para-a-rede-nao-falhar': {
    src: '/images/covers/smarthome-ha-setup.jpg',
    alt: 'Placa e adaptador local posicionados longe de interferência USB para coordenador Zigbee estável',
  },
  'golpe-do-pix-os-roteiros-mais-usados-e-como-interromper-a-conversa': {
    src: '/images/covers/security-scam-privacy.jpg',
    alt: 'Smartphone protegido e verificação consciente de transações para evitar o golpe do Pix',
  },
  'familysearch-gratuito-busca-de-registros-sem-cair-em-homonimos': {
    src: '/images/covers/genealogy-archives.jpg',
    alt: 'Livros históricos digitalizados e arquivos civis para pesquisa segura no FamilySearch sem homônimos',
  },
  'chuveiro-que-nao-esquenta-ou-desarma-resistencia-fiacao-e-disjuntor': {
    src: '/images/covers/repair-electrical.jpg',
    alt: 'Ferramentas isoladas e multímetro para diagnóstico seguro de chuveiro, resistência e disjuntor',
  },
  'onde-instalar-o-meliponario-sol-sombra-vento-agua-e-distancia-de': {
    src: '/images/covers/bees-honey-flowers.jpg',
    alt: 'Flores nativas e ambiente sombreado e equilibrado para instalar o meliponário com abelhas sem ferrão',
  },
  'backup-3-2-1-no-homelab-a-regra-que-evita-perder-tudo-de-uma-vez': {
    src: '/images/covers/homelab-nas-raid.jpg',
    alt: 'Servidor doméstico NAS e discos organizados para estratégia de backup 3-2-1 no homelab',
  },
  'lampadas-inteligentes-que-funcionam-mesmo-se-a-internet-cair': {
    src: '/images/covers/smarthome-protocols-mesh.jpg',
    alt: 'Lâmpada inteligente conectada em rede mesh local operando sem depender da internet',
  },
  'phishing-por-e-mail-sms-e-whatsapp-teste-pratico-para-reconhecer': {
    src: '/images/covers/security-2fa-keys.jpg',
    alt: 'Chave física de segurança e verificação prática para bloquear tentativas de phishing',
  },
  'sobrenomes-que-mudam-de-grafia-como-seguir-a-pista-mesmo-assim': {
    src: '/images/covers/genealogy-family-tree.jpg',
    alt: 'Documentos antigos, caderno de pesquisa e retratos para rastrear sobrenomes que mudam de grafia',
  },
  'tomada-sem-energia-em-um-comodo-so-disjuntor-dr-e-quando-chamar': {
    src: '/images/covers/repair-tools-home.jpg',
    alt: 'Bancada organizada com ferramentas básicas e verificação segura de disjuntor e tomadas',
  },
  'comprar-a-primeira-colonia-como-avaliar-um-enxame-forte-e-legalizado': {
    src: '/images/covers/bees-species-comparison.jpg',
    alt: 'Abelhas nativas sem ferrão saudáveis em potes de cerume para avaliar a primeira colônia',
  },
  'docker-para-iniciantes-seu-primeiro-container-em-30-minutos': {
    src: '/images/covers/homelab-minipc-vs-desktop.jpg',
    alt: 'Mini servidor Linux rodando contêineres leves com Docker Compose no homelab',
  },
  'interruptores-ou-lampadas-smart-a-decisao-que-muda-custo-e-praticidade': {
    src: '/images/covers/smarthome-zigbee-sensors.jpg',
    alt: 'Dispositivos locais Zigbee para escolher entre interruptores ou lâmpadas smart em casa',
  },
  'backup-do-celular-fotos-conversas-e-contatos-antes-de-perder-o': {
    src: '/images/covers/security-passwords-2fa.jpg',
    alt: 'Smartphone protegido com cópias de segurança de fotos, conversas, contatos e 2FA',
  },
  'imigracao-italiana-no-brasil-navio-hospedaria-e-registro-de': {
    src: '/images/covers/genealogy-grandparents-interview.jpg',
    alt: 'Caderno de pesquisa genealógica para rastrear navio, hospedaria e registro de imigrantes italianos',
  },
  'pintura-sem-bolha-e-sem-mancha-preparo-da-parede-que-faz-80-do': {
    src: '/images/covers/repair-tools-home.jpg',
    alt: 'Ferramentas de preparo e acabamento doméstico para pintura de parede sem bolha nem mancha',
  },
  'transferencia-para-a-caixa-nova-passo-a-passo-sem-perder-a-rainha': {
    src: '/images/covers/bees-rational-hive-box.jpg',
    alt: 'Discos de cria de abelhas sem ferrão acomodados em caixa racional de madeira após transferência',
  },
  'proxmox-ve-passo-a-passo-virtualizacao-gratuita-em-casa': {
    src: '/images/covers/homelab-server.jpg',
    alt: 'Servidor doméstico compacto cabeado rodando virtualização gratuita com Proxmox VE',
  },
  'sensor-de-presenca-ou-de-movimento-automacao-de-luz-que-nao-irrita': {
    src: '/images/covers/smarthome-ha-setup.jpg',
    alt: 'Automação residencial local com sensores de presença e movimento integrados ao Home Assistant',
  },
  'celular-roubado-roteiro-das-primeiras-2-horas-na-ordem-certa': {
    src: '/images/covers/security-scam-privacy.jpg',
    alt: 'Proteção de smartphone e bloqueio imediato de contas após furto ou roubo',
  },
  'imigracao-portuguesa-passaportes-paroquias-e-arquivos-distritais': {
    src: '/images/covers/genealogy-archives.jpg',
    alt: 'Livros paroquiais históricos e passaportes antigos em arquivos distritais de Portugal',
  },
  'mofo-e-infiltracao-descubra-a-origem-antes-de-pintar-por-cima': {
    src: '/images/covers/repair-plumbing.jpg',
    alt: 'Inspeção hidráulica e ferramentas básicas para identificar a origem de infiltração e mofo',
  },
  'alimentacao-de-apoio-quando-oferecer-quanto-e-o-que-nunca-dar': {
    src: '/images/covers/bees-honey-flowers.jpg',
    alt: 'Flores nativas e manejo alimentar responsável de apoio para abelhas sem ferrão',
  },
  'truenas-em-pc-antigo-transforme-hardware-parado-em-servidor-de': {
    src: '/images/covers/homelab-minipc-vs-desktop.jpg',
    alt: 'Desktop antigo reaproveitado com armazenamento em rede rodando TrueNAS e ZFS',
  },
  'sensor-de-porta-e-janela-7-automacoes-uteis-alem-do-alarme': {
    src: '/images/covers/smarthome-zigbee-sensors.jpg',
    alt: 'Sensores magnéticos Zigbee de porta e janela integrados à automação residencial local',
  },
  'senhas-vazadas-como-descobrir-se-a-sua-apareceu-e-o-que-trocar': {
    src: '/images/covers/security-2fa-keys.jpg',
    alt: 'Chave física de segurança e revisão de credenciais para proteger contas contra senhas vazadas',
  },
  'imigracao-japonesa-no-brasil-koseki-associacoes-e-listas-de-bordo': {
    src: '/images/covers/genealogy-family-tree.jpg',
    alt: 'Fotografias históricas e documentos familiares para pesquisa da imigração japonesa e koseki',
  },
  'rejunte-encardido-ou-falhando-no-banheiro-renovacao-sem-quebrar': {
    src: '/images/covers/repair-sink-siphon.jpg',
    alt: 'Banheiro residencial limpo ilustrando renovação de rejunte e vedação sem quebrar azulejos',
  },
  'divisao-de-colonia-de-jatai-epoca-certa-disco-de-cria-e-nova-rainha': {
    src: '/images/covers/bees-stingless-hive.jpg',
    alt: 'Caixa racional de madeira com abelhas jataí prontas para multiplicação e divisão de colônia',
  },
  'jellyfin-em-casa-sua-biblioteca-de-midia-sem-mensalidade': {
    src: '/images/covers/homelab-media-photos.jpg',
    alt: 'Servidor doméstico para biblioteca de mídia, filmes e vídeos locais com Jellyfin',
  },
  'tomadas-com-medicao-de-energia-descubra-o-vilao-da-conta-de-luz': {
    src: '/images/covers/smarthome-protocols-mesh.jpg',
    alt: 'Monitoramento local de energia elétrica residencial com tomadas inteligentes sem nuvem',
  },
  'wi-fi-publico-do-hotel-e-do-aeroporto-o-que-fazer-e-o-que-nunca-fazer': {
    src: '/images/covers/security-passwords-2fa.jpg',
    alt: 'Smartphone e notebook protegidos por VPN e boas práticas em redes Wi-Fi públicas',
  },
  'imigracao-alema-e-pomerana-igrejas-colonias-e-livros-de-membros': {
    src: '/images/covers/genealogy-archives.jpg',
    alt: 'Livros paroquiais e registros históricos de colônias alemãs e pomeranas no Brasil',
  },
  'porta-emperrando-rangendo-ou-batendo-ajuste-de-dobradica-e-fechadura': {
    src: '/images/covers/repair-tools-home.jpg',
    alt: 'Chaves e ferramentas básicas de manutenção para ajustar dobradiças e fechaduras de portas',
  },
  'divisao-de-mandacaia-e-urucu-diferencas-que-mudam-o-manejo': {
    src: '/images/covers/bees-species-comparison.jpg',
    alt: 'Abelhas mandaçaia e uruçu em discos de cria prontas para divisão racional por módulos',
  },
  'pi-hole-na-rede-inteira-bloqueie-anuncios-e-rastreadores-para-todos': {
    src: '/images/covers/homelab-server.jpg',
    alt: 'Servidor doméstico cabeado rodando Pi-hole como filtro DNS para toda a rede da casa',
  },
  'fechadura-inteligente-sem-nuvem-seguranca-bateria-e-plano-b-sem-chave': {
    src: '/images/covers/smarthome-ha-setup.jpg',
    alt: 'Automação residencial local integrando fechadura inteligente Zigbee ou Matter sem nuvem',
  },
  'atualizacoes-automaticas-a-defesa-gratuita-que-quase-todo-mundo-adia': {
    src: '/images/covers/security-scam-privacy.jpg',
    alt: 'Smartphone e sistemas atualizados automaticamente contra vulnerabilidades conhecidas',
  },
  'ancestrais-africanos-e-escravizados-fontes-limites-e-pesquisa-com': {
    src: '/images/covers/genealogy-grandparents-interview.jpg',
    alt: 'Caderno de memória familiar e pesquisa respeitosa de ancestrais africanos e libertos no Brasil',
  },
  'furadeira-sem-medo-broca-certa-para-parede-madeira-metal-e-concreto': {
    src: '/images/covers/repair-electrical.jpg',
    alt: 'Ferramentas organizadas para perfuração segura com broca certa em parede, madeira e metal',
  },
  'forideos-e-outros-inimigos-armadilhas-higiene-e-prevencao-no': {
    src: '/images/covers/bees-rational-hive-box.jpg',
    alt: 'Caixa racional limpa e bem vedada protegida contra forídeos e outros inimigos do meliponário',
  },
  'nextcloud-em-casa-nuvem-propria-para-arquivos-fotos-e-calendario': {
    src: '/images/covers/homelab-nas-raid.jpg',
    alt: 'Servidor doméstico NAS configurado como nuvem própria com Nextcloud para arquivos, fotos e calendário',
  },
  'ar-condicionado-antigo-no-home-assistant-com-infravermelho-local': {
    src: '/images/covers/smarthome-zigbee-sensors.jpg',
    alt: 'Sensores locais e automação residencial sem nuvem integrando ar-condicionado antigo via infravermelho',
  },
  'antivirus-no-windows-mac-android-e-iphone-o-que-ainda-e-necessario': {
    src: '/images/covers/security-passwords-2fa.jpg',
    alt: 'Smartphone e segurança digital prática com proteção nativa atualizada para Windows, Mac, Android e iPhone',
  },
  'registros-de-igreja-antes-do-cartorio-batismo-casamento-e-obito': {
    src: '/images/covers/genealogy-archives.jpg',
    alt: 'Livros antigos de arquivo histórico para pesquisa de batismo, casamento e óbito paroquial no Brasil',
  },
  'instalar-prateleira-e-tv-na-parede-bucha-certa-para-drywall-e': {
    src: '/images/covers/repair-tools-home.jpg',
    alt: 'Bancada de ferramentas básicas e acessórios para escolher a bucha certa em drywall e alvenaria',
  },
  'formigas-lagartixas-e-aranhas-proteja-a-caixa-sem-veneno-perto-das': {
    src: '/images/covers/bees-stingless-hive.jpg',
    alt: 'Caixa racional de madeira para abelhas sem ferrão protegida com barreira física sem veneno',
  },
  'immich-alternativa-self-hosted-ao-google-fotos-sem-abrir-mao-da-busca': {
    src: '/images/covers/homelab-media-photos.jpg',
    alt: 'Servidor doméstico rodando Immich para organizar fotos e vídeos com busca local sem mensalidade',
  },
  'cortinas-e-persianas-automatizadas-motores-trilhos-e-integracao-local': {
    src: '/images/covers/smarthome-protocols-mesh.jpg',
    alt: 'Automação residencial local para controlar cortinas e persianas por Zigbee, Thread ou módulo relé',
  },
  'privacidade-no-whatsapp-foto-visto-por-ultimo-grupos-e-confirmacao': {
    src: '/images/covers/security-scam-privacy.jpg',
    alt: 'Smartphone configurado com privacidade no WhatsApp, verificação em duas etapas e proteção contra golpes',
  },
  'fotos-antigas-sem-legenda-datacao-por-roupa-estudio-e-tipo-de-papel': {
    src: '/images/covers/genealogy-family-tree.jpg',
    alt: 'Fotografias antigas de família sobre mesa de madeira para datação por roupa, papel e estúdio',
  },
  'vedacao-de-box-pia-e-janela-com-silicone-aplicacao-limpa-e-duravel': {
    src: '/images/covers/repair-sink-siphon.jpg',
    alt: 'Lavatório e acabamento limpo para aplicação durável de vedação com silicone em box, pia e janela',
  },
  'colheita-de-mel-de-abelhas-nativas-epoca-higiene-e-quanto-deixar-para': {
    src: '/images/covers/bees-honey-flowers.jpg',
    alt: 'Flores nativas e colheita higiênica de mel de abelhas sem ferrão respeitando a reserva da colônia',
  },
  'vaultwarden-cofre-de-senhas-da-familia-hospedado-por-voce': {
    src: '/images/covers/homelab-server.jpg',
    alt: 'Servidor doméstico cabeado hospedando o cofre de senhas Vaultwarden para a família',
  },
  'irrigacao-automatica-de-plantas-com-sensor-de-umidade-do-solo': {
    src: '/images/covers/smarthome-ha-setup.jpg',
    alt: 'Automação local no Home Assistant para irrigação automática de plantas com sensor de umidade',
  },
  'compras-online-seguras-loja-falsa-boleto-falso-e-cartao-virtual': {
    src: '/images/covers/security-2fa-keys.jpg',
    alt: 'Segurança digital prática para compras online com verificação de loja, boleto e cartão virtual',
  },
  'digitalizar-fotos-e-documentos-da-familia-sem-danificar-os-originais': {
    src: '/images/covers/genealogy-grandparents-interview.jpg',
    alt: 'Mesa organizada para digitalizar fotos e documentos históricos da família sem danificar os originais',
  },
  'ralo-entupido-e-agua-voltando-solucoes-caseiras-e-o-limite-do-faca': {
    src: '/images/covers/repair-plumbing.jpg',
    alt: 'Ferramentas de manutenção hidráulica para diagnosticar e desentupir ralo sem danificar canos',
  },
  'potes-de-mel-e-de-polen-como-as-abelhas-organizam-a-caixa-por-dentro': {
    src: '/images/covers/bees-species-comparison.jpg',
    alt: 'Abelhas nativas sem ferrão organizando potes de mel e potes de pólen dentro da caixa racional',
  },
  'quanto-custa-manter-um-homelab-ligado-24h-medindo-o-consumo-real': {
    src: '/images/covers/homelab-minipc-vs-desktop.jpg',
    alt: 'Mini PC, desktop antigo e medidor de energia elétrica para calcular quanto custa manter um homelab 24h',
  },
  'aquario-automatizado-localmente-luz-co2-temperatura-e-alertas': {
    src: '/images/covers/smarthome-zigbee-sensors.jpg',
    alt: 'Sensores locais e automação residencial sem nuvem aplicados ao controle seguro de aquário',
  },
  'golpes-em-marketplaces-venda-compra-e-o-falso-intermediario': {
    src: '/images/covers/security-scam-privacy.jpg',
    alt: 'Smartphone protegido e verificação prática para bloquear golpes em marketplaces e falso intermediário',
  },
  'organizar-o-arquivo-da-familia-nomes-de-arquivo-pastas-e-backup': {
    src: '/images/covers/genealogy-archives.jpg',
    alt: 'Acervo documental organizado com pastas claras, nomes padronizados e backup 3-2-1 da família',
  },
  'caixa-d-agua-limpeza-semestral-segura-e-sinais-de-contaminacao': {
    src: '/images/covers/repair-tools-home.jpg',
    alt: 'Itens de manutenção residencial preventiva para limpeza semestral segura da caixa d água',
  },
  'propolis-e-geopropolis-coleta-usos-e-cuidados-na-manipulacao': {
    src: '/images/covers/bees-rational-hive-box.jpg',
    alt: 'Caixa racional de abelhas sem ferrão com vedação natural de própolis e geoprópolis',
  },
  'rede-2-5-gbe-em-casa-quando-o-upgrade-faz-diferenca-no-nas': {
    src: '/images/covers/homelab-nas-raid.jpg',
    alt: 'Servidor NAS cabeado em rede doméstica 2,5 GbE para transferências rápidas e backups locais',
  },
  'sensor-de-vazamento-de-agua-automacao-barata-que-evita-prejuizo-grande': {
    src: '/images/covers/smarthome-protocols-mesh.jpg',
    alt: 'Automação residencial local sem nuvem com sensores de vazamento de água e alertas críticos',
  },
  'proteja-a-conta-do-banco-limites-notificacoes-e-aparelho-confiavel': {
    src: '/images/covers/security-passwords-2fa.jpg',
    alt: 'Smartphone protegido com limites de Pix, notificações em tempo real e autenticação segura',
  },
  'cemiterios-como-fonte-lapides-livros-de-sepultamento-e-jazigos': {
    src: '/images/covers/genealogy-family-tree.jpg',
    alt: 'Pesquisa genealógica familiar cruzando fotografias, livros de sepultamento e registros históricos',
  },
  'goteira-no-telhado-em-dia-de-chuva-localize-a-entrada-real-da-agua': {
    src: '/images/covers/repair-plumbing.jpg',
    alt: 'Ferramentas de diagnóstico e vedação para localizar e corrigir goteira no telhado com segurança',
  },
  'plantas-que-alimentam-abelhas-nativas-o-ano-todo-calendario-de': {
    src: '/images/covers/bees-honey-flowers.jpg',
    alt: 'Flores nativas e pasto meliponícola fornecendo néctar e pólen para abelhas sem ferrão o ano todo',
  },
  'ssd-ou-hdd-no-nas-onde-cada-um-rende-mais-e-onde-e-desperdicio': {
    src: '/images/covers/homelab-server.jpg',
    alt: 'Servidor NAS doméstico combinando SSD para apps e HDD CMR para grande capacidade de armazenamento',
  },
  'campainha-com-video-local-veja-quem-tocou-sem-mandar-imagem-para-a': {
    src: '/images/covers/smarthome-ha-setup.jpg',
    alt: 'Automação local no Home Assistant integrando campainha com vídeo PoE ou Wi-Fi sem nuvem',
  },
  'e-mail-principal-e-a-chave-de-tudo-como-blindar-a-conta-de-recuperacao': {
    src: '/images/covers/security-2fa-keys.jpg',
    alt: 'Chave física de segurança e verificação em duas etapas para blindar a conta de e-mail principal',
  },
  'testamentos-e-inventarios-o-que-revelam-sobre-bens-filhos-e-conflitos': {
    src: '/images/covers/genealogy-archives.jpg',
    alt: 'Livros históricos e processos antigos de inventários e testamentos para pesquisa genealógica no Brasil',
  },
  'parede-com-trinca-ou-rachadura-qual-e-cosmetica-e-qual-e-sinal-de': {
    src: '/images/covers/repair-tools-home.jpg',
    alt: 'Ferramentas básicas de inspeção e reparo para avaliar fissuras, trincas e rachaduras em paredes',
  },
  'meliponario-urbano-regras-bom-convivio-com-vizinhos-e-voo-das-abelhas': {
    src: '/images/covers/bees-stingless-hive.jpg',
    alt: 'Caixa racional de abelhas sem ferrão instalada em jardim urbano com manejo seguro e harmonioso',
  },
  'nobreak-ups-para-homelab-como-dimensionar-e-desligar-com-seguranca': {
    src: '/images/covers/homelab-minipc-vs-desktop.jpg',
    alt: 'Bancada de homelab com medição de energia para dimensionar nobreak UPS e desligamento automático',
  },
  'cameras-locais-com-gravacao-em-nas-privacidade-dentro-de-casa': {
    src: '/images/covers/smarthome-zigbee-sensors.jpg',
    alt: 'Automação residencial local sem nuvem integrando câmeras IP locais gravando no NAS doméstico',
  },
  'criancas-online-controles-parentais-que-respeitam-e-funcionam': {
    src: '/images/covers/security-scam-privacy.jpg',
    alt: 'Smartphone configurado com controles parentais nativos e filtro familiar para crianças online',
  },
  'registros-militares-alistamento-reservista-e-arquivos-do-exercito': {
    src: '/images/covers/genealogy-grandparents-interview.jpg',
    alt: 'Caderno de pesquisa familiar para localizar registros militares, reservista e arquivos do Exército',
  },
  'piso-estufado-taco-solto-e-ceramica-oca-causas-e-reparos-possiveis': {
    src: '/images/covers/repair-tools-home.jpg',
    alt: 'Bancada de ferramentas básicas de manutenção residencial para reparar piso estufado e taco solto',
  },
  'legislacao-e-cadastro-de-meliponario-o-que-a-lei-pede-no-seu-estado': {
    src: '/images/covers/bees-species-comparison.jpg',
    alt: 'Abelhas nativas sem ferrão criadas legalmente conforme a Resolução CONAMA 496 e normas estaduais',
  },
  'containers-ou-maquinas-virtuais-como-decidir-em-cada-projeto': {
    src: '/images/covers/homelab-media-photos.jpg',
    alt: 'Servidor doméstico executando containers Docker e máquinas virtuais organizadas no homelab',
  },
  'automacao-do-portao-e-da-garagem-com-confirmacao-de-estado-aberto': {
    src: '/images/covers/smarthome-protocols-mesh.jpg',
    alt: 'Automação local de portão e garagem com relé de contato seco e sensor magnético de estado',
  },
  'idosos-e-golpes-digitais-conversa-combinados-e-travas-no-banco': {
    src: '/images/covers/security-passwords-2fa.jpg',
    alt: 'Proteção prática contra golpes digitais para idosos com limites bancários e combinados em família',
  },
  'jornais-antigos-nascimentos-casamentos-obituarios-e-notas-sociais': {
    src: '/images/covers/genealogy-archives.jpg',
    alt: 'Acervo histórico e jornais antigos digitalizados para busca de obituários, casamentos e notas sociais',
  },
  'trocar-resistencia-lampada-interruptor-e-tomada-com-seguranca-total': {
    src: '/images/covers/repair-electrical.jpg',
    alt: 'Ferramentas isoladas e multímetro para trocar resistência, lâmpada, interruptor e tomada com segurança',
  },
  'inverno-e-seca-manejo-sazonal-para-a-colonia-nao-enfraquecer': {
    src: '/images/covers/bees-rational-hive-box.jpg',
    alt: 'Caixa racional bem vedada preparada para o manejo sazonal de abelhas nativas no inverno e na seca',
  },
  'acesso-remoto-seguro-ao-homelab-vpn-tailscale-e-o-que-evitar-expor': {
    src: '/images/covers/homelab-server.jpg',
    alt: 'Servidor doméstico cabeado acessado com segurança fora de casa por VPN WireGuard e Tailscale sem portas abertas',
  },
  'modo-ferias-simule-presenca-com-luzes-sons-e-rotinas-variaveis': {
    src: '/images/covers/smarthome-protocols-mesh.jpg',
    alt: 'Iluminação e automação local sem nuvem simulando presença realista durante viagens no modo férias',
  },
  'redes-sociais-sem-oversharing-localizacao-rotina-e-fotos-de-criancas': {
    src: '/images/covers/security-scam-privacy.jpg',
    alt: 'Proteção prática de privacidade em redes sociais evitando exposição de localização, rotina e fotos de crianças',
  },
  'mapas-antigos-e-divisao-de-municipios-quando-a-cidade-some-do-mapa': {
    src: '/images/covers/genealogy-archives.jpg',
    alt: 'Acervo documental e mapas antigos para rastrear divisão de municípios, distritos e cartórios na genealogia',
  },
  'quadro-de-luz-organizado-etiquete-disjuntores-e-entenda-o-dr-e-o-dps': {
    src: '/images/covers/repair-electrical.jpg',
    alt: 'Ferramentas isoladas e organização segura do quadro de luz identificando disjuntores, DR e DPS',
  },
  'rainha-princesas-e-realeiras-leitura-dos-sinais-dentro-da-caixa': {
    src: '/images/covers/bees-species-comparison.jpg',
    alt: 'Abelhas nativas sem ferrão em manejo racional mostrando sinais de rainha, princesas e realeiras nos discos de cria',
  },
  'home-assistant-server-em-mini-pc-instalacao-local-do-zero': {
    src: '/images/covers/homelab-minipc-vs-desktop.jpg',
    alt: 'Mini PC compacto dedicado rodando Home Assistant OS localmente com SSD e cabo Ethernet',
  },
  'rotina-de-bom-dia-e-boa-noite-100-local-sem-assistente-de-voz-na-nuvem': {
    src: '/images/covers/smarthome-zigbee-sensors.jpg',
    alt: 'Botão sem fio Zigbee e sensores locais para rotinas de bom dia e boa noite sem assistente de voz na nuvem',
  },
  'rastreadores-e-airtag-usados-contra-voce-como-detectar-no-android-e': {
    src: '/images/covers/security-2fa-keys.jpg',
    alt: 'Proteção prática de privacidade e detecção de rastreadores Bluetooth desconhecidos e AirTag no Android e iPhone',
  },
  'dna-genealogico-o-que-o-teste-mostra-o-que-nao-mostra-e-privacidade': {
    src: '/images/covers/genealogy-family-tree.jpg',
    alt: 'Pesquisa familiar combinando árvore genealógica documental com limites e privacidade do teste de DNA',
  },
  'ferramentas-basicas-para-casa-kit-enxuto-de-15-itens-que-resolve': {
    src: '/images/covers/repair-tools-home.jpg',
    alt: 'Bancada organizada com kit enxuto de 15 ferramentas básicas essenciais para manutenção residencial',
  },
  'enxameacao-e-captura-com-caixa-isca-epoca-isca-e-etica-na-captura': {
    src: '/images/covers/bees-stingless-hive.jpg',
    alt: 'Manejo ecológico e captura ética de abelhas nativas sem ferrão com ninho-isca e caixa racional',
  },
  'monitoramento-do-homelab-temperatura-disco-e-alertas-antes-da-falha': {
    src: '/images/covers/homelab-nas-raid.jpg',
    alt: 'Monitoramento preventivo de discos S.M.A.R.T., temperatura e alertas no homelab com Scrutiny, Beszel e Uptime Kuma',
  },
  'controle-por-voz-local-no-home-assistant-o-que-ja-funciona-em': {
    src: '/images/covers/smarthome-ha-setup.jpg',
    alt: 'Hardware local executando controle por voz em português no Home Assistant Assist com Whisper e Piper sem nuvem',
  },
  'bluetooth-qr-code-e-carregador-publico-riscos-reais-e-mitos-comuns': {
    src: '/images/covers/security-scam-privacy.jpg',
    alt: 'Segurança prática fora de casa distinguindo riscos reais de QR Code falso, carregador USB público e Bluetooth',
  },
  'primagem-e-casamento-entre-parentes-entendendo-registros-antigos': {
    src: '/images/covers/genealogy-archives.jpg',
    alt: 'Livros paroquiais e processos de dispensa matrimonial para entender primagem e casamento entre parentes na genealogia',
  },
  'manutencao-preventiva-por-estacao-calendario-anual-da-casa-em-uma': {
    src: '/images/covers/repair-plumbing.jpg',
    alt: 'Ferramentas e inspeção preventiva sazonal no calendário anual de manutenção residencial',
  },
  'revisao-interna-da-colonia-com-que-frequencia-abrir-e-o-que-observar': {
    src: '/images/covers/bees-rational-hive-box.jpg',
    alt: 'Revisão interna rápida de colônia de abelhas sem ferrão observando postura, potes e sanidade sem estressar o enxame',
  },
  'smart-do-disco-rigido-os-sinais-de-que-o-hd-vai-morrer': {
    src: '/images/covers/homelab-media-photos.jpg',
    alt: 'Diagnóstico S.M.A.R.T. de disco rígido e SSD no homelab para identificar sinais precoces de falha do HD',
  },
  'dashboard-da-casa-no-tablet-painel-simples-para-a-familia-inteira-usar': {
    src: '/images/covers/smarthome-protocols-mesh.jpg',
    alt: 'Painel simples do Home Assistant em tablet de parede para a família controlar luzes, cenas e sensores localmente',
  },
  'casa-conectada-segura-senhas-padrao-atualizacoes-e-rede-de-visitas': {
    src: '/images/covers/security-passwords-2fa.jpg',
    alt: 'Segurança de rede doméstica e casa conectada trocando senhas padrão, atualizando roteador e isolando rede de visitas',
  },
  'filhos-naturais-expostos-e-adocoes-em-registros-antigos-leitura': {
    src: '/images/covers/genealogy-grandparents-interview.jpg',
    alt: 'Pesquisa genealógica sensível sobre filhos naturais, expostos e adoções em registros paroquiais e civis antigos',
  },
  'geladeira-ar-condicionado-e-coifa-limpeza-que-reduz-consumo-e-quebra': {
    src: '/images/covers/repair-tools-home.jpg',
    alt: 'Limpeza preventiva residencial de geladeira, ar-condicionado e coifa para economizar energia e evitar quebras',
  },
  'umidade-mofo-e-condensacao-na-caixa-ventilacao-e-localizacao-certas': {
    src: '/images/covers/bees-honey-flowers.jpg',
    alt: 'Proteção contra umidade, mofo e condensação na caixa racional de abelhas sem ferrão com abrigo e ventilação corretos',
  },
  'zfs-para-iniciantes-snapshots-scrub-e-por-que-ele-protege-dados': {
    src: '/images/covers/homelab-nas-raid.jpg',
    alt: 'Servidor NAS doméstico com OpenZFS, snapshots automáticos e scrub mensal protegendo arquivos contra corrupção silenciosa',
  },
  'automacoes-que-sobrevivem-a-queda-de-energia-o-que-religar-e-em-que': {
    src: '/images/covers/smarthome-ha-setup.jpg',
    alt: 'Central Home Assistant e dispositivos locais configurados para sobreviver a quedas de energia sem acender luzes de madrugada',
  },
  'trabalho-remoto-seguro-em-casa-vpn-da-empresa-wi-fi-e-tela-bloqueada': {
    src: '/images/covers/security-2fa-keys.jpg',
    alt: 'Proteção prática para trabalho remoto em casa com VPN corporativa, Wi-Fi isolado e bloqueio rápido de tela',
  },
  'como-citar-fontes-na-genealogia-para-outra-pessoa-conseguir-conferir': {
    src: '/images/covers/genealogy-archives.jpg',
    alt: 'Registros históricos e método prático para citar fontes genealógicas de forma verificável e completa',
  },
  'fechadura-emperrando-e-chave-dura-lubrificacao-certa-e-troca-de': {
    src: '/images/covers/repair-tools-home.jpg',
    alt: 'Ferramentas básicas para lubrificar fechadura emperrando com grafite seco e trocar cilindro com segurança',
  },
  'troca-de-caixa-velha-ou-danificada-sem-estressar-a-colonia': {
    src: '/images/covers/bees-rational-hive-box.jpg',
    alt: 'Manejo cuidadoso de troca de caixa velha para caixa racional nova preservando discos de cria e rainha',
  },
  'unraid-truenas-ou-openmediavault-comparativo-honesto-para-nas-caseiro': {
    src: '/images/covers/homelab-server.jpg',
    alt: 'Comparativo prático entre Unraid, TrueNAS SCALE e OpenMediaVault para servidor NAS caseiro no homelab',
  },
  'backup-do-home-assistant-restaure-toda-a-automacao-em-um-pc-novo': {
    src: '/images/covers/smarthome-zigbee-sensors.jpg',
    alt: 'Backup automático criptografado do Home Assistant e migração limpa de automações e Zigbee para um PC novo',
  },
  'documentos-no-celular-rg-cnh-e-exames-com-copia-segura-e-criptografada': {
    src: '/images/covers/security-passwords-2fa.jpg',
    alt: 'Guarda segura e criptografada de RG, CNH digital e exames médicos no celular longe da galeria aberta',
  },
  'parei-em-um-ancestral-9-estrategias-para-furar-o-bloqueio-genealogico': {
    src: '/images/covers/genealogy-family-tree.jpg',
    alt: 'Caderno e documentos familiares aplicando 9 estratégias práticas para superar bloqueios genealógicos',
  },
  'janela-que-nao-fecha-ou-deixa-vento-entrar-vedacao-e-ajuste-de': {
    src: '/images/covers/repair-sink-siphon.jpg',
    alt: 'Ajuste de trilho, trincos e aplicação de fita veda-fresta EPDM para janelas que travam ou deixam entrar vento',
  },
  'meliponicultura-com-criancas-e-escolas-observacao-segura-e-educativa': {
    src: '/images/covers/bees-stingless-hive.jpg',
    alt: 'Observação educativa e segura de abelhas nativas sem ferrão com crianças e escolas em jardim polinizador',
  },
  'raspberry-pi-como-servidor-o-que-ele-aguenta-e-o-que-ele-nao-aguenta': {
    src: '/images/covers/homelab-minipc-vs-desktop.jpg',
    alt: 'Raspberry Pi e mini PC doméstico comparados para rodar serviços leves 24/7 no homelab com baixo consumo',
  },
  'atualizar-o-home-assistant-sem-medo-backup-changelog-e-janela-de': {
    src: '/images/covers/smarthome-ha-setup.jpg',
    alt: 'Rotina segura de atualização do Home Assistant com backup externo, leitura de changelog e snapshot de VM',
  },
  'como-criar-uma-senha-forte-que-voce-realmente-consegue-lembrar': {
    src: '/images/covers/security-2fa-keys.jpg',
    alt: 'Criação de frase-senha forte e memorizável combinada com gerenciador de senhas e autenticação em duas etapas',
  },
  'monte-um-livro-da-familia-simples-texto-fotos-e-arvore-para-imprimir': {
    src: '/images/covers/genealogy-archives.jpg',
    alt: 'Livro impresso da família organizado com retratos antigos legendados, histórias e árvore genealógica',
  },
  'montar-e-desmontar-moveis-sem-espanar-parafuso-nem-rachar-a-madeira': {
    src: '/images/covers/repair-tools-home.jpg',
    alt: 'Parafusadeira com ajuste de torque, ponteiras PH2 e ferramentas básicas para montar e desmontar móveis sem danos',
  },
  'polinizacao-na-horta-e-no-pomar-abelhas-nativas-trabalhando-por-voce': {
    src: '/images/covers/bees-honey-flowers.jpg',
    alt: 'Abelhas nativas sem ferrão polinizando flores de horta e pomar doméstico com pasto contínuo seguro',
  },
  'como-montar-um-homelab-silencioso-para-apartamento-pequeno': {
    src: '/images/covers/homelab-server.jpg',
    alt: 'Mini PC compacto, SSD e switch sem ventoinha organizados para montar um homelab silencioso em apartamento pequeno',
  },
  'zigbee-com-repetidores-mapa-da-rede-sinal-fraco-e-dispositivos-que': {
    src: '/images/covers/smarthome-protocols-mesh.jpg',
    alt: 'Rede malha Zigbee distribuída com repetidores na tomada, extensor USB e bom LQI para automação residencial local',
  },
  'chaves-de-seguranca-fisicas-yubikey-e-similares-para-quem-vale-a-pena': {
    src: '/images/covers/security-2fa-keys.jpg',
    alt: 'Par de chaves de segurança físicas FIDO2 USB-C e NFC para proteção antiphishing de contas principais',
  },
  'linha-do-tempo-do-ancestral-cruze-datas-e-descubra-erros-na-arvore': {
    src: '/images/covers/genealogy-family-tree.jpg',
    alt: 'Planilha cronológica de linha do tempo genealógica cruzando datas, idades e certidões para corrigir erros na árvore',
  },
  'remover-manchas-e-riscos-de-parede-piso-e-bancada-sem-piorar-o-estrago': {
    src: '/images/covers/repair-tools-home.jpg',
    alt: 'Produtos neutros e cuidados técnicos para remover manchas e riscos de parede, porcelanato e bancadas sem estragar o acabamento',
  },
  'registrar-o-meliponario-em-fotos-e-ficha-historico-de-cada-colonia': {
    src: '/images/covers/bees-rational-hive-box.jpg',
    alt: 'Caixas racionais identificadas com códigos e ficha de manejo para acompanhar o histórico de cada colônia no meliponário',
  },
  'organizando-cabos-rack-caseiro-e-etiquetas-homelab-que-da-para-manter': {
    src: '/images/covers/homelab-nas-raid.jpg',
    alt: 'Rack caseiro organizado com patch cords curtos, velcros reutilizáveis e etiquetas claras nas pontas e fontes do homelab',
  },
  'matter-sobre-thread-na-pratica-promessas-limites-e-quando-esperar': {
    src: '/images/covers/smarthome-zigbee-sensors.jpg',
    alt: 'Automação local combinando Matter sobre Thread e Zigbee no Home Assistant com Border Router dedicado',
  },
  'limpeza-digital-de-fim-de-ano-contas-antigas-apps-e-permissoes': {
    src: '/images/covers/security-scam-privacy.jpg',
    alt: 'Smartphone e checklist de limpeza digital revisando permissões, apps antigos, sessões conectadas e contas esquecidas',
  },
  'erros-mais-comuns-ao-copiar-arvores-prontas-da-internet': {
    src: '/images/covers/genealogy-grandparents-interview.jpg',
    alt: 'Verificação documental de registros históricos para evitar erros e homônimos ao consultar árvores genealógicas online',
  },
  'pequenos-reparos-em-drywall-furo-de-bucha-batida-de-porta-e-remendo': {
    src: '/images/covers/repair-sink-siphon.jpg',
    alt: 'Espátula, massa pronta e placa de gesso acartonado para reparar furo de bucha e batida de porta em parede drywall',
  },
  'erros-de-iniciante-que-matam-colonias-e-como-corrigir-a-tempo': {
    src: '/images/covers/bees-stingless-hive.jpg',
    alt: 'Manejo preventivo de abelhas nativas sem ferrão evitando forídeos, excesso de abertura e erros comuns do primeiro ano',
  },
  'atualizar-o-homelab-sem-quebrar-tudo-rotina-snapshot-e-rollback': {
    src: '/images/covers/homelab-media-photos.jpg',
    alt: 'Servidor homelab com rotina mensal de atualização segura usando pinning Docker, snapshots Proxmox/ZFS e rollback',
  },
  'esphome-para-iniciantes-faca-seu-proprio-sensor-com-esp32': {
    src: '/images/covers/smarthome-ha-setup.jpg',
    alt: 'Placa ESP32 com ESPHome criando sensor local de temperatura, umidade e Bluetooth Proxy integrado ao Home Assistant',
  },
  'extensoes-do-navegador-as-uteis-as-espias-e-como-auditar-as-suas': {
    src: '/images/covers/security-passwords-2fa.jpg',
    alt: 'Auditoria de extensões do navegador mantendo apenas gerenciador de senhas e bloqueador confiável com permissões restritas',
  },
  'genealogia-para-criancas-envolva-os-netos-sem-transformar-em-aula': {
    src: '/images/covers/genealogy-family-tree.jpg',
    alt: 'Atividades práticas e lúdicas de genealogia para envolver crianças e netos na história da família com fotos e mapas',
  },
  'trocar-flexivel-engate-e-valvula-da-pia-antes-que-virem-vazamento': {
    src: '/images/covers/repair-plumbing.jpg',
    alt: 'Troca preventiva de flexível em malha de aço inox 304, engate e válvula de pia antes que causem vazamento',
  },
  'comprar-mel-de-abelha-nativa-como-reconhecer-origem-e-qualidade': {
    src: '/images/covers/bees-honey-flowers.jpg',
    alt: 'Vidro de mel de abelha nativa sem ferrão com origem rastreável, espécie identificada e conservação correta',
  },
  'servidor-de-arquivos-para-a-familia-pastas-permissoes-e-cotas-simples': {
    src: '/images/covers/homelab-nas-raid.jpg',
    alt: 'Servidor NAS familiar organizado com pastas individuais, permissões por grupo, lixeira de rede e cotas simples',
  },
  'sensor-de-qualidade-do-ar-em-casa-co2-umidade-e-quando-ventilar': {
    src: '/images/covers/smarthome-zigbee-sensors.jpg',
    alt: 'Sensor local de CO2 NDIR e umidade integrado ao Home Assistant indicando a hora certa de ventilar o cômodo',
  },
  'cookies-rastreamento-e-modo-anonimo-o-que-cada-um-realmente-esconde': {
    src: '/images/covers/security-scam-privacy.jpg',
    alt: 'Configurações de privacidade do navegador bloqueando cookies de terceiros, rastreadores e fingerprinting',
  },
  'preservar-cartas-cadernos-e-receitas-o-acervo-que-nao-esta-em-cartorio': {
    src: '/images/covers/genealogy-archives.jpg',
    alt: 'Cartas antigas, cadernos de receitas e envelopes preservados em papel livre de ácido e digitalizados com cuidado',
  },
  'pressao-da-agua-fraca-ou-forte-demais-arejador-registro-e-redutor': {
    src: '/images/covers/repair-sink-siphon.jpg',
    alt: 'Arejador de torneira, registro de gaveta e válvula redutora de pressão para equilibrar a pressão da água em casa',
  },
  'multiplicar-o-meliponario-aos-poucos-plano-de-crescimento-em-1-ano': {
    src: '/images/covers/bees-species-comparison.jpg',
    alt: 'Planejamento anual de crescimento sustentável do meliponário com divisões cruzadas na primavera e pasto floral contínuo',
  },
  'paperless-ngx-digitalize-e-encontre-qualquer-documento-em-segundos': {
    src: '/images/covers/homelab-server.jpg',
    alt: 'Servidor caseiro rodando Paperless-ngx em Docker com OCR em português para organizar notas fiscais, exames e contratos',
  },
  'automacao-para-idosos-luz-noturna-lembretes-e-botao-de-ajuda-local': {
    src: '/images/covers/smarthome-protocols-mesh.jpg',
    alt: 'Automação residencial local para idosos com luz noturna automática antiqueda e botão físico Zigbee de ajuda',
  },
  'vpn-quando-protege-quando-e-so-propaganda-e-como-escolher': {
    src: '/images/covers/security-2fa-keys.jpg',
    alt: 'Conexão criptografada via VPN WireGuard auditada protegendo tráfego em Wi-Fi público e acesso remoto seguro',
  },
  'nomes-de-rua-fazendas-e-sitios-da-familia-patrimonio-que-vira-pista': {
    src: '/images/covers/genealogy-family-tree.jpg',
    alt: 'Mapas antigos, registros de imóveis e nomes de fazendas e ruas usados como pistas na pesquisa genealógica brasileira',
  },
  'barulhos-da-casa-estalo-zumbido-e-batida-em-cano-o-que-cada-um-indica': {
    src: '/images/covers/repair-electrical.jpg',
    alt: 'Diagnóstico doméstico seguro de estalos térmicos, golpe de aríete hidráulico e zumbido elétrico em tomadas e quadro de luz',
  },
  'abelhas-nativas-e-agrotoxicos-como-reduzir-riscos-no-seu-entorno': {
    src: '/images/covers/bees-stingless-hive.jpg',
    alt: 'Proteção do meliponário contra agrotóxicos, venenos de jardim e fumacê com barreira viva e pasto floral limpo',
  },
  'como-organizar-e-proteger-evidencias-digitais-de-aprendizagem-e-desenvolvimento-profissional': {
    src: '/images/covers/security-passwords-2fa.jpg',
    alt: 'Organização de certificados, portfólio e evidências digitais de aprendizagem com nomenclatura clara e backup seguro',
  },
  'adguard-home-ou-pi-hole-qual-bloqueador-de-rede-escolher': {
    src: '/images/covers/homelab-server.jpg',
    alt: 'Mini servidor homelab cabeado comparando AdGuard Home e Pi-hole v6 como bloqueadores DNS da rede doméstica',
  },
  'casa-alugada-automacao-sem-furar-parede-e-sem-perder-o-caucao': {
    src: '/images/covers/smarthome-zigbee-sensors.jpg',
    alt: 'Sensores Zigbee com fita removível, tomadas inteligentes e automação local reversível para imóveis alugados',
  },
  'backup-de-fotos-da-familia-a-prova-de-ransomware-e-de-celular-quebrado': {
    src: '/images/covers/homelab-nas-raid.jpg',
    alt: 'Backup de fotos da família na regra 3-2-1 com HD externo offline imune a ransomware e servidor doméstico local',
  },
  'pesquisa-em-outro-pais-sem-viajar-arquivos-digitais-e-correspondencia': {
    src: '/images/covers/genealogy-archives.jpg',
    alt: 'Pesquisa genealógica em arquivos digitais oficiais de Portugal, Itália e Espanha sem precisar viajar',
  },
  'seguranca-em-altura-e-escada-reparos-no-telhado-e-na-calha-sem': {
    src: '/images/covers/repair-tools-home.jpg',
    alt: 'Segurança em escada doméstica na regra 4:1 e cuidados preventivos para limpeza de calhas e inspeção de telhado',
  },
  'especies-regionais-ameacadas-criacao-conservacionista-com': {
    src: '/images/covers/bees-rational-hive-box.jpg',
    alt: 'Abelhas nativas sem ferrão em manejo conservacionista legalizado dentro da área natural de ocorrência',
  },
  'firewall-em-casa-com-opnsense-primeiro-passo-alem-do-roteador-da': {
    src: '/images/covers/homelab-minipc-vs-desktop.jpg',
    alt: 'Mini PC compacto com portas Intel rodando firewall OPNsense além do roteador da operadora',
  },
  'iluminacao-circadiana-em-casa-luz-que-acompanha-o-horario-do-dia': {
    src: '/images/covers/smarthome-protocols-mesh.jpg',
    alt: 'Iluminação circadiana local ajustando brilho e temperatura de cor das lâmpadas inteligentes ao longo do dia',
  },
  'criptografia-de-disco-no-notebook-bitlocker-filevault-e-luks-sem-drama': {
    src: '/images/covers/security-2fa-keys.jpg',
    alt: 'Notebook protegido por criptografia completa de disco com BitLocker, FileVault ou LUKS e chave de recuperação segura',
  },
  'quanto-custa-pesquisar-genealogia-o-que-e-gratis-e-o-que-vale-pagar': {
    src: '/images/covers/genealogy-family-tree.jpg',
    alt: 'Planejamento de custos na pesquisa genealógica combinando arquivos gratuitos, certidões civis e registros da família',
  },
  'calha-entupida-e-transbordando-limpeza-caimento-e-tela-protetora': {
    src: '/images/covers/repair-plumbing.jpg',
    alt: 'Limpeza preventiva de calha entupida, ajuste de caimento e proteção de bocal contra transbordamento na chuva',
  },
  'cera-entrada-da-colonia-e-voo-sinais-externos-de-saude-sem-abrir-a': {
    src: '/images/covers/bees-species-comparison.jpg',
    alt: 'Entrada de cera e geoprópolis com abelhas sem ferrão guardas e campeiras retornando com pólen',
  },
  'vlans-em-casa-sem-complicar-separar-iot-visitas-e-computadores': {
    src: '/images/covers/homelab-server.jpg',
    alt: 'Rede doméstica segmentada em 3 VLANs separando dispositivos IoT, visitantes e computadores no firewall',
  },
  'integrar-tv-som-e-projetor-em-uma-cena-de-cinema-sem-nuvem': {
    src: '/images/covers/smarthome-ha-setup.jpg',
    alt: 'Automação local no Home Assistant integrando TV, receiver, projetor, cortina e luzes em uma cena Modo Cinema',
  },
  'perdeu-acesso-a-conta-recuperacao-sem-cair-no-golpe-do-suporte': {
    src: '/images/covers/security-scam-privacy.jpg',
    alt: 'Recuperação segura de contas digitais pelos canais oficiais evitando golpes de falso suporte pago',
  },
  'software-de-genealogia-gedcom-backup-e-por-que-nao-depender-de-um': {
    src: '/images/covers/genealogy-grandparents-interview.jpg',
    alt: 'Preservação da árvore genealógica offline com software local, exportação GEDCOM UTF-8 e backup seguro de mídias',
  },
  'pintar-azulejo-porta-e-grade-tinta-certa-e-preparo-para-nao-descascar': {
    src: '/images/covers/repair-tools-home.jpg',
    alt: 'Preparo de superfície, fundo adequado e tintas específicas para pintar azulejo, porta de madeira e grade sem descascar',
  },
  'ferramentas-do-meliponicultor-kit-basico-formao-fumigador-sem-fumaca': {
    src: '/images/covers/bees-stingless-hive.jpg',
    alt: 'Kit básico e higiênico de ferramentas para meliponicultura com formão de inox, fita crepe e utensílios sem fumaça',
  },
  'homelab-para-estudar-ti-laboratorio-de-redes-e-linux-sem-pagar-nuvem': {
    src: '/images/covers/homelab-minipc-vs-desktop.jpg',
    alt: 'Mini PC silencioso rodando Proxmox VE como laboratório de Linux, redes e Docker para estudar TI sem nuvem',
  },
  'geladeira-maquina-de-lavar-e-fim-de-ciclo-alertas-uteis-com-tomada': {
    src: '/images/covers/smarthome-zigbee-sensors.jpg',
    alt: 'Tomada inteligente medidora de Watts monitorando fim de ciclo da máquina de lavar e consumo da geladeira',
  },
  'verificacao-em-marketplaces-e-bancos-nunca-digite-o-codigo-que-chegou': {
    src: '/images/covers/security-passwords-2fa.jpg',
    alt: 'Proteção contra golpes de código SMS e falsas centrais de bancos e marketplaces com verificação em duas etapas',
  },
  'reencontro-de-familia-como-organizar-um-encontro-a-partir-da-pesquisa': {
    src: '/images/covers/genealogy-family-tree.jpg',
    alt: 'Organização de reencontro de família a partir da árvore genealógica com fotos antigas e painel impresso',
  },
  'cola-fita-e-massa-para-cada-material-guia-rapido-de-fixacao-sem-furo': {
    src: '/images/covers/repair-tools-home.jpg',
    alt: 'Seleção de fitas dupla face, adesivos polímero MS, cola epóxi e massas para fixação doméstica sem furadeira',
  },
  'meliponario-em-sitio-chacara-e-quintal-pequeno-adapte-o-projeto-ao': {
    src: '/images/covers/bees-rational-hive-box.jpg',
    alt: 'Projeto adaptado de meliponário de abelhas sem ferrão para quintal urbano, chácara ou sítio com sombra e pasto floral',
  },
  'recuperando-arquivos-apagados-do-nas-lixeira-snapshot-e-versionamento': {
    src: '/images/covers/homelab-nas-raid.jpg',
    alt: 'Servidor NAS doméstico com Lixeira SMB, snapshots ZFS somente leitura e versionamento para recuperar arquivos apagados',
  },
  'termostato-e-ventilador-por-temperatura-conforto-sem-ar-ligado-o-dia': {
    src: '/images/covers/smarthome-protocols-mesh.jpg',
    alt: 'Termostato local no Home Assistant coordenando ventilador e ar-condicionado por temperatura, umidade e presença',
  },
  'deepfake-de-voz-e-video-combine-uma-palavra-codigo-com-sua-familia': {
    src: '/images/covers/security-scam-privacy.jpg',
    alt: 'Proteção familiar contra golpes de deepfake de voz e vídeo com palavra-código secreta e retorno de chamada',
  },
  'historias-de-migracao-interna-retirantes-garimpo-ferrovias-e': {
    src: '/images/covers/genealogy-archives.jpg',
    alt: 'Registros históricos, mapas de ferrovias e documentos de migração interna de famílias brasileiras',
  },
  'quando-nao-fazer-voce-mesmo-gas-quadro-eletrico-estrutura-e-telhado': {
    src: '/images/covers/repair-electrical.jpg',
    alt: 'Limites de segurança no reparo doméstico para gás encanado, quadro elétrico, paredes estruturais e telhados altos',
  },
  'parcerias-com-vizinhos-e-produtores-polinizacao-e-troca-de-enxames': {
    src: '/images/covers/bees-honey-flowers.jpg',
    alt: 'Parcerias de polinização com vizinhos e produtores orgânicos e troca genética sustentável de abelhas sem ferrão',
  },
  'foto-e-video-da-familia-no-nas-fluxo-de-backup-automatico-do-celular': {
    src: '/images/covers/homelab-media-photos.jpg',
    alt: 'Backup automático de fotos e vídeos do celular Android e iPhone direto para o NAS doméstico com Immich',
  },
  'automacao-do-escritorio-em-casa-luz-presenca-e-foco-sem-distracoes': {
    src: '/images/covers/smarthome-ha-setup.jpg',
    alt: 'Automação local de escritório em casa com sensor mmWave, luz de trabalho e botão físico de foco no Home Assistant',
  },
  'seguranca-em-viagens-chip-roaming-hotel-e-documentos-na-nuvem': {
    src: '/images/covers/security-2fa-keys.jpg',
    alt: 'Preparação digital segura para viagens com eSIM, 2FA por aplicativo, VPN confiável e documentos criptografados',
  },
  'registros-escolares-eleitorais-e-trabalhistas-como-fontes-esquecidas': {
    src: '/images/covers/genealogy-grandparents-interview.jpg',
    alt: 'Pesquisa genealógica em registros escolares antigos, listas eleitorais e Carteiras de Trabalho CTPS históricas',
  },
  'orcamento-de-reparo-como-comparar-propostas-e-fugir-do-preco-fechado': {
    src: '/images/covers/repair-tools-home.jpg',
    alt: 'Comparação criteriosa de orçamentos de reparos residenciais com escopo escrito, materiais e garantia legal',
  },
  'custo-real-do-primeiro-ano-de-meliponicultura-item-por-item': {
    src: '/images/covers/bees-stingless-hive.jpg',
    alt: 'Planejamento financeiro realista do primeiro ano de meliponicultura com caixas racionais, matrizes e kit básico',
  },
  'como-testar-seu-backup-restauracao-simulada-antes-de-precisar-de': {
    src: '/images/covers/homelab-nas-raid.jpg',
    alt: 'Servidor NAS e armazenamento local preparados para testes trimestrais de restauração simulada de backup',
  },
  'erros-que-fazem-a-automacao-falhar-com-visitas-em-casa-e-como-evitar': {
    src: '/images/covers/smarthome-ha-setup.jpg',
    alt: 'Automação residencial local com Modo Visitas e interruptores físicos intuitivos para receber hóspedes',
  },
  'conta-de-streaming-jogos-e-redes-sociais-roubo-resale-e-recuperacao': {
    src: '/images/covers/security-passwords-2fa.jpg',
    alt: 'Proteção de contas de streaming, jogos e redes sociais com senhas únicas e autenticação em duas etapas',
  },
  'decifrar-caligrafia-antiga-paleografia-pratica-para-iniciantes': {
    src: '/images/covers/genealogy-archives.jpg',
    alt: 'Livros manuscritos antigos de cartórios e paróquias para prática de paleografia genealógica',
  },
  'guarde-manuais-notas-e-garantias-dossie-da-casa-que-valoriza-o-imovel': {
    src: '/images/covers/repair-tools-home.jpg',
    alt: 'Organização de manuais, notas fiscais, garantias e histórico de manutenção no dossiê da casa',
  },
  'do-hobby-a-renda-mel-enxames-e-turismo-rural-com-regras-e-limites': {
    src: '/images/covers/bees-honey-flowers.jpg',
    alt: 'Produção responsável de mel, divisões e turismo rural na meliponicultura dentro das normas ambientais e sanitárias',
  },
  'plex-ou-jellyfin-ou-emby-qual-servidor-de-midia-combina-com-sua-casa': {
    src: '/images/covers/homelab-media-photos.jpg',
    alt: 'Comparativo prático entre Jellyfin, Plex e Emby rodando em servidor de mídia doméstico no homelab',
  },
  'nomear-dispositivos-e-comodos-do-jeito-certo-desde-o-primeiro-dia': {
    src: '/images/covers/smarthome-zigbee-sensors.jpg',
    alt: 'Organização de dispositivos, cômodos e entity_id padronizados no Home Assistant e Zigbee2MQTT',
  },
  'como-apagar-de-verdade-um-celular-notebook-ou-hd-antes-de-vender': {
    src: '/images/covers/security-scam-privacy.jpg',
    alt: 'Apagamento seguro de celular, notebook, SSD e HD externo antes de vender ou doar o equipamento',
  },
  'datas-que-nao-batem-idade-errada-em-censo-certidao-tardia-e-batismo': {
    src: '/images/covers/genealogy-family-tree.jpg',
    alt: 'Análise de divergências de datas e idades entre batismo, censo, certidão tardia e óbito na genealogia',
  },
  'reparo-em-imovel-alugado-o-que-e-do-inquilino-o-que-e-do-proprietario': {
    src: '/images/covers/repair-sink-siphon.jpg',
    alt: 'Divisão de responsabilidades de reparos em imóvel alugado entre inquilino e proprietário conforme a Lei do Inquilinato',
  },
  'calendario-anual-do-meliponario-manejo-mes-a-mes-para-sua-regiao': {
    src: '/images/covers/bees-rational-hive-box.jpg',
    alt: 'Calendário anual do meliponário com manejo sazonal de floradas, divisões, colheita e entressafra por região',
  },
  'servidor-minecraft-e-de-jogos-em-casa-hospede-para-amigos-com': {
    src: '/images/covers/homelab-server.jpg',
    alt: 'Servidor doméstico de Minecraft e jogos rodando em Docker com whitelist e acesso seguro via VPN para amigos',
  },
  'automacoes-por-presenca-a-casa-sabe-quem-chegou-sem-rastrear-ninguem': {
    src: '/images/covers/smarthome-protocols-mesh.jpg',
    alt: 'Detecção de presença local no Home Assistant usando Wi-Fi, Bluetooth BLE e fechadura sem rastreamento GPS',
  },
  'privacidade-nas-fotos-localizacao-embutida-exif-que-voce-compartilha': {
    src: '/images/covers/security-scam-privacy.jpg',
    alt: 'Proteção de privacidade em fotos removendo metadados EXIF e coordenadas GPS antes de compartilhar',
  },
  'validar-uma-lenda-de-familia-indio-nobre-ou-fugitivo-va-as-fontes': {
    src: '/images/covers/genealogy-grandparents-interview.jpg',
    alt: 'Investigação genealógica confrontando tradições orais de família com certidões, arquivos históricos e DNA',
  },
  'banheiro-pequeno-sem-quebra-quebra-trocas-de-alto-impacto-e-baixo': {
    src: '/images/covers/repair-sink-siphon.jpg',
    alt: 'Renovação econômica de banheiro pequeno sem quebra-quebra com rejunte novo, silicone, iluminação LED e metais',
  },
  'quando-a-colonia-enfraquece-diagnostico-por-eliminacao-e-recuperacao': {
    src: '/images/covers/bees-stingless-hive.jpg',
    alt: 'Diagnóstico por eliminação e recuperação de colônia enfraquecida de abelhas sem ferrão no meliponário',
  },
  'git-em-casa-wiki-pessoal-e-bookmarks-servicos-leves-que-valem-o': {
    src: '/images/covers/homelab-minipc-vs-desktop.jpg',
    alt: 'Serviços leves em Docker no homelab incluindo Git privado com Forgejo, wiki pessoal e gerenciador de bookmarks',
  },
  'consumo-fantasma-desligue-stand-by-automaticamente-e-meca-a-economia': {
    src: '/images/covers/smarthome-ha-setup.jpg',
    alt: 'Automação local no Home Assistant com tomadas medidoras de energia para cortar consumo fantasma em stand-by',
  },
  'mensagens-que-se-apagam-quando-usar-e-o-que-elas-nao-protegem': {
    src: '/images/covers/security-passwords-2fa.jpg',
    alt: 'Uso consciente de mensagens temporárias e visualização única no WhatsApp, Signal e Telegram',
  },
  'passaporte-visto-e-naturalizacao-quando-o-ancestral-virou-brasileiro': {
    src: '/images/covers/genealogy-archives.jpg',
    alt: 'Documentos históricos de passaporte, visto consular, registro de estrangeiros e naturalização na genealogia',
  },
  'cozinha-funcional-com-reparos-simples-gaveta-dobradica-sifao-e': {
    src: '/images/covers/repair-tools-home.jpg',
    alt: 'Reparos simples na cozinha para alinhar dobradiças, ajustar gavetas, vedar sifão e renovar silicone da pia',
  },
  'projeto-final-monte-seu-primeiro-meliponario-completo-em-30-dias': {
    src: '/images/covers/bees-honey-flowers.jpg',
    alt: 'Projeto final de 30 dias para montar o primeiro meliponário doméstico com caixas racionais, flores e manejo responsável',
  },
  'certificados-dominio-proprio-e-https-dentro-da-rede-local': {
    src: '/images/covers/homelab-server.jpg',
    alt: 'Servidor doméstico configurado com proxy reverso, DNS local e certificados HTTPS válidos via DNS-01',
  },
  'chuveiro-boiler-e-aquecedor-no-horario-barato-automacao-com-seguranca': {
    src: '/images/covers/smarthome-ha-setup.jpg',
    alt: 'Automação segura de boiler e aquecimento de água com contatora DIN no Home Assistant no horário barato ou solar',
  },
  'gerenciar-as-senhas-de-um-familiar-que-faleceu-ou-adoeceu-guia': {
    src: '/images/covers/security-passwords-2fa.jpg',
    alt: 'Planejamento de acesso de emergência e contato de legado para gerenciar contas digitais de familiares com segurança',
  },
  'genealogia-e-cidadania-italiana-ou-portuguesa-documentos-e-ordem-certa': {
    src: '/images/covers/genealogy-archives.jpg',
    alt: 'Documentos históricos e certidões organizados na ordem certa para processos de cidadania italiana ou portuguesa',
  },
  'area-externa-deck-muro-portao-e-calcada-com-manutencao-em-dia': {
    src: '/images/covers/repair-tools-home.jpg',
    alt: 'Manutenção preventiva da área externa cuidando de deck de madeira, muro, portão metálico e calçada',
  },
  'tiuba-jandaira-e-outras-especies-do-nordeste-manejo-regional-comparado': {
    src: '/images/covers/bees-rational-hive-box.jpg',
    alt: 'Manejo regional comparado de Jandaíra, Uruçu-nordestina e Tiúba em caixas racionais adaptadas ao clima do Nordeste',
  },
  'homelab-com-energia-solar-ou-bateria-o-que-faz-sentido-e-o-que-e': {
    src: '/images/covers/homelab-minipc-vs-desktop.jpg',
    alt: 'Mini PC eficiente de homelab com nobreak UPS e avaliação realista de bateria LiFePO4 e energia solar',
  },
  'rede-wi-fi-para-automacao-ssid-separado-para-iot-sem-complicar-a-casa': {
    src: '/images/covers/smarthome-protocols-mesh.jpg',
    alt: 'Rede Wi-Fi dedicada em 2,4 GHz para dispositivos IoT integrada de forma estável à automação local da casa',
  },
  'teste-de-phishing-em-familia-aprenda-junto-sem-expor-ninguem': {
    src: '/images/covers/security-scam-privacy.jpg',
    alt: 'Treinamento colaborativo em família para reconhecer golpes e phishing por WhatsApp, SMS e e-mail sem constrangimento',
  },
  'arquivo-publico-estadual-o-que-ha-como-agendar-e-como-pedir-copias': {
    src: '/images/covers/genealogy-archives.jpg',
    alt: 'Consulta a acervos históricos de imigração, terras, inventários e processos em arquivos públicos estaduais',
  },
  'preparar-a-casa-para-chuva-forte-telhado-calha-ralo-e-vedacao-em': {
    src: '/images/covers/repair-tools-home.jpg',
    alt: 'Revisão preventiva de calhas, telhado, ralos externos e vedação de janelas antes da temporada de chuvas fortes',
  },
  'abelha-limao-e-pilhagem-como-proteger-colonias-fracas-de-ataques': {
    src: '/images/covers/bees-stingless-hive.jpg',
    alt: 'Proteção de colônias fracas de abelhas sem ferrão contra ataques de abelha-limão e pilhagem sem uso de veneno',
  },
  'erros-mais-comuns-de-quem-monta-o-primeiro-nas-e-como-evitar-cada-um': {
    src: '/images/covers/homelab-nas-raid.jpg',
    alt: 'Servidor NAS doméstico com discos CMR, cabeamento Ethernet, ventilação adequada e proteção contra erros comuns',
  },
  'quando-usar-wi-fi-zigbee-ou-cabo-no-mesmo-projeto-guia-de-decisao': {
    src: '/images/covers/smarthome-zigbee-sensors.jpg',
    alt: 'Projeto equilibrado de automação residencial combinando cabo Ethernet PoE, malha Zigbee e Wi-Fi IoT 2,4 GHz',
  },
  'compras-por-link-de-anuncio-preco-bom-demais-pressa-e-pagamento-fora': {
    src: '/images/covers/security-scam-privacy.jpg',
    alt: 'Proteção contra golpes em anúncios patrocinados e lojas falsas com checagem de domínio, CNPJ e cartão virtual',
  },
  'bibliotecas-e-institutos-historicos-locais-a-fonte-que-o-google-nao': {
    src: '/images/covers/genealogy-archives.jpg',
    alt: 'Pesquisa genealógica em bibliotecas municipais, institutos históricos e coleções físicas de jornais locais',
  },
  'preparar-a-casa-para-o-calor-ventilacao-vedacao-e-sombra-que-funcionam': {
    src: '/images/covers/repair-tools-home.jpg',
    alt: 'Preparo da casa para ondas de calor com sombra externa, ventilação cruzada noturna, vedação e manutenção do ar',
  },
  'mel-de-jatai-mandacaia-e-urucu-sabor-cristalizacao-e-armazenamento': {
    src: '/images/covers/bees-honey-flowers.jpg',
    alt: 'Degustação comparada e armazenamento refrigerado de mel de jataí, mandaçaia e uruçu preservando aromas florais',
  },
  'plano-de-expansao-do-homelab-storage-memoria-e-rede-na-ordem-certa': {
    src: '/images/covers/homelab-server.jpg',
    alt: 'Expansão planejada do homelab equilibrando armazenamento CMR, memória RAM, rede 2.5 GbE e dois nós leves',
  },
  'automacao-de-natal-e-festas-luzes-e-tomadas-com-agenda-e-seguranca': {
    src: '/images/covers/smarthome-ha-setup.jpg',
    alt: 'Automação de luzes de Natal e festas no Home Assistant usando tomadas inteligentes seguras e agenda pelo pôr do sol',
  },
  'assinaturas-e-cobrancas-escondidas-audite-apps-cartoes-e-operadora': {
    src: '/images/covers/security-passwords-2fa.jpg',
    alt: 'Auditoria periódica de assinaturas em lojas de aplicativos, faturas de cartões, operadoras e débitos automáticos',
  },
  'monte-o-kit-do-pesquisador-celular-scanner-portatil-e-roteiro-de': {
    src: '/images/covers/genealogy-grandparents-interview.jpg',
    alt: 'Kit prático de pesquisa genealógica com celular sem flash, caderno, lápis, powerbank e roteiro impresso de visita',
  },
  'insetos-e-pragas-comecam-em-frestas-vedacao-preventiva-casa-a-casa': {
    src: '/images/covers/repair-sink-siphon.jpg',
    alt: 'Vedação física preventiva de ralos, portas, janelas e passagens de canos contra baratas, formigas e escorpiões',
  },
  'caixa-didatica-com-visor-observe-as-abelhas-sem-abrir-a-colonia': {
    src: '/images/covers/bees-rational-hive-box.jpg',
    alt: 'Caixa didática com visor transparente e portinhola escura para observar abelhas sem ferrão sem abrir o ninho',
  },
  'documente-seu-homelab-inventario-senhas-de-emergencia-e-diagrama-da': {
    src: '/images/covers/homelab-server.jpg',
    alt: 'Documentação organizada do homelab com inventário de IPs, etiquetas nos cabos, diagrama de rede e envelope de emergência',
  },
  'quarto-de-bebe-temperatura-umidade-e-luz-noturna-monitoradas': {
    src: '/images/covers/smarthome-zigbee-sensors.jpg',
    alt: 'Monitoramento local de temperatura, umidade e luz noturna âmbar suave no quarto do bebê via sensores Zigbee',
  },
  'seguranca-para-quem-vende-online-comprovante-falso-e-golpe-do-motoboy': {
    src: '/images/covers/security-scam-privacy.jpg',
    alt: 'Proteção para vendedores online contra comprovante de Pix falso, e-mail fraudulento e golpe do motoboy',
  },
  'indice-de-nomes-transforme-um-sobrenome-raro-em-vantagem-na-busca': {
    src: '/images/covers/genealogy-family-tree.jpg',
    alt: 'Uso estratégico de sobrenomes raros e tabelas de grafias para mapear ramos familiares em arquivos e jornais antigos',
  },
  'agua-feche-o-registro-certo-mapa-hidraulico-da-sua-casa-em-1-hora': {
    src: '/images/covers/repair-sink-siphon.jpg',
    alt: 'Mapa hidráulico da casa identificando e etiquetando registros de água fria, água quente, caixa d\'água e cavalete',
  },
  'troca-de-rainha-e-orfas-sinais-de-colonia-sem-rainha-e-o-que-fazer': {
    src: '/images/covers/bees-stingless-hive.jpg',
    alt: 'Diagnóstico de colônia órfã e substituição de rainha em abelhas sem ferrão com doação correta de discos de cria',
  },
  'desligar-a-nuvem-aos-poucos-migracao-em-etapas-sem-perder-arquivos': {
    src: '/images/covers/homelab-media-photos.jpg',
    alt: 'Migração planejada de fotos e documentos da nuvem paga para Immich, Nextcloud e NAS doméstico em fases',
  },
  'pet-sozinho-em-casa-camera-local-dispenser-e-alertas-de-latido-e': {
    src: '/images/covers/smarthome-ha-setup.jpg',
    alt: 'Automação local para pets em casa com câmera RTSP privada, monitoramento de temperatura e comedouro seguro',
  },
  'dois-numeros-dois-e-mails-separar-vida-pessoal-compras-e-banco': {
    src: '/images/covers/security-passwords-2fa.jpg',
    alt: 'Compartimentalização de e-mails e números de celular separando contas bancárias, compras online e cadastros',
  },
  'do-registro-ao-relato-escreva-a-historia-de-um-ancestral-em-1-pagina': {
    src: '/images/covers/genealogy-grandparents-interview.jpg',
    alt: 'Biografia de uma página transformando certidões históricas e memórias orais em relato legível para a família',
  },
  'energia-mapa-eletrico-da-casa-circuito-por-circuito-sem-chute': {
    src: '/images/covers/repair-electrical.jpg',
    alt: 'Mapeamento seguro do quadro elétrico doméstico identificando disjuntores, DR, DPS e circuitos por cômodo',
  },
  'producao-de-propolis-de-mandacaia-coleta-racional-sem-prejudicar-a': {
    src: '/images/covers/bees-honey-flowers.jpg',
    alt: 'Coleta racional de geoprópolis de mandaçaia com tela coletora superior na estação quente sem prejudicar a colônia',
  },
  'homelab-usado-e-hardware-de-segunda-mao-o-que-testar-antes-de-comprar': {
    src: '/images/covers/homelab-minipc-vs-desktop.jpg',
    alt: 'Teste completo de mini PC corporativo usado para homelab checando BIOS, memória RAM, discos SMART e temperatura',
  },
  'manutencao-anual-da-casa-inteligente-baterias-firmware-e-testes-de': {
    src: '/images/covers/smarthome-protocols-mesh.jpg',
    alt: 'Checklist anual da casa inteligente revisando baterias de sensores, firmwares, backups e funcionamento sem internet',
  },
  'plano-de-emergencia-digital-da-familia-em-uma-pagina-contatos-e': {
    src: '/images/covers/security-scam-privacy.jpg',
    alt: 'Folha de uma página com plano de emergência digital da família contendo telefones oficiais e ações rápidas',
  },
  'preservacao-de-longo-prazo-formatos-copias-e-quem-fica-com-o-acervo': {
    src: '/images/covers/genealogy-archives.jpg',
    alt: 'Preservação de longo prazo do acervo genealógico em formatos abertos GEDCOM, PDF/A, fotos em alta e cópias distribuídas',
  },
  'kit-de-emergencia-domestica-vazamento-falta-de-luz-e-chave-reserva': {
    src: '/images/covers/repair-tools-home.jpg',
    alt: 'Kit enxuto de emergência doméstica com lanterna LED, powerbank, fita autofusão, tampão hidráulico e chave reserva segura',
  },
  'flores-de-quintal-horta-e-calcada-que-mais-atraem-abelhas-nativas': {
    src: '/images/covers/bees-honey-flowers.jpg',
    alt: 'Jardim e horta com flores simples de quintal e calçada atraindo abelhas nativas sem ferrão durante todo o ano',
  },
  'rotina-mensal-de-manutencao-do-homelab-em-menos-de-uma-hora': {
    src: '/images/covers/homelab-server.jpg',
    alt: 'Checklist mensal cronometrado de 60 minutos para manutenção de homelab com SMART, ZFS scrub, backup e nobreak',
  },
  'do-zero-ao-util-em-um-fim-de-semana-5-automacoes-locais-para-comecar': {
    src: '/images/covers/smarthome-ha-setup.jpg',
    alt: 'Base local com Home Assistant e sensores Zigbee para montar cinco automações residenciais úteis em um fim de semana',
  },
  'auditoria-de-permissoes-no-android-e-iphone-em-20-minutos': {
    src: '/images/covers/security-passwords-2fa.jpg',
    alt: 'Revisão rápida de permissões de localização, microfone, fotos e acessibilidade no Android e iPhone em 20 minutos',
  },
  'cronograma-de-pesquisa-por-geracao-metas-realistas-para-um-ano-inteiro': {
    src: '/images/covers/genealogy-family-tree.jpg',
    alt: 'Planejamento trimestral por geração para organizar entrevistas, certidões civis e registros paroquiais em um ano',
  },
  'pequenos-reparos-que-evitam-obra-grande-os-10-sinais-para-agir-cedo': {
    src: '/images/covers/repair-tools-home.jpg',
    alt: 'Ferramentas básicas de manutenção preventiva para corrigir rejunte, silicone, flexíveis e tomadas antes que virem obra grande',
  },
  'agua-para-as-abelhas-bebedouro-seguro-que-nao-afoga-nem-atrai-dengue': {
    src: '/images/covers/bees-stingless-hive.jpg',
    alt: 'Bebedouro raso com pedras de pouso em meia-sombra oferecendo água limpa para abelhas nativas sem risco de afogamento nem dengue',
  },
  'quando-o-homelab-vira-exagero-sinais-de-que-e-hora-de-simplificar': {
    src: '/images/covers/homelab-minipc-vs-desktop.jpg',
    alt: 'Consolidação de homelab exagerado em um único mini PC silencioso e eficiente com poucos serviços essenciais e backup testado',
  },
  'migrar-da-nuvem-para-o-local-sem-perder-rotinas-plano-em-etapas': {
    src: '/images/covers/smarthome-zigbee-sensors.jpg',
    alt: 'Migração gradual da automação em nuvem para Home Assistant e sensores Zigbee locais em etapas sem derrubar rotinas da casa',
  },
  'o-que-fazer-nas-primeiras-24h-apos-um-vazamento-dos-seus-dados': {
    src: '/images/covers/security-2fa-keys.jpg',
    alt: 'Resposta rápida nas primeiras 24 horas após vazamento de dados com troca de senhas, 2FA forte, bloqueio de cartão e consulta ao Registrato',
  },
  'celebre-o-que-encontrou-calendario-de-datas-da-familia-para-o-ano-todo': {
    src: '/images/covers/genealogy-archives.jpg',
    alt: 'Calendário anual da família ilustrando fotos antigas restauradas, aniversários e marcos históricos verificados para celebrar o ano todo',
  },
  'fotografe-antes-durante-e-depois-documentacao-que-salva-qualquer': {
    src: '/images/covers/repair-sink-siphon.jpg',
    alt: 'Documentação fotográfica antes, durante com trena e depois de reparos domésticos para mapear tubulações, tintas e garantias',
  },
  'meliponario-em-apartamento-e-varanda-o-que-e-viavel-legal-e-silencioso': {
    src: '/images/covers/bees-rational-hive-box.jpg',
    alt: 'Caixa racional compacta de abelha nativa jataí em varanda urbana sombreada com vasos floridos e convivência segura em apartamento',
  },
  'projeto-final-homelab-completo-e-barato-para-backup-midia-e-automacao': {
    src: '/images/covers/homelab-server.jpg',
    alt: 'Projeto final de homelab completo e barato em mini PC silencioso rodando Proxmox, Home Assistant, Immich, Jellyfin e backup 3-2-1',
  },
  'casa-inteligente-que-qualquer-pessoa-consegue-usar-botoes-fisicos': {
    src: '/images/covers/smarthome-ha-setup.jpg',
    alt: 'Casa inteligente intuitiva com interruptores físicos de parede com fallback local e botões Zigbee simples para moradores e visitas',
  },
  'checklist-anual-de-seguranca-digital-renove-senhas-backups-e-acessos': {
    src: '/images/covers/security-passwords-2fa.jpg',
    alt: 'Checklist anual de segurança digital revisando cofre de senhas, códigos de 2FA, passkeys, backups testados e sessões conectadas',
  },
  'projeto-final-dossie-completo-de-um-ancestral-da-certidao-a-historia': {
    src: '/images/covers/genealogy-family-tree.jpg',
    alt: 'Dossiê genealógico completo de um ancestral reunindo certidões primárias, linha do tempo, fotografias legendadas e biografia',
  },
  'projeto-final-revisao-completa-da-casa-em-um-fim-de-semana-comodo-a': {
    src: '/images/covers/repair-tools-home.jpg',
    alt: 'Revisão preventiva completa da casa em um fim de semana cômodo a cômodo com caixa de ferramentas e checklist organizado',
  },
  'troca-de-experiencias-como-encontrar-meliponicultores-e-associacoes': {
    src: '/images/covers/bees-honey-flowers.jpg',
    alt: 'Encontro presencial de associação de meliponicultores trocando experiências sobre manejo legal de abelhas nativas sem ferrão',
  },
  'wireguard-no-homelab-vpn-propria-para-acessar-sua-rede-de-qualquer': {
    src: '/images/covers/homelab-server.jpg',
    alt: 'Servidor doméstico rodando WireGuard em Docker com túnel VPN criptografado para acesso remoto seguro à rede local',
  },
  'zigbee2mqtt-ou-zha-qual-integracao-zigbee-escolher-no-home-assistant': {
    src: '/images/covers/smarthome-zigbee-sensors.jpg',
    alt: 'Comparativo prático entre Zigbee2MQTT e ZHA no Home Assistant com coordenador USB e sensores locais',
  },
  'falso-funcionario-do-banco-recolhendo-cartao-como-o-golpe-funciona': {
    src: '/images/covers/security-2fa-keys.jpg',
    alt: 'Guia de prevenção contra o golpe do falso funcionário do banco e motoboy recolhendo cartão com chip intacto',
  },
  'livros-de-batismo-digitalizados-como-navegar-pagina-a-pagina-sem-se': {
    src: '/images/covers/genealogy-archives.jpg',
    alt: 'Pesquisa em livros paroquiais de batismo digitalizados usando busca binária, índices e diário de imagens',
  },
  'caixa-de-gordura-entupida-limpeza-periodica-sem-espalhar-sujeira-na': {
    src: '/images/covers/repair-sink-siphon.jpg',
    alt: 'Limpeza periódica e higiênica de caixa de gordura doméstica com luvas, saco duplo e descarte correto no lixo',
  },
  'caixa-modelo-inpa-ou-nordestina-medidas-certas-para-cada-especie': {
    src: '/images/covers/bees-rational-hive-box.jpg',
    alt: 'Comparativo técnico entre caixa racional modelo INPA vertical e modelo nordestina horizontal com medidas internas por espécie',
  },
  'chaves-ssh-e-acesso-sem-senha-fraca-seguranca-nos-servidores-de-casa': {
    src: '/images/covers/homelab-server.jpg',
    alt: 'Configuração de chaves SSH Ed25519 sem senha fraca para administração segura de servidores domésticos Linux no homelab',
  },
  'sensor-de-presenca-mmwave-a-luz-que-nao-apaga-com-voce-parado-no-sofa': {
    src: '/images/covers/smarthome-zigbee-sensors.jpg',
    alt: 'Sensor de presença mmWave calibrado no Home Assistant para manter luz acesa mesmo com pessoa parada no sofá ou escritório',
  },
  'clonagem-de-whatsapp-pelo-codigo-sms-o-golpe-do-anuncio-e-a': {
    src: '/images/covers/security-passwords-2fa.jpg',
    alt: 'Proteção contra clonagem de WhatsApp por código SMS usando confirmação em duas etapas com PIN e roteiro de recuperação',
  },
  'hemeroteca-digital-gratuita-jornais-antigos-para-achar-obituarios-e': {
    src: '/images/covers/genealogy-archives.jpg',
    alt: 'Pesquisa em jornais antigos digitalizados na Hemeroteca Digital para localizar obituários, missas de sétimo dia e editais',
  },
  'valvula-de-descarga-vazando-sem-parar-troca-do-reparo-interno-completo': {
    src: '/images/covers/repair-sink-siphon.jpg',
    alt: 'Troca do kit de reparo interno completo de válvula de descarga de parede sem quebrar azulejo para estancar vazamento',
  },
  'temperatura-dentro-da-colonia-termometro-sombra-e-isolamento-da-caixa': {
    src: '/images/covers/bees-stingless-hive.jpg',
    alt: 'Controle térmico de colônia de abelhas sem ferrão com termômetro externo, telhado duplo sombreado e madeira grossa',
  },
  'logs-do-homelab-onde-guardar-quanto-tempo-manter-e-como-ler-um-alerta': {
    src: '/images/covers/homelab-server.jpg',
    alt: 'Rotação de logs do Docker e journald no homelab com alertas críticos de disco, SMART e falhas de backup',
  },
  'sensor-de-fumaca-e-de-gas-com-alerta-local-sirene-luz-e-notificacao': {
    src: '/images/covers/smarthome-ha-setup.jpg',
    alt: 'Detectores certificados de fumaça e gás integrados localmente ao Home Assistant com sirene, luzes de saída e alerta crítico',
  },
  'troca-de-chip-sim-swap-proteja-o-numero-que-recebe-os-seus-codigos': {
    src: '/images/covers/security-2fa-keys.jpg',
    alt: 'Proteção contra golpe de SIM swap migrando códigos de segurança do SMS para autenticador TOTP, passkeys e senha na operadora',
  },
  'listas-de-passageiros-de-navios-portos-datas-e-as-grafias-do-sobrenome': {
    src: '/images/covers/genealogy-archives.jpg',
    alt: 'Pesquisa em listas de passageiros de navios e livros da Hospedaria de Imigrantes com variações fonéticas de sobrenomes',
  },
  'misturador-monocomando-pingando-troca-do-cartucho-ceramico-em-30': {
    src: '/images/covers/repair-tools-home.jpg',
    alt: 'Troca rápida do cartucho cerâmico de misturador monocomando pingando com chave Allen e chave inglesa sem trocar a torneira',
  },
  'alimentacao-proteica-com-polen-quando-oferecer-e-como-preparar-com': {
    src: '/images/covers/bees-honey-flowers.jpg',
    alt: 'Preparo seguro de bombom de pólen envolto em cera mista para alimentação proteica de abelhas nativas em períodos de escassez',
  },
}

export const EDITORIAL_FEATURED_SLUGS: string[] = Object.keys(EXACT_COVER_BY_SLUG)

const NICHE_COVER_POOLS: Record<string, CoverInfo[]> = {
  'homelab-self-hosting-nas': [
    { src: '/images/covers/homelab-server.jpg', alt: 'Bancada de homelab com mini PC cabeado e serviços locais' },
    { src: '/images/covers/homelab-minipc-vs-desktop.jpg', alt: 'Mini PC compacto, medidor de energia e desktop reciclado para homelab' },
    { src: '/images/covers/homelab-nas-raid.jpg', alt: 'Servidor NAS doméstico de quatro baias com cabo Ethernet' },
    { src: '/images/covers/homelab-media-photos.jpg', alt: 'Servidor doméstico para biblioteca de fotos e mídia local' },
  ],
  'automacao-residencial-local-sem-nuvem': [
    { src: '/images/covers/smarthome-zigbee-sensors.jpg', alt: 'Coordenador Zigbee e sensores residenciais sem nuvem' },
    { src: '/images/covers/smarthome-ha-setup.jpg', alt: 'Hardware dedicado com porta Ethernet para automação residencial local' },
    { src: '/images/covers/smarthome-protocols-mesh.jpg', alt: 'Iluminação inteligente conectada em rede mesh local' },
    { src: '/images/covers/homelab-server.jpg', alt: 'Mini servidor local cabeado executando rotinas de automação sem nuvem' },
  ],
  'seguranca-digital-pratica': [
    { src: '/images/covers/security-passwords-2fa.jpg', alt: 'Gerenciador de senhas, chave física e proteção familiar' },
    { src: '/images/covers/security-2fa-keys.jpg', alt: 'Chave física de segurança USB-C e autenticação em duas etapas' },
    { src: '/images/covers/security-scam-privacy.jpg', alt: 'Proteção prática de smartphone, privacidade e defesa contra golpes' },
    { src: '/images/covers/homelab-nas-raid.jpg', alt: 'Backup local criptografado e recuperação segura de arquivos importantes' },
  ],
  'genealogia-historia-da-familia': [
    { src: '/images/covers/genealogy-family-tree.jpg', alt: 'Fotografias antigas de família, caderno e pesquisa genealógica' },
    { src: '/images/covers/genealogy-grandparents-interview.jpg', alt: 'Caderno, caneta e café prontos para registro de memórias da família' },
    { src: '/images/covers/genealogy-archives.jpg', alt: 'Livros históricos abertos em arquivo para pesquisa documental' },
    { src: '/images/covers/homelab-media-photos.jpg', alt: 'Digitalização e preservação de acervos fotográficos da família' },
  ],
  'reparo-domestico-manutencao-da-casa': [
    { src: '/images/covers/repair-plumbing.jpg', alt: 'Ferramentas e peças de reparo hidráulico doméstico na bancada' },
    { src: '/images/covers/repair-toilet-flush.jpg', alt: 'Válvula de descarga dupla em banheiro residencial para diagnóstico' },
    { src: '/images/covers/repair-sink-siphon.jpg', alt: 'Lavatório residencial com sifão metálico aparente sob a cuba' },
    { src: '/images/covers/repair-electrical.jpg', alt: 'Ferramentas isoladas e multímetro para diagnóstico elétrico seguro' },
    { src: '/images/covers/repair-tools-home.jpg', alt: 'Bancada organizada de manutenção residencial com ferramentas básicas' },
  ],
  'meliponicultura-abelhas-sem-ferrao': [
    { src: '/images/covers/bees-stingless-hive.jpg', alt: 'Caixa racional de madeira para criação responsável de abelhas sem ferrão' },
    { src: '/images/covers/bees-species-comparison.jpg', alt: 'Abelhas nativas sem ferrão mandaçaia trabalhando nos potes de cerume' },
    { src: '/images/covers/bees-rational-hive-box.jpg', alt: 'Abelhas nativas uruçu sobre discos de cria em caixa racional' },
    { src: '/images/covers/bees-honey-flowers.jpg', alt: 'Potes naturais de mel e flores nativas para abelhas sem ferrão' },
  ],
  'mobilidade-eletrica': [
    { src: '/images/covers/series-ev-mobility.jpg', alt: 'Carro elétrico conectado a carregador residencial wallbox em garagem iluminada' },
  ],
  'energia-em-casa': [
    { src: '/images/covers/series-home-energy.jpg', alt: 'Telhado residencial com painéis solares fotovoltaicos sob céu limpo' },
  ],
  'ia-pratica': [
    { src: '/images/covers/series-practical-ai.jpg', alt: 'Mesa de trabalho moderna com notebook e caderno para uso prático de IA com privacidade' },
  ],
  'impressao-3d': [
    { src: '/images/covers/series-3d-printing.jpg', alt: 'Impressora 3D FDM de bancada imprimindo peça funcional com filamentos ao lado' },
  ],
  marcenaria: [
    { src: '/images/covers/series-woodworking.jpg', alt: 'Bancada de marcenaria doméstica com serrote, esquadro, grampos e tábuas de madeira' },
  ],
  'horta-produtiva': [
    { src: '/images/covers/series-productive-garden.jpg', alt: 'Horta doméstica produtiva com vasos, tomates maduros, temperos e composto orgânico' },
  ],
  'pets-pratico': [
    { src: '/images/covers/series-pets-care.jpg', alt: 'Cachorro e gato confortáveis em sala residencial organizada e segura para pets' },
  ],
  'bicicleta-e-ar-livre': [
    { src: '/images/covers/series-bicycle-outdoors.jpg', alt: 'Bicicleta urbana em suporte de manutenção com bomba, chaves Allen e lubrificante' },
  ],
  'foto-e-video-com-celular': [
    { src: '/images/covers/series-mobile-photo.jpg', alt: 'Mãos segurando smartphone perto de janela com luz natural para foto e vídeo limpos' },
  ],
  'audio-em-casa-e-vinil': [
    { src: '/images/covers/series-audio-vinyl.jpg', alt: 'Toca-discos de vinil e caixas acústicas estéreo posicionadas na sala de estar' },
  ],
  'organizacao-da-vida-adulta': [
    { src: '/images/covers/series-adult-organization.jpg', alt: 'Mesa organizada com pastas de documentos da família, agenda e organizador portátil' },
  ],
}

const CATEGORY_SLUG_ALIASES: Record<string, string> = {
  'electric-mobility': 'mobilidade-eletrica',
  'movilidad-electrica': 'mobilidade-eletrica',
  'home-energy': 'energia-em-casa',
  'energia-en-casa': 'energia-em-casa',
  'practical-ai': 'ia-pratica',
  'ia-practica': 'ia-pratica',
  '3d-printing': 'impressao-3d',
  'impresion-3d': 'impressao-3d',
  woodworking: 'marcenaria',
  carpinteria: 'marcenaria',
  'productive-garden': 'horta-produtiva',
  'huerto-productivo': 'horta-produtiva',
  'practical-pets': 'pets-pratico',
  'mascotas-practicas': 'pets-pratico',
  'bicycle-and-outdoors': 'bicicleta-e-ar-livre',
  'bicicleta-y-aire-libre': 'bicicleta-e-ar-livre',
  'mobile-photo-and-video': 'foto-e-video-com-celular',
  'foto-y-video-con-movil': 'foto-e-video-com-celular',
  'home-audio-and-vinyl': 'audio-em-casa-e-vinil',
  'audio-en-casa-y-vinilo': 'audio-em-casa-e-vinil',
  'adult-life-organization': 'organizacao-da-vida-adulta',
  'organizacion-de-la-vida-adulta': 'organizacao-da-vida-adulta',
  'home-repair-and-maintenance': 'reparo-domestico-manutencao-da-casa',
  'reparacion-del-hogar-y-mantenimiento': 'reparo-domestico-manutencao-da-casa',
}

function canonicalCategoryKey(categorySlug?: string | null): string {
  const clean = (categorySlug ?? '').trim().toLowerCase()
  return CATEGORY_SLUG_ALIASES[clean] ?? clean
}

export function getNicheCoverPool(categorySlug?: string | null): CoverInfo[] {
  const key = canonicalCategoryKey(categorySlug)
  if (key && NICHE_COVER_POOLS[key]) {
    return NICHE_COVER_POOLS[key]
  }
  return NICHE_COVER_POOLS['homelab-self-hosting-nas']
}

export const CATEGORY_TAG_CLASS: Record<string, string> = {
  'homelab-self-hosting-nas': 'tag-blue',
  'automacao-residencial-local-sem-nuvem': 'tag-purple',
  'seguranca-digital-pratica': 'tag-red',
  'genealogia-historia-da-familia': 'tag-orange',
  'reparo-domestico-manutencao-da-casa': 'tag-cyan',
  'meliponicultura-abelhas-sem-ferrao': 'tag-green',
  'mobilidade-eletrica': 'tag-blue',
  'energia-em-casa': 'tag-orange',
  'ia-pratica': 'tag-purple',
  'impressao-3d': 'tag-cyan',
  marcenaria: 'tag-orange',
  'horta-produtiva': 'tag-green',
  'pets-pratico': 'tag-red',
  'bicicleta-e-ar-livre': 'tag-green',
  'foto-e-video-com-celular': 'tag-purple',
  'audio-em-casa-e-vinil': 'tag-red',
  'organizacao-da-vida-adulta': 'tag-blue',
}

export function getCategoryTagClass(categorySlug?: string | null, fallbackIndex = 0): string {
  const key = canonicalCategoryKey(categorySlug)
  if (key && CATEGORY_TAG_CLASS[key]) {
    return CATEGORY_TAG_CLASS[key]
  }
  const palette = ['tag-red', 'tag-blue', 'tag-green', 'tag-cyan', 'tag-purple', 'tag-orange']
  return palette[fallbackIndex % palette.length]
}

export function getShortCategoryLabel(categorySlug?: string | null, categoryName?: string | null, locale: Locale = 'pt'): string {
  const key = canonicalCategoryKey(categorySlug)
  const map: Record<string, Record<Locale, string>> = {
    'homelab-self-hosting-nas': { pt: 'Homelab', en: 'Homelab', es: 'Homelab' },
    'automacao-residencial-local-sem-nuvem': { pt: 'Automação', en: 'Smart Home', es: 'Automatización' },
    'seguranca-digital-pratica': { pt: 'Segurança', en: 'Security', es: 'Seguridad' },
    'genealogia-historia-da-familia': { pt: 'Genealogia', en: 'Genealogy', es: 'Genealogía' },
    'reparo-domestico-manutencao-da-casa': { pt: 'Reparos', en: 'Home Repair', es: 'Reparaciones' },
    'meliponicultura-abelhas-sem-ferrao': { pt: 'Meliponicultura', en: 'Stingless Bees', es: 'Meliponicultura' },
    'mobilidade-eletrica': { pt: 'Mobilidade', en: 'EV Mobility', es: 'Movilidad' },
    'energia-em-casa': { pt: 'Energia', en: 'Home Energy', es: 'Energía' },
    'ia-pratica': { pt: 'IA Prática', en: 'Practical AI', es: 'IA Práctica' },
    'impressao-3d': { pt: 'Impressão 3D', en: '3D Printing', es: 'Impresión 3D' },
    marcenaria: { pt: 'Marcenaria', en: 'Woodworking', es: 'Carpintería' },
    'horta-produtiva': { pt: 'Horta', en: 'Garden', es: 'Huerto' },
    'pets-pratico': { pt: 'Pets', en: 'Pets', es: 'Mascotas' },
    'bicicleta-e-ar-livre': { pt: 'Bicicleta', en: 'Bicycles', es: 'Bicicleta' },
    'foto-e-video-com-celular': { pt: 'Foto & Vídeo', en: 'Mobile Photo', es: 'Foto y Video' },
    'audio-em-casa-e-vinil': { pt: 'Áudio & Vinil', en: 'Audio & Vinyl', es: 'Audio y Vinilo' },
    'organizacao-da-vida-adulta': { pt: 'Organização', en: 'Organization', es: 'Organización' },
  }
  if (key && map[key]) {
    return map[key][locale]
  }
  return categoryName ? String(categoryName).split('/')[0].trim() : 'PratiGuide'
}

function stableHash(input: string): number {
  let h = 0
  for (let i = 0; i < input.length; i++) {
    h = (h * 31 + input.charCodeAt(i)) >>> 0
  }
  return h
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

  // Match topic keywords ONLY against the article's own slug and title (never categorySlug/categoryName)
  // and always enforce word boundaries so Portuguese words like "nas" or "rotinas" never false-match.
  const topicText = `${params.slug ?? ''} ${params.title ?? ''}`
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/-/g, ' ')
  const title = String(params.title ?? 'Guia prático').replace(/\s*—\s*/g, ': ')
  const cat = canonicalCategoryKey(params.categorySlug)

  if (cat === 'homelab-self-hosting-nas') {
    if (/\b(immich|jellyfin|plex|midia|fotos|galeria|nextcloud|streaming)\b/.test(topicText)) {
      return {
        src: '/images/covers/homelab-media-photos.jpg',
        alt: `Servidor doméstico para biblioteca de fotos e mídia local no guia ${title}`,
      }
    }
    if (/\b(mini pc|pc antigo|consumo|energia|watt|hardware|nobreak|ups|silencioso)\b/.test(topicText)) {
      return {
        src: '/images/covers/homelab-minipc-vs-desktop.jpg',
        alt: `Comparação de mini PC e desktop reciclado para servidor doméstico no guia ${title}`,
      }
    }
    if (/\b(nas|raid|truenas|zfs|disco|discos|hd|hds|ssd|armazenamento|backup 3 2 1|baia|baias|openmediavault|omv)\b/.test(topicText)) {
      return {
        src: '/images/covers/homelab-nas-raid.jpg',
        alt: `Servidor NAS doméstico com discos em RAID e backup local no guia ${title}`,
      }
    }
    const pool = NICHE_COVER_POOLS['homelab-self-hosting-nas']
    const picked = pool[stableHash(cleanSlug || title) % pool.length]
    return { src: picked.src, alt: `${picked.alt} no guia ${title}` }
  }

  if (cat === 'automacao-residencial-local-sem-nuvem') {
    if (/\b(home assistant|onboarding|instalacao|painel|dashboard|backup|migrar|rotinas)\b/.test(topicText)) {
      return {
        src: '/images/covers/smarthome-ha-setup.jpg',
        alt: `Hardware dedicado com porta Ethernet para automação residencial local no guia ${title}`,
      }
    }
    if (/\b(lampada|iluminacao|matter|thread|z wave|protocolo|protocolos|dimmer|luz|luzes)\b/.test(topicText)) {
      return {
        src: '/images/covers/smarthome-protocols-mesh.jpg',
        alt: `Iluminação inteligente conectada em rede local sem nuvem no guia ${title}`,
      }
    }
    if (/\b(zigbee|coordenador|sensor|sensores|presenca|movimento|vazamento|porta|janela|tomada)\b/.test(topicText)) {
      return {
        src: '/images/covers/smarthome-zigbee-sensors.jpg',
        alt: `Coordenador Zigbee e sensores residenciais sem nuvem no guia ${title}`,
      }
    }
    const pool = NICHE_COVER_POOLS['automacao-residencial-local-sem-nuvem']
    const picked = pool[stableHash(cleanSlug || title) % pool.length]
    return { src: picked.src, alt: `${picked.alt} no guia ${title}` }
  }

  if (cat === 'seguranca-digital-pratica') {
    if (/\b(chave fisica|yubikey|fido|2fa|duas etapas|autenticacao|autenticador|codigos)\b/.test(topicText)) {
      return {
        src: '/images/covers/security-2fa-keys.jpg',
        alt: `Chave física de segurança e autenticação em duas etapas no guia ${title}`,
      }
    }
    if (/\b(pix|phishing|golpe|golpes|fraude|roubado|celular|whatsapp|wi fi|privacidade|vazamento|dados|crianca|idoso|passkey|passkeys)\b/.test(topicText)) {
      return {
        src: '/images/covers/security-scam-privacy.jpg',
        alt: `Proteção prática contra golpes digitais e vazamentos no guia ${title}`,
      }
    }
    const pool = NICHE_COVER_POOLS['seguranca-digital-pratica']
    const picked = pool[stableHash(cleanSlug || title) % pool.length]
    return { src: picked.src, alt: `${picked.alt} no guia ${title}` }
  }

  if (cat === 'genealogia-historia-da-familia') {
    if (/\b(entrevist|entrevista|avos|historia oral|memorias|calendario|datas|historias)\b/.test(topicText)) {
      return {
        src: '/images/covers/genealogy-grandparents-interview.jpg',
        alt: `Caderno, caneta e café preparados para organizar memórias familiares no guia ${title}`,
      }
    }
    if (/\b(igreja|paroquia|paroquial|batismo|imigracao|navio|italiana|portuguesa|japonesa|alema|cemiterio|certidao|certidoes|cartorio|arquivo nacional|paleografia|dossie)\b/.test(topicText)) {
      return {
        src: '/images/covers/genealogy-archives.jpg',
        alt: `Livros antigos de registros históricos, certidões e pesquisa documental no guia ${title}`,
      }
    }
    const pool = NICHE_COVER_POOLS['genealogia-historia-da-familia']
    const picked = pool[stableHash(cleanSlug || title) % pool.length]
    return { src: picked.src, alt: `${picked.alt} no guia ${title}` }
  }

  if (cat === 'reparo-domestico-manutencao-da-casa') {
    if (/\b(vaso|descarga|caixa acoplada|valvula)\b/.test(topicText)) {
      return {
        src: '/images/covers/repair-toilet-flush.jpg',
        alt: `Acionador duplo de descarga em banheiro residencial no guia ${title}`,
      }
    }
    if (/\b(sifao|ralo|pia|lavatorio|mau cheiro)\b/.test(topicText)) {
      return {
        src: '/images/covers/repair-sink-siphon.jpg',
        alt: `Lavatório residencial com sifão aparente sob a cuba no guia ${title}`,
      }
    }
    if (/\b(torneira|vedante|courinho|vazamento|caixa d agua|hidraulica|goteira|infiltracao|silicone|rejunte)\b/.test(topicText)) {
      return {
        src: '/images/covers/repair-plumbing.jpg',
        alt: `Ferramentas e peças de reparo hidráulico doméstico na bancada para ${title}`,
      }
    }
    if (/\b(chuveiro|tomada|disjuntor|quadro de luz|eletrica|fiacao|interruptor|resistencia)\b/.test(topicText)) {
      return {
        src: '/images/covers/repair-electrical.jpg',
        alt: `Ferramentas isoladas e multímetro para diagnóstico elétrico seguro em ${title}`,
      }
    }
    const pool = NICHE_COVER_POOLS['reparo-domestico-manutencao-da-casa']
    const picked = pool[stableHash(cleanSlug || title) % pool.length]
    return { src: picked.src, alt: `${picked.alt} no guia ${title}` }
  }

  if (cat === 'meliponicultura-abelhas-sem-ferrao') {
    if (/\b(mel|pote|potes|polen|propolis|geopropolis|colheita|flor|flores|planta|plantas|pastagem|alimentacao)\b/.test(topicText)) {
      return {
        src: '/images/covers/bees-honey-flowers.jpg',
        alt: `Potes naturais de mel e flores nativas para abelhas sem ferrão no guia ${title}`,
      }
    }
    if (/\b(jatai|mandacaia|urucu|especie|especies)\b/.test(topicText)) {
      return {
        src: '/images/covers/bees-species-comparison.jpg',
        alt: `Abelhas nativas sem ferrão em detalhe nos potes de cerume no guia ${title}`,
      }
    }
    if (/\b(caixa racional|inpa|medidas|madeira|transferencia|divisao|cria)\b/.test(topicText)) {
      return {
        src: '/images/covers/bees-rational-hive-box.jpg',
        alt: `Abelhas nativas sobre discos de cria em caixa racional no guia ${title}`,
      }
    }
    const pool = NICHE_COVER_POOLS['meliponicultura-abelhas-sem-ferrao']
    const picked = pool[stableHash(cleanSlug || title) % pool.length]
    return { src: picked.src, alt: `${picked.alt} no guia ${title}` }
  }

  if (cat && NICHE_COVER_POOLS[cat]) {
    const pool = NICHE_COVER_POOLS[cat]
    const picked = pool[stableHash(cleanSlug || title) % pool.length]
    return { src: picked.src, alt: `${picked.alt} — ${title}`.replace(/\s*—\s*/g, ': ') }
  }

  return { src: '/images/covers/homelab-server.jpg', alt: `Guia prático ilustrado do PratiGuide: ${title}` }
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
