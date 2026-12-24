# 第 4 轮 · P2 从购物清单到入库 · 交接说明

更新于 2026-12-15 · 对应 [分轮实施计划](product-implementation-plan.md) 第 4 轮 4.1～4.5、[开发进度](DEVELOPMENT_STATUS.md)、[交接指南](MODEL_HANDOFF.md) 与 [DESIGN.md](../DESIGN.md)

> **实现状态（2026-12-18 更新；2026-12-22 注：本页为第 4 轮历史记录，当前基线见[开发进度](DEVELOPMENT_STATUS.md)：HowToCook 374 条结构化菜谱、113 项测试通过（含第 6 轮轻量偏好 11 项、recent-choices 3 项、库存同日同名合并 1 项）、15 个页面（第 6 轮新增独立「我的偏好」页与「我收藏的店」独立页）；另有未提交的 Remote Debug 源码包修复与第 6 轮实现待手动验证）**：第 4 轮已按用户确认的[原型](prototypes/purchase-flow-v1/index.html)实现业务代码、独立复核页、服务与 `tests/purchase.test.js`；当时完整回归 **64 项通过**。2026-12-16 用户手动测试第 4 轮相关流程与近期 UI 修正暂未发现问题；2026-12-18 用户反馈已完成 P0 页面验收人工测试（具体环境、设备型号、基础库版本、逐页与 A01～A10 结论及截图未留档）。原生页面验收改动（页头精简、我的页改版、附近改名去哪吃、TabBar 配色与手绘涂鸦风 Tab 图标）已提交到本地 `main`（未推送，最新提交见 `git log -1 --oneline`），逐项截图验收仍待补。第 5 轮消耗联动经产品判断暂缓，原型仅保留、不实施。

## 0. 第 4 轮实现结果

- 独立复核页：`pages/purchase-review/index.js/.json/.wxml/.wxss`，已注册到 `app.json`；`ocr-review` 既有小票/多行文本流程保持不变。
- 服务：
  - `services/shopping-list.js`：`pending / purchased / processed / skipped` 四态与旧 `checked=true` 懒兼容；同轮待购按名称与兼容单位合并；已购/已处理后再添加新建待购；单位冲突独立行；`clearCompleted` 只清理已入库/无需入库，`clearChecked` 也仅影响清单，均不删除库存；新增 `saveAll` 供跨存储同步。
  - `services/stock-operation.js`：`createOperationId`、`previewStockChange`、`applyStockChange`、`getRecoverableOperation`、`supersedeOperation` 等；先持久化操作号与行批次 ID，再逐行写库存（库存条目携带 `batchId`/`sourceOperationId`），最后更新清单；重复点击幂等，`awaiting_sync` 重启只补清单，`partial_failed` 只重试失败行，内容变化拒绝旧操作号。
- 页面联动：购物清单按四态分组、支持自由添加/取消勾选/清理已处理/尾部统一复核入口与恢复横幅；采购复核页带出名称、数量、单位、位置、日期，支持跳过非食材、只确认部分、只记有无与未知数量提示、保存锁定、状态说明和结果页「查看库存 / 回到来源菜谱 / 继续处理剩余已购」；菜谱详情 `inList` 只认待购行；「我的」待购数只统计待购项；首页 `onShow` 增加待办提醒并在入库后刷新。
- UI 调整（按用户反馈）：复核页与购物清单不再使用底部弹出原生 `picker`；单位改为卡片内展开选项网格，存放位置改为内联分段按钮，日期改为卡片内嵌 `picker-view`；勾选/名称/跳过同一水平线对齐，记录方式按钮文字居中；重复的每项黄色日期/单位/来源提示收敛为页面级一次说明与字段内联状态；结果页、已入库清单项与恢复横幅不展示操作号、批次 ID 等内部信息（数据仍保留供恢复与幂等使用）。
- 验证：`node --test tests/*.test.js` 57 项通过（新增 `tests/purchase.test.js` 10 项）；修改的 JS 文件通过 `node --check`；JSON 可解析。Chrome 中的原型场景与 320px 无横向溢出已验证；微信开发者工具编译、真机与截图验收待执行。
- 交接注意：`stock-operation.applyStockChange` 每次按当前存储重新读取 `shoppingList`/`inventory_data`，不要绕过服务直接改存储；`shoppingList` 中 `processed/skipped` 行的 `checked` 仅作旧字段兼容，不能据此回退；后续第 5 轮可直接复用库存操作服务，但不要在本轮提前实现扣减。

## 1. 当前仓库基线

- 分支与提交：`main`，第 4 轮实现已提交到本地（未推送）；提交信息可通过 `git log -1 --oneline` 查看，上一轮基线为 `850b4a6`。
- 当前工作区已按授权提交到本地 `main`（未推送，最新提交见 `git log -1 --oneline`）；接手时先 `git status --short` 核实，不要擅自还原历史资源：
  - `tab-recipes*.png`、`paw-reference.png`、`colored-shake.png`、`shake-hamburger-outline.png/.svg` 为已移除的旧参考资源（`app.json` 未引用）；`app.json` 引用的 8 个手绘涂鸦风 Tab 图标已恢复有效并提交。
  - 第 5 轮暂缓原型 `docs/prototypes/meal-flow-v1/` 与图标原型 `docs/prototypes/tab-icons-v1/` 随提交保留。
- 自动化基线：`node --version` 需 Node.js 22；`node --test tests/*.test.js` 当前 **64 项通过**（home 9、p0-trust 6、recipe-flow 8、inventory-flow 10、nearby-flow 19、purchase 12）。
- 已完成轮次：首页改版与第 0 轮可信度（0.4 仅停用 Lucky Cola 并记录腾讯地图客户端 key 风险）、第 1 轮挑菜备料、第 2 轮库存选菜与快速录入、第 3 轮外出选店和转盘、第 4 轮购物清单到入库（业务实现与自动化回归完成，待页面验收）。第 3 轮附近页已由用户手动验证暂未发现问题；2026-12-18 用户反馈已完成 P0 页面验收人工测试（设备型号、基础库版本、逐页与 A01～A10 结论及截图未留档）。设置页/真实选址与地图落点/逐项截图等未逐项留档，逐项截图验收仍待补。
- 打包配置：`project.config.json` 的 `packOptions.ignore` 已排除 `docs/`，原型和文档不能从小程序运行代码引用。

## 2. 第 4 轮目标与通过条件

按 [实施计划](product-implementation-plan.md) 第 4 轮：

- **4.1** 区分「待购 / 已购待处理 / 已入库 / 无需入库」。保留自由添加和取消勾选。旧 `checked=true` 只能说明曾经勾选，不能据此补写库存。
- **4.2** 修正同名项再次添加仍处于已购状态的问题。同一轮待购合并来源；已购项再次需要时允许新建一轮待购，不能覆盖上一批处理状态。单位冲突保留独立行。
- **4.3** 勾选多项后统一复核，带出已有的名称、数量和单位，用户确认位置和日期。支持跳过非食材、只确认部分和返回继续。清除已购不得删除库存。
- **4.4** 保存前生成稳定操作号和每行批次 ID。库存写入成功再更新清单，界面分别展示成功、跳过和失败。退出后可继续未完成操作，重试复用原操作号。
- **4.5** 入库成功后提供「回到这道菜」或「查看库存」。详情重算缺料，首页和「我的」更新待办数量。取消已购勾选不能静默撤销已完成的入库。

**通过条件**：两道菜都缺鸡蛋时仅一项待购且有两个来源；购买 6 个后，多次点击、库存已写但清单更新失败、重启再试，合计只新增 6 个；再次购买同种食材可以正常生成新的待购项。验收样例见计划 A04/A05/A09。

## 3. 现有相关实现与缺口

| 文件 | 已实现语义 | 第 4 轮需要处理 |
| --- | --- | --- |
| [services/shopping-list.js](../services/shopping-list.js) | 存储键 `shoppingList`，数组项 `{id,name,amount,unit,recipes,checked,addedAt,updatedAt}`；`addItem` / `addItems(items, recipeName)` 按名称合并来源（`recipes` 去重），返回 `{ok,added,merged,failed}`；`toggleChecked` 切换 `checked`；`clearChecked` 删除所有 `checked`；写入单次持久化，失败保持原列表 | 目前按名称全局找第一条，**已购项再次添加不会生成新待购**；没有处理状态/操作号/批次 ID/跳过原因/已入库记录；`toggleChecked` 只是切换布尔值；清除已购会丢历史。需要兼容旧 `checked=true` 数据并改造状态模型，保留「同轮待购合并来源、单位冲突独立行」 |
| [pages/shopping/shopping.js](../pages/shopping/shopping.js)、`.wxml`、`.wxss` | 显示清单、来源菜谱标签、勾选已购、删除单项、清除已购；WXML 明确提示“勾选已购只改变清单状态，第 4 轮实现入库” | 需要按状态分组（待购/已购待处理/已入库/无需入库）；勾选后提供统一复核入口；保留自由添加、删除、取消勾选；接入复核页和成功回跳 |
| [pages/recipe-detail/index.js](../pages/recipe-detail/index.js) | `refreshView()` 用 `shoppingListService.getItems()` 的**所有名称**计算 `inList`（第 160 行附近）；`addToShopping()` 从还缺/需确认的选中项生成 `{name, amount: rawAmount, unit: rawUnit}` 加入清单，并提示新增/合并；成功 banner 提供「去清单」 | 第 4 轮出现历史已入库/已购项后，`inList` 不能把已处理行当成仍在待购；应只把待购（或当前有效待购轮次）计为“已在清单”；入库后缺料重算、返回原详情与 `shoppingList` 状态要一致 |
| [services/inventory.js](../services/inventory.js) | 存储键 `inventory_data`；`validateItem` 要求名称、非 presence 时数量>0且单位必填、有效日期、位置在 `fridge_cold`/`fridge_freeze`/`room`；`saveItems(items)` 逐项校验、单次持久化，返回 `{ok,saved,failed}`；每次生成新 `id`；`addItem`、`updateItem` 等 | 没有操作号/幂等、批次 ID、行级重试协议；`saveItems` 一次写整个数组，无法识别“同一操作已写入部分行”后重启补写；需要为采购入库提供可恢复、可重试且不重复新增的写入能力（或在其上包一层稳定操作服务） |
| [services/inventory-draft.js](../services/inventory-draft.js) | `parseLines` / `buildDrafts` 生成草稿；`validateDraft` 校验字段；`toInventoryItem` 转换为库存条目（含 `quantityMode`、`quantity`、`unit`、`category`、`location`、`expireDate` 时间戳）；`LOCATIONS`、`estimatedDate`、`formatLocalDate`、`parseLocalDate`、`normalizeUnit` | 第 4 轮复核可以直接复用草稿校验/转换与日期估算；采购入库需要带出购物清单已有的名称、数量、单位（`amount`/`unit`），并对非食材提供“无需入库/跳过”；注意清单 `amount` 是字符串，单位可能为空或冲突 |
| [pages/ocr-review/index.js](../pages/ocr-review/index.js)、`.wxml`、`.wxss` | 现有统一复核页：读取 `app.globalData.reviewDrafts` / `reviewSource`（或 `ocrTextLines` 解析），可编辑名称、`exact/presence`、数量、单位、分类、位置、日期；勾选参与；`onSave` 调 `inventoryService.saveItems`，逐项保留失败项并可重试，成功后返回；页面支持失败重试/未知数量默认只记有无等既有规则 | 可考虑复用为“采购入库复核”入口，但当前直接调用 `inventoryService.saveItems`，没有稳定操作号、逐行批次 ID、库存/清单跨存储恢复，也没有“跳过非食材/回到这道菜/查看库存”动作；复核页 `onLoad` 会清空 `globalData.reviewDrafts/reviewSource/ocrTextLines`，复用前要确认只在成功/可恢复状态下消费，避免退出后无法恢复未完成操作 |
| [pages/my/my.js](../pages/my/my.js) | `shoppingCount = shoppingListService.getUncheckedCount()`；菜单入口跳购物清单 | 第 4 轮需要让待办数量反映待购项（不能把已购待处理/已入库算作待购），并保持首页/我的刷新 |
| [app.js](../app.js) | `globalData` 有 `userInfo`、`inventoryFilter` | 第 4 轮未复用一次性草稿通道；采购复核从 `shoppingList` 与 `stockOperations` 恢复，`app.js` 无需改动 |
| [新增采购复核页](../pages/purchase-review/index.js)、[库存操作服务](../services/stock-operation.js) | 已实现：独立复核/结果页、四态展示、稳定操作号、行批次 ID、库存已写清单失败恢复、逐行重试与内容变化重新预览 | 后续第 5 轮可复用操作服务模式，但不要提前实现消耗扣减 |
| [tests/recipe-flow.test.js](../tests/recipe-flow.test.js) | 覆盖 `shoppingList.addItems` 同轮合并来源、合并数量单位、写入失败不新增、清单来源展示等 | 既有断言必须继续通过；新增用例放建议新建的 `tests/purchase.test.js`，不要删除/弱化旧测试来适配新模型 |

## 4. 建议实现方案与接口约定

### 4.1 清单状态与兼容

- 保留 `shoppingList` 存储键和旧字段可读；不要清空旧数据。`checked=true` 旧数据只解释为“曾经勾选/已购待处理”，**不能自动写库存**。
- 建议为清单项补充明确状态（名称可自定，但需覆盖计划 4.1 四种含义）：
  - `pending`（待购，`checked` 不应自动写入库存）；
  - `purchased` / `checked` 的已购待处理（用户勾选后等待确认）；
  - `processed`（已入库，记录 `operationId`/`batchId`/`processedAt`）；
  - `skipped`（无需入库，记录原因/时间）。
- 同一轮待购仍按名称合并 `recipes` 来源；单位冲突不强行合并成一行的数量（可保留独立行或标记需确认）。当同名旧项已是 `purchased/processed/skipped` 时，再次从菜谱加入应创建新的待购项，不覆盖旧项状态；若已有同名待购项则继续合并来源。请同步检查 `recipe-detail` 的 `inList` 与 `addToShopping` 反馈，只把有效待购行计为已在清单。
- 旧数据迁移采用读取时兼容/懒迁移：保留原始字段和未知字段；不需要在本轮引入账号或云服务。

### 4.2 新建 `services/stock-operation.js`（建议）

保持纯逻辑可单测，不依赖页面；可操作传入的 inventory/shopping 数据或封装服务快照。建议职责：

- 生成稳定 `operationId`（一次“确认入库”操作固定不变）与每行稳定 `lineId` / `batchId`；
- `previewStockChange(lines, inventory)`：只生成预览，不写盘；逐行整理名称、数量模式、数量/单位、位置、日期、到期时间、来源清单项和跳过的原因；相同名称同轮需要合并时明确规则，已存在的同名库存是新增批次而非静默覆盖；单位不可换算时不猜换算（如个与克、盒与毫升不合并）；
- `applyStockChange(operationId, changes)`：幂等写入。先持久化待处理操作（含 operationId、行、已应用行/库存新增 ID），再写库存；库存成功后再更新清单对应行为已入库；返回 `{ok, status, rows, applied, skipped, failed}`。重复调用同一 operationId 相同内容不得重复新增库存；内容变化必须重新预览/拒绝旧操作号；
- 恢复：应用中断后重新进入，读取待处理操作并按 operationId/行状态补齐未完成步骤；库存已写但清单未更新时，不得再次写库存，只继续更新清单；失败逐行保留原因与输入，可只重试失败行；
- 数据边界：不把库存或清单写入普通日志；不记录精确位置等个人数据；写入失败返回可诊断错误，不能先改 UI 成功状态。

### 4.3 复核与交互

- 购物清单勾选多项后统一复核：带出已勾选待处理项，预填名称、已有 `amount`/`unit`、位置和日期（可沿用 `inventory-draft` 的估算/校验和 `ocr-review` 的字段结构）；允许跳过非食材（如纸巾/塑料袋）、只确认部分、取消返回继续勾选/编辑。
- 保存前预览确认，保存中禁用重复点击；结果页/横幅分别列明成功、跳过、失败数量及行原因，失败的保留输入并可重试失败项；重试必须复用原 `operationId`。
- 成功后保留入口「回到这道菜」（若清单项有 `recipes` 来源，跳到对应菜谱详情重新计算缺料；多来源时可列出/回退到清单）和「查看库存」（跳库存页并刷新）；「我的」和首页待办数量在 `onShow` 刷新。
- 取消已购勾选只能改变待购/待处理选择，不能删除或回滚已经完成的库存批次。
- 新页面/重大交互（复核流程若需要新页或显著改版）**先做可点击原型**，建议 `docs/prototypes/purchase-flow-v1/index.html`，使用合成清单/库存，覆盖成功、部分跳过、重复点击、库存已写清单失败后重试与返回状态；经用户确认后再改业务代码。沿用 `styles/theme.wxss`、320/390px 无横向溢出、安全区不遮挡、失败/禁用/选中状态有文字反馈。

### 4.4 可能改动文件

- 新增：`services/stock-operation.js`、`tests/purchase.test.js`、原型 `docs/prototypes/purchase-flow-v1/index.html`（先确认）。
- 修改：`services/shopping-list.js`、`services/inventory.js`（如需要暴露稳定的写入/恢复接口）、`pages/shopping/*`、`pages/recipe-detail/index.js`、`pages/my/my.js`、`app.js`（仅必要的复核/操作恢复通道）、可能复用/调整 `pages/ocr-review/*`；同步更新进度、计划、交接与设计/原型索引。不要新增未注册页面；若必须新页面需同步 `app.json` 并经用户确认。

## 5. 测试与验收计划

已先写 `tests/purchase.test.js` 再实现最小代码并运行完整回归 `node --test tests/*.test.js`（57 项通过，既有 44 项未修改/未跳过）；原型与业务实现均已落地，原生/真机与截图验收待执行。已覆盖：

1. **状态与兼容**：旧 `checked=true` 读取不自动写库存；待购/已购待处理/已入库/无需入库展示与计数正确；自由添加与删除可用；清除已购不删除库存。
2. **同轮合并与再次添加**：两道菜同缺鸡蛋只生成一条待购且 `recipes` 两个来源；已购/已入库后再次添加同种食材生成新的待购项不覆盖旧状态；单位冲突保留独立行/需确认。
3. **统一复核**：勾选多项带出名称、数量、单位和来源；可跳过非食材、只确认部分、取消返回保留勾选；位置、日期、只记有无等校验沿用第 2 轮规则；保存失败保留输入。
4. **幂等与中断恢复**：连续点击确认只入库一次；库存已写成功后清单写入失败，重启后继续原操作不重复新增；操作号复用、内容变化要求重新预览；按行失败只重试失败项。
5. **联动**：入库成功后回到来源菜谱详情缺料重算、查看库存与我的待办数量刷新；取消已购勾选不能撤销已完成的入库；导航/空状态/320px 安全区在真机或开发者工具核对。
6. **边界与安全**：损坏/非数组存储、写入异常、未知单位、空名称、零/负数数量、并发重复点击、旧数据混合字段均不崩溃、不误报成功、不丢原数据。

## 6. 已知限制与未完成事项

- 第 3 轮真实 `wx.chooseLocation` 权限、真实门店/地图导航落点和设置页原生验收待确认；腾讯地图客户端 key 0.4 风险仍在，不要在第 4 轮顺手改第三方接口或凭据。
- 第 1/2 轮页面真机/开发者工具验收、1.1 首页样式迁移/截图、原 1.6 内容扩量仍在待办池；1.6 已由 2026-12-22 HowToCook 374 条结构化数据覆盖，剩余为抽样核对与展示规则（见 [后续开发计划](next-development-plan.md)）；第 4 轮不要无授权扩大到这些范围。
- 现有 `ocr-review` 的全局草稿通道与页面返回逻辑需谨慎复用；如果选择新复核页，先原型确认并把旧 `ocr-review` 回归保持通过。
- 所有测试/原型使用合成数据，不写入真实票据、个人库存、地址或位置；真实外部服务联调需单独授权。

## 7. 给下一位模型的接手指令（可复制）

> 请先读根目录 AGENTS.md、DESIGN.md、docs/MODEL_HANDOFF.md、docs/DEVELOPMENT_STATUS.md、docs/product-implementation-plan.md 和 docs/round4-handoff.md。先运行 `git status --short`、`git log -1 --oneline` 与 `node --test tests/*.test.js`（当前基线 64 项通过；第 4 轮与原生页面验收改动均已提交到本地 main，未推送）；2026-12-18 用户反馈已完成 P0 页面验收人工测试（设备型号、基础库版本、逐页与 A01～A10 结论及截图未留档）。`app.json` 引用的 8 个手绘涂鸦风 Tab 图标已恢复并提交，`tab-recipes*.png`、`paw-reference.png`、`colored-shake.png`、`shake-hamburger-outline.png/.svg` 为有意移除的旧参考资源，不要擅自还原。第 5 轮「做完一餐到库存消耗」已按产品判断暂缓不要直接开发；下一步补齐逐项页面截图与真实选址/导航验收，再按授权评估 1.6 内容补齐或轻量偏好。所有阶段遵循“功能优先 + 每轮最低视觉基线 + 最后统一查漏补缺”，保护已有修改和数据，完成后更新进度并说明实际验证结果。
