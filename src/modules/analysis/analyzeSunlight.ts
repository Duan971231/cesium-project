import {
  Cartesian3,
  type Cartographic,
  Ellipsoid,
  JulianDate,
  Matrix3,
  Simon1994PlanetaryPositions,
  Transforms,
} from 'cesium'

export function analyzeSunlight(
  position: Cartographic,
  start: JulianDate,
  hours = 24,
  intervalMinutes = 15,
) {
  if (
    !Number.isFinite(hours) ||
    hours <= 0 ||
    !Number.isFinite(intervalMinutes) ||
    intervalMinutes <= 0 ||
    (hours * 60) / intervalMinutes > 10_000
  ) {
    throw new RangeError('请使用有效的日照时长和采样间隔。')
  }
  const up = Ellipsoid.WGS84.geodeticSurfaceNormalCartographic(position)
  const origin = Ellipsoid.WGS84.cartographicToCartesian(position)
  const time = new JulianDate()
  const sun = new Cartesian3()
  const matrix = new Matrix3()
  const samples = []
  let sunlightHours = 0
  for (let offset = 0; offset < hours * 60; offset += intervalMinutes) {
    const width = Math.min(intervalMinutes, hours * 60 - offset)
    JulianDate.addSeconds(start, (offset + width * 0.5) * 60, time)
    Simon1994PlanetaryPositions.computeSunPositionInEarthInertialFrame(time, sun)
    Transforms.computeTemeToPseudoFixedMatrix(time, matrix)
    Matrix3.multiplyByVector(matrix, sun, sun)
    Cartesian3.subtract(sun, origin, sun)
    Cartesian3.normalize(sun, sun)
    const elevation = Math.asin(Math.max(-1, Math.min(1, Cartesian3.dot(sun, up))))
    if (elevation > 0) sunlightHours += width / 60
    samples.push({ hour: (offset + width * 0.5) / 60, elevation })
  }
  return { samples, sunlightHours }
}
