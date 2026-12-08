import * as Cesium from 'cesium'

import { demoScope } from '../common/demoScope'

/** 2-4-12 PolygonGeometry · 原文件 component/Two/Primitive/Cesium2_4_12PolygonGeometry.vue */
export default function start(viewer: Cesium.Viewer, signal?: AbortSignal) {
  const scope = demoScope(viewer, signal)
  try {
    const primitives = scope.primitives()

    // 1. create a polygon from points
    const polygon = new Cesium.GeometryInstance({
      geometry: new Cesium.PolygonGeometry({
        polygonHierarchy: new Cesium.PolygonHierarchy(
          Cesium.Cartesian3.fromDegreesArray([
            93.0, 40.0, 91.0, 35.0, 96.0, 30.0, 91.0, 30.0, 89.0, 40.0,
          ]),
        ),
        // height: 0,
        // extrudedHeight: 0,
        // vertexFormat: Cesium.PerInstanceColorAppearance.VERTEX_FORMAT,
        // stRotation: 0,
        // granularity: Cesium.Math.RADIANS_PER_DEGREE,
        // perPositionHeight: false, // 是否使用positions中的高度
        // closeTop: true,
        // closeBottom: true,
        // arcType: Cesium.ArcType.GEODESIC,
      }),
      attributes: {
        color: Cesium.ColorGeometryInstanceAttribute.fromColor(Cesium.Color.RED),
      },
    })

    // 2. create a nested polygon with holes
    const polygonWithHole = new Cesium.GeometryInstance({
      geometry: new Cesium.PolygonGeometry({
        polygonHierarchy: new Cesium.PolygonHierarchy(
          Cesium.Cartesian3.fromDegreesArray([109.0, 30.0, 95.0, 30.0, 95.0, 40.0, 109.0, 40.0]),
          [
            new Cesium.PolygonHierarchy(
              Cesium.Cartesian3.fromDegreesArray([
                107.0, 31.0, 107.0, 39.0, 97.0, 39.0, 97.0, 31.0,
              ]),
              [
                new Cesium.PolygonHierarchy(
                  Cesium.Cartesian3.fromDegreesArray([
                    105.0, 33.0, 99.0, 33.0, 99.0, 37.0, 105.0, 37.0,
                  ]),
                  [
                    new Cesium.PolygonHierarchy(
                      Cesium.Cartesian3.fromDegreesArray([
                        103.0, 34.0, 101.0, 34.0, 101.0, 36.0, 103.0, 36.0,
                      ]),
                    ),
                  ],
                ),
              ],
            ),
          ],
        ),
      }),
      attributes: {
        color: Cesium.ColorGeometryInstanceAttribute.fromColor(Cesium.Color.RED),
      },
    })

    // 3. create extruded polygon
    const extrudedPolygon = new Cesium.GeometryInstance({
      geometry: new Cesium.PolygonGeometry({
        polygonHierarchy: new Cesium.PolygonHierarchy(
          Cesium.Cartesian3.fromDegreesArray([
            112.0, 40.0, 110.0, 35.0, 115.0, 30.0, 110.0, 30.0, 108.0, 40.0,
          ]),
        ),
        extrudedHeight: 300000,
      }),
      attributes: {
        color: Cesium.ColorGeometryInstanceAttribute.fromColor(Cesium.Color.RED),
      },
    })
    primitives.add(
      new Cesium.Primitive({
        geometryInstances: [polygon, polygonWithHole, extrudedPolygon],
        appearance: new Cesium.PerInstanceColorAppearance({
          flat: true, // 是否统一着色
          translucent: true,
          // closed: true,
          renderState: {
            lineWidth: Math.min(4.0, viewer.scene.maximumAliasedLineWidth),
          },
        }),
      }),
    )

    // outline
    // 1. create a polygon outline from points
    const polygonOutline = new Cesium.GeometryInstance({
      geometry: new Cesium.PolygonOutlineGeometry({
        polygonHierarchy: new Cesium.PolygonHierarchy(
          Cesium.Cartesian3.fromDegreesArray([
            93.0, 20.0, 91.0, 15.0, 96.0, 10.0, 91.0, 10.0, 89.0, 20.0,
          ]),
        ),
        // height: 0,
        // extrudedHeight: 0,
        // vertexFormat: Cesium.PerInstanceColorAppearance.VERTEX_FORMAT,
        // granularity: Cesium.Math.RADIANS_PER_DEGREE,
        // perPositionHeight: false,
        // arcType: Cesium.ArcType.GEODESIC,
      }),
      attributes: {
        color: Cesium.ColorGeometryInstanceAttribute.fromColor(Cesium.Color.RED),
      },
    })

    // 2. create a nested polygon with holes outline
    const polygonOutlineWithHole = new Cesium.GeometryInstance({
      geometry: new Cesium.PolygonOutlineGeometry({
        polygonHierarchy: new Cesium.PolygonHierarchy(
          Cesium.Cartesian3.fromDegreesArray([109.0, 10.0, 95.0, 10.0, 95.0, 20.0, 109.0, 20.0]),
          [
            new Cesium.PolygonHierarchy(
              Cesium.Cartesian3.fromDegreesArray([
                107.0, 11.0, 107.0, 19.0, 97.0, 19.0, 97.0, 11.0,
              ]),
              [
                new Cesium.PolygonHierarchy(
                  Cesium.Cartesian3.fromDegreesArray([
                    105.0, 13.0, 99.0, 13.0, 99.0, 17.0, 105.0, 17.0,
                  ]),
                  [
                    new Cesium.PolygonHierarchy(
                      Cesium.Cartesian3.fromDegreesArray([
                        103.0, 14.0, 101.0, 14.0, 101.0, 16.0, 103.0, 16.0,
                      ]),
                    ),
                  ],
                ),
              ],
            ),
          ],
        ),
      }),
      attributes: {
        color: Cesium.ColorGeometryInstanceAttribute.fromColor(Cesium.Color.RED),
      },
    })

    // 3. create extruded polygon outline
    const extrudedOutlinePolygon = new Cesium.GeometryInstance({
      geometry: new Cesium.PolygonOutlineGeometry({
        polygonHierarchy: new Cesium.PolygonHierarchy(
          Cesium.Cartesian3.fromDegreesArray([
            112.0, 20.0, 110.0, 15.0, 115.0, 10.0, 110.0, 10.0, 108.0, 20.0,
          ]),
        ),
        extrudedHeight: 300000,
      }),
      attributes: {
        color: Cesium.ColorGeometryInstanceAttribute.fromColor(Cesium.Color.RED),
      },
    })

    primitives.add(
      new Cesium.Primitive({
        geometryInstances: [polygonOutline, polygonOutlineWithHole, extrudedOutlinePolygon],
        appearance: new Cesium.PerInstanceColorAppearance({
          flat: true, // 是否统一着色
          translucent: true,
          // closed: true,
          renderState: {
            lineWidth: Math.min(4.0, viewer.scene.maximumAliasedLineWidth),
          },
        }),
      }),
    )
    viewer.camera.setView({ destination: Cesium.Cartesian3.fromDegrees(93, 35, 1600000) })
    viewer.scene.requestRender()
    return scope.cancel
  } catch (error) {
    scope.cancel()
    throw error
  }
}
