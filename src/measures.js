import furniture from './items.json'
import { fixtureItems } from './fixtures'
const items = [
  ...furniture,
  ...fixtureItems,
  { room: '客厅', name: '窗边狗窝', position: [4.61, 0.19, 1.34], size: [0.7, 0.48, 0.16] },
]
export function setupMeasures() {
  window.rackLabels = items.filter((x) => x.name.endsWith('层晾鞋架'))
  const modeButton = document.getElementById('measure')
  const panel = document.getElementById('measurePanel')
  const layer = document.getElementById('measureLayer')
  const search = document.getElementById('measureSearch')
  const roomSelect = document.getElementById('measureRoom')
  const list = document.getElementById('measureList')
  const count = document.getElementById('measureCount')
  const stage = document.getElementById('stage')
  const rooms = [...new Set(items.map((item) => item.room))]
  for (const room of rooms) {
    const option = document.createElement('option')
    option.value = room
    option.textContent = room
    roomSelect.append(option)
  }
  const nodes = items.map((item) => {
    const node = document.createElement('div')
    node.className = 'measure-tag'
    node.hidden = true
    node.innerHTML = '<strong></strong><small></small>'
    node.firstElementChild.textContent = item.name
    node.lastElementChild.textContent =
      item.note || `长 ${fmt(item.size[0])} · 宽 ${fmt(item.size[1])} · 高 ${fmt(item.size[2])}`
    layer.append(node)
    return node
  })
  let enabled = false
  function fmt(m) {
    return m >= 1 ? `${m.toFixed(2)} m` : `${Math.round(m * 1000) / 10} cm`
  }
  function renderList() {
    const query = search.value.trim().toLowerCase(),
      room = roomSelect.value
    const shown = items.filter(
      (item) =>
        (!room || item.room === room) &&
        (!query || `${item.room} ${item.name}`.toLowerCase().includes(query)),
    )
    count.textContent = `${shown.length} 件`
    list.replaceChildren()
    const dims = [
      ['次卧', '卧室 A', '9.1', '净宽 2.724 m × 进深 3.332 m'],
      ['和室', '卧室 B', '8.9', '窗边 2.724 m · 进深 3.332 m · 书桌侧 2.347 m'],
      ['主卧', '卧室 C', '12.7', '最宽 4.409 m · 进深 3.276 m · 床侧净宽 3.269 m'],
      ['客厅', '客餐厅及过道', '29.5', '入户侧原净长 8.414 m · 入户段进深 1.604 m'],
      ['厨房', '厨房', '5.4', '最大净宽 2.515 m · 外墙段进深 1.880 m'],
      ['卫浴', '卫生间', '3.0', '净宽 1.705 m × 进深 1.750 m'],
      ['阳台', '阳台 A', '3.9', '净宽 1.708 m × 进深 2.277 m'],
      ['阳台', '阳台 B', '4.9', '原净宽 1.397 m × 进深 3.518 m，已并入客厅'],
    ].filter(
      ([r, n]) =>
        (!room || r === room || (room === '餐厅' && r === '客厅')) &&
        (!query || (r + n + '户型图尺寸').includes(query)),
    )
    if (dims.length) {
      const group = document.createElement('details')
      group.open = !!room || !!query
      group.style.cssText = 'padding:8px 4px;font-size:12px;color:#513f2b'
      group.innerHTML =
        '<summary style="cursor:pointer">户型图尺寸' +
        (!room && !query ? ' · 8 区合计 77.4 ㎡' : '') +
        '</summary>' +
        dims
          .map(
            ([r, n, a, b]) =>
              '<div class="measure-row"><strong>' +
              n +
              (n.startsWith('卧室') ? ' · ' + r : '') +
              '</strong><span>' +
              a +
              ' ㎡</span><small>' +
              b +
              '</small></div>',
          )
          .join('') +
        '<small>面积取自原图，缺标边长按比例估算。床高从完成地面量至床垫顶，不含被褥。</small>'
      list.append(group)
    }

    for (const item of shown) {
      const row = document.createElement('div')
      row.className = 'measure-row'
      const title = document.createElement('strong')
      title.textContent = item.name
      const space = document.createElement('span')
      space.textContent = item.room
      const detail = document.createElement('small')
      detail.textContent = `长 ${fmt(item.size[0])} 宽 ${fmt(item.size[1])} 高 ${fmt(item.size[2])}`
      row.append(title, space, detail)
      if (item.note) {
        const sub = document.createElement('small')
        sub.textContent = item.note
        row.append(sub)
      }
      list.append(row)
    }
  }
  function setEnabled(value) {
    enabled = value
    panel.hidden = layer.hidden = !enabled
    modeButton.classList.toggle('active', enabled)
    modeButton.setAttribute('aria-pressed', String(enabled))
    if (enabled) renderList()
  }
  modeButton.onclick = () => setEnabled(!enabled)
  search.oninput = roomSelect.onchange = renderList
  document.getElementById('measureClose').onclick = () => setEnabled(false)
  const areaByIndex = [
    '客厅',
    '客厅',
    '餐厅',
    '主卧',
    '主卧',
    '主卧',
    '主卧',
    '次卧',
    '和室',
    '厨房',
    '卫浴',
    '阳台',
    '玄关',
    '卫浴',
    '和室',
    '餐厅',
    '客厅',
    '阳台',
    '餐厅',
    '厨房',
    '卫浴',
    '客厅',
    '卫浴',
    '次卧',
    '卫浴',
    '主卧',
    '客厅',
    '客厅',
  ]
  let previous = 0
  function frame(now) {
    requestAnimationFrame(frame)
    if (!enabled || now - previous < 70 || typeof window.measureProject !== 'function') return
    previous = now
    const state = window.tourState()
    const rect = stage.getBoundingClientRect()
    const available = [],
      area = areaByIndex[state.cur]
    items.forEach((item, index) => {
      const node = nodes[index]
      node.hidden = true
      if (state.mode === 'room' && item.room !== area) return
      const [nx, ny, nz] = window.measureProject(
        ...(item.name === '防水浴帘'
          ? [-2.426, 1.74, Number(document.body.dataset.bathZ || -0.125)]
          : item.name === '折叠方桌' && document.body.dataset.fold === '1'
            ? [4.24, 0.7, 0.95]
            : item.position),
      )
      if (!Number.isFinite(nx) || Math.abs(nx) > 1 || Math.abs(ny) > 1 || nz > 1 || nz < -1) return
      if (
        state.mode === 'room' &&
        Math.hypot(state.pos[0] - item.position[0], state.pos[2] - item.position[2]) > 4.5
      )
        return
      const px = ((nx + 1) * rect.width) / 2,
        py = ((1 - ny) * rect.height) / 2
      if (px < 65 || py < 48 || px > rect.width - 65 || py > rect.height - 65) return
      available.push({ index, px, py, priority: item.size[0] * item.size[1] })
    })
    available.sort((a, b) => b.priority - a.priority)
    const used = []
    for (const mark of available) {
      const width = state.mode === 'room' ? 152 : 139,
        height = 45
      if (
        used.some((other) => Math.abs(other.x - mark.px) < width && Math.abs(other.y - mark.py) < height)
      )
        continue
      const node = nodes[mark.index]
      node.hidden = false
      node.style.left = `${mark.px}px`
      node.style.top = `${mark.py}px`
      used.push({ x: mark.px, y: mark.py })
    }
  }
  requestAnimationFrame(frame)
  window.measureState = () => ({
    enabled,
    count: items.length,
    visible: nodes.filter((node) => !node.hidden).length,
  })
}
