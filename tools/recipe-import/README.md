# 菜谱导入工具（`tools/recipe-import/`）

用 [Anduin2017/HowToCook](https://github.com/Anduin2017/HowToCook)（Unlicense）固定提交的原始 Markdown 生成小程序离线菜谱数据 `services/local_recipes.js`。工具运行在 Node.js 22，零 npm 依赖，不进入小程序包（`project.config.json` 的 `packOptions.ignore` 已忽略 `tools` 与 `tests`）。

- 固定来源提交：`060a7433067336951686c23c9c9c0cf0bc87a32b`
- 缓存目录：`tools/recipe-import/.cache/`（快照与中间解析结果，不提交、不打包）
- 生成数据：`services/local_recipes.js`（请勿手改）
- 导入报告：`tools/recipe-import/report.json`

## 文件

| 文件 | 作用 |
| --- | --- |
| `fetch.mjs` | 按固定 commit 拉取 `dishes/**/*.md` 快照到 `.cache/howtocook-<commit>/` 并写 `manifest.json`（只登记图片路径，不下载图片）；已有完整缓存时直接复用，`--force` 强制重抓。 |
| `parse.mjs` | 确定性解析 Markdown：标题/分类/难度/卡路里/份数/食材用量/步骤/简介/附加内容/图片路径，并统计解析问题；输出 `.cache/parsed.json`。 |
| `enrichment.json` | 离线整理的时间与菜系辅助字段（`time`、`timeEstimated`、`timeSource`、`cuisineGroup`、`cuisine`、`cuisineConfidence`），可按 ID 修改覆盖。 |
| `build.mjs` | 只读 `.cache/parsed.json` 与 `enrichment.json`，合并生成 `services/local_recipes.js` 与 `report.json`，不调用任何模型或网络接口。 |
| `validate.mjs` | 校验生成数据的字段完整性、ID 唯一、用量/时间/菜系规则与统计；有错误时退出码为 1。 |
| `report.json` | 最近一次生成统计：字段覆盖、用量未知比例、时间显式/预估、菜系分布与置信度、解析问题等。 |

## 运行顺序

在仓库根目录执行：

```bash
node tools/recipe-import/fetch.mjs      # 拉取/复用固定 commit 快照
node tools/recipe-import/parse.mjs      # 生成 .cache/parsed.json 与解析摘要
# 如需调整时间或菜系，编辑 tools/recipe-import/enrichment.json
node tools/recipe-import/build.mjs      # 生成 services/local_recipes.js 与 report.json
node tools/recipe-import/validate.mjs   # 字段与数据完整性校验
node --test tests/*.test.js             # 全量回归（含 tests/recipe-import.test.js）
```

`fetch.mjs` 需要联网访问 GitHub；`parse.mjs`、`build.mjs`、`validate.mjs` 只读本地缓存与文件，可离线重复执行。

## `enrichment.json` 约定

```json
{
  "sourceCommit": "060a7433067336951686c23c9c9c0cf0bc87a32b",
  "model": "offline-curated",
  "recipes": {
    "vegetable_dish/西红柿炒鸡蛋": {
      "cuisineGroup": "中餐",
      "cuisine": "家常菜",
      "cuisineConfidence": "medium",
      "time": 15,
      "timeEstimated": false,
      "timeSource": "explicit"
    }
  }
}
```

- `sourceCommit` 必须与快照/解析结果 commit 一致；`recipes` 必须与解析记录的 ID 集合完全一致（缺项或多出 ID 时 `build.mjs` 报错）。
- 顶层可选 `stepOverrides` 用于人工改写不适合直接展示的步骤文案：`{ "菜谱 ID": { "步骤序号(从 1 开始)": "改写后的展示文本" } }`。`build.mjs` 会校验菜谱 ID 存在、步骤序号为有效正整数且文本非空，序号越界时报错；只替换生成数据中的 `steps[].text`，不改原 Markdown 与 `source.path`。当前登记 4 道菜 7 处，用于清理原步骤对未打包图片的指代。
- 时间：先取简介/步骤中的显式时长；无法可靠求和时由离线整理给出预估，`time` 为 5 的倍数的整数（5～240），`timeEstimated: true` 且 `timeSource: "estimated"`；显式时间为 `timeEstimated: false`、`timeSource: "explicit"`。小程序显示预估为「约 X 分钟（预估）」，快手筛选按 `time ≤ 15` 包含预估项。
- 一级分组 `cuisineGroup`：中餐、西餐、日韩、东南亚、其他。
  - 中餐：家常菜、川菜、粤菜、湘菜、鲁菜、苏浙菜、东北菜、西北菜、其他中餐
  - 西餐：意式、法式、美式、其他西式
  - 日韩：日式、韩式
  - 东南亚：东南亚
  - 其他：印度、其他
- 置信度 `cuisineConfidence`：`high` / `medium` / `low`；低置信度或跨界菜落到「家常菜/其他」，不强判。

## 数据原则

- 不编造用量、步骤或卡路里：源缺少卡路里时 `calories: null`；未知用量（适量/少许/公式/无法拆分）保留 `rawText`，置 `amountUnknown: true`，`amount`/`unit` 为空并附 `confirmReason`，页面显示「用量待确认」；范围/公式/份数换算用量保留原文并带 `confirmReason`。
- `steps` 为 `{ text, index }` 连续编号；`tips` 由「附加内容」多条以 `；` 拼接；`note` 为标题后的简介段落。
- `source.path` 为 `dishes/<id>.md`，`source.commit` 固定为上述提交；成品图默认不打包（`image: ""`），页面按分类使用插画兜底。
- `services/local_recipes.js` 必须保持紧凑单行输出（文件内带 `// prettier-ignore`，不要用 Prettier 展开为多行），以控制小程序源码包体积；`project.config.json` 的 `packOptions.ignore` 同时忽略仓库中保留但不参与运行的新版猫餐盖图 `assets/home/cat-v2.png` 与 `assets/home/cat-out-v2.png`。
- 原图不打包，步骤展示文本必须能脱离图片独立执行：源步骤中的 `【参见图一】`、`（如图 4, 5, 6）`、`收汁到下图后`、`参考附件链接中的图片` 等指代通过 `stepOverrides` 人工校对清理或改写为文字判断标准；`validate.mjs` 会拒绝步骤文本残留 `参见图/见图/如图/下图/上图/附件链接中的图片/参考图/配图/插图/网图/图X` 等图片指代（不影响“图省事”这类普通用词）。`tips` 当前页面不展示，未纳入该校验。
- 解析失败或异常（缺标题、无食材、无步骤、未知目录、重名）记录在解析报告/导入报告，不静默丢弃。

## 本次导入摘要（固定提交）

- 菜谱 374 条；10 类目录全覆盖；食材条目 3073（未知用量 190，比例 0.062）；步骤 3553，无步骤菜谱 0。
- 卡路里/难度/名称/简介 374/374，附加内容 314；成品图源路径 175，打包图片 0；份数使用默认值 201 条。
- 时间：显式 345 / 预估 29（范围 5～240 分钟）；菜系：中餐 289、西餐 56、日韩 16、东南亚 2、其他 11；置信度 high 170 / medium 204 / low 0。
- 解析问题 0、重名 0；速食 `contentType: instant` 14 条。
- 抽样复核（2026-12-21，24 道）：西红柿炒鸡蛋 15 分钟/家常菜、蒜蓉西兰花 15 分钟/家常菜、简易红烧肉 90 分钟/家常菜、辣椒炒肉 30 分钟/湘菜、鱼香肉丝 25 分钟（预估）/川菜、宫保鸡丁 90 分钟/川菜、麻婆豆腐 40 分钟/川菜、清蒸鲈鱼 30 分钟/粤菜、白灼虾 15 分钟/粤菜、地三鲜 40 分钟/东北菜、糖醋里脊 45 分钟/鲁菜、油泼辣子 10 分钟/西北菜、茶叶蛋 30 分钟/家常菜、鸡蛋三明治 10 分钟/其他西式、牛奶燕麦 11 分钟/其他西式、葱油拌面 20 分钟/苏浙菜、蛋炒饭 25 分钟/家常菜、紫菜蛋花汤 20 分钟/家常菜、奶油蘑菇汤 30 分钟/其他西式、番茄牛肉蛋花汤 18 分钟/家常菜、金汤力 5 分钟/其他西式、戚风蛋糕 105 分钟/其他西式、提拉米苏 240 分钟/意式、水煮鱼 90 分钟（预估）/川菜；时间与菜系与菜名/分类/来源一致，未见明显错配。

## 验证记录

- `node tools/recipe-import/validate.mjs`：校验通过，374 条菜谱，0 条提示。
- `node --test tests/*.test.js`：72 项通过（含新增 `tests/recipe-import.test.js` 8 项，覆盖解析规则与数据完整性）。
- 修改的 JS 与工具脚本通过 `node --check`。
