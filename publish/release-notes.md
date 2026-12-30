Auralis · 星聆（MUSIC++）v2.0.6：重点根治 Android 手机端经常出现「无法点击、无法滑动」的卡死现象，完成全链路手势、转场、弹窗与后台阻塞修复。Windows 桌面端本轮无功能改动，仅同步版本号至 2.0.6。

- **Android 导航与弹窗死锁根治**：
  - 移除 `PlayDetail` 与 `SonglistDetail` 高危 `sharedElementTransitions` / `elementTransitions`，杜绝 `react-native-navigation` 无限等待未就绪元素导致全屏透明页拦截触摸；新增双击防重入冷却、在途超时自动解锁、防叠栈与 `pop` 并发去重，并在重建根栈与页面卸载时清理残留组件 ID。
  - 修复 `PlayerMoreSheet` 与 `ArtistPicker` 关闭动画被打断后全屏透明 `<Modal>` 永久死锁问题（先 `stopAnimation` + 超时兜底 + 回调无条件复位 + 关闭期屏蔽拖拽）；修复 `Modal`、`LoadingMask`、`SearchTipList`、`ListMusicSearch` 闭包竞态、`{ finished }` 误判与隐藏期拦触摸，视频壁纸补齐 `pointerEvents="none"`。
  - 修复 `SyncModeModal` 挂载前取消/打开失败/宿主重建时的遮罩残留与握手挂死；`VersionModal` 接入硬件返回键关闭。
- **首页 PagerView 与嵌套滑动修复**：
  - 为 `react-native-pager-view` 6.7.1 新增幂等原生补丁：修复 `NestedScrollableHost` 误发/重复发原生手势通知取消列表点击及起止不配对问题，加入基于 `activePointerId` 单指跟踪与换指重置的横向子滚动协调（首页推荐栏滑完自动交棒外层切页）；修复 `removeAllViews()` 永久清空 `isUserInputEnabled`。
  - 为 `homePagerIdle` 增加挂载/卸载/选页复位与 `settling`/`dragging` 超时兜底，横屏列表跳过检查；列表 `onPressIn` 预取延后 90ms 避免滑动误触发。
- **Compose 播放页、桌面歌词与卡顿消除**：
  - 歌词舞台空白/行间上下滑动可直接流畅浏览，无浏览且动效关闭时不死吞拖动事件；进度条无曲目时不消费触摸，横屏拖拽期间暂停 3 秒自动隐藏。
  - 移除 `CosmicStarfieldRenderer` UI 线程 `join(350)` 同步阻塞，改由 GL 线程在销毁 EGL 后安全释放移交的 `SurfaceTexture`。
  - 桌面歌词默认锁定（`isLock = true`）防默认大面积拦截触摸，修复重复显示 Promise 悬挂与异常残留窗口。
  - `PlaybackCache` 拆分独立 `queryExecutor` 异步化缓存状态查询并将 `shutdown()` 等待限制在 400ms；收敛隐藏页广播与 3 秒轮询，修复 `useBufferProgress` 定时器泄漏与播放列表数组错展对象问题。
- **Android 升级兼容**：保留应用标识（`io.github.musicplus.player`）、发布签名与本地数据。请安装与当前版本相同架构的 APK；使用通用包的用户继续选择 `universal.apk`。SHA-256 校验见 `SHA256SUMS.txt`。
- **Windows 桌面端说明**：`Auralis-2.0.6-x64.exe` / `Auralis-2.0.6-portable.exe` 本轮无代码变更，仅随项目同步版本号至 `2.0.6`。
