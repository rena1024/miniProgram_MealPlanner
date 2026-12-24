# iChi 饭搭子 · 模型交接指南

这是一款微信原生小程序。用户可以快速决定一餐，也可以用手边的食材主动挑菜。首页以橘猫餐盖保留惊喜感，日常操作允许跳过随机抽取。项目基于 JavaScript、WXML、WXSS、WXS 和微信本地存储。

## 1. 接手顺序

1. 先读根目录 [AGENTS.md](../AGENTS.md) 和[开发进度](DEVELOPMENT_STATUS.md)。确认当前任务和授权，检查工作区现状。
2. 查看[产品总纲](product-analysis-and-roadmap.md)和[实施计划](product-implementation-plan.md)的目标轮次。总纲保留历史评价，计划中列出的新增文件可能还不存在。
3. 做界面时读 [DESIGN.md](../DESIGN.md)，打开[原型与截图索引](prototypes/README.md)。第二版为已选方向，第一版仅供比较。以实际首页为实现参考。
4. 需要理解首页决策或复测时再读[首页改造方案](homepage-redesign.md)与[首页实施计划](homepage-implementation-plan.md)。无需依赖之前的聊天记录。
5. 处理第 4 轮「从购物清单到入库」时读 [第 4 轮交接说明](round4-handoff.md)；第 4 轮业务代码、独立复核页、测试与原型已实现并提交到本地 `main`。第 5 轮「做完一餐到库存消耗」经产品判断暂缓，原型 `docs/prototypes/meal-flow-v1/index.html` 仅作探索保留，不要直接实施。
6. 2026-12-24 基线：本地菜谱为 HowToCook 固定提交的 374 条结构化数据（`validate.mjs` 0 提示），原 1.6「补 50～100 道」扩量任务已覆盖，剩余内容工作为抽样核对与展示规则（见[后续开发计划](next-development-plan.md) P1）；第 6 轮轻量偏好与「我的专属菜单」（本地自建菜谱）已按确认原型实现业务代码（共 124 项通过，页面 17 个）：偏好入口为「我的 → 我的偏好」独立页面 `pages/preferences/index`（**未放入设置页**），我的专属菜单入口为「我的 → 我的菜谱」独立页 `pages/my-recipes/index` 与 `pages/recipe-edit/index`，仅保存在本机、不上传不同步、不改 `services/local_recipes.js`；原生页面/窄屏/截图待用户验收；工作区有未提交的 Remote Debug 源码包修复、第 6 轮实现、我的专属菜单实现与文档改动，源码包体积与 12-18 后新增改动待用户手动验收。2026-12-24 起「做过」判定调整为：首页「在家做」菜谱结果点「就吃这个」与详情页上传/更换成品照会写入 `cooked`，历史 `recentTriedDishes`/`dishPhotos` 首次加载一次性回填并写 `cookedBackfillV1`；查看/完成步骤、收藏、外出选定仍不记做过，不自动扣库存。做过的菜列表改为单行展示：菜名后紧跟菜谱类型（`tagsText`，菜品分类·菜系），做过次数与最近时间放同一行右侧，窄屏/长菜名可自然换行。

用户最新指令决定目标，当前源码和实际测试决定已实现的事实。若历史文档与现状有出入，先指出差异。默认从第 0 轮检查开始，不能据路线图自行发布、重写首页或提前实施后续轮次。

全产品改造统一遵循 **“功能优先 + 每轮守住最低视觉基线 + 最后统一查漏补缺”** 策略：每轮交付功能、异常和最低视觉基线，不做逐页像素级精修；第 6 轮完成后、第 7 轮验收前再集中做全产品视觉查漏补缺。影响可读性、触控、遮挡主操作或状态判断的视觉问题当轮立即修复。详见 [DESIGN.md](../DESIGN.md) 第 6 节与 [开发进度](DEVELOPMENT_STATUS.md) 第 4 节。

## 2. 最小启动和验证

- 在含 [app.json](../app.json) 和 [project.config.json](../project.config.json) 的根目录工作。有 Git 时运行 `git status --short`、`git log -1 --oneline`，确认未提交改动和未跟踪资源。脱敏快照不含 Git 历史。
- 测试使用 Node.js 22 的内置测试运行器，无需安装 npm 依赖。在根目录执行以下命令。

```sh
node --version
node --test tests/*.test.js
```

- 腾讯地图 key 本地配置：复制 `config/map.example.js` 为 `config/map.local.js` 后填写 `TENCENT_MAP_KEY`；`config/map.local.js` 已被 `.gitignore` 忽略，不要提交。缺失或为空时附近餐厅查询与逆地址解析会按失败降级，不发起请求。2026-12-24 确认采用路线 A（个人开发者账号、前端直连、key 随包下发，仅 `searchNearbyRestaurants` 使用；定位选点用 `wx.chooseLocation`，`reverseGeocoder` 保留但未调用，未使用的 `getUserLocation`/`wx.getFuzzyLocation` 已移除，`app.json` 仅声明 `requiredPrivateInfos: ["chooseLocation"]` 且已移除缺失的 `sitemapLocation`）。

当前基线：2026-12-24 复跑 `node --test tests/*.test.js` 共 124 项通过（home 16、p0-trust 6、recipe-flow 15、inventory-flow 15、nearby-flow 23、purchase 13、recipe-import 8、dish-photo 7、preferences 11、recent-choices 3、user-recipes 3、cooked 4），`node tools/recipe-import/validate.mjs` 374 条 0 提示。全页面 UI 一致性修复（首页引入主题修复冲突标签、库存管理页 FAB 底部留白、二级页导航栏统一空标题与 `#FFFCF6` 底色、设置页页内标题与主题、全局 `#FFFCF6` 底色、关键勾选/小按钮 88rpx 命中区、分段控件与 option/unit chip 档位统一）已实现并通过 `PreviewMiniProgram` 0 诊断与 430px/361px 微信开发者工具模拟器截图复核，真机、320px 精确宽度、键盘避让、相册与地图仍待验收。本地菜谱已替换为 HowToCook 固定提交 `060a7433067336951686c23c9c9c0cf0bc87a32b` 的 374 条数据（`tools/recipe-import/` 离线生成 `services/local_recipes.js`，见 [工具说明](../tools/recipe-import/README.md)；`validate.mjs` 374 条 0 提示）；结构化用量/步骤/时间/菜系已接入服务层与详情/首页/收藏/库存页，旧 `local_xxx` 回退与 10 道样例表已移除，原生页面视觉与交互待验收。二级页面统一使用微信原生导航栏返回箭头且不显示导航标题（`navigationBarTitleText: ""`）：菜谱详情取消自定义导航栏，移除自绘「‹ 返回 / ‹ 退出并保留进度 / ‹ 返回详情」顶栏，保留完成卡片内「返回详情」按钮，系统返回经 `onUnload` 保留步骤进度；「我的」常用入口四页（收藏、做过的菜、购物清单、设置）及添加食材、草稿复核、采购复核页同步清空导航标题；`tests/recipe-flow.test.js` 新增结构回归，预览编译诊断 0 条，原生返回箭头/空标题/320px 与截图待验收。我的成品照已按 [dish-photo-v1 原型](prototypes/dish-photo-v1/index.html)实现：`services/dish-photos.js` 按菜谱 ID 在本机保存单张照片（索引 `dishPhotos`、文件 `FileSystemManager.saveFile`），详情页与做饭完成卡片支持默认插画占位、上传/更换/删除确认、相册权限拒绝、保存失败重试与文件丢失回退默认插画，上传/更换成品照会写入做过、不影响库存；原生相册/文件系统与页面截图待验收。库存页「用食材找菜」已由固定覆盖层改为独立页面 `pages/find-recipes/index`（`app.json` 注册，页面共 15 个）：库存页把已选食材名称放入 `app.globalData.findRecipesNames` 后跳转，结果页计算全部/部分命中并用系统原生返回键回到库存，已选状态/分类/排序保留；`tests/inventory-flow.test.js` 覆盖跳转、结果计算、切换、空状态与打开菜谱，原生渲染与截图仍待验收。已同步调整设置页导航标题为「设置」、“做过的菜”与购物清单统一页标题字号、购物清单主按钮改为「复核入库」；菜谱详情对未提供用量的菜谱只显示一次说明，并把还缺行的「我有」收进右侧同排（IDE 编译诊断 0 条）；菜谱详情把牛奶燕麦的「煎蛋烹饪方法」按可选搭配单独展示，不计入主步骤与分步做（`services/recipe-content.js` 的 `optionalGroupsFor` 与 `OPTIONAL_STEP_GROUPS` 登记，原生视觉待验收）；多版本菜谱（牛奶燕麦、宫保鸡丁、回锅肉、青椒酿、太阳蛋、半成品意面）已按 [recipe-versions-v1 原型](prototypes/recipe-versions-v1/index.html)在 `STEP_VERSIONS` 显式登记，`stepVersionsFor` 拆分版本与阶段，详情页做法区用版本卡片切换步骤、多阶段版本显示阶段标题，分步做与完成卡片显示当前版本，版本菜谱进度按 `cookingProgress[recipeId#versionId]` 分开保存（无版本菜谱仍用 `recipeId` 键，旧平铺索引不迁移、原生视觉与截图待验收）；菜谱详情与添加食材页的导航栏/窗口背景已补齐为 `#FFFCF6`（IDE 编译诊断 0 条），原生视觉与点击反馈待验收。第 1/2/3/4 轮业务实现、原生页面验收改动、原型、测试和文档已提交到本地 `main`（最新提交见 `git log -1 --oneline`，未推送）。`app.json` 引用的 8 个 Tab 图标已按手绘涂鸦风重新生成并提交（餐碗/定位针/冰箱/眨眼猫头，程序抠图着色两态，成品见[图标原型](prototypes/tab-icons-v1/index.html)）；`tab-recipes*.png`、`paw-reference.png`、`colored-shake.png`、`shake-hamburger-outline.png/.svg` 为有意移除的旧参考资源（当前未被 `app.json` 引用），不要擅自还原。第 3 轮附近页已由用户手动验证暂未发现问题；2026-12-16 用户手动测试第 4 轮相关流程与近期 UI 修正暂未发现问题（具体环境、设备型号、基础库与逐项覆盖未留档）。第 5 轮消耗联动已暂缓（用户判断持续维护库存门槛高，库存保留手动管理）。2026-12-18 用户反馈已完成 P0 页面验收人工测试（设备型号、基础库版本、逐页与 A01～A10 结论及截图未留档）；逐项截图验收仍待补，详见 [round4-handoff.md](round4-handoff.md)。

- 仅查看设计时，用本地浏览器打开[第二版 HTML](prototypes/homepage-v2/index.html)。微信体验请在开发者工具导入项目根目录，普通编译，首屏为 `pages/index/index`。终端回归无法验证胶囊、相机、摇动和地图导航。
- 若获得的是带 `SANITIZED.md` 的副本，先阅读副本说明。真实 AppID、接口凭据及本地私有配置未提供。可先做离线测试；真实服务联调需在经授权的本地环境完成，不能向用户索取明文凭据写进对话。

## 3. 按任务找代码

| 要追踪的行为 | 入口和依赖 |
| --- | --- |
| 导航与启动 | [页面注册和四个 Tab](../app.json)、[应用入口](../app.js)。目录存在不代表路由已注册 |
| 橘猫、筛选与弹层 | [首页逻辑](../pages/index/index.js) 的 reveal、cancelReveal、openList、loadList；[展示辅助](../pages/index/home.js)、[模板](../pages/index/index.wxml)、[样式](../pages/index/index.wxss)和[资源](../assets/home/) |
| 推荐、搜索、详情 | [菜谱服务](../services/recipes.js) 的 localCandidates、supplement、pick；[本地库](../services/local_recipes.js)、[外部接口](../services/api.js)、[菜谱详情](../pages/recipe-detail/index.js) |
| 我的成品照 | [成品照服务](../services/dish-photos.js)（`savePhoto`/`deletePhoto`/`checkPhoto`/`pickPhoto`）、[详情页](../pages/recipe-detail/index.js) 的顶部展示、成品照条、保存失败重试与做饭完成卡片入口；[测试](../tests/dish-photo.test.js) |
| 食材、到期和录入 | [匹配规则](../services/ingredient-match.js)、[库存服务](../services/inventory.js)、[库存页](../pages/inventory/inventory.js)、[添加](../pages/add-item/index.js)、[小票复核](../pages/ocr-review/index.js) |
| 缺料与采购 | [清单服务](../services/shopping-list.js)、[清单页面](../pages/shopping/shopping.js)、[采购复核页](../pages/purchase-review/index.js)、[库存操作服务](../services/stock-operation.js)。四态、同轮合并、已购后再添加、统一复核、幂等写入与恢复 |
| 库存选菜与草稿 | [库存页](../pages/inventory/inventory.js)、[添加页](../pages/add-item/index.js)、[草稿复核](../pages/ocr-review/index.js)、[找菜结果页](../pages/find-recipes/index.js)、[草稿解析](../services/inventory-draft.js)、[库存服务](../services/inventory.js)、[按食材找菜](../services/recipes.js) |
| 外出 | [地点服务](../services/location.js)、[会话状态](../services/outing-session.js)、[门店收藏](../services/store-favorites.js)、[近期选择](../services/recent-choices.js)、[转盘配置](../services/turntable-settings.js)、[转盘](../pages/nearby/index.js)、[首页外出入口](../pages/index/index.js)、[设置](../pages/settings/index.js) |
| 个人数据 | [我的](../pages/my/my.js)、[收藏](../services/favorites.js)、[做过](../services/cooked.js) |
| 轻量偏好 | [偏好服务](../services/preferences.js)（`tastePreferences`：`cuisines`/`styles`/`todaySkips`/`dislikes`、`isExcluded`、`toggle*`、`addTodaySkip`/`addDislike`、`restore*`、`clearAll`）、[我的偏好页](../pages/preferences/index.js)（入口在[我的](../pages/my/my.js) →「我的偏好」，不在设置页）、[推荐匹配](../services/recipes.js) 的 `prefMatch`/`prefScore`/`candidatesFor`/`emptyStateInfo`、[首页](../pages/index/index.js) 偏好条/偏好理由/反馈弹层/冲突与无匹配空态、[测试](../tests/preferences.test.js) |
| 我的专属菜单 | [专属菜单服务](../services/user-recipes.js)（`userRecipes`：校验、同名校验、读写清洗、`saveRecipe`/`removeRecipe`/`list`/`getById`）、[列表页](../pages/my-recipes/index.js)与[新增/编辑页](../pages/recipe-edit/index.js)（入口在[我的](../pages/my/my.js) →「我的菜谱」）、[查找解析](../services/recipe-resolver.js)与[推荐/按食材找菜](../services/recipes.js)合并、[测试](../tests/user-recipes.test.js)；仅保存在本机、不上传不同步 |
| 既有验证 | [首页回归](../tests/home.test.js)、[P0 可信度](../tests/p0-trust.test.js)、[第 1 轮流程](../tests/recipe-flow.test.js)、[第 2 轮库存录入](../tests/inventory-flow.test.js)、[第 3 轮外出选店与转盘](../tests/nearby-flow.test.js)、[第 4 轮购物入库](../tests/purchase.test.js)、[菜谱导入与校验](../tests/recipe-import.test.js)、[我的成品照](../tests/dish-photo.test.js)、[做过记录](../tests/cooked.test.js)、[轻量偏好](../tests/preferences.test.js) |

## 4. 数据约定与易错点

| 现有存储项 | 接手时必须保留的语义 |
| --- | --- |
| `inventory_data` | 按库存条目保存。名称可归一匹配，不能据此合并不同批次或推断用量。同日添加同名、同位置、同到期日、同数量模式且同单位的食材合并数量（`addItem` 与复核页 `saveItems` 的 `mergeSameDay`），跨日/不同单位/不同批次长期保留独立记录；采购入库默认 `saveItems` 不合并，保留 `batchId`/`sourceOperationId` |
| `shoppingList` | 条目含 `status`：`pending` / `purchased` / `processed` / `skipped`，并保留旧 `checked` 同步读写；旧无 `status` 数据按 `checked` 懒规范为已购待处理/待购，不能据此自动入库，保留未知字段。同轮仅合并 `pending` 且名称/单位兼容项的来源；已购/已处理后再添加新建待购，单位冲突独立行；`processed`/`skipped` 不能通过取消勾选回退，清理只影响清单不影响库存；`setCheckedForAll` 批量勾选/退回只作用于 `pending ↔ purchased`，一次读取一次写入、失败不改数据，不碰已处理项；`removePurchased` 批量删除只移除 `purchased`，一次读取一次写入、失败不改数据，不动 `pending`/`processed`/`skipped` 与库存；未完成入库操作存在时页面禁用批量删除 |
| `stockOperations` | 采购入库操作记录（数组）。必须先持久化未完成操作再逐行写库存、最后更新 `shoppingList`；`operationId` 一次确认固定，行 `batchId` 稳定，库存条目写入 `batchId` / `sourceOperationId` 用于幂等恢复。清单更新失败保留 `awaiting_sync`，重试/重启只补清单；逐行失败保留失败行可重试，内容变化拒绝旧操作号，新预览需 `supersedeOperation` 旧操作 |
| `recipeHistory`、`mealChoice` | 前者是推荐历史，后者是最近一次选择，当天恢复选定状态。二者都不是实际吃过的证据 |
| `favorites`、`cooked`、`cookedBackfillV1` | 收藏已支持稳定 ID 与名称快照，旧数据仅唯一匹配时关联，歧义保留原文。做过记录（`cooked`）的判定：仅首页「在家做」菜谱结果点「就吃这个」写入 `addCooked`（重复选中不新增行、累加 `count` 并刷新 `cookedAt`）；详情页上传或更换成品照成功后写入 `touchCooked`（不存在则新增 `count: 1`，已存在只刷新 `cookedAt` 不累加次数）；删除成品照保留做过。首页「出去吃」的门店/美食类型、去哪吃结果选定、收藏、查看或完成步骤均不写做过。升级后首次 `loadFromStorage()` 通过 `backfillFromSources()` 从旧 `recentTriedDishes`（按 id/名称解析）与 `dishPhotos`（按 recipeId 解析，跳过无法解析的菜谱）一次性回填并写 `cookedBackfillV1: true`；已有 `cooked` 记录保持原次数与时间，同一道菜多来源命中取最近时间；回填或删除后不会因旧来源再次补回。写入失败保留原数据并提示（不阻断选定/上传/成品照保存）。第 5 轮实际用餐与库存消耗联动仍暂缓，未经新授权不要写入新餐次事件或自动扣库存 |
| `turntableSettings`、`userInfo` | 保留转盘配置、历史条数和用户资料。不能用清空缓存代替兼容旧数据；新增 `customListItems: [{id,name}]` 稳定 ID，同时兼容读写旧 `customItems` / `customListText`；`customListMode` 只决定新会话首次附近默认来源，不再在每次 `onShow` 覆盖当前来源；去哪吃页新会话默认来源为 `nearby`（附近门店），仅 `customListMode` 开启时首次默认 `custom`，首页出去吃揭晓仍用美食类型；「我的候选」空状态可按菜谱收藏 `favorites` 与门店收藏 `storeFavorites` 倒序、同名去重生成候选并写入 `customListItems`，文案明确来自收藏、不代表实际吃过；编辑弹层支持逐项删除（草稿态生效、完成后写入）、留空名称行保存时忽略、允许保存空列表，界面不展示固定 ID；临时排除不写入设置 |
| `storeFavorites` | 门店收藏独立存储，记录 `{key, source, storeId, name, address, latitude, longitude, savedAt}`，键为 `source:storeId`。不能写入菜谱收藏 `favorites`；只有带有效坐标的真实门店可收藏；「我的」页常用入口提供「我收藏的店」入口，独立页 `pages/store-favorites/index` 直接读取展示，点击店名/条目主体打开地图导航、右侧取消收藏后可撤销/关闭提示（`restoreFavorite` 恢复原记录） |
| `recentTriedDishes`、`recentEatenStores` | 近期选择独立存储（各最多 20 条，按选定时间倒序）。`recentTriedDishes` 记录首页在家点「就吃这个」的菜 `{id, name, chosenAt}`（同一次选定也会写入 `cooked`）；`recentEatenStores` 记录首页「出去吃」选定及去哪吃结果选定的真实门店 `{key, source, storeId, name, address, latitude, longitude, chosenAt}`，键为 `source:storeId`。仅在明确选定时写入，门店记录不代表实际到店；不能与 `favorites`、`storeFavorites` 混用；去哪吃「我的候选」三个快捷按钮按单一来源去重后替换 `customListItems`，不得把菜谱收藏并入门店候选 |
| `dishPhotos` | 我的成品照索引（对象映射 `recipeId -> { path, savedAt }`），图片文件保存在本机用户数据目录。每道菜只保留一张；保存时先 `saveFile` 再写索引，索引写入失败清理新文件并保留原索引/旧照片，替换成功后清理旧文件，删除时先移除索引再清理文件；`checkPhoto` 通过 `access` 检查丢失文件并清理无效索引，随后回退默认分类插画。仅保存在本机，不上传云端，不写入收藏/库存；详情页成功上传/更换成品照会确保该菜在 `cooked` 中（更换不累加次数，删除成品照不撤销做过），成品照本身不扣减库存 |
| `tastePreferences` | 轻量偏好（版本 1）：`cuisines`（中餐/西餐/日韩/东南亚/其他）、`styles`（家常/快手/辣/减脂/快乐餐）、`todaySkips: [{id,name,date}]`、`dislikes: [{id,name}]`；读取时过滤未知项并去重，`todaySkips` 只保留 `date === 今天`（`YYYY-MM-DD` 本地日期），跨日自动清理；`addTodaySkip`/`addDislike` 互斥；偏好只调整推荐优先顺序（菜系 +2、每个命中口味 +1），未命中偏好的菜只降序不隐藏，零设置保持原顺序；筛选内全部被排除时判为 `conflict` 且不自动放宽；「不喜欢」可恢复，主动搜索不隐藏；重置只清偏好，不改库存、收藏、做过、`recipeHistory`、`mealChoice`、转盘设置；保存失败保留原状态并可重试；不承诺过敏或严格忌口 |
| `userRecipes` | 我的专属菜单（本地自建菜谱）：仅保存在本机，不上传、不同步；记录结构与官方本地菜谱对齐，ID 固定 `user/` 命名空间，读取时忽略损坏或非 `user/` 记录；菜名、分类、食材（名称+用量或「适量」）、步骤必填，耗时/份数/难度/热量/菜系/简介选填，与官方 374 条及已有用户菜谱重名校验；写入失败不覆盖原数据；删除只影响该本地菜谱，收藏/做过保留记录并显示「本地菜谱已删除」降级提示；不改 `services/local_recipes.js` |
| 外出会话（仅内存） | `services/outing-session.js` 保存来源、位置、附近候选、美食类型候选、我的候选与临时排除、请求序号/令牌；冷启动清空，不把位置写本地存储。旧请求/旧动画令牌失效后不得写回 |

本地浏览和随机推荐现在只使用本地菜谱库；Lucky Cola 在线补充已停用，腾讯地图 key 已改为读取本地忽略配置 `config/map.local.js`（示例 `config/map.example.js`，不再硬编码，缺失时失败降级）。地点失败后只能显示明确标注的美食类型。设备事件、请求晚返回和页面切换都要验证，不把旧响应写回新场景。

## 5. 如何安全同步

- **同一工作区**　让下一位模型直接读取当前文件。不要只发旧提交或只发一份计划。Git 差异输出通常不含未跟踪的测试、图片和文档。
- **跨设备或外部模型**　优先使用经核查的脱敏副本。排除 Git 历史、私有配置、本机路径、个人数据和第三方凭据。检查服务代码及配置，不只检查隐藏文件。副本只反映生成时点，后续代码变动需重新制作。
- **回传修改**　请对方列出改动和验证结果，优先回传最小差异。不要用副本覆盖真实项目配置、凭据占位所在行或用户已有修改。
- **维护交接**　每轮更新[开发进度](DEVELOPMENT_STATUS.md)，同步总纲、计划和修改过的设计规则。新增原型按版本放入 `docs/prototypes/`，使用相对链接并在索引标明已选方案、模拟数据和验证环境。项目通过 `packOptions.ignore` 排除 `docs/`，不要从小程序运行代码引用其中资源。

## 6. 可复制给下一位模型的任务说明

> 请先读根目录 AGENTS.md、DESIGN.md、docs/MODEL_HANDOFF.md、docs/DEVELOPMENT_STATUS.md、docs/product-implementation-plan.md 和 docs/round4-handoff.md。当前第 1/2/3/4 轮业务代码、原生页面验收改动、原型、测试和文档已提交到本地 main（最新提交见 `git log -1 --oneline`，未推送）；自动化测试 `node --test tests/*.test.js` 124 项通过（含 `preferences 11`、`recent-choices 3`、`user-recipes 3`、`cooked 4`，dish-photo 7）；首页筛选已按当前菜谱字段更新为菜系（中餐/西餐/日韩/东南亚/其他）、菜品分类（10 类）与场景/偏好多选（清库存/快手/速食/家常/减脂/快乐餐/辣/面），菜系与菜品分类同时满足、场景与偏好组内任一满足；首页临期卡片按到期先后合并展示全部临期食材名称（不逐项展示到期文案），点击「挑一道」进入「用临期食材做什么」后可选择全部或部分临期食材推荐相关菜谱，食材多选与菜品筛选在样式和分组上区分，结果卡提示全部命中的临期食材，原生筛选面板与临期推荐视觉待验收；本地菜谱已替换为 HowToCook 固定提交的 374 条数据（`tools/recipe-import/` 离线生成与校验，旧 `local_xxx` 回退已移除），菜谱数据相关原生页面待验收；二级页面已统一使用原生导航返回箭头并隐藏导航标题，找菜结果改为独立页面 `pages/find-recipes/index`（系统返回回库存），原生页面待验收；我的成品照已按 `docs/prototypes/dish-photo-v1/index.html` 实现 `services/dish-photos.js` 与详情页/做饭完成卡片入口（每道菜独立、仅存本机、上传/更换成品照会写入做过、不影响库存），原生相册/文件系统与页面截图待验收；2026-12-18 用户反馈已完成 P0 页面验收人工测试（设备型号、基础库版本、逐页与 A01～A10 结论及截图未留档）。`app.json` 引用的 8 个 Tab 图标已按手绘涂鸦风重新生成并提交，成品见 `docs/prototypes/tab-icons-v1/index.html`；`tab-recipes*.png`、`paw-reference.png`、`colored-shake.png`、`shake-hamburger-outline.png/.svg` 为有意移除的旧参考资源（当前未被 `app.json` 引用），不要擅自还原。2026-12-24 起「做过」由首页「在家做」点「就吃这个」与详情上传/更换成品照写入 `cooked`（历史 `recentTriedDishes`/`dishPhotos` 首次加载一次性回填并写 `cookedBackfillV1`），查看/完成步骤、收藏、外出选定不写做过；第 5 轮「做完一餐到库存消耗」已按产品判断暂缓，不要直接开发；原 1.6 内容扩量已由 HowToCook 374 条结构化数据覆盖，剩余为抽样核对与展示规则；第 6 轮轻量偏好已按确认的 `docs/prototypes/preferences-v1/index.html` 原型实现（`services/preferences.js`、独立页 `pages/preferences/index`、入口在「我的 → 我的偏好」且未放入设置页、推荐联动与首页反馈/冲突空态、`tests/preferences.test.js` 11 项），原生页面/窄屏/截图待验收。工作区有未提交的 Remote Debug 源码包修复、第 6 轮实现与文档同步（`project.config.json`、`services/local_recipes.js`、`tools/recipe-import/README.md`、`services/preferences.js`、`pages/preferences/`、`services/recipes.js`、`pages/index/*`、`pages/my/*`、`app.json`、`tests/preferences.test.js`、`docs/prototypes/preferences-v1/`、`docs/DEVELOPMENT_STATUS.md` 等），源码包体积待在开发者工具确认，我的专属菜单已按确认的 `docs/prototypes/user-recipes-v1/index.html` 实现（`services/user-recipes.js`、`pages/my-recipes/index`、`pages/recipe-edit/index`、我的页入口与 resolver/候选/按食材找菜合并、`tests/user-recipes.test.js` 3 项，全量 124 项、页面 17 个），仅保存在本机、不上传不同步、不改官方 374 条菜谱，原生页面/截图待验收；未获授权不提交、不推送、不还原这些修改。所有阶段遵循“功能优先 + 每轮最低视觉基线 + 最后统一查漏补缺”，保护已有修改和数据，完成后更新进度并说明实际验证结果。
