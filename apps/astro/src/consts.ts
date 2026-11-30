export const DEFAULT_OUTPUT_FORMAT = 'webp'

export const DEFAULT_QUALITY = 80

export const SUPPORTED_FORMATS = ['jpeg', 'jpg', 'png', 'webp', 'avif'] as const

export const INPUT_FORMATS = [...SUPPORTED_FORMATS, 'tiff', 'tif'] as const
