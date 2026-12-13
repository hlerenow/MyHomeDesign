export function setupScroll() {
  const bar = document.getElementById('views')
  bar.setAttribute('aria-label', '视角选择，可左右滚动')
  let drag = null,
    suppress = false
  bar.addEventListener(
    'wheel',
    (e) => {
      if (e.ctrlKey || bar.scrollWidth <= bar.clientWidth) return
      const delta = Math.abs(e.deltaX) >= Math.abs(e.deltaY) ? e.deltaX : e.deltaY
      if (!delta) return
      e.preventDefault()
      e.stopPropagation()
      bar.scrollLeft += delta * (e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? bar.clientWidth * 0.85 : 1)
    },
    { passive: false },
  )
  bar.addEventListener('pointerdown', (e) => {
    suppress = false
    if (
      e.pointerType === 'touch' ||
      e.button !== 0 ||
      !e.isPrimary ||
      bar.scrollWidth <= bar.clientWidth
    )
      return
    drag = { id: e.pointerId, x: e.clientX, left: bar.scrollLeft }
    e.target.setPointerCapture(e.pointerId)
  })
  bar.addEventListener('pointermove', (e) => {
    if (!drag || drag.id !== e.pointerId) return
    const distance = drag.x - e.clientX
    if (!suppress && Math.abs(distance) < 5) return
    suppress = true
    bar.classList.add('dragging')
    bar.scrollLeft = drag.left + distance
  })
  function finish(e) {
    if (drag && drag.id === e.pointerId) {
      drag = null
      bar.classList.remove('dragging')
    }
  }
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'])
    bar.addEventListener(type, finish)
  bar.addEventListener(
    'click',
    (e) => {
      if (suppress && e.detail) {
        e.preventDefault()
        e.stopImmediatePropagation()
        suppress = false
      }
    },
    true,
  )
}
