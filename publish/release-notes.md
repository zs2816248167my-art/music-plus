Auralis · 星聆（MUSIC++）v2.0.8：重点解决用搜索栏搜索歌曲后点击播放长时间卡在“歌曲链接获取中...”的问题，双端同步升级多路并发竞速、加密直链拦截、分平台先验选源与热备预热引擎，冷点播提速最高 **95x+**，预热命中达亚毫秒级。

- **双端统一分平台先验排序与加密直链拦截**：
  - 结合最新实网测速结果，新增分平台内置音源冷启动先验顺序（`wy → stellarwave`、`tx → sixinone`、`kw → helloworld`、`kg → fish`、`mg → molan`），不覆盖用户自定义音源，一旦产生实测 EWMA 样本仍严格按实测健康与延迟排序。
  - 统一新增 `isEncryptedAudioUrl`，在竞速判胜、`prefetchAndVerify` 与写缓存之前直接拒绝 `.mgg / .mflac / .qmc* / .kgm / .vpr / .ncm / .kwm` 等 17 种不可直播加密音频直链，避免废链浪费回退重试轮次。
- **Windows 桌面端 3 路滑动窗口竞速与双轨跨源抢跑**：
  - 升级 `chang_shi_jie_xi` 为最多 **3 路滑动窗口并发竞速**（胜出立即 `Abort` 其余在途请求且不将取消败者计入失败冷却），冷启动阶梯延迟缩短至 `150ms`。
  - 收紧单次 `requestMusicUrl` 超时至 `3500ms`，为单源多音质回退增加 `4500ms` 总预算防止 16~32s 叠加；`light` 预热提升至 2 路并发。
  - 新增**阶梯双轨跨源抢跑**：健康源秒出时零额外请求；若原平台全线抖动超时（`tx` `600ms` / 其余平台 `1200ms`），立刻并发增量跨源换源，谁先出合法流立即 `Abort` 另一路。
  - **桌面端实网基准对比（默认 `fish` 选中，320k）**：
    - `wy` 晴天 / 七里香 / 反方向的钟：`24,000ms+` → **`252.7ms / 294.1ms / 438.0ms`**（首包 `67~292ms`，预热/缓存命中 **`0.02~0.08ms`**）。
    - `tx` 晴天：`9,518.6ms` → **`994.2ms`**（自动双轨抢跑切 `kw`/`helloworld`）。
    - `kw` 晴天：`1,623ms` → **`0.6ms`**；`mg` 晴天：`5,005ms` 超时 → **`1,201.8ms`**。
- **Android 端修复热备失效并启用 3 路 QuickJS 并行热备**：
  - 修复 `requestStandbyMusicUrl` 误传新格式 `musicInfo` 导致 4 个热备音源缺失 `songmid / hash / copyrightId / songId` 的 Bug（改传 `toOldMusicInfo()`）。
  - 充分利用原生 `UserApiModule` 已支持的 `MAX_RUNTIMES = 3`，扩展 `standby` + `standby2` 双热备池（优先预热 `stellarwave` + `sixinone` 等高互补源）并按请求代次精准取消，防止误伤同运行时新请求。
  - `urlResolver` 升级最多 **3 路阶梯并发竞速**（非先验首选主源时 0ms 并发高速热备）、2 路并发增量跨平台换源与分平台兜底切源。
  - 修复 `hasMusicUrlMemoryCache` 漏传 `apiId`；搜索结果第 1 页稳定 `250ms` 后静默预热前 3 首；列表 `onPressIn` 预热延迟由 `90ms` 缩至 `20ms`，挂载 `getPicPath` 限制上限 4 并发避免堵塞主通道。
- **Android 升级兼容**：保留应用标识（`io.github.musicplus.player`）、发布签名与本地数据。请安装与当前版本相同架构的 APK；使用通用包的用户继续选择 `universal.apk`。SHA-256 校验见 `SHA256SUMS.txt`。
- **Windows 安装包**：提供 `Auralis-2.0.8-x64.exe`（安装版）与 `Auralis-2.0.8-portable.exe`（便携版）。
