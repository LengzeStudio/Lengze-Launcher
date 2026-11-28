// 页面开启了 CSP，内联 onclick 会被拦截，这里统一用事件监听绑定
document.querySelector('.minimize').addEventListener('click', () => {
    window.windowApi.minimize()
})

document.querySelector('.close').addEventListener('click', () => {
    window.windowApi.close()
})

// 启动游戏：由主进程检查 game 目录与主程序后启动
document.querySelector('.start').addEventListener('click', async () => {
    const result = await window.windowApi.launchGame()
    if (!result.ok) {
        alert(result.message)
    }
})

// 当前选中的游戏索引
const currentGameIndex = 0

// 切换游戏
const switchGame = (index) => {
    // 切换游戏界面
    document.querySelector(`.right-game${index}`).classList.add('active')
    document.querySelector(`.right-game${currentGameIndex}`).classList.remove('active')
    currentGameIndex = index
}