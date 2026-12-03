import { experimental_AstroContainer as AstroContainer } from 'astro/container'
import { describe, expect, it } from 'vitest'
import ShareLink from '@/components/ShareLink/ShareLink.astro'

describe('ShareLink', () => {
  it('renders a Share button the client script can bind to', async () => {
    const container = await AstroContainer.create()
    const html = await container.renderToString(ShareLink)

    expect(html).toContain('<button')
    expect(html).toContain('type="button"')
    expect(html).toContain('data-share-link')
    expect(html).toContain('Share')
  })

  it('announces the copied state through a polite live region', async () => {
    const container = await AstroContainer.create()
    const html = await container.renderToString(ShareLink)

    expect(html).toContain('share-link__status')
    expect(html).toContain('role="status"')
    expect(html).toContain('aria-live="polite"')
  })
})
