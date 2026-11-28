const { app, BrowserWindow, ipcMain } = require('electron')
const path = require('node:path')
const fs = require('node:fs')
const { spawn } = require('node:child_process')
const { watch } = require('node:fs')

// 游戏目录与游戏主程序名
const GAME_DIR_NAME = 'game'
const GAME_EXE_NAME = 'SCP Completely out of control.exe'

// 改动后需要重启主进程的文件
const mainFiles = ['index.js', 'preload.js']

const restartApp = () => {
    app.relaunch()
    app.exit(0)
}

/**
 * 开发环境热重载
 * 页面文件变化 -> 刷新窗口；主进程文件变化 -> 重启应用
 */
const setupHotReload = () => {
    if (app.isPackaged) return

    // 页面目录（html/css/js）：只刷新窗口
    let reloadTimer = null
    watch(path.join(__dirname, 'page'), { recursive: true }, () => {
        clearTimeout(reloadTimer)
        reloadTimer = setTimeout(() => {
            BrowserWindow.getAllWindows().forEach(win => win.webContents.reloadIgnoringCache())
        }, 120)
    })

    // 主进程与预加载脚本：必须重启才能生效
    let restartTimer = null
    mainFiles.forEach(file => {
        watch(path.join(__dirname, file), () => {
            clearTimeout(restartTimer)
            restartTimer = setTimeout(restartApp, 120)
        })
    })
}

const createWindow = () => {
    const win = new BrowserWindow({
        width: 1280,
        height: 720,
        frame: false,
        // 任务栏图标
        icon: path.join(__dirname, 'src/icon/logo.png'),
        // 禁用最大化：避免双击标题框后窗口被放大
        maximizable: false,
        webPreferences: {
            preload: path.join(__dirname, 'preload.js')
        }
    })

    // 屏蔽标题框右键弹出的系统菜单（还原/移动/大小/最小化/关闭）
    win.on('system-context-menu', event => {
        event.preventDefault()
    })

    // 开发环境下开启 devTools
    if (!app.isPackaged) {
        win.webContents.openDevTools({ mode: 'detach' })
    }

    win.loadFile(path.join(__dirname, 'page/index.html'))
}

// 窗口控制：由渲染进程通过 IPC 调用
ipcMain.on('window:minimize', event => {
    const win = BrowserWindow.fromWebContents(event.sender)
    win?.minimize()
})

ipcMain.on('window:close', event => {
    const win = BrowserWindow.fromWebContents(event.sender)
    win?.close()
})

/**
 * 启动游戏
 * 先检查当前目录下是否存在 game 文件夹及游戏主程序，存在则启动
 */
ipcMain.handle('game:launch', () => {
    const gameDir = path.join(__dirname, GAME_DIR_NAME)
    const gameExe = path.join(gameDir, GAME_EXE_NAME)

    if (!fs.existsSync(gameDir)) {
        return { ok: false, message: `当前目录下未找到 ${GAME_DIR_NAME} 文件夹` }
    }
    if (!fs.existsSync(gameExe)) {
        return { ok: false, message: `未找到游戏主程序：${GAME_EXE_NAME}` }
    }

    // 以 game 目录为工作目录启动，避免游戏找不到自身资源
    return new Promise(resolve => {
        const child = spawn(gameExe, [], {
            cwd: gameDir,
            detached: true,
            stdio: 'ignore'
        })

        child.once('error', err => {
            resolve({ ok: false, message: `启动失败：${err.message}` })
        })

        child.once('spawn', () => {
            // 与启动器解除关联，关闭启动器后游戏继续运行
            child.unref()
            resolve({ ok: true, message: '游戏已启动' })
        })
    })
})

app.whenReady().then(() => {
    setupHotReload()
    createWindow()
})
