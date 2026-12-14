import { useEffect } from 'react'

const SITE = 'SAMALI · Ministry of Statistics & Programme Implementation'

export function usePageTitle(title?: string) {
  useEffect(() => {
    document.title = title ? `${title} · SAMALI` : SITE
  }, [title])
}
