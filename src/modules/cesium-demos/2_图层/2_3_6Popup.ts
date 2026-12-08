import * as Cesium from 'cesium'
import { ElButton } from 'element-plus'
import { h, render } from 'vue'

import { demoScope } from '../common/demoScope'

/** 2-3-6 Popup · 原文件 component/Two/Cesium2_3_6Popup.vue */
export default function start(viewer: Cesium.Viewer, signal?: AbortSignal) {
  const scope = demoScope(viewer, signal)
  try {
    scope.addEntity({
      name: '不贴地',
      position: Cesium.Cartesian3.fromDegrees(119.166493, 39.9060534),
      point: {
        show: true, // 可选
        pixelSize: 5, // 可选，大小
        color: Cesium.Color.RED, // 可选，颜色
        outlineWidth: 2, // 可选，变宽宽度
        outlineColor: Cesium.Color.WHITE, // 可选，边框颜色
      },
    })

    function showPopup(latitude: number, closable: boolean) {
      const position = Cesium.Cartesian3.fromDegrees(closable ? 119.166493 : 119, latitude)
      const panel = document.createElement('section')
      panel.style.cssText =
        'position:absolute;z-index:1;padding:12px;border:1px solid #75baff;border-radius:8px;background:#10213bea;color:white;font-size:13px;line-height:1.8;transform:translate(-50%,-105%)'
      const close = document.createElement('div')
      if (closable) {
        panel.append('数据点', close)
        close.style.float = 'right'
        render(
          h(
            ElButton,
            {
              size: 'small',
              onClick: () => {
                panel.hidden = true
              },
            },
            () => '关闭',
          ),
          close,
        )
      }
      for (const text of [
        '监控名称：中国银行(银河三路店)',
        '监控编号：' + Math.floor(Math.random() * 100),
        '监控类型：固定枪机',
        '监控状态：在线',
      ]) {
        const row = document.createElement('div')
        row.textContent = text
        panel.append(row)
      }
      viewer.container.append(panel)
      const remove = viewer.scene.postRender.addEventListener(() => {
        const pixel = Cesium.SceneTransforms.worldToWindowCoordinates(viewer.scene, position)
        const visible =
          pixel &&
          (viewer.scene.mode !== Cesium.SceneMode.SCENE3D ||
            Cesium.Cartesian3.dot(
              position,
              Cesium.Cartesian3.subtract(
                viewer.camera.positionWC,
                position,
                new Cesium.Cartesian3(),
              ),
            ) > 0)
        panel.style.display = visible ? 'block' : 'none'
        if (pixel) {
          panel.style.left = pixel.x + 'px'
          panel.style.top = pixel.y + 'px'
        }
      })
      scope.own(() => {
        remove()
        render(null, close)
        panel.remove()
      })
    }
    showPopup(39.9060534, true)
    showPopup(38, false)
    viewer.camera.setView({ destination: Cesium.Cartesian3.fromDegrees(119, 39, 520000) })
    viewer.scene.requestRender()
    return scope.cancel
  } catch (error) {
    scope.cancel()
    throw error
  }
}

// 原 Vue 脚本参考（保留原参数、注释和演示写法，密钥已移除）。
// import * as Cesium from 'cesium';
// import { onBeforeUnmount, onMounted, onUnmounted } from 'vue';
//
// import { dCesiumMap } from '@/views/Cesium/map/CesiumMap';
//
// import { Popup } from '../../typescript/popup';
//
// let dMap: dCesiumMap | undefined;
// let popup: Popup | undefined;
// let popup2: Popup | undefined;
// onMounted(() => {
//   dMap = new dCesiumMap('custom1-1-1Container', {
//     initImageryLayer: true,
//   });
//   if (!dMap.viewer) return;
//   dMap.viewer?.entities.add({
//     name: '不贴地',
//     position: Cesium.Cartesian3.fromDegrees(119.166493, 39.9060534),
//     point: {
//       show: true, // 可选
//       pixelSize: 5, // 可选，大小
//       color: Cesium.Color.RED, // 可选，颜色
//       outlineWidth: 2, // 可选，变宽宽度
//       outlineColor: Cesium.Color.WHITE, // 可选，边框颜色
//     },
//   });
//
//   popup = new Popup({
//     viewer: dMap.viewer,
//     className: 'd-popup-ctn',
//   });
//   popup.add({
//     geometry: Cesium.Cartesian3.fromDegrees(119.166493, 39.9060534),
//     content: {
//       header: '数据点',
//       content: `
//               <div><span>监控名称：</span><span>中国银行(银河三路店)</span></div>
//               <div><span>监控编号：</span><span>${parseInt(Math.random() * 100 + '')}</span></div>
//               <div><span>监控类型：</span><span>固定枪机</span></div>
//               <div><span>监控状态：</span><span>在线</span></div>
//                   `,
//     },
//     isClose: true,
//   });
//
//   //弹窗
//   popup2 = new Popup({
//     viewer: dMap.viewer,
//     className: 'd-popup-ctn',
//     html: function (header, content) {
//       return `
//             <div class="divpoint-wrap">
//             <div class="divpoint-center">
//             <div class="d-popup-content-ctn" >
//             <div class="d-popup-content" >
//             ${content}
//             </div>
//             </div>
//             </div>
//             </div>
//             <div class="directional"></div>
//             `;
//     },
//   });
//   popup2.add({
//     geometry: Cesium.Cartesian3.fromDegrees(119, 38),
//     content: {
//       content: `
//               <div><span>监控名称：</span><span>中国银行(银河三路店)</span></div>
//               <div><span>监控编号：</span><span>${parseInt(Math.random() * 100 + '')}</span></div>
//               <div><span>监控类型：</span><span>固定枪机</span></div>
//               <div><span>监控状态：</span><span>在线</span></div>
//                   `,
//     },
//     isClose: false,
//   });
// });
//
// onUnmounted(() => {
//   dMap = undefined;
//   popup = undefined;
//   popup2 = undefined;
// });
//
// onBeforeUnmount(() => {
//   popup?.closeAll();
//   popup2?.closeAll();
//   if (dMap) {
//     dMap.destroy();
//     dMap = undefined;
//   }
// });
