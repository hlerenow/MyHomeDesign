# 栖光 · 三维家居漫游

基于原有「窗边留空版」户型，使用 Vite、React 和 Three.js 渲染。模型和贴图随项目提供。

## 窗边的比熊

糯米会从客厅窗边的狗窝出发，自主在各房间散步。点击「小狗 → 看小狗」跟随镜头，拖动旋转，滚轮缩放。点它可以摸头，点狗窝让它回去睡觉。「跟我来」让它在漫游时走到你面前，「自由活动」恢复散步。底部「狗窝」可以直接到窗边。

## 本地运行

建议使用 Node.js 22.12 或以上的 22.x 版本。浏览器需要支持 WebGL 2 和 DecompressionStream。在项目目录运行以下命令，通过终端显示的 HTTP 地址打开。

```sh
npm ci
npm run dev -- --host 127.0.0.1 --port 5187
```

## 浏览房间

- 打开页面时在全屋鸟瞰中自动拼装。系统开启减少动态效果时直接显示完整户型。顶部回转箭头可播放鸟瞰入场动画。
- 点击鸟瞰信息卡的「播放」或顶部「拼装」可重播约 4 秒的动画，墙块和物品从不同方向飞入。播放中可旋转、缩放、暂停、拖动进度条或切换日夜。播放结束、点击「完成」或按 Esc 后保留鸟瞰角度和缩放比例。点击底部房间名可随时进入漫游。
- 在全屋视角用方向键或拖动旋转，滚轮或双指缩放。点击底部房间名进入漫游，使用 WASD 或触屏摇杆移动，方向键或拖动环视。漫游俯仰范围为 −30° 至 +30°，轻按 ↑ 或 ↓ 调整 3°，长按连续转动。两组按键可以同时使用。点击「返回全屋」退出漫游。
- 点击「标注」在当前视角查看尺寸，使用清单筛选物品。插座透视与尺寸标注互斥。
- 点击「夜景」或「白天」改变照明。浏览器允许本地存储时会记住选择。

## 代码与资源

- React 界面位于 src/main.jsx、src/Stage.jsx，样式位于 src/styles.css。
- src/tour.js 负责场景装载、相机和交互，src/lighting.js 管理光照，src/views.js 定义 27 个视角。
- public/home.bin 是 gzip 压缩的模型，需与 src/layout.json 配套使用。服务端应按二进制文件提供，解压由浏览器中的模型加载器负责。
- src/items.json 与 src/plugs.json 保存尺寸及点位。模型用于设计预览，实际尺寸以现场复核为准。

## 检查和构建

```sh
npm run lint
npm run build
npm run preview
```

部署时将 dist 目录完整放到静态网站。使用 git log --oneline 查看本地变更记录。

## 自动部署

[打开在线漫游](https://hlerenow.github.io/MyHomeDesign/)

推送到 `master` 后，GitHub Actions 自动安装依赖、执行 ESLint 并构建项目。检查通过后，GitHub Pages 发布 `dist` 目录。可在 [部署记录](https://github.com/hlerenow/MyHomeDesign/actions/workflows/pages.yml) 查看进度或手动重新部署。
