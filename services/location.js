const util = require('../utils/util');
const mapConfig = require('../config/map.local');
const TENCENT_MAP_KEY = typeof mapConfig.TENCENT_MAP_KEY === 'string' ? mapConfig.TENCENT_MAP_KEY.trim() : '';

class LocationService {
    constructor() {
        this.restaurantCache = {};
        this.addressCache = {};
    }

    /**
     * Search for nearby restaurants using Tencent Map API
     * @param {number} latitude 
     * @param {number} longitude 
     */
    searchNearbyRestaurants(latitude, longitude, radius = 1000) {
        // Check cache first
        // Round coordinates to ~100m precision to increase cache hit rate
        const cacheKey = `${latitude.toFixed(3)},${longitude.toFixed(3)},${radius}`;
        const cached = this.restaurantCache[cacheKey];
        const now = Date.now();

        // Cache valid for 1 hour
        if (cached && (now - cached.timestamp < 3600000)) {
            return Promise.resolve({ list: cached.data, message: '', reason: 'ok' });
        }
        if (!TENCENT_MAP_KEY) {
            return Promise.resolve({ list: [], message: '餐厅查询暂不可用，请改用美食类型', reason: 'error' });
        }

        return new Promise((resolve) => {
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
                timeout: 7000,
                success: ({ data }) => {
                    if (!data || data.status !== 0 || !Array.isArray(data.data)) {
                        resolve({ list: [], message: '餐厅查询失败，请重试', reason: 'error' });
                        return;
                    }
                    const list = data.data.filter(item => item.title && item.location &&
                        Number.isFinite(item.location.lat) && Number.isFinite(item.location.lng))
                        .map(item => {
                            const meters = Number(item._distance || item.distance);
                            return {
                                id: item.id || item.title,
                                name: item.title,
                                type: item.category || '餐厅',
                                address: item.address || '',
                                latitude: item.location.lat,
                                longitude: item.location.lng,
                                distance: meters > 0 ? Math.round(meters) + 'm' : ''
                            };
                        });
                    if (list.length) this.restaurantCache[cacheKey] = { timestamp: now, data: list };
                    resolve({
                        list,
                        message: list.length ? '' : '周围未找到餐厅，请换个位置',
                        reason: list.length ? 'ok' : 'empty'
                    });
                },
                fail: err => {
                    console.warn('餐厅查询失败', err.errMsg);
                    resolve({ list: [], message: '网络异常，请重试', reason: 'error' });
                }
            });
        });
    }

    /**
     * Get address from coordinates (Reverse Geocoding)
     */
    reverseGeocoder(latitude, longitude) {
        // Check cache
        const cacheKey = `${latitude.toFixed(4)},${longitude.toFixed(4)}`;
        const cached = this.addressCache[cacheKey];
        if (cached) {
            return Promise.resolve(cached);
        }
        if (!TENCENT_MAP_KEY) {
            return Promise.resolve('定位获取失败');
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

    foodTypes() {
        return ['火锅', '日料', '汉堡', '披萨', '烤肉', '水饺', '米线', '韩国料理', '螺蛳粉',
            '烧烤', '烤鱼', '麻辣烫', '川菜', '炸串', '牛肉面', '粤菜', '盖饭', '寿司', '小馄饨', '烤鸭']
            .map((name, index) => ({ name, title: name, type: '美食类型', id: 'food_' + index }));
    }
}

module.exports = new LocationService();
