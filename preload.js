const { contextBridge, ipcRenderer } = require('electron')

// 向渲染进程暴露安全的窗口控制方法（渲染进程无法直接使用 BrowserWindow）
contextBridge.exposeInMainWorld('windowApi', {
    minimize: () => ipcRenderer.send('window:minimize'),
    close: () => ipcRenderer.send('window:close'),
    // 启动游戏，返回 { ok, message }
    launchGame: () => ipcRenderer.invoke('game:launch')
})
