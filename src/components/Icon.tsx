import uiSpriteRaw from '../assets/icons/icons.svg?raw'
import pxSpriteRaw from '../assets/icons/icons-px.svg?raw'

// Prefix pixel sprite symbol IDs so they never collide with 24x24 UI sprite IDs
const pxSpritePrefixed = pxSpriteRaw.replace(/<symbol id="([^"]+)"/g, '<symbol id="px-$1"')

export type IconName =
  | 'home'
  | 'menu'
  | 'list'
  | 'grid'
  | 'arrow-right'
  | 'arrow-down'
  | 'arrow-left'
  | 'arrow-up'
  | 'chevron-right'
  | 'chevron-down'
  | 'chevron-left'
  | 'chevron-up'
  | 'more'
  | 'search'
  | 'filter'
  | 'sort'
  | 'plus'
  | 'minus'
  | 'close'
  | 'check'
  | 'edit'
  | 'copy'
  | 'trash'
  | 'send'
  | 'download'
  | 'upload'
  | 'refresh'
  | 'link'
  | 'pin'
  | 'lock'
  | 'unlock'
  | 'eye'
  | 'tag'
  | 'star'
  | 'heart'
  | 'bell'
  | 'warn'
  | 'info'
  | 'error'
  | 'question'
  | 'dot'
  | 'clock'
  | 'calendar'
  | 'note'
  | 'file'
  | 'folder'
  | 'image'
  | 'book'
  | 'chat'
  | 'code'
  | 'terminal'
  | 'chart'
  | 'user'
  | 'gear'
  | 'play'
  | 'pause'
  | 'stop'
  | 'mic'
  | 'volume'
  | 'mute'
  | 'headphones'
  | 'wave'
  | 'server'
  | 'cpu'
  | 'gpu'
  | 'wifi'
  | 'satellite'
  | 'globe'
  | 'cloud'
  | 'battery'
  | 'power'
  | 'branch'
  | 'bug'
  | 'robot'
  | 'keyboard'
  | 'sleep'
  | 'sun'
  | 'snow'
  | 'flame'
  | 'spruce'
  | 'coffee'
  | 'dumbbell'
  | 'dog'
  | 'vivi'

/** Mount both oatis-style v4.0 SVG sprites once inside the app root. */
export function IconSprite() {
  return (
    <div
      aria-hidden="true"
      style={{ display: 'none' }}
      dangerouslySetInnerHTML={{ __html: uiSpriteRaw + pxSpritePrefixed }}
    />
  )
}

interface IconProps {
  name: IconName
  size?: number
  className?: string
}

/** 24x24 geometric square-cap UI icon from oatis-style v4.0 icons.svg. */
export function Icon({ name, size = 16, className = '' }: IconProps) {
  return (
    <svg
      className={`icon ${className}`}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <use href={`#${name}`} />
    </svg>
  )
}

/** 9x9 pixel icon from oatis-style v4.0 icons-px.svg — use strictly inside .oled or brand wordmark. */
export function PixelIcon({ name, size = 9, className = '' }: IconProps) {
  return (
    <svg
      className={`px9 ${className}`}
      width={size}
      height={size}
      viewBox="0 0 9 9"
      aria-hidden="true"
    >
      <use href={`#px-${name}`} />
    </svg>
  )
}
