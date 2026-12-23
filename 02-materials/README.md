# 02-materials — 视觉参考与关卡数据

本目录是《折光潮汐》的**输入素材**：六张 1200×800 的自绘参考图（SVG 源 + 由真实 Chromium 渲染的 PNG），以及一份数据关卡文件。它们是给被测模型的视觉/设计参考，不是实际游戏运行截屏。

| 编号 | 文件（同名 .svg 与 .png） | 内容与用途 |
|---|---|---|
| M01 | `01-mood-ocean-tide` | 墨蓝夜海的情绪板、颜色关系与主视觉气质 |
| M02 | `02-palette-typography` | 色板、字号层级、Fraunces 与 Outfit 的搭配 |
| M03 | `03-symbol-system` | 红/绿/蓝灯标的圆/三角/菱形形状编码；光束、平镜、四向棱镜、潮位、岩石图例 |
| M04 | `04-hud-wireframe` | 1440×1000 桌面布局线框：顶栏、棋盘、HUD、按钮与响应式说明 |
| M05 | `05-level-1-1-anatomy` | 第一关 9×9 盘面的结构标注参考，含网格、光源、灯标、岩石、潮位 |
| M06 | `06-level-progression` | 三章十二关的盘面尺寸、灯标/光学件规模递进与终章目标 |

## 数据

- `levels.json` 与运行时的 `../03-game/src/data/levels.json` 逐字节相同，是 3 章 12 关的权威数据（v1）。
- 关卡由作者固定的规则蓝图、种子化随机搜盘和广度优先求解校验生成并固化为数据；不是逐格的纯手工摆盘，也不在游戏运行时随机生成。详见 `../tools/author-levels.mjs` 与 `../01-brief/变更单-02-十二关三章.md`。
- 字段：`version/title/subtitle/authored/provenance/chapters/levels[]`；每关含 `id/index/chapter/name/intro/size/tideLimit/par/rating{sMax,aMax}`、`sources[{c,r,color,dir}]`、`beacons[{c,r,color}]`、`rocks[[c,r]]`、`optics[{c,r,type,initial}]`、`design{seed,attempt,initTry,mirrors,prisms,slack}`。行列为 0 起始，`dir` 为 E/S/W/N。

## 复现与权利

- `node tools/build-materials.mjs` 在仓库根运行，从脚本内嵌的原创 SVG 字符串重建这六张图和它们的 PNG。需要已安装依赖和 Playwright Chromium。
- 六张图由本单重新绘制，未使用外部图库、照片或 AI 生成图像；授权与哈希见 `../05-license/asset-register.csv`、`../05-license/ORIGINAL-WORK-STATEMENT.md`。
- SVG 文本中的字体依赖系统回退；PNG 中的字形用仓库内 Fraunces/Outfit 渲染。