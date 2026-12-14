import Hero from './sections/Hero'
import Intro from './sections/Intro'
import Applications from './sections/Applications'
import Access from './sections/Access'
import { usePageTitle } from '../../hooks/usePageTitle'

export default function HomePage() {
  usePageTitle()

  return (
    <>
      <Hero />
      <Intro />
      <Applications />
      <Access />
    </>
  )
}
