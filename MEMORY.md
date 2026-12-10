# MUSIC++ 项目记忆（MEMORY.md）

> 维护说明：本文件遵循全局开发规范记录项目状态与多 Agent 协作进度。

## 当前项目概览

- **项目名称**：MUSIC++（`package.json` 中 `name` 为 `music-plus`，当前版本 `2.0.0`，`versionCode` 为 `14`，Android `applicationId` 为 `io.github.musicplus.player`，Windows `appId` 为 `io.github.musicplus.desktop`）。
- **代码基线**：基于 `lyswhut/lx-music-mobile` v1.9.1 修改（`dev` 分支为上游 `fb848072`）。
- **本地工作区**：`D:\MUSIC++`，当前所在分支 `codex/immersive-lyrics`（指向 `917da5a4`，与 `origin/main` 及 `main` 完全一致）。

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
