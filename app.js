// app.js
App({
    onLaunch() {
        // Exhibit local storage capability
        const logs = wx.getStorageSync('logs') || []
        logs.unshift(Date.now())
        wx.setStorageSync('logs', logs)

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
