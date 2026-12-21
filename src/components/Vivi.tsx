import { useEffect, useRef } from 'react'
import type { ViviCloudInstance, ViviCloudOptions } from '../vite-env'

interface ViviProps {
  state?: NonNullable<ViviCloudOptions['state']>
  size?: number
  transparent?: boolean
  onDark?: boolean
  interactive?: boolean
  className?: string
}

/** Thin React wrapper around oatis-style v4.0 ViviCloud canvas mascot. */
export function Vivi({
  state = 'idle',
  size = 84,
  transparent = true,
  onDark = false,
  interactive = true,
  className = ''
}: ViviProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const instanceRef = useRef<ViviCloudInstance | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || !window.ViviCloud) return

    const instance = window.ViviCloud.create(canvas, {
      size,
      state,
      theme: 'auto',
      transparent,
      onDark,
      interactive
    })
    instanceRef.current = instance

    return () => {
      instance.destroy()
      instanceRef.current = null
    }
    // Re-create only when structural canvas props change
  }, [size, transparent, onDark, interactive])

  useEffect(() => {
    instanceRef.current?.setState(state)
  }, [state])

  return (
    <canvas
      ref={canvasRef}
      width={size}
      height={size}
      className={className}
      data-vivi={state}
      data-vivi-size={size}
      data-vivi-transparent={transparent ? '' : undefined}
      data-vivi-dark={onDark ? '' : undefined}
      aria-hidden="true"
    />
  )
}
