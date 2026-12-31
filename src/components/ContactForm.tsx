import type { Locale } from '@/lib/site'

const copy: Record<
  Locale,
  {
    title: string
    name: string
    email: string
    subject: string
    message: string
    submit: string
    sent: string
    error: string
    subjects: Array<{ value: string; label: string }>
  }
> = {
  pt: {
    title: 'Enviar mensagem para o PratiGuide',
    name: 'Seu nome',
    email: 'Seu e-mail',
    subject: 'Assunto',
    message: 'Mensagem (inclua o link do artigo e o detalhe do caso)',
    submit: 'Enviar mensagem',
    sent: 'Mensagem recebida. Guarde o assunto e a data de hoje para localizar seu contato. Respondemos em até 5 dias úteis.',
    error: 'Preencha nome, e-mail válido, assunto e uma mensagem com pelo menos 10 caracteres.',
    subjects: [
      { value: 'correcao', label: 'Correção em um guia (prioridade)' },
      { value: 'pauta', label: 'Sugestão de pauta' },
      { value: 'duvida', label: 'Dúvida sobre um guia' },
      { value: 'lgpd', label: 'Meus dados (LGPD)' },
      { value: 'parceria', label: 'Parceria e imprensa' },
    ],
  },
  en: {
    title: 'Send a message to PratiGuide',
    name: 'Your name',
    email: 'Your email',
    subject: 'Subject',
    message: 'Message (include the article URL and relevant details)',
    submit: 'Send message',
    sent: 'Message received. Keep the subject and date for reference. We reply within 5 business days.',
    error: 'Please fill in your name, a valid email, subject, and a message of at least 10 characters.',
    subjects: [
      { value: 'correcao', label: 'Correction in a guide (priority)' },
      { value: 'pauta', label: 'Topic suggestion' },
      { value: 'duvida', label: 'Question about a guide' },
      { value: 'lgpd', label: 'My personal data (privacy)' },
      { value: 'parceria', label: 'Partnership and press' },
    ],
  },
  es: {
    title: 'Enviar mensaje a PratiGuide',
    name: 'Tu nombre',
    email: 'Tu correo electrónico',
    subject: 'Asunto',
    message: 'Mensaje (incluye la URL del artículo y los detalles)',
    submit: 'Enviar mensaje',
    sent: 'Mensaje recibido. Guarda el asunto y la fecha de hoy para seguimiento. Respondemos en hasta 5 días hábiles.',
    error: 'Completa tu nombre, un correo válido, el asunto y un mensaje de al menos 10 caracteres.',
    subjects: [
      { value: 'correcao', label: 'Corrección en una guía (prioridad)' },
      { value: 'pauta', label: 'Sugerencia de tema' },
      { value: 'duvida', label: 'Duda sobre una guía' },
      { value: 'lgpd', label: 'Mis datos personales (privacidad)' },
      { value: 'parceria', label: 'Alianza y prensa' },
    ],
  },
}

export function ContactForm({
  locale,
  sent,
  hasError,
  deliveryError,
}: {
  locale: Locale
  sent?: boolean
  hasError?: boolean
  deliveryError?: boolean
}) {
  const c = copy[locale]
  return (
    <section className="contact-box" aria-labelledby="contact-form-title">
      <h2 id="contact-form-title">{c.title}</h2>
      <p style={{ marginBottom: 16, fontSize: '0.94rem', color: '#475569' }}>
        {locale === 'en'
          ? 'Direct email: '
          : locale === 'es'
            ? 'Correo directo: '
            : 'E-mail direto: '}
        <a href="mailto:contato@pratiguide.com" style={{ color: '#097bed', fontWeight: 600 }}>
          contato@pratiguide.com
        </a>
      </p>
      {sent ? <p className="callout callout-tip">{c.sent}</p> : null}
      {hasError ? <p className="callout callout-warning">{c.error}</p> : null}
      {deliveryError ? <p className="callout callout-warning" role="alert">{
        locale === 'en' ? 'We could not send your message. Please try again or use the email address above.'
          : locale === 'es' ? 'No pudimos enviar tu mensaje. Inténtalo de nuevo o usa el correo indicado arriba.'
            : 'Não foi possível enviar sua mensagem. Tente novamente ou use o e-mail indicado acima.'
      }</p> : null}
      <form action="/api/contact" method="post" className="contact-form">
        <input type="hidden" name="locale" value={locale} />
        <input type="text" name="website" className="sr-only" tabIndex={-1} autoComplete="off" />
        <label>
          <span>{c.name}</span>
          <input type="text" name="name" required maxLength={120} />
        </label>
        <label>
          <span>{c.email}</span>
          <input type="email" name="email" required maxLength={160} />
        </label>
        <label>
          <span>{c.subject}</span>
          <select name="subject" defaultValue="correcao">
            {c.subjects.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span>{c.message}</span>
          <textarea name="message" rows={5} required minLength={10} maxLength={4000} />
        </label>
        <button type="submit">{c.submit}</button>
      </form>
    </section>
  )
}
