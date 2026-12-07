type Props = {
  currentPage: number
  totalPages: number
  buildHref: (page: number) => string
  ariaLabel?: string
}

function getPageNumbers(current: number, total: number): Array<number | 'ellipsis'> {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1)
  }
  const pages: Array<number | 'ellipsis'> = [1]
  const start = Math.max(2, current - 1)
  const end = Math.min(total - 1, current + 1)

  if (start > 2) pages.push('ellipsis')
  for (let p = start; p <= end; p += 1) {
    pages.push(p)
  }
  if (end < total - 1) pages.push('ellipsis')
  pages.push(total)
  return pages
}

export function PortalPagination({
  currentPage,
  totalPages,
  buildHref,
  ariaLabel = 'Paginação',
}: Props) {
  if (totalPages <= 1) return null
  const pages = getPageNumbers(currentPage, totalPages)

  return (
    <nav className="nxp-pagination" aria-label={ariaLabel}>
      {currentPage > 1 ? (
        <a className="nxp-page-btn" href={buildHref(currentPage - 1)} aria-label="Página anterior">
          ‹
        </a>
      ) : (
        <span className="nxp-page-btn disabled" aria-disabled="true">
          ‹
        </span>
      )}

      {pages.map((item, idx) =>
        item === 'ellipsis' ? (
          <span className="nxp-page-ellipsis" key={`el-${idx}`} aria-hidden="true">
            …
          </span>
        ) : item === currentPage ? (
          <span className="nxp-page-btn active" aria-current="page" key={`p-${item}`}>
            {item}
          </span>
        ) : (
          <a className="nxp-page-btn" href={buildHref(item)} key={`p-${item}`}>
            {item}
          </a>
        ),
      )}

      {currentPage < totalPages ? (
        <a className="nxp-page-btn" href={buildHref(currentPage + 1)} aria-label="Próxima página">
          ›
        </a>
      ) : (
        <span className="nxp-page-btn disabled" aria-disabled="true">
          ›
        </span>
      )}
    </nav>
  )
}
