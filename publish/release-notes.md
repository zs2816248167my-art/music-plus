Auralis · 星聆（MUSIC++）v2.0.5：双端歌曲加载与播放全链路极速引擎升级，围绕动态音源优选、流式首包放行、单连接共享流、受控磁盘缓存、原生原子切歌与双 QuickJS 热备池全面重构播放热路径。

- **Windows 桌面端极速播放引擎**：
  - 新增 `(apiId, platform)` EWMA 动态健康测速与自适应阶梯竞速（健康 `300ms` / 偏慢 `150ms` / 故障 `0ms` 双发），通过 `AbortSignal` 真实中断败者请求并温和记录慢源耗时；跨平台换源升级为增量搜索与并发解析，移除等最慢平台的屏障。
  - 新增受控 **512 MB** L2 音频磁盘缓存（两层键严格隔离音质防低音质污染，设置页支持统计与一键清理），热播改为 **24 KiB** 流式魔数校验即放行并复用同一条上游连接边下边播、原子落盘；修复读取空闲超时掩盖与后缀 Range `bytes=-4096` 误报 `416` 问题。
  - 渲染层新增分级预热调度器（`high > normal > low`）、首屏停留轻预热、按压抢跑、备槽 500ms 提前装填与真实 `onCanPlay` 就绪追踪；实测冷点播 `547~622ms`、L2 磁盘命中 `0.34~0.68ms`、预热命中 `0.02ms`。
- **Android 端原生缓存、原子切歌与双 QuickJS 热备**：
  - 注入原生 `PlaybackCache`（复用唯一 `SimpleCache`、硬字节预算与可取消 `CacheWriter` 真实预下载、异步 `getCacheStatus`、`removeCache`），整曲命中走 `cacheOnly: true` 零联网秒播（强刷同步清理坏缓存）。
  - 新增原生原子切歌 `beginSwitch` / `playTrackNow`，将多次队列 Bridge 往返压成 1 次并按代次丢弃过期切歌；升级 `UserApiModule` 支持无锁非阻塞双 QuickJS 热备池（`default` + `standby`）与阶梯竞速。
  - 在线点播改为命中默认列表零写盘、新曲先内存立播再串行异步落盘，消除二次插入导致“删歌复活”；优化 `filterMusicList` 至 `O(N+M)` 并按 `apiId + quality` 隔离 URL 缓存与索引。
- **Android 升级兼容**：保留应用标识（`io.github.musicplus.player`）、发布签名与本地数据。请安装与当前版本相同架构的 APK；使用通用包的用户继续选择 `universal.apk`。SHA-256 校验见 `SHA256SUMS.txt`。
