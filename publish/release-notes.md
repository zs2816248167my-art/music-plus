Auralis · 星聆（MUSIC++）v2.0.7：重点根治 Android 手机端加载推荐歌曲时界面卡死、点击延迟数秒才生效的问题，并同步更新共享推荐引擎与网易云 SDK 异步加密优化至 Windows 桌面端。

- **共享推荐引擎性能飞跃（双端受益）**：
  - 针对 Android Hermes 上 `normalize('NFKC')` 与 `toLocaleLowerCase()` 导致的高开销，新增经 38,914 个码点 0 偏差校验的 NFKC 白名单与标准 `.toLowerCase()`，并引入 `WeakMap` 特征缓存、`ProfileRankIndex` 预索引与 `Float64Array(8)` 惰性滑窗 MMR（本地 V8 350 候选选 20 首总耗时 `866.8ms → 37.45ms`，重排提速 **64x**，ICU 热调用 `690,268 → 0`）。
  - 召回层新增并发限流（歌单详情并发 2、搜索并发 4），在 `rank` 与 `rerank` 之间插入 `setTimeout(0)` 宏任务让出，确保触摸点击事件不被连续计算抢占；优化搜索综合排序比较器预计算。
- **网易云 SDK 异步加密与体积控制（双端受益）**：
  - 新增严格 16 字节 `generateAesKey16()`，根治偶发密钥长度不足导致的 `AES.java` 异常。
  - 全面切换 `weapiAsync` / `linuxapiAsync` / `eapiAsync` 异步加密并支持 `cancelHttp` 前置拦截；歌单与榜单召回显式限制拉取条数（`1..80`），避免拉取 1000 首巨型 JSON；修复默认推荐榜单误传无效 ID `'1'` 触发的 6 次重试。
- **Android 原生加密线程与首页渲染减负**：
  - `CryptoModule` 异步 AES/RSA/Hash 迁移至独立有界守护线程池（2~4 线程、256 队列 + `CallerRunsPolicy`）并校验 `hasActiveReactInstance()`，彻底解放 RN 单线程 `mqt_native_modules` 给 `UIManager` 切页与网络调度。
  - `Image` 组件对小/中尺寸（`<= 240dp`）无参网易云图床封面自动追加 `?param=` 缩略参数并开启 `resizeMethod="resize"`、`fadeDuration={0}`，刷新期 GPU 封面纹理显存由 `137.34 MB` 降至 **`3.95 MB`**（下降 **97.1%**），常驻内存减少 **179 MB**。
  - 首页 `ListeningHome` 合并 4 路首屏快照为单次 `Promise.allSettled`（带版本代次防覆盖实时事件）、错峰启动推荐歌曲与歌单、改用虚拟化 `FlatList`（带 `getItemLayout`）取代暴力 `key` 重建、隔离播放态订阅；点击单曲「不感兴趣」**0 网络请求**瞬间移除且过滤在途旧请求防止复活。
- **Android 模拟器实测对比**：下拉刷新推荐正忙期间点击 `Charts` 由 `3.26s → ~100~300ms`，点击 `Settings` 由 `4.95s → ~166~200ms`，99th 帧耗时由 `1,350ms → 85ms`，重度掉帧与 `AES.java`/Crash 错误全部归零。
- **Android 升级兼容**：保留应用标识（`io.github.musicplus.player`）、发布签名与本地数据。请安装与当前版本相同架构的 APK；使用通用包的用户继续选择 `universal.apk`。SHA-256 校验见 `SHA256SUMS.txt`。
- **Windows 桌面端**：`Auralis-2.0.7-x64.exe` / `Auralis-2.0.7-portable.exe` 同步内置最新共享推荐引擎与网易云 SDK 优化并升级版本号至 `2.0.7`。
