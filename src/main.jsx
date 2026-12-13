import { createRoot } from 'react-dom/client'
import { useEffect } from 'react'
import { Stage } from './Stage'
import { startTour } from './tour'
import { setupMeasures } from './measures'
import { setupScroll } from './scroll'
import './styles.css'
function App() {
  useEffect(() => {
    setupScroll()
    startTour()
    setupMeasures()
  }, [])
  return (
    <>
      <header>
        <div className="brand">
          <span className="mark"></span>
          <b>栖光</b>
          <small>云玺四期 / 校准版 · 窗边留空 · 整墙鞋柜</small>
        </div>
        <nav className="tabs">
          <button id="overview">全屋</button>
          <button id="walk">漫游</button>
          <button id="measure" aria-pressed="false">
            标注
          </button>
        </nav>
        <div className="set">
          <button id="powerBtn" aria-pressed="false">
            插座
          </button>
          <button id="climateBtn">空调</button>
          <button id="full">全屏</button>
          <button id="help">操作指南</button>
        </div>
      </header>
      <Stage />
    </>
  )
}
createRoot(document.getElementById('root')).render(<App />)
