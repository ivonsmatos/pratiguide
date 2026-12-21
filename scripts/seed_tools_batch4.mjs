import { readFileSync } from 'node:fs'
import process from 'node:process'
import { getPayload } from 'payload'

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
if (process.env.DATABASE_URI) {
  process.env.DATABASE_URI = process.env.DATABASE_URI
    .replace('@db:', '@127.0.0.1:')
    .replace('@postgres:', '@127.0.0.1:')
}

const { default: configPromise } = await import('../src/payload.config.ts')
const payload = await getPayload({ config: configPromise })

const categories = await payload.find({
  collection: 'categories',
  locale: 'pt',
  limit: 20,
  depth: 0,
  overrideAccess: true,
})
const catIdBySlug = new Map(categories.docs.map((c) => [String(c.slug), c.id]))

const TOOLS_TO_PUBLISH = [
  {
    component: 'backup-321',
    type: 'checklist',
    categorySlug: 'homelab-self-hosting-nas',
    locales: {
      pt: {
        name: 'Planejador de Backup 3-2-1 (Diagnóstico e Plano)',
        slug: 'planejador-backup-3-2-1',
        seo: {
          metaTitle: 'Planejador de Backup 3-2-1 | PratiGuide',
          metaDescription:
            'Audite seus backups contra a regra 3-2-1-1-0, descubra quais cópias faltam e estime o custo mensal de cópia externa criptografada.',
        },
        answer: {
          directAnswer:
            'A regra de backup 3-2-1 exige 3 cópias dos seus dados (1 original + 2 backups), em 2 tipos de mídia diferentes, sendo pelo menos 1 cópia fora de casa. Para proteção contra ransomware, adicione 1 cópia offline ou imutável e teste restaurações a cada 90 dias (3-2-1-1-0).',
        },
        faq: [
          {
            question: 'RAID 1 ou RAID 5 conta como backup na regra 3-2-1?',
            answer:
              'Não. RAID protege apenas contra a falha física de um disco, mantendo o servidor no ar. Se você apagar um arquivo por engano, sofrer ransomware ou perder o NAS em um surto elétrico, o RAID não salva seus dados.',
          },
          {
            question: 'Quanto custa manter uma cópia fora de casa na nuvem?',
            answer:
              'Serviços de armazenamento de objetos como Backblaze B2, Wasabi ou Cloudflare R2 custam cerca de US$ 6 por TB ao mês, sem precisar pagar planos corporativos caros.',
          },
        ],
      },
      en: {
        name: 'Backup 3-2-1 Planner (Readiness Audit & Action Plan)',
        slug: 'backup-3-2-1-planner',
        seo: {
          metaTitle: 'Backup 3-2-1 Planner & Audit | PratiGuide',
          metaDescription:
            'Audit your backup strategy against the 3-2-1-1-0 rule, identify single points of failure and estimate offsite cloud storage cost.',
        },
        answer: {
          directAnswer:
            'The 3-2-1 backup rule keeps 3 total copies of critical data across 2 different storage media with at least 1 copy stored offsite. Add 1 offline or immutable copy and regular restore tests (3-2-1-1-0) to defeat ransomware.',
        },
        faq: [
          {
            question: 'Does RAID count as a backup copy?',
            answer:
              'No. RAID only protects uptime if a drive fails. Accidental deletions, filesystem corruption, fire and ransomware wipe all drives in a RAID array instantly.',
          },
          {
            question: 'How often should I test restoring from backup?',
            answer:
              'Run a quick restore test of 2 to 3 real files every 90 days and verify your encryption passphrase is stored safely outside your main server.',
          },
        ],
      },
      es: {
        name: 'Planificador de Backup 3-2-1 (Diagnóstico y Plan)',
        slug: 'planificador-backup-3-2-1',
        seo: {
          metaTitle: 'Planificador de Backup 3-2-1 | PratiGuide',
          metaDescription:
            'Evalúe su esquema de respaldos frente a la regla 3-2-1-1-0, detecte brechas críticas y estime el costo mensual en la nube.',
        },
        answer: {
          directAnswer:
            'La regla 3-2-1 exige 3 copias de sus datos en 2 medios diferentes, con al menos 1 copia fuera de casa. Sumar 1 copia offline o inmutable y pruebas periódicas de restauración (3-2-1-1-0) protege frente a ransomware.',
        },
        faq: [
          {
            question: '¿RAID reemplaza una copia de seguridad?',
            answer:
              'No. RAID solo evita paradas por fallo de disco; no protege contra borrados accidentales, ransomware, robo ni sobrecargas eléctricas.',
          },
        ],
      },
    },
  },
  {
    component: 'zigbee-mesh',
    type: 'calculator',
    categorySlug: 'automacao-residencial-local-sem-nuvem',
    locales: {
      pt: {
        name: 'Planejador de Malha Zigbee (Roteadores e Canal Wi-Fi)',
        slug: 'planejador-malha-zigbee',
        seo: {
          metaTitle: 'Planejador de Malha Zigbee | PratiGuide',
          metaDescription:
            'Calcule quantos roteadores Zigbee na tomada sua casa precisa por área, andares e tipo de parede e escolha o canal sem interferência Wi-Fi.',
        },
        answer: {
          directAnswer:
            'Sensores a bateria não repetem sinal Zigbee. Para uma malha estável sem quedas, distribua tomadas inteligentes ou interruptores com neutro (roteadores) a cada 25 a 35 m² em alvenaria, mantendo ao menos 1 roteador para cada 5 sensores e o coordenador USB em cabo extensor USB 2.0.',
        },
        faq: [
          {
            question: 'Por que meus sensores Zigbee caem da rede com frequência?',
            answer:
              'As 3 causas mais comuns são falta de roteadores ligados na tomada, interferência de portas USB 3.0 direto no coordenador e conflito de canal com o Wi-Fi 2,4 GHz.',
          },
          {
            question: 'Qual canal Zigbee escolher para não brigar com o Wi-Fi?',
            answer:
              'Fixe o roteador Wi-Fi 2,4 GHz nos canais 1 ou 6 (largura 20 MHz) e use o canal Zigbee 25 (ou 20 se algum sensor antigo não suportar o canal 25).',
          },
        ],
      },
      en: {
        name: 'Zigbee Mesh Planner (Routers & Wi-Fi-Safe Channel)',
        slug: 'zigbee-mesh-planner',
        seo: {
          metaTitle: 'Zigbee Mesh Planner & Channel Guide | PratiGuide',
          metaDescription:
            'Calculate how many mains-powered Zigbee routers your home needs by floor area, floors and walls plus the best Wi-Fi-safe channel.',
        },
        answer: {
          directAnswer:
            'Battery sensors never repeat Zigbee signals. Build a reliable mesh by placing mains-powered routers (smart plugs or neutral switches) every 25 to 35 m², targeting at least 1 router per 5 battery sensors and using a USB 2.0 extension cable on your coordinator.',
        },
        faq: [
          {
            question: 'Why do Zigbee sensors keep dropping offline?',
            answer:
              'Usually because of too few mains-powered routers, USB 3.0 radio interference next to the coordinator, or overlapping 2.4 GHz Wi-Fi channels.',
          },
          {
            question: 'Which Zigbee channel avoids 2.4 GHz Wi-Fi overlap?',
            answer:
              'Pin your 2.4 GHz Wi-Fi to channels 1 or 6 (20 MHz width) and run Zigbee on channel 25 (or channel 20 for maximum legacy device compatibility).',
          },
        ],
      },
      es: {
        name: 'Planificador de Malla Zigbee (Routers y Canal Wi-Fi)',
        slug: 'planificador-malla-zigbee',
        seo: {
          metaTitle: 'Planificador de Malla Zigbee | PratiGuide',
          metaDescription:
            'Calcule cuántos routers Zigbee necesita según metros cuadrados, pisos y muros, y elija un canal sin interferencia con Wi-Fi.',
        },
        answer: {
          directAnswer:
            'Los sensores a batería no repiten señal Zigbee. Distribuya enchufes o interruptores con neutro cada 25 a 35 m², manteniendo al menos 1 router por cada 5 sensores y usando cable extensor USB 2.0 en el coordinador.',
        },
        faq: [
          {
            question: '¿Qué canal Zigbee evita conflictos con Wi-Fi 2.4 GHz?',
            answer:
              'Fije su Wi-Fi 2.4 GHz en los canales 1 o 6 (ancho 20 MHz) y configure Zigbee en el canal 25 o 20.',
          },
        ],
      },
    },
  },
  {
    component: 'home-maintenance',
    type: 'checklist',
    categorySlug: 'reparo-domestico-manutencao-da-casa',
    locales: {
      pt: {
        name: 'Gerador de Calendário de Manutenção da Casa',
        slug: 'calendario-manutencao-casa',
        seo: {
          metaTitle: 'Calendário de Manutenção da Casa | PratiGuide',
          metaDescription:
            'Gere uma agenda anual imprimível de manutenção preventiva (mensal, trimestral, semestral e anual) adaptada para casa ou apartamento.',
        },
        answer: {
          directAnswer:
            'Um calendário de manutenção preventiva divide revisões curtas em rotinas mensais (disjuntor DR, filtros de AC, sifões), trimestrais (calhas, silicone do box), semestrais (caixa d’água, trilhos) e anuais (telhado, mangueira de gás), evitando obras emergenciais caras.',
        },
        faq: [
          {
            question: 'Com que frequência devo testar o disjuntor DR no quadro elétrico?',
            answer:
              'Os fabricantes recomendam pressionar o botão de teste "T" do disjuntor DR uma vez por mês para confirmar que o mecanismo de desarme contra choques elétricos continua operando.',
          },
          {
            question: 'De quanto em quanto tempo limpar a caixa d’água?',
            answer:
              'A recomendação sanitária padrão é lavar e desinfetar a caixa d’água a cada 6 meses, aproveitando para conferir a vedação da tampa e a boia.',
          },
        ],
      },
      en: {
        name: 'Annual Home Maintenance Calendar Generator',
        slug: 'home-maintenance-calendar',
        seo: {
          metaTitle: 'Home Maintenance Calendar Generator | PratiGuide',
          metaDescription:
            'Generate a printable annual home maintenance schedule (monthly, quarterly, semiannual and annual) tailored to your house or apartment.',
        },
        answer: {
          directAnswer:
            'Organize preventive home care into short monthly (GFCI test, AC filters, under-sink checks), quarterly (gutters, shower caulk), semiannual (window tracks, water tank) and annual (roof, gas hose) routines to prevent expensive emergency repairs.',
        },
        faq: [
          {
            question: 'Why test GFCI/RCD breakers every month?',
            answer:
              'Pressing the Test button monthly verifies the internal trip mechanism still cuts power reliably in case of ground faults or electric shock.',
          },
        ],
      },
      es: {
        name: 'Generador de Calendario de Mantenimiento del Hogar',
        slug: 'calendario-mantenimiento-hogar',
        seo: {
          metaTitle: 'Calendario de Mantenimiento del Hogar | PratiGuide',
          metaDescription:
            'Genere una agenda anual imprimible de mantenimiento preventivo adaptada a su casa o departamento.',
        },
        answer: {
          directAnswer:
            'Divida el mantenimiento preventivo en revisiones mensuales (disyuntor diferencial, filtros AC, sifones), trimestrales (canaletas, silicona de baño), semestrales (tanque de agua) y anuales (techo y manguera de gas).',
        },
        faq: [
          {
            question: '¿Cada cuánto limpiar el tanque de agua?',
            answer:
              'Se recomienda limpiar y desinfectar el tanque de agua cada 6 meses y revisar el estado de la tapa y el flotante.',
          },
        ],
      },
    },
  },
]

for (const item of TOOLS_TO_PUBLISH) {
  const categoryId = catIdBySlug.get(item.categorySlug) ?? undefined
  const existing = await payload.find({
    collection: 'tools',
    locale: 'pt',
    draft: true,
    overrideAccess: true,
    where: { component: { equals: item.component } },
    limit: 1,
    depth: 0,
  })

  let docId
  const ptData = item.locales.pt
  if (existing.docs[0]) {
    docId = existing.docs[0].id
    await payload.update({
      collection: 'tools',
      id: docId,
      locale: 'pt',
      overrideAccess: true,
      data: {
        name: ptData.name,
        slug: ptData.slug,
        type: item.type,
        component: item.component,
        category: categoryId,
        seo: ptData.seo,
        answer: ptData.answer,
        faq: ptData.faq,
        _status: 'published',
      },
    })
  } else {
    const created = await payload.create({
      collection: 'tools',
      locale: 'pt',
      overrideAccess: true,
      data: {
        name: ptData.name,
        slug: ptData.slug,
        type: item.type,
        component: item.component,
        category: categoryId,
        seo: ptData.seo,
        answer: ptData.answer,
        faq: ptData.faq,
        _status: 'published',
      },
    })
    docId = created.id
  }

  for (const loc of ['en', 'es']) {
    const locData = item.locales[loc]
    await payload.update({
      collection: 'tools',
      id: docId,
      locale: loc,
      overrideAccess: true,
      data: {
        name: locData.name,
        slug: locData.slug,
        seo: locData.seo,
        answer: locData.answer,
        faq: locData.faq,
        _status: 'published',
      },
    })
  }

  console.log('TOOL_PUBLISHED:', { id: docId, component: item.component, slugPt: ptData.slug })
}

process.exit(0)
