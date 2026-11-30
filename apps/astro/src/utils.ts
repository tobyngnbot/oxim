import { extname } from 'node:path'
import { DEFAULT_QUALITY, INPUT_FORMATS, SUPPORTED_FORMATS } from './consts'
import type { SupportedFormat } from './types'

export const parseQualityProp = (
  input: string | null | undefined,
  fallback: number = DEFAULT_QUALITY,
) => {
  if (input == null || input === '') return fallback

  const n = Number(input)

  if (Number.isFinite(n)) {
    return Math.min(100, Math.max(0, n))
  } else {
    switch (input) {
      case 'low':
        return 25
      case 'mid':
        return 50
      case 'high':
        return 80
      case 'max':
        return 100
      default:
        return fallback
    }
  }
}

export const isSupportedFormat = (format: string | undefined): format is SupportedFormat =>
  (SUPPORTED_FORMATS as readonly string[]).includes(format ?? '')

export const isInputFormat = (format: string | undefined) =>
  (INPUT_FORMATS as readonly string[]).includes(format ?? '')

export const getSourceFormat = (src: unknown) => {
  if (typeof src === 'string') {
    if (src.startsWith('data:')) return /^data:image\/([a-z0-9]+)/i.exec(src)?.[1]?.toLowerCase()
    return extname(new URL(src, 'file:///').pathname).slice(1).toLowerCase() || undefined
  }
  return (src as { format?: string } | undefined)?.format
}
