export function Stage({ children, playback }) {
  return (
    <>
      <main id="stage">
        <div id="status">正在载入本地模型…</div>
        <div id="label">
          <small id="kicker">INTERIOR / 01</small>
          <h1 id="title">全屋鸟瞰</h1>
          <p id="sub">奶油白 · 浅橡木</p>
          {playback}
        </div>
        <div id="plan" hidden>
          <svg viewBox="-5.72 -4.97 11.44 9.94" id="map"></svg>
        </div>
        <div
          id="rackUI"
          hidden
          style={{
            position: 'absolute',
            left: '3%',
            top: '23%',
            background: '#fffaf1ef',
            color: '#493f34',
            padding: '12px',
            borderRadius: '16px',
            fontSize: '12px',
            width: 'min(153px,36vw)',
          }}
        >
          <strong>晾鞋架 · 离地高度</strong>
          <label style={{ display: 'block', marginTop: '9px' }}>
            上层 <output id="rackOut1"></output>
            <input
              aria-label="上层高度"
              id="rack1"
              type="range"
              step="5"
              min="55"
              max="180"
              style={{ width: '100%', accentColor: '#526859', touchAction: 'none' }}
            />
          </label>
          <label>
            下层 <output id="rackOut0"></output>
            <input
              aria-label="下层高度"
              id="rack0"
              type="range"
              step="5"
              min="25"
              max="150"
              style={{ width: '100%', accentColor: '#526859', touchAction: 'none' }}
            />
          </label>
        </div>
        <aside id="petPanel" hidden>
          <strong>糯米 · 比熊</strong>
          <span id="petStatus" role="status" />
          <div>
            <button id="petFocus">看小狗</button>
            <button id="petPat">摸摸头</button>
            <button id="petFetch">扔球</button>
            <button id="petPaw">握手</button>
            <button id="petRoll">打滚</button>
            <button id="petBelly">翻肚皮</button>
            <button id="petJump">跳一跳</button>
            <button id="petBow">伸懒腰</button>
            <button id="petFollow">跟我来</button>
            <button id="petHome">回窝</button>
            <button id="petFree">自由活动</button>
          </div>
        </aside>
        <div id="act">
          <button id="petToggle" aria-controls="petPanel" aria-expanded="false">
            小狗
          </button>
          <button id="push0" hidden>
            弹开左柜
          </button>
          <button id="push1" hidden>
            弹开右柜
          </button>
          <button id="dbAccess" hidden>
            查看总电闸
          </button>
          <button id="rackToggle" hidden>
            调节鞋架
          </button>
          <button id="fridgeToggle" aria-expanded="false" hidden>
            打开冰箱
          </button>
          <button id="otherNiche" hidden>
            查看冰箱侧
          </button>
          <button id="lowDoor" hidden>
            打开地柜
          </button>
          <button id="basin">洗漱台</button>
          <button id="detail">厨房入口</button>
          <button id="bathToggle" hidden>
            收起浴帘
          </button>
          <button id="foldNook">收起方桌</button>
          <button id="project">放下幕布</button>
          <button id="reset">视角复位</button>
        </div>
        <div id="measureLayer" hidden></div>
        <section id="measurePanel" hidden>
          <div className="measure-head">
            物体尺寸 <span id="measureCount"></span>
            <button id="measureClose" aria-label="关闭标注">
              ×
            </button>
          </div>
          <div className="measure-controls">
            <input id="measureSearch" placeholder="搜索物体" />
            <select id="measureRoom">
              <option value="">全部空间</option>
            </select>
          </div>
          <div id="measureList"></div>
        </section>
        <div id="stick" hidden>
          <div id="knob"></div>
        </div>
        <div id="hint"></div>
        <div id="toast" hidden></div>
        <div id="plugLayer" hidden>
          <svg id="plugLines"></svg>
        </div>
        <aside id="plugPanel" hidden>
          <div className="plugHead">
            <b id="plugTitle">全屋插座</b>
            <button id="plugFold">清单</button>
            <button id="plugExit">关闭</button>
          </div>
          <div className="plugHead">
            <select id="plugSelect" aria-label="插座区域"></select>
            <strong id="plugTotal"></strong>
          </div>
          <div id="plugList"></div>
          <div className="plugNote">
            高度按完成地面至面板中心估算。厨卫、阳台须复核防溅及湿区边界。回路、负荷和漏电保护由电气专业人员核定。
          </div>
          <button id="plugCSV">导出全屋清单 ↓</button>
        </aside>
        <footer id="views">{children}</footer>
      </main>
      <dialog id="climate" aria-labelledby="climateTitle">
        <div className="acLine">
          <h2 id="climateTitle">中央空调</h2>
          <button id="acClose">关闭面板</button>
        </div>
        <small>五区模拟控制 · 点击房间名查看送风和回风口</small>
        <div id="climateRows"></div>
        <div className="acLine">
          <button className="accent" id="acAll">
            全部开启
          </button>
          <button id="acOff">全部关闭</button>
          <span id="acCount"></span>
        </div>
      </dialog>
      <dialog id="guide">
        <h2>如何参观</h2>
        <p>
          <b>全屋</b> 拖动旋转，滚轮或双指缩放。点下方房间名进入室内。点击顶部回转箭头可重播入场动画。
        </p>
        <p>
          <b>漫游</b>
          WASD
          或左下摇杆移动，方向键或拖动环视。可以边走边转头。途中遇到家具可绕行，点小地图上的圆点可以切换房间。
        </p>
        <p>
          <b>拼装</b> 全屋鸟瞰中可边拼装边旋转、缩放。拖动进度条可暂停细看，按 Esc 直接完成。
        </p>
        <p>
          <b>日夜</b> 点击「夜景」或「白天」切换光照，当前视角保持不变。
        </p>
        <p>
          <b>标注</b> 在全屋和室内均可叠加查看家具、设备和门的长宽高。右侧清单可按空间筛选或搜索。
        </p>
        <p>
          <b>影音</b> 在主卧、梳妆台或衣柜视角点击「主卧投影」。其他房间点击「客厅投影」。按空格切换，R
          复位。
        </p>
        <p style={{ fontSize: '11px', color: '#837660' }}>Three.js / 贴图与环境 Poly Haven · CC0</p>
        <button className="accent" id="got">
          知道了
        </button>
      </dialog>
    </>
  )
}
