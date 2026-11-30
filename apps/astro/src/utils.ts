import { DEFAULT_QUALITY, SUPPORTED_FORMATS } from './consts'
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
