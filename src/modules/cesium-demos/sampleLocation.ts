import {
  Cartesian3,
  Cartographic,
  HeadingPitchRange,
  Math as CesiumMath,
  Matrix4,
  Rectangle,
  SceneMode,
  type Viewer,
} from 'cesium'

export const longitude = 120.122
export const latitude = 30.236
export const asset = (path: string) => `${import.meta.env.BASE_URL}demos/${path}`
export const referenceAsset = (path: string) => asset(`reference/${path}`)
export const parkPosition = (eastDegrees = 0, northDegrees = 0, height = 0) =>
  Cartesian3.fromDegrees(longitude + eastDegrees, latitude + northDegrees, height)
export const parkCartographic = (eastDegrees = 0, northDegrees = 0) =>
  Cartographic.fromDegrees(longitude + eastDegrees, latitude + northDegrees)
export const parkExtent = (eastDegrees: number, northDegrees: number) =>
  Rectangle.fromDegrees(
    longitude - eastDegrees,
    latitude - northDegrees,
    longitude + eastDegrees,
    latitude + northDegrees,
  )

export function locatePark(
  viewer: Viewer,
  range: number,
  { pitch = -52, height = 0 }: { pitch?: number; height?: number } = {},
) {
  if (viewer.scene.mode === SceneMode.SCENE3D) {
    viewer.camera.lookAt(
      parkPosition(0, 0, height),
      new HeadingPitchRange(0, CesiumMath.toRadians(pitch), range),
    )
    viewer.camera.lookAtTransform(Matrix4.IDENTITY)
  } else {
    const extent = range / 115_000
    viewer.camera.setView({ destination: parkExtent(extent, extent * 0.66) })
  }
  viewer.scene.requestRender()
}
