# AC1 — 一道完整的题：四部分齐全，位于同一仓库

订单 AC1 原文：“一道完整的题：原始需求、输入素材、参考成品、rubric 四部分齐全，放在一个目录或仓库里。”

| 必备部分 | 实际产物（同一仓库 `refract-tide/`） | 检查入口与证据 |
|---|---|---|
| 原始需求 | `01-brief/原始委托.md` 为虚构但真实口吻的委托；`变更单-01` 三色与分束、`变更单-02` 十二关三章与参考素材、`变更单-03` 评级/续玩/无障碍与最终阈值；`req-map.csv` R01–R20 逐条映射 | 阅读 4 份需求文档；`req-map.csv` 恰有 R01–R20（`tools/verify_pack.py` 校验）；`06-proof/ac2-runnable.md` |
| 输入素材 | `02-materials/`：6 张 1200×800 自绘参考图，各有 SVG 源与 PNG；`levels.json`（3 章 12 关）为设计数据；`README.md` 标明用途/复现 | 6 对文件存在且 PNG 尺寸实测 1200×800；`levels.json` 与运行时副本字节一致（`verify_pack.py`、`tests/unit/levels.test.js`）；可看 `screenshots/` 与 `build-materials.mjs` |
| 参考成品 | `03-game/`：可玩 12 关 Canvas 2D 游戏完整源码、构建配置、本地字体、运行/规则/测试说明；仓库根 `package.json` 与锁定文件构建于仓库根 `dist/` | `03-game/README.md`；`ac2-runnable.md`；真实浏览器 E2E 6 项；5 张实测截图 |
| 验收 rubric | `04-rubric/checklist.md`：V01–V10、F01–F12、Q01–Q08 共 30 项，各为是/否条件、列检查证据路径与自评 | `python tools/audit_rubric.py` → `BINARY-OK 30`；`06-proof/ac3-rubric.md` |
| 支撑：授权与证据 | `05-license/` 与 `06-proof/` 使来源可追溯、授权可核验、结果可复跑 | `ac4-license.md`、`ac5-original.md`、`logs/`、`sha256.txt` |

## 交付形态说明

- 这是一个单一仓库中的完整题包，根目录含题包总 README；成品在 `03-game`，输入仅取 `01-brief` + `02-materials` 也可独立答题。
- 本题包是原创虚构委托，不含真实客户、真实生产数据、个人隐私或有效凭据。需求演进由 3 份带日期的变更单体现，最终验收以最新变更单和订单 AC 为准。
- `python tools/verify_pack.py` 最终输出 `PACK-COMPLETE`（`06-proof/logs/verify-pack.log`），校验四部分目录、需求映射、12 关、30 项 rubric、素材、授权登记与证据链。