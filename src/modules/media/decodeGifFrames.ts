import type { BillboardFrame } from './createAnimatedBillboard'

export async function decodeGifFrames(
  data: ArrayBuffer,
  signal?: AbortSignal,
): Promise<BillboardFrame[]> {
  signal?.throwIfAborted()
  if (typeof ImageDecoder === 'undefined' || !(await ImageDecoder.isTypeSupported('image/gif'))) {
    throw new Error('此浏览器不支持本地 GIF 解码。')
  }
  signal?.throwIfAborted()
  const decoder = new ImageDecoder({ type: 'image/gif', data, preferAnimation: true })
  try {
    await decoder.tracks.ready
    const count = decoder.tracks.selectedTrack?.frameCount ?? 0
    if (count < 1 || count > 180) throw new Error('请选择包含 1–180 帧的 GIF。')
    const frames: BillboardFrame[] = []
    let pixels = 0
    for (let index = 0; index < count; index++) {
      signal?.throwIfAborted()
      const { image } = await decoder.decode({ frameIndex: index })
      try {
        const { displayWidth, displayHeight } = image
        pixels += displayWidth * displayHeight
        if (pixels > 16_000_000) throw new Error('GIF 解码后图帧过大，请缩小分辨率。')
        const canvas = document.createElement('canvas')
        canvas.width = displayWidth
        canvas.height = displayHeight
        const ctx = canvas.getContext('2d')
        if (!ctx) throw new Error('无法创建 GIF 帧画布。')
        ctx.drawImage(image, 0, 0)
        frames.push({
          image: canvas,
          duration: Math.max(0.04, (image.duration ?? 100_000) / 1_000_000),
        })
      } finally {
        image.close()
      }
    }
    signal?.throwIfAborted()
    return frames
  } finally {
    decoder.close()
  }
}
