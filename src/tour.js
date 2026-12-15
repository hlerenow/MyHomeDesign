import { buildFridge } from './fridge'
import { createPet } from './pet'
import { addFixtures } from './fixtures'
import { startAssembly, duration, cueTime } from './assembly'
import { addPaperHolder } from './paperHolder'
import { lightScene } from './lighting'
import { viewpoints } from './views'
import {
  WebGLRenderer,
  Vector3,
  DoubleSide,
  BackSide,
  Color,
  ACESFilmicToneMapping,
  PCFShadowMap,
  RepeatWrapping,
  SRGBColorSpace,
  AdditiveBlending,
  Mesh,
  MeshLambertMaterial,
  MeshStandardMaterial,
  MeshBasicMaterial,
  WebGLRenderTarget,
  CanvasTexture,
  TextureLoader,
  MathUtils,
  BufferGeometry,
  BufferAttribute,
  PlaneGeometry,
  SphereGeometry,
  Group,
  Scene,
  PerspectiveCamera,
  HemisphereLight,
  DirectionalLight,
  PointLight,
} from 'three'
import layout from './layout.json'
import plugs from './plugs.json'
const assets = Object.fromEntries(
  Object.entries({
    wood: 'wood.jpg',
    cloth: 'cloth.jpg',
    rug: 'rug.jpg',
    plaster: 'plaster.jpg',
    lake: 'lake.png',
    trees: 'trees.png',
  }).map(([k, v]) => [k, import.meta.env.BASE_URL + v]),
)
export function startTour(onViewChange, night = false) {
  function setNight(value) {
    night = value
    lightScene({ renderer, sun, sky, lamps, scene, layers, night, top: mode === 'top', projecting })
    if (consoleWash) consoleWash.material.opacity = projecting ? 0.025 : night ? 0.48 : 0.21
    fixtureGlass.emissiveIntensity = projecting ? 0.035 : night ? 1.6 : 1.1
    renderer.shadowMap.needsUpdate = true
    dirty = true
  }
  var element = (i) => document.getElementById(i),
    stage = element('stage'),
    scene,
    renderer,
    camera,
    ready = !1,
    mode = 'top',
    currentView = 0,
    projecting = !1,
    azimuth = 0.135,
    elevation = 1.345,
    zoom = 1,
    yaw,
    pitch,
    eye = new Vector3(),
    layers = {},
    sun,
    sky,
    lamps = [],
    fixtureGlass,
    consoleWash,
    dirty = !0,
    pointers = {},
    keys = {},
    stick = [0, 0],
    pinch = 0
  var clamp = MathUtils.clamp,
    show = (i, t) => (element(i).hidden = !t),
    resetInput = () => {
      clearTurn()
      pitchStep = 0
      ;((keys = {}), (stick = [0, 0]), (element('knob').style.transform = 'none'), (pointers = {}))
    }
  function to(i, t, e) {
    ;((element('kicker').textContent = i),
      (element('title').textContent = t),
      (element('sub').textContent = e))
  }
  const keyboardTurnSpeed = MathUtils.degToRad(90)
  const walkTurnLimit = MathUtils.degToRad(150)
  const pitchLimit = MathUtils.degToRad(30)
  const limitPitch = (angle) => clamp(angle, -pitchLimit, pitchLimit)
  const tapAngle = MathUtils.degToRad(3)
  let pitchStep = 0,
    holdAfter = 0
  let turnX = 0,
    turnY = 0
  function clearTurn() {
    turnX = turnY = 0
  }
  function applyTurn(dt) {
    const horizontal = (keys.ArrowRight || 0) - (keys.ArrowLeft || 0)
    const vertical = (keys.ArrowUp || 0) - (keys.ArrowDown || 0)
    if (horizontal || vertical) {
      const step = (keyboardTurnSpeed * dt) / Math.hypot(horizontal, vertical)
      if (mode === 'top') {
        azimuth += horizontal * step
        elevation = clamp(elevation + vertical * step, 0.21, 1.558)
        dirty = true
        return
      }
      turnX += horizontal * step
      if (performance.now() >= holdAfter && !pitchStep) turnY += vertical * step
    }
    if (mode !== 'room') return
    // Finish a short key tap even when keyup arrives before the next frame.
    const tap = clamp(pitchStep, -walkTurnLimit * dt, walkTurnLimit * dt)
    turnY += tap
    const length = Math.hypot(turnX, turnY)
    if (!length) {
      pitchStep = 0
      return
    }
    // One angular budget per frame, shared by keyboard and pointer input.
    const scale = Math.min(1, (walkTurnLimit * dt) / length)
    yaw += turnX * scale
    pitchStep -= tap * scale
    pitch = limitPitch(pitch + turnY * scale)
    // Discard excess motion so a flick never queues more rotation.
    clearTurn()
    dirty = true
  }
  let introElapsed = 0
  let intro = 0
  function stopIntro() {
    if (!intro) return
    azimuth -= intro * 0.58
    elevation -= intro * 0.48
    zoom /= 1 + intro * 0.38
    intro = 0
    renderer.domElement.style.opacity = '1'
    dirty = true
  }
  function replay() {
    overview()
    introElapsed = 0
    intro = 1
  }
  let assembly = null
  function endAssembly() {
    if (!assembly) return
    assembly.dispose()
    assembly = null
    setNight(night)
    document.body.classList.remove('assembling')
    element('sub').textContent = '三室两厅　·　珍珠白与浅橡木'
    element('assemble').setAttribute('aria-pressed', 'false')
    renderer.shadowMap.needsUpdate = true
    dirty = true
  }
  function assemble() {
    if (assembly) return endAssembly()
    if (powerMode) togglePower(false)
    if (window.measureState().enabled) element('measureClose').click()
    if (mode !== 'top' || detailMode || intro) overview()
    assembly = startAssembly(scene, layers)
    dirty = true
    document.body.classList.add('assembling')
    element('assemble').setAttribute('aria-pressed', 'true')
    element('pauseBuild').textContent = '暂停'
    element('sub').textContent = '地面铺设'
  }
  function pauseBuild(paused) {
    if (!assembly) return
    assembly.paused = paused
    element('pauseBuild').textContent = paused ? '播放' : '暂停'
  }
  element('pauseBuild').onclick = () => pauseBuild(!assembly?.paused)
  element('seekBuild').oninput = (e) => {
    if (!assembly) return
    pauseBuild(true)
    assembly.time = Number(e.target.value)
    dirty = true
  }
  function setMode(i) {
    endAssembly()
    stopIntro()
    if (nicheCut) setNicheCut(false)
    detailMode = false
    element('petFocus').textContent = '看小狗'
    element('basin').textContent = '洗漱台'
    element('detail').textContent = '厨房入口'
    ;(resetInput(),
      (mode = i),
      (document.body.className = i + (powerMode ? ' plugMode' : '')),
      show('act', i !== 'photo'),
      show('hint', i !== 'photo'),
      show('stick', i === 'room'),
      show('plan', i === 'room'),
      renderer && (renderer.domElement.style.visibility = i === 'photo' ? 'hidden' : 'visible'),
      (dirty = !0))
  }
  function syncScene() {
    if (!ready) return
    if (powerMode) syncPlugMode()
    let i = mode === 'top'
    if (roofSlab) roofSlab.visible = !i
    for (const mat of trimPanels) {
      mat.transparent = i
      mat.opacity = i ? 0.16 : 1
      mat.depthWrite = !i
      mat.needsUpdate = true
    }
    if (softShade) softShade.emissive.setRGB(1.95, 1.62, 1.2).multiplyScalar(projecting ? 0.035 : 1)
    ;((layers.inside.visible = true),
      (layers.walls.scale.y = 1),
      (layers.doors.visible = true),
      (layers.doors.scale.y = 1),
      (layers.movie.visible = projecting && currentView === 1),
      (layers.bedmovie.visible = projecting && currentView === 3),
      (layers.bg.visible = i),
      (layers.scape.visible = !i),
      setNight(night),
      (renderer.shadowMap.needsUpdate = !0),
      (element('project').textContent = projecting
        ? '收起幕布'
        : guestRoom()
          ? '次卧投影'
          : mode === 'room' && [3, 4, 5, 6, 25].includes(currentView)
            ? '主卧投影'
            : '客厅投影'),
      element('project').classList.toggle('active', projecting),
      resize())
  }
  let detailMode = false
  element('basin').onclick = () => {
    if (!ready) return
    if (detailMode === 2) {
      overview()
      return
    }
    overview()
    detailMode = 2
    azimuth = 3.14
    elevation = 1.42
    zoom = 1
    element('basin').textContent = '返回全屋'
    to('03    /    DETAIL', '洗漱台', '圆角矩形盆 · 97.5 × 34 cm')
    dirty = true
  }
  element('detail').onclick = () => {
    if (!ready) return
    if (detailMode) {
      overview()
      return
    }
    overview()
    detailMode = true
    azimuth = 2.74
    elevation = 1.09
    zoom = 1
    element('detail').textContent = '返回全屋'
    to('02    /    DETAIL', '厨房入口', '亚麻门帘 · 近 1.2 米操作台')
    element('hint').textContent = '拖动旋转 · 滚轮缩放 · 选择玄关进入'
    dirty = true
  }
  function overview() {
    ready &&
      (setMode('top'),
      (azimuth = 0.135),
      (elevation = 1.345),
      (zoom = 1),
      (projecting = !1),
      onViewChange(-1),
      to('01    /    AXONOMETRIC', '全屋鸟瞰', '三室两厅　\xB7　珍珠白与浅橡木'),
      (element('hint').textContent = '拖动旋转　\xB7　滚轮或双指缩放　\xB7　选择房间进入'),
      syncScene())
  }
  function enterRoom(i, t = !1) {
    if (!ready) return
    ;((currentView = i), setMode('room'), (projecting = t))
    if (i === 10 || i === 20 || i === 22) setBath(true)
    if (i === 24) setBath(false)
    guestSeat = t && i === 7
    let [e, n, s, r, a, o, c, l] = guestSeat
      ? ['次卧观影', -2.995, -3.16, 1.083, -0.74, -3.16, 1.468, '80 英寸 · 16∶9']
      : t && i === 3
        ? ['主卧观影', 3.259, -2.19, 1.136, 3.25, 0.08, 1.426, '76 英寸　\xB7　16∶9']
        : t
          ? ['观影', 1.93, 1.982, 1.206, 1.93, 3.99, 1.359, '100 英寸　\xB7　16∶9']
          : viewpoints[i]
    ;(eye.set(n, r, s),
      (yaw = Math.atan2(a - n, s - o)),
      (pitch = limitPitch(Math.atan2(c - r, Math.hypot(a - n, o - s)))),
      to(String(i + 1).padStart(2, '0') + '    /    TOUR', e, l),
      onViewChange(i),
      (element('hint').textContent =
        t && (i === 3 || i === 7)
          ? '拖动环视　\xB7　移动退出床上观影　\xB7　空格收起幕布'
          : 'WASD 移动 · 方向键或拖动环视'),
      syncScene())
  }
  function resize() {
    if (!renderer) return
    let i = stage.clientWidth,
      t = stage.clientHeight
    ;(renderer.setSize(i, t),
      (camera.aspect = i / t),
      (camera.fov =
        mode === 'top'
          ? 33
          : currentView === 16
            ? nicheCut
              ? 112
              : 86
            : currentView === 20
              ? 85
              : currentView === 18
                ? 97
                : currentView === 19
                  ? 92
                  : currentView === 11
                    ? 104
                    : currentView === 12
                      ? 87
                      : currentView === 0
                        ? 82
                        : currentView === 15
                          ? 79
                          : currentView === 14
                            ? 88
                            : currentView === 8
                              ? 85
                              : clamp((2 * Math.atan(0.792 / camera.aspect) * 180) / Math.PI, 62, 94)),
      camera.updateProjectionMatrix(),
      (dirty = !0))
  }
  const plugPanel = element('plugPanel')
  const plugLayer = element('plugLayer')
  const plugSelect = element('plugSelect')
  const plugList = element('plugList')
  const plugLines = element('plugLines')
  let powerMode = false,
    plugChoice = -1,
    plugPrev = '',
    plugSet = [],
    plugCX = 0,
    plugCZ = 0,
    plugSpan = 0
  const rayAreas = [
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
    ],
    plugRays = []
  let rayArea = '',
    rayLastMode = '',
    rayLastBe = -1
  function buildRays(geo, key) {
    const layer = ['座框', '象牙面板', '插孔'].indexOf(key)
    if (layer < 0) return
    let offset = 0
    plugs.forEach(([, , n], i) => {
      const count = 36 * [1, n, n * 5][layer]
      const sub = new BufferGeometry()
      for (const attr of ['position', 'normal']) sub.setAttribute(attr, geo.getAttribute(attr))
      sub.setDrawRange(offset, count)
      offset += count
      const mat = new MeshBasicMaterial({
        color: 0x48ebd3,
        side: DoubleSide,
        transparent: true,
        opacity: [0.66, 0.55, 0.97][layer],
        depthWrite: false,
        depthTest: false,
      })
      const ray = new Mesh(sub, mat)
      ray.visible = false
      ray.renderOrder = 900 + layer
      ray.frustumCulled = false
      ray.userData = {
        i,
        layer,
      }
      scene.add(ray)
      plugRays.push(ray)
    })
  }
  function refreshRays() {
    for (const m of plugRays) {
      const { i, layer } = m.userData
      m.visible = mode === 'room' && powerMode && plugSet.includes(i)
      m.material.color.set(
        (i === plugChoice ? [0xff7d24, 0xffcf80, 0x622908] : [0x0b7b74, 0x8effeb, 0x10332d])[layer],
      )
    }
  }
  function compactPlugs(b) {
    plugPanel.classList.toggle('compact', b)
    element('plugFold').textContent = b ? '清单' : '收起'
    plugPrev = ''
  }
  element('plugFold').onclick = () => compactPlugs(!plugPanel.classList.contains('compact'))
  function syncPlugMode() {
    rayLastBe = currentView
    rayLastMode = mode
    rayArea = rayAreas[currentView] || '客厅'
    plugChoice = -1
    plugSelect.value = mode === 'room' ? rayArea : '全屋'
    compactPlugs(mode === 'room')
    plugRefresh()
    plugList.scrollTop = 0
  }
  function facePlug(i) {
    const [, , , x, y, z] = plugs[i]
    yaw = Math.atan2(x - eye.x, eye.z - z)
    pitch = limitPitch(Math.atan2(y - eye.y, Math.hypot(x - eye.x, z - eye.z)))
    compactPlugs(true)
    dirty = true
  }
  const plugRooms = ['全屋', ...new Set(plugs.map((a) => a[0]))]
  plugRooms.forEach((t) => plugSelect.add(new Option(t, t)))
  const plugID = (i) => String(i + 1).padStart(2, '0')
  const plugNodes = plugs.map(([room, name, n, , y, , use, note], i) => {
    const dot = document.createElement('button'),
      row = document.createElement('button')
    dot.textContent = plugID(i)
    dot.title = room + ' · ' + name + ' × ' + n
    plugLayer.append(dot)
    row.innerHTML =
      '<i>' +
      plugID(i) +
      '</i><span>' +
      room +
      ' · ' +
      name +
      ' × ' +
      n +
      '<small>' +
      use +
      ' · ' +
      Math.round(y * 1000) +
      ' mm</small></span>'
    row.title = note
    plugList.append(row)
    row.onclick = dot.onclick = (ev) => {
      plugChoice = i
      if (mode === 'top') plugSelect.value = room
      plugRefresh()
      row.scrollIntoView({
        block: 'nearest',
      })
      if (mode === 'room' && ev.currentTarget === row) facePlug(i)
    }
    return {
      row,
      dot,
    }
  })
  function plugRefresh() {
    plugSet = []
    let total = 0,
      netCount = 0
    plugNodes.forEach(({ row, dot }, i) => {
      const v = plugs[i],
        ok =
          mode === 'room' && currentView === 16 && plugSelect.value === '客厅'
            ? v[1].startsWith(nicheCut ? '电视墙冰箱侧' : '电视墙窗侧')
            : plugSelect.value === '全屋' || plugSelect.value === v[0]
      row.hidden = dot.hidden = !ok
      row.classList.toggle('chosen', i === plugChoice)
      dot.classList.toggle('chosen', i === plugChoice)
      if (ok) {
        plugSet.push(i)
        if (v[1].includes('RJ45')) netCount += v[2]
        else total += v[2]
      }
    })
    element('plugTotal').textContent = total + ' 电源位' + (netCount ? ' · ' + netCount + ' 网口' : '')
    const range = (k) => {
      let v = plugSet.map((i) => plugs[i][k])
      return [(Math.max(...v) + Math.min(...v)) / 2, Math.max(...v) - Math.min(...v)]
    }
    const [x, w] = range(3),
      [z, h] = range(5)
    plugCX = x
    plugCZ = z
    plugSpan = [w, h]
    if (mode === 'top') {
      azimuth = 0.075
      elevation = 1.32
      zoom = 1
    }
    element('plugTitle').textContent =
      mode === 'room'
        ? plugChoice < 0
          ? plugSelect.value + ' · 插座透视'
          : plugID(plugChoice) +
            ' ' +
            plugs[plugChoice][1] +
            ' × ' +
            plugs[plugChoice][2] +
            ' · ' +
            Math.round(plugs[plugChoice][4] * 1000) +
            ' mm'
        : '全屋插座'
    refreshRays()
    plugPrev = ''
    dirty = true
  }
  function powerView() {
    if (!powerMode) return
    const mobile = innerWidth <= 720,
      W = stage.clientWidth,
      H = stage.clientHeight
    const dx = mobile ? 0 : plugPanel.offsetWidth + 32,
      dy = mobile ? plugPanel.offsetHeight + 16 : 0
    const dist =
      (Math.max(
        ((plugSpan[0] + 2.1) * W) / (W - dx) / camera.aspect,
        ((plugSpan[1] + 2.3) * H) / (H - dy),
      ) *
        (mobile ? 2.05 : 1.83)) /
      zoom
    const scale = (2 * dist * Math.tan((33 * Math.PI) / 360)) / H
    const x =
        plugCX + (scale * (dx * Math.cos(azimuth) - (dy * Math.sin(azimuth)) / Math.sin(elevation))) / 2,
      z =
        plugCZ - (scale * (dx * Math.sin(azimuth) - (dy * Math.cos(azimuth)) / Math.sin(elevation))) / 2
    camera.position.set(
      x + dist * Math.sin(azimuth) * Math.cos(elevation),
      0.75 + dist * Math.sin(elevation),
      z + dist * Math.cos(azimuth) * Math.cos(elevation),
    )
    camera.lookAt(x, 0.75, z)
  }
  function placePlugs() {
    if (!powerMode) return
    requestAnimationFrame(placePlugs)
    if (!window.measureProject) return
    const walk = mode === 'room'
    if (
      rayLastMode !== mode ||
      (walk &&
        rayLastBe !== currentView &&
        (rayAreas[currentView] !== rayArea || rayLastBe === 16 || currentView === 16))
    )
      syncPlugMode()
    const W = stage.clientWidth,
      H = stage.clientHeight,
      key = [
        W,
        H,
        azimuth,
        elevation,
        zoom,
        mode,
        camera.fov,
        camera.rotation.x,
        camera.rotation.y,
        camera.position.x,
        camera.position.y,
        camera.position.z,
      ].join()
    if (key === plugPrev) return
    plugPrev = key
    const used = [],
      mobile = innerWidth <= 720,
      space = mobile ? 23 : 29
    let svg = ''
    const maxX = walk ? W : W - (mobile ? 0 : plugPanel.offsetWidth + 28),
      maxY = walk ? H - 76 : H - (mobile ? plugPanel.offsetHeight + 12 : 0)
    for (const i of plugSet) {
      const [u, v, depth] = window.measureProject(...plugs[i].slice(3, 6)),
        x = ((1 + u) * W) / 2,
        y = ((1 - v) * H) / 2
      const dot = plugNodes[i].dot
      dot.hidden =
        !Number.isFinite(x + y + depth) || depth < -1 || depth > 1 || x < 0 || x > W || y < 0 || y > H
      if (dot.hidden) continue
      let a = x,
        b = y
      for (let j = 0; j < 400; j++) {
        let r = (walk ? 36 : 0) + 5 * Math.sqrt(j),
          t = j * 2.4 - Math.PI / 2
        a = Math.max(16, Math.min(maxX - 16, x + r * Math.cos(t)))
        b = Math.max(walk ? 66 : 16, Math.min(maxY - 16, y + r * Math.sin(t)))
        if (walk && Math.hypot(a - x, b - y) < 28) continue
        if (used.every(([p, q]) => Math.hypot(a - p, b - q) >= space)) break
      }
      used.push([a, b])
      dot.style.left = a + 'px'
      dot.style.top = b + 'px'
      if (Math.hypot(a - x, b - y) > 11)
        svg +=
          '<path stroke="#513f2b" stroke-width="1.25" d="M' +
          x +
          ' ' +
          y +
          'L' +
          a +
          ' ' +
          b +
          '"/><circle cx="' +
          x +
          '" cy="' +
          y +
          '" r="2.5" fill="#513f2b"/>'
    }
    plugLines.innerHTML = walk ? svg.replaceAll('#513f2b', '#f6fffe') : svg
  }
  function togglePower(on) {
    if (on) {
      if (!ready) return
      if (element('measure').getAttribute('aria-pressed') === 'true') element('measureClose').click()
      if (mode === 'top') overview()
    }
    powerMode = on
    plugPanel.hidden = plugLayer.hidden = !on
    document.body.classList.toggle('plugMode', on)
    element('powerBtn').classList.toggle('active', on)
    element('powerBtn').setAttribute('aria-pressed', String(on))
    if (on) {
      syncPlugMode()
      requestAnimationFrame(placePlugs)
    } else {
      if (mode === 'top') {
        azimuth = 0.135
        elevation = 1.345
        zoom = 1
      }
      plugRays.forEach((m) => (m.visible = false))
      dirty = true
    }
  }
  for (const id of ['measure', 'powerBtn', 'climateBtn', 'foldNook'])
    element(id).addEventListener('click', endAssembly, true)
  element('powerBtn').onclick = () => togglePower(!powerMode)
  element('plugExit').onclick = () => togglePower(false)
  for (const k of ['measure', 'climateBtn'])
    element(k).addEventListener(
      'click',
      () => {
        if (powerMode) togglePower(false)
      },
      true,
    )
  plugSelect.onchange = () => {
    const v = plugSelect.value
    if (mode === 'room' && v !== '全屋' && v !== rayAreas[currentView]) {
      enterRoom(rayAreas.indexOf(v))
      compactPlugs(false)
    }
    plugChoice = -1
    plugRefresh()
    plugList.scrollTop = 0
  }
  element('plugCSV').onclick = () => {
    const rows = [
      [
        '编号',
        '区域',
        '位置',
        '插座位数',
        '网口数',
        '用途',
        '离地中心 mm',
        '模型 X mm',
        '模型 Z mm',
        '设计备注',
      ],
      ...plugs.map(([room, name, n, x, y, z, use, note], i) => [
        plugID(i),
        room,
        name,
        name.includes('RJ45') ? 0 : n,
        name.includes('RJ45') ? n : 0,
        use,
        Math.round(y * 1000),
        Math.round(x * 1000),
        Math.round(z * 1000),
        note,
      ]),
    ]
    const a = document.createElement('a')
    a.href = URL.createObjectURL(
      new Blob(['﻿' + rows.map((r) => r.join(',')).join('\r\n')], {
        type: 'text/csv;charset=utf-8',
      }),
    )
    a.download = '栖光 · 全屋插座预留清单.csv'
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 3000)
  }
  const rackMeshes = [[], []],
    rackUI = element('rackUI'),
    rackToggle = element('rackToggle'),
    rackLevels = [45, 105]
  try {
    let a = JSON.parse(localStorage.getItem('qg.rack'))
    if (
      Array.isArray(a) &&
      a.length === 2 &&
      a.every((x) => Number.isInteger(x) && x % 5 === 0) &&
      a[0] >= 25 &&
      a[1] <= 180 &&
      a[1] - a[0] >= 30
    )
      rackLevels.splice(0, 2, ...a)
  } catch {
    /* Storage may be disabled. */
  }
  function rackSync() {
    for (let i = 0; i < 2; i++) {
      const v = rackLevels[i],
        el = element('rack' + i)
      if (i) el.min = rackLevels[0] + 30
      else el.max = rackLevels[1] - 30
      el.value = v
      element('rackOut' + i).textContent = v + ' cm'
      for (const o of rackMeshes[i]) o.position.y = (v - [45, 105][i]) / 100
      if (window.rackLabels?.[i]) window.rackLabels[i].position[1] = v / 100
    }
    if (renderer) renderer.shadowMap.needsUpdate = true
    dirty = true
  }
  for (let i = 0; i < 2; i++)
    element('rack' + i).oninput = (e) => {
      rackLevels[i] = +e.target.value
      rackSync()
      try {
        localStorage.setItem('qg.rack', JSON.stringify(rackLevels))
      } catch {
        /* Storage may be disabled. */
      }
    }
  for (const ev of ['pointerdown', 'touchstart', 'keydown'])
    rackUI.addEventListener(ev, (e) => e.stopPropagation())
  rackToggle.onclick = () => {
    if (!rackUI.hidden) {
      rackUI.hidden = true
      rackToggle.textContent = '调节鞋架'
      enterRoom(11)
      return
    }
    rackUI.hidden = false
    rackToggle.textContent = '收起调节'
    eye.set(-3.63, 1.09, -1.55)
    yaw = Math.atan2(-1.51, 0.16)
    pitch = -0.02
    rackSync()
  }
  let rackLast = -1,
    rackReady = false
  function rackView() {
    if (!rackReady && rackMeshes[1].length) {
      rackReady = true
      rackSync()
    }
    const on = mode === 'room' && currentView === 11 && !powerMode
    if (on !== rackLast) {
      rackLast = on
      rackToggle.hidden = !on
      rackUI.hidden = true
      rackToggle.textContent = '调节鞋架'
    }
  }
  const dbFaces = [],
    dbButton = element('dbAccess')
  let dbOpen = false,
    dbProgress = 0
  dbButton.onclick = () => {
    if (dbOpen) {
      dbOpen = false
      enterRoom(18)
      return
    }
    dbOpen = true
    eye.set(-1.02, 1.65, 3.12)
    yaw = Math.atan2(0.176, -1.02)
    pitch = 0.1
    dirty = true
  }
  function dbMove(dt) {
    const show = mode === 'room' && currentView === 18
    if (!show) dbOpen = false
    dbButton.hidden = !show
    const goal = +dbOpen
    if (goal === dbProgress) return
    dbButton.textContent = dbOpen ? '关闭总闸柜门' : '查看总电闸'
    dbProgress += Math.sign(goal - dbProgress) * Math.min(dt / 0.5, Math.abs(goal - dbProgress))
    for (const h of dbFaces) h.rotation.y = -1.64 * dbProgress * dbProgress * (3 - 2 * dbProgress)
    dirty = true
    renderer.shadowMap.needsUpdate = true
  }
  const pushTV = [3.511, 0.349].map((x, i) => ({
    x,
    i,
    btn: element('push' + i),
    open: false,
    t: 0,
  }))
  function pushToggle(p) {
    p.open = !p.open
    p.btn.textContent = (p.open ? '关闭' : '弹开') + (p.i ? '右' : '左') + '柜'
    dirty = true
  }
  for (const p of pushTV) p.btn.onclick = () => pushToggle(p)
  function pushStep(dt) {
    for (const p of pushTV) {
      p.btn.hidden = mode !== 'room' || currentView !== 1
      if (!p.mesh || p.t === +p.open) continue
      p.t += Math.sign(+p.open - p.t) * Math.min(dt / 0.62, Math.abs(+p.open - p.t))
      let a = p.t,
        u = Math.max(0, (a - 0.13) / 0.87)
      p.mesh.position.z =
        4.143 + 0.002 * Math.sin(Math.min(1, a / 0.13) * Math.PI) - 0.018 * Math.min(1, u * 6)
      p.mesh.rotation.y = (p.i ? 1 : -1) * 1.52 * u * u * (3 - 2 * u)
      p.mesh.updateMatrixWorld()
      dirty = true
      renderer.shadowMap.needsUpdate = true
    }
  }
  let pet,
    petTilt = 0.56,
    petTime = 0
  const panel = element('petPanel')
  function showPet(open) {
    panel.hidden = !open
    dirty = true
    element('petToggle').setAttribute('aria-expanded', String(open))
    element('petToggle').classList.toggle('active', open)
  }
  element('petToggle').onclick = () => showPet(panel.hidden)
  element('petFocus').onclick = () => {
    if (!pet) return
    if (detailMode === 3) return overview()
    if (powerMode) togglePower(false)
    if (window.measureState().enabled) element('measureClose').click()
    overview()
    detailMode = 3
    azimuth = pet.root.rotation.y
    elevation = petTilt = 0.56
    to('PET    /    BICHON', '糯米', '白色比熊 · 点击小狗摸摸头')
    element('hint').textContent = '拖动旋转　·　滚轮或双指缩放'
    element('petFocus').textContent = '返回全屋'
  }
  for (const [id, action] of Object.entries({
    petPat: 'pat',
    petPaw: 'paw',
    petRoll: 'roll',
    petBelly: 'belly',
    petFetch: 'fetch',
    petBow: 'bow',
    petJump: 'jump',
    petFollow: 'follow',
    petHome: 'home',
    petFree: 'free',
  })) {
    element(id).onclick = () => {
      if (!pet) return
      if (action === 'follow' && mode !== 'room') {
        enterRoom(0)
        pitch = -pitchLimit
      }
      if (mode === 'top' && detailMode !== 3 && !['home', 'free', 'follow'].includes(action))
        element('petFocus').click()
      pet.command(action)
    }
  }
  let pushPointer
  window.addEventListener(
    'pointerdown',
    (e) => {
      pushPointer =
        !assembly && !powerMode && e.target === renderer?.domElement && e.isPrimary
          ? [e.clientX, e.clientY]
          : null
    },
    true,
  )
  window.addEventListener(
    'pointerup',
    (e) => {
      const v = pushPointer
      pushPointer = null
      if (!v || !pet || Math.hypot(v[0] - e.clientX, v[1] - e.clientY) > 6) return
      const b = stage.getBoundingClientRect(),
        o = camera.position,
        dir = o
          .clone()
          .set((2 * (v[0] - b.left)) / b.width - 1, 1 - (2 * (v[1] - b.top)) / b.height, 0.5)
          .unproject(camera)
          .sub(o)
          .normalize()
      if (mode === 'room' && !nicheCut && o.z < 3.713 && fridge.hit(o, dir)) {
        toggleFridge()
        return
      }
      const action = pet.hit(o, dir)
      if (action) {
        showPet(true)
        pet.command(action)
        return
      }
      if (mode !== 'room') return
      if (o.z < 0.88 || o.z > 4.14 || o.x < -0.55) return
      for (const p of pushTV) {
        const a = p.mesh.rotation.y,
          c = Math.cos(a),
          s = Math.sin(a),
          z = p.mesh.position.z
        const t = ((p.x - o.x) * s + (z - o.z) * c) / (dir.x * s + dir.z * c)
        const y = o.y + t * dir.y,
          l = ((o.x + t * dir.x - p.x) * c - (o.z + t * dir.z - z) * s) * (p.i ? 1 : -1)
        if (t > 0 && t < 4.8 && y > 0.68 && y < 2.386 && l > 0 && l < 0.47) {
          pushToggle(p)
          break
        }
      }
    },
    true,
  )
  const trimPanels = []
  let fridge
  const fridgeButton = element('fridgeToggle')
  function toggleFridge() {
    fridge.toggle()
    fridgeButton.textContent = fridge.open ? '关上冰箱' : '打开冰箱'
    fridgeButton.setAttribute('aria-expanded', String(fridge.open))
  }
  fridgeButton.onclick = toggleFridge
  function updateFridge(dt) {
    fridgeButton.hidden =
      mode !== 'room' ||
      nicheCut ||
      !(currentView === 15 || Math.hypot(eye.x + 0.1215, eye.z - 3.713) < 1.4)
    if (!assembly && fridge.update(dt)) {
      dirty = true
      renderer.shadowMap.needsUpdate = true
    }
  }
  const nicheButton = element('otherNiche'),
    fridgeParts = []
  let partIndex = 0,
    nicheCut = false
  function setNicheCut(on) {
    nicheCut = on
    fridgeParts.forEach((p) => (p.visible = !on))
    nicheButton.textContent = on ? '返回窗侧' : '查看冰箱侧'
    dirty = true
    if (renderer) renderer.shadowMap.needsUpdate = true
  }
  nicheButton.onclick = () => {
    if (nicheCut) {
      enterRoom(16)
      return
    }
    setNicheCut(true)
    if (powerMode) syncPlugMode()
    eye.set(-0.446, 1.532, 4.211)
    yaw = Math.atan2(0.795, -0.02)
    pitch = 0
    resize()
    to('17    /    DETAIL', '冰箱侧格', '冰箱及上柜临时隐藏 · 移动退出剖视')
  }
  let roofSlab, softShade
  const lowMap = {
      柜扇0A: [0, -1.5370000000000001, 0.414, -1],
      柜扇0A拉手: [0, -1.5370000000000001, 0.414, -1],
      柜扇0B: [0, -0.5740000000000001, 0.414, 1],
      柜扇0B拉手: [0, -0.5740000000000001, 0.414, 1],
      柜扇1A: [1, -4.582, 0.26699999999999996, -1],
      柜扇1A拉手: [1, -4.582, 0.26699999999999996, -1],
      柜扇1B: [1, -4.582, 1.115, 1],
      柜扇1B拉手: [1, -4.582, 1.115, 1],
      柜扇2A: [2, -4.582, 1.127, -1],
      柜扇2A拉手: [2, -4.582, 1.127, -1],
      柜扇2B: [2, -4.582, 1.986, 1],
      柜扇2B拉手: [2, -4.582, 1.986, 1],
      柜扇3A: [3, -4.518, 2.086, -1],
      柜扇3A拉手: [3, -4.518, 2.086, -1],
      柜扇3B: [3, -3.524, 2.086, 1],
      柜扇3B拉手: [3, -3.524, 2.086, 1],
    },
    lowParts = [],
    lowBtn = element('lowDoor')
  let lowOpen = false,
    lowT = 0,
    lowView = -1
  function lowUpdate(dt) {
    const view = mode === 'room' && [9, 13, 19].includes(currentView) ? currentView : -1
    if (view !== lowView) {
      lowOpen = false
      lowT = 0
      for (const [mesh] of lowParts) mesh.rotation.y = 0
      renderer.shadowMap.needsUpdate = true
      dirty = true
      lowView = view
      lowBtn.hidden = view < 0
      lowBtn.textContent = view === 13 ? '打开盆柜' : '打开地柜'
    }
    const target = Number(lowOpen)
    if (lowT === target && lowT === 0) return
    if (lowT !== target) {
      lowT += Math.sign(target - lowT) * Math.min(dt / 0.56, Math.abs(target - lowT))
      dirty = true
      renderer.shadowMap.needsUpdate = true
    }
    const r = lowT * lowT * (3 - 2 * lowT) * 1.37
    for (const [mesh, id, sign] of lowParts)
      mesh.rotation.y =
        -sign * r * (lowView === 13 ? id === 0 : lowView === 19 ? id === 3 : id === 1 || id === 2)
  }
  lowBtn.onclick = () => {
    lowOpen = !lowOpen
    lowBtn.textContent = (lowOpen ? '关闭' : '打开') + (currentView === 13 ? '盆柜' : '地柜')
    const [x, z, y, X, Z, Y] =
      currentView === 13
        ? [-1.052, -0.806, 1.19, -1.055, 0.41, 0.78]
        : currentView === 19
          ? [-4.04, 0.988, 1.24, -4.03, 2.14, 0.61]
          : [-3.19, 1.125, 1.07, -4.59, 1.125, 0.55]
    eye.set(x, y, z)
    yaw = Math.atan2(X - x, z - Z)
    pitch = limitPitch(Math.atan2(Y - y, Math.hypot(X - x, Z - z)))
    dirty = true
  }
  const acLights = [],
    acPanel = element('climate'),
    acRooms = ['客厅', '餐厅', '主卧', '次卧', '和室']
  const acPoints = [
    [0, 1.84, 3.37, 1.57, 1.945, 1.32, 2.47],
    [2, -0.45, 2.42, 1.85, -1.54, 1.32, 2.44],
    [3, 2.17, -2.08, 1.65, 3.03, -0.56, 2.38],
    [7, -0.938, -3.62, 1.61, -2.08, -1.73, 2.37],
    [8, 0.56, -2.632, 1.77, 0.61, -1.66, 2.41],
  ]
  const acState = acRooms.map((name, i) => {
    const line = document.createElement('div')
    line.className = 'acLine acRow'
    line.innerHTML =
      '<button class="acName">' +
      name +
      ' <span>↗</span></button><div class="acSet"><button aria-label="' +
      name +
      '降温">−</button><span class="acTemp"></span><button aria-label="' +
      name +
      '升温">+</button></div><button class="acToggle"></button>'
    element('climateRows').append(line)
    const [view, less, more, power] = line.querySelectorAll('button')
    const state = {
      on: true,
      temp: 26,
      line,
      power,
      less,
      more,
    }
    view.onclick = () => {
      if (!ready) return
      acPanel.close()
      const [id, x, z, y, X, Z, Y] = acPoints[i]
      enterRoom(id)
      eye.set(x, y, z)
      yaw = Math.atan2(X - x, z - Z)
      pitch = limitPitch(Math.atan2(Y - y, Math.hypot(X - x, Z - z)))
      to('AIR   /   0' + (i + 1), name + '空调', '侧送风 · 底部回风')
      dirty = true
    }
    less.onclick = () => {
      state.temp--
      updateClimate()
    }
    more.onclick = () => {
      state.temp++
      updateClimate()
    }
    power.onclick = () => {
      state.on = !state.on
      updateClimate()
    }
    return state
  })
  function updateClimate() {
    acState.forEach(({ on, temp, line, power, less, more }, i) => {
      power.textContent = on ? '已开' : '已关'
      power.setAttribute('aria-pressed', String(on))
      power.setAttribute('aria-label', acRooms[i] + '空调')
      line.querySelector('.acTemp').textContent = temp + '°C'
      less.disabled = !on || temp <= 16
      more.disabled = !on || temp >= 30
      if (acLights[i]) acLights[i].emissive.setRGB(...(on ? [0.19, 1.15, 0.86] : [0, 0, 0]))
    })
    element('acCount').textContent = acState.filter((x) => x.on).length + ' / 5 开启'
    dirty = true
  }
  element('climateBtn').onclick = () => {
    resetInput()
    updateClimate()
    acPanel.showModal()
  }
  element('acClose').onclick = () => acPanel.close()
  element('acAll').onclick = () => {
    acState.forEach((a) => (a.on = true))
    updateClimate()
  }
  element('acOff').onclick = () => {
    acState.forEach((a) => (a.on = false))
    updateClimate()
  }
  const bathItems = [],
    bathBtn = element('bathToggle')
  let bathOpen = 0,
    bathGoal = 0
  function setBath(open) {
    bathGoal = +open
    bathBtn.textContent = open ? '拉上浴帘' : '收起浴帘'
  }
  bathBtn.onclick = () => setBath(!bathGoal)
  function updateBath(dt) {
    nicheButton.hidden = !(mode === 'room' && currentView === 16)
    bathBtn.hidden = !(
      mode === 'room' &&
      ([10, 20, 22, 24].includes(currentView) ||
        (eye.x < -1.65 && eye.x > -3.37 && eye.z > -1 && eye.z < 0.75))
    )
    if (bathOpen === bathGoal) return
    bathOpen += Math.sign(bathGoal - bathOpen) * Math.min(dt / 0.65, Math.abs(bathGoal - bathOpen))
    const k = 1 - 0.868 * bathOpen * bathOpen * (3 - 2 * bathOpen)
    for (const mesh of bathItems) {
      mesh.scale.z = k
      mesh.position.z = 0.723 * (1 - k)
    }
    document.body.dataset.bathZ = String(0.723 - 0.848 * k)
    renderer.shadowMap.needsUpdate = true
    dirty = true
  }
  const guestParts = []
  let guestDrop = 0,
    guestSeat = false
  const guestRoom = () => mode === 'room' && (currentView === 7 || currentView === 23)
  function guestRoll(dt) {
    const target = +(projecting && currentView === 7)
    if (guestDrop === target) return
    guestDrop += Math.sign(target - guestDrop) * Math.min(dt / 0.78, Math.abs(target - guestDrop))
    const p = guestDrop * guestDrop * (3 - 2 * guestDrop),
      bottom = 2.194 - 1.246 * p
    for (const [mesh, key] of guestParts) {
      mesh.visible = p > 0
      if (key === '卷幕底杆') mesh.position.y = bottom - 0.948
      if (key === '卷幕背衬') {
        mesh.scale.y = p
        mesh.position.y = 2.194 * (1 - p)
      }
      if (key === '次卧画面') {
        mesh.visible = bottom < 1.955
        const h = Math.min(1.967, Math.max(0.97, bottom + 0.012)),
          a = mesh.geometry.attributes
        for (const i of [0, 1, 3]) {
          a.position.setY(i, h)
          a.uv.setY(i, 0.359 + ((h - 0.97) / 0.997) * 0.318)
        }
        a.position.needsUpdate = a.uv.needsUpdate = true
      }
    }
    dirty = true
  }
  const nookMeshes = []
  let foldTarget = 0,
    foldPos = 0
  const foldButton = element('foldNook')
  function tableBounds(t) {
    return t ? [3.9, 0.88, 4.58, 1.025] : [3.9, 2.38, 4.58, 3.06]
  }
  foldButton.onclick = () => {
    if (!ready) return
    if (mode === 'room' && insideRect(tableBounds(1 - foldTarget), eye.x, eye.z, 0.07)) enterRoom(21)
    foldTarget = 1 - foldTarget
    foldButton.textContent = foldTarget ? '展开方桌' : '收起方桌'
    document.body.dataset.fold = String(foldTarget)
  }
  function moveNook(dt) {
    if (foldPos === foldTarget) return
    foldPos += Math.sign(foldTarget - foldPos) * Math.min(dt / 0.98, Math.abs(foldTarget - foldPos))
    const ease = (t) => {
      t = Math.min(1, Math.max(0, t))
      return t * t * (3 - 2 * t)
    }
    const a = ease((foldPos - 0.13) / 0.43),
      b = ease((foldPos - 0.46) / 0.54),
      r = (-b * Math.PI) / 2
    for (const [mesh, k] of nookMeshes) {
      const h = k ? -0.019 : 0,
        z = k * 0.275
      mesh.rotation.x = r + (k * a * Math.PI) / 2
      mesh.position.set(
        4.24,
        0.319 + 0.031 * b + 0.38 * Math.sin(Math.PI * foldPos) + h * Math.cos(r) - z * Math.sin(r),
        2.72 - 1.775 * b + h * Math.sin(r) + z * Math.cos(r),
      )
    }
    renderer.shadowMap.needsUpdate = true
    dirty = true
  }
  const drapes = []
  let vanityMirror, vanityTarget, vanityCam
  function showReflection() {
    if (vanityMirror) vanityMirror.visible = mode === 'room'
    if (mode !== 'room') return
    const X = -1.0555,
      Y = 1.71,
      Z = 0.6098,
      halfW = 0.436,
      halfH = 0.386
    const { x, y, z } = camera.position,
      d = Z - z
    if (!vanityMirror) {
      vanityTarget = new WebGLRenderTarget(640, 568, {
        samples: 2,
      })
      vanityCam = camera.clone()
      vanityMirror = new Mesh(
        new PlaneGeometry(halfW * 2, halfH * 2),
        new MeshBasicMaterial({
          map: vanityTarget.texture,
          side: DoubleSide,
          color: 0xe7eeef,
        }),
      )
      vanityMirror.position.set(X, Y, Z)
      layers.inside.add(vanityMirror)
    }
    if (d < 0.04 || d > 5 || Math.abs(x - X) > 3.2) return
    camera.updateMatrixWorld()
    if (eye.clone().set(X, Y, Z).applyMatrix4(camera.matrixWorldInverse).z > 0.65) return
    let v = vanityCam
    v.position.set(x, y, Z + d)
    v.rotation.set(0, 0, 0)
    v.near = d + 0.004
    v.far = d + 45
    let k = v.near / d
    v.projectionMatrix.makePerspective(
      (X - halfW - x) * k,
      (X + halfW - x) * k,
      (Y + halfH - y) * k,
      (Y - halfH - y) * k,
      v.near,
      v.far,
    )
    v.projectionMatrixInverse.copy(v.projectionMatrix).invert()
    vanityMirror.visible = false
    renderer.setRenderTarget(vanityTarget)
    try {
      renderer.render(scene, v)
    } finally {
      renderer.setRenderTarget(null)
      vanityMirror.visible = true
    }
  }
  let entryMirror, entryTarget, entryCam
  function entryReflection() {
    if (entryMirror) entryMirror.visible = mode === 'room'
    if (mode !== 'room') return
    const X = -3.62,
      Y = 1.26,
      Z = 4.325,
      halfW = 0.836,
      halfH = 0.39
    const { x, y, z } = camera.position,
      d = Z - z
    if (!entryMirror) {
      entryTarget = new WebGLRenderTarget(960, 448, {
        samples: 2,
      })
      entryCam = camera.clone()
      entryMirror = new Mesh(
        new PlaneGeometry(halfW * 2, halfH * 2),
        new MeshBasicMaterial({
          map: entryTarget.texture,
          side: DoubleSide,
          color: 0xe7eeef,
        }),
      )
      entryMirror.position.set(X, Y, Z)
      layers.inside.add(entryMirror)
    }
    if (d < 0.04 || d > 5 || Math.abs(x - X) > 4.5) return
    camera.updateMatrixWorld()
    if (eye.clone().set(X, Y, Z).applyMatrix4(camera.matrixWorldInverse).z > 0.65) return
    let v = entryCam
    v.position.set(x, y, Z + d)
    v.rotation.set(0, 0, 0)
    v.near = d + 0.004
    v.far = d + 45
    let k = v.near / d
    v.projectionMatrix.makePerspective(
      (X - halfW - x) * k,
      (X + halfW - x) * k,
      (Y + halfH - y) * k,
      (Y - halfH - y) * k,
      v.near,
      v.far,
    )
    v.projectionMatrixInverse.copy(v.projectionMatrix).invert()
    entryMirror.visible = false
    renderer.setRenderTarget(entryTarget)
    try {
      renderer.render(scene, v)
    } finally {
      renderer.setRenderTarget(null)
      entryMirror.visible = true
    }
  }
  function renderScene() {
    if (!(!ready || mode === 'photo')) {
      if (mode === 'top') {
        // Approach the model along an arc, leaving user camera settings intact.
        const distance = (24.5 * Math.max(1, 1.24 / camera.aspect) * (1 + intro * 0.38)) / zoom
        const angle = azimuth - intro * 0.58
        const tilt = elevation - intro * 0.48
        const center = 1.18
        camera.position.set(
          distance * Math.sin(angle) * Math.cos(tilt),
          center + distance * Math.sin(tilt),
          0.44 + distance * Math.cos(angle) * Math.cos(tilt),
        )
        camera.lookAt(0, center, 0.44)
        if (detailMode === 3) {
          const p = pet.focusPoint
          const span = p.distanceTo(pet.root.position)
          const d =
            ((1.67 + 0.65 * pet.framing + 1.38 * span) * Math.max(1, 0.84 / camera.aspect)) / zoom
          const dx = Math.sin(azimuth),
            dz = Math.cos(azimuth)
          let tilt = Math.min(1.55, elevation + 0.34 * pet.framing)
          for (let r = 0.24; r < d * Math.cos(tilt); r += 0.08) {
            if (!canStand(p.x + r * dx, p.z + r * dz)) {
              tilt = Math.atan2(2.6, r)
              break
            }
          }
          const now = performance.now()
          const change = Math.min(0.2, (now - petTime) / 1000) * 2.8
          petTime = now
          petTilt += clamp(tilt - petTilt, -change, change)
          tilt = petTilt
          camera.position.set(
            p.x + d * dx * Math.cos(tilt),
            p.y + 0.23 + d * Math.sin(tilt),
            p.z + d * dz * Math.cos(tilt),
          )
          camera.lookAt(p.x, p.y + 0.23, p.z)
          if (!panel.hidden) {
            if (camera.aspect < 1) camera.translateY(-0.077 * d)
            else camera.translateX(0.055 * d)
          }
        } else if (detailMode === 2) {
          let d = (3.55 * Math.max(1, 1.02 / camera.aspect)) / zoom
          camera.position.set(
            -1.13 + d * Math.sin(azimuth) * Math.cos(elevation),
            0.55 + d * Math.sin(elevation),
            0.39 + d * Math.cos(azimuth) * Math.cos(elevation),
          )
          camera.lookAt(-1.13, 0.55, 0.39)
        } else if (detailMode) {
          let d = (4.35 * Math.max(1, 1.02 / camera.aspect)) / zoom
          camera.position.set(
            -3.65 + d * Math.sin(azimuth) * Math.cos(elevation),
            0.57 + d * Math.sin(elevation),
            2.47 + d * Math.cos(azimuth) * Math.cos(elevation),
          )
          camera.lookAt(-3.65, 0.57, 2.47)
        }
        powerView()
      } else
        (camera.position.copy(eye),
          (camera.rotation.order = 'YXZ'),
          camera.rotation.set(pitch, -yaw, 0, 'YXZ'),
          element('arrow').setAttribute(
            'transform',
            'translate(' + eye.x + ' ' + eye.z + ') rotate(' + (yaw * 180) / Math.PI + ')',
          ))
      for (const [mesh, edge] of drapes) {
        const t =
          mode === 'top' ? 0 : clamp((1.02 - Math.hypot(eye.x + 3.088, eye.z - 2.728)) / 0.65, 0, 1)
        mesh.scale.x = 1 - 0.91 * t * t * (3 - 2 * t)
        mesh.position.x = edge * (1 - mesh.scale.x)
      }
      if (!assembly || cueTime(assembly.time) >= 8.1) {
        showReflection()
        entryReflection()
      }
      pet.heart.quaternion.copy(pet.root.quaternion).invert().multiply(camera.quaternion)
      ;(renderer.render(scene, camera), (dirty = !1))
    }
  }
  var insideRect = ([i, t, e, n], s, r, a) => s >= i - a && r >= t - a && s <= e + a && r <= n + a
  const leafEdges = [
    [-1.479, -1.1320000000000001, -1.2270770659277994, -1.7555311421961646],
    [-0.25475, -1.1320000000000001, -0.0027334142794452343, -1.7557629381598066],
    [0.8051250000000001, -0.776, 1.4529947183785428, -0.5142436428506315],
    [-1.669, -0.80725, -2.316637922414901, -0.5455872944989852],
    [-4.2787500000000005, 0.06425, -3.995266460432509, -0.6373963819434164],
  ]
  function canStand(i, t) {
    return (
      !insideRect(tableBounds(foldTarget), i, t, 0.07) &&
      !leafEdges.some(([x, z, X, Z]) => {
        let a = X - x,
          b = Z - z,
          k = Math.max(0, Math.min(1, ((i - x) * a + (t - z) * b) / (a * a + b * b)))
        return Math.hypot(i - x - a * k, t - z - b * k) < 0.098
      }) &&
      layout.floor.some((e) => insideRect(e, i, t, 0)) &&
      !layout.walls.some((e) => insideRect(e, i, t, 0.123)) &&
      !layout.obstacles.some((e) => insideRect(e, i, t, 0.069))
    )
  }
  var lastFrame = 0
  function tick(i) {
    requestAnimationFrame(tick)
    const turnDt = clamp((i - lastFrame) / 1000, 0, 1 / 30)
    if (assembly) {
      if (!assembly.paused && !document.hidden) {
        assembly.time += lastFrame ? clamp((i - lastFrame) / 1000, 0, 0.35) : 0
        dirty = true
      }
      if (assembly.time >= duration) endAssembly()
      else if (dirty) {
        const time = cueTime(assembly.time)
        assembly.frame(time, night)
        // At dusk, illuminate the rooms in sequence as the last pieces settle.
        if (night) {
          lamps.forEach((lamp, index) => {
            const start = lamp.userData.local ? 8.1 : 6.95 + index * 0.19
            lamp.intensity =
              lamp.userData.level * (0.22 + 0.78 * MathUtils.smoothstep(time, start, start + 0.65))
          })
        }
        element('seekBuild').value = assembly.time
        element('sub').textContent =
          time < 0.9
            ? '地面铺设'
            : time < 4.35
              ? '墙体与门窗'
              : time < 6.9
                ? '家具落位'
                : time < 8.1
                  ? '灯具与陈设'
                  : '全屋鸟瞰'
        renderer.shadowMap.needsUpdate = true
      }
    }
    applyTurn(turnDt)
    if (intro) {
      introElapsed += turnDt
      const progress = Math.min(1, introElapsed / 1.7)
      intro = 1 - progress * progress * (3 - 2 * progress)
      renderer.domElement.style.opacity = String(Math.min(1, 0.08 + progress * 3))
      dirty = true
    }
    let t = Math.min(0.056, (i - lastFrame) / 1e3)
    if (
      ((lastFrame = i),
      updateFridge(t),
      pushStep(t),
      dbMove(t),
      rackView(),
      lowUpdate(t),
      moveNook(t),
      guestRoll(t),
      updateBath(t),
      !(!ready || mode === 'photo'))
    ) {
      if (mode === 'room') {
        const e = (keys.KeyD || 0) - (keys.KeyA || 0) + stick[0]
        const n = (keys.KeyW || 0) - (keys.KeyS || 0) - stick[1]
        if (e || n) {
          if (nicheCut) {
            enterRoom(16)
            return
          }
          if (guestSeat && currentView === 7) {
            enterRoom(7)
            return
          }
          if (projecting && currentView === 3) {
            enterRoom(3)
            return
          }
          let s = (t * 1.489) / Math.max(1, Math.hypot(e, n)),
            r = s * (Math.sin(yaw) * n + Math.cos(yaw) * e),
            a = s * (-Math.cos(yaw) * n + Math.sin(yaw) * e)
          if (Math.abs(eye.x + r + 2.426) < 0.145 && eye.z > -1 && eye.z < 0.59) setBath(true)
          ;(canStand(eye.x + r, eye.z) && (eye.x += r),
            canStand(eye.x, eye.z + a) && (eye.z += a),
            (dirty = !0))
          let o = viewpoints.map((l) => Math.hypot(eye.x - l[1], eye.z - l[2])),
            c = o.indexOf(Math.min(...o))
          !assembly &&
            !projecting &&
            c !== currentView &&
            o[c] + 0.22 < o[currentView] &&
            ((currentView = c),
            (element('project').textContent = guestRoom()
              ? '次卧投影'
              : [3, 4, 5, 6, 25].includes(currentView)
                ? '主卧投影'
                : '客厅投影'),
            to(
              String(currentView + 1).padStart(2, '0') + '    /    TOUR',
              viewpoints[currentView][0],
              viewpoints[currentView][7],
            ),
            onViewChange(currentView))
        }
      }
      if (
        pet.update(
          i,
          !!assembly || document.hidden,
          mode === 'room' ? eye : null,
          yaw,
          camera,
          detailMode === 3,
        )
      )
        dirty = true
      if (!panel.hidden && element('petStatus').textContent !== pet.status())
        element('petStatus').textContent = pet.status()
      dirty && renderScene()
    }
  }
  function buildMap() {
    ;((element('map').innerHTML =
      layout.floor
        .map(
          ([i, t, e, n]) =>
            '<rect fill="#ddd0ba" x="' +
            i +
            '" y="' +
            t +
            '" width="' +
            (e - i) +
            '" height="' +
            (n - t) +
            '"/>',
        )
        .join('') +
      layout.walls
        .map(
          ([i, t, e, n]) =>
            '<rect fill="#807361" x="' +
            i +
            '" y="' +
            t +
            '" width="' +
            (e - i) +
            '" height="' +
            (n - t) +
            '"/>',
        )
        .join('') +
      viewpoints
        .map(
          ([, t, e], n) =>
            '<g data-index="' +
            n +
            '" style="cursor:pointer"><circle cx="' +
            t +
            '" cy="' +
            e +
            '" r=".47" fill="#fffaf1"/><text text-anchor="middle" x="' +
            t +
            '" y="' +
            (e + 0.184) +
            '">' +
            (n + 1) +
            '</text></g>',
        )
        .join('') +
      '<g id="arrow" pointer-events="none"><path fill="#bc6c32" stroke="#fff" stroke-width=".07" d="M0 -.92 .45 .43 0 .25 -.45 .43Z"/></g>'),
      element('map')
        .querySelectorAll('g[data-index]')
        .forEach((i) => (i.onclick = () => enterRoom(+i.dataset.index))))
  }
  function bindControls(i) {
    ;((i.onpointerdown = (e) => {
      ;(i.setPointerCapture(e.pointerId), (pointers[e.pointerId] = [e.clientX, e.clientY]), (pinch = 0))
    }),
      (i.onpointermove = (e) => {
        let n = pointers[e.pointerId]
        if (!n) return
        const dx = e.clientX - n[0]
        const dy = e.clientY - n[1]
        pointers[e.pointerId] = [e.clientX, e.clientY]
        const a = Object.values(pointers)
        if (mode === 'top' && a.length === 2) {
          clearTurn()
          const distance = Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1])
          if (pinch) zoom = clamp((zoom * distance) / pinch, 0.68, 2.03)
          pinch = distance
          dirty = true
          return
        }
        if (mode === 'top') {
          azimuth -= dx * 0.006
          elevation = clamp(elevation + dy * 0.005, 0.21, 1.558)
          dirty = true
        } else {
          turnX -= dx * 0.004
          turnY -= dy * 0.004
        }
      }),
      (i.onpointerup =
        i.onpointercancel =
        i.onlostpointercapture =
          (e) => {
            delete pointers[e.pointerId]
            pinch = 0
            clearTurn()
          }),
      (i.onwheel = (e) => {
        ;(e.preventDefault(),
          mode === 'top'
            ? (zoom = clamp(zoom * Math.exp(-e.deltaY * 0.0012), 0.69, 2.053))
            : ((camera.fov = clamp(camera.fov + e.deltaY * 0.03, 42, 106)),
              camera.updateProjectionMatrix()),
          (dirty = !0))
      }))
    let t = element('stick')
    ;((t.onpointerdown = (e) => {
      ;(t.setPointerCapture(e.pointerId), t.onpointermove(e))
    }),
      (t.onpointermove = (e) => {
        if (!t.hasPointerCapture(e.pointerId)) return
        let n = t.getBoundingClientRect(),
          s = e.clientX - n.x - 48,
          r = e.clientY - n.y - 48,
          a = Math.max(1, Math.hypot(s, r) / 31)
        ;((stick = [s / a / 31, r / a / 31]),
          (element('knob').style.transform = 'translate(' + s / a + 'px,' + r / a + 'px)'))
      }),
      (t.onpointerup = t.onpointercancel = resetInput))
  }

  element('project').onclick = () => {
    if (guestRoom()) {
      if (!projecting) enterRoom(7, true)
      else {
        projecting = false
        to('08    /    TOUR', '次卧', '幕布收起 · 移动返回门口')
        element('hint').textContent = '空格展开幕布 · 移动退出床上视角'
        syncScene()
      }
    } else enterRoom(mode === 'room' && [3, 4, 5, 6, 25].includes(currentView) ? 3 : 1, !projecting)
  }
  element('reset').onclick = () => (mode === 'top' ? overview() : enterRoom(currentView, projecting))
  element('help').onclick = () => {
    ;(resetInput(), element('guide').showModal())
  }
  element('got').onclick = () => element('guide').close()
  element('full').onclick = () =>
    document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()
  window.onblur = resetInput
  window.onresize = resize
  window.onkeydown = (i) => {
    if (assembly) {
      if (i.code === 'Escape') return endAssembly()
      if (i.code === 'Space') {
        if (!i.target.matches('button')) {
          i.preventDefault()
          if (!i.repeat) pauseBuild(!assembly.paused)
        }
        return
      }
    }
    if (
      (i.target.matches('input,select,textarea') &&
        !(i.target.id === 'seekBuild' && /^Key[WASD]$/.test(i.code))) ||
      (i.code === 'Space' && i.target.matches('button'))
    )
      return
    if (!acPanel.open && !element('guide').open) {
      if (mode === 'room' && !i.repeat && (i.code === 'ArrowUp' || i.code === 'ArrowDown')) {
        pitchStep += i.code === 'ArrowUp' ? tapAngle : -tapAngle
        holdAfter = performance.now() + 120
      }
      i.code === 'Space'
        ? (i.preventDefault(), i.repeat || element('project').click())
        : i.code === 'KeyR'
          ? element('reset').click()
          : ((keys[i.code] = 1),
            ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(i.code) && i.preventDefault())
    }
  }
  window.onkeyup = (i) => (keys[i.code] = 0)
  async function loadScene() {
    let i = await new Response(
        (await fetch(import.meta.env.BASE_URL + 'home.bin')).body.pipeThrough(
          new DecompressionStream('gzip'),
        ),
      ).arrayBuffer(),
      t = new Int16Array(i)
    renderer = new WebGLRenderer({
      alpha: !0,
      antialias: !0,
      powerPreference: 'high-performance',
    })
    let e = renderer.getContext(),
      n = e.getExtension('WEBGL_debug_renderer_info'),
      s = n && /swiftshader|llvmpipe/i.test(e.getParameter(n.UNMASKED_RENDERER_WEBGL))
    ;(renderer.setPixelRatio(s ? 1 : Math.min(1.42, devicePixelRatio)),
      (renderer.shadowMap.enabled = !0),
      (renderer.shadowMap.type = PCFShadowMap),
      (renderer.shadowMap.autoUpdate = !1),
      (renderer.toneMapping = ACESFilmicToneMapping),
      (renderer.toneMappingExposure = 0.984),
      stage.prepend(renderer.domElement),
      (camera = new PerspectiveCamera(50, 1, 0.046, 104)),
      (scene = new Scene()),
      ['inside', 'doors', 'walls', 'main', 'movie', 'bedmovie', 'bg', 'scape', 'floor'].forEach((u) => {
        ;((layers[u] = new Group()), scene.add(layers[u]))
      }))
    addPaperHolder(layers.inside)
    let r = new TextureLoader()
    function a(u) {
      let y = r.load(u, () => (dirty = !0))
      return ((y.wrapS = y.wrapT = RepeatWrapping), (y.anisotropy = 4), y)
    }
    let o = a(assets.wood),
      c = a(assets.cloth),
      l = a(assets.rug),
      f = a(assets.lake),
      d = a(assets.trees)
    f.colorSpace = d.colorSpace = SRGBColorSpace
    let p = 0
    // Ranges in the source triangle batches for the replaced dining and bedside lamps.
    // Preserve adjacent woodwork, metal fittings and all subsequent mesh indices.
    const removedLampVertices = new Map([
      [8, [0, 630]],
      [20, [564, 1128]],
      [42, [0, 252]],
      [43, [0, 11760]],
      [28, [0, 4320]],
      [158, [0, 1080]],
      [159, [0, 6480]],
    ])
    for (let [u, , E, T, w] of layout.mesh) {
      if (removedLampVertices.has(partIndex)) {
        const [start, count] = removedLampVertices.get(partIndex)
        if (start) t.copyWithin(p + count * 6, p, p + start * 6)
        p += count * 6
        w -= count
      }
      if (!w) {
        partIndex++
        continue
      }
      let A = new Float32Array(w * 3),
        g = new Float32Array(w * 3),
        M = new Float32Array(w * 2),
        D = new (s ? MeshLambertMaterial : MeshStandardMaterial)({
          color: new Color(...T),
          side: DoubleSide,
        }),
        P = /橡木|榉木|地板/.test(E),
        N = /亚麻|羊毛|棉|纱/.test(E),
        B = E === '投影湖景',
        X = E === '直纹橡木'
      ;(P &&
        ((D.map = o),
        D.color.setRGB(...(E.startsWith('橡木地板') ? [0.994, 0.722, 0.495] : [1.04, 0.749, 0.48]))),
        N && ((D.map = c), D.color.multiplyScalar(1.23), (D.color.b *= 0.84)),
        /米白灰泥$/.test(E) && D.color.setRGB(1.04, 0.965, 0.837),
        E === '手织羊毛' && ((D.map = l), D.color.setRGB(1.06, 0.932, 0.731)),
        E === '哑光白电视墙' &&
          (D.color.setRGB(1.23, 1.31, 1.44), (D.roughness = 0.94), (D.metalness = 0)),
        E === '镜面银' && (D.color.setRGB(0.48, 0.495, 0.502), (D.metalness = 0.25)),
        E === '电视玻璃' && (D.color.setRGB(0.024, 0.028, 0.03), (D.metalness = 0.42)),
        /蛋壳白|扩散罩/.test(E) && D.emissive.setRGB(1.63, 1.16, 0.65),
        E === '纱帘' && ((D.transparent = !0), (D.opacity = 0.32), (D.depthWrite = !1)),
        E === '晶透杯身' &&
          ((D.transparent = true),
          (D.opacity = 0.32),
          (D.depthWrite = false),
          D.emissive.setRGB(0.19, 0.24, 0.25)),
        E === '晶亮杯沿' && D.emissive.setRGB(0.82, 0.87, 0.89),
        E === '防溅盖' && ((D.transparent = true), (D.opacity = 0.83), (D.depthWrite = false)),
        E === '酒柜玻璃' && ((D.transparent = true), (D.opacity = 0.15), (D.depthWrite = false)),
        B &&
          (D = new MeshBasicMaterial({
            map: f,
            side: DoubleSide,
          })))
      for (let Y = 0; Y < w; Y++) {
        let k = Y * 3,
          tt = Y * 2,
          V = (A[k] = t[p++] / 4e3),
          Q = (A[k + 1] = t[p++] / 4e3),
          j = (A[k + 2] = t[p++] / 4e3),
          Mt = (g[k] = t[p++] / 1e3),
          It = (g[k + 1] = t[p++] / 1e3),
          dt = Math.abs(It) > 0.65,
          _t = Math.abs(Mt) > 0.66,
          Tt = dt ? V : _t ? j : V,
          ft = dt ? j : Q,
          Pt = E === '手织羊毛' ? 2.8 : N ? 3.67 : 0.546
        g[k + 2] = t[p++] / 1e3
        ;((M[tt] = B
          ? 0.323 + (u === 'bedmovie' ? (V - 2.41) / 1.682 : (V - 0.823) / 2.214) * 0.283
          : (X || N ? Tt : ft) * Pt),
          (M[tt + 1] = B
            ? 0.359 + (u === 'bedmovie' ? (Q - 0.984) / 0.946 : (Q - 0.7573) / 1.2454) * 0.318
            : (X || N ? ft : Tt) * Pt))
      }
      if (E.startsWith('屏幕')) {
        const id = +E.at(-1),
          canvas = document.createElement('canvas')
        canvas.width = 640
        canvas.height = 360
        const ctx = canvas.getContext('2d'),
          grad = ctx.createLinearGradient(0, 0, 0, 360)
        grad.addColorStop(0, id ? '#748d9a' : '#bc856e')
        grad.addColorStop(1, id ? '#dae0c8' : '#f5dab1')
        ctx.fillStyle = grad
        ctx.fillRect(0, 0, 640, 360)
        ctx.fillStyle = '#fff4cf'
        ctx.beginPath()
        ctx.arc(id ? 417 : 208, 132, 43, 0, 7)
        ctx.fill()
        for (let i = 0; i < 4; i++) {
          ctx.fillStyle = (
            id
              ? ['#879f98', '#627e80', '#385964', '#23384a']
              : ['#c39171', '#a46754', '#76494a', '#422f3a']
          )[i]
          ctx.beginPath()
          ctx.moveTo(0, 360)
          for (let x = 0; x < 641; x += 2)
            ctx.lineTo(
              x,
              177 + 42 * i + 30 * Math.sin(x * 0.012 + id + i * 2.3) + 10 * Math.cos(x * 0.026 + i),
            )
          ctx.lineTo(640, 360)
          ctx.fill()
        }
        for (let i = 0; i < 9; i++) {
          ctx.fillStyle = '#fff8e4ba'
          ctx.fillRect(247 + i * 17, 337, 11, 11)
        }
        const tex = new CanvasTexture(canvas)
        tex.colorSpace = SRGBColorSpace
        D = new MeshBasicMaterial({
          map: tex,
          side: DoubleSide,
        })
        for (let i = 0; i < w; i++) {
          M[2 * i] = (A[i * 3 + 2] + 2.126 - id * 0.605) / 0.551 + 0.5
          M[2 * i + 1] = (A[i * 3 + 1] - 1.137) / 0.321 + 0.5
        }
      }
      if (E === '次卧画面') {
        D = new MeshBasicMaterial({
          map: f,
          side: DoubleSide,
        })
        for (let i = 0; i < w; i++) {
          M[2 * i] = 0.323 + ((A[3 * i + 2] + 4.046) / 1.772) * 0.283
          M[2 * i + 1] = 0.359 + ((A[3 * i + 1] - 0.97) / 0.997) * 0.318
        }
      }
      let I = new BufferGeometry()
      ;(I.setAttribute('position', new BufferAttribute(A, 3)),
        I.setAttribute('normal', new BufferAttribute(g, 3)),
        I.setAttribute('uv', new BufferAttribute(M, 2)))
      if (E === '哑光白钢架') {
        D.metalness = 0.18
        D.roughness = 0.42
        D.color.setRGB(1.19, 1.19, 1.18)
      }
      if (E.startsWith('空调状态')) {
        acLights[+E.at(-1)] = D
        D.emissive.setRGB(0.19, 1.15, 0.86)
      }
      if (E === '柔光灯罩') {
        softShade = D
        D.color.setRGB(0.55, 0.53, 0.49)
      }
      if (E === '厨房阳台清玻') {
        D.transparent = true
        D.opacity = 0.16
        D.depthWrite = false
        D.roughness = 0.09
        D.metalness = 0.14
        D.emissive.setRGB(0.16, 0.23, 0.24)
      }
      let H = new Mesh(I, D)
      H.name = E
      H.userData.assembledPart = true
      ;((H.castShadow = u === 'main' || u === 'walls'), (H.receiveShadow = !0), layers[u].add(H))
      if (partIndex >= 101 && partIndex <= 109) fridgeParts.push(H)
      partIndex++
      if (E.startsWith('弹柜门')) {
        const p = pushTV[+E.at(-1)]
        I.translate(-p.x, 0, -4.143)
        H.position.set(p.x, 0, 4.143)
        H.material.color.setRGB(1.23, 1.31, 1.44)
        H.material.roughness = 0.94
        H.material.metalness = 0
        p.mesh = H
      }
      if (E.startsWith('总闸饰面')) {
        I.translate(0.598, 0, -4.034)
        H.position.set(-0.598, 0, 4.034)
        dbFaces.push(H)
      }
      if (E.startsWith('晾鞋')) rackMeshes[+E[2]].push(H)
      if (lowMap[E]) {
        const [id, x, z, sign] = lowMap[E]
        I.translate(-x, 0, -z)
        H.position.set(x, 0, z)
        lowParts.push([H, id, sign])
      }
      buildRays(I, E)
      if (E === '屋顶米白灰泥') roofSlab = H
      if (E === '吊顶米白灰泥') trimPanels.push(D)
      if (['浴帘环', '浴帘包边', '防水帘布'].includes(E)) {
        bathItems.push(H)
        if (E === '防水帘布') {
          D.map = c
          D.color.setRGB(1.09, 1.04, 0.94)
        }
      }
      if (['卷幕底杆', '卷幕背衬', '次卧画面'].includes(E)) {
        H.visible = false
        guestParts.push([H, E])
      }
      if (/^折[桌腿]/.test(E)) {
        const sign = E.startsWith('折腿') ? (E.endsWith('0') ? -1 : 1) : 0
        H.position.set(4.24, sign ? 0.3 : 0.319, 2.72 + sign * 0.275)
        I.translate(-H.position.x, -H.position.y, -H.position.z)
        nookMeshes.push([H, sign])
      }
      if (E.startsWith('亚麻门帘')) drapes.push([H, E.endsWith('左') ? -3.462 : -2.714])
    }
    {
      const panel = document.createElement('canvas')
      panel.width = 1200
      panel.height = 180
      const ctx = panel.getContext('2d')
      ctx.fillStyle = '#181c21'
      ctx.fillRect(0, 0, 1200, 180)
      ctx.fillStyle = '#bcbfc0'
      ctx.fillRect(0, 0, 390, 180)
      ctx.fillStyle = '#202326'
      ctx.font = 'bold 42px Arial'
      ctx.fillText('xiaomi', 36, 77)
      ctx.font = '22px Arial'
      ctx.fillText('10.5 kg', 258, 75)
      ctx.fillStyle = '#616364'
      ctx.fillRect(42, 131, 302, 7)
      ctx.fillStyle = 'white'
      ctx.font = '50px monospace'
      ctx.fillText('1:28', 735, 81)
      ctx.font = '24px system-ui'
      ctx.fillText('洗烘    快洗    羊毛    烘干', 443, 65)
      ctx.fillText('温度        转速        预约         启动', 443, 134)
      ctx.strokeStyle = '#eee'
      ctx.lineWidth = 4
      ctx.beginPath()
      ctx.arc(1100, 88, 39, 0, Math.PI * 2)
      ctx.stroke()
      ctx.fillText('▶', 1088, 97)
      const texture = new CanvasTexture(panel)
      texture.colorSpace = SRGBColorSpace
      const bezel = new Mesh(
        new PlaneGeometry(0.586, 0.084),
        new MeshBasicMaterial({
          map: texture,
        }),
      )
      bezel.rotation.y = Math.PI / 2
      bezel.position.set(-4.577, 0.794, -0.34)
      layers.main.add(bezel)
    }
    ;((sky = new HemisphereLight(16774372, 16768708, 1.33)),
      scene.add(sky),
      (sun = new DirectionalLight(16773071, 2.32)),
      sun.position.set(4, 10, 3),
      (sun.castShadow = !0),
      sun.shadow.mapSize.set(s ? 1024 : 1536, s ? 1024 : 1536),
      Object.assign(sun.shadow.camera, {
        left: -7,
        right: 7,
        top: 7,
        bottom: -7,
        near: 0.1,
        far: 25,
      }),
      sun.shadow.camera.updateProjectionMatrix(),
      (sun.shadow.normalBias = 0.015),
      (sun.shadow.bias = -4e-4),
      (sun.shadow.radius = 3),
      scene.add(sun))
    for (let [u, y, E, T, w] of [
      [2, 2.46, 2.59, 5, 4.3],
      [-1.498, 1.99, 1.924, 2.75, 3.42],
      [4.52, 2.27, 2.56, 4.45, 3.65],
      [3.35, 2.26, -0.985, 5.4, 3.95],
      [-2.05, 2.22, -2.65, 4.8, 3.8],
      [0.75, 2.26, -3.45, 4.6, 3.6],
      [-3.79, 2.23, 1.26, 4.35, 3.35],
    ]) {
      let A = new PointLight(16769718, T, w, 1.76)
      ;(A.position.set(u, y, E), (A.userData.base = T), lamps.push(A), scene.add(A))
    }
    fixtureGlass = addFixtures(layers.inside, lamps)
    function x(u, y, E, T, w, A, g) {
      let M = document.createElement('canvas')
      M.width = M.height = 128
      let D = M.getContext('2d'),
        P = D.createRadialGradient(64, 64, 1, 64, 64, 64)
      ;(P.addColorStop(0, '#000000'),
        P.addColorStop(0.49, '#0000009c'),
        P.addColorStop(1, '#00000000'),
        (D.fillStyle = P),
        D.fillRect(0, 0, 128, 128))
      let N = new Mesh(
        new PlaneGeometry(u, y),
        new MeshBasicMaterial({
          map: new CanvasTexture(M),
          transparent: !0,
          opacity: A,
          depthWrite: !1,
        }),
      )
      ;((N.rotation.x = -Math.PI / 2), N.position.set(E, T, w), layers[g].add(N))
    }
    x(16.9, 14.41, 0, -0.17, 0, 0.66, 'bg')
    for (let [u, y, E, T] of [
      [3.38, 1.44, 2.05, 1.384],
      [2.54, 2.19, -1.498, 1.924],
      [2.37, 2.93, 3.32, -1.41],
      [2.69, 2, -2.26, -3.16],
      [3.83, 0.91, 1.91, 4.15],
    ])
      x(u, y, E, 0.043, T, 0.378, 'main')
    function S(u, y, E, T, w, A) {
      let g = document.createElement('canvas')
      ;((g.width = 256), (g.height = 128))
      let M = g.getContext('2d'),
        D = M.createLinearGradient(0, 0, 0, 128)
      for (let [N, B] of [
        [0, 0],
        [0.28, 0.26],
        [0.5, 1],
        [0.72, 0.26],
        [1, 0],
      ])
        D.addColorStop(N, 'rgba(255,178,77,' + B + ')')
      ;((M.fillStyle = D),
        M.fillRect(0, 0, 256, 128),
        (M.globalCompositeOperation = 'destination-in'),
        (D = M.createLinearGradient(0, 0, 256, 0)))
      for (let [N, B] of [
        [0, 0],
        [0.07, 1],
        [0.93, 1],
        [1, 0],
      ])
        D.addColorStop(N, 'rgba(255,255,255,' + B + ')')
      ;((M.fillStyle = D), M.fillRect(0, 0, 256, 128))
      let P = new Mesh(
        new PlaneGeometry(T, w),
        new MeshBasicMaterial({
          map: new CanvasTexture(g),
          transparent: !0,
          opacity: A,
          depthWrite: !1,
          blending: AdditiveBlending,
        }),
      )
      ;(P.position.set(u, y, E), layers.inside.add(P))
      return P
    }
    ;(S(1.93, 2.391, 4.365, 3.29, 0.477, 0.86),
      S(1.93, 0.658, 4.365, 3.29, 0.442, 0.95),
      S(1.93, 0.214, 4.365, 3.23, 0.344, 0.64))
    consoleWash = S(1.93, 0.018, 3.98, 3.32, 0.77, 0.21)
    consoleWash.rotation.x = -Math.PI / 2
    let m = new Mesh(
      new SphereGeometry(28, 48, 24),
      new MeshBasicMaterial({
        side: BackSide,
        map: d,
        color: 16777199,
      }),
    )
    fridge = buildFridge(fridgeParts, layers.walls)
    pet = createPet(scene, layers, canStand)
    ;((m.rotation.y = 1.052),
      layers.scape.add(m),
      bindControls(renderer.domElement),
      buildMap(),
      show('status', !1),
      (ready = !0),
      overview(),
      !matchMedia('(prefers-reduced-motion: reduce)').matches && assemble(),
      tick(0),
      (window.measureProject = (x, y, z) => {
        const q = eye.clone().set(x, y, z).project(camera)
        return [q.x, q.y, q.z]
      }))
    for (const event of ['pointerdown', 'wheel', 'keydown']) {
      window.addEventListener(event, stopIntro, { capture: true, passive: true })
    }
    window.tourState = () => ({
      fridge: fridge.progress,
      pet: pet.state(),
      intro,
      assembly: assembly?.time,
      blockCount: assembly?.blockCount,
      night,
      mode: mode,
      cur: currentView,
      bathOpen,
      guestDrop,
      project: projecting,
      bed: layers.bedmovie.visible,
      main: layers.movie.visible,
      pos: eye.toArray(),
      azimuth,
      elevation,
      zoom,
      yaw: yaw,
      pitch: pitch,
      tri: renderer.info.render.triangles,
      valid: viewpoints.map((u) => canStand(u[1], u[2])),
    })
  }
  return loadScene().then(() => ({
    overview,
    replay,
    assemble,
    endAssembly,
    setNight,
    enterRoom,
    walk: () => enterRoom(currentView),
  }))
}
