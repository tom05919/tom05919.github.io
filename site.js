const theme = document.querySelector('#theme')
const root = document.documentElement

function showThemeAction() {
  const next = root.dataset.theme === 'dark' ? 'light' : 'dark'
  theme.setAttribute('aria-label', 'Switch to ' + next + ' mode')
}
showThemeAction()
theme.hidden = false
theme.addEventListener('click', () => {
  root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark'
  showThemeAction()
  try { localStorage.setItem('theme', root.dataset.theme) } catch {}
})

const dialog = document.querySelector('dialog')
const clip = dialog.querySelector('video')
if (dialog.showModal) {
  for (const link of document.querySelectorAll('.replay')) {
    link.setAttribute('aria-haspopup', 'dialog')
    link.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
      event.preventDefault()
      dialog.showModal()
      clip.currentTime = 0
      clip.play().catch(() => {}) // Native controls remain available.
    })
  }
  dialog.querySelector('#close').addEventListener('click', () => dialog.close())
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close()
  })
  dialog.addEventListener('close', () => clip.pause())
}
