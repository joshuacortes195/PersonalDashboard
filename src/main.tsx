import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/inter-tight/wght.css'
import '@fontsource/jetbrains-mono/latin-400.css'
import '@fontsource/jetbrains-mono/latin-500.css'
import './index.css'
import App from './App.tsx'
import { ready } from './lib/boot'
import { registerWorker } from './lib/push'
import { installInteractions } from './ui'

// turns on the press pulse, toggle squash and magnetic buttons for the whole app
installInteractions()

// turns on the service worker that shows push alerts
registerWorker()

// the fonts come first, so the logo doesn't change shape halfway through the opening
await ready(["700 1em 'Inter Tight Variable'", "400 1em 'JetBrains Mono'"])

// mounts the dashboard into the page
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
