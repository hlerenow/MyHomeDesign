import { duration } from './assembly'
import { readNight } from './lighting'
import { createRoot } from 'react-dom/client'
import { useEffect, useState, useRef } from 'react'
import { Stage } from './Stage'
import { startTour } from './tour'
import { viewpoints } from './views'
import { setupMeasures } from './measures'
import { setupScroll } from './scroll'
import './styles.css'

// One viewport for the lifetime of the page. Replacing the scene module needs a fresh WebGL context.
if (import.meta.hot)
  import.meta.hot.accept(['./tour', './measures', './scroll'], () => location.reload())
function App() {
  const [tour, setTour] = useState(null)
  const [night, setNight] = useState(readNight)
  useEffect(() => {
    document.documentElement.dataset.time = night ? 'night' : 'day'
    tour?.setNight(night)
    try {
      localStorage.setItem('qiguang-night', String(night))
    } catch {
      /* Session only. */
    }
  }, [night, tour])
  const [active, setActive] = useState(-1)
  const [error, setError] = useState(false)
  const started = useRef(false)
  useEffect(() => {
    if (started.current) return
    started.current = true
    setupScroll()
    setupMeasures()
    startTour(setActive, readNight())
      .then(setTour)
      .catch((err) => {
        console.error(err)
        setError(true)
      })
  }, [])
  useEffect(() => {
    const tab = document.querySelector('#views .active')
    if (tab)
      tab.parentElement.scrollLeft =
        tab.offsetLeft - (tab.parentElement.clientWidth - tab.clientWidth) / 2
  }, [active])
  return (
    <>
      <header>
        <div className="brand">
          <span className="mark" />
          <b>栖光</b>
          <small>云玺四期 · 77.4 ㎡</small>
        </div>
        <nav aria-label="场景工具" className="set">
          <button
            className="accent"
            id="changeView"
            disabled={!tour}
            onClick={() => (active < 0 ? tour.walk() : tour.overview())}
          >
            {active < 0 ? '进入漫游' : '返回全屋'}
          </button>
          <button
            id="replay"
            title="重播入场动画"
            aria-label="重播入场动画"
            disabled={!tour}
            onClick={() => tour.replay()}
          >
            <svg
              width="17"
              height="17"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
              style={{ display: 'block' }}
            >
              <path d="M3 10a9 9 0 1 1 2 8M3 4v6h6" />
            </svg>
          </button>
          <button id="assemble" aria-pressed="false" disabled={!tour} onClick={() => tour.assemble()}>
            拼装
          </button>
          <button
            id="lightSwitch"
            disabled={!tour}
            aria-label="夜景"
            aria-pressed={night}
            title={night ? '切换到白天' : '切换到黑夜'}
            onClick={() => setNight(!night)}
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              {night ? (
                <>
                  <circle cx="12" cy="12" r="4" />
                  <path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5" />
                </>
              ) : (
                <path d="M21 14A9.5 9.5 0 0 1 10 3a9.3 9.3 0 1 0 11 11Z" />
              )}
            </svg>
            {night ? '白天' : '夜景'}
          </button>
          <button id="measure" aria-pressed="false">
            标注
          </button>
          <button id="powerBtn" aria-pressed="false">
            插座
          </button>
          <button id="climateBtn">空调</button>
          <button id="full">全屏</button>
          <button id="help" aria-label="操作指南">
            指南
          </button>
        </nav>
      </header>
      <Stage
        playback={
          <>
            <button
              id="playBuild"
              disabled={!tour}
              onClick={() => tour.assemble()}
              title="播放全屋拼装动画"
            >
              <svg aria-hidden="true" width="13" height="13" viewBox="0 0 16 16" fill="currentColor">
                <path d="M3 2Q3 1 4 1.5L14 7.2Q15 8 14 8.8L4 14.5Q3 15 3 14Z" />
              </svg>
              播放
            </button>
            <section id="assemblyControls" aria-label="全屋拼装播放控制">
              <button id="pauseBuild">暂停</button>
              <input
                type="range"
                id="seekBuild"
                aria-label="拼装进度"
                min="0"
                max={duration}
                step="0.01"
                defaultValue="0"
              />
              <button onClick={() => tour.endAssembly()}>完成</button>
            </section>
          </>
        }
      >
        {viewpoints.map(([name], i) => (
          <button
            key={name}
            disabled={!tour}
            className={active === i ? 'active' : ''}
            aria-pressed={active === i}
            onClick={() => tour.enterRoom(i)}
          >
            {name}
          </button>
        ))}
      </Stage>
      {error && (
        <div role="alert">
          模型加载失败，请检查网络和 WebGL 2 支持。
          <button onClick={() => location.reload()}>重新加载</button>
        </div>
      )}
    </>
  )
}
createRoot(document.getElementById('root')).render(<App />)
