/// <reference types="vite/client" />

interface DeferredInstallPromptEvent extends Event {
  prompt(): Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

interface Window {
  deferredInstallPrompt?: DeferredInstallPromptEvent
}
