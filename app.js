// app.js
App({
    onLaunch() {
        // Exhibit local storage capability
        try {
            const logs = wx.getStorageSync('logs')
            const list = Array.isArray(logs) ? logs.slice() : []
            list.unshift(Date.now())
            wx.setStorageSync('logs', list.slice(0, 50))
        } catch (err) {
            console.warn('启动日志保存失败', err && (err.message || err.errMsg))
        }

        // Login
        wx.login({
            success: res => {
                // Send res.code to your backend to exchange for openId, sessionKey, unionId
            }
        })
    },
    globalData: {
        userInfo: null,
        inventoryFilter: null
    }
})
