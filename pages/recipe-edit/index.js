const userRecipesService = require('../../services/user-recipes');

function clone(value) {
    return JSON.parse(JSON.stringify(value));
}

function buildCuisineGroups(selected) {
    return Object.keys(userRecipesService.CUISINES_BY_GROUP).map(group => ({
        group,
        options: userRecipesService.CUISINES_BY_GROUP[group].map(value => ({
            value,
            selected: value === selected
        }))
    }));
}

function decorateForm(form) {
    return {
        ...form,
        ingredients: form.ingredients.map(item => ({
            name: item.name || '',
            amount: item.amount || '',
            unit: item.unit || '',
            unknown: !!item.unknown,
            error: item.error || ''
        })),
        steps: form.steps.map(step => ({
            text: step && step.text ? step.text : '',
            error: step && step.error ? step.error : ''
        }))
    };
}

Page({
    data: {
        title: '新增菜谱',
        subtitle: '我的专属菜单',
        editing: false,
        categories: userRecipesService.CATEGORIES.slice(),
        difficulties: ['1', '2', '3', '4', '5'],
        cuisineGroups: buildCuisineGroups(''),
        form: decorateForm(userRecipesService.emptyForm()),
        errors: {},
        summaryError: ''
    },

    onLoad(options) {
        this.recipeId = '';
        this.form = userRecipesService.emptyForm();
        let title = '新增菜谱';
        if (options && options.id) {
            const id = decodeURIComponent(options.id);
            const recipe = userRecipesService.getById(id);
            if (!recipe) {
                wx.showToast({ title: '菜谱不存在或已删除', icon: 'none' });
                wx.navigateBack();
                return;
            }
            this.recipeId = id;
            this.form = userRecipesService.formFromRecipe(recipe);
            title = '编辑菜谱';
        }
        this.setData({
            title,
            subtitle: this.recipeId ? '修改后仍只保存在本机' : '我的专属菜单',
            editing: !!this.recipeId,
            form: decorateForm(this.form),
            cuisineGroups: buildCuisineGroups(this.form.cuisine),
            errors: {},
            summaryError: ''
        });
    },

    scrollTop() {
        if (typeof wx.pageScrollTo === 'function') {
            wx.pageScrollTo({ scrollTop: 0, duration: 0 });
        }
    },

    onFieldInput(e) {
        const field = e.currentTarget.dataset.field;
        if (!field) return;
        const value = e.detail.value;
        this.form[field] = value;
        const patch = {};
        patch['form.' + field] = value;
        if (this.data.errors && this.data.errors[field]) patch['errors.' + field] = '';
        if (this.data.summaryError) patch.summaryError = '';
        this.setData(patch);
    },

    onEstimatedToggle() {
        this.form.estimated = !this.form.estimated;
        const patch = { 'form.estimated': this.form.estimated };
        if (this.data.errors && this.data.errors.time) patch['errors.time'] = '';
        if (this.data.summaryError) patch.summaryError = '';
        this.setData(patch);
    },

    onCategoryTap(e) {
        const value = e.currentTarget.dataset.value || '';
        this.form.category = value;
        const patch = { 'form.category': value };
        if (this.data.errors && this.data.errors.category) patch['errors.category'] = '';
        if (this.data.summaryError) patch.summaryError = '';
        this.setData(patch);
    },

    // 菜系改为页内分组直选，避免长下拉列表查找；点「不选」可清除已选菜系。
    onCuisineTap(e) {
        const value = e.currentTarget.dataset.value || '';
        this.form.cuisine = value;
        const patch = {
            'form.cuisine': value,
            cuisineGroups: buildCuisineGroups(value)
        };
        if (this.data.errors && this.data.errors.cuisine) patch['errors.cuisine'] = '';
        if (this.data.summaryError) patch.summaryError = '';
        this.setData(patch);
    },

    onDifficultyTap(e) {
        const value = String(e.currentTarget.dataset.value || '');
        const next = String(this.form.difficulty || '') === value ? '' : value;
        this.form.difficulty = next;
        this.setData({ 'form.difficulty': next });
    },

    onIngredientInput(e) {
        const index = Number(e.currentTarget.dataset.index);
        const field = e.currentTarget.dataset.field;
        const item = this.form.ingredients[index];
        if (!item || !field) return;
        item[field] = e.detail.value;
        const patch = {};
        patch['form.ingredients[' + index + '].' + field] = e.detail.value;
        if (item.error) {
            item.error = '';
            patch['form.ingredients[' + index + '].error'] = '';
        }
        if (this.data.summaryError) patch.summaryError = '';
        this.setData(patch);
    },

    toggleUnknown(e) {
        const index = Number(e.currentTarget.dataset.index);
        const item = this.form.ingredients[index];
        if (!item) return;
        item.unknown = !item.unknown;
        if (item.unknown) {
            item.amount = '';
            item.unit = '';
        }
        item.error = '';
        this.setData({ form: clone(this.form) });
    },

    addIngredient() {
        this.form.ingredients.push({ name: '', amount: '', unit: '', unknown: false, error: '' });
        this.setData({ form: clone(this.form) });
    },

    removeIngredient(e) {
        const index = Number(e.currentTarget.dataset.index);
        if (this.form.ingredients.length <= 1) {
            this.form.ingredients = [{ name: '', amount: '', unit: '', unknown: false, error: '' }];
        } else {
            this.form.ingredients.splice(index, 1);
        }
        this.setData({ form: clone(this.form) });
    },

    onStepInput(e) {
        const index = Number(e.currentTarget.dataset.index);
        const step = this.form.steps[index];
        if (!step) return;
        step.text = e.detail.value;
        const patch = {};
        patch['form.steps[' + index + '].text'] = e.detail.value;
        if (step.error) {
            step.error = '';
            patch['form.steps[' + index + '].error'] = '';
        }
        if (this.data.summaryError) patch.summaryError = '';
        this.setData(patch);
    },

    addStep() {
        this.form.steps.push({ text: '', error: '' });
        this.setData({ form: clone(this.form) });
    },

    removeStep(e) {
        const index = Number(e.currentTarget.dataset.index);
        if (this.form.steps.length <= 1) {
            this.form.steps = [{ text: '', error: '' }];
        } else {
            this.form.steps.splice(index, 1);
        }
        this.setData({ form: clone(this.form) });
    },

    onCancel() {
        const canBack = typeof getCurrentPages === 'function' && getCurrentPages().length > 1;
        if (canBack) wx.navigateBack();
        else wx.redirectTo({ url: '/pages/my-recipes/index' });
    },

    onSave() {
        const result = userRecipesService.saveRecipe(this.form, { id: this.recipeId || '' });
        if (!result.ok) {
            if (result.errors) {
                const errors = {};
                this.form.ingredients.forEach(item => { item.error = ''; });
                this.form.steps.forEach(step => { step.error = ''; });
                result.errors.forEach(entry => {
                    if (entry.key.startsWith('ing-')) {
                        const index = Number(entry.key.slice(4));
                        if (this.form.ingredients[index]) this.form.ingredients[index].error = entry.message;
                    } else if (entry.key.startsWith('step-')) {
                        const index = Number(entry.key.slice(5));
                        if (this.form.steps[index]) this.form.steps[index].error = entry.message;
                    } else {
                        errors[entry.key] = entry.message;
                    }
                });
                this.setData({
                    form: clone(this.form),
                    errors,
                    summaryError: result.summary || '还有需要补充的内容，修改后再保存。'
                });
            } else {
                this.setData({ summaryError: result.error || '保存失败，请重试。' });
            }
            this.scrollTop();
            return;
        }
        wx.showToast({ title: result.created ? '已存进这台手机' : '已更新，仍只保存在本机', icon: 'none' });
        wx.redirectTo({ url: '/pages/recipe-detail/index?id=' + encodeURIComponent(result.recipe.id) });
    }
});
