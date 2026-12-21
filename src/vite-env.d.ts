/// <reference types="vite/client" />

import type { WindowApi } from '../electron/preload/index'

export interface ViviCloudOptions {
  size?: number
  state?: 'idle' | 'listen' | 'talk' | 'think' | 'sleep' | 'annoyed' | 'happy' | 'glitch'
  theme?: 'auto' | 'carbon' | 'field'
  transparent?: boolean
  onDark?: boolean
  interactive?: boolean
}

export interface ViviCloudInstance {
  setState: (state: NonNullable<ViviCloudOptions['state']>) => void
  setVolume: (vol: number | null) => void
  poke: (x: number, y: number) => void
  surprise: () => void
  destroy: () => void
}

declare global {
  interface Window {
    api: WindowApi
    ViviCloud?: {
      create: (canvas: HTMLCanvasElement, options?: ViviCloudOptions) => ViviCloudInstance
      auto: () => void
    }
    OatisMotion?: {
      segmented: (host: Element) => void
      tabs: (tablist: Element) => void
      knob: (el: Element, onChange?: (value: number) => void) => void
      closeTopLayer: (el: Element) => Promise<void>
      auto: (scope?: ParentNode) => void
    }
  }
}

export {}
