import * as Cesium from 'cesium'

import { analysisScene } from '../common/analysisScene'
import { demoScope } from '../common/demoScope'

/** 5-2-1 视锥体 · component/Five/Cesium5_2_1Frustum.vue */
export default async function start(viewer: Cesium.Viewer, signal?: AbortSignal) {
  const scope = demoScope(viewer, signal)
  try {
    await analysisScene(viewer, scope, false)
    scope.check()
    // 创建视锥体及轮廓线
    function addFrustum(
      position: Cesium.Cartesian3,
      orientation: Cesium.Quaternion,
      fov: number,
      near: number,
      far: number,
      aspectRatio: number,
    ) {
      const frustum = new Cesium.PerspectiveFrustum({
        // 查看的视场角，绕Z轴旋转，以弧度方式输入
        fov: Cesium.Math.toRadians(fov),
        // 视锥体的宽度/高度
        aspectRatio: aspectRatio,
        // 近面距视点的距离
        near: near,
        // 远面距视点的距离
        far: far,
      })
      const instanceGeo: Cesium.GeometryInstance = new Cesium.GeometryInstance({
        geometry: new Cesium.FrustumGeometry({
          frustum: frustum,
          origin: position,
          orientation: orientation,
          vertexFormat: Cesium.VertexFormat.POSITION_ONLY,
        }),
        attributes: {
          color: Cesium.ColorGeometryInstanceAttribute.fromColor(
            new Cesium.Color(1.0, 0.0, 0.0, 0.3),
          ),
        },
      })
      const instanceGeoLine = new Cesium.GeometryInstance({
        geometry: new Cesium.FrustumOutlineGeometry({
          frustum: frustum,
          origin: position,
          orientation: orientation,
        }),
        attributes: {
          color: Cesium.ColorGeometryInstanceAttribute.fromColor(
            new Cesium.Color(1.0, 1.0, 1.0, 1),
          ),
        },
      })

      const primitive = new Cesium.Primitive({
        geometryInstances: [instanceGeo],
        appearance: new Cesium.PerInstanceColorAppearance({
          closed: true,
          flat: true,
        }),
        asynchronous: false,
      })

      const primitive1 = new Cesium.Primitive({
        geometryInstances: [instanceGeoLine],
        appearance: new Cesium.PerInstanceColorAppearance({
          closed: true,
          flat: true,
        }),
        asynchronous: false,
      })
      scope.primitives().add(primitive)
      scope.primitives().add(primitive1)

      // --------------------------获取顶点坐标---------------------------------------------------------
      const zb: Cesium.Geometry | undefined = Cesium.FrustumOutlineGeometry.createGeometry(
        instanceGeoLine.geometry as unknown as Cesium.FrustumOutlineGeometry,
      )
      const positions = zb?.attributes.position?.values || []
      console.log(positions)

      const temp = []
      for (let i = 0; i < positions.length; i += 3) {
        temp.push(positions.slice(i, i + 3))
      }
      console.log(temp)

      const result: unknown[] = []
      temp.forEach(function (chunk) {
        result.push(formatPositon(new Cesium.Cartesian3(chunk[0], chunk[1], chunk[2])))
      })
      console.log(result)
      // --------------------------获取顶点坐标---------------------------------------------------------
    }

    function _getOrientation(
      cameraPosition: Cesium.Cartesian3,
      position: Cesium.Cartesian3,
      viewer: Cesium.Viewer,
    ) {
      const e = cameraPosition,
        t = position,
        i = Cesium.Cartesian3.normalize(
          Cesium.Cartesian3.subtract(t, e, new Cesium.Cartesian3()),
          new Cesium.Cartesian3(),
        ),
        a = Cesium.Cartesian3.normalize(e, new Cesium.Cartesian3()),
        n = new Cesium.Camera(viewer.scene)
      n.position = e
      n.direction = i
      n.up = a

      const o = new Cesium.Cartesian3(),
        l = new Cesium.Matrix3(),
        u = new Cesium.Quaternion()
      const r = Cesium.Cartesian3.negate(n.rightWC, o)
      const d = l
      Cesium.Matrix3.setColumn(d, 0, r, d)
      Cesium.Matrix3.setColumn(d, 1, n.upWC, d)
      Cesium.Matrix3.setColumn(d, 2, n.directionWC, d)
      const c = Cesium.Quaternion.fromRotationMatrix(d, u)
      return c
    }

    /**
     * 格式化坐标点为可显示的可理解格式（如：经度x:123.345345、纬度y:31.324324、高度z:123.1）。
     * @param {Cesium.Cartesian3} position
     * */
    const formatPositon = function (position: Cesium.Cartesian3) {
      const carto = Cesium.Cartographic.fromCartesian(position)
      const result = { x: 0, y: 0, z: 0 }
      result.y = Number(Cesium.Math.toDegrees(carto.latitude).toFixed(6))
      result.x = Number(Cesium.Math.toDegrees(carto.longitude).toFixed(6))
      result.z = Number(carto.height.toFixed(1))
      return result
    }

    viewer.scene.globe.depthTestAgainstTerrain = true
    viewer.camera.setView({
      destination: Cesium.Cartesian3.fromDegrees(120, 30, 3000),
    })
    // 视锥体位置
    const qd = Cesium.Cartesian3.fromDegrees(120, 30, 1000)
    const zd = Cesium.Cartesian3.fromDegrees(125, 30, 0)

    const fov = 30 //上下角度
    const near = 10 // 进距离
    const far = 5000 //远距离
    const aspectRatio = 1.4 //横向比例
    addFrustum(qd, _getOrientation(qd, zd, viewer), fov, near, far, aspectRatio)

    return scope.cancel
  } catch (error) {
    scope.cancel()
    throw error
  }
}
