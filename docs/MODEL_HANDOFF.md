# iChi 饭搭子 · 模型交接指南

这是一款微信原生小程序。用户可以快速决定一餐，也可以用手边的食材主动挑菜。首页以橘猫餐盖保留惊喜感，日常操作允许跳过随机抽取。项目基于 JavaScript、WXML、WXSS、WXS 和微信本地存储。

## 1. 接手顺序

1. 先读根目录 [AGENTS.md](../AGENTS.md) 和[开发进度](DEVELOPMENT_STATUS.md)。确认当前任务和授权，检查工作区现状。
2. 查看[产品总纲](product-analysis-and-roadmap.md)和[实施计划](product-implementation-plan.md)的目标轮次。总纲保留历史评价，计划中列出的新增文件可能还不存在。
3. 做界面时读 [DESIGN.md](../DESIGN.md)，打开[原型与截图索引](prototypes/README.md)。第二版为已选方向，第一版仅供比较。以实际首页为实现参考。
4. 需要理解首页决策或复测时再读[首页改造方案](homepage-redesign.md)与[首页实施计划](homepage-implementation-plan.md)。无需依赖之前的聊天记录。
5. 处理第 4 轮「从购物清单到入库」时读 [第 4 轮交接说明](round4-handoff.md)；第 4 轮业务代码、独立复核页、测试与原型已实现并提交到本地 `main`。第 5 轮「做完一餐到库存消耗」经产品判断暂缓，原型 `docs/prototypes/meal-flow-v1/index.html` 仅作探索保留，不要直接实施。

用户最新指令决定目标，当前源码和实际测试决定已实现的事实。若历史文档与现状有出入，先指出差异。默认从第 0 轮检查开始，不能据路线图自行发布、重写首页或提前实施后续轮次。

全产品改造统一遵循 **“功能优先 + 每轮守住最低视觉基线 + 最后统一查漏补缺”** 策略：每轮交付功能、异常和最低视觉基线，不做逐页像素级精修；第 6 轮完成后、第 7 轮验收前再集中做全产品视觉查漏补缺。影响可读性、触控、遮挡主操作或状态判断的视觉问题当轮立即修复。详见 [DESIGN.md](../DESIGN.md) 第 6 节与 [开发进度](DEVELOPMENT_STATUS.md) 第 4 节。

## 2. 最小启动和验证

- 在含 [app.json](../app.json) 和 [project.config.json](../project.config.json) 的根目录工作。有 Git 时运行 `git status --short`、`git log -1 --oneline`，确认未提交改动和未跟踪资源。脱敏快照不含 Git 历史。
- 测试使用 Node.js 22 的内置测试运行器，无需安装 npm 依赖。在根目录执行以下命令。

```sh
node --version
node --test tests/*.test.js
```

当前基线：2026-12-18 运行 `node --test tests/*.test.js` 共 64 项通过（home 9、p0-trust 6、recipe-flow 8、inventory-flow 10、nearby-flow 19、purchase 12）。库存页「用食材找菜」全屏结果层已补胶囊顶部安全区，并用等宽左右占位居中标题、返回按钮复用公共小按钮样式（IDE 编译诊断 0 条）；原生渲染仍待验收。已同步调整设置页导航标题为「设置」、“做过的菜”与购物清单统一页标题字号、购物清单主按钮改为「复核入库」；菜谱详情对未提供用量的菜谱只显示一次说明，并把还缺行的「我有」收进右侧同排（IDE 编译诊断 0 条）；菜谱详情与添加食材页的导航栏/窗口背景已补齐为 `#FFFCF6`（IDE 编译诊断 0 条），原生视觉与点击反馈待验收。第 1/2/3/4 轮业务实现、原生页面验收改动、原型、测试和文档已提交到本地 `main`（最新提交见 `git log -1 --oneline`，未推送）。`app.json` 引用的 8 个 Tab 图标已按手绘涂鸦风重新生成并提交（餐碗/定位针/冰箱/眨眼猫头，程序抠图着色两态，成品见[图标原型](prototypes/tab-icons-v1/index.html)）；`tab-recipes*.png`、`paw-reference.png`、`colored-shake.png`、`shake-hamburger-outline.png/.svg` 为有意移除的旧参考资源（当前未被 `app.json` 引用），不要擅自还原。第 3 轮附近页已由用户手动验证暂未发现问题；2026-12-16 用户手动测试第 4 轮相关流程与近期 UI 修正暂未发现问题（具体环境、设备型号、基础库与逐项覆盖未留档）。第 5 轮消耗联动已暂缓（用户判断持续维护库存门槛高，库存保留手动管理）。2026-12-18 用户反馈已完成 P0 页面验收人工测试（设备型号、基础库版本、逐页与 A01～A10 结论及截图未留档）；逐项截图验收仍待补，详见 [round4-handoff.md](round4-handoff.md)。

- 仅查看设计时，用本地浏览器打开[第二版 HTML](prototypes/homepage-v2/index.html)。微信体验请在开发者工具导入项目根目录，普通编译，首屏为 `pages/index/index`。终端回归无法验证胶囊、相机、摇动和地图导航。
- 若获得的是带 `SANITIZED.md` 的副本，先阅读副本说明。真实 AppID、接口凭据及本地私有配置未提供。可先做离线测试；真实服务联调需在经授权的本地环境完成，不能向用户索取明文凭据写进对话。

## 3. 按任务找代码

| 要追踪的行为 | 入口和依赖 |
| --- | --- |
| 导航与启动 | [页面注册和四个 Tab](../app.json)、[应用入口](../app.js)。目录存在不代表路由已注册 |
| 橘猫、筛选与弹层 | [首页逻辑](../pages/index/index.js) 的 reveal、cancelReveal、openList、loadList；[展示辅助](../pages/index/home.js)、[模板](../pages/index/index.wxml)、[样式](../pages/index/index.wxss)和[资源](../assets/home/) |
| 推荐、搜索、详情 | [菜谱服务](../services/recipes.js) 的 localCandidates、supplement、pick；[本地库](../services/local_recipes.js)、[外部接口](../services/api.js)、[菜谱详情](../pages/recipe-detail/index.js) |
| 食材、到期和录入 | [匹配规则](../services/ingredient-match.js)、[库存服务](../services/inventory.js)、[库存页](../pages/inventory/inventory.js)、[添加](../pages/add-item/index.js)、[小票复核](../pages/ocr-review/index.js) |
| 缺料与采购 | [清单服务](../services/shopping-list.js)、[清单页面](../pages/shopping/shopping.js)、[采购复核页](../pages/purchase-review/index.js)、[库存操作服务](../services/stock-operation.js)。四态、同轮合并、已购后再添加、统一复核、幂等写入与恢复 |
| 库存选菜与草稿 | [库存页](../pages/inventory/inventory.js)、[添加页](../pages/add-item/index.js)、[草稿复核](../pages/ocr-review/index.js)、[草稿解析](../services/inventory-draft.js)、[库存服务](../services/inventory.js)、[按食材找菜](../services/recipes.js) |
| 外出 | [地点服务](../services/location.js)、[会话状态](../services/outing-session.js)、[门店收藏](../services/store-favorites.js)、[转盘配置](../services/turntable-settings.js)、[转盘](../pages/nearby/index.js)、[首页外出入口](../pages/index/index.js)、[设置](../pages/settings/index.js) |
| 个人数据 | [我的](../pages/my/my.js)、[收藏](../services/favorites.js)、[做过](../services/cooked.js) |
| 既有验证 | [首页回归](../tests/home.test.js)、[P0 可信度](../tests/p0-trust.test.js)、[第 1 轮流程](../tests/recipe-flow.test.js)、[第 2 轮库存录入](../tests/inventory-flow.test.js)、[第 3 轮外出选店与转盘](../tests/nearby-flow.test.js)、[第 4 轮购物入库](../tests/purchase.test.js) |

## 4. 数据约定与易错点

| 现有存储项 | 接手时必须保留的语义 |
| --- | --- |
| `inventory_data` | 按库存条目保存。名称可归一匹配，不能据此合并不同批次或推断用量 |
| `shoppingList` | 条目含 `status`：`pending` / `purchased` / `processed` / `skipped`，并保留旧 `checked` 同步读写；旧无 `status` 数据按 `checked` 懒规范为已购待处理/待购，不能据此自动入库，保留未知字段。同轮仅合并 `pending` 且名称/单位兼容项的来源；已购/已处理后再添加新建待购，单位冲突独立行；`processed`/`skipped` 不能通过取消勾选回退，清理只影响清单不影响库存；`setCheckedForAll` 批量勾选/退回只作用于 `pending ↔ purchased`，一次读取一次写入、失败不改数据，不碰已处理项；`removePurchased` 批量删除只移除 `purchased`，一次读取一次写入、失败不改数据，不动 `pending`/`processed`/`skipped` 与库存；未完成入库操作存在时页面禁用批量删除 |
| `stockOperations` | 采购入库操作记录（数组）。必须先持久化未完成操作再逐行写库存、最后更新 `shoppingList`；`operationId` 一次确认固定，行 `batchId` 稳定，库存条目写入 `batchId` / `sourceOperationId` 用于幂等恢复。清单更新失败保留 `awaiting_sync`，重试/重启只补清单；逐行失败保留失败行可重试，内容变化拒绝旧操作号，新预览需 `supersedeOperation` 旧操作 |
| `recipeHistory`、`mealChoice` | 前者是推荐历史，后者是最近一次选择，当天恢复选定状态。二者都不是实际吃过的证据 |
| `favorites`、`cooked` | 收藏/做过已支持稳定 ID 与名称快照，旧数据仅唯一匹配时关联，歧义保留原文；做过当前只保留旧数据查看/删除，不再从选定/看步骤/完成步骤自动写入。第 5 轮实际用餐与库存消耗联动已暂缓，未经新授权不要写入新餐次事件或自动扣库存 |
| `turntableSettings`、`userInfo` | 保留转盘配置、历史条数和用户资料。不能用清空缓存代替兼容旧数据；新增 `customListItems: [{id,name}]` 稳定 ID，同时兼容读写旧 `customItems` / `customListText`；`customListMode` 只决定新会话首次附近默认来源，不再在每次 `onShow` 覆盖当前来源；去哪吃页新会话默认来源为 `nearby`（附近门店），仅 `customListMode` 开启时首次默认 `custom`，首页出去吃揭晓仍用美食类型；「我的候选」空状态可按菜谱收藏 `favorites` 与门店收藏 `storeFavorites` 倒序、同名去重生成候选并写入 `customListItems`，文案明确来自收藏、不代表实际吃过；编辑弹层支持逐项删除（草稿态生效、完成后写入）、留空名称行保存时忽略、允许保存空列表，界面不展示固定 ID；临时排除不写入设置 |
| `storeFavorites` | 门店收藏独立存储，记录 `{key, source, storeId, name, address, latitude, longitude, savedAt}`，键为 `source:storeId`。不能写入菜谱收藏 `favorites`；只有带有效坐标的真实门店可收藏 |
| 外出会话（仅内存） | `services/outing-session.js` 保存来源、位置、附近候选、美食类型候选、我的候选与临时排除、请求序号/令牌；冷启动清空，不把位置写本地存储。旧请求/旧动画令牌失效后不得写回 |

本地浏览和随机推荐现在只使用本地菜谱库；Lucky Cola 在线补充已停用，腾讯地图 key 仍保留客户端入口并记录风险。地点失败后只能显示明确标注的美食类型。设备事件、请求晚返回和页面切换都要验证，不把旧响应写回新场景。

## 5. 如何安全同步

- **同一工作区**　让下一位模型直接读取当前文件。不要只发旧提交或只发一份计划。Git 差异输出通常不含未跟踪的测试、图片和文档。
- **跨设备或外部模型**　优先使用经核查的脱敏副本。排除 Git 历史、私有配置、本机路径、个人数据和第三方凭据。检查服务代码及配置，不只检查隐藏文件。副本只反映生成时点，后续代码变动需重新制作。
- **回传修改**　请对方列出改动和验证结果，优先回传最小差异。不要用副本覆盖真实项目配置、凭据占位所在行或用户已有修改。
- **维护交接**　每轮更新[开发进度](DEVELOPMENT_STATUS.md)，同步总纲、计划和修改过的设计规则。新增原型按版本放入 `docs/prototypes/`，使用相对链接并在索引标明已选方案、模拟数据和验证环境。项目通过 `packOptions.ignore` 排除 `docs/`，不要从小程序运行代码引用其中资源。

## 6. 可复制给下一位模型的任务说明

> 请先读根目录 AGENTS.md、DESIGN.md、docs/MODEL_HANDOFF.md、docs/DEVELOPMENT_STATUS.md、docs/product-implementation-plan.md 和 docs/round4-handoff.md。当前第 1/2/3/4 轮业务代码、原生页面验收改动、原型、测试和文档已提交到本地 main（最新提交见 `git log -1 --oneline`，未推送）；自动化测试 `node --test tests/*.test.js` 64 项通过；2026-12-18 用户反馈已完成 P0 页面验收人工测试（设备型号、基础库版本、逐页与 A01～A10 结论及截图未留档）。`app.json` 引用的 8 个 Tab 图标已按手绘涂鸦风重新生成并提交，成品见 `docs/prototypes/tab-icons-v1/index.html`；`tab-recipes*.png`、`paw-reference.png`、`colored-shake.png`、`shake-hamburger-outline.png/.svg` 为有意移除的旧参考资源（当前未被 `app.json` 引用），不要擅自还原。第 5 轮「做完一餐到库存消耗」已按产品判断暂缓，不要直接开发；逐项页面截图与 A01～A10 记录仍待补，后续优先按授权评估 1.6 内容补齐或不依赖长期记账的轻量偏好。所有阶段遵循“功能优先 + 每轮最低视觉基线 + 最后统一查漏补缺”，保护已有修改和数据，完成后更新进度并说明实际验证结果。
