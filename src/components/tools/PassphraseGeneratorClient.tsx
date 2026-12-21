'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import type { Locale } from '@/lib/site'
import { calculatePassphraseEntropy } from '@/lib/toolsMath'

const WORDLISTS: Record<Locale, string[]> = {
  pt: [
    'abacate','abelha','abrigo','acorde','agosto','alegria','algodao','alicate','amarelo','amizade',
    'ancora','andorinha','anel','apito','arara','areia','armario','arvore','asfalto','atlas',
    'aurora','avela','azulejo','bacia','baleia','banana','bandeira','barco','bateria','beija',
    'berco','biscoito','bloco','bobina','bolacha','bolso','bonde','borboleta','bosque','botina',
    'brasa','brisa','broto','bussola','cabana','cabide','cacau','cadeado','caderno','cafeteira',
    'caixa','calca','caminho','camisa','caneca','canela','canoa','canto','capim','caracol',
    'carimbo','carroca','carta','casaco','cascata','castelo','cavalo','cebola','cedro','cenoura',
    'cerca','cereja','cesto','chaleira','chapeu','chave','chuva','ciclo','cidade','cimento',
    'cinto','claro','cobertor','cobra','codigo','coelho','colher','colina','cometa','concha',
    'copo','coral','corda','coruja','costa','cravo','cristal','curva','dados','dalia',
    'dedal','desenho','diario','disco','domingo','duna','eco','edital','eixo','elmo',
    'escada','escola','escudo','espelho','espiga','estrela','estrada','faca','farol','fazenda',
    'feijao','ferro','festa','fibra','figo','filtro','flauta','floresta','foguete','folha',
  ],
  en: [
    'acorn','almond','anchor','apple','apron','arrow','aspen','atlas','aurora','autumn',
    'badge','bakery','bamboo','banjo','barrel','basket','beacon','beaver','beetle','berry',
    'birch','blanket','blossom','boulder','branch','breeze','bridge','brook','bucket','button',
    'cabin','cactus','camera','candle','canyon','carpet','carrot','castle','cedar','cellar',
    'chalet','cherry','chisel','cider','circle','clover','cobalt','coffee','collar','comet',
    'compass','copper','coral','cottage','cotton','cradle','crater','creek','cricket','crystal',
    'dagger','daisy','desert','diamond','dolphin','donkey','drawer','drizzle','eagle','ember',
    'emerald','engine','falcon','feather','fennel','ferret','fiddle','filter','firefly','flannel',
    'flint','flower','forest','fossil','fountain','frost','funnel','galaxy','garden','garnet',
    'geyser','ginger','glacier','granite','gravel','guitar','hammer','harbor','harvest','hazel',
    'helmet','herbal','hollow','honey','horizon','icicle','igloo','indigo','island','ivory',
    'jacket','jasper','jigsaw','journal','jungle','juniper','kayak','kettle','kitten','ladder',
    'lagoon','lantern','laurel','lemon','leopard','library','lizard','locket','lumber','magnet',
  ],
  es: [
    'abeja','abrigo','acero','acorde','agosto','aguila','albahaca','alberca','aldea','alegria',
    'alfiler','algodon','alicate','almendra','alpaca','amapola','amarillo','amistad','ancla','andino',
    'anillo','antena','apodo','arado','arana','arbol','archivo','arena','armario','arroyo',
    'asfalto','astilla','atril','aurora','avena','avellana','azulejo','bahia','balcon','ballena',
    'bambu','banana','bandera','barco','barril','bateria','bellota','berro','bici','bigote',
    'blusa','bobina','bodega','bolillo','bolsa','bomba','bosque','botella','brasa','brisa',
    'broche','brujula','buho','butaca','cabana','cabello','cacao','cadena','caderno','cafetera',
    'caja','caldera','camino','camisa','campana','canasta','candado','canela','canoa','canto',
    'capullo','caracol','carbon','carpeta','carreta','carta','casco','cascada','castillo','cauce',
    'cebolla','cedro','cesta','cereza','chaleco','charco','chispa','choza','ciclo','cielo',
    'cigarra','cinta','ciruela','clavel','clima','cobre','cocina','codigo','cohete','colina',
    'cometa','concha','conejo','copa','coral','cuerda','coro','corteza','costa','cristal',
    'cuadro','cuarzo','cuchara','cueva','cumbre','dalia','dados','delfin','desierto','diario',
  ],
}

function secureRandomInt(maxExclusive: number): number {
  if (typeof window !== 'undefined' && window.crypto?.getRandomValues) {
    const arr = new Uint32Array(1)
    window.crypto.getRandomValues(arr)
    return arr[0] % maxExclusive
  }
  return Math.floor(Math.random() * maxExclusive)
}

export function PassphraseGeneratorClient({ locale }: { locale: Locale }) {
  const [wordCount, setWordCount] = useState(5)
  const [separator, setSeparator] = useState('-')
  const [capitalize, setCapitalize] = useState(true)
  const [includeNumber, setIncludeNumber] = useState(true)
  const [passphrase, setPassphrase] = useState('')
  const [copied, setCopied] = useState(false)

  const words = WORDLISTS[locale]

  const generate = useCallback(() => {
    const chosen: string[] = []
    for (let i = 0; i < wordCount; i++) {
      let w = words[secureRandomInt(words.length)]
      if (capitalize) w = w[0].toUpperCase() + w.slice(1)
      chosen.push(w)
    }
    if (includeNumber) {
      const idx = secureRandomInt(chosen.length)
      const num = 10 + secureRandomInt(89)
      chosen[idx] = `${chosen[idx]}${num}`
    }
    setPassphrase(chosen.join(separator))
    setCopied(false)
  }, [wordCount, separator, capitalize, includeNumber, words])

  useEffect(() => {
    generate()
  }, [generate])

  const entropy = useMemo(
    () =>
      calculatePassphraseEntropy({
        wordCount,
        poolSize: words.length,
        includeNumber,
        capitalize,
      }),
    [wordCount, words.length, includeNumber, capitalize],
  )

  const strengthLabel =
    entropy.strength === 'very_strong'
      ? locale === 'en'
        ? 'Very strong'
        : locale === 'es'
          ? 'Muy fuerte'
          : 'Muito forte'
      : entropy.strength === 'strong'
        ? locale === 'en'
          ? 'Strong'
          : locale === 'es'
            ? 'Fuerte'
            : 'Forte'
        : locale === 'en'
          ? 'Add 1-2 more words'
          : locale === 'es'
            ? 'Agregue 1-2 palabras'
            : 'Adicione 1-2 palavras'

  const handleCopy = async () => {
    if (!passphrase) return
    try {
      await navigator.clipboard.writeText(passphrase)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2400)
    } catch {
      setCopied(false)
    }
  }

  return (
    <div className="pg-tool-workspace">
      <section className="pg-tool-card">
        <h2 className="pg-tool-card-title">
          {locale === 'en' ? 'Passphrase options' : locale === 'es' ? 'Opciones de frase-clave' : 'Configuração da frase-senha'}
        </h2>
        <p className="pg-tool-card-sub">
          {locale === 'en'
            ? 'Generated 100% locally in your browser via Web Crypto API. Nothing is ever sent to any server.'
            : locale === 'es'
              ? 'Generada 100% localmente en su navegador con Web Crypto API. Nada sale de su dispositivo.'
              : 'Gerada 100% localmente no seu navegador via Web Crypto API. Nenhuma senha sai do seu aparelho.'}
        </p>

        <div className="pg-control-block">
          <div className="pg-control-header">
            <span className="pg-control-label">
              {locale === 'en' ? 'Number of words' : locale === 'es' ? 'Cantidad de palabras' : 'Quantidade de palavras'}
            </span>
            <span className="pg-control-readout">{wordCount}</span>
          </div>
          <div className="pg-pill-grid">
            {[4, 5, 6, 7, 8].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setWordCount(n)}
                className={wordCount === n ? 'pg-pill-btn is-active' : 'pg-pill-btn'}
              >
                {n} {locale === 'en' ? 'words' : locale === 'es' ? 'palabras' : 'palavras'}
              </button>
            ))}
          </div>
        </div>

        <div className="pg-control-block">
          <div className="pg-control-header">
            <span className="pg-control-label">
              {locale === 'en' ? 'Separator' : locale === 'es' ? 'Separador' : 'Separador'}
            </span>
          </div>
          <div className="pg-pill-grid">
            {[
              { val: '-', label: '- (hífen)' },
              { val: '.', label: '. (ponto)' },
              { val: '_', label: '_ (underline)' },
              { val: ' ', label: locale === 'en' ? 'Space' : locale === 'es' ? 'Espacio' : 'Espaço' },
            ].map((s) => (
              <button
                key={s.val}
                type="button"
                onClick={() => setSeparator(s.val)}
                className={separator === s.val ? 'pg-pill-btn is-active' : 'pg-pill-btn'}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        <div style={{ display: 'grid', gap: 10 }}>
          <label style={{ display: 'flex', gap: 10, alignItems: 'center', fontSize: '0.92rem' }}>
            <input type="checkbox" checked={capitalize} onChange={(e) => setCapitalize(e.target.checked)} />
            {locale === 'en' ? 'Capitalize each word' : locale === 'es' ? 'Mayúscula inicial en cada palabra' : 'Inicial maiúscula em cada palavra'}
          </label>
          <label style={{ display: 'flex', gap: 10, alignItems: 'center', fontSize: '0.92rem' }}>
            <input type="checkbox" checked={includeNumber} onChange={(e) => setIncludeNumber(e.target.checked)} />
            {locale === 'en' ? 'Include a random 2-digit number' : locale === 'es' ? 'Incluir un número de 2 dígitos' : 'Incluir um número aleatório de 2 dígitos'}
          </label>
        </div>
      </section>

      <section className="pg-tool-card">
        <h2 className="pg-tool-card-title">
          {locale === 'en' ? 'Your generated passphrase' : locale === 'es' ? 'Su frase-contraseña' : 'Sua frase-senha gerada'}
        </h2>
        <p className="pg-tool-card-sub">
          {locale === 'en'
            ? 'Ideal as your master password for Bitwarden, 1Password, KeePassXC or primary email.'
            : locale === 'es'
              ? 'Ideal como clave maestra en Bitwarden, 1Password, KeePassXC o correo principal.'
              : 'Ideal como senha mestra do gerenciador de senhas (Bitwarden, KeePassXC) ou e-mail principal.'}
        </p>

        <div
          style={{
            padding: '18px 16px',
            borderRadius: 12,
            background: '#0f172a',
            color: '#f8fafc',
            fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
            fontSize: '1.15rem',
            letterSpacing: '0.02em',
            wordBreak: 'break-word',
            marginBottom: 16,
          }}
        >
          {passphrase || '...'}
        </div>

        <div className="pg-kpi-grid">
          <div className="pg-kpi-card is-highlight">
            <span className="pg-kpi-label">{locale === 'en' ? 'Strength' : locale === 'es' ? 'Seguridad' : 'Força'}</span>
            <span className="pg-kpi-value" style={{ fontSize: '1.15rem' }}>
              {strengthLabel}
            </span>
            <span className="pg-kpi-sub">~{entropy.entropyBits} bits de entropia</span>
          </div>

          <div className="pg-kpi-card">
            <span className="pg-kpi-label">{locale === 'en' ? 'Length' : locale === 'es' ? 'Longitud' : 'Comprimento'}</span>
            <span className="pg-kpi-value">{passphrase.length}</span>
            <span className="pg-kpi-sub">{locale === 'en' ? 'characters' : locale === 'es' ? 'caracteres' : 'caracteres'}</span>
          </div>
        </div>

        <div className="pg-actions-row">
          <button type="button" onClick={handleCopy} className="pg-btn-teal">
            {copied
              ? locale === 'en'
                ? 'Copied'
                : locale === 'es'
                  ? 'Copiada'
                  : 'Copiada'
              : locale === 'en'
                ? 'Copy passphrase'
                : locale === 'es'
                  ? 'Copiar frase'
                  : 'Copiar frase-senha'}
          </button>
          <button type="button" onClick={generate} className="pg-btn-ghost">
            {locale === 'en' ? 'Generate new' : locale === 'es' ? 'Generar nueva' : 'Gerar outra'}
          </button>
        </div>
      </section>
    </div>
  )
}
