const util = require('../utils/util');

class LocationService {
    constructor() {
        this.restaurantCache = {};
        this.addressCache = {};
    }

    /**
     * Get user's current location
     */
    getUserLocation() {
        return new Promise((resolve, reject) => {
            wx.getFuzzyLocation({
                type: 'wgs84',
                success: (res) => {
                    resolve(res);
                },
                fail: (err) => {
                    reject(err);
                }
            });
        });
    }

    /**
     * Search for nearby restaurants using Tencent Map API
     * @param {number} latitude 
     * @param {number} longitude 
     */
    searchNearbyRestaurants(latitude, longitude, radius = 1000) {
        const TENCENT_MAP_KEY = 'NUJBZ-5T3WL-DEDPN-EW6LV-O37KO-WTB74';

        // Check cache first
        // Round coordinates to ~100m precision to increase cache hit rate
        const cacheKey = `${latitude.toFixed(3)},${longitude.toFixed(3)},${radius}`;
        const cached = this.restaurantCache[cacheKey];
        const now = Date.now();

        // Cache valid for 1 hour
        if (cached && (now - cached.timestamp < 3600000)) {
            return Promise.resolve({ list: cached.data, message: '' });
        }

        return new Promise((resolve) => {
            // If key is not set, return mock data
            if (TENCENT_MAP_KEY === 'YOUR_TENCENT_MAP_KEY') {
                this.getMockData().then(mock => {
                    resolve({ list: mock, message: '定位失败，显示默认推荐' });
                });
                return;
            }

            // Only fetch the first page (20 items) to save quota
            wx.request({
                url: 'https://apis.map.qq.com/ws/place/v1/search',
                data: {
                    key: TENCENT_MAP_KEY,
                    keyword: '美食',
                    boundary: `nearby(${latitude},${longitude},${radius})`,
                    page_size: 20,
                    page_index: 1
                },
                success: (res) => {
                    if (res.data.status === 0) {
                        const restaurants = (res.data.data || []).map((item, index) => ({
                            id: item.id || index,
                            name: item.title,
                            type: item.category,
                            distance: item.distance ? `${item.distance}m` : '未知'
                        }));

                        if (restaurants.length > 0) {
                            // Save to cache
                            this.restaurantCache[cacheKey] = {
                                timestamp: Date.now(),
                                data: restaurants
                            };
                            resolve({ list: restaurants, message: '' });
                        } else {
                            // Empty results -> Mock
                            this.getMockData().then(mock => {
                                resolve({ list: mock, message: '周围未找到餐厅，显示默认推荐' });
                            });
                        }
                    } else {
                        // API Error -> Mock
                        this.getMockData().then(mock => {
                            resolve({ list: mock, message: '定位失败，显示默认推荐' });
                        });
                    }
                },
                fail: (err) => {
                    if (err.errMsg && err.errMsg.includes('domain')) {
                    }
                    // Network/System Error -> Mock
                    this.getMockData().then(mock => {
                        resolve({ list: mock, message: '定位失败，显示默认推荐' });
                    });
                }
            });
        });
    }

    /**
     * Get address from coordinates (Reverse Geocoding)
     */
    reverseGeocoder(latitude, longitude) {
        const TENCENT_MAP_KEY = 'NUJBZ-5T3WL-DEDPN-EW6LV-O37KO-WTB74';

        // Check cache
        const cacheKey = `${latitude.toFixed(4)},${longitude.toFixed(4)}`;
        const cached = this.addressCache[cacheKey];
        if (cached) {
            return Promise.resolve(cached);
        }

        return new Promise((resolve) => {
            wx.request({
                url: 'https://apis.map.qq.com/ws/geocoder/v1/',
                data: {
                    location: `${latitude},${longitude}`,
                    key: TENCENT_MAP_KEY,
                    get_poi: 0
                },
                success: (res) => {
                    if (res.data.status === 0) {
                        const address = res.data.result.address;
                        this.addressCache[cacheKey] = address; // Cache address
                        resolve(address);
                    } else {
                        resolve('未知位置: ' + res.data.message);
                    }
                },
                fail: (err) => {
                    resolve('定位获取失败');
                }
            });
        });
    }

    getMockData() {
        return new Promise((resolve) => {
            // A larger pool of mock restaurants to make it feel dynamic
            const pool = [
                { name: '麦当劳', type: '快餐' },
                { name: '肯德基', type: '快餐' },
                { name: '汉堡王', type: '快餐' },
                { name: '火锅', type: '火锅' },
                { name: '日料', type: '日料' },
                { name: '星巴克', type: '咖啡' },
                { name: '瑞幸咖啡', type: '咖啡' },
                { name: '喜茶', type: '奶茶' },
                { name: '奈雪的茶', type: '奶茶' },
                { name: '必胜客', type: '披萨' },
                { name: '达美乐', type: '披萨' },
                { name: '水饺', type: '中式快餐' },
                { name: '米线', type: '中式快餐' },
                { name: '韩国料理', type: '韩国料理' },
                { name: '螺蛳粉', type: '快餐' },
                { name: '烧烤', type: '烧烤' },
                { name: '烤鱼', type: '川菜' },
                { name: '麻辣烫', type: '小吃' },
                { name: '绝味鸭脖', type: '卤味' },
                { name: '炸串', type: '小吃' }
            ];

            // Randomly select 20 items to ensure we have enough for refresh
            const count = 20;
            const shuffled = pool.sort(() => 0.5 - Math.random());
            const selected = shuffled.slice(0, count);

            // Add random distances
            const result = selected.map((item, index) => ({
                id: index,
                name: item.name,
                type: item.type,
                distance: Math.floor(Math.random() * 800 + 100) + 'm' // 100m to 900m
            }));

            setTimeout(() => {
                resolve(result);
            }, 500);
        });
    }
}

module.exports = new LocationService();
