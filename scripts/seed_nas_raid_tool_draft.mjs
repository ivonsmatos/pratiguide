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

function makeLexicalParagraphs(paragraphs) {
  return {
    root: {
      type: 'root',
      format: '',
      indent: 0,
      version: 1,
      direction: null,
      children: paragraphs.map((text) => ({
        type: 'paragraph',
        format: '',
        indent: 0,
        version: 1,
        direction: null,
        textFormat: 0,
        textStyle: '',
        children: [
          {
            mode: 'normal',
            text,
            type: 'text',
            style: '',
            detail: 0,
            format: 0,
            version: 1,
          },
        ],
      })),
    },
  }
}

const homelabCat = await payload.find({
  collection: 'categories',
  locale: 'pt',
  where: { slug: { equals: 'homelab-self-hosting-nas' } },
  limit: 1,
  depth: 0,
  overrideAccess: true,
})
const categoryId = homelabCat.docs[0]?.id ?? null

const LOCALE_CONTENT = {
  pt: {
    name: 'Calculadora NAS/RAID: capacidade útil por nível',
    slug: 'calculadora-nas-raid',
    seo: {
      metaTitle: 'Calculadora NAS e RAID: capacidade útil real | PratiGuide',
      metaDescription:
        'Calculadora de capacidade NAS/RAID: veja quanto espaço útil sobra em RAID 0, 1, 5, 6 e 10, em TB e TiB, antes de comprar os discos do seu homelab.',
      noIndex: false,
    },
    answer: {
      targetQuestion: 'Quanto espaço útil sobra em cada nível RAID (0, 1, 5, 6 e 10) de um NAS?',
      directAnswer:
        'A capacidade útil de um NAS depende do nível RAID e do número de discos: com quatro discos de 8 TB, você obtém 24 TB úteis (21,83 TiB) em RAID 5 ou 16 TB úteis (14,55 TiB) em RAID 6 e RAID 10. Use a calculadora abaixo para comparar proteção, eficiência e falhas toleradas antes de comprar seus discos.',
    },
    intro: makeLexicalParagraphs([
      'Escolha a quantidade de discos e o tamanho de cada unidade para comparar imediatamente RAID 0, 1, 5, 6 e 10 em TB decimais e TiB binários. Todo o cálculo roda localmente no navegador, sem cadastro e sem enviar dados.',
    ]),
    faq: [
      {
        question: 'De quantos discos precisam o RAID 5, o RAID 6 e o RAID 10?',
        answer:
          'O RAID 5 exige no mínimo 3 discos, dedicando o equivalente a um disco para paridade. O RAID 6 exige no mínimo 4 discos, reservando o equivalente a dois discos para paridade dupla. Já o RAID 10 exige no mínimo 4 discos e sempre em quantidade par (4, 6, 8, 10 ou 12), combinando espelhamento e distribuição.',
      },
      {
        question: 'Por que meu NAS mostra menos espaço do que o anunciado nos discos?',
        answer:
          'Fabricantes medem capacidade em terabytes decimais (1 TB = 10^12 bytes), enquanto sistemas de NAS exibem tebibytes binários (1 TiB = 2^40 bytes, cerca de 0,9095 vezes o valor em TB). Além dessa conversão, o sistema de arquivos reserva uma pequena margem para metadados e snapshots. Isso é normal e não significa disco com defeito.',
      },
      {
        question: 'RAID 5 ou RAID 10 para um homelab: qual escolher?',
        answer:
          'Escolha RAID 5 se a prioridade for maximizar espaço útil para arquivos grandes, mídia e backups secundários, mantendo orçamento menor. Escolha RAID 10 se você roda máquinas virtuais, bancos de dados ou discos de 8 TB ou mais e quer reconstrução muito mais rápida após uma falha, aceitando usar metade da capacidade bruta.',
      },
      {
        question: 'RAID substitui um backup?',
        answer:
          'Não. RAID oferece disponibilidade quando um disco falha fisicamente, mas não protege contra exclusão acidental, ransomware, corrupção de arquivos, roubo ou incêndio. Tudo o que você apaga ou corrompe é replicado nos outros discos no mesmo instante. Mantenha sempre uma cópia externa seguindo a regra de backup 3-2-1.',
      },
    ],
  },
  en: {
    name: 'NAS/RAID Calculator: Usable Capacity by Level',
    slug: 'nas-raid-calculator',
    seo: {
      metaTitle: 'NAS RAID Calculator: Usable Capacity by Level | PratiGuide',
      metaDescription:
        'NAS/RAID capacity calculator: see usable space in RAID 0, 1, 5, 6 and 10, in TB and TiB, before you buy drives for your homelab or home server.',
      noIndex: false,
    },
    answer: {
      targetQuestion: 'How much usable capacity do you get in RAID 0, 1, 5, 6 and 10 on a NAS?',
      directAnswer:
        'Usable NAS capacity depends on the RAID level and drive count: four 8 TB drives deliver 24 TB usable (21.83 TiB) in RAID 5, or 16 TB usable (14.55 TiB) in RAID 6 and RAID 10. Use the calculator below to compare protection overhead, efficiency and fault tolerance before buying your drives.',
    },
    intro: makeLexicalParagraphs([
      'Select your drive count and per-drive capacity to compare RAID 0, 1, 5, 6 and 10 side by side in decimal TB and binary TiB. Everything runs locally in your browser with zero sign-up and no stored data.',
    ]),
    faq: [
      {
        question: 'How many drives do RAID 5, 6 and 10 need?',
        answer:
          'RAID 5 requires at least 3 drives, dedicating the equivalent of one drive to parity. RAID 6 requires at least 4 drives, reserving the equivalent of two drives for dual parity. RAID 10 requires at least 4 drives and always an even count (4, 6, 8, 10 or 12) to form mirrored pairs.',
      },
      {
        question: 'Why does my NAS show less space than advertised?',
        answer:
          'Drive manufacturers count capacity in decimal terabytes (1 TB = 10^12 bytes), whereas NAS operating systems report binary tebibytes (1 TiB = 2^40 bytes, roughly 0.9095 times the TB figure). Filesystems also reserve a small overhead for metadata and snapshots. This difference is expected and does not indicate a faulty drive.',
      },
      {
        question: 'RAID 5 or RAID 10 for a homelab: which one?',
        answer:
          'Choose RAID 5 when maximizing usable storage per dollar for media libraries, photos and general file shares matters most. Choose RAID 10 when running virtual machines, databases or large drives (8 TB and up) where faster random writes and much quicker rebuilds matter more than raw storage efficiency.',
      },
      {
        question: 'Does RAID replace a backup?',
        answer:
          'No. RAID keeps your NAS online when a drive fails mechanically, but it cannot undo accidental deletion, ransomware encryption, silent corruption, theft or fire. Any deletion or malware change is mirrored immediately across the array. Always keep separate off-site copies following the 3-2-1 backup rule.',
      },
    ],
  },
  es: {
    name: 'Calculadora NAS/RAID: capacidad útil por nivel',
    slug: 'calculadora-nas-raid',
    seo: {
      metaTitle: 'Calculadora NAS y RAID: capacidad útil real | PratiGuide',
      metaDescription:
        'Calculadora de capacidad NAS/RAID: vea el espacio útil en RAID 0, 1, 5, 6 y 10, en TB y TiB, antes de comprar los discos de su homelab.',
      noIndex: false,
    },
    answer: {
      targetQuestion: '¿Cuánto espacio útil queda en RAID 0, 1, 5, 6 y 10 en un NAS?',
      directAnswer:
        'La capacidad útil de un NAS depende del nivel RAID y de la cantidad de discos: con cuatro discos de 8 TB obtiene 24 TB útiles (21,83 TiB) en RAID 5, o 16 TB útiles (14,55 TiB) en RAID 6 y RAID 10. Use la calculadora abajo para comparar protección, eficiencia y tolerancia a fallas antes de comprar.',
    },
    intro: makeLexicalParagraphs([
      'Elija la cantidad de discos y el tamaño de cada unidad para comparar RAID 0, 1, 5, 6 y 10 en TB decimales y TiB binarios. Todo el cálculo funciona localmente en su navegador, sin registro y sin guardar datos.',
    ]),
    faq: [
      {
        question: '¿Cuántos discos necesitan RAID 5, RAID 6 y RAID 10?',
        answer:
          'RAID 5 necesita como mínimo 3 discos y destina el equivalente a un disco para paridad. RAID 6 necesita como mínimo 4 discos y reserva el equivalente a dos discos para doble paridad. RAID 10 necesita al menos 4 discos y siempre un número par (4, 6, 8, 10 o 12) para formar pares espejo.',
      },
      {
        question: '¿Por qué mi NAS muestra menos espacio que el anunciado?',
        answer:
          'Los fabricantes miden los discos en terabytes decimales (1 TB = 10^12 bytes), mientras que los sistemas NAS muestran tebibytes binarios (1 TiB = 2^40 bytes, cerca de 0,9095 veces el valor en TB). Además, el sistema de archivos reserva un margen pequeño para metadatos. Es normal y no indica un disco dañado.',
      },
      {
        question: '¿RAID 5 o RAID 10 para un homelab: cuál conviene elegir?',
        answer:
          'Elija RAID 5 si busca aprovechar al máximo la capacidad útil para archivos multimedia, fotos y almacenamiento general con menor presupuesto. Elija RAID 10 si ejecuta máquinas virtuales, bases de datos o usa discos de 8 TB o más y prioriza reconstrucciones más rápidas aceptando perder la mitad del espacio bruto.',
      },
      {
        question: '¿RAID reemplaza una copia de seguridad?',
        answer:
          'No. RAID mantiene el NAS funcionando si falla un disco físico, pero no protege contra borrado accidental, ransomware, corrupción de archivos, robo o incendio. Cualquier archivo borrado o cifrado se replica al instante en todo el arreglo. Mantenga siempre respaldos externos siguiendo la regla de copia 3-2-1.',
      },
    ],
  },
}

// 1. Upsert Tool document as DRAFT (never publish!)
const existing = await payload.find({
  collection: 'tools',
  locale: 'pt',
  draft: true,
  overrideAccess: true,
  where: {
    or: [{ component: { equals: 'nas-raid' } }, { slug: { equals: 'calculadora-nas-raid' } }],
  },
  limit: 1,
  depth: 0,
})

let toolId
if (existing.docs[0]) {
  toolId = existing.docs[0].id
  await payload.update({
    collection: 'tools',
    id: toolId,
    locale: 'pt',
    draft: true,
    overrideAccess: true,
    data: {
      ...LOCALE_CONTENT.pt,
      type: 'calculator',
      component: 'nas-raid',
      category: categoryId,
      _status: 'draft',
    },
  })
} else {
  const created = await payload.create({
    collection: 'tools',
    locale: 'pt',
    draft: true,
    overrideAccess: true,
    data: {
      ...LOCALE_CONTENT.pt,
      type: 'calculator',
      component: 'nas-raid',
      category: categoryId,
      _status: 'draft',
    },
  })
  toolId = created.id
}

for (const loc of ['en', 'es']) {
  await payload.update({
    collection: 'tools',
    id: toolId,
    locale: loc,
    draft: true,
    overrideAccess: true,
    data: {
      ...LOCALE_CONTENT[loc],
      type: 'calculator',
      component: 'nas-raid',
      category: categoryId,
      _status: 'draft',
    },
  })
}

console.log('TOOL_DRAFT_SAVED:', { id: toolId, status: 'draft', component: 'nas-raid' })

// 2. Add a DRAFT edit on the NAS pillar article (#13) linking to this calculator (leaves published version untouched!)
const pillarLookup = await payload.find({
  collection: 'articles',
  locale: 'pt',
  draft: false,
  overrideAccess: true,
  where: { slug: { equals: 'nas-caseiro-o-que-e-para-que-serve-e-quando-vale-a-pena-montar' } },
  limit: 1,
  depth: 0,
  select: { id: true },
})

if (pillarLookup.docs[0]?.id) {
  const pillar = await payload.findByID({
    collection: 'articles',
    id: pillarLookup.docs[0].id,
    locale: 'pt',
    draft: true,
    overrideAccess: true,
  })
  const content = Array.isArray(pillar.content) ? structuredClone(pillar.content) : []
  const alreadyLinked = JSON.stringify(content).includes('/pt/calculadora-nas-raid')
  if (!alreadyLinked) {
    const richBlock = content.find((b) => b.blockType === 'richText' && b.body?.root?.children)
    if (richBlock) {
      richBlock.body.root.children.push({
        type: 'paragraph',
        format: '',
        indent: 0,
        version: 1,
        direction: null,
        textFormat: 0,
        textStyle: '',
        children: [
          {
            mode: 'normal',
            text: 'Antes de comprar os discos do seu servidor, simule o espaço útil real em TB e TiB para RAID 0, 1, 5, 6 e 10 na ',
            type: 'text',
            style: '',
            detail: 0,
            format: 0,
            version: 1,
          },
          {
            type: 'link',
            version: 3,
            fields: { url: '/pt/calculadora-nas-raid', newTab: false, linkType: 'custom' },
            format: '',
            indent: 0,
            direction: null,
            children: [
              {
                mode: 'normal',
                text: 'calculadora NAS/RAID do PratiGuide',
                type: 'text',
                style: '',
                detail: 0,
                format: 0,
                version: 1,
              },
            ],
          },
          {
            mode: 'normal',
            text: '.',
            type: 'text',
            style: '',
            detail: 0,
            format: 0,
            version: 1,
          },
        ],
      })
      await payload.update({
        collection: 'articles',
        id: pillar.id,
        locale: 'pt',
        draft: true,
        overrideAccess: true,
        context: { skipTranslation: true },
        data: { content },
      })
      console.log('NAS_PILLAR_DRAFT_LINK_ADDED:', { articleId: pillar.id, slug: pillar.slug })
    }
  } else {
    console.log('NAS_PILLAR_DRAFT_LINK_ALREADY_PRESENT:', { articleId: pillar.id })
  }
}

process.exit(0)
