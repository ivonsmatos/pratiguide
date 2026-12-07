import Link from 'next/link'

export default function LocaleNotFound() {
  return (
    <main className="nxp-error-page">
      <div className="site-container nxp-error-inner">
        <div className="nxp-error-watermark" aria-hidden="true">
          404
        </div>
        <div className="nxp-error-content">
          <h1>Esta página não foi encontrada.</h1>
          <p>
            O endereço pode ter mudado ou o guia que você procura foi movido para uma nova rota.
            Volte para a página inicial ou use a busca para encontrar o assunto desejado.
          </p>
          <div className="nxp-error-actions">
            <Link className="nxp-btn-primary" href="/pt">
              Voltar para o início
            </Link>
            <Link className="nxp-btn-outline" href="/pt/busca">
              Explorar todos os guias
            </Link>
          </div>
        </div>
      </div>
    </main>
  )
}
