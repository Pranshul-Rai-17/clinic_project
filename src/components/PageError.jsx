import { Component, useLayoutEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import Button from './Button.jsx'
import useDocumentMeta from '../hooks/useDocumentMeta.js'
import { useLanguage } from '../context/LanguageContext'
import { translations } from '../data/translations'

function PageErrorMessage({ admin }) {
  const { language } = useLanguage()
  const t = translations[admin ? 'en' : language]
  const { pathname } = useLocation()
  const [status, setStatus] = useState('idle')
  const isHome = pathname === '/'
  const message = isHome ? t.pageErrorDescHome : t.pageErrorDesc
  const Wrapper = admin ? 'main' : 'section'

  // Only the pathname: Tracking keeps its private token after the # in the address.
  useDocumentMeta({ title: t.pageErrorTitle, description: message, path: pathname, noindex: true })

  // The next page sets its own metadata, but may still be loading. A layout effect, because
  // React only hides this page while the next one loads, and that does not end other effects.
  useLayoutEffect(() => {
    const robots = document.head.querySelector('meta[name="robots"]')
    robots?.setAttribute('content', 'noindex, nofollow')
    return () => robots?.setAttribute('content', 'index, follow')
  }, [])

  // Only when pressed, so it can never loop. React keeps a failed download until the page is
  // reloaded, and a reload also picks up a new version of the site. The site is checked first
  // so that without a connection the visitor stays here, not on the browser's offline page.
  const retry = async () => {
    if (status === 'trying') return
    setStatus('trying')
    try {
      const response = await fetch('/', {
        method: 'HEAD',
        cache: 'no-store',
        credentials: 'omit',
        signal: AbortSignal.timeout?.(10000),
      })
      if (!response.ok) throw new Error()
      window.location.reload()
    } catch {
      setStatus('failed')
    }
  }

  return (
    <Wrapper className="container-clinic pt-8 md:pt-16 pb-14 md:pb-24">
      <div role="alert">
        <h1 className="text-[2.25rem] md:text-[3.25rem] leading-[1.15] font-extrabold tracking-[-0.01em] max-w-[48rem]">
          {t.pageErrorTitle}
        </h1>
        <span aria-hidden="true" className="block w-10 h-0.5 mt-5 bg-madder" />
        <p className="mt-4 md:mt-5 text-lg md:text-[1.375rem] md:leading-[1.6] leading-relaxed text-ink max-w-[38rem]">
          {status === 'failed' ? t.pageErrorAgain : message}
        </p>
      </div>
      <div className="flex flex-wrap gap-3 mt-7">
        {/* Not `disabled`, which would drop keyboard focus. */}
        <Button onClick={retry} aria-disabled={status === 'trying'}>
          {status === 'trying' ? t.pageErrorTrying : t.pageErrorRetry}
        </Button>
        {!isHome && <Button as={Link} to="/" variant="outline">{t.pageErrorHome}</Button>}
      </div>
    </Wrapper>
  )
}

/** Shows a message in place of a page that could not be downloaded or drawn. */
export default class PageError extends Component {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    return this.state.failed ? <PageErrorMessage admin={this.props.admin} /> : this.props.children
  }
}
