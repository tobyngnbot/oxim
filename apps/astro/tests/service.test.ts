import { describe, expect, it } from 'vite-plus/test'
import { Transformer } from '@napi-rs/image'
import type { ImageTransform } from 'astro'
import { OximImageService } from '../src/service'

const logger = { warn: () => {} } as never
const config = { service: { entrypoint: '', config: {} } } as never
const imageConfig = config

const pixels = () => Transformer.fromRgbaPixels(new Uint8Array(40 * 20 * 4).fill(200), 40, 20)
const gif = Buffer.from('R0lGODlhAQABAIAAAP///wAAACH5BAEAAAAALAAAAAABAAEAAAICRAEAOw==', 'base64')

const transform = (input: Uint8Array, options: Record<string, unknown>) =>
  OximImageService.transform(input, { src: 'image', ...options } as never, config, logger)

const outputFormat = async (src: ImageTransform['src']) =>
  (await OximImageService.validateOptions!({ src, width: 10, height: 10 }, imageConfig, logger))
    .format

const imported = (format: string) =>
  ({ src: `/image.${format}`, format, width: 10, height: 10 }) as ImageTransform['src']

describe('OximImageService.transform', () => {
  it('converts PNG to WebP by default and resizes it', async () => {
    const result = await transform(await pixels().png(), { width: 20 })
    const meta = await new Transformer(result.data).metadata()

    expect(result.format).toBe('webp')
    expect(meta.format).toBe('webp')
    expect(meta.width).toBe(20)
    expect(meta.height).toBe(10)
  })

  it('converts TIFF sources', async () => {
    const result = await transform(await pixels().tiff(), { format: 'jpeg' })

    expect(result.format).toBe('jpeg')
    expect((await new Transformer(result.data).metadata()).format).toBe('jpeg')
  })

  it('passes GIF sources through unchanged', async () => {
    const result = await transform(gif, { format: 'webp' })

    expect(result.format).toBe('gif')
    expect(result.data).toBe(gif)
  })

  it('returns the source unchanged for an unsupported output format', async () => {
    const png = await pixels().png()
    const result = await transform(png, { format: 'gif' })

    expect(result.format).toBe('png')
    expect(result.data).toBe(png)
  })
})

describe('OximImageService.validateOptions', () => {
  it('keeps the source format for GIF so the file extension matches its bytes', async () => {
    expect(await outputFormat(imported('gif'))).toBe('gif')
    expect(await outputFormat('https://example.com/a.GIF?v=1#x')).toBe('gif')
    expect(await outputFormat('data:image/gif;base64,R0lGOD')).toBe('gif')
  })

  it('uses the default output format for sources it can convert', async () => {
    expect(await outputFormat(imported('png'))).toBe('webp')
    expect(await outputFormat(imported('tiff'))).toBe('webp')
  })

  it('ignores dots in the hostname', async () => {
    expect(await outputFormat('https://example.com')).not.toBe('com')
    expect(await outputFormat('https://cdn.example.com/image?id=5')).not.toBe('com')
  })
})
