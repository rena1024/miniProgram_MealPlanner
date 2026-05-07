const locationService = require('../../services/location');

Page({
    data: {
        restaurants: [],
        allRestaurants: [], // 所有搜索到的餐厅
        spinCount: 0, // 抽取次数
        rotation: 0,
        duration: 0,
        isSpinning: false,
        skew: 0,
        sectorTextRotation: 0,
        locationStatus: '定位中...',
        latitude: 0,
        longitude: 0,
        radius: 2000,
        showResult: false,
        selectedRestaurant: null
    },

    onShow() {
        this.loadSettings();
    },

    loadSettings() {
        const settings = wx.getStorageSync('turntableSettings') || {};
        const oldRadius = this.data.radius;
        const oldCustomMode = this.data.customListMode;

        this.setData({
            radius: settings.radius || 2000,
            refreshThreshold: settings.refreshThreshold || 3,
            customListMode: settings.customListMode || false,
            customListText: settings.customListText || ''
        });

        // If custom list mode is on, use custom items
        if (this.data.customListMode) {
            if (settings.customItems && settings.customItems.length > 0) {
                const customRestaurants = settings.customItems.map((item, index) => ({
                    id: `custom_${index}`,
                    name: item,
                    type: '自定义',
                    distance: '-'
                }));

                // Check if custom items have changed by comparing with current restaurants
                const itemsChanged = !this.data.allRestaurants ||
                    this.data.allRestaurants.length !== customRestaurants.length ||
                    this.data.allRestaurants.some((r, i) => r.name !== customRestaurants[i].name);

                // Reset state when switching to custom mode or when items change
                this.setData({
                    allRestaurants: customRestaurants,
                    locationStatus: '自定义列表',
                    rotation: 0,
                    spinCount: 0,
                    showResult: false
                });

                // Always reinitialize wheel to ensure it shows current items
                this.initWheel(customRestaurants);
            } else {
                // Fallback if empty
                this.setData({
                    locationStatus: '自定义列表(空)',
                    rotation: 0,
                    spinCount: 0,
                    showResult: false
                });
                this.initWheel([{ name: '请添加选项', id: 'empty' }]);
            }
        } else {
            // If switched back from custom mode or radius changed, refresh location search
            if (oldCustomMode || oldRadius !== this.data.radius) {
                // Reset state when switching modes
                this.setData({
                    rotation: 0,
                    spinCount: 0,
                    showResult: false
                });

                // Always load restaurants when switching from custom mode
                if (this.data.latitude && this.data.longitude) {
                    // If we have location, search nearby using EXISTING coordinates
                    locationService.searchNearbyRestaurants(this.data.latitude, this.data.longitude, this.data.radius)
                        .then(result => {
                            const restaurants = result.list || [];
                            this.setData({ allRestaurants: restaurants });
                            const displayRestaurants = restaurants.slice(0, 10);
                            this.initWheel(displayRestaurants);
                        });
                } else {
                    // Otherwise load mock data
                    this.loadMockData();
                }
            } else if (!this.data.restaurants || this.data.restaurants.length === 0) {
                // If no restaurants loaded yet, load mock data
                this.loadMockData();
            }
        }
    },

    goToSettings() {
        wx.navigateTo({
            url: '/pages/settings/index'
        });
    },

    loadMockData() {
        locationService.getMockData().then(restaurants => {
            if (this.data.customListMode) return; // Skip if custom mode
            this.setData({
                allRestaurants: restaurants,
                locationStatus: '默认推荐'
            });
            const displayRestaurants = restaurants.slice(0, 10);
            this.initWheel(displayRestaurants);
        });
    },

    searchNearby() {
        // 直接打开地图让用户选择位置
        this.viewLocation();
    },

    // Deprecated: Auto-location is disabled due to platform restrictions
    initLocation() {
        // Keep for reference or future use if permissions allowed
    },

    viewLocation() {
        if (this.data.customListMode) return;

        const { latitude, longitude } = this.data;
        wx.chooseLocation({
            latitude: latitude || undefined,
            longitude: longitude || undefined,
            success: (res) => {
                this.setData({
                    latitude: res.latitude,
                    longitude: res.longitude,
                    locationStatus: res.name || res.address || '已选位置'
                });

                // Refresh restaurants based on new location
                locationService.searchNearbyRestaurants(res.latitude, res.longitude, this.data.radius)
                    .then(result => {
                        const restaurants = result.list || [];
                        this.setData({ allRestaurants: restaurants, spinCount: 0 });
                        const displayRestaurants = restaurants.slice(0, 10);
                        this.initWheel(displayRestaurants);
                    });
            },
            fail: (err) => {
                // If chooseLocation fails (e.g. cancel), do nothing or show toast
            }
        });
    },

    initWheel(restaurants) {
        const count = restaurants.length;
        const anglePerSector = 360 / count;

        // 计算clip-path: 从圆心出发，画一个扇形
        // 需要计算扇形终点的坐标
        const angleRad = (anglePerSector * Math.PI) / 180;
        const endX = 50 + 50 * Math.sin(angleRad);
        const endY = 50 - 50 * Math.cos(angleRad);

        const clipPath = `polygon(50% 50%, 50% 0%, ${endX}% ${endY}%)`;

        // 文字旋转角度：扇形角度的一半，使文字指向圆心
        const textRotation = anglePerSector / 2;

        const restaurantsWithAngle = restaurants.map((r, i) => ({
            ...r,
            angle: i * anglePerSector,
            clipPath: clipPath
        }));

        this.setData({
            restaurants: restaurantsWithAngle,
            textRotation: textRotation
        });
    },

    startSpin() {
        if (this.data.isSpinning || this.data.restaurants.length === 0) return;

        // 增加抽取次数
        const newSpinCount = this.data.spinCount + 1;
        const threshold = this.data.refreshThreshold || 3;

        // 如果抽取次数超过阈值，从所有餐厅中随机更换 (Only in nearby mode)
        if (!this.data.customListMode && newSpinCount > threshold && this.data.allRestaurants.length > 10) {
            const shuffled = [...this.data.allRestaurants].sort(() => Math.random() - 0.5);
            const newDisplay = shuffled.slice(0, 10);

            // 先更新餐厅列表，重置计数
            this.initWheel(newDisplay);
            this.setData({ spinCount: 0 });

            wx.showToast({
                title: '已更新餐厅列表',
                icon: 'success',
                duration: 1500
            });
            return; // 不继续执行抽取，等待用户下次点击
        }

        // 更新抽取次数并开始旋转
        this.setData({ spinCount: newSpinCount, isSpinning: true });

        const count = this.data.restaurants.length;
        const randomIndex = Math.floor(Math.random() * count);
        const anglePerSector = 360 / count;

        // 计算扇形中心角度
        // 扇形i的范围是 [i*angle, (i+1)*angle]
        // 中心是 i*angle + angle/2
        const sectorCenterAngle = randomIndex * anglePerSector + anglePerSector / 2;

        // 计算目标视觉角度：我们需要转盘最终停在 -sectorCenterAngle (mod 360) 的位置
        // 这样扇形中心才会对准正上方(0度)
        // 目标角度在 0-360 范围内应该是：(360 - sectorCenterAngle) % 360
        const targetVisualAngle = (360 - sectorCenterAngle) % 360;

        // 当前角度
        const currentRotation = this.data.rotation;
        const currentVisualAngle = currentRotation % 360;

        // 计算需要旋转的差值
        let diff = targetVisualAngle - currentVisualAngle;
        // 确保差值是正数，保证顺时针旋转
        if (diff < 0) {
            diff += 360;
        }

        // 加上额外的整圈旋转 (5圈)
        const extraSpins = 5;
        const totalRotationToAdd = 360 * extraSpins + diff;

        const finalRotation = currentRotation + totalRotationToAdd;

        this.setData({
            duration: 3,
            rotation: finalRotation
        });

        setTimeout(() => {
            this.setData({
                isSpinning: false,
                selectedRestaurant: this.data.restaurants[randomIndex],
                showResult: true
            });
        }, 3000);
    },

    closeResult() {
        this.setData({ showResult: false });
    },

    retrySpin() {
        this.setData({ showResult: false });
        this.startSpin();
    },

    refreshLocation() {
        this.initLocation();
    },

    resetToDefault() {
        // Reset to default mock data
        this.setData({
            latitude: 0,
            longitude: 0,
            rotation: 0,
            spinCount: 0,
            showResult: false
        });
        this.loadMockData();
    },

    stopProp() { }
})
