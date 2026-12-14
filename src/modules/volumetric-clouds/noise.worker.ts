import { buildAtlasImage } from './noiseAtlas'

const image = buildAtlasImage(true)
self.postMessage(image, { transfer: [image.data.buffer] })
