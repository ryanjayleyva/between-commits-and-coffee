const COPIED_MESSAGE = 'Link copied'
const RESET_DELAY_MS = 2000

const copyToClipboard = async (text: string): Promise<boolean> => {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    return false
  }
}

const shareLink = async (button: HTMLButtonElement) => {
  const status = button.parentElement?.querySelector('.share-link__status')
  if (!status) return

  // Share the post itself, without any heading anchor or query string.
  const url = new URL(window.location.href)
  url.hash = ''
  url.search = ''

  const success = await copyToClipboard(url.toString())
  if (!success) return

  status.textContent = COPIED_MESSAGE
  window.setTimeout(() => {
    status.textContent = ''
  }, RESET_DELAY_MS)
}

// The module persists across client-side navigations. Bind the button
// again on every page load, since each post renders a fresh one.
const init = () => {
  document
    .querySelectorAll<HTMLButtonElement>('[data-share-link]')
    .forEach(button => {
      button.addEventListener('click', () => void shareLink(button))
    })
}

document.addEventListener('astro:page-load', init)

export {}
