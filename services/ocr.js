// services/ocr.js
/**
 * OCR Service for receipt scanning
 * Handles text recognition and item extraction
 */

class OCRService {
    /**
     * Parse OCR text result to extract items
     * @param {string} text - Raw OCR text
     * @returns {Array} Array of recognized items
     */
    parseReceiptText(text) {
        if (!text) return [];

        const lines = text.split('\n').filter(line => line.trim());
        const items = [];

        // Pattern to match item lines with quantities
        // Examples: "土豆 2个", "鸡蛋 1盒", "牛奶 500ml"
        const itemPattern = /^(.+?)\s*(\d+(?:\.\d+)?)\s*([个斤kgKGgG包瓶盒袋箱ml毫升升L])?\s*$/;

        // Pattern for price-based detection (fallback)
        const pricePattern = /^(.+?)\s+.*?(\d+(?:\.\d+)?)\s*元?\s*$/;

        for (let line of lines) {
            line = line.trim();

            // Skip common receipt headers/footers
            if (this.isNonItemLine(line)) {
                continue;
            }

            // Try to match item with quantity
            let match = line.match(itemPattern);
            if (match) {
                const name = match[1].trim();
                const quantity = parseFloat(match[2]);
                const unit = match[3] || '个';

                items.push({
                    name: name,
                    quantity: quantity,
                    unit: unit,
                    originalText: line,
                    confidence: 0.8
                });
                continue;
            }

            // Try price-based detection (item name followed by price)
            match = line.match(pricePattern);
            if (match) {
                const name = match[1].trim();

                // Skip if name is too short or looks like a total
                if (name.length > 1 && !this.isTotalLine(name)) {
                    items.push({
                        name: name,
                        quantity: 1,
                        unit: '个',
                        originalText: line,
                        confidence: 0.6
                    });
                }
            }
        }

        return items;
    }

    /**
     * Check if line is a non-item line (header, footer, etc.)
     */
    isNonItemLine(line) {
        const skipPatterns = [
            /^(收银|cashier|店铺|商店|超市|市场)/i,
            /^(日期|时间|date|time)/i,
            /^(电话|tel|phone)/i,
            /^(地址|address)/i,
            /^(欢迎|谢谢|thank)/i,
            /^[-=*#]+$/,
            /^(小票|receipt)/i
        ];

        return skipPatterns.some(pattern => pattern.test(line));
    }

    /**
     * Check if line looks like a valid item line
     * Used for auto-selection in UI
     */
    isItemLine(line) {
        if (!line || !line.trim()) return false;
        if (this.isNonItemLine(line)) return false;
        if (this.isTotalLine(line)) return false;

        // It's likely an item if it's not a header/footer/total
        // and has some length
        return line.trim().length > 1;
    }

    /**
     * Check if line looks like a total/summary line
     */
    isTotalLine(text) {
        const totalPatterns = [
            /^(合计|总计|小计|total|sum)/i,
            /^(应收|实收|找零|change)/i,
            /^(优惠|折扣|discount)/i
        ];

        return totalPatterns.some(pattern => pattern.test(text));
    }

    /**
     * Auto-detect category based on item name
     */
    detectCategory(itemName) {
        const categories = {
            vegetable: ['菜', '蔬', '白菜', '土豆', '番茄', '西红柿', '黄瓜', '茄子', '青椒', '洋葱', '生菜', '菠菜'],
            meat: ['肉', '鸡', '鸭', '猪', '牛', '羊', '排骨', '鸡翅', '鸡腿'],
            seafood: ['鱼', '虾', '蟹', '蛤', '扇贝', '牡蛎', '生蚝', '鱿鱼', '墨鱼', '海参', '花甲', '青口'],
            fruit: ['果', '苹果', '香蕉', '橙', '梨', '葡萄', '西瓜', '草莓', '芒果', '桃'],
            dairy: ['奶', '酸奶', '牛奶', '奶酪', '黄油', '乳'],
            snack: ['饼干', '薯片', '糖', '巧克力', '零食', '饮料', '可乐', '雪碧'],
            spice: ['油', '盐', '酱', '醋', '糖', '味精', '鸡精', '料酒', '调料']
        };

        for (let [category, keywords] of Object.entries(categories)) {
            if (keywords.some(keyword => itemName.includes(keyword))) {
                return category;
            }
        }

        return 'other';
    }

    /**
     * Get category icon and name
     */
    getCategoryInfo(categoryId) {
        const categoryMap = {
            vegetable: { name: '蔬菜', icon: '🥬' },
            meat: { name: '肉类', icon: '🥩' },
            seafood: { name: '水产', icon: '🦐' },
            fruit: { name: '水果', icon: '🍎' },
            dairy: { name: '乳制品', icon: '🥛' },
            snack: { name: '零食', icon: '🍪' },
            spice: { name: '调料', icon: '🧂' },
            other: { name: '其他', icon: '📦' }
        };

        return categoryMap[categoryId] || categoryMap.other;
    }
}

module.exports = new OCRService();
