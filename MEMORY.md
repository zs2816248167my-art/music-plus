# MUSIC++ 项目记忆（MEMORY.md）

> 维护说明：本文件遵循全局开发规范记录项目状态与多 Agent 协作进度。

## 当前项目概览

- **项目名称**：MUSIC++（`package.json` 中 `name` 为 `music-plus`，当前版本 `2.0.2`，`versionCode` 为 `16`，Android `applicationId` 为 `io.github.musicplus.player`，Windows `appId` 为 `io.github.musicplus.desktop`）。
- **代码基线**：基于 `lyswhut/lx-music-mobile` v1.9.1 修改（`dev` 分支为上游 `fb848072`）。
- **本地工作区**：`D:\MUSIC++`，当前分支 `main`，基线提交 `8d862d4f`（`v2.0.2`，开始本轮工作时与 `origin/main` 一致）。当前有一组 Codex 双端性能与统计修复尚未提交，详情见 2026-12-17 记录。

---

## 仓库迁移专项记录（Antigravity）

### 1. 迁移实施与核查结果（2026-12-09）
- **迁移策略**：按用户确认采用方式 B（新建独立公开开源仓库，不依赖旧仓库过渡，新旧仓库互不影响）。
- **目标新仓库**：`https://github.com/zs2816248167my-art/music-plus`（公开仓库，默认分支 `main`）。
- **Git Remotes**：仅保留 `origin` -> `https://github.com/zs2816248167my-art/music-plus.git`（fetch/push），无 `upstream` 或其他远程仓库。
- **当前本地提交与分支状态（逐一哈希比对全部一致）**：
  - 全部分支（4 个，均已同步至新仓库）：
    - `main`（`917da5a4`，新仓库默认分支，包含仓库地址切换 `88f6b46a`、歌词拖动浏览与选句跳转 `aa6597b5`、`v1.2.1` 发布 `ef459c30` 及 `version.json` 广告同步 `917da5a4`）
    - `codex/immersive-lyrics`（`917da5a4`，当前本地所在分支，已 fast-forward 同步 `main`）
    - `codex/open-source-release`（`814ae0d8`）
    - `dev`（`fb848072`，原版 LX Music v1.9.1 基线）
  - 全部标签（85 个）：原 84 个历史标签 + 新发布标签 `v1.2.1`（指向 `ef459c30`）。
  - 提交历史：完整保留原 1195 次提交及新增 4 次提交，本地工作区仅留本记忆文件 `MEMORY.md` 未入库。
  - 本地 Git 作者配置已清除旧 `local` 覆盖，生效为全局 `zs2816248167my-art <zs2816248167my@gmail.com>`。
- **Git LFS**：未配置 `.gitattributes`，`git lfs ls-files --all` 为空，无 LFS 大文件。
- **工作区未提交修改（全部保留，未作清理、重置或提交）**：
  - 13 个已跟踪文件修改与 2 个未跟踪文件（`LyricBrowseState.kt`、`tools/test-lyric-seek.py`），均属于当前分支正在进行的沉浸式歌词滑动浏览/Seek 与播放同步功能开发；另新增本记忆文件 `MEMORY.md`。
  - Git 忽略目录下存在本机签名密钥 `android/app/music-plus-release.keystore` 与 `android/keystore.properties`（未提交，未暴露）。

### 2. 软件更新机制核查结论
- **核心代码**：`src/utils/version.js` 从 `package.json` 的 `repository.url` 派生 `repositoryUrl` 与 `repositoryPath`（当前硬编码绑定 `margaretbriggs18101985rgu-crypto/music-plus`）。
- **检查与下载链路**：
  1. 主源：`https://api.github.com/repos/<owner>/<repo>/releases/latest`（要求非草稿/非预发布、`vX.Y.Z` 标签、且包含 `SHA256SUMS.txt` 与 5 个架构的 APK：`arm64-v8a`、`armeabi-v7a`、`x86_64`、`x86`、`universal`）。
  2. 备用源：`https://raw.githubusercontent.com/<owner>/<repo>/main/publish/version.json`。
  3. 下载源：`<repositoryUrl>/releases/download/v<version>/SHA256SUMS.txt` 与对应 ABI APK，校验 SHA-256。
  4. 原生安装校验（`UtilsModule.java`）：要求包名一致（`io.github.musicplus.player`）、签名证书与已安装版本完全一致、且 `versionCode` 更高。
- **GitHub Actions 与发布配置**：
  - `.github/workflows/release.yml`：推送 `v*` 标签或手动触发，校验 tag 与 `package.json` 一致，运行 `typecheck` / `lint` / `test`，使用 4 个仓库 Secrets（`KEYSTORE_STORE_FILE_BASE64`、`KEYSTORE_KEY_ALIAS`、`KEYSTORE_PASSWORD`、`KEYSTORE_KEY_PASSWORD`）签名并发布 GitHub Release。
  - `.github/workflows/build-test.yml`：针对 `main` 分支执行 lint、typecheck、test 与 build-test。
  - `.github/workflows/beta-pack.yml` 与 `.github/workflows/publish-version-info.yml` 带有 `if: github.repository == 'lyswhut/lx-music-mobile'` 守卫，仅在上游原仓库触发，不会在本仓库运行。
- **迁移对已安装旧版客户端的影响**：
  - 仅修改本地 Git `origin` 不会直接破坏旧版更新；但**已安装的 APK 内部已打包旧 `package.json` 地址**，仍会请求原 `margaretbriggs18101985rgu-crypto/music-plus`。
  - 若通过 GitHub **Transfer ownership** 转移仓库，GitHub 会为旧仓库 Web/Git/API 提供重定向（但仍需在新仓库保留同一发布签名与 4 个 Actions Secrets）；若新建独立仓库而不转移原仓库，直接停更或删除旧仓库会导致旧客户端无法获取更新，必须保留旧仓库继续发布/镜像或通过旧仓库发布一版指向新仓库的过渡 Release（且保持同一签名密钥）。

### 3. 验证记录与待办事项
- **已验证通过（2026-12-09）**：
  - `npm run typecheck` 通过。
  - `npm run lint` 通过。
  - `npm test` 通过（262 项测试全部通过，0 失败，0 跳过）。
  - `npm run build-test` 通过。
  - `npm run pack:android:debug`（在 `88f6b46a` + 歌词功能工作区上验证）构建成功，且在 `emulator-5554` 上完成覆盖安装与冷启动，logcat 实测请求新仓库更新接口。
  - `:app:testDebugUnitTest` 在含歌词浏览/选句新功能的工作区上通过（`BUILD SUCCESSFUL`）。
  - GitHub Actions 云端 `Run build test`（Run ID `48322588911`）与 `Android release`（Run ID `48322587996`，标签 `v1.2.1`）全部成功。
  - `v1.2.1` 正式 Release 已公开上线：`https://github.com/zs2816248167my-art/music-plus/releases/tag/v1.2.1`（非草稿、非预发布，含 5 架构正式签名 APK 与 `SHA256SUMS.txt` 共 6 个附件），`releases/latest` API 已实测返回 `v1.2.1`。
  - 已同步更新 `publish/version.json`（提交 `917da5a4`）指向 `1.2.1` 并推送至远端 `main`。
- **尚未执行 / 留待后续**：
  - 历史 Issues / Pull Requests / 旧 Release 附件未从旧仓库迁移；未触碰或删除旧仓库。
  - `v1.2.1` 云端正式签名 APK 尚未在本地真机或模拟器上实际下载覆盖安装验证（本地测试用的是同工作区代码构建的 Debug 包；云端正式签名与 `apksigner` / `zipalign` / Android Release 单元测试均已由 CI 验证通过）。
  - **历史文档保留**：`design-qa.md`、`CHANGELOG.md`、`doc/RELEASE_*.md`、`doc/PLAYER_LAYOUTS.md` 与 `doc/qa/*` 中对过去版本发布的旧链接属于历史事实记录，有意保留未改动。


---

## Windows 桌面端与跨端账号云同步开发记录（Antigravity + Codex）

### 1. 分支与架构总览（2026-12-10）
- **开发分支**：`feat/windows-and-account-sync`（基于 `main` `917da5a4` 创建）。
- **协同方式**：Antigravity 负责需求澄清、整体架构设计、审查、跨模块联调修补与本机全量实测；Codex 并行承担 `shared/sync/` + `server/`（Phase 1）、安卓端 `src/`（Phase 2）与 Windows 端 `desktop/`（Phase 3）多文件编码实现。
- **三端统一架构**：
  1. **共享同步协议（`shared/sync/`）**：
     - `types.ts`、`protocol.ts`、`merge.ts`、`index.ts`：定义 5 个同步域（`playlists` 歌单与封面、`recentTracks` 最近播放/每日听歌/播放进度、`preferences` 不喜欢列表与搜索历史、`userApis` 自定义音源、`settings` 过滤本地路径后的跨端设置），支持 `merge` / `cloud` / `local` 三种冲突策略。
  2. **轻量账号与云同步后端（`server/`）**：
     - 基于 Node 24 原生 `node:http` + `node:sqlite` + `node:crypto`（`scrypt` 密码哈希 + HMAC-SHA256 JWT + 乐观锁 409 冲突检测），零第三方运行时依赖。
     - 附带 `Dockerfile`、`docker-compose.yml`、`.env.example` 与 `README.md`，支持本机或 VPS 一键部署。
  3. **安卓端账号登录与云同步（`src/`）**：
     - 新增 `src/utils/accountClient.ts`、`src/store/account/*`、`src/core/accountSync.ts`、设置页 `src/screens/Home/Views/Setting/settings/AccountSync/`（含三语翻译）与端到端测试 `tools/test-account-sync.cjs`。
     - 在 `src/core/backup.ts` 中排除 `@account_session` 避免本地备份泄漏 Token；在 `src/core/init/index.ts` 中非阻塞挂载自动同步。
  4. **Windows 桌面端（`desktop/`）**：
     - 技术栈：Electron 33 + React 18 + TypeScript + Vite + electron-builder。
     - 主进程（`desktop/src/main/*`）：单实例锁、系统托盘、全局媒体快捷键、本地 JSON 持久化、本地音频代理与多平台音乐服务、Node `vm` 自定义音源沙箱、5 域云同步客户端与 IPC。
     - 渲染进程（`desktop/src/renderer/*`）：多主题（深邃暗黑/极光蓝/暖金黑胶/清爽浅色）、发现歌单、排行榜、多源搜索、我的歌单、最近播放、自定义音源、账号与云同步、设置、底部播放器与沉浸式全屏歌词页（支持选句跳转）。

### 2. 验证结果（2026-12-10）
- **已实测通过**：
  - `server/`：`npm run build` 与 `npm test`（6 项测试全通过，覆盖合并算法、JWT 刷新/登出/改密、分域推送拉取与 409 冲突解决）。
  - 安卓端（根目录）：`npm run typecheck` 通过、`npm run lint` 通过、`npm test` **263/263 全通过**（含新增 `tools/test-account-sync.cjs` 端到端测试）、`npm run build-test`（Metro Android bundle）通过。
  - Windows 桌面端（`desktop/`）：`npm run typecheck` 通过、`npm run build`（主进程 + Vite 渲染进程）通过、`npm test`（桌面端存储 + 账号同步对接本地 `server/dist` 5 域同步与冲突合并）通过、`electron-builder --win --dir` 成功产出 `desktop/release/win-unpacked/MUSIC++.exe`。
- **尚未验证 / 后续待办**：
  - 安卓端 Debug APK 尚未在 Android 模拟器上实机安装点击登录 UI 与真机网络联调；
  - Windows 桌面端 `MUSIC++.exe` 尚未在本机图形界面人工点测五个在线平台的真实歌单/榜单/播放链路（`musicService.ts` 线上接口依赖各平台接口稳定性，推荐配合自定义音源使用）。

### 3. GitHub 提交与 `v2.0.0` 发布记录（Antigravity）
- **合并与提交**：`feat/windows-and-account-sync` 已合入 `main` 并推送至 `origin`（功能提交 `4eaf30ee`、版本配置 `fb45e39a`、CI 修复 `11ad830a`）。
- **云端 CI**：`Run build test`（Run ID `48566990475`）与 `Android release`（Run ID `48566990767`）全部通过。
- **正式 Release**：`https://github.com/zs2816248167my-art/music-plus/releases/tag/v2.0.0`（非草稿、非预发布），共 8 个附件：
  - Windows：`MUSIC++-2.0.0-x64.exe`（NSIS 安装包）、`MUSIC++-2.0.0-portable.exe`（便携版）
  - Android：5 架构正式签名 APK（`arm64-v8a`、`armeabi-v7a`、`x86_64`、`x86`、`universal`）与 `SHA256SUMS.txt`。

### 4. Windows 桌面端全面纠错与重构（Antigravity + Codex，2026-12-11）
- **背景**：`v2.0.0` 桌面端初版存在酷我 403、假歌单/假榜单、LX 音源沙箱不兼容且未接入播放、`window.prompt` 失效、关闭窗口死锁、托盘空白图标、队列弹窗常驻遮挡、跨端同步版本号与结构冲突等一批致命问题。
- **核心改造（零改动 `src/`、`shared/`、`server/`，零新增依赖）**：
  1. **五平台真实 SDK 复用**：新增 `desktop/scripts/build-music-sdk.mjs` 与 `desktop/src/main/sdkShims/*`（使用 Vite 自带 `esbuild` 打包 `src/utils/musicSdk/{kw,kg,tx,wy,mg}`、`src/utils/musicVersionMatch.ts` 与 `molan-v2.3.4.json` 为自包含 `sdkBundle.cjs`，并在 `sdkShims/crypto.ts` 中对齐 16 字节 AES Key 根治网易云随机 `Invalid key length`）；重写 `desktop/src/main/musicService.ts`，补充网易云 `/api/cloudsearch/pc`、`/api/v6/playlist/detail` 兜底与咪咕 `lrcUrl` 兜底，双向兼容安卓 `meta` 字段，实现 15 分钟播放 URL 缓存、真实可达性 `probe` 与并发跨源自动换源。
  2. **完整 LX 规范自定义音源沙箱**：重写 `desktop/src/main/userApiSandbox.ts`，支持 `/*! * @name */` 与 `// @name` 元信息解析、常驻 `vm` 运行时、LX 三参数 `request(url, opts, cb)`、标准 `{ type, musicInfo }` 契约、`utils.{crypto,buffer,zlib}`、防内网 SSRF、内置墨澜聚合音源（`user_api_builtin_molan`，支持启停）及真实流可达性测试。
  3. **音频/本地流/封面代理与主进程加固**：重写 `desktop/src/main/audioProxy.ts`（受控 token 本地 Range/206 音频流、远程音频防盗链与 HTML/403 拦截、图片代理）；生成 `desktop/resources/icon.png` / `icon.ico` 并配置 `electron-builder.yml`；修复 `index.ts` 关闭窗口死锁、单实例重建、`whenReady` 后初始化 `JsonStorage` + 启动预热主音源与 `globalShortcut.register` 状态上报；修复 `storage.ts`（迁移旧版 `userList` 保留 ID、独立临时文件原子落盘、`safeStorage` 加密账号凭据、分域 `domainUpdatedAt`）与 `accountSync.ts`（纯数字 `versions`、in-flight 互斥、15s 超时、内置音源过滤与桌面本地设置保护）。
  4. **渲染进程模块化重构**：拆分 `desktop/src/renderer/ui/App.tsx`、`style.css`、`utils.ts` 与 `components/{Modal,CoverImage,LyricsOverlay,TrackRow,DetailView,SourceStatusBadge}`，彻底移除 `window.prompt/confirm` 与 `document.getElementById`，修复队列独立开关 `showQueue`、Ref 解决快捷键闭包陈旧、切歌封面与播放/歌词竞态、歌单/榜单独立详情页、新增「本地音乐」专属页与四主题浅色对比度优化。
- **已实测通过（2026-12-11）**：
  - `desktop/`：`npm run typecheck` 通过、`npm run build`（`sdkBundle.cjs` + `tsc` + Vite）通过、`npm test` **9/9 全通过**（`desktop-sync.test.mjs` + 新增 `desktop-core.test.mjs`，覆盖 LX 协议/SSRF、AudioProxy Range/206、Storage 迁移、AccountSync 版本与设置保护、安卓 `meta` 互通、本地音频解析、跨源自动换源与死链过滤）。
  - 五平台真实线上 E2E 验证：`kw / kg / tx / wy / mg` 全部 5 个平台的真实发现歌单、歌单详情、官方排行榜、榜单曲目、搜索与歌词均实网通过。
  - `electron-builder --win --dir` 打包产出 `desktop/release/win-unpacked/MUSIC++.exe`（含 `resources/icon.ico` 与 `app.asar`）。
- **风险与说明**：
  - 内置墨澜聚合音源 v2.3.4 依赖的公开免费公益后端在当前时间点存在部分节点下线或音频中转 IP 超时（已由 `probe` 拦截死链避免静默卡死）；推荐在「自定义音源」页导入稳定第三方 LX 音源脚本，或搭配本地音乐使用。
  - 本次尚未推送 GitHub 或发布新版本 Release（如需要可按需打包 NSIS/Portable 并发布 `v2.0.1`）。

### 5. 双端（Windows + Android）内置多音源扩容与无歌源全面修复（Antigravity + Codex，2026-12-11）
- **根因定位**：
  1. 双端此前仅内置旧版「墨澜聚合音源 v2.3.4」（`2026-09-15`），实网排查其 5 大平台公益后端已全线失效（超时、接口不存在或旧域 `yy1.zddyr.top` 封禁），跨平台换源反复调用同一失效内置源导致双端均报“换源失败 / 搜索不到歌源”。
  2. 双端沙箱存在多处兼容性缺陷：Windows `userApiSandbox.ts` 缺少 `console.group/info/debug`、`initReject` 未捕获导致异步拒绝、未支持 `follow_max: 0` 手动 302、`testApi` 使用错误的 `kg/mg` 测试 ID、`parseScriptMetadata` 未兼容 `/**` 注释；Android `request.js` 存在 `formData` 误遍历 `options.form` 崩溃与 JSON 字符串重复序列化 Bug。
  3. Android 端单激活源模型此前在默认内置源失效时无法自动切换到其他内置源。
- **核心改造（Antigravity 主控实网选源/方案/diff 审查/补丁与真机验播 + Codex 双端并行编码）**：
  1. **GitHub 实网压测精选 6 个双端共享内置音源**（从 26 个活跃仓库源中逐条 HTTP 实测音频流/魔数/非试听体积 + 严格类 QuickJS 沙箱验证 + 外发域名白盒审计，剔除含 `new Function` 动态拉代码及失效源）：
     - `user_api_builtin_fish`：Fish Music v1.9.0（默认主音源，`src/resources/user-api/fish-music-v1.9.0.json`）
     - `user_api_builtin_dialen`：Dialen 多线验真音源 v1.0.10（全明文，`src/resources/user-api/dialen-v1.0.10.json`）
     - `user_api_builtin_sixinone`：六源合一 v1.7.0（`src/resources/user-api/six-in-one-v1.7.0.json`）
     - `user_api_builtin_molan`：墨澜聚合音源 v2.4.0（升级替代已删除的 `molan-v2.3.4.json`）
     - `user_api_builtin_helloworld`：Hello World v260925（全明文，`src/resources/user-api/helloworld-v260925.json`）
     - `user_api_builtin_stellarwave`：星澜聚合音源 StellarWave v4.0.2（全明文，`src/resources/user-api/stellarwave-v4.0.2.json`）
     - 统一维护于 `src/config/builtinUserApi.ts` 与 `desktop/src/main/sdkShims/entry.ts`。
  2. **Android 端修复与自动故障转移**：
     - 修复 `src/core/init/userApi/request.js`（`formData`、`body` 防二次序列化、`follow_max: 0`、响应头归一化）与 `android/app/src/main/assets/script/user-api-preload.js`（补齐 `console` 方法、兼容 `{ url }` 返回值并保持禁止 `eval`/`Function` 红线）。
     - `src/utils/data.ts`、`src/core/init/userApi/index.ts`、`Source.tsx`、`UserApiEditModal/List.tsx`、`src/core/accountSync.ts` 全面支持 6 个内置源展示、不可删除、启动无效源回退及云同步排除全部内置源。
     - `src/core/apiSource.ts`、`src/core/player/urlResolver.ts`、`src/core/player/player.ts` 实现内置音源自动故障转移：当前内置源全平台出链失败时按注册表顺序自动切换下一内置源、等待 QuickJS 初始化完成并同步更新模块级 `urlApiSource` 防止 `isCurrent()` 丢弃结果。
  3. **Windows 桌面端修复与自动故障转移**：
     - 修复 `desktop/src/main/userApiSandbox.ts` 全部兼容 Bug，支持按 `apiId` 解析任意内置/自定义源与真实 5 平台 `testApi`；
     - 升级 `desktop/src/main/musicService.ts`（主音源 → 自定义源 → 其余已启用内置源自动故障转移、90s 失败冷却、最多两档音质快速切换、过短占位流过滤）、`storage.ts`、`ipc.ts`（`disabledBuiltinApiIds` 支持 6 个内置源独立启停）、`index.ts`（启动预热）、`accountSync.ts`（云同步排除全部内置源）。
- **已实测通过（2026-12-11）**：
  - 根目录（Android）：`npm run typecheck` 通过、`npm run lint` 通过、`npm test` **267/267 全通过**（含新增 `tools/test-user-api-request.cjs`、6 内置源测试与自动切内置源回归测试）。
  - Windows 桌面端（`desktop/`）：`npm run typecheck` 通过、`npm run build`（`sdkBundle.cjs` 1.9MB + 主进程 + Vite）通过、`npm test` **13/13 全通过**，额外修复了 `desktop/src/main/audioProxy.ts` 远程音频流 `AbortSignal.timeout(30000)` 覆盖整首播放时长且未绑定 `stream.on('error')` 导致播满 30 秒弹出主进程 `Uncaught Exception: TimeoutError` 的致命 Bug（改为仅建连/响应头阶段 20s `AbortController` 超时、拿到流后立即 `clearTimeout`、全面绑定流 `error` 监听与主进程兜底日志），并重新打包产出最新 `desktop/release/win-unpacked/MUSIC++.exe`。
  - 桌面端实网五平台 E2E：默认主源 `Fish Music` 五平台（`tx / wy / kw / kg / mg`）经 `AudioProxy` 实测 **5/5 全通过**（HTTP 206 真音频流 3.2MB~10.7MB）；禁用主源模拟故障后自动接力 `Dialen`（tx/kw/kg）与 `六源合一`（mg）**4/4 全通过**。
  - Android 实机模拟器验收：`npm run pack:android:debug` 构建 `build/apk/music-plus-v2.0.0-debug-universal.apk` 成功；在 Android Studio `MusicPlus_API37`（`emulator-5554`）覆盖安装并清数据冷启动，logcat 实测 QuickJS 正常初始化 `fish_music` 五平台，点击排行榜《我不难过 - 孙燕姿》直接取到网易云官方 CDN 音频并进入 `PlaybackState.PLAYING(3)`（`buffered position=15177`, `error=null`）。
- **尚未执行 / 待按需推进**：
  - 尚未提交本次工作区修改至 Git 或重新打包发布 Windows 安装包 / Android Release APK（如需要可按需打包发布新版本 Release）。

### 6. 双端（Windows + Android）点击到出声（TTFS）极速起播优化（Antigravity + Codex，2026-12-11）
- **协同方式**：Antigravity 负责双端瓶颈全链路定位、策略澄清（双端同步 / 均衡极速预热 / 音质不降级 / 内置 `[TTFS]` 毫秒打点）、任务拆解、diff 审查与边界补修、双端实测压测与打包；Codex 通过两个零冲突后台 `codex exec` 任务并行编码 Windows 桌面端（`desktop/`）与 Android 端（`src/` + `tools/`）。
- **Windows 桌面端改造（`desktop/`）**：
  1. **合并探活与首段流内存预缓存（`desktop/src/main/audioProxy.ts`）**：新增 `prefetchAndVerify`（单次 `Range: bytes=0-327679` 拉取并校验前 320KB 音频，过滤 HTML/JSON 与 `< 40KB` 占位流，内存 LRU 上限 32 首 / 16MB / TTL 15 分钟，支持 in-flight 去重）；`handleAudio` 命中缓存时 `< 1ms` 零拷贝直吐内存首段并无缝续流远程剩余字节（支持非 Range 上游字节跳过对齐、响应头规范校正、流背压与异常兜底），彻底消灭原 `probe` + `<audio>` 双倍建连。
  2. **去重、阶梯竞速与轻量预热（`desktop/src/main/musicService.ts`、`ipc.ts`、`preload/index.ts`、`shared/ipcTypes.ts`）**：以 `audioProxy.prefetchAndVerify` 替代原 `probe`；新增 `inFlightResolve` 合并并发解析；`tryResolve` 实现 900ms 慢源阶梯竞速（主源快速失败则立即切换免干等 900ms，保留所选音质优先及平台兼容兜底）；新增 2 并发限流 `music:prefetch` 通道与 `ResolveResult.timing`。
  3. **交互抢跑、双 `<audio>` 槽位秒切与 `[TTFS]` 打点（`desktop/src/renderer/ui/{App.tsx,components/TrackRow.tsx,components/DetailView.tsx}`）**：`TrackRow` 接入悬停 140ms 防抖与 `onPointerDown` 0ms 抢跑预热；稳定播放 1.2s 后自动预热下一曲并装载至备 `<audio>` 槽位，切歌命中时直接切槽播放（同步进度总时长、移除冗余 `audio.load()`、后台非阻塞落盘播放记录）；输出 `[TTFS]` 精确分段毫秒日志。
- **Android 端改造（`src/` + `tools/`）**：
  1. **零人为延迟与并发切歌保护（`src/core/player/player.ts`、`src/plugins/player/utils.ts`、`src/plugins/player/playList.ts`）**：移除 `debouncePlay` 200ms 与 `playMusic` 500ms/800ms 双重延迟，URL 请求点击瞬间零等待发出，封面与歌词经 `queueMicrotask` 异步触发；新增 `prepareSwitch()` + `actionId` + `switchPausePromise` 串行保护，并行止音且防异步旧暂停误杀新歌；精简 `handlePlayMusic` RN Bridge 往返（`time === 0` 跳过冗余 `pause` / `seekTo` / `getQueue`）。
  2. **后台预初始化与 ExoPlayer 起播缓冲调优（`src/plugins/player/index.ts`、`src/core/init/index.ts`）**：`TrackPlayer.setupPlayer` 调优为 `playBuffer: 0.25`（250ms 起播，较 ExoPlayer 默认 2500ms 直降 10x）、`minBuffer: 3`、`maxBuffer: 1000`、`waitForBuffer: false`，共享 `initPromise` 防并发重复初始化；App 首页推入后后台静默预热播放器，首次点歌通知权限检查改为非阻塞。
  3. **L1 内存缓存、触摸抢跑、提前预热与 `[TTFS]` 打点（`src/utils/data.ts`、`src/core/music/online.ts`、`src/core/player/urlResolver.ts`、`src/core/player/ttfs.ts`、`src/core/init/player/{preloadNextMusic,playerEvent}.ts`、`src/components/OnlineList/ListItem.tsx`、`src/screens/Home/Views/Mylist/MusicList/ListItem.tsx`）**：新增 200 条 / 15 分钟 TTL 内存 L1 URL LRU 缓存与 `getMusicUrl` in-flight 去重；列表项 `TouchableOpacity` 新增 `onPressIn` 触摸抢跑预热；下一曲预加载从“剩余 < 10s”提前至“播放满 3s 即预热”；新增 `ttfs.ts` 在播放前快照缓存命中态并于 `handlePlaying` 输出 `[TTFS]` 毫秒日志。
- **已实测通过（2026-12-11）**：
  - **Windows 桌面端（`desktop/`）**：`npm run typecheck` 通过、`npm run build` 通过、`npm test` **16/16 全通过**（新增 Preroll 续流零字节缺口、请求合并、900ms 阶梯竞速 3 项测试，主源秒挂故障转移耗时从 935ms 降至 6.5ms），`npm run pack:win` 成功产出最新 `desktop/release/win-unpacked/MUSIC++.exe`。
  - **桌面端实网 TTFS 压测**（真实 QQ 音乐曲目，320k 音质，拉取完整 256KB 首段音频帧到达解码器）：旧链路（健康源 + 丢弃 probe + 重建连）`1113.3ms` → 新链路预热命中 **`12.27ms`**（`resolveMs=0.01ms`，`AudioProxy` 内存首段直吐 `12.24ms`，**实测 90.7x 提速**；叠加渲染层双槽位 `slotSwap` 可达 `< 10ms` / 100x+；冷点击遇主源超时时 900ms 阶梯竞速自动切 `Dialen` 救回，代理吐出前 256KB 仅 `5.34ms`）。
  - **Android 端（根目录）**：`npm run typecheck` 通过、`npm run lint` 通过、`npm test` **271/271 全通过**（含新增 `tools/test-playback-speed.cjs` 回归测试与修复 `tools/test-playback-recovery.cjs` 测试桩），`npm run build-test`（Metro Android bundle）通过。
- **未验证项**：
  - Android 端本次改动尚未重新打包 Debug APK 并在启动后的 Android Studio 模拟器真机点歌抓取 `[TTFS]` logcat（本机检查时无运行中 AVD 设备，可按需启动模拟器进一步实测）。

### 7. Windows 桌面端浅灰红现代 UI 重构、安卓全量功能对齐与沉浸式 3D 星空歌词移植（Antigravity + Codex，2026-12-11）
- **协同方式**：Antigravity 负责整体视觉与功能方案确认、零冲突任务拆分、双路并行派单、代码与真机视觉像素审查、总控 `App.tsx` 集成与打包实测；Codex 依次完成 Phase 1（主进程/IPC 底座）与两路零冲突并行编码（Phase 2+3 浅灰红设计系统与全量 10 个业务页；Phase 4 沉浸式空间歌词与 3D 星空播放器）。仅改动 `desktop/`，零改动 `src/`、`shared/`、`server/`，零新增依赖。
- **核心改造**：
  1. **主进程全量能力对齐安卓（`desktop/src/shared/ipcTypes.ts`、`desktop/src/main/{index,ipc,storage,accountSync,musicService,audioProxy,listeningStats,downloadService}.ts`、`desktop/src/preload/index.ts`）**：
     - 启用无边框自定义窗口栏（`frame: false` + 最小化/最大化/关闭/全屏 IPC）；`AudioProxy` 增加 CORS 响应头支持 Web Audio 实时 FFT 与 Canvas 封面主色提取；
     - 补齐平台热搜、搜索联想、歌单分类标签、多平台分享链接/ID 导入歌单（`parsePlaylistInput`）、真实官方评论（网易云/QQ 热门与最新 + 回复）、歌手详情、歌曲百科、本地听歌画像智能推荐、本地听歌报告统计（`listeningStats.ts`）、基于真实音源的流式音频下载器（`downloadService.ts`）、备份导出/导入、封面与壁纸图片选择器；
     - 持久化默认切换为 `'light'` 主题并深度合并 `immersive` / `reactiveVisuals` 27 项参数、`listeningEvents`、`downloads` 与 `customLyrics`。
  2. **现代浅灰白 + 绯红桌面端 UI 与安卓全量功能页（`desktop/src/renderer/ui/{styles/{tokens,app}.css,components/*,pages/*,App.tsx}`）**：
     - 全新浅灰白（`#F5F6F8` / `#FFFFFF`）+ 绯红（`#EC4141`）默认主题，保留深邃暗黑/极光蓝/暖金黑胶主题一键切换；全套 `Default/Hover/Pressed/Selected/Focus/Disabled` 六态规范与 150–250ms 自然过渡；
     - 固定左侧三段导航栏 + 无边框顶栏（搜索历史/平台热搜/实时联想下拉、音源状态灯、窗口三键）+ 底部全宽固定播放控制栏（贴边绯红拖拽进度条、5 态循环模式、音质/倍速/睡眠定时、音量与队列抽屉）+ 全局轻量 Toast 队列 + 骨架屏 + 空态/网络异常一键重试；
     - 落地全部 10 个页面（为我推荐、发现歌单、排行榜、搜索音乐/歌单、听歌报告、我喜欢的音乐/自建歌单含多选/排序/筛选/封面更换/导入导出、最近播放/本地与下载、自定义音源、账号与云同步、设置）与 6 个辅助抽屉/弹窗（播放队列、真实评论、歌手详情、歌曲百科、歌单导入、收藏到歌单）；
     - 完整保留 12ms TTFS 双 `<audio>` 槽位秒切与预热引擎，并同步挂载 `DesktopAudioAnalyzer`。
  3. **沉浸式空间歌词与 3D 星空播放器 1:1 移植（`desktop/src/renderer/ui/immersive/*`）**：
     - `audioAnalyzer.ts`：Web Audio `AnalyserNode` 真实 32 段对数 FFT + 自适应低频 Kick 瞬态检测（暂停/无音频绝不伪造鼓点，兼容双 `<audio>` 槽位）；
     - `starfieldEngine.ts` & `StarfieldCanvas.tsx`：最高 6400 颗双旋臂 3D 星河投影（`Auto 3600 / Low 1200 / High 6400 / Off`）、24 桶批量路径 60fps 绘制、粒子溢光、封面动态主色柔光、自定义壁纸、32 段透视音域地形网格与实时频谱柱（默认关闭可开启）；
     - `VinylDisc.tsx`：同心沟槽黑胶唱片、连续帧旋转定格续转、金属唱臂平滑落针/抬针动画；
     - `SpatialLyrics.tsx` & `ImmersivePlayer.tsx` & `PlayerSettingsDrawer.tsx`：唱片+歌词 / 全屏纯净歌词双模式 300ms 过渡、3s 空闲自动隐藏控件（带锁头）、星空与歌词同步 3D 拖拽旋转惯性回正、滚轮/拖动浏览与选句跳转、单句/多排、译文/罗马音/简繁转换、本地歌词编辑器与完整 4 组音频视觉滑块调节面板。
- **已实测通过（2026-12-11）**：
  - `desktop/`：`npm run typecheck` 通过、`npm run build`（`sdkBundle.cjs` + 主进程 + Vite 1.35s）通过、`npm test` **20/20 全通过**（含新增 `desktop-phase1.test.mjs` 4 项测试）、`npm run pack:win` 成功产出最新 `desktop/release/win-unpacked/MUSIC++.exe`；
  - **真机 Electron 渲染实拍验证**：实际拉起 Electron 1280×800 窗口加载真实线上网易云推荐与 `Fish Music` 五平台音源，0 运行时业务报错，逐帧肉眼走查浅灰红首页、黑胶+3D 星空页、全屏纯净空间歌词页并完成 4 处像素精修（CSS 作用域隔离、左侧「创建的歌单」防折行、唱臂一体衔接、推荐海报 2 行截断）后复拍确认通过。
- **未验证 / 待按需推进**：
  - 尚未人工逐一点击测试全部 10 个子页面的真机网络交互（如 QQ/网易真实评论分页、音频流式下载写盘完成态）及发布新版本 GitHub Release（可按需继续验收或直接打包 NSIS/Portable 安装包）。

### 8. Windows 桌面端排版重叠、星空闪烁与按钮失效专项修复（Antigravity + Codex，2026-12-12）
- **协同方式**：Antigravity 定位全部 4 类根因、重构排行榜/听歌报告/发现歌单、完成 `App.tsx` 原子历史栈与全站回调接入及真机自动化断言与逐页截图复验；Codex 双路零冲突并行分别根治沉浸式星空/按钮问题与全站 9 个页面/样式组件优化。
- **核心修复**：
  1. **排行榜页重构（`ChartsPage.tsx`、`app.css`）**：解决左侧榜单列表在 Grid `stretch` 下拉高溢出与右侧重叠问题，改为左侧粘性独立榜单卡片目录（236px）+ 右侧大封面官方榜头图 + 完整歌曲操作列表。
  2. **星空明显闪烁彻底根治（`StarfieldCanvas.tsx`）**：将 `playing` / `immersive` / `hue` / `stars` / `points` / `dragRotation` 改为 `ref` 驱动，rAF 循环仅在挂载时初始化一次（依赖仅 `[analyzer]`），仅真实尺寸变化才改 `canvas.width/height`，维护单调连续相位并增加亮度低通阻尼，暂停不跳回 0、静音不闪黑。
  3. **返回与交互按钮全面修复（`ImmersivePlayer.tsx`、`SpatialLyrics.tsx`、`PlayerSettingsDrawer.tsx`、`immersive.css`、`TopBar.tsx`、`DetailView.tsx`、`App.tsx`、`app.css`）**：
     - 给 `.immersive-player`、`.immersive-topbar`、`.app-topbar button *` 以及 `.app-frame.immersive-active` 下层顶栏全面强制 `-webkit-app-region: no-drag`，根治无边框窗口拖拽区吞掉返回按钮点击；
     - 统一 `z-index` 层级（沉浸页 `50` < 辅助抽屉/弹窗 `80` < Toast `100`），移除 `SpatialLyrics` 误遮挡的中央播放遮罩与过早 `setPointerCapture`（位移 > 6px 才捕获），修复空歌词提示居中对齐；
     - `App.tsx` 改用原子 `{ stack, index }` 历史栈防后退/前进失步；设置抽屉打开外部弹窗前自动收起。
  4. **全站页面审查优化（`PlaylistPage.tsx`、`LibraryPage.tsx`、`SearchPage.tsx`、`DiscoverPage.tsx`、`ReportPage.tsx`、`ApisPage.tsx`、`AccountPage.tsx`、`SettingsPage.tsx`）**：清理歌单页重复与空回调按钮、修复多选匹配、补齐所有页封面代理与红心/下载/评论/百科回调、修正听歌报告 24h 柱状图比例、实现发现歌单全部分类标签面板展开、优化音源卡片间距与设置页 4 列带配色预览的主题卡。
- **已实测通过（2026-12-12）**：
  - `desktop/`：`npm run typecheck` 通过、`npm run build` 通过、`npm test` **20/20 全通过**、`npm run pack:win` 成功重新打包产出最新 `desktop/release/win-unpacked/MUSIC++.exe`。
  - **真机 Electron 自动化交互与防闪烁实测**：
    - `TEST_STARFIELD_STABILITY`：12 帧连续采样星空画布像素均值恒稳 `[29,29,29,29,29,29,29,29,29,29,29,29]`（0 闪烁、0 黑帧）；
    - `TEST_IMMERSIVE_BACK`：沉浸页左上角返回按钮 `appRegion="no-drag"`、`hitInsideCloseBtn=true`、实测点击即刻收起沉浸页；
    - `TEST_TOPBAR_BACK`：顶栏 `<` 返回按钮实测从「设置」准确退回「发现歌单」；
    - 逐页真机截屏复验排行榜（浅/暗双色）、发现歌单、设置、自定义音源、账号与同步、我喜欢的音乐、沉浸星空页均零重叠、零错位。

### 9. 双端（Windows + Android）网易云级多阶段音乐推荐算法与私人漫游 FM 升级（Antigravity + Codex，2026-12-12）
- **协同方式**：Antigravity 负责现状诊断、方案确认、核心算法与双端零冲突拆解、代码审查与修复（类型窄化、ESLint 清零、中文播放量 `万/亿` 解析防 `NaN`）、全仓库验证及桌面端真实线上 E2E 实测；Codex 依次完成 Phase 1（`shared/recommendation/` + `shared/sync/` 反馈协议扩展）与 Phase 2 双路并行编码（Phase 2A Windows 桌面端；Phase 2B Android 端）。
- **核心架构与改造**：
  1. **双端共享推荐引擎（`shared/recommendation/{types,features,profile,recall,rank,rerank,reasons,playlists,fm,index}.ts`）**：
     - **特征工程与版本质检（`features.ts`）**：支持 6 语种、14 类流派、7 类情绪场景词、`parsePlayCount`（中文 `万/亿` 与 `k/w` 精确解析）、跨源去重键及 `live / dj / instrumental / cover / remix / speedup` 版本质检。
     - **长短期双兴趣 + 24h 时段画像（`profile.ts`）**：融合红心收藏、自建歌单、完播/回听、30s 内快切与「不感兴趣」负反馈，按短期（半衰期 3 天）与长期（半衰期 45 天）双衰减建模，分 `清晨通勤 / 白天专注 / 傍晚放松 / 深夜独处` 四时段统计偏好，自动识别 30 天以上未听的高爱度怀旧老歌，基于 UCB 思路动态调节探索率。
     - **5 路并行召回（`recall.ts`）**：在线高赞歌单共现协同过滤（ItemCF / Swing 思想，跨歌手挖同气质曲目）+ 种子歌手深挖 + 时段情绪流派 + 怀旧锚点 + 榜单/新歌破圈探索，内置冷启动兜底。
     - **多目标精排、MMR 打散与理由生成（`rank.ts` / `rerank.ts` / `reasons.ts` / `playlists.ts`）**：综合长短期口味、共现协同、时段场景、版本杂音降权（按用户自身偏好率豁免）、负反馈硬屏蔽/软降权与曝光疲劳惩罚；日推 30 首 MMR 滑动窗口打散（同歌手 ≤2 且不相邻、同专辑 ≤2、同流派连续 ≤3）与黄金节奏编排；产出具体化自然中文推荐理由并保留 Android i18n `legacyKey` 兼容；统一多源个性化歌单排序与作者打散。
     - **私人漫游 / 私人 FM 实时引擎（`fm.ts`）**：维护会话态动态权重，完播/红心拉升同簇特征，30s 内快切/不感兴趣即时降权同歌手/同风格并重排队列，连续快切 ≥2 次触发换口味探索跳跃。
  2. **跨端云同步向后兼容扩展（`shared/sync/{types,merge}.ts`）**：
     - 在 `PreferencesDomainData` 中新增可选 `recommendationFeedback`（`dislikedTrackIds` / `dislikedArtists` / `skippedTracks` / `recentImpressions` / 探索计数），在 `mergePreferences` 中按时间戳去重合并并裁剪上限，老数据与 `server/` SQLite 存储 100% 向后兼容。
  3. **Windows 桌面端全面接入（`desktop/`）**：
     - 改造 `ipcTypes.ts`、`storage.ts`、`accountSync.ts`、`musicService.ts`、`ipc.ts`、`preload/index.ts`、`App.tsx`、`RecommendPage.tsx`、`TrackRow.tsx`、`app.css` 与 `desktop/test/desktop-core.test.mjs`；
     - 落地每日推荐 30 首固定日池 + 「换一批」翻页、5 张升级 Hero 卡片（含「私人漫游 FM」与「时段场景雷达」）、单曲推荐理由胶囊、一键「不感兴趣」即时移除与降权、切歌/完播/红心实时反馈与 FM 自动续曲。
  4. **Android 端全面接入（`src/` + `tools/`）**：
     - 新增 `src/core/music/recommendationFeedback.ts`，升级 `src/core/music/{recommendation,recommendationPlayback,library}.ts`、`src/core/accountSync.ts`、`src/screens/Home/Views/Search/BlankView/ListeningHome.tsx` 与三语 `src/lang/{zh_cn,zh_tw,en_us}.json`，更新 `tools/test-recommendations.cjs`、`tools/test-library.cjs` 并新增 `tools/test-recommendation-engine.cjs`；
     - 保持原有全部推荐函数导出签名向后兼容，新增自然中文理由展示、一键「不感兴趣」、快切自动负反馈与「私人漫游」快捷入口。
- **已实测通过（2026-12-12）**：
  - 共享推荐引擎单元测试 `tools/test-recommendation-engine.cjs`：**10/10 全通过**；
  - 根目录（Android）：`npm run typecheck` 通过、`npm run lint`（0 错误 0 警告）通过、`npm test` **284/284 全通过**（含 `test-recommendations.cjs` 22/22）、`npm run build-test`（Metro Android bundle）通过；
  - Windows 桌面端（`desktop/`）：`npm run typecheck` 通过、`npm run build` 通过、`npm test` **23/23 全通过**；
  - 云同步后端（`server/`）：`npm run build` 通过、`npm test` **6/6 全通过**；
  - **桌面端真实线上网易云 E2E 实测**：真实听歌画像并发召回产出 30 首日推 + 12 个个性化歌单（耗时 `3.76s`，播放量正确显示 `417万 / 2695.2万 / 4129.5万`）、高赞歌单共现协同过滤命中并产出具体中文理由、私人漫游 FM 15 首正常返回、点击「不感兴趣」即时剔除验证通过。
- **尚未验证 / 可按需推进**：
  - Android 端本次改动尚未重新打包 Debug APK 并在 Android Studio 模拟器真机点测；Windows 桌面端尚未重新执行 `npm run pack:win` 产出新版 `MUSIC++.exe` 及图形界面人工点测（可按需随时执行）。

### 10. 双端（Windows + Android）全链路响应/搜索/加载/流畅度极致性能优化（Antigravity + Codex，2026-12-12）
- **协同方式**：Antigravity 负责双端热点瓶颈全量诊断、方案确认、三路零冲突任务拆解（Worker A 桌面主进程 / Worker B Android 核心 / Worker C 桌面渲染进程）、Codex 产出审查与类型/ESLint/测试边界修补、双端全量构建测试与实网量化基准压测；Codex 三路并行完成绝大部分多文件编码。零新增第三方依赖。
- **核心改造**：
  1. **Windows 桌面端主进程（`desktop/src/main/{cache,storage,audioProxy,musicService,ipc,index}.ts`、`desktop/src/preload/index.ts`、`desktop/src/shared/ipcTypes.ts`）**：
     - **异步防抖存储（`storage.ts`、`index.ts`）**：新增只读零拷贝 `getSnapshot()`，将 `set/patch` 改为 300ms 防抖异步原子落盘队列（`fs/promises` + 临时文件 `rename`），`before-quit` 强制调用 `flushSync()` 保障零丢数，彻底消除主进程同步写盘卡顿；
     - **封面双层 LRU 代理（`audioProxy.ts`）**：`/image` 新增 in-flight 请求合并 + L1 内存 LRU（256 张 / 32MB）+ L2 磁盘 LRU（`userData/cache/images`，100MB 上限自动淘汰），并修复 `upstream.url` 空串校验；
     - **音乐服务全接口 SWR 缓存与预热（`cache.ts`、`musicService.ts`、`ipc.ts`）**：构建支持 `freshTtl / staleTtl` SWR、in-flight 去重与磁盘快照持久化（`userData/cache/api-cache.json`）的通用缓存层，覆盖 `search / tipSearch / hotSearch / searchPlaylists / playlists / playlistTags / playlist / charts / chartTracks / comments / artist / lyric / pic` 全部接口；`tipSearch` 与跨源 `lyric` 兜底改为有限并发竞速；`fmNext` 队列充裕时 0ms 秒出并后台静默补池；启动后后台 `warmup()` 预热并暴露 `music:prefetchDetail` 供卡片悬停预取。
  2. **Windows 桌面端渲染进程（`desktop/src/renderer/ui/{playbackClock.ts,App.tsx,components/{VirtualTrackList,TrackRow,CoverImage,TopBar,PlayerBar,DetailView}.tsx,immersive/ImmersivePlayer.tsx,pages/{Playlist,Charts,Search,Library,Recommend,Discover}Page.tsx,styles/app.css}`）**：
     - **高频进度状态彻底隔离（`playbackClock.ts`）**：基于 `useSyncExternalStore` 将每秒多次的 `timeupdate` 进度抽离出 `App.tsx`，仅由 `PlayerBar` 与 `ImmersivePlayer` 局部订阅，彻底消灭播放期间整棵应用树每秒全量重渲染；
     - **零依赖虚拟滚动与记忆化**：新增 `VirtualTrackList.tsx`（>40 行启用窗口化虚拟滚动，视口+overscan 恒定低 DOM 节点）并接入 6 个核心歌曲列表页；`TrackRow`、`CoverImage` 全面 `React.memo`，`CoverImage` 增加模块级代理 URL 记忆 + `loading="lazy"` + `decoding="async"`；顶栏搜索增加本地历史/歌单 0ms 瞬时过滤 + 120ms 防抖防竞态；发现/推荐/榜单卡片悬停 120ms 静默预取详情。
  3. **Android 端（`src/utils/memoryLru.ts`、`src/core/search/{music,songlist,search}.ts`、`src/core/hotSearch.ts`、`src/core/init/index.ts`、`src/core/music/recommendation.ts`、`src/components/OnlineList/{List,ListItem}.tsx`、`src/screens/Home/Views/Mylist/MusicList/{List,ListItem}.tsx`）**：
     - 新增 `MemoryLru`（LRU + SWR + in-flight 去重）接入聚合搜索、单源搜索、歌单搜索、联想搜索、热搜与推荐底层请求；
     - 重构聚合搜索 `all` 为分源 2500ms 软超时熔断 + 快源首包到达即时流式刷新 UI（不再被最慢平台卡死）；
     - `src/core/init/index.ts` 将无依赖冷启动项改为 `Promise.all` 并行初始化；
     - `OnlineList` 与 `Mylist/MusicList` 全面 `useCallback` / `React.memo` 稳定化、多选改用 `Set` O(1) 查询并调优 `FlatList` 批渲染参数。
- **已实测通过（2026-12-12）**：
  - **Windows 桌面端（`desktop/`）**：`npm run typecheck` 通过、`npm run build`（`sdkBundle.cjs` + 主进程 + Vite 1.52s）通过、`npm test` **27/27 全通过**（含新增 4 项缓存/异步存储/图片双层代理/FM 秒出测试）。
  - **桌面端真实线上网易云量化压测**：
    - 搜索 `周杰伦`（30 首）：冷请求 `661.89ms` → 命中缓存 **`0.023ms`**（**28,778x**）；
    - 发现歌单（30 个）：冷请求 `206.78ms` → 命中缓存 **`0.0154ms`**（**13,427x**）；
    - 官方排行榜（65 个）：冷请求 `117.77ms` → 命中缓存 **`0.0169ms`**（**6,968x**）；
    - 封面图片代理：冷请求 `142.33ms` → L1 内存命中 **`1.64ms`**（**87x**）、重启后 L2 磁盘 LRU 命中 **`5.03ms`**（**28x**）。
  - **Android 端（根目录）**：`npm run typecheck` 通过、`npm run lint`（0 错误 0 警告）通过、`npm test` **286/286 全通过**（含新增 `tools/test-performance-optimizations.cjs` 2 项测试）、`npm run build-test`（Metro Android bundle）通过。
- **尚未验证 / 可按需推进**：
  - `v2.0.1` 已于 2026-12-12 推送至 GitHub（Commit `7edf10cc`，Tag `v2.0.1`）：云端 `Run build test`（Run ID `48956765729`）与 `Android release`（Run ID `48956765687`）全部成功；已发布正式 Release `https://github.com/zs2816248167my-art/music-plus/releases/tag/v2.0.1`，包含 Windows 安装版 `MUSIC++-2.0.1-x64.exe`、便携版 `MUSIC++-2.0.1-portable.exe`、5 架构正式签名 Android APK 及 `SHA256SUMS.txt` 共 8 个附件。
  - 留待按需人工点测：`v2.0.1` 安装包与正式签名 APK 尚未在本地桌面图形界面或 Android 真机/模拟器中下载覆盖点测。

### 11. 双端（Windows + Android）切歌显示已切换但仍播放原曲专项修复（Antigravity + Codex，2026-12-12）
- **协同方式**：Antigravity 负责双端全链路根因定位、零冲突任务拆分、diff 深度审查（发现并补修了桌面端备槽预热 `expectedNextKey` 误比对当前曲目导致秒切失效及 Android 端 `playList.ts` 的 ESLint `require-atomic-updates` 报错）、全量静态检查与回归测试验收；Codex 双路并行完成 Windows 桌面端与 Android 端核心代码与单元测试编写。
- **核心修复**：
  1. **Windows 桌面端（`desktop/src/renderer/ui/playbackSlotGuard.ts`、`desktop/src/renderer/ui/App.tsx`、`desktop/test/desktop-playback-switch.test.mjs`）**：
     - 新增零依赖双 `<audio>` 槽位守卫 `PlaybackSlotGuard`，统一管理切歌序号 `seq`、双槽绑定序号 `slotSeq`、事件归属校验 `canAcceptSlotEvent`、全槽安全停音 `pauseAll`、过期自动回滚 `pauseIfStale` 及备槽预热校验 `applyPrefetchToStandby`；
     - `playTrack` 进入第一时间暂停所有槽位并解绑旧槽事件，彻底消灭 `resolve` 等待或失败期间旧歌继续发声与 `onTimeUpdate` 污染进度条；`resolve` / `audio.play()` 任意 `await` 后过期自动 `pause()`；备槽预热校验 `requestSeq`、实时 `expectedNextKey` 且禁止覆盖活跃槽；`togglePlay` 未绑定有效音频时改为触发 `playTrack` 避免误播旧槽；同 URL 切歌显式重置 `currentTime = 0`。
  2. **Android 端（`src/plugins/player/playList.ts`、`tools/test-playback-speed.cjs`）**：
     - 抽取 `scheduleQueueCleanup` + `cleanupPromise` 串行化旧轨道清理，避免未 `await` 的 `TrackPlayer.remove` 与后续 `addTracks` / `skip` 并发竞态；清理时排除当前 `keepIds` 与 `currentIndex` 并在 `finally` 中以原生 `TrackPlayer.getQueue()` 同步回 `list`，杜绝索引永久漂移；目标索引无效时刷新原生队列精确定位，找不到轨时抛明确错误而非 `skip(-1)`；
     - `prepareSwitch()` 移除滞后 `state.isPlaying` 判断，无条件安全调用 `TrackPlayer.pause()`；
     - `handlePlayMusic` 在 `cleanupPromise` / `getCurrentTrack` / `addTracks` / `getQueue` / `skip` / `seekTo` 各关键 `await` 点校验过期 `actionId`（`isStale()`），防止旧切歌反杀 `TrackPlayer.play()`。
- **已实测通过（2026-12-12）**：
  - **Windows 桌面端（`desktop/`）**：`npm run typecheck` 通过、`npm run build`（`sdkBundle.cjs` + 主进程 + Vite 1.66s）通过、`npm test` **33/33 全通过**（含新增 6 项切歌/备槽竞态测试）。
  - **Android 端（根目录）**：`npm run typecheck` 通过、`npm run lint`（0 错误 0 警告）通过、`npm test` **290/290 全通过**（含新增 4 项 `playList.ts` 队列串行化与快切竞态回归测试）。
- **未验证 / 可按需推进**：
  - 本次修复尚未重新执行桌面端 `npm run pack:win` 打包新版 `MUSIC++.exe` 或重新构建 Android Debug/Release APK 并在真机/模拟器中实机点测（可按需随时打包或发布新版本）。

### 12. Windows 网易云歌单曲目资料与「更多」黑屏（Codex，2026-12-13）
- **根因**：网易云歌单回退响应可返回 `artists`、`album` 对象及毫秒 `duration`；旧版没有正确转换，把专辑对象和毫秒字符串写入歌单。点「更多」时专辑对象直接进入 React 子节点，导致根界面崩溃。原始歌曲 ID 仍可用于播放。
- **修复**：`desktop/src/shared/trackMetadata.ts` 与 `desktop/src/main/musicService.ts` 统一读取新旧资料形态，保留 SDK/Android `meta` 和播放字段。歌单回退仅补请求缺少的 ID，并按歌单顺序合并；补请求失败保留已返回曲目。`App.tsx` 读取歌单状态时在内存中恢复旧条目可用字段，不单独重写数据、不联网补旧条目、不改 ID 或顺序。歌曲资料 IPC 和 `SongInfoModal.tsx` 都过滤非展示字段；每次打开只发一次请求，忽略已关闭或已切换曲目的旧响应，失败时展示当前曲目的本地资料。原始字段已丢失的旧条目只能显示占位。
- **通过**：桌面 `npm run typecheck`、`npm run build`、`npm test`（46/46，含 13 项新回归）。使用隔离库、模拟网易云响应和 Windows Electron 实际构建的渲染端、preload、IPC 点测：旧资料恢复、新导入并保存、弹窗开关及过期响应隔离、IPC 失败后本地兜底，均通过；未出现渲染错误。测试未使用用户歌单或真实平台音频，未重新打包、发布 Windows 安装包，未改 Android、切歌或同步逻辑。
- **推荐只验证、不修改**：用内存库与模拟候选验证：增加新的听歌记录后，同日同源普通刷新仍命中缓存；「换一批」重算使用新记录，可召回对应歌手的候选。桌面计时仍可能把暂停期间或拖动后的进度计入听歌时长；如需更及时且准确的推荐，另开阶段处理计时与缓存策略。

### 13. Windows 本机 2.0.2 打包并原位更新（Codex，2026-12-13）
- **委托范围**：用户明确要求覆盖本机旧版本。Windows x64 打包时通过 `extraMetadata.version` 将本地包标为 2.0.2，不改版本清单、不打 Git 标签、不发布。安装版、单文件便携版及安装包 blockmap 位于 `desktop/release/windows-local-2.0.2-20261213-002906/`，产物未签名。
- **本机更新**：桌面 `MUSIC++.lnk` 指向 `desktop/release/win-unpacked/MUSIC++.exe`，未找到已注册的 NSIS 安装项，因此在原目录更新现用解包版，未另行运行安装程序。旧 2.0.1 完整目录保留在 `desktop/release/win-unpacked-before-2.0.2-20261213-003506/`；歌单及应用设置备份至 `%LOCALAPPDATA%/MUSIC++-UpdateBackups/20261213-003506/`。部署及隔离点测前后实际用户状态文件的 SHA-256 均与备份一致。
- **通过**：桌面类型检查、生产构建及 46 项测试；从新包 `app.asar` 加载真实渲染端、preload 与 IPC 的隔离点测，覆盖旧歌单、新导入及「更多」；从原快捷方式目标路径启动已部署 EXE，在隔离配置目录下确认渲染成功且 IPC 返回版本 2.0.2。未实测真实账号或平台音频，未安装/启动生成的 NSIS 与单文件便携包，未改 Android 或推荐逻辑。

### 14. 安卓端修复范围复核（Codex，2026-12-13）
- **已包含的安卓优化**：`v2.0.1` 已包含安卓端搜索、歌单搜索、热搜、推荐请求缓存与并发初始化优化，以及列表渲染优化，相关代码位于 `src/utils/memoryLru.ts`、`src/core/search/`、`src/core/hotSearch.ts`、`src/core/init/index.ts`、`src/core/music/recommendation.ts`、`src/components/OnlineList/` 和 `src/screens/Home/Views/Mylist/MusicList/`。
- **当前工作区已有的安卓切歌修复**：`src/plugins/player/playList.ts` 已加入队列清理串行化、原生队列同步、过期切歌动作检查和切歌前暂停。对应回归测试在此前验证中通过，根目录测试结果为 `npm test 290/290`、类型检查和 ESLint 通过。
- **安卓推荐行为**：`src/screens/Home/Views/Search/BlankView/ListeningHome.tsx` 会读取最近播放记录，使用 `getRecommendationProfileKey(recent)` 触发推荐状态刷新，并将最近播放记录传入歌曲和歌单推荐请求。当前实现支持根据实际听歌记录更新推荐画像，仍需在安卓 APK 中完成听歌后刷新与「换一批」的实机点测。
- **歌单资料与「更多」黑屏**：2026-12-13 的网易云歌单资料转换、旧条目恢复和资料弹窗防崩溃修复只覆盖 Windows 桌面端。安卓使用独立的 `ImportPlaylist.tsx`、`src/core/songlist.ts` 和网易云 SDK 资料链路，当前没有足够复现或代码证据确认安卓存在同一根因。
- **打包状态**：上述当前工作区的安卓切歌修复尚未重新构建 Debug/Release APK，也未在 Android 真机或模拟器中点测。已发布的 `v2.0.1` 正式 APK 不应视为包含本节未重新打包的工作区修复。

### 15. 安卓外部歌单导入失败与弹窗无法退出（Codex，2026-12-13）
- **复现/定位**：Android Studio `MusicPlus_API37` 只读实例中的旧 Debug 对公开网易云歌单请求旧 `/api/linux/forward` 三次，弹窗显示 `try max num`；实网旧接口返回 HTTP 403，同歌单网页详情接口正常返回曲目。弹窗原先在读网络时同时禁用「取消」和系统返回。未尝试从用户截图重建分享链接或 token。
- **改动**：`songlistImportInput.ts` 识别网易云及 QQ 分享说明中的直链、受支持的短链和数字 ID；`songlistImport.ts` 对公开网易云歌单走网页接口，分批补齐缺少的曲目，保持顺序和歌曲元数据。QQ 复用既有 SDK，透传取消。`ImportPlaylist.tsx` 在请求期间允许立即取消，读取共用 30 秒上限，过期/取消的响应不写入；本地落盘开始后仍可关闭弹窗，保存继续且同一弹窗不重复提交。
- **通过**：根目录 `npm run typecheck`、`npm run lint`、`npm test`（323/323，包含 33 项导入回归）；桌面 `npm test`（46/46，包含共享 QQ SDK 构建）。Android Studio API 37 模拟器实网通过网易云直链 200 首、短链 1501 首（重启后仍存在），QQ 短链 223 首，及重复/单曲链接提示；模拟慢网确认取消和系统返回均可退出且不新增歌单；挂起连接确认超时后按钮可用、能重试，恢复网络后成功保存原链接。构建并核对 Debug 通用 APK：`build/apk/music-plus-v2.0.1-debug-universal.apk`，已安装到隔离模拟器点测。
- **边界**：未修改通用网易云在线歌单详情/已有歌单同步、桌面业务逻辑或本地保存事务；保留原有在途改动。未验证实体手机、私密歌单或正式签名升级，未发布或提交。本地调试包不可作为正式更新包覆盖安装。

### 16. `v2.0.2` 同步 GitHub 与正式发布（Antigravity，2026-12-13）
- **版本与发布配置**：更新根目录 `package.json`（`version: "2.0.2"`、`versionCode: 16`）、`desktop/package.json`（`version: "2.0.2"`）、`publish/version.json` 与 `publish/release-notes.md`。
- **本地验证与构建**：
  - 根目录（Android）：`npm run typecheck` 通过、`npm run lint`（0 错误 0 警告）通过、`npm test` **323/323 全通过**；
  - Windows 桌面端（`desktop/`）：`npm run typecheck` 通过、`npm test` **46/46 全通过**、`npm run dist:win` 成功产出 `desktop/release/MUSIC++-2.0.2-x64.exe` 与 `desktop/release/MUSIC++-2.0.2-portable.exe`。
- **发布流程**：提交工作区全部修复并推送 `main` 与 `v2.0.2` 标签至 GitHub，由 `.github/workflows/release.yml` 构建 5 架构正式签名 Android APK 与 `SHA256SUMS.txt` 发布 Release，并上传 Windows `v2.0.2` 安装版与便携版至同一 Release。

### 17. 双端播放统计准确性与 Android 歌词桥接性能优化（Codex，2026-12-17）
- **需求**：用户授权在一小时内自主优化，并明确覆盖 Windows 桌面端和 Android 端。
- **Windows 桌面端**：新增 `desktop/src/renderer/ui/listeningClock.ts`，根据音频播放位置的连续推进累计实际听歌秒数，并以曲目位置区间并集合计已听覆盖范围。暂停、缓冲、拖动进度和变速会重新设定采样基线；seek 跳过区间不会虚增听歌时长或完整播放反馈。接入 `desktop/src/renderer/ui/App.tsx`，保留实际播放开始时间作为听歌事件时间戳。
- **Android 端**：将原生播放器歌词数据从高频变化的 `playerState` 中拆出，作为带曲目 ID 的独立 `lyrics` 属性传递。只有歌词更新时才解码逐句与逐字时间数据，普通进度刷新复用已有歌词对象。原生视图按曲目 ID 清除旧歌词，并缓存先于播放状态到达的新歌词，兼容原生属性更新顺序。
- **新增回归覆盖**：`desktop/test/desktop-listening-clock.test.mjs` 验证正常播放、倍速、暂停/缓冲、seek 跳跃及重复播放片段；`android/app/src/test/java/cn/toside/music/mobile/vinyl/VinylPlayerStateUpdateTest.kt` 验证高频播放状态复用歌词、切歌清旧歌词及歌词/播放状态两种到达顺序。
- **已实测通过**：
  - 桌面 `npm run typecheck`、`npm run build`、`npm test`，**50/50** 通过。
  - 根目录 `npm run typecheck`、`npm run lint`、`npm test`，**323/323** 通过；新增播放器文件 ESLint 检查通过。
  - Android `:app:testDebugUnitTest`，**69 项全部通过**；`npm run pack:android:debug` 构建 Debug 通用 APK 成功，SHA-256 为 `7710a3fbcdc9ca6ebd53baec6b3121d7c80ed4ad3b4d6705f5240105bfddaaf4`。
  - Android Studio `MusicPlus_API37` 模拟器安装并冷启动成功。从榜单启动歌曲后，唱片页和歌词页正常显示；切换到《我不难过》后显示新歌资料与歌词，logcat 未见应用崩溃或脚本异常。
- **工作区状态**：本轮修改尚未提交或发布。APK 仅为本地 Debug 构建，未作为正式升级包分发。用户单曲切换后的截图位于 `build/codex-track-switch.png`，构建 APK 位于 `build/apk/music-plus-v2.0.2-debug-universal.apk`。

### 18. 桌面端自主优化（Codex，2026-12-20）
- **播放性能**：`desktop/src/renderer/ui/App.tsx` 缓存双 `<audio>` 槽位事件处理器，避免播放进度或普通界面状态更新时反复替换监听器。已有 `playbackClock` 外部 store 继续负责进度局部刷新，未改变播放逻辑。
- **窗口体验与安全**：`desktop/src/main/index.ts` 拦截页面新窗口并将 HTTP(S) 链接交给系统浏览器，避免桌面端生成无控制权的空白窗口。退出时主动销毁托盘图标，降低托盘资源残留风险。
- **已实测通过**：桌面 `npm run typecheck`、`npm test`（50/50）和 `npm run build` 均通过。未重新打包 Windows 安装版，未进行真实账号或平台音频回归。

### 19. 双端 5 项问题排查修复与全项目内部标识符全拼下划线重构（Antigravity，2026-12-25）
- **协同方式**：初期短暂委派任务因本机 Codex 额度达上限中断（仅 `src/core/accountSync.ts`、`src/plugins/player/playList.ts` 与 `tools/test-account-sync-cleanup.cjs` 完成）；随后按用户要求**完全由 Antigravity 独立完成**剩余全部修复、全拼下划线重构（`quan_pin_xia_hua_xian`）与全量构建测试验收，并严格保留所有外部导出契约、持久化 JSON 字段、IPC/桥接协议、React JSX Props 与 Kotlin 非 `private` 命名参数兼容。
- **核心修复与优化（5 项）**：
  1. **桌面端听歌统计闭环、单曲循环漏记、清空队列停播与预热淘汰（`desktop/src/renderer/ui/{App,utils}.tsx/ts`）**：修复单曲循环第 2 遍起原地重播未重建 `ListeningClock` 导致漏记听歌时长与完播反馈；补齐 `beforeunload` / 组件卸载、睡眠定时到点暂停及“播完当前停止”、移除当前歌曲停止播放时的补采样结算与暂停恢复重建计时；修复清空播放队列未实际停播与未结算的问题；新增 `createPrefetchCache`（默认上限 300 条 / TTL 12 分钟）替换无限增长的 `Set`。
  2. **桌面端异步竞态保护（`desktop/src/renderer/ui/{App,utils}.tsx/ts`）**：新增 `createRequestGuard` 并接入 `loadRecommend`、`loadDiscover`、`loadCharts` + `selectChart`（共用榜单守卫）、`runSearch`、`loadComments`、`openArtist`，拦截慢响应晚归覆盖最新状态。
  3. **桌面端下载服务加固（`desktop/src/main/downloadService.ts`）**：校验 `http/https` 并拦截私网 SSRF；接入平台防盗链请求头 `platformHeaders` 与 20 秒建连/响应头超时（拿到流后立即清除定时器）；同名/并发下载自动递增文件名避让；取消或失败自动销毁流并清理半截残损文件；修复 120ms 节流闭包发送旧进度覆盖完成态的问题。
  4. **桌面端音频/图片代理安全加固与本地 Token 复用（`desktop/src/main/audioProxy.ts`）**：导出增强版 `isPrivateHost`（补齐 `0.0.0.0/8`、`::`、`0:0:0:0:0:0:0:0`、`0:0:0:0:0:0:0:1`、`fe80::/10`、`fc00::/7` 与点分/十六进制 IPv4-mapped IPv6）；图片代理同步校验协议与私网拦截；本地音频注册按绝对路径复用 `token` 并增加 512 条 LRU 容量淘汰。
  5. **双端账号云同步一致性与性能（`desktop/src/main/accountSync.ts`、`src/core/accountSync.ts`）**：桌面端未知主题回退改为 `'light'`、清理云端已删自建歌单的孤儿 `lists` 曲目、首次 `PUT` 直接采用远端最新 `baseVersions`；Android 端改为每批 8 并发批量读写歌单与每日听歌数据、清理已删歌单孤儿存储与内存缓存、并在回写 `finally` 中通过微任务防止自身事件触发重入同步。
  6. **顺带微优化**：`shared/recommendation/{profile,recall}.ts` 复用有效听歌记录与去重键；`desktop/src/main/ipc.ts` 补齐 `dialog:script` 空路径守卫并将 `listeningEvents` 写入限长 `3000`；`desktop/src/main/sdkShims/request.ts` 修复已有类型报错。
- **全拼下划线重构范围（工作区共 163 项变更/新增，保留全部外部契约）**：
  - 共享层与服务端：`shared/sync/*`、`shared/recommendation/*`、`server/src/*`；
  - Windows 桌面端：`desktop/src/main/*`（含 `musicService.ts`、`ipc.ts`、`audioProxy.ts`、`downloadService.ts`、`accountSync.ts`、`storage.ts`、`cache.ts`、`listeningStats.ts`、`userApiSandbox.ts`、`sdkShims/*`）、`desktop/src/preload/index.ts`、`desktop/src/shared/*`、`desktop/src/renderer/ui/{App,utils,listeningClock,playbackClock,playbackSlotGuard}`、全部 10 个页面、全部 19 个组件与全部 7 个沉浸式星空歌词模块；
  - Android 端：`src/core/{accountSync,autoListSync,backup,hotSearch,lockScreen,lyricEditor,songlistDiscovery,songlistImport,songlistImportInput}`、`src/core/music/*`（9 个）、`src/core/player/*`（6 个）、`src/core/search/*`（5 个）、`src/plugins/player/playList.ts`、`src/store/account/*`、`src/utils/{accountClient,memoryLru}`、`src/config/builtinUserApi.ts`、`AccountSync/index.tsx`、`VinylPlayer.tsx`，以及 `android/app/src/main/java/cn/toside/music/mobile/vinyl/` 下 40 个已完成重构的 `.kt` 文件与测试文件。
- **已实测通过（2026-12-25）**：
  - `server/`：`npm run build` 通过、`npm test` **6/6 全通过**；
  - 共享推荐引擎：`node tools/test-recommendation-engine.cjs` **10/10 全通过**；
  - Windows 桌面端（`desktop/`）：`npm run typecheck` 通过、`npm run build` 通过（Vite 1.48s）、`npm test` **57/57 全通过**（含新增 `desktop-main-hardening.test.mjs` 与 `desktop-app-logic.test.mjs`）；
  - 根目录（Android TS）：`npm run typecheck` 通过、`npm run lint`（0 错误 0 警告）通过、`npm test` **328/328 全通过**（含新增 `tools/test-account-sync-cleanup.cjs`）；
  - Android 原生（`android/`）：`.\gradlew.bat :app:testDebugUnitTest` **BUILD SUCCESSFUL**（退出码 `0`）。
- **尚未执行**：本轮修改尚未提交 Git、未重新打包 Windows 安装版/便携版或 Android Release/Debug APK（按需随时构建发布）。

### 20. Windows 桌面端「空间音乐舞台」3D 立体与高互动视觉升级（Antigravity + Codex，2026-12-26）
- **协同方式**：Antigravity 负责联合架构评审、主控决策（零重型依赖 60fps 路线）、共享类型与持久化契约扩展、零冲突双路派单、逐文件代码审查与合入、`App.tsx` 总装集成、像素级视觉精修、测试补充、Electron 真机实拍验收与本机更新；Codex CLI 承担只读设计评审及两路零冲突并行编码（Worker 1：主界面 3D 动效底座 + 3D CoverFlow 舞台 + 13 个组件/页面/样式；Worker 2：沉浸式 3D 黑胶舞台 + 64 柱实时环形声波 + 星空视差联动 + CSS 重整）。仅改动 `desktop/`，零改动 `src/`、`shared/`、`server/`，零新增 npm 依赖。
- **核心视觉与 3D 互动改造**：
  1. **3D 动效与点击反馈底座（`desktop/src/renderer/ui/motion/{li_ti_qing_xie,dian_ji_fan_kui,yin_pin_lv_dong}.ts`、`styles/dong_xiao.css`）**：
     - 统一 3D 视差倾斜引擎（`rAF` 节流写入 CSS 变量 `--tilt-rx/--tilt-ry/--glare-x/--glare-y`，零 React 重渲染）+ 全息镜面反光与 `translateZ` 分层浮起；
     - 全局事件委托精准落点涟漪、收藏红心 10~12 颗抛物线爆裂粒子（WAAPI）、磁吸主播放按钮与冲击波光环、物理弹簧按压回弹；
     - 共享单 `rAF` 音频律动调度器（播放停止后 400ms 平滑衰减归零并进入低频休眠，空载近乎 0 CPU）。
  2. **主界面 3D 立体舞台与 5 套立体玻璃主题（`CoverFlow3D.tsx`、`MiniSpectrumCanvas.tsx`、`tokens.css`、`app.css`、`Sidebar.tsx`、`TopBar.tsx`、`PlayerBar.tsx`、`TrackRow.tsx`、`DetailView.tsx`、`RecommendPage.tsx`、`DiscoverPage.tsx`、`ChartsPage.tsx`、`PlaylistPage.tsx`、`SearchPage.tsx`、`SettingsPage.tsx`、`App.tsx`）**：
     - 推荐页顶部新增可鼠标拖拽惯性切换、横向/Shift 滚轮切换、键盘方向键与点击聚焦的 **3D CoverFlow 立体唱片画廊**（带地面倒影、中心霓虹流光描边与「3D 舞台 / 网格海报」一键切换）；推荐歌单、发现歌单、排行榜头图、歌单详情封面及主题卡全面接入 3D 倾斜与光追高光；
     - 强化 4 套既有主题（浅灰绯红/深邃暗黑/极光蓝/暖金黑胶）的立体玻璃与流光质感，新增第 5 套超炫深色主题 **「霓虹深空」(`cyber`)**，顶栏支持 5 主题一键循环切换；
     - 侧边栏升级液态滑动高亮指示胶囊与播放态旋转光晕；歌曲列表播放行叠加 4 柱实时跳动迷你 EQ 音柱与点击横向扫光（严守 `VirtualTrackList` 行高零改动）；底栏升级浮空圆角磨砂玻璃岛 + 32 段对称实时音频流光频谱 + 切歌封面 3D 翻转 + 封面动态提取主色氛围流光（`--aura-rgb`）；
     - 设置页新增 5 列 3D 主题预览卡、「视觉动效等级（炫酷全开 / 均衡流畅 / 极简节能）」及「3D 立体效果」「音频实时律动与封面流光」独立开关，兼容 `prefers-reduced-motion`；持久化与云同步扩展支持 `'cyber'` 与新设置字段（未知主题仍回退 `'light'`）。
  3. **沉浸式 3D 黑胶舞台与实时环形声波（`desktop/src/renderer/ui/immersive/{AudioRingCanvas,VinylDisc,ImmersivePlayer}.tsx`、`immersive.css`）**：
     - 重构 `VinylDisc` 为真 3D 立体黑胶舞台（盘缘立体厚度、动态全息拉丝沟槽高光、悬浮投影、鼠标悬停与拖拽 3D 自由观摩 + 阻尼回正并与背景 3D 星河共享视差联动）；旋转改由 ref 直接操作 DOM `transform` 消灭 60fps React 重渲染；
     - 新增 3D 双面翻转「信息卡」交互（700ms 弹簧 `rotateY(180deg)` 翻至磨砂玻璃 B 面展示歌曲详情与听歌统计，翻面时唱臂自动抬起避让）；
     - 新增 `AudioRingCanvas` 环绕 3D 黑胶绘制 64 柱对称实时频谱光束与鼓点光环（按布局尺寸 `ResizeObserver` 防倾斜闪屏，静音指数衰减绝不伪造鼓点）；保留全部 `no-drag` 与返回热区红线。
- **已实测通过（2026-12-26）**：
  - Windows 桌面端（`desktop/`）：`npm run typecheck` 通过、`npm run build`（Vite 1.46s）通过、`npm test` **61/61 全通过**（含新增 `desktop/test/desktop-visual-motion.test.mjs` 4 项测试覆盖 3D 倾斜、CoverFlow 环绕布局、频谱平滑及 `cyber` 主题/动效持久化同步）。
  - **Electron 真机视觉与交互实拍验收**：1280×800 实际拉起 Electron 渲染窗口完成浅灰绯红 3D CoverFlow、顶栏一键切换霓虹深空 `cyber`、CoverFlow 切卡、5 主题与动效设置页、沉浸式 3D 黑胶正面与 B 面信息卡翻转、以及左上角返回键退回主界面的全流程自动化断言（0 运行时业务报错）与逐帧视觉精修复拍确认。
  - **本机同步更新**：执行 `npm run pack:win` 成功更新本机桌面快捷方式指向的 `desktop/release/win-unpacked/MUSIC++.exe`，更新前后 `%APPDATA%\music-plus-desktop\music-plus.json` SHA-256 校验一致（用户数据零损）。
- **尚未验证 / 留待后续**：尚未在真机连续播放真实音频下肉眼点测 32 段底栏频谱与 64 柱沉浸声波环的实时跃动曲线，尚未推送至 GitHub 远端或发布新版 Release（可按需随时打包发布或推进 Android 端同步升级）。

### 21. 双端歌词沉浸页「深空摄影写实派」原生 GPU 星空粒子引擎升级与卡顿根治（Antigravity + Codex，2026-12-27）
- **协同方式**：Antigravity 与 Codex CLI（只读审查 + 数值复现）联合诊断旧版星空空洞、虚假及卡顿的根本原因，由 Antigravity 统筹方案落地、双端原生 GPU 管线完整编码（零新增 npm/Gradle 依赖）、桌面与 Android 双端实拍像素级调校、自动化测试、本机桌面版更新及模拟器视觉验收。
- **根因诊断结论（经数值复现证实）**：
  1. 旧版桌面 Canvas 2D 每帧 `arc()` + 3 处独立 `rAF` 重复调用 `DesktopAudioAnalyzer.sample()`，导致单帧内 `beatImpulse` 被三次衰减且覆盖共享频谱数组，叠加 `backdrop-filter: blur(22px)`、`shadowBlur`、`text-shadow` 动画及底层 `MiniSpectrumCanvas` 后台空跑造成卡顿；
  2. 旧版线性平移回卷漂移导致星系在 15 秒内从 55.0% 集中度溃散到 21.4%，60 秒损失近半视野星辰；
  3. Android 原生 Compose `Canvas` 单线程遍历绘制叠加 `AudioMotion` 每帧装箱 `FloatArray` 触发频繁 GC。
- **Windows 桌面端核心改造（`desktop/`）**：
  - **统一时钟、音频去重与外围卡顿清理**：`desktop/src/renderer/ui/motion/yin_pin_lv_dong.ts` 升级为单一主 `rAF` `VisualFrameClock`（所有订阅者休眠后真正 0fps）；`audioAnalyzer.ts` 新增 `sampleForFrame` 帧级去重、双缓冲快照与 2048-pt 原始 FFT 低频能量 + 正向谱通量 Kick 检测；沉浸页展开时自动暂停底栏 `MiniSpectrumCanvas` 与主窗体动画；`AudioRingCanvas.tsx` 用 256×256 离屏预烘焙光环替换 `shadowBlur` 并限制 DPR ≤ 1.5；`ImmersivePlayer.tsx` 拆分关闭态外层守卫；`immersive.css` 分级收敛 `backdrop-filter`（低/关 0px、自动 8px、高 12px、控件隐藏 0px）并替换重 `text-shadow` 动画。
  - **原生 WebGL2 深空摄影写实引擎**：新增 `desktop/src/renderer/ui/immersive/starfieldShaders.ts`、`starfieldWebGL.ts` 与升级 `starfieldEngine.ts`、`StarfieldCanvas.tsx`，支持 `RGBA16F` HDR 管线（兼容自动降级 `RGBA8`）+ 3 级 Selective Bloom + ACES Filmic 色调映射 + 后置羽化歌词阅读保护区 + 防色带抖动；采用前缀稳定分层星系（46% 360° 远景星壳 + 47% 斜向三旋臂银河 + 7% 疏散星协 + 16 颗 28° 望远镜衍射主星 + 120 块 3D 体积星云/暗尘广告牌 + 36 颗前景微尘 + 4 槽位物理流星 + 3 槽位鼓点引力波涟漪 + 48×32 音频地形）；默认开启 `particleGlow: true`、`meteorsEnabled: true`，GPU 粒子档位升级为 `低 6,000 / 自动 18,000（默认）/ 高 48,000 / 关闭 0`；保留 WebGL 不可用时的离屏预烘焙 Canvas 2D 降级路径（≤1200 颗、零 `arc()`）及 `AdaptiveQualityGuard` 自适应护航；设置抽屉（`PlayerSettingsDrawer.tsx`）同步补全星河/星晕/流星开关与离散/色温/泛光调节。
- **Android 端核心改造（`android/` + `src/`）**：
  - **原生 OpenGL ES 3.0 + `TextureView` 独立渲染线程**：新增 `android/app/src/main/java/cn/toside/music/mobile/vinyl/CosmicStarfieldModel.kt`、`CosmicStarfieldShaders.kt`、`CosmicStarfieldRenderer.kt`，复刻桌面端深空摄影写实美学（竖屏窄宽高比短边归一化防云团堆灰 + 银河光带聚焦 + 暗尘裂隙 + 12 颗衍射主星 + 物理流星 + 1/4 分辨率单级 Bloom + ACES + 动态歌词阅读保护区）；独立 `CosmicGlThread` 渲染线程零 60fps Compose 重组、基于 `EGL14.eglQuerySurface` 获取物理表面尺寸防初始截断、锁屏自动限 30fps、静止真正 0fps 休眠，并保留 GLES 不可用时自动无缝回退至 Compose `AmbientParticles`；GPU 粒子档位升级为 `低 2,500 / 自动 8,000（默认）/ 高 18,000 / 关闭 0`（完全保留旧 `resolveAmbientPolicy` 契约与既有测试兼容）。
  - **零 GC 音频律动与默认配置对齐**：`AudioMotion.kt` 新增 `FloatArrayReadOnlyList` 与双缓冲 `FloatArray(32)` 消除逐帧装箱；`ReactiveVisuals.kt`、`VinylPlayerStateDecoder.kt`、`src/utils/reactiveVisuals.ts` 默认开启 `particleGlow = true`；`AmbientParticles.kt` 修复回退路径星系永不溃散；`PlayerScreen.kt` 与 `LockScreenPlayer.kt` 接入 `CosmicStarfieldHost` 并消除双重 `backgroundDim` 压暗。
- **已实测通过（2026-12-27）**：
  - **Windows 桌面端测试与构建**：`desktop/` `npm run typecheck` 通过、`npm run build`（Vite 1.52s）通过、`npm test` **64/64 全通过**（含新增 `desktop/test/desktop-cosmic-starfield.test.mjs`）；
  - **Electron 真机 GPU 实拍验收**：1280×800 实跑 Electron 33 渲染窗，实测 `backend: "webgl2-hdr"`、`isSoftwareRenderer: false`、0 业务/着色器错误；默认自动 18,000 颗连续 80 帧 3D 拖拽实测 `avgFrameMs: 16.68ms` / `p95FrameMs: 16.90ms`（稳锁 60 FPS）、`avgJsMs: 0.114ms`、`drawCalls: 13`；高画质 48,000 颗 `avgJsMs: 0.083ms`、`drawCalls: 16`，静止 0fps 休眠与左上角返回键断言全通过；4 张实拍截图逐帧复核确认极黑深空、暗尘银河、宝石点星与尖锐十字星芒效果达标；
  - **本机桌面版同步更新**：执行 `npm run pack:win` 成功更新本机 `desktop/release/win-unpacked/MUSIC++.exe`，更新前后 `%APPDATA%\music-plus-desktop\music-plus.json` SHA-256 均为 `DB35D46B8BCD94A9499DDE7BEE06DF52AEC87FFEC7C32FF61AECD1D4B770FD8C`（用户数据零损）；
  - **Android 端测试与构建**：根目录 `npm run typecheck`、`npm run lint`（0 错误 0 警告）、`npm test` **328/328 全通过**；`android/` `.\gradlew.bat :app:testDebugUnitTest` **BUILD SUCCESSFUL**（73 项全通过，含新增 `CosmicStarfieldModelTest.kt` 4 项）；`npm run pack:android:debug` 构建通用 Debug APK 成功（`build/apk/music-plus-v2.0.3-debug-universal.apk`，SHA-256：`00071457A53B7E8CC1CD7120C36AADD8EBFCEAC9565EA119A616ED33850C56A2`）；
  - **Android Studio 模拟器真机实拍验收**：在 `MusicPlus_API37`（1080×2400 420dpi）安装并运行 `VinylPreviewActivity`，logcat 零 `CosmicGL` / `AndroidRuntime:E` 错误，实测 `dumpsys gfxinfo` GPU 中位耗时 `6~8ms`，唱片页与纯歌词页全屏无缝渲染深空银河、暗尘裂隙与衍射主星。
- **尚未验证 / 留待后续**：尚未在真机 Android 手机连续播放真实音频下实测长时间续航/发热与真实 FFT 频谱律动效果，尚未推送至 GitHub 远端或发布新版 Release。

### 22. Windows 桌面端「氛围流光沉浸感」UI 布局与歌词界面美学全面升级（Antigravity + Codex，2026-12-27）
- **协同方式**：Antigravity 与 Codex CLI（只读美学诊断 + 只读 `git diff` 严格审查）协同完成。先由双方联合输出主界面与歌词界面 Top 5 痛点报告并与用户确认范围（Windows 桌面端优先、氛围流光沉浸感、4 项增强全量落地）；期间因本机 Windows Codex CLI `workspace-write` 沙箱受 `CodexSandboxOffline` 令牌 `EPERM` 拦截，由 Antigravity 亲自高质量落地全部 13 个文件修改，再交由 Codex CLI 在 `read-only` 沙箱执行全量 diff 深度审查，精准捕获并修复了歌曲行操作按钮 CSS 优先级 P0、`ResizeObserver` 生命周期、切歌 `source:id` 重置、6px 手势锁定防串扰、低画质模糊保护与浅色主题对比度（WCAG AA）问题，并经 Electron 真机多轮实拍揪出并根治了分栏 Grid 撑高、被动滚轮警告与浏览时间胶囊压字 3 处实拍细节。零改动 `src/`、`shared/`、`server/`、`main/`，零新增依赖。
- **核心美学与交互升级（13 个文件）**：
  1. **沉浸式歌词页美学重构（`desktop/src/renderer/ui/immersive/{SpatialLyrics.tsx,ImmersivePlayer.tsx,PlayerSettingsDrawer.tsx,immersive.css}`）**：
     - **物理丝滑滚动轴 + 上下羽化 + 4 级景深**：彻底告别旧版 9 行切片瞬跳，改为完整歌词轨道绝对定位（杜绝撑高父级 Grid）+ `useLayoutEffect` 与稳定 `ResizeObserver` 测量中心点 + `translate3d` 540ms 阻尼缓动滚轴（切歌首帧瞬移、拖动跟手）；视口加入上下柔光渐隐 `mask-image`；建立当前句（锐利双层克制柔光 + `scale(1.035)`）、已唱过（内敛透明度 + 轻景深虚化）、紧邻下一句（`0.62` 清晰预告）与远行（渐进虚化淡入星海）4 级层次，浏览态/悬停态与 `low/off/minimal/reduced-motion` 自动取消模糊；提升译文/罗马音可读下限。
     - **Apple Music 经典左对齐分栏与构图均衡**：唱片+歌词分栏（`layoutMode="split"`）默认优雅左对齐（尊重显式右对齐），全屏纯歌词（`layoutMode="fullscreen"`）宽幅大气居中并遵循用户对齐设置；弹性分栏 `minmax(290px, 42%) minmax(360px, 58%)` 避免窄窗拥挤或唱片标题撞底栏。
     - **中央浏览定位基准线 & 精致空歌词态**：滚轮/拖拽浏览时在视口 48% 呈现纤细星光水平线 + 左侧时间胶囊 + 右侧圆形流光播放/复位按钮，并自动给歌词行让出左右安全走廊（零压字）；空歌词态升级为微光星轨玻璃卡片，支持一键直达「编辑歌词」或「返回黑胶唱片」；改用 `{ passive: false }` 原生滚轮监听实现 0 警告。
     - **全自绘流光进度条 + 无界悬浮顶/底栏**：替换原生 `<input type="range">` 为全自绘主题流光渐变细轨 + 缓冲轨 + hover 发光拖点与实时时间预览气泡（保留隐藏 `range` 维持键盘与无障碍语义）；顶栏升级无界顶部柔光暗幕，底栏升级居中悬浮磨砂玻璃控制岛（最大 980px、`border-radius: 22px`），完整保留 `no-drag`、隐藏态返回热区与 `z-index: 50` 红线。
  2. **主界面布局、氛围流光与五套主题精修（`desktop/src/renderer/ui/styles/{tokens,app,dong_xiao}.css`、`components/{TopBar,TrackRow}.tsx`、`pages/{Recommend,Discover,Search,Playlist}Page.tsx`）**：
     - **五套主题材质阶梯与对比度达标**：校准浅灰绯红 / 深邃暗黑 / 极光蓝 / 暖金黑胶 / 霓虹深空五套表面层级与玻璃边框，浅色 `--text-muted` 加深至 `#666e7a`（对 `--bg-subtle` 对比度 ≥ 4.75:1 达标 WCAG AA），收敛 `cyber` 非焦点区刺眼泛光；主内容区新增 `max-width: 1460px` 居中阅读上限。
     - **浮空底栏圆角对齐 & 顶栏分组**：修复底栏进度条与 `MiniSpectrumCanvas` 左右内缩 `18px/16px` 贴合圆角彻底杜绝穿帮，优化底栏三栏窄窗弹性收缩；顶栏右侧按「音源状态 | 主题/账号/设置 | 窗口三键」清晰分组。
     - **卡片播放量毛玻璃角标 & 列表行净化**：推荐/发现/搜索页歌单卡片封面右上角新增播放量毛玻璃角标（带耳机图标）与悬停微缩放，推荐海报网格升级 `5→4→3→2` 自适应断点，`CoverFlow3D` 浅/暗主题舞台光影更通透；歌曲列表行通过 `:where()` 精确实现默认隐藏冗余操作按钮、已收藏红心常显、hover/激活/聚焦及下载行全量浮现（严守 `VirtualTrackList` 64px 行高契约）；歌单页工具栏整理为清爽主/次分层。
- **已实测通过（2026-12-27）**：
  - Windows 桌面端（`desktop/`）：`npm run typecheck` 通过、`npm run build`（Vite 1.46s）通过、`npm test` **64/64 全通过**；
  - **Electron 真机四轮逐帧实拍与自动化断言验收（1280×800）**：0 控制台错误/警告；浅灰绯红首页、净化列表行（`beforeOpacity="0"` → `activeOpacity="1"`、`activePointerEvents="auto"`）、霓虹深空 `cyber` 主题、黑胶+Apple Music 左对齐双语歌词分栏、滚轮浏览中央星光基准线（零压字）、全屏纯歌词、空歌词星轨卡片、返回键关闭（`closedOk: true`、`appRegion: "no-drag"`）及底栏进度条内缩（`leftInset: 19, rightInset: 19, topOffset: 2`）全部实拍通过；
  - **本机桌面版同步更新**：执行 `npm run pack:win` 同步更新本机 `desktop/release/win-unpacked/MUSIC++.exe` 至最新版并校验 `%APPDATA%\music-plus-desktop\music-plus.json` SHA-256 零损。
- **尚未验证 / 留待后续**：尚未推进 Android 端歌词排版与底栏同步精修，尚未推送至 GitHub 远端或发布新版 Release（可按需继续推进）。

### 23. 双端歌词沉浸页「360° 真立体全景宇宙星空」与桌面端无界 360° 自由旋转重构（Antigravity + Codex，2026-12-27）
- **根因定位**：
  1. 旧版桌面端 `rotateLyric` 将视角死锁在 `yaw ∈ [-68°, 68°]`、`pitch ∈ [-42°, 42°]`，且松手后 `advanceLyricSpin` 强行 `* 0.92` 弹回 `0°`，无法 360° 旋转观赏；
  2. 双端旧版 `CosmicStarfield` 将相机放在原点外侧（`zDist = cam.z + focal + 1.15`）观察前方一块薄饼状银河盘，且叠加了 `smoothstep(5.9, 1.6, zDist)` 将半径 `2.45~4.70` 的 360° 远景星壳后半球全部裁黑、前半球裁切，并给星云/远星乘以不同倍率（`0.55 / 0.72 / 1.35`），导致旋转 90°~180° 时星空呈现平面贴纸感且两侧与背面几乎无星点。
- **核心重构（Antigravity 主控编码实拍 + Codex CLI 3D 数学与 diff 只读深度审查）**：
  1. **原点 360° 全景相机与三维球体宇宙分布（`desktop/src/renderer/ui/immersive/{starfieldEngine.ts,starfieldShaders.ts,StarfieldCanvas.tsx}`、`android/app/src/main/java/cn/toside/music/mobile/vinyl/{CosmicStarfieldModel.kt,CosmicStarfieldShaders.kt}`）**：
     - 相机置于三维宇宙原点 `(0, 0, 0)`，星云底图、120/64 块 3D 体积星云/暗尘云团、48,000/18,000 颗恒星、16/12 颗 Fibonacci 黄金螺旋全天衍射主星与 36/24 颗近景环绕散景微尘全部共享严格互逆的相机旋转矩阵 $R=R_x(\text{pitch})R_y(\text{yaw})$ 与 $R^{-1}=R^T$（Codex 数值往返最大误差 $2.22\times 10^{-16}$）；
     - 46% 全天多层球体星海（`r ∈ [1.45, 5.80]`）+ 47% 360° 完整环绕天球的立体银河大圆带（多层纵深 `r ∈ [1.75, 5.05]`）+ 7% 全天 12 个 3D 疏散星团，配合 `NEBULA_FRAG` 无接缝 3D 球面银道坐标（`asin(galRay.y)` + 三平面连续 FBM）与精确对齐的银道倾角，彻底消灭平面化、±180° 接缝与侧面/背面空洞；修复 GLSL ES 3.00 反向 `smoothstep` 未定义行为为 `1.0 - smoothstep(lo, hi, x)`。
  2. **桌面端歌词与星空 360° 无界自由旋转 + 同步回正（`starfieldEngine.ts`、`SpatialLyrics.tsx`、`ImmersivePlayer.tsx`、`immersive.css`）**：
     - 对齐 Android 端 `LyricPerspectiveController.kt`，新增 `wrapLyricAngle` 解除角度上限，支持水平/垂直 360° 无界旋转；按真实时间差计算 `px/s` 速度（60Hz/120Hz 滑行距离一致，停顿 >90ms 不误滑行），甩转后自然减速停稳在任意 360° 方位角；
     - 移除 `.spatial-lyrics-stage` 的 CSS `transition` 杜绝末帧跨 ±180° 反向绕圈；偏离 >2° 浮现「回正视角」悬浮胶囊（支持点击或双击空白），以同源 420ms rAF 缓动同步驱动歌词与星空最短路径回正。
- **已实测通过（2026-12-27）**：
  - 桌面端（`desktop/`）：`npm run typecheck` 通过、`npm test` **65/65 全通过**（新增 360° 6 方位含 180° 背面左右侧星点饱满度、跨 ±180° 环绕与 60Hz/120Hz 滑行一致性断言）；
  - Android 原生（`android/`）：`.\gradlew.bat :app:testDebugUnitTest` **BUILD SUCCESSFUL**（74/74 全通过，含新增 `galaxyCovers360DegreesWithoutFlatPlaneOrSideGaps`）；
  - **Electron 真实 WebGL2 HDR GPU 四向实拍验收**：实拍 `0° / 131° / -97° / 35°` 四个完整方位截图，实测 `backend: "webgl2-hdr"`、`avgFrameMs: 16.68ms`、`p95FrameMs: 16.9ms`（稳锁 60 FPS）、`drawCalls: 12`、0 运行时错误，实图确认背面与两侧星点饱满、银河带 360° 环绕连续、回正胶囊一键复位；
  - **本机同步更新**：执行 `npm run pack:win` 同步更新 `desktop/release/win-unpacked/MUSIC++.exe` 并校验 `%APPDATA%\music-plus-desktop\music-plus.json` SHA-256 零损。
- **尚未验证 / 留待后续**：Android 端本次 360° 立体宇宙改动尚未重新打包 Debug APK 在模拟器上实拍 180° 旋转画面，尚未推送至 GitHub 远端。

### 24. 双端（Windows + Android）跨歌手音乐推荐算法重构与三档探索模式切换（Antigravity + Codex，2026-12-27）
- **协同方式**：Antigravity 与 Codex CLI 两轮只读代码诊断 + 架构联合收敛，先实网验证免登录相似接口可用性（网易云 `simiSong`/`simiPlaylist` 与 QQ `get_simsongs` 均可用，`simiArtist` 需登录已排除），由 Antigravity 完成双端全量编码、回归测试与实网压测，再经 Codex CLI 两轮只读 diff 审查精准捕获并闭环 3 项桌面端并发 P1（切模式重建 FM 会话、`man_you_hui_hua_id` 隔离跨会话异步补池与出队校验、日推异步完成后重读最新反馈防覆盖）及 1 项同名种子标签串扰 P2。
- **核心改造**：
  1. **多平台免登录真相似能力（`src/utils/musicSdk/{wy,tx}/simi.js`、`index.js`）**：接入网易云 `/weapi/v1/discovery/simiSong` 与 `/weapi/discovery/simiPlaylist`（保留官方 `tags` 与播放量）及 QQ `rcmusic.similarSongRadioServer.get_simsongs`；双端统一采用「网易云优先、灰歌/不足 5 首时 QQ 自动补位」并走内存/SWR 缓存。
  2. **共享推荐引擎与云同步契约升级（`shared/recommendation/{types,features,profile,recall,rank,rerank,fm,reasons,index}.ts`、`shared/sync/{types,merge}.ts`）**：
     - 彻底移除拿 `"歌名 歌手"` 搜歌招来翻唱/Live 的伪 `item_to_item`，禁止空结果回退到种子歌手直搜；
     - 新增歌手个人合集歌单双重过滤（标题合集识别 + 拉曲后单歌手占比 >45% 剔除），仅在优质跨歌手合辑上做 Swing 共现，并将官方歌单 `tags` 反哺进用户画像及透传给对应 `simiSong` 候选（按种子去重键关联防同名串扰）；
     - 精排拆分「跨歌手池」与「同歌手池」独立归一化打分并引入少历史歌手阻尼；重排落实三档探索模式（`taste` 贴近口味 / `balanced` 均衡发现 / `discovery` 大胆破圈）硬配额、单曲/少历史收紧上限与最小歌手间距，绝不用同歌手凑满列表；
     - 私人漫游 FM 补齐跨批次歌手冷却滑窗（`recentArtists`）、滚动 15 首种子歌手上限、邻近防重与曝光记录；修正推荐理由文案（杜绝把歌手名错写成 `《歌手名》`）；`RecommendationFeedbackState.mode` 兼容接入跨端云同步合并。
  3. **Windows 桌面端与 Android 端同步接入**：
     - 桌面端（`desktop/src/{shared/ipcTypes,main/{ipc,musicService},renderer/ui/{App,pages/RecommendPage}}.ts(x)`）：修复 `buildSignalsFromState` 漏填 `listenedRatioTotal` 与双重计 `measuredSessions` 导致的完播率归零 Bug 并纳入红心收藏；日推缓存按 `(date, source, mode)` 隔离；推荐页顶栏新增「贴近口味 / 均衡发现 / 大胆破圈」三档切换胶囊并同步联动私人漫游 FM。
     - Android 端（`src/core/music/{recommendation,recommendationFeedback}.ts`、`src/screens/Home/Views/Search/BlankView/ListeningHome.tsx`、`src/lang/{zh-cn,zh-tw,en-us}.json`）：接入 `getSimilarSongs` / `getSimilarPlaylists`（网易云优先+QQ补位）、持久化读写 `mode`，并在推荐页新增三档模式胶囊与三语文案。
- **已实测通过（2026-12-27）**：
  - 根目录（Android TS）：`npm run typecheck` 通过、`npm run lint`（0 错误 0 警告）通过、`npm test` **全通过**（含新增单曲防同歌手霸屏、歌手合集过滤、官方标签反哺、三档硬配额与 FM 跨批次冷却测试）、`npm run build-test`（Metro Android bundle）通过；
  - Windows 桌面端（`desktop/`）：`npm run typecheck` 通过、`npm run build`（Vite 1.65s）通过、`npm test` **67/67 全通过**（含新增完播率聚合修复与三档模式缓存隔离测试）；
  - 云同步后端（`server/`）：`npm run build` 通过、`npm test` **6/6 全通过**；
  - **真实线上单曲 E2E 实测（网易云 + QQ 实网）**：
    - 单曲普通歌《我不难过 - 孙燕姿》：`balanced` 耗时 `1229ms`（30 首含 25 位不同歌手、孙燕姿 0 霸屏，前排命中《还是分开-张叶蕾》《侧脸-于果》《阴天-莫文蔚》《富士山下-陈奕迅》《岁月神偷-金玟岐》且 FM 连续 15 首相邻重复 0）；`discovery` 耗时 `921ms`（30 首 30 位完全不同歌手）；
    - 单曲无版权灰歌《晴天 - 周杰伦》：`balanced` 耗时 `1104ms`（30 首含 28 位不同歌手、周杰伦 0 霸屏，通过 `simiPlaylist` 官方标签反哺与跨歌手扩展正常出曲，FM 相邻重复 0）。
  - **本机桌面版同步更新**：执行 `npm run pack:win` 同步更新本机 `desktop/release/win-unpacked/MUSIC++.exe`，更新前后 `%APPDATA%\music-plus-desktop\music-plus.json` SHA-256 均为 `10D1AB461197D4D6FC618FC5D1AE3B0C116A2014ED84521D9E9FC84AE129BBCF`（用户数据零损）。
- **尚未验证 / 留待后续**：Android 端本次改动尚未重新打包 Debug APK 在模拟器上人工点测三档切换 UI；尚未推送至 GitHub 远端。

### 25. 品牌升级：新软件名「Auralis · 星聆」与全套双端矢量/多尺寸图标落地（Antigravity，2026-12-27）
- **品牌方案**：按用户选定将软件展示名从 `MUSIC++` 升级为 **`Auralis · 星聆`**，视觉徽标采用 **方案 A「曜石绯红 · 星轨声波」**（纯矢量 1024px 建模，倾斜无缝星轨环前后立体穿插三柱绯红声波 + 右上四芒星）。
- **无损继承红线（零数据/覆盖升级破坏）**：
  - 严格保留原有 Android `applicationId`（`io.github.musicplus.player`）、Windows `appId`（`io.github.musicplus.desktop`）、`package.json` 的 `name`（`music-plus` / `music-plus-desktop`）与 `app.json` 的 RN 注册名 `MusicPlus`；
  - 在 `desktop/src/main/index.ts` 启动入口显式锁定默认 `userData` 至 `%APPDATA%\music-plus-desktop`（仍尊重命令行 `--user-data-dir` 隔离参数），确保老用户歌单、曲库、账号同步与设置 100% 无损继承。
- **Windows 桌面端资源与界面更新**：
  - 生成 `desktop/resources/icon.svg`（1024px 矢量源）、`icon.png`（512×512 圆角透明底）、`tray-icon.png`（64×64 高对比小尺寸托盘专版）与 `icon.ico`（内嵌 16/24/32/48/64/128/256 共 7 帧多尺寸标准 ICO）；
  - 更新 `desktop/electron-builder.yml`（`productName: Auralis`）、`desktop/package.json`（描述与作者）、`desktop/src/main/{index,ipc}.ts`（窗口/托盘新图标与标题 `Auralis · 星聆`、备份对话框）、`desktop/src/renderer/index.html`、`Sidebar.tsx`（嵌入星轨声波品牌徽标 + `Auralis` / `星聆 · 声轨星河`）、`styles/{app,dong_xiao}.css`、`PlayerBar.tsx`、`Modal.tsx`、`ImmersivePlayer.tsx`、`VinylDisc.tsx`、`SettingsPage.tsx` 与 `App.tsx`。
- **Android 端资源与文案更新**：
  - 新增/重写 Android 8+ 原生自适应矢量图标 `drawable/ic_launcher_background.xml`（曜石深空径向渐变）、`drawable/ic_launcher_foreground.xml`（72% 安全区居中星轨声波渐变矢量）、Android 13+ Material You 单色主题图标 `drawable/ic_launcher_monochrome.xml`、`mipmap-anydpi-v26/{ic_launcher,ic_launcher_round}.xml` 与 `values/ic_launcher_background.xml`（`#0D1018`）；
  - 全量重绘 5 套密度 10 张传统兼容图标 `mipmap-{mdpi,hdpi,xhdpi,xxhdpi,xxxhdpi}/{ic_launcher,ic_launcher_round}.png`；
  - 更新 `app.json`（`displayName`）、`values/strings.xml`（`Auralis`）、新增 `values-zh/strings.xml`（`Auralis 星聆`）、`LyricView.java`、`MusicHomeWidget.kt`、`widget_music_{compact,feature}.xml`、`src/core/backup.ts`、`CompleteBackup.tsx` 与 `src/lang/{zh-cn,zh-tw,en-us}.json`。
- **已实测通过（2026-12-27）**：
  - Windows 桌面端：`npm run typecheck` 通过、`npm run build`（Vite 1.51s）通过、`npm test` **67/67 全通过**、`npm run pack:win` 成功产出 `desktop/release/win-unpacked/Auralis.exe`；Electron 真机渲染实拍确认左上角星轨声波品牌徽标与 `Auralis · 星聆` 展示正常；本机桌面快捷方式已同步更新为 `Auralis 星聆.lnk`（指向最新 `Auralis.exe` 并使用新 `icon.ico`），更新前后 `%APPDATA%\music-plus-desktop\music-plus.json` SHA-256 均为 `D4CF531115ED47159271ED2893A9BB067E616D936593E2A5961B8B04230E10DD`（零损）；
  - Android 端：根目录 `npm run typecheck`、`npm run lint`（0 错 0 警）、`npm test` **330/330 全通过**；`android/` `.\gradlew.bat :app:processDebugResources :app:testDebugUnitTest` **BUILD SUCCESSFUL**（确认全部新增 Adaptive Icon / Monochrome 矢量 XML 与多密度 PNG 资源编译及单元测试通过）。
- **尚未验证 / 留待后续**：Android 端尚未重新打包 Debug/Release APK 并在真机/模拟器桌面实机查看新图标与小组件样式；本轮修改尚未提交 Git 或推送远端。

### 26. 双端评论彻底修复、仓库体积减半瘦身与全项目标识符全拼下划线重构（Antigravity + Codex，2026-12-27）
- **协同方式**：Antigravity 负责全链路诊断、方案确认、双端评论修复、字体高频子集化与大图高质优化、基于 TypeScript Compiler LanguageService 的全项目分批全拼下划线重构与四端全量实测验收；Codex CLI（`read-only` 沙箱）参与三轮只读审查（初诊评论与死代码边界、阶段 1 评论 diff 审查捕获 `wy/musicSearch.js` 分页 `limit` 与兜底 ID 碰撞风险、最终全量改动抽检确认导出/持久化键名与死文件零引用）。
- **核心成果**：
  1. **双端评论“搜索不到且不显示”根治**：
     - **消除桌面端 P0 死循环（`desktop/src/renderer/ui/{App,components/CommentsDrawer}.tsx`）**：将 `App.tsx` 传入 `CommentsDrawer` 的 `onLoad` / `onClose` 稳定为 `useCallback`，`CommentsDrawer` 改用 `useRef` 持有回调，彻底根治请求返回触发重渲染 → 新 `onLoad` 引用触发 `useEffect` → 无限重置 `loading=true` 遮挡评论的死循环；切歌自动同步默认平台、清空筛选并补齐**评论关键词搜索框**、分页加载更多、刷新按钮、点赞数、匹配歌曲提示、清晰报错/重试与一键切换另一平台。
     - **修复网易云搜索与双端跨平台评论匹配（`src/utils/musicSdk/wy/musicSearch.js`、`src/core/music/officialInfo.ts`、`desktop/src/main/musicService.ts`）**：`wy/musicSearch.js` 主接口失效时自动回退至 `/api/cloudsearch/pc`（修正 `allPage`/`limit`）；双端跨平台搜评论采用「严格 `rankMusicVersions` 优先 + 评论专用宽松标题/歌手归一化评分兜底」；`musicService.ts` 空评论不写入长缓存（`SWRCache.delete`）。
     - **修复 QQ 音乐 ID 覆盖与兜底解析（`src/utils/musicSdk/{wy,tx}/comment.js`、`desktop/src/main/musicService.ts`、`desktop/src/shared/ipcTypes.ts`、`src/screens/Comment/{OfficialComments,utils}.ts(x)`）**：修复 `zhuan_sdk_qu_mu` 中 `meta.songId`（字母 `songmid`）误覆写数字 `songId` 与 `tx/comment.js` 未校验纯数字直接返回 `songmid` 的缺陷；修复 QQ 兜底接口参数（热门走 `musicu.fcg` `GetHotCommentList`、最新走 `fcg_global_comment_h5.fcg` `cmd=8`）与 `gui_fan_ping_lun` 对 QQ H5/musicu 字段兼容；补齐 `wy/tx` `_requestObj` 实例赋值与空列表防御；Android 端 `OfficialComments.tsx` 同步新增评论内关键词搜索筛选与一键切换另一平台。
  2. **代码库无损减半与本地 16.5 GB 冗余清理**：
     - **Git 跟踪总体积**：从 `45.33 MB` 降至 **`21.13 MB`（净减 53.4%）**，功能 100% 无损：Android 3 个自定义歌词字体（`lyric_wenkai.ttf` / `lyric_huangyou.ttf` / `lyric_xiaowei.ttf`）保留 GB2312 高频汉字 + 常用繁体 + 日文假名 + ASCII/Latin/标点 + 全库文案字符（分别保留 `10,508 / 7,861 / 5,806` 字形），总计 `28.59 MB → 12.71 MB`；`vinyl_demo_cover.png`、`doc/ui/*.png`、`src/theme/themes/images/*`、`desktop/resources/*.png` 与 `launch_screen.png` 保持原路径高质压缩净省 >9.3 MB；移除 5 个零引用历史死文件（`desktop/src/renderer/ui/components/LyricsOverlay.tsx`、`src/utils/musicSdk/versionChars.ts`、`src/screens/Home/Views/Search/SonglistList.tsx`、`src/screens/Home/Views/Setting/settings/Theme/{IsAutoTheme,IsHideBgDark}.tsx`）。
     - **本地工作区磁盘占用（不含 `node_modules`/`.git`）**：清理未跟踪的 `build/`、`android/app/build/`、`index.android.bundle`、`res/` 及 `desktop/release/` 历史旧安装器与旧备份，从 `16.88 GB` 降至 **`~371 MB`（净减 97.8%，释放 >16.5 GB）**，完整保留桌面快捷方式指向的 `desktop/release/win-unpacked/Auralis.exe`。
  3. **全项目内部变量名与函数名全拼下划线重构**：
     - 基于 TypeScript Compiler LanguageService 分批完成 `shared/`、`desktop/src/`、`src/` 及 `CosmicStarfieldModel.kt` 共 **546 个源码文件、约 9,950+ 处**内部局部变量、参数与私有函数的全拼下划线重构；严格保留全部导出接口、持久化 JSON 键名、IPC 通道、React JSX Props、React Hook `use*` 规范及 `new Promise((resolve, reject) => ...)` 约束；同步适配 `tools/test-playback-speed.cjs` 与 `tools/test-player-restore-race.cjs` 的 3 处源码变量名正则断言。
- **已实测通过（2026-12-27）**：
  - **根目录（Android TS）**：`npm run typecheck` 通过、`npm run lint`（0 错误 0 警告）通过、`npm test` **332/332 全通过**（含新增 2 项评论回归）、`node --test tools/test-recommendation-engine.cjs` **12/12 全通过**；
  - **Windows 桌面端（`desktop/`）**：`npm run typecheck` 通过、`npm run build`（`sdkBundle.cjs` + `tsc` + Vite 1.77s）通过、`npm test` **70/70 全通过**（含新增 `desktop/test/desktop-comments.test.mjs` 3 项回归）；
  - **云同步后端（`server/`）**：`npm run build` 通过、`npm test` **6/6 全通过**；
  - **Android 原生（`android/`）**：`.\gradlew.bat :app:testDebugUnitTest` **BUILD SUCCESSFUL**（验证子集化 TTF 字体与压缩图片经 AAPT2 编译通过及全部原生单元测试通过）；
  - **双平台实网评论 E2E 验证**：8 路实网场景（`wy→wy`、`wy→tx`、`tx(无数字songId)→tx`、`kw→wy`、`kw→tx` 热评/最新）**8/8 全部正常返回 19~21 条真实评论**。
- **本机同步更新**：已执行 `cd desktop && npm run pack:win` 成功原位更新本机桌面快捷方式 `Auralis 星聆.lnk` 指向的 `desktop/release/win-unpacked/Auralis.exe`，更新前后用户配置 `%APPDATA%\music-plus-desktop\music-plus.json` SHA-256 均为 `D4CF531115ED47159271ED2893A9BB067E616D936593E2A5961B8B04230E10DD`（零损）。
- **已提交留痕**：Commit `911c7e04` 已提交至本地 `main` 分支（尚未推送远端）。

### 27. Windows 桌面端下载歌曲自动同步至「本地音乐」修复（Antigravity + Codex，2026-12-28）
- **根因定位（Antigravity + Codex CLI 只读联合排查）**：
  1. `desktop/src/main/downloadService.ts` 在下载流落盘完成（`status: 'completed'`）后仅更新 `downloads` 记录，从未将已下载文件同步写入 `storage.localTracks`；
  2. `desktop/src/renderer/ui/App.tsx` 仅监听 `downloads:progress` 刷新下载列表，缺少 `localTracks` 实时更新通道；
  3. 历史已完成下载记录（如本机已落盘的 `影子 - 唐艾萱.mp3`）与删除下载文件时（`remove(id, true)`）均未与 `localTracks` 联动。同时核实 Android 端 `src/screens/Home/Views/Mylist/Library.tsx` 已在「已下载歌曲」独立页签展示并支持直接播放下载曲目，无此缺口。
- **核心修复（Antigravity 编码 + Codex CLI `read-only` diff 审查闭环）**：
  1. **下载完成与本地曲库联动（`desktop/src/shared/ipcTypes.ts`、`desktop/src/main/downloadService.ts`）**：
     - `DownloadRecord` 新增可选标记 `syncedToLocal?: boolean`；
     - 下载完成落盘后自动构造完整 `source: 'local'` 曲目（保留原曲目歌名、歌手、专辑名、封面 `img`、时长 `interval`、歌词 `lrc` 与 `meta`）写入 `localTracks` 头部（按 `resolve` + Windows 忽略大小写路径去重）并标记 `syncedToLocal: true`；
     - `DownloadService` 初始化时一次性自动回填历史 `status === 'completed'` 且磁盘文件存在、未标记 `syncedToLocal` 的记录，确保老用户已有下载无需重下即可在「本地音乐」直接显示，且用户手动从「本地音乐」移除后重启不会再被强制回填；
     - `remove(id, true)` 删除磁盘文件后自动同步清理 `localTracks` 对应条目避免死链，仅删记录（`deleteFile=false`）则保留本地曲目；
     - 新增 `onLocalTracksChange` 订阅接口与并发删除保护（下载 `finish` 时若任务已被移除则清理残损文件不写入本地曲库）。
  2. **实时 IPC 推送与 UI 适配（`desktop/src/main/ipc.ts`、`desktop/src/preload/index.ts`、`desktop/src/renderer/ui/App.tsx`、`desktop/src/renderer/ui/pages/LibraryPage.tsx`）**：
     - 注册 `local:updated` 事件向渲染层实时推送最新 `localTracks`（并按 Codex 审查意见对 `downloads:progress` 与 `local:updated` 补齐 `isDestroyed()` 窗口/WebContents 销毁防护）；
     - 统一 `local:importFiles` 的 Windows 路径大小写规范化去重逻辑；
     - `LibraryPage` 本地音乐页签隐藏冗余下载按钮并更新空态提示文案。
- **已实测通过（2026-12-28）**：
  - `desktop/`：`npm run typecheck` 通过、`npm run build`（Vite 1.82s）通过、`npm test` **71/71 全通过**（在 `desktop/test/desktop-main-hardening.test.mjs` 新增事件驱动回归测试，覆盖下载完成自动入库与元数据保留、`onLocalTracksChange` 实时推送、`remove(id, false/true)` 保留与联动清理、历史已完成一次性回填、缺失文件跳过、Windows 大小写去重及手动移除后不再回填）；
  - **本机同步更新**：执行 `cd desktop && npm run pack:win` 同步更新本机桌面快捷方式指向的最新 `desktop/release/win-unpacked/Auralis.exe`，更新前后 `%APPDATA%\music-plus-desktop\music-plus.json` SHA-256 均为 `43E94799C6DF7C1E336CF969AD2536D034C1F97258D03A434F7ACCAC57A78C71`（用户数据零损）。

### 28. Windows 桌面端本地音乐播放已下载歌曲不显示歌词专项修复（Antigravity + Codex，2026-12-28）
- **根因定位（Antigravity + Codex 联合复核）**：
  1. `desktop/src/main/musicService.ts` 的 `lyric()` 与 `ge_ci_xin_xian()` 对 `source === 'local' || filePath` 直接短路返回 `{ lyric: qu_mu.lrc ?? '' }`，跳过本地 `.lrc` 文件读取、原在线平台拉取与跨平台搜索匹配；
  2. `desktop/src/main/downloadService.ts` 将下载歌曲同步到 `localTracks` 时将 `source` 改为 `'local'`，丢失原始在线来源 `originSource` / `originId` / `originSongmid`，且未拉取并持久化离线歌词；同时历史已同步曲目（如本机《二十二 - 陶喆》《影子 - 唐艾萱》）既无 `lrc` 也无 `originSource`；
  3. 从「下载管理」点击播放已下载曲目时（`desktop/src/renderer/ui/App.tsx`）直接覆盖 `source: 'local'`，未复用已同步的本地曲目或保留原始来源元数据。同时核实 Android 端 `src/core/music/local.ts` 已具备完整本地歌词与在线补源链路，无此缺口。
- **核心修复（Antigravity 编码与实网验收 + Codex CLI `read-only` diff 审查闭环）**：
  1. **类型扩展（`desktop/src/shared/ipcTypes.ts`）**：`TrackMeta` 新增可选 `originSource` / `originId` / `originSongmid`；`Track` 新增可选 `tlyric` / `rlyric` / `lxlyric`。
  2. **本地曲目多级歌词解析与防空缓存污染（`desktop/src/main/musicService.ts`）**：
     - 依次按 `L1 曲目自带离线歌词` → `L2 同目录同名 .lrc 文件（去 UTF-8 BOM）` → `L3 还原 meta.originSource 或按规范路径反查 storage.downloads 精准拉取原在线平台歌词` → `L4 跨平台按歌名+歌手搜索匹配兜底` 解析；
     - 按 Codex 审查意见收紧跨平台兜底匹配 `pi_pei_ge_ci_qu_mu` 的子串长度比、歌手精确优先与最低置信阈值，防止短标题误命中同歌手其他曲目；
     - 无论在线或本地曲目，空歌词结果主动 `delete` 缓存键，防止断网或临时失败把空歌词锁入长缓存；`refresh` 失败时回退保留本地已有歌词。
  3. **下载保留原来源、后台离线歌词回填与历史无损补齐（`desktop/src/main/downloadService.ts`）**：
     - `gou_jian_ben_di_qu_mu` 保留原在线来源元数据（`originSource` / `originId` / `originSongmid` / `lrcUrl` 等）与完整四类歌词字段；
     - 下载完成同步入库后，后台 8s 限时静默拉取歌词并原地回填至仍存在于 `localTracks` 中的对应条目（不阻塞下载完成态、不复活已移除项、清理定时器）；
     - 启动初始化时，对已存在且 `syncedToLocal: true` 的历史本地曲目原地补齐缺失的 `originSource` / `originId` / `originSongmid`（绝不复活用户手动移除的曲目）。
  4. **点播首次持久化与下载管理复用本地曲目（`desktop/src/main/ipc.ts`、`desktop/src/renderer/ui/App.tsx`）**：
     - `music:lyric` 为本地曲目首次拉取到非空歌词时自动回填保存至 `localTracks` 并安全推送 `local:updated`（带 `isDestroyed()` 防护），老用户已下载歌曲点播一次即永久离线可用；
     - `App.tsx` 的 `onOpenDownload` 优先按路径复用 `localTracks` 对应曲目（按 Codex 审查意见仅 Windows 盘符/UNC 路径忽略大小写），未命中时亦保留 `originSource` / `originId` / `originSongmid`。
- **已实测通过（2026-12-28）**：
  - `desktop/`：`npm run typecheck` 通过、`npm run build`（Vite 1.51s）通过、`npm test` **73/73 全通过**（在 `desktop/test/desktop-main-hardening.test.mjs` 新增 2 组回归测试，覆盖下载保留来源与异步歌词回填、移除并发保护、历史已同步原地补齐、五级歌词解析、空缓存防污染与短标题/副标题匹配边界）；
  - **本机真实曲库副本实网 E2E 实测**：拷贝 `%APPDATA%\music-plus-desktop\music-plus.json` 至临时目录实测，《二十二 - 陶喆》自动补齐 `originSource: wy / originId: 150565` 并拉取 `1365` 字真实歌词，《影子 - 唐艾萱》自动补齐 `wy / 294529` 并拉取 `923` 字真实歌词，纯本地无来源曲目《晴天 - 周杰伦》跨平台兜底拉取 `1466` 字真实歌词；
  - **本机同步更新**：执行 `cd desktop && npm run pack:win` 更新本机桌面快捷方式指向的最新 `desktop/release/win-unpacked/Auralis.exe`，更新前后 `%APPDATA%\music-plus-desktop\music-plus.json` SHA-256 均为 `0A299D169F70D1E376A79FF2898D7A6DFEB72BB24A8308EB855DE0D309E4B804`（用户数据零损）。

### 29. Windows 桌面端 `The element has no supported sources.` 连续刷屏专项排查与修复（Antigravity + Codex，2026-12-28）
- **根因定位（Antigravity + Codex CLI 只读联合排查与 Electron 真机验证）**：
  1. `desktop/src/main/audioProxy.ts` 的 `prefetchAndVerify` 仅过滤 `text/html` 与 `application/json`，未对音频魔数与 Chromium 不支持的格式做校验（Electron 33 实测 `canPlayType('audio/x-ms-wma') === ""`、`canPlayType('audio/x-flac') === ""`，且网易云 CDN 对 FLAC 响应 `audio/mpeg`）；同时当预热缓存命中但上游未提供 `Content-Length`（`totalSize === 0`）且浏览器带 `Range` 请求时，会返回缺失 `Content-Range` 的非法 `206`；本地文件代理也未拦截 0 字节文件；
  2. `desktop/src/main/musicService.ts` 的 15 分钟 `jie_xi_huan_cun` 无法在播放报 `NotSupportedError` 后失效并排除刚失败的 `rawUrl`，导致后续重播持续命中坏链接；
  3. `desktop/src/renderer/ui/App.tsx` 存在多处播放死锁与体验缺口：`tong_yi_lai_yuan` 未检查 `audio.error` / `networkState` / `readyState` 导致报错后同 URL 跳过 `load()` 死锁；`onError` 未解绑槽位且 `qie_huan_bo_fang` 未检查 `<audio>` 健康态导致每次点击播放/按空格都对坏节点直接调 `play()`；备槽秒切与主播放遇 `NotSupportedError` 时无自动重解换源恢复；`VinylDisc` 与 `ImmersivePlayer` 封面键盘空格事件未 `stopPropagation()` 易误冒泡触发全局播放；报错原样输出英文且 Toast 未短时去重，导致连弹多条 `The element has no supported sources.`。
- **核心修复（Antigravity 编码与真机验证 + Codex CLI `read-only` diff 审查闭环）**：
  1. **音频代理加固（`desktop/src/main/audioProxy.ts`、`desktop/src/main/ipc.ts`）**：
     - 新增音频魔数检测 `jian_ce_yin_pin_mo_shu`，拦截伪装 HTML/XML/JSON、加密音频（NCM/KGM/VPR）、WMA/ASF、APE、图片/文档及无法识别的 `application/octet-stream` 流，并按真实魔数规范化 `Content-Type`（如 `fLaC` → `audio/flac`）；
     - 修复 `totalSize === 0` 场景杜绝输出无 `Content-Range` 的 `206`；按 Codex 审查 P1 意见，为跨预热边界续流增加 `zui_da_xie_ru_zi_jie_shu` 字节截断，防止上游忽略 `Range` 返回 `200` 时响应体溢出 `Content-Length`；
     - 本地音频拦截 0 字节损坏文件并移除 Chromium 不支持的 `.wma`；新增 `evictPreroll(rawUrl)`。
  2. **坏缓存淘汰、失败地址排除与代次隔离（`desktop/src/main/musicService.ts`、`desktop/src/shared/ipcTypes.ts`、`desktop/src/main/ipc.ts`）**：
     - `music:resolve` 扩展向后兼容可选参数 `excludeUrls?: string[]`，强刷时淘汰解析缓存与对应预热缓存并在音源/音质遍历中跳过已失败直链；
     - 按 Codex 审查 P2 意见引入 `jie_xi_dai_ci_biao` 请求代次校验，防止强刷期间旧的在途解析任务晚归回填覆盖新缓存。
  3. **渲染层防死锁、自动重解恢复与交互防误触（`desktop/src/renderer/ui/{App,playbackSlotGuard,utils,immersive/VinylDisc,immersive/ImmersivePlayer}.ts(x)`）**：
     - 新增 `canReuseAudioSource` 与 `canResumeAudioElement` 守卫，彻底根治同源跳过 `load()` 死锁、暂停恢复死锁与未就绪 `seek` 异常；`onError` 立即解绑并在起播自动恢复窗口内抑制假报警；
     - 备槽秒切或主播放遇到 `NotSupportedError` 时，对在线曲目自动带 `excludeUrls` 强刷重解 1 次；单曲循环补齐错误自愈；
     - 新增 `isUnsupportedMediaError` / `isAbortPlaybackError` / `formatPlaybackError` 中文化转译并对 Toast 同类同文案去重；`VinylDisc` 与 `ImmersivePlayer` 封面 `onKeyDown` 补齐 `stopPropagation()` 防空格冒泡。
- **已实测通过（2026-12-28）**：
  - 桌面端（`desktop/`）：`npm run typecheck` 通过、`npm run build`（Vite 1.77s）通过、`npm test` **79/79 全通过**（新增 6 项回归测试覆盖魔数校验/MIME 纠偏/防非法 206/上游返 200 续流截断/`excludeUrls` 降级切换/强刷代次隔离/同源与恢复守卫/错误转译）；
  - 根目录（Android TS）与同步服务（`server/`）：根目录 `npm run typecheck`、`npm run lint`（0 错 0 警）、`npm test` **332/332 全通过**；`server/` `npm run build` 与 `npm test` **6/6 全通过**；
  - **真实 Electron 33 播放验证**：在 Electron 真实 `<audio>` 实测 chunked 未知总长 `audio/mpeg` 伪标 FLAC 经代理纠偏为 `audio/flac` 正常播放，且本机《二十二.flac》《影子.mp3》全部 `ok: true`；
  - **本机同步更新**：执行 `cd desktop && npm run pack:win` 同步更新本机桌面快捷方式 `Auralis 星聆.lnk` 指向的 `desktop/release/win-unpacked/Auralis.exe`，更新前后 `%APPDATA%\music-plus-desktop\music-plus.json` SHA-256 均为 `EDCC16CEB4190F453CE6C9E2520BD08D38FFE6456838F54136E4D6F8E7CECDB9`（用户数据零损）。


### 30. 全仓 Bug 联合审查修复与四项实用功能完善（Antigravity + Codex，2026-12-28）
- **协同方式**：Antigravity 与独立 Codex CLI（`codex` MCP + `codex-b exec`，激活配置 `WawAPI - CLI`）全流程协作——先由三路并行只读审查与源码交叉复核锁定 11 项高置信度真实 Bug 与 4 项功能缺口；随后 Antigravity 落地后端/共享层/Android 端与桌面端基础层改动，Codex CLI 以双路零冲突并行完成桌面端主进程 5 文件与渲染层 5 文件编码，Antigravity 逐行审查 diff 补齐边界与全套回归测试，最后经 Codex CLI 只读全量 diff 审查捕获并闭环 Android 端快照回写期间外部删歌单事件保护 P1。
- **核心修复与新增功能（24 个文件）**：
  1. **云同步后端与共享同步协议加固（`server/src/{app,db}.ts`、`shared/sync/{types,merge}.ts`）**：
     - 将 `PUT /api/sync/snapshot` 版本冲突校验移入 `BEGIN IMMEDIATE` 事务内实现严格乐观锁；`POST /api/auth/refresh` 改为事务内条件 `UPDATE ... WHERE revoked_at IS NULL AND expires_at > ?` 原子轮换并顺带清理过期/旧吊销令牌；SQLite 开启 `WAL`、`busy_timeout = 5000`、用户名/邮箱 `COLLATE NOCASE` 唯一索引与令牌索引；补齐密码 256 字符上限防 `scryptSync` DoS、邮箱格式校验与 `SQLITE_BUSY` 映射 503；
     - 修复 `shared/sync/merge.ts` 中 `he_bing_tui_jian_fan_kui` 先展开对象覆盖本地同键导致的 3 处合并死逻辑，确保 `dislikedArtists` 权重、`skippedTracks` 计数与 `recentImpressions` 正确合并；
     - 在 `PlaylistsDomainData` 与 `mergePlaylists` 中新增向后兼容的 `deletedPlaylistIds` 删除时间戳墓碑（Tombstone）机制，根治跨端删除自建歌单后云同步“删了又复活”，并支持以更新时间戳重建复活。
  2. **Android 端同步与切歌竞态修复（`src/core/accountSync.ts`、`src/core/player/player.ts`）**：
     - `accountSync.ts` 改为持久化分域真实 `domainUpdatedAt`（不再在读取快照时刷新为当前时间，彻底修复云端设置无法下发到 Android）、记录并同步 `deletedPlaylistIds` 墓碑、同步返回回写前对期间变动域二次合并；按 Codex 最终审查 P1 意见，在 `applyMergedSnapshot` 异步回写期间仅抑制内部回写事件，对用户主动歌单操作（如 `list_remove`/`list_create`）照常记录墓碑并在回写后自动补调度同步；
     - `player.ts` 引入单调递增切歌操作序号 `qie_ge_cao_zuo_xu_hao`，在 `playNext`/`playPrev` 异步 `filterList` 返回后拦截已被新操作取代的旧切歌。
  3. **Windows 桌面端安全、可靠性与四项功能完善（`desktop/src/{shared/ipcTypes,preload/index,main/{storage,userApiSandbox,cache,audioProxy,downloadService,accountSync,musicService,ipc,index},renderer/ui/{App,pages/LibraryPage,pages/SettingsPage,immersive/ImmersivePlayer,immersive/PlayerSettingsDrawer}}.ts(x)`）**：
     - 修复 `storage.ts` `patch()` 传入 `undefined` 与 `ipc.ts` 备份导入缺少结构校验导致状态覆写损坏；修复 `userApiSandbox.ts` `requestFromSandbox` 改用手动逐跳重定向校验（上限 5 跳、每跳校验 SSRF、跨源剥离敏感头）；修复 `ipc.ts` `api:toggle` 在旧配置 `builtinApiEnabled === false` 下启用单个内置源误解锁其余内置源；修复 `accountSync.ts` 同步期间（含 409 重试路径）保护本地新增改动不被旧合并覆盖；修复 `App.tsx` 自定义歌词复合键 `${source}:${id}` 防跨平台 ID 碰撞（兼容旧键）与随机模式队列外排除当前曲目；补齐 `ipc.ts` 与 `index.ts` 全链路窗口 `isDestroyed()` 防护；
     - **下载管理闭环**：下载写入 `.part` 临时文件待 `finish && close` 后原子 `renameSync`、主进程退出 `abortAllSync()` 自动取消并清理残损 `.part`、`LibraryPage` 支持失败/已取消任务一键「重试下载」；
     - **缓存占用查看与一键清理**：`AudioProxy` / `SWRCache` / `MusicService` 暴露缓存统计与磁盘清理，设置页展示封面与接口缓存占用并支持一键清理；
     - **沉浸页自定义歌词导出 `.lrc`**：`PlayerSettingsDrawer` 歌词编辑器新增「导出 .lrc」按钮并对接 `dialog:exportLyric`。
- **已实测通过（2026-12-28）**：
  - 云同步后端（`server/`）：`npm run build` 通过、`npm test` **9/9 全通过**（新增 3 项回归覆盖反馈合并、歌单墓碑/复活、并发原子刷新、并发原子 PUT、大小写唯一性与密码长度拦截）；
  - Windows 桌面端（`desktop/`）：`npm run typecheck` 通过、`npm run build`（Vite 1.51s）通过、`npm test` **84/84 全通过**（新增 5 项回归覆盖备份缺省字段兜底、302 私网重定向 SSRF、`.part` 原子改名+失败重试+退出清理、同步期防本地覆盖+墓碑传播、缓存统计与一键清理）；
  - 根目录（Android TS）：`npm run typecheck` 通过、`npm run lint`（0 错 0 警）通过、`npm test` **334/334 全通过**（新增 2 项回归覆盖分域真实时间戳、删歌单墓碑与回写期用户删歌单防丢）；
  - **本机同步更新**：执行 `cd desktop && npm run pack:win` 成功更新本机 `desktop/release/win-unpacked/Auralis.exe`，更新前后 `%APPDATA%\music-plus-desktop\music-plus.json` SHA-256 均为 `EDCC16CEB4190F453CE6C9E2520BD08D38FFE6456838F54136E4D6F8E7CECDB9`（用户数据零损）。
- **未验证项**：Android 端本次修改尚未重新打包 Debug/Release APK 在真机/模拟器中实机点测；桌面端新增「重试下载」「清理缓存」「导出 .lrc」按钮尚未在图形界面人工点测。

### 31. `v2.0.4` 同步 GitHub 与双端发布（Antigravity，2026-12-28）
- **版本升级**：根目录 `package.json` 升级至 `2.0.4`（`versionCode: 18`），`desktop/package.json` 同步升级至 `2.0.4`，并更新 `package-lock.json`、`desktop/package-lock.json`、`publish/release-notes.md` 与 `publish/version.json`。
- **本地校验与桌面端构建**：根目录 `npm run typecheck`、`npm run lint`、`npm test` 全通过；桌面端 `npm run typecheck`、`npm test`（84/84）全通过，`npm run dist:win` 成功构建 `desktop/release/Auralis-2.0.4-x64.exe` 与 `desktop/release/Auralis-2.0.4-portable.exe`，`npm run pack:win` 同步更新本机 `desktop/release/win-unpacked/Auralis.exe`。
- **发布流程**：推送 `main` 与 `v2.0.4` 标签触发 GitHub Actions `Android release` 构建 5 架构正式签名 APK 与 `SHA256SUMS.txt`，随后上传 Windows 安装包至 `v2.0.4` Release。

### 32. 双端歌曲加载与播放速度极致优化（Antigravity + Codex，2026-12-30）
- **协同方式**：Antigravity 与 Codex CLI（`codex-b exec`）双路协作——前期由双路只读 Codex CLI 深度审计桌面端与 Android 端全链路播放瓶颈并完成实网基线测速；随后 Codex Worker B 完成 Android 原生 `PlaybackCache.java` / `dependencies-patch.js` / 双 QuickJS 池基础实现，Antigravity 完成桌面端全栈（主进程加速引擎 + 渲染层分级调度与双槽）及 Android JS 播放核心改造；最后经独立红队全量 diff 审查捕获并一次性闭环全部 3 项 P0、10 项 P1 与多项 P2 边界缺陷。
- **核心架构升级（45 个修改文件 + 5 个新增文件）**：
  1. **Windows 桌面端主进程加速引擎（`desktop/src/main/{sourceHealth,audioDiskCache,audioProxy,userApiSandbox,musicService,downloadService,ipc,index}.ts`）**：
     - **动态健康测速与自适应阶梯竞速（`sourceHealth.ts`、`musicService.ts`、`userApiSandbox.ts`）**：按 `(apiId, platform)` 维护 EWMA 延迟与健康画像（含防抖持久化与时间衰减），自动识别慢源并动态切快源；自适应阶梯竞速（健康 `300ms` / 偏慢 `150ms` / 故障 `0ms` 双发）并通过 `AsyncLocalStorage` + `AbortSignal` 真实中断败者底层 `fetch`（败者不记失败冷却，仅温和记录慢源观测耗时 `recordSlowLoss`）；增量跨平台换源取消 `Promise.all` 最慢搜索屏障，单平台返回即进并发解析队列；
     - **流式首包校验 + 单连接共享流 + L2 512 MB 音频磁盘缓存（`audioProxy.ts`、`audioDiskCache.ts`、`ipc.ts`、`index.ts`）**：前台热播改为读满 `24 KiB` 首包完成音频魔数校验即放行，底层同一条上游流持续为 `<audio>` 实时接力（零重连、单连接、含订阅者异常隔离与背压）并同步 `.part` 原子提交至默认上限 **512 MB** 的受控 L2 磁盘缓存（两层 key 严格隔离音质防 `128k` 污染 `320k`/`flac`，支持设置页统计与一键清理）；补齐响应体读取空闲超时 `readIdleTimeoutMs`（修复 Web Streams `cancel()` 早于 `reject` 掩盖超时隐患）、206 `Content-Range` 起点校验、截断流保护，并修复后缀 Range `bytes=-4096` 误报 `416` Bug；`downloadService.ts` 显式传 `skipDiskCache: true` 保证下载安全校验不变。
  2. **Windows 桌面渲染层分级预热与双槽秒切（`desktop/src/renderer/ui/{prefetchScheduler,playbackSlotGuard,App}.ts(x)` 及列表/页面组件）**：
     - 新增 `PrefetchScheduler`（`high > normal > low` 分级排队，返回 `null` 仅短冷却 8s，前台点播抢占取消低优任务，支持首屏停留 350ms 轻预热前 3 首、`onPointerDown` 高优抢跑、`hover` 普通预热）；
     - 备槽预热提前至 `500ms` 并追踪真实 `onCanPlay` 就绪态，锁定随机模式下一曲消除预热失配，切源/停用/清缓存同步释放备槽音频句柄；设置页新增音频磁盘缓存容量与曲数展示及清理。
  3. **Android 原生层深度升级（`android/player-patches/PlaybackCache.java`、`dependencies-patch.js`、`android/app/src/main/java/cn/toside/music/mobile/userApi/*.java`）**：
     - 通过幂等 `dependencies-patch.js` 注入 `PlaybackCache.java`（复用 `LocalPlayback` 唯一 `SimpleCache`、带硬字节预算与取消的 `BoundedDataSource` + `CacheWriter` 真实预下载、后台异步 `getCacheStatus` 含 40KB 有效门槛、`removeCache`、`cancelPrefetch`）、原生原子切歌 `beginSwitch` / `playTrackNow`（将 5~8 次 RN Bridge 往返压成 1 次并按 `generation` 丢弃过期切歌）、`Track.java` 稳定 `customCacheKey` 与 `cacheOnly` 只读模式、调优 HTTP 5s/6s 超时与 `DefaultLoadControl` rebuffer，并顺带修复 `ExoPlayback.onPlayerError` 无 `cause` 时的潜在 NPE；
     - 升级 `UserApiModule` / `JavaScriptThread` / `JsHandler` / `QuickJS` 支持多运行时热备池（`default` + `standby`，最多 3 实例）、`onLooperPrepared` 无锁非阻塞线程启动与 `quitSafely()` 安全销毁，消除同步桥接持锁卡死 JS 线程风险。
  4. **Android JS 层缓存直播、双 QuickJS 热备竞速与零阻塞点播（`src/core/player/{player,urlResolver,sourceReliability,ttfs,utils}.ts`、`src/plugins/player/*.ts`、`src/core/init/{userApi/index,player/{index,preloadNextMusic}}.ts`、`src/components/OnlineList/listAction.ts`、`src/event/listEvent.ts`、`src/utils/{data,listManage,musicSdk/index}.ts(js)`、`src/core/music/{online,utils}.ts`）**：
     - 在线点播 `handlePlay` 命中默认列表零写盘秒播，未命中先内存插入立播再串行异步落盘与广播同步事件（无二次插入删歌复活隐患）；`filterMusicList` 降至 $O(N+M)$；URL 缓存与缓存索引全面按 `apiId + quality` 隔离并加 15 分钟 TTL；
     - `setMusicUrl` 先查 `SimpleCache` 缓存状态，`fullyCached` 走 `cacheOnly: true` 零联网秒播（强刷自动调 `removeCache` 清理坏缓存防死循环），触摸抢跑 `prefetchMusicUrl`（256 KiB）与 1.5s 下一曲预载 `preloadNextMusic`（384 KiB）真实写入 `SimpleCache`；
     - `urlResolver.ts` 移除冷启动 1s 阻塞、接入双 QuickJS 热备阶梯竞速与流式增量跨平台换源 `findMusicIncremental`。
- **已实测通过（2026-12-30）**：
  - **Windows 桌面端（`desktop/`）**：`npm run typecheck` 通过、`npm run build`（Vite 1.70s）通过、`npm test` **89/89 全通过**（含新增 `desktop-speed-engine.test.mjs` 5 大专项用例）；
  - **Windows 实网基准对比**：优化前默认 `fish` 源冷点击普遍 `4000~5000ms+` 超时；优化后实网 3 首连续冷点播降至 **`547~622ms`**（其中第 2~3 首阶梯延迟经 `recordSlowLoss` 自动从 300ms 降至 150ms），整首 10MB 单连接共享流自动原子入盘；清空内存缓存模拟重启后的 **L2 磁盘缓存命中仅 `0.34~0.68ms`**（首 32KB 读取 `1.98~6.98ms`，较 5000ms 基线提速 **> 600x~2000x**）；预热命中 **`resolve=0.02ms` + 首 32KB `1.31ms`**；
  - **本机桌面版同步更新**：执行 `cd desktop && npm run pack:win` 原位更新本机 `desktop/release/win-unpacked/Auralis.exe`（`188,784,128` 字节，2026-12-30 19:29），更新前后 `%APPDATA%\music-plus-desktop\music-plus.json` SHA-256 均为 `1CD899C6647DA9727C5308F95615B340DE32DA9B24BAB5ED77F892F49F0C5071`（用户数据零损）；
  - **根目录与 Android 原生**：`node dependencies-patch.js` 连续运行两次幂等零报错；根目录 `npm run typecheck`、`npm run lint`（0 错 0 警）、`npm test` **339/339 全通过**（扩充 5 项新引擎回归测试）；`cd android && .\gradlew.bat :app:compileDebugJavaWithJavac :app:testDebugUnitTest` **BUILD SUCCESSFUL**；`node tools/build-android-debug.cjs --architectures x86_64` 成功构建 Standalone Debug APK（`build/apk/music-plus-v2.0.4-debug-universal.apk`）；
  - **Android Studio 模拟器（`emulator-5554`）实机点播验证**：安装启动零崩溃，logcat 实证双 QuickJS 线程（Thread 80 `default` + Thread 90 `standby`）1.4s 内双初始化成功、`Cache Size = 262144`；实机点击热歌榜歌曲抓取真实端到端出声 `[TTFS]`：首次冷点播 **`1049ms`**（`url=697ms, native=352ms`），陌生切歌 **`688ms`**（`url=411ms, native=277ms`），缓存命中回点 **`195ms / 222ms / 337ms`**（`cacheCheck=24~43ms, url=25~47ms, native=170~290ms, cache=disk_partial`），全程进程存活零报错。
- **未验证项**：
  - 本轮 Android 模拟器短时实测每首播放约 3~10 秒（已实证 `disk_partial` 195~337ms 秒播），尚未连续播完整首 3~5 分钟歌曲后再跨重启实机点测 `disk_full`（`cacheOnly: true`）分支（该分支已通过 `tools/test-playback-speed.cjs` 单元测试验证）；
  - Windows 桌面端 GUI 窗口内人工点击验证（设置页音频缓存展示与清理按钮、双槽无缝切换体感）留待用户直接启动桌面快捷方式体验；
  - 本次改动未推送远程亦未发布新 GitHub Release，仅在本地完成规范提交留痕。

### 33. `v2.0.5` 推送与双端发版（Antigravity，2026-12-30）
- **版本升级**：根目录 `package.json` 升级至 `2.0.5`（`versionCode: 19`），`desktop/package.json` 同步升级至 `2.0.5`，并更新 `package-lock.json`、`desktop/package-lock.json`、`publish/version.json` 与 `publish/release-notes.md`。
- **发布流程**：构建 Windows 安装包 `Auralis-2.0.5-x64.exe`、`Auralis-2.0.5-portable.exe` 并同步更新本机 `desktop/release/win-unpacked/Auralis.exe`，校验用户配置 `%APPDATA%\music-plus-desktop\music-plus.json` SHA-256 零损后，推送 `main` 与 `v2.0.5` 标签触发 GitHub Actions `Android release` 构建 5 架构正式签名 APK 与 `SHA256SUMS.txt`，随后上传 Windows 安装包至 `v2.0.5` Release。


### 34. Android 手机端经常无法点击、无法滑动现象专项根治（Antigravity + Codex，2026-12-30）
- **协同方式**：Antigravity + Codex CLI（`codex-b exec`，激活配置 `WawAPI - CLI`，未触碰桌面端 `~/.codex`）全流程协作——前期由 Codex 双路只读审计 RN 层与 Android 原生层、Antigravity 在 `emulator-5554` 实机复现「双击底栏封面视觉停留在主页但顶层叠透明 `PlayDetail` 拦死全屏触摸」并定位 7 类根因；编码阶段三路零冲突并行（Antigravity 实施模块 A RN 层 29 文件，Codex Worker B 实施模块 B Android 原生 7 文件，Codex Worker C 实施模块 C `dependencies-patch.js` 与 `PlaybackCache.java`）；随后 Antigravity 逐行审查全部 diff、编写回归测试并经 Codex 只读终审再捕 3 项 P1 全部闭环修复，最终在 `emulator-5554` 完成全链路实机验收。仅修改 Android 端（零改动 `desktop/`、`server/`、`shared/`，零新增依赖）。
- **核心修复（38 个修改文件 + 2 个新增测试文件）**：
  1. **RNN 透明页卡死、叠栈与弹窗/浮层死锁（`src/navigation/{navigation,utils,event,components/VersionModal}.ts(x)`、`src/core/{sync,version}.ts`、`src/screens/PlayDetail/{index,Vertical/VinylPlayer,components/PlayerMoreSheet,components/ArtistPicker}.tsx`、`src/screens/SonglistDetail/{Header,ActionBar}.tsx`、`src/components/common/{Modal,LoadingMask,WallpaperBackground}.tsx`、`src/components/SearchTipList/index.tsx`、`src/screens/Home/Views/Mylist/MusicList/ListMusicSearch.tsx`）**：
     - 移除 `pushPlayDetailScreen` 与 `pushSonglistDetailScreen` 高危 `sharedElementTransitions` / `elementTransitions`（规避 RNN 7.39.2 `ExistingViewFinder.kt` 无超时 `doOnPreDraw` 死循环导致 `alpha=0f` 隐形顶层拦截全屏触摸）；新增带 450ms 双击冷却与 2500ms 在途超时的防重入锁、防 `playDetail` 叠栈、`pop` 并发去重（1500ms 超时兜底），并在 `pushHomeScreen` 重建根栈及 `PlayDetail` 卸载时清空残留 `componentIds`；
     - `PlayerMoreSheet` 与 `ArtistPicker` 修复关闭动画被中断时 `if (!finished) return` 导致全屏透明 `<Modal>` 永久锁死（先 `stopAnimation` + 超时兜底 + 回调无条件复位 + 关闭期屏蔽拖拽 + 页面消失复位）；
     - `Modal`、`LoadingMask`、`SearchTipList`、`ListMusicSearch` 修复快速开合闭包竞态、动画回调 `{ finished }` 解构误判、隐藏期继续拦截触摸（改为 `pointerEvents="none"`）与旧异步搜索复活遮罩；`WallpaperBackground` 视频层补齐 `pointerEvents="none"`；
     - `SyncModeModal` 预分配固定 Overlay ID 并处理 `showOverlay` 失败/挂载前取消/Activity 重建（联动 `onModalDismissed` 监听 `registerAppLaunchedListener`）绝不残留遮罩或挂死握手；`VersionModal` 接入 `BackHandler` 拦截硬件返回键关闭弹窗。
  2. **PagerView 嵌套手势与 `homePagerIdle` 拦截修复（`dependencies-patch.js`、`src/screens/Home/{Vertical,Horizontal}/Main.tsx`、`src/components/OnlineList/{List,ListItem}.tsx`、`src/screens/Home/Views/Mylist/MusicList/{List,ListItem}.tsx`）**：
     - 在 `dependencies-patch.js` 为 `react-native-pager-view` 6.7.1 增加幂等原生补丁：修复 `NestedScrollableHost.kt` 误发/重复发 `notifyNativeGestureStarted` 取消列表点击且缺少 `ACTION_CANCEL`/卸载收尾配对问题，增加基于 `activePointerId` 单指跟踪与 `ACTION_POINTER_UP` 换指重置的多层横向子滚动协调（首页横向推荐栏与外层 `PagerView` 互不抢死，到头无缝交棒）；修复 `PagerViewViewManagerImpl.kt` / `PagerViewViewManager.kt` `removeAllViews()` 永久清空 `isUserInputEnabled`；
     - `Home/Vertical/Main.tsx` 与 `Horizontal/Main.tsx` 增加挂载/卸载复位、`onPageSelected` 复位与 `settling` 850ms / `dragging` 2500ms 超时兜底，横屏列表跳过 `homePagerIdle` 检查；列表 `onPressIn` 预取改为 90ms 延时并在 `onPressOut`/卸载取消避免滑动误触发。
  3. **Compose 播放页手势、桌面歌词与主线程卡顿消除（`android/app/src/main/java/cn/toside/music/mobile/vinyl/{ImmersiveLyricStage,PlaybackProgress,ImmersivePlaybackDock,PlayerScreen,CosmicStarfieldRenderer}.kt`、`android/app/src/main/java/cn/toside/music/mobile/lyric/{Lyric,LyricView}.java`、`android/player-patches/PlaybackCache.java`、`src/config/defaultSetting.ts`、`src/screens/Home/Views/{Report/index,Mylist/Library}.tsx`、`src/plugins/player/hook.ts`、`src/components/player/Progress.tsx`、`src/store/player/action.ts`）**：
     - `ImmersiveLyricStage.kt` 抽出 `shouldStartLyricBrowse` / `shouldConsumeLyricDrag`：歌词视口空白/行间上下滑动（`|dy| >= |dx| * 1.15`）可直接流畅进入浏览模式，不能浏览且动效关闭时不消费 MOVE；
     - `PlaybackProgress.kt` 无曲目时不注册触摸监听，并通过 `ImmersivePlaybackDock` / `PlayerScreen` 在横屏拖动进度条期间暂停 3s 自动隐藏倒计时；
     - `CosmicStarfieldRenderer.kt` 移除 UI 线程 `join(350)` 同步阻塞，改由 `CosmicGlThread` 在 EGL 销毁后安全释放移交的 `SurfaceTexture`；
     - `LyricView.java` 与 `defaultSetting.ts` 桌面歌词默认锁定（`isLock = true`）防默认大面积拦截触摸，`Lyric.java` 解决重复显示 Promise 悬挂与异常残留窗口；
     - `PlaybackCache.java` 拆分独立 `queryExecutor` 异步化 `isCachedAsync` / `getCacheStatusAsync`，`shutdown()` 改为 `shutdownNow()` + 400ms 限时退出并取消未执行 `CacheMutation` Promise；
     - 消除后台广播与定时器卡顿：`PlayerMoreSheet` 仅可见时订阅听歌统计、`Report` 仅前台静默刷新不清空滚动、`Library` 3s 轮询仅在 `nav_love` 且存在活跃下载时运行、`useBufferProgress` 修复异步卸载定时器泄漏、`Progress.tsx` 补齐 `onPanResponderTerminate`、`player/action.ts` 修复 `playPlayedListChanged` / `playTempPlayListChanged` 错将数组展开成对象。
- **已实测通过（2026-12-30）**：
  - `node dependencies-patch.js` 连续运行两次幂等退出 0（含从 `react-native-pager-view` 6.7.1 原版 `NestedScrollableHost.kt` 干净打补丁验证）；
  - `npm run typecheck` 通过、`npm run lint`（全仓 0 错 0 警）通过、`npm test` **347/347 全通过**（含新增 `tools/test-mobile-touch-stability.cjs` 8 项回归测试）；
  - Android 编译与单测：`cd android && .\gradlew.bat :react-native-pager-view:compileDebugKotlin :app:compileDebugJavaWithJavac :app:testDebugUnitTest` **BUILD SUCCESSFUL**，**18 suites / 77 tests 全部通过**（含新增 `LyricGesturePolicyTest.kt`）；
  - Standalone Debug APK 构建与 `emulator-5554`（`io.github.musicplus.player` v2.0.5）实机验收：
    1. 快速双击底栏封面（80ms 间隔）直达可见 `PlayDetail`（彻底消除透明假死），按 1 次返回即回主页（零叠栈），返页后竖向滚动正常；
    2. 首页横向推荐歌曲栏横滑丝滑翻列且不被外层 `PagerView` 抢页；`Library` 横向栏到头后自动交棒切至 `Reports`；`Settings <-> Library`、`Playlists -> Charts` 外层横滑切页流畅；
    3. `PlayDetail` 全屏歌词左侧留白（`x=120`）上下滑动顺滑进入歌词浏览模式并浮现时间定位播放条；`PlayerMoreSheet` 快速双击遮罩关闭后可再次打开，拖动手柄（`y=737 -> 1750`）顺利关闭并释放底层交互；
    4. 快速双击歌单卡片秒开 `SonglistDetail`（不再受共享元素卡死），按 1 次返回直达 `Playlists`；全流程 `logcat` 零 FATAL、零 Crash、零 ANR、零未捕获 JS 异常。
- **未验证项**：
  - 实体手机不同厂商 ROM（如 MIUI/HarmonyOS/ColorOS 系统手势边缘、物理多指换指压力场景、横屏旋转播放页拖动进度条 3 秒自动隐藏）与桌面歌词悬浮窗权限解锁拖拽未在实体真机上人工实测；
  - 本次改动仅在本地提交留痕并安装测试于 `emulator-5554`，尚未推送远程或发布新 GitHub Release。

### 35. `v2.0.6` 推送与双端发版（Antigravity，2026-12-30）
- **版本升级**：根目录 `package.json` 升级至 `2.0.6`（`versionCode: 20`），`desktop/package.json` 同步升级至 `2.0.6`，并更新 `package-lock.json`、`desktop/package-lock.json`、`publish/version.json` 与 `publish/release-notes.md`。本轮功能变更仅涉及 Android 触控与防卡死修复（`f5fb584b`），Windows 桌面端零代码变更、仅同步版本号。
- **构建与校验**：根目录 `npm run typecheck`、`npm run lint`、`npm test`（347/347）全通过；构建 `desktop/release/Auralis-2.0.6-x64.exe`、`Auralis-2.0.6-portable.exe` 并同步更新本机 `desktop/release/win-unpacked/Auralis.exe`，`%APPDATA%\music-plus-desktop\music-plus.json` SHA-256 保持 `1CD899C6647DA9727C5308F95615B340DE32DA9B24BAB5ED77F892F49F0C5071` 零损。
- **发布流程**：推送 `main` 与 `v2.0.6` 标签触发 GitHub Actions `Android release` 构建 5 架构正式签名 APK 与 `SHA256SUMS.txt`，随后上传 Windows 安装包至 `v2.0.6` Release。

### 36. Android 加载推荐歌曲卡死与点击严重延迟根治（Antigravity + Codex，2026-12-30）
- **问题复现与双边根因定位**：
  - 协同方式：Antigravity 与独立 Codex CLI（`codex-b exec`，激活配置 `WawAPI - CLI`，未触碰桌面端 `~/.codex`）全程协作——Codex 执行只读热点审计、Antigravity 在 `emulator-5554` 复现旧包加载推荐时 JS 线程卡死 **12.0s**（首屏瞬间并发 56+ 请求且抛出 `AES.java:32` 异常）、下拉刷新期间点击 `Charts` 延迟 **3.26s** / `Settings` 延迟 **4.95s**；并在第一轮修复后的实机视频帧复测中，通过 `screenrecord` + `dumpsys gfxinfo` + `top -H` 进一步抓出 3 个深层原生/渲染阻塞源，完成二次加固与两轮 Codex 只读红队终审闭环。
  - **六大核心根因**：
    1. **共享推荐引擎在 Android Hermes 上同步 CPU 卡死**：`shared/recommendation/{features,rank,rerank,playlists,fm,reasons,profile}.ts` 在 350 候选选 20 首时触发 **690,268 次 ICU 热调用**（340,654 次 `normalize('NFKC')` + 340,654 次 `toLocaleLowerCase()`），V8 耗时 `866.8ms`（`rerank` 占 `808ms`），Hermes 上放大至数秒~十余秒同步冻结 JS 线程；
    2. **网易云 SDK 同步跨桥加密 + 随机密钥长度异常 + 巨型 JSON**：`wy/utils/crypto.js` 同步调用 `aesEncryptSync` / `rsaEncryptSync` 阻塞 JS 线程，`Math.random()` 生成随机密钥偶发不足 16 字节触发 `AES.java` 异常，`songList.getListDetail` 推荐召回未限条数默认拉 1000 首，`recommendation.ts` 对网易云榜单误传无效 ID `'1'` 触发 6 次无效重试；
    3. **Android 原生 `CryptoModule.java` 单线程堵塞**：异步 `@ReactMethod`（`aesEncrypt`/`rsaEncrypt` 等）仍在 RN 唯一串行线程 `mqt_native_modules` 上同步执行（实测占 39% CPU），连带堵死同线程上的 `UIManager` 切页与 `NetworkingModule`；
    4. **首页超大原图封面撑爆 GPU 纹理与主线程**：`Image.tsx` 加载网易云 `2000~3000px` 原图且未开启 Fresco 下采样，19 张小图吃掉 **`137.34 MB`** GPU 纹理、触发 359 次慢贴图上传、`RenderThread 81%`、连续 `Davey! 1.3s~2.1s` 与 `1.47s` ART GC 停顿；
    5. **`ListeningHome.tsx` 多轮冷启动风暴、暴力重建与整页重渲染**：`recent`/`feedback`/`favorites` 分散返回引发多轮全网推荐重跑；每次刷新通过 `key={`song-recommendations-${refreshKey}`}` 暴力销毁重建整条 20 首推荐栏且未虚拟化；顶层订阅播放态导致切歌/播放更新重渲染整页；点「不感兴趣」因依赖 `feedback.updatedAt` 触发整页重新拉推荐；
    6. **搜索综合排序冗余计算**：`src/core/search/combined.ts` `sortSearchItems` 在比较器内反复计算分位与归一化相关性。
- **核心修复（21 个修改文件 + 1 个新增测试文件）**：
  1. **共享推荐引擎极致优化（`shared/recommendation/{features,rank,rerank,playlists,fm,reasons,profile,recall,index}.ts`）**：
     - `features.ts` 引入 38,914 个码点 0 偏差验证的 `xu_yao_nfkc` 白名单与标准 `.toLowerCase()`、带签名校验的 `WeakMap<CanonicalTrack, CachedTrackFeatures>` 缓存与零堆分配 Set Jaccard 相似度；
     - `rank.ts` 预构建 `ProfileRankIndex`（使用 `Object.keys` 防原型枚举）与预解析 `dislikeRules`；`rerank.ts` 引入 `PreparedRerankItem`、`picked` 标记、`Float64Array(8)` 滑窗 MMR 缓存与 `Math.trunc` 整数化 `minArtistGap`；
     - `recall.ts` 增加并发限流调度器 `bing_fa_zhi_xing`（歌单详情并发 2、搜索并发 4）；`index.ts` 在 `rank` 与 `rerank` 间插入 `setTimeout(0)` 宏任务让出，释放触摸事件；
  2. **网易云异步加密与体积控制、搜索排序优化（`src/utils/musicSdk/wy/{utils/crypto,utils/index,simi,musicDetail,songList,leaderboard}.js`、`src/core/music/recommendation.ts`、`src/core/search/combined.ts`）**：
     - 新增严格 16 字节 `generateAesKey16()` 与异步 `weapiAsync`/`linuxapiAsync`/`eapiAsync`、`weapiFetch`/`linuxapiFetch`（支持 `cancelHttp` 前置拦截）；`songList.getListDetail` 与 `leaderboard.getList` 支持可选第 4 参数限流（严格尊重调用方 `1..80` 上限）；`recommendation.ts` 新增 `getDefaultRecommendationChartId` 消除无效榜单 ID `'1'` 重试；`combined.ts` 预计算热度分位与归一化相关性；
  3. **Android 原生加密线程池、封面缩略下采样与首页虚拟化（`android/app/src/main/java/cn/toside/music/mobile/crypto/CryptoModule.java`、`src/components/common/Image.tsx`、`src/screens/Home/Views/Search/BlankView/ListeningHome.tsx`）**：
     - `CryptoModule.java` 引入有界后台线程池（2~4 守护线程、256 队列 + `CallerRunsPolicy`）并校验 `reactContext.hasActiveReactInstance()`，将 `promise.resolve` 移出计算 `try` 块，彻底解放 `mqt_native_modules`；
     - `Image.tsx` 新增 `optimizeImageUrl` 对明确小/中尺寸（`<= 240dp`）且无 query 的网易云图床自动拼接 `?param=${px}y${px}`，开启 `resizeMethod="resize"` 与 `fadeDuration={0}`，并随最终 URL 自动重置错误态；
     - `ListeningHome.tsx` 合并首屏 4 路本地读取为单次 `Promise.allSettled`（带版本代次防覆盖较新实时事件）、`InteractionManager.runAfterInteractions` 错峰启动推荐歌曲与推荐歌单（+220~260ms）、移除 `key` 暴力重建改为精准刷新回顶、横向推荐歌曲与歌单改用虚拟化 `FlatList`（带 `getItemLayout`）、抽出 `memo` 化 `PlayIndicatorIcon`/`RecommendedSongRow`/`FavoriteSongRow`/`RecommendedPlaylistCard` 隔离播放态订阅，并维护本地屏蔽集合过滤在途旧请求防止“不喜欢”曲目复活；
  4. **新增回归测试**：扩充 `tools/test-recommendation-engine.cjs`（NFKC 语义、350 候选性能与热调用上限、`minArtistGap` 小数回归），新增 `tools/test-mobile-loading-responsiveness.cjs`（8 项专项回归）。
- **已实测通过（2026-12-30）**：
  - **推荐引擎本地 V8 压测（350 候选选 20 首）**：总耗时 `866.8ms → 37.45ms`（`rerankMs: 808ms → 12.65ms`，**64x 提速**），`normalize('NFKC')` + `toLocaleLowerCase()` 热调用 `690,268 → 0`；
  - **根目录（Android TS）**：`npm run typecheck` 通过、`npm run lint`（0 错 0 警）通过、`npm test` **357/357 全通过**；
  - **桌面端（`desktop/`）与同步服务（`server/`）**：`desktop/` `npm run typecheck`、`npm run build`、`npm test` **89/89 全通过**，已执行 `npm run pack:win` 同步更新本机 `desktop/release/win-unpacked/Auralis.exe`，更新前后 `%APPDATA%\music-plus-desktop\music-plus.json` SHA-256 保持 `1CD899C6647DA9727C5308F95615B340DE32DA9B24BAB5ED77F892F49F0C5071` 零损；`server/` `npm run build`、`npm test` **9/9 全通过**；
  - **Android 原生与模拟器（`emulator-5554`）录屏逐帧对照验收**：
    - `cd android && .\gradlew.bat :app:testDebugUnitTest` **BUILD SUCCESSFUL**；构建终版 Standalone Debug APK（`build/apk/music-plus-v2.0.6-debug-universal.apk`）并覆盖安装至 `emulator-5554`；
    - 录屏 5 FPS 逐帧 + `dumpsys gfxinfo` + `top -H` + `logcat` 实测对比：
      1. 刷新推荐正忙期间点击 `Charts`：`3,260ms → ~100~300ms` 秒切；点击 `Settings`：`4,950ms → ~166~200ms` 秒切；
      2. GPU 封面纹理显存：`137.34 MB`（19 张）→ **`3.95 MB`**（22 张，下降 **97.1%**），常驻内存 `531 MB → 352 MB`；
      3. 刷新期 `99th percentile` 帧耗时：`1,350ms → 85ms`（**15.8x 改善**），`Davey! = 0`、`Choreographer Skipped = 0`、`AES.java` / Crash / JS 错误 = **`0`**；`top -H` 实证 `musicplus-crypto` 独立后台线程工作；
      4. 横向推荐 `FlatList` 翻页流畅，点击单曲「不感兴趣」**0 网络请求**瞬间移除。
- **未验证项**：
  - 实体安卓手机（弱网/低端 SoC 真机长时使用体感）尚未人工点测；
  - 本次仅在本地完成规范提交留痕与本机桌面版同步更新，未推送远程亦未发布新版本 Release。

### 37. `v2.0.7` 推送与双端发版（Antigravity，2026-12-31）
- **版本升级**：根目录 `package.json` 升级至 `2.0.7`（`versionCode: 21`），`desktop/package.json` 同步升级至 `2.0.7`，并更新 `package-lock.json`、`desktop/package-lock.json`、`publish/version.json` 与 `publish/release-notes.md`。
- **发布内容**：包含 `43193efa`（Android 加载推荐歌曲卡死与点击延迟根治，含共享推荐引擎 64x 重排提速、网易云异步加密与 16 字节密钥、`CryptoModule` 有界后台线程池、小封面缩略下采样、`ListeningHome` 虚拟化与错峰加载），Windows 桌面端同步内置共享推荐引擎与网易云 SDK 优化并同步更新本机 `desktop/release/win-unpacked/Auralis.exe`。
- **发布流程**：构建 `Auralis-2.0.7-x64.exe` 与 `Auralis-2.0.7-portable.exe`，推送 `main` 与 `v2.0.7` 标签触发 GitHub Actions `Android release` 构建 5 架构正式签名 APK 与 `SHA256SUMS.txt`，随后上传 Windows 安装包至 `v2.0.7` Release。

### 38. 双端搜索栏搜索歌曲后点击播放长时间卡在“歌曲链接获取中...”专项根治（Antigravity + Codex，2026-12-31）
- **协同方式**：Antigravity 负责双端实网测速诊断、桌面端编码与压测、Android 端 diff 审查与边界对齐、双端全量验收与本机更新；Codex CLI（`codex-b exec`，`medium` 强度，激活配置 `WawAPI - CLI`，未触碰桌面端 `~/.codex`）负责前期交叉只读核查与 Android 端（Worker B，`src/` + `tools/`）完整实现。
- **实网测速定位根因**（搜索「晴天 周杰伦」取 `320k`）：
  1. **内置音源排序与当前实网严重倒挂**：搜索栏默认搜 `wy` + `tx`，但默认第 1 主源 `fish` 在这两平台 5s 超时，唯独排第 6 的 `stellarwave` 在 `wy` 仅 `53~153ms` 成功出链；`tx` 仅 `sixinone` 偶发可用，`molan` 返回无法播放的 `.mgg` 加密文件；`kw` 上 `helloworld` `108~170ms`；`mg` 上 `molan` `393ms`。
  2. **Android 热备 `standby` 100% 静默失效**：`src/core/init/userApi/index.ts` 中 `requestStandbyMusicUrl` 直接传入新格式 `musicInfo`，未调用 `toOldMusicInfo()`，导致 4 个热备音源缺少 `songmid`/`hash`/`copyrightId`/`songId`；且原生 `UserApiModule.java` 已支持 `MAX_RUNTIMES = 3`，JS 层此前只用了 1 个写死首选 `molan` 的热备。
  3. **双端竞速与拦截缺陷**：桌面端 `chang_shi_jie_xi` 仅对前 2 路做竞速、`slice(2)` 串行等待且单源多音质 8s 叠加成 16~32s；双端均未在判胜与写缓存前拦截 `.mgg/.mflac/.qmc*` 等加密直链；Android 端 `hasMusicUrlMemoryCache` 漏传 `apiId`，搜索页缺少首屏预热，列表项挂载无上限并发 `getPicPath`，`onPressIn` 90ms 延迟导致轻点无法命中预热。
- **核心修复（14 个文件）**：
  1. **Windows 桌面端（`desktop/src/main/{sourceHealth,audioProxy,musicService}.ts`、`desktop/test/desktop-speed-engine.test.mjs`）**：
     - 新增分平台内置音源先验顺序（`wy → stellarwave`、`tx → sixinone`、`kw → helloworld`、`kg → fish`、`mg → molan`，不覆盖用户自定义源，有实测样本后按 EWMA 实测排序），冷启动阶梯延迟缩短至 `150ms`；
     - 统一导出并接入 `isEncryptedAudioUrl` 拦截 17 种不可播加密音频后缀（判胜、`prefetchAndVerify` 与写缓存之前直接拒收）；
     - `chang_shi_jie_xi` 升级为 **3 路滑动窗口并发竞速**（败者真实 `Abort` 且不计失败冷却），单次超时收紧至 `3500ms`、单源多音质总预算 `4500ms`，`light` 预热升级为 2 路并发；
     - 新增**阶梯双轨跨源抢跑**（`tx` 600ms / 其余平台 1200ms 未出链即并发增量跨源换源，胜出立即 `Abort` 另一路）。
  2. **Android 端（`src/core/init/userApi/index.ts`、`src/types/app.d.ts`、`src/core/player/{sourceReliability,urlResolver,player}.ts`、`src/screens/Home/Views/Search/CombinedResults.tsx`、`src/components/OnlineList/ListItem.tsx`、`tools/{test-builtin-source,test-playback-recovery,test-playback-standby}.cjs`）**：
     - 修复 `requestStandbyMusicUrl` 改传 `toOldMusicInfo()`，启用原生 `MAX_RUNTIMES = 3` 双热备池（`standby` + `standby2`），按高互补组合（`stellarwave` + `sixinone` 等）预热并做请求代次隔离精准取消；
     - `sourceReliability.ts` 新增分平台先验顺序与 `getPreferredBuiltinApiOrder` / `rankBuiltinApiIds`（`mg` 对齐桌面端为 `molan` 优先）；
     - `urlResolver.ts` 接入 `isEncryptedAudioUrl`、最多 **3 路阶梯并发竞速**（非先验首选主源时 0ms 并发高速热备）、2 路并发增量跨平台换源与分平台切源兜底；
     - 修复 `player.ts` 中 `hasMusicUrlMemoryCache` 漏传 `apiId`；`CombinedResults.tsx` 搜索首页稳定 250ms 后静默预热前 3 首；`ListItem.tsx` 按下预热缩至 `20ms`，挂载 `getPicPath` 限制上限 4 并发。
- **已实测通过（2026-12-31）**：
  - **桌面端实网搜索点播基准（默认 `fish` 选中）**：
    - `wy` 晴天 / 七里香 / 反方向的钟：`24,000ms+` → **`252.7ms / 294.1ms / 438.0ms`**（首包 `67~292ms`，提速 **55x~95x+**），预热/缓存命中 **`0.02~0.08ms`**；
    - `tx` 晴天：`9,518.6ms`（全源超时后跨源） → **`994.2ms`**（双轨抢跑自动切 `kw`/`helloworld`）；
    - `kw` 晴天：`1,623ms` → **`0.6ms`**；`mg` 晴天：`5,005ms` 超时 → **`1,201.8ms`**。
  - **桌面端验证与本机同步**：`npm run typecheck` 通过、`npm run build` 通过、`npm test` **93/93 全通过**（新增 4 组回归）；`npm run pack:win` 更新本机 `desktop/release/win-unpacked/Auralis.exe`，更新前后 `%APPDATA%\music-plus-desktop\music-plus.json` SHA-256 均为 `836E784AC5D53F3A2F5DE37680D316EB8AB3D7F5A148B33118A0C6C5C4FDCC0B`（用户数据零损）。
  - **根目录（Android TS）验证**：`npm run typecheck` 通过、`npm run lint`（0 错 0 警）通过、`npm test` **365/365 全通过**（含新增 `tools/test-playback-standby.cjs`）、`npm run build-test`（Metro Android bundle）通过。
- **未验证项**：Android 端本次改动尚未重新打包 Debug/Release APK 在真机或模拟器上抓实机 `[TTFS]` logcat；桌面端尚未在图形界面人工点测。

### 39. `v2.0.8` 推送与双端发版（Antigravity，2026-12-31）
- **版本升级**：根目录 `package.json` 升级至 `2.0.8`（`versionCode: 22`），`desktop/package.json` 同步升级至 `2.0.8`，并更新 `package-lock.json`、`desktop/package-lock.json`、`publish/version.json` 与 `publish/release-notes.md`。
- **发布内容**：包含 `5317279a`（双端搜索点播取链三路并发竞速、双热备修复、17 种加密直链拦截、分平台先验排序与桌面端阶梯双轨跨源抢跑）。
- **发布流程**：构建 `Auralis-2.0.8-x64.exe` 与 `Auralis-2.0.8-portable.exe` 并同步更新本机 `desktop/release/win-unpacked/Auralis.exe`，推送 `main` 与 `v2.0.8` 标签触发 GitHub Actions `Android release` 构建 5 架构正式签名 APK 与 `SHA256SUMS.txt`，随后上传 Windows 安装包至 `v2.0.8` Release。
