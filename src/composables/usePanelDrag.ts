// Keep pointer capture on the handle. Each panel owns its coordinate system and bounds.
export function usePanelDrag(
  position: () => { x: number; y: number } | undefined,
  move: (x: number, y: number) => void,
) {
  let drag: { id: number; x: number; y: number } | undefined

  function startDrag(event: PointerEvent) {
    if (drag || !event.isPrimary || event.button !== 0) return
    const origin = position()
    if (!origin) return
    const handle = event.currentTarget as HTMLElement
    handle.setPointerCapture(event.pointerId)
    drag = { id: event.pointerId, x: event.clientX - origin.x, y: event.clientY - origin.y }
  }

  function moveDrag(event: PointerEvent) {
    if (drag?.id === event.pointerId) move(event.clientX - drag.x, event.clientY - drag.y)
  }

  function endDrag(event: PointerEvent) {
    if (drag?.id === event.pointerId) drag = undefined
  }

  return { startDrag, moveDrag, endDrag }
}
