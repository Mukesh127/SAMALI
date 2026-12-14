import Hero from './sections/Hero'
import Applications from './sections/Applications'
import Access from './sections/Access'
import { usePageTitle } from '../../hooks/usePageTitle'

export default function HomePage() {
  usePageTitle()

  return (
    <>
      <Hero />
      <Applications />
      <Access />
    </>
  )
}
