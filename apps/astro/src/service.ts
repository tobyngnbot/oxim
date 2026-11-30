import type { ImageOutputFormat, LocalImageService } from 'astro'
import { baseService } from 'astro/assets'
import type { BaseServiceTransform, OximImageServiceConfig } from './types'
import { AstroError, AstroErrorData } from 'astro/errors'
import { FastResizeFilter, ResizeFit, Transformer } from '@napi-rs/image'
import { Effect } from 'effect'
import { getFileTypeFromBuffer } from '@oxim/utils'
import { DEFAULT_OUTPUT_FORMAT, INPUT_FORMATS } from './consts'
import { getSourceFormat, isInputFormat, isSupportedFormat, parseQualityProp } from './utils'

export const OximImageService: LocalImageService<OximImageServiceConfig> = {
  ...baseService,
  async validateOptions(options, imageConfig, logger) {
    const validated = await baseService.validateOptions!(options, imageConfig, logger)
    const sourceFormat = getSourceFormat(validated.src)

    if (sourceFormat && sourceFormat !== 'svg' && !isInputFormat(sourceFormat)) {
      validated.format = sourceFormat as ImageOutputFormat
    }

    return validated
  },
  async transform(inputBuffer, transformOptions, config, logger) {
    const transform = transformOptions as BaseServiceTransform

    const imageMeta = await Effect.runPromise(
      Effect.match(getFileTypeFromBuffer(inputBuffer), {
        onSuccess: (it) => it,
        onFailure: () => null,
      }),
    )

    if (!imageMeta) {
      throw new AstroError(AstroErrorData.NoImageMetadata.message(transform.src))
    }

    const bufferFormat = imageMeta.ext

    if (!isInputFormat(bufferFormat)) {
      if (transform.format && transform.format !== bufferFormat) {
        logger.warn(
          `Oxim only processes ${INPUT_FORMATS.join(', ')} images. "${transform.src}" is ${bufferFormat}, passing it through unchanged.`,
        )
      }
      return { data: inputBuffer, format: bufferFormat as ImageOutputFormat }
    }

    const outputFormat = transform.format ?? DEFAULT_OUTPUT_FORMAT

    if (!isSupportedFormat(outputFormat)) {
      logger.warn(
        `Oxim cannot output ${outputFormat} for "${transform.src}". Passing it through unchanged as ${bufferFormat}.`,
      )
      return { data: inputBuffer, format: bufferFormat }
    }

    const tx = new Transformer(inputBuffer)

    tx.rotate()

    if (transform.width && transform.height) {
      let fitType: ResizeFit

      switch (transform.fit) {
        case 'cover':
          fitType = ResizeFit.Cover
          break
        case 'fill':
          fitType = ResizeFit.Fill
          break
        default:
          fitType = ResizeFit.Inside
          break
      }

      tx.fastResize({
        width: Math.round(transform.width),
        height: Math.round(transform.height),
        fit: fitType,
        filter: FastResizeFilter.Lanczos3,
      })
    } else if (transform.height && !transform.width) {
      const { width: w, height: h } = await tx.metadata()
      const width = Math.round(transform.height * (w / h))

      tx.fastResize({
        width,
        height: Math.round(transform.height),
        filter: FastResizeFilter.Lanczos3,
      })
    } else if (transform.width) {
      tx.fastResize({
        width: Math.round(transform.width),
        filter: FastResizeFilter.Lanczos3,
      })
    }

    const serviceConfig = config.service.config
    let buffer: Buffer
    let quality: number

    switch (outputFormat) {
      case 'png':
        buffer = await tx.png(serviceConfig.png)
        break
      case 'avif':
        quality = parseQualityProp(transform.quality, serviceConfig.avif?.quality)
        buffer = await tx.avif({ ...serviceConfig.avif, quality })
        break
      case 'jpeg':
      case 'jpg':
        quality = parseQualityProp(transform.quality, serviceConfig.jpeg?.quality)
        buffer = await tx.jpeg(quality)
        break
      case 'webp':
        quality = parseQualityProp(transform.quality, serviceConfig.webp?.quality)
        buffer = await tx.webp(quality)
        break
    }

    return {
      data: buffer,
      format: outputFormat,
    }
  },
}

export default OximImageService
