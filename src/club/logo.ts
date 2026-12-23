import { PlainError } from '../lib/problems'

const SIZE = 512

/** Shrinks a logo to a small PNG in the browser, so a phone photo of one doesn't fill the free storage. */
export async function shrinkLogo(file: File): Promise<Blob> {
  let image: ImageBitmap
  try {
    image = await createImageBitmap(file)
  } catch {
    throw new PlainError('That image couldn’t be opened. Use a PNG or JPG.')
  }
  const scale = Math.min(1, SIZE / Math.max(image.width, image.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(image.width * scale))
  canvas.height = Math.max(1, Math.round(image.height * scale))
  canvas.getContext('2d')!.drawImage(image, 0, 0, canvas.width, canvas.height)
  image.close()
  const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/png'))
  if (!blob) throw new PlainError('That image couldn’t be read. Try a different file.')
  return blob
}
