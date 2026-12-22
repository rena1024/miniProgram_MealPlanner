const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const parseReady = import('../tools/recipe-import/parse.mjs');
const buildReady = import('../tools/recipe-import/build.mjs');
const validateReady = import('../tools/recipe-import/validate.mjs');
const fetchReady = import('../tools/recipe-import/fetch.mjs');
const localRecipes = require('../services/local_recipes.js');

const SAMPLE_MARKDOWN = `# 测试菜 的做法

![测试菜](测试菜.jpg)

从备料到出锅大约需要 20 分钟，一份正好够 2 个人吃。

预估烹饪难度：★★★

预估卡路里：320 大卡

## 必备原料和工具

- 西红柿
- 鸡蛋
- 炒锅

## 计算

- 西红柿 2 个
- 鸡蛋 1.5 个 * 份数
- 盐 适量
- 食用油 = 4ml * 鸡蛋/个

## 操作

1. 西红柿切块。
2. 鸡蛋打散，加少许盐。
   - 小火慢炒。
3. ![步骤图](step.jpg) 热锅倒油，炒熟鸡蛋后盛出。

### 收尾
- 混合翻炒均匀即可出锅。

## 附加内容

- 您的支持是我继续创作的动力。
如果您遵循本指南的制作流程而发现有问题或可以改进的流程，请提出 Issue 或 Pull request。
`;

test('解析基础函数：中文数字、分数、范围与 Markdown 清理', async () => {
    const { parseChineseNumber, normalizeAmountToken, cleanInline } = await parseReady;

    assert.equal(parseChineseNumber('半'), 0.5);
    assert.equal(parseChineseNumber('两'), 2);
    assert.equal(parseChineseNumber('十'), 10);
    assert.equal(parseChineseNumber('十二'), 12);
    assert.equal(parseChineseNumber('二十'), 20);
    assert.equal(parseChineseNumber('1/2'), 0.5);
    assert.equal(parseChineseNumber('2.5'), 2.5);
    assert.equal(parseChineseNumber('abc'), null);

    assert.equal(normalizeAmountToken('2½'), '2.5');
    assert.equal(normalizeAmountToken('½'), '0.5');
    assert.equal(normalizeAmountToken('1.50'), '1.5');
    assert.equal(normalizeAmountToken('十'), '10');
    assert.equal(normalizeAmountToken('10-15'), '10-15');
    assert.equal(normalizeAmountToken('10 到 15'), '10-15');

    assert.equal(cleanInline('**加粗** [链接](https://example.com) `code`'), '加粗 链接 code');
    assert.equal(cleanInline('步骤 ![图](a.jpg) 完成'), '步骤 完成');
});

test('解析食材用量：数值、范围、公式、适量、份数、括号与可选', async () => {
    const { parseIngredientLine, isToolLike } = await parseReady;

    assert.deepEqual(parseIngredientLine('西红柿 2 个'), {
        name: '西红柿',
        amount: '2',
        unit: '个',
        rawText: '西红柿 2 个',
        amountUnknown: false
    });
    assert.deepEqual(parseIngredientLine('老抽：2ml'), {
        name: '老抽',
        amount: '2',
        unit: 'ml',
        rawText: '老抽：2ml',
        amountUnknown: false
    });
    assert.deepEqual(parseIngredientLine('方便面用量为 1 包'), {
        name: '方便面',
        amount: '1',
        unit: '包',
        rawText: '方便面用量为 1 包',
        amountUnknown: false
    });
    assert.deepEqual(parseIngredientLine('冷冻玉米粒(30g)'), {
        name: '冷冻玉米粒',
        amount: '30',
        unit: 'g',
        rawText: '冷冻玉米粒(30g)',
        amountUnknown: false
    });

    const range = parseIngredientLine('盐 10-15ml');
    assert.equal(range.name, '盐');
    assert.equal(range.amount, '10-15');
    assert.equal(range.unit, 'ml');
    assert.equal(range.amountUnknown, false);
    assert.equal(range.confirmReason, '用量为范围，请按需确认');

    const servingsFormula = parseIngredientLine('鸡蛋 2个 * 份数');
    assert.equal(servingsFormula.name, '鸡蛋');
    assert.equal(servingsFormula.amount, '2×份数');
    assert.equal(servingsFormula.unit, '个');
    assert.equal(servingsFormula.confirmReason, '用量按份数计算，请按需确认');
    assert.equal(parseIngredientLine('盐 = 1.5-2g * 份数').amount, '1.5-2×份数');

    const perPerson = parseIngredientLine('葱 1根 / 人');
    assert.equal(perPerson.amount, '1/人');
    assert.equal(perPerson.confirmReason, '用量按人数计算，请按需确认');

    const formula = parseIngredientLine('食用油 = 4ml * 鸡蛋/个');
    assert.equal(formula.name, '食用油');
    assert.equal(formula.amountUnknown, true);
    assert.equal(formula.amount, '');
    assert.equal(formula.unit, '');
    assert.equal(formula.confirmReason, '用量按公式计算，请按需确认');

    const unknown = parseIngredientLine('盐 适量');
    assert.equal(unknown.name, '盐');
    assert.equal(unknown.amountUnknown, true);
    assert.equal(unknown.amount, '');
    assert.equal(unknown.unit, '');
    assert.match(unknown.confirmReason, /按口味确认/);

    const optional = parseIngredientLine('[可选] 香菜 5g');
    assert.equal(optional.name, '香菜');
    assert.equal(optional.amount, '5');
    assert.equal(optional.unit, 'g');
    assert.equal(optional.optional, true);

    assert.equal(parseIngredientLine('1 汤匙 = 15ml'), null);
    assert.equal(parseIngredientLine(''), null);
    assert.equal(parseIngredientLine('注：盐不要太多'), null);
    assert.equal(isToolLike('炒锅'), true);
    assert.equal(isToolLike('打蛋器'), true);
    assert.equal(isToolLike('西红柿'), false);
});

test('解析完整 Markdown：标题、分类、难度、卡路里、份数、食材、步骤与提示', async () => {
    const { parseRecipeMarkdown } = await parseReady;
    const { explicitTime, record, report } = parseRecipeMarkdown(SAMPLE_MARKDOWN, {
        path: 'dishes/vegetable_dish/测试菜/测试菜.md'
    });

    assert.equal(record.id, 'vegetable_dish/测试菜/测试菜');
    assert.equal(record.name, '测试菜');
    assert.equal(record.title, '测试菜');
    assert.equal(record.category, '素菜');
    assert.equal(record.difficulty, 3);
    assert.equal(record.calories, 320);
    assert.equal(record.servings, 2);
    assert.equal(record.contentType, 'normal');
    assert.equal(record.image, '');
    assert.equal(record.note, '从备料到出锅大约需要 20 分钟，一份正好够 2 个人吃。');
    assert.equal(record.tips, '您的支持是我继续创作的动力。');
    assert.equal(record.source.path, 'dishes/vegetable_dish/测试菜/测试菜.md');
    assert.equal(record.source.image, 'dishes/vegetable_dish/测试菜/测试菜.jpg');

    assert.deepEqual(record.ingredients.map(item => [item.name, item.amount, item.unit, item.amountUnknown]), [
        ['西红柿', '2', '个', false],
        ['鸡蛋', '1.5×份数', '个', false],
        ['盐', '', '', true],
        ['食用油', '', '', true]
    ]);
    assert.equal(record.ingredients[1].confirmReason, '用量按份数计算，请按需确认');
    assert.equal(record.ingredients[2].confirmReason, '用量未标明，按口味确认');
    assert.equal(record.ingredients[3].confirmReason, '用量按公式计算，请按需确认');

    assert.deepEqual(record.steps, [
        { text: '西红柿切块。', index: 1 },
        { text: '鸡蛋打散，加少许盐。；小火慢炒。', index: 2 },
        { text: '热锅倒油，炒熟鸡蛋后盛出。', index: 3 },
        { text: '【收尾】混合翻炒均匀即可出锅。', index: 4 }
    ]);
    assert.deepEqual(explicitTime, {
        minutes: 20,
        source: 'intro',
        text: '从备料到出锅大约需要 20 分钟，一份正好够 2 个人吃'
    });
    assert.deepEqual(report.parseIssues, []);
    assert.ok(!report.servingsDefaulted);
});

test('解析兜底与异常记录：工具过滤、默认份数、无卡路里、速食与解析问题', async () => {
    const { parseRecipeMarkdown } = await parseReady;

    const fallback = parseRecipeMarkdown('# 工具过滤菜\n\n## 必备原料和工具\n\n- 西红柿 2 个\n- 炒锅\n- 打蛋器\n\n## 操作\n\n- 切块。\n', {
        path: 'dishes/vegetable_dish/工具过滤菜/工具过滤菜.md'
    });
    assert.deepEqual(fallback.record.ingredients.map(item => item.name), ['西红柿']);
    assert.equal(fallback.report.ingredientFallback, 1);
    assert.equal(fallback.record.calories, null);

    const noSteps = parseRecipeMarkdown('# 无步骤菜\n\n## 计算\n\n- 盐 适量\n', {
        path: 'dishes/vegetable_dish/无步骤菜/无步骤菜.md'
    });
    assert.equal(noSteps.record.calories, null);
    assert.equal(noSteps.record.servings, 2);
    assert.equal(noSteps.report.servingsDefaulted, true);
    assert.ok(noSteps.report.parseIssues.some(issue => issue.type === 'no-steps'));

    const instantByName = parseRecipeMarkdown('# 方便面\n\n## 必备原料和工具\n\n- 方便面\n\n## 操作\n\n- 泡开。\n', {
        path: 'dishes/staple/方便面/方便面.md'
    });
    assert.equal(instantByName.record.contentType, 'instant');
    assert.equal(instantByName.record.category, '主食');

    const instantByDir = parseRecipeMarkdown('# 速冻饺子\n\n## 必备原料和工具\n\n- 速冻饺子\n\n## 操作\n\n- 煮熟。\n', {
        path: 'dishes/semi-finished/速冻饺子/速冻饺子.md'
    });
    assert.equal(instantByDir.record.category, '半成品加工');
    assert.equal(instantByDir.record.contentType, 'instant');

    const unknownCategory = parseRecipeMarkdown('# 怪菜\n\n## 操作\n\n- 做。\n', {
        path: 'dishes/unknown_dir/怪菜/怪菜.md'
    });
    assert.equal(unknownCategory.record.category, '');
    assert.ok(unknownCategory.report.parseIssues.some(issue => issue.type === 'unknown-category'));
    assert.ok(unknownCategory.report.parseIssues.some(issue => issue.type === 'no-ingredients'));

    const noTitle = parseRecipeMarkdown('## 操作\n\n- 做。\n', {
        path: 'dishes/vegetable_dish/无标题/无标题.md'
    });
    assert.equal(noTitle.record.name, '');
    assert.ok(noTitle.report.parseIssues.some(issue => issue.type === 'missing-title'));
});

test('显式时长提取：简介总时长优先、步骤累加与范围保护', async () => {
    const { extractDurations, extractExplicitTime } = await parseReady;

    const durations = extractDurations('腌制 10 分钟，炖 1-2 小时，半小时');
    assert.deepEqual(durations.map(item => item.minutes).sort((a, b) => a - b), [10, 90, 90]);

    const fromIntro = extractExplicitTime({
        text: '测试菜',
        note: '从备料到出锅大约需要 30 分钟。',
        steps: ['腌制 1 小时']
    });
    assert.equal(fromIntro.minutes, 30);
    assert.equal(fromIntro.source, 'intro');

    const fromSteps = extractExplicitTime({
        text: '测试菜',
        note: '简单好吃。',
        steps: ['腌制 10 分钟', '大火炒 2 分钟']
    });
    assert.equal(fromSteps.minutes, 12);
    assert.equal(fromSteps.source, 'steps');

    assert.equal(extractExplicitTime({ text: '测试菜', note: '', steps: ['煮 300 分钟'] }), null);
    assert.equal(extractExplicitTime({ text: '测试菜', note: '', steps: ['煮 2 分钟'] }), null);
});

test('生成阶段：合并 enrichment、规范化字段、渲染数据模块与报告', async () => {
    const { buildRecords, buildReport, renderDataModule, CUISINES_BY_GROUP, CUISINE_TO_GROUP, CONFIDENCE_LEVELS } = await buildReady;
    const { HOWTOCOOK_COMMIT } = await fetchReady;
    const { validateRecords } = await validateReady;

    assert.equal(Object.keys(CUISINE_TO_GROUP).length, 18);
    assert.equal(CONFIDENCE_LEVELS.join(','), 'high,medium,low');
    for (const [group, cuisines] of Object.entries(CUISINES_BY_GROUP)) {
        for (const cuisine of cuisines) assert.equal(CUISINE_TO_GROUP[cuisine], group);
    }

    const id = 'soup/番茄蛋汤/番茄蛋汤';
    const parsed = {
        commit: HOWTOCOOK_COMMIT,
        duplicateNames: [],
        summary: { servingsDefaulted: 1, issueCount: 0, skippedCalcLines: 0, ingredientFallback: 0 },
        records: [{
            id,
            name: '番茄蛋汤',
            title: '番茄蛋汤',
            category: '汤与粥',
            difficulty: 2,
            calories: null,
            servings: 2,
            contentType: 'normal',
            image: '',
            ingredients: [
                { name: '番茄', amount: '1', unit: '个', rawText: '番茄 1 个', amountUnknown: false },
                { name: '盐', amount: '5', unit: 'g', rawText: '盐 5g', amountUnknown: true, confirmReason: '用量按公式计算，请按需确认' }
            ],
            steps: [{ text: '切块。', index: 99 }, { text: '', index: 100 }, { text: '煮开。', index: 2 }],
            tips: '提示',
            note: '简介',
            source: { path: `dishes/${id}.md`, commit: HOWTOCOOK_COMMIT, image: '' }
        }]
    };
    const entry = {
        cuisineGroup: '中餐',
        cuisine: '家常菜',
        cuisineConfidence: 'high',
        time: 10,
        timeEstimated: true,
        timeSource: 'estimated'
    };
    const enrichment = { sourceCommit: HOWTOCOOK_COMMIT, model: 'test-model', recipes: { [id]: entry } };

    const built = buildRecords(parsed, enrichment);
    assert.equal(built.length, 1);
    const record = built[0];
    assert.equal(record.image, '');
    assert.equal(record.calories, null);
    assert.equal(record.time, 10);
    assert.equal(record.timeEstimated, true);
    assert.equal(record.timeSource, 'estimated');
    assert.equal(record.source.commit, HOWTOCOOK_COMMIT);
    assert.deepEqual(record.ingredients, [
        { name: '番茄', amount: '1', unit: '个', rawText: '番茄 1 个', amountUnknown: false },
        { name: '盐', amount: '', unit: '', rawText: '盐 5g', amountUnknown: true, confirmReason: '用量按公式计算，请按需确认' }
    ]);
    assert.deepEqual(record.steps, [{ text: '切块。', index: 1 }, { text: '煮开。', index: 2 }]);
    assert.deepEqual(validateRecords(built, { expectedCommit: HOWTOCOOK_COMMIT }).errors, []);

    const overridden = buildRecords(parsed, {
        ...enrichment,
        stepOverrides: { [id]: { 2: '煮开后转小火。' } }
    });
    assert.deepEqual(overridden[0].steps, [
        { text: '切块。', index: 1 },
        { text: '煮开后转小火。', index: 2 }
    ]);
    assert.throws(() => buildRecords(parsed, {
        ...enrichment,
        stepOverrides: { 'soup/多余/多余': { 1: '改写。' } }
    }), /stepOverrides 含未在解析结果中的 ID/);
    assert.throws(() => buildRecords(parsed, {
        ...enrichment,
        stepOverrides: { [id]: { 3: '改写。' } }
    }), /步骤序号超出范围/);
    assert.throws(() => buildRecords(parsed, {
        ...enrichment,
        stepOverrides: { [id]: { 1: '  ' } }
    }), /必须为非空字符串/);
    assert.throws(() => buildRecords(parsed, {
        ...enrichment,
        stepOverrides: { [id]: { '1.5': '改写。' } }
    }), /步骤序号无效/);
    assert.throws(() => buildRecords(parsed, {
        ...enrichment,
        stepOverrides: []
    }), /stepOverrides 应为对象/);

    assert.throws(() => buildRecords(parsed, { ...enrichment, sourceCommit: 'deadbeef' }), /sourceCommit.*不一致/);
    assert.throws(() => buildRecords({ ...parsed, commit: 'deadbeef' }, enrichment), /parsed\.json 的 commit/);
    assert.throws(() => buildRecords(parsed, { ...enrichment, recipes: {} }), /缺少 1 道菜谱的辅助字段/);
    assert.throws(() => buildRecords(parsed, {
        ...enrichment,
        recipes: { ...enrichment.recipes, 'soup/多余/多余': entry }
    }), /未在解析结果中的 ID/);

    const text = renderDataModule(built, HOWTOCOOK_COMMIT);
    assert.ok(text.includes(`const SOURCE_COMMIT = "${HOWTOCOOK_COMMIT}";`));
    assert.ok(text.includes('module.exports = '));
    assert.ok(!text.includes('__ICHI_HOWTOCOOK_COMMIT__'));
    const prefix = 'module.exports = ';
    const assignment = text.slice(text.indexOf(prefix) + prefix.length).trim();
    assert.ok(assignment.endsWith(';'));
    const serialized = assignment.slice(0, -1);
    assert.ok(serialized.includes('"commit":SOURCE_COMMIT'));
    const parsedModule = JSON.parse(serialized.replace(/"commit":SOURCE_COMMIT/g, `"commit":${JSON.stringify(HOWTOCOOK_COMMIT)}`));
    assert.deepEqual(parsedModule, built);

    const report = buildReport(built, parsed, enrichment, { commit: HOWTOCOOK_COMMIT });
    assert.equal(report.total, 1);
    assert.equal(report.coverage.amountKnown, 1);
    assert.equal(report.coverage.amountUnknown, 1);
    assert.equal(report.coverage.amountUnknownRatio, 0.5);
    assert.equal(report.coverage.packagedImages, 0);
    assert.equal(report.enrichment.entries, 1);
    assert.equal(report.enrichment.stepOverrideRecipes, 0);
    assert.equal(report.enrichment.stepOverrideSteps, 0);
    assert.equal(report.time.explicit, 0);
    assert.equal(report.time.estimated, 1);
    assert.equal(report.time.estimatedRatio, 1);
    assert.deepEqual(report.cuisine.groups, { 中餐: 1 });
    assert.equal(report.parse.issueCount, 0);
});

test('生成数据通过校验且与 enrichment.json 完整对齐', async () => {
    const { validateRecords } = await validateReady;
    const { HOWTOCOOK_COMMIT } = await fetchReady;
    const { CATEGORY_MAP } = await parseReady;
    const { CONFIDENCE_LEVELS, CUISINE_TO_GROUP } = await buildReady;

    assert.equal(localRecipes.length, 374);
    const result = validateRecords(localRecipes, { expectedCommit: HOWTOCOOK_COMMIT });
    assert.deepEqual(result.errors, []);
    assert.deepEqual(result.warnings, []);
    assert.equal(result.stats.total, 374);
    assert.deepEqual(Object.keys(result.stats.categories).sort(), Object.values(CATEGORY_MAP).sort());
    assert.equal(result.stats.contentType.normal + result.stats.contentType.instant, 374);
    assert.equal(result.stats.timeExplicit + result.stats.timeEstimated, 374);
    const usedCuisines = Object.keys(result.stats.cuisine);
    assert.ok(usedCuisines.length >= 10);
    for (const cuisine of usedCuisines) assert.ok(CUISINE_TO_GROUP[cuisine]);
    for (const level of Object.keys(result.stats.cuisineConfidence)) assert.ok(CONFIDENCE_LEVELS.includes(level));
    assert.equal(result.stats.amountUnknownRatio, Math.round((result.stats.amountUnknown / result.stats.ingredientItems) * 1000) / 1000);
    assert.ok(localRecipes.every(record => record.source.commit === HOWTOCOOK_COMMIT));

    const enrichmentPath = path.join(__dirname, '..', 'tools', 'recipe-import', 'enrichment.json');
    const enrichment = JSON.parse(fs.readFileSync(enrichmentPath, 'utf8'));
    assert.equal(enrichment.sourceCommit, HOWTOCOOK_COMMIT);
    assert.deepEqual(Object.keys(enrichment.recipes).sort(), localRecipes.map(record => record.id).sort());
    const byId = new Map(localRecipes.map(record => [record.id, record]));
    for (const [id, entry] of Object.entries(enrichment.recipes)) {
        const record = byId.get(id);
        assert.equal(record.cuisine, entry.cuisine);
        assert.equal(record.cuisineGroup, entry.cuisineGroup);
        assert.equal(record.cuisineConfidence, entry.cuisineConfidence);
        assert.equal(record.time, entry.time);
        assert.equal(record.timeEstimated, !!entry.timeEstimated);
        assert.equal(record.timeSource, entry.timeSource);
    }

    const stepOverrides = enrichment.stepOverrides || {};
    assert.ok(Object.keys(stepOverrides).length > 0);
    for (const [id, overrides] of Object.entries(stepOverrides)) {
        const record = byId.get(id);
        assert.ok(record, `stepOverrides 含未知菜谱 ${id}`);
        for (const [stepNumber, text] of Object.entries(overrides)) {
            assert.equal(record.steps[Number(stepNumber) - 1].text, text);
        }
    }
    const imageReference = /(?:参见图|见图|如图|下图|上图|附件链接中的图片|参考图|配图|插图|网图|图[一二三四五六七八九十0-9])/;
    const leftover = localRecipes.flatMap(record =>
        record.steps.filter(step => imageReference.test(step.text)).map(step => `${record.id}#${step.index}`)
    );
    assert.deepEqual(leftover, []);
});

test('校验器能识别字段损坏、重复 ID、重名与未约定字段', async () => {
    const { validateRecords } = await validateReady;
    const { HOWTOCOOK_COMMIT } = await fetchReady;
    const base = JSON.parse(JSON.stringify(localRecipes.find(record => record.id === 'soup/紫菜蛋花汤')));
    assert.ok(base);

    const check = (mutate, pattern) => {
        const record = JSON.parse(JSON.stringify(base));
        mutate(record);
        const result = validateRecords([record], { expectedCommit: HOWTOCOOK_COMMIT });
        assert.ok(result.errors.some(message => pattern.test(message)), `期望匹配 ${pattern}，实际：${result.errors.join(' | ')}`);
    };

    assert.deepEqual(validateRecords([], { expectedCommit: HOWTOCOOK_COMMIT }).errors, ['数据不是非空数组']);
    assert.deepEqual(validateRecords(null, { expectedCommit: HOWTOCOOK_COMMIT }).errors, ['数据不是非空数组']);
    assert.ok(validateRecords([null], { expectedCommit: HOWTOCOOK_COMMIT }).errors.some(message => message.includes('记录不是对象')));

    check(record => { record.id = ''; }, /缺少数值\/字符串 id/);
    check(record => { record.id = 'unknown_dir/x/x'; record.source.path = 'dishes/unknown_dir/x/x.md'; }, /首段目录.*不在分类目录映射中/);
    check(record => { record.source.path = 'other/x.md'; }, /source\.path 应为 dishes\/<id>\.md/);
    check(record => { record.name = ''; }, /name 为空/);
    check(record => { record.title = '另一个名字'; }, /title 应与 name 一致/);
    check(record => { record.category = '火星菜'; }, /category 不在 10 类映射内/);
    check(record => { record.difficulty = 0; }, /difficulty/);
    check(record => { record.calories = 0; }, /calories/);
    check(record => { record.servings = 0; }, /servings/);
    check(record => { record.contentType = 'fast'; }, /contentType/);
    check(record => { record.cuisine = '火星菜'; }, /cuisine 不在枚举内/);
    check(record => { record.cuisineGroup = record.cuisineGroup === '中餐' ? '西餐' : '中餐'; }, /不一致/);
    check(record => { record.cuisineConfidence = 'unknown'; }, /cuisineConfidence/);
    check(record => { record.timeSource = 'guess'; }, /timeSource 非法/);
    check(record => { record.timeEstimated = !record.timeEstimated; }, /timeEstimated 与 timeSource 不一致/);
    check(record => { record.time = 300; }, /time 应为 1～240/);
    check(record => {
        record.timeEstimated = true;
        record.timeSource = 'estimated';
        record.time = 7;
    }, /预估时间应为 5 分钟整数/);
    check(record => { record.ingredients = []; }, /ingredients 应为非空数组/);
    check(record => {
        record.ingredients = [{ name: '盐', amount: '1', unit: '个', rawText: '盐 1 个', amountUnknown: true, confirmReason: '需确认' }];
    }, /未知用量不应填 amount\/unit/);
    check(record => {
        record.ingredients = [{ name: '盐', amount: '', unit: '', rawText: '盐 适量', amountUnknown: true, confirmReason: '' }];
    }, /未知用量必须给出 confirmReason/);
    check(record => {
        record.ingredients = [{ name: '盐', amount: '10-15', unit: 'g', rawText: '盐 10-15g', amountUnknown: false }];
    }, /范围\/公式用量必须标记 confirmReason/);
    check(record => {
        record.ingredients = [{ name: '盐', amount: '若干', unit: 'g', rawText: '盐 若干', amountUnknown: false }];
    }, /amount 不是数字开头/);
    check(record => { record.steps = []; }, /steps 应为非空数组/);
    check(record => { record.steps[0].index = 99; }, /steps\[0\]\.index 应为 1/);
    check(record => { record.steps[0].text = ''; }, /steps\[0\]\.text 为空/);
    check(record => { record.steps[0].text = '切块（参见图一）。'; }, /steps\[0\]\.text 含未展示图片的引用/);
    check(record => { record.tips = 1; }, /tips 应为字符串/);
    check(record => { record.note = null; }, /note 应为字符串/);
    check(record => { record.source = null; }, /缺少 source/);
    check(record => { record.source.commit = 'deadbeef'; }, /source\.commit 应为/);

    const duplicateId = validateRecords([base, JSON.parse(JSON.stringify(base))], { expectedCommit: HOWTOCOOK_COMMIT });
    assert.ok(duplicateId.errors.some(message => /重复 id/.test(message)));

    const renamed = JSON.parse(JSON.stringify(base));
    renamed.id = 'soup/重名测试/重名测试';
    renamed.source.path = 'dishes/soup/重名测试/重名测试.md';
    const duplicateName = validateRecords([base, renamed], { expectedCommit: HOWTOCOOK_COMMIT });
    assert.deepEqual(duplicateName.errors, []);
    assert.ok(duplicateName.warnings.some(message => /展示名重复：紫菜蛋花汤/.test(message)));

    const extra = JSON.parse(JSON.stringify(base));
    extra.extra = 1;
    extra.ingredients[0].extra = 'x';
    const unknownKeys = validateRecords([extra], { expectedCommit: HOWTOCOOK_COMMIT });
    assert.ok(unknownKeys.warnings.some(message => /存在未约定字段 extra/.test(message)));
    assert.ok(unknownKeys.warnings.some(message => /ingredients\[0\] 存在未约定字段 extra/.test(message)));
    assert.equal(unknownKeys.errors.length, 0);
});
