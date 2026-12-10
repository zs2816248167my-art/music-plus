MUSIC++ v1.3.0：新增 Windows 桌面端与跨端账号登录云同步系统，支持 Android 与 Windows 双端共享歌单、播放记录、自定义音源与偏好设置。

- **Windows 桌面端（`desktop/`）**：基于 Electron + React + TypeScript 构建，支持发现歌单、排行榜、多源搜索、我的歌单、最近播放、LX 自定义音源沙箱、4 套主题、系统托盘、全局媒体快捷键以及沉浸式全屏歌词选句跳转。
- **跨端账号登录与云同步**：Android 设置页与 Windows 端同步新增「账号与云同步」，支持注册/登录、Token 自动刷新、智能合并 / 云端优先 / 本地优先冲突策略，以及歌单与封面、最近播放与听歌天数、不喜欢列表与搜索历史、自定义音源、跨端设置的自动防抖同步。
- **轻量云同步后端（`server/`）**：基于 Node 24 原生 `node:sqlite` + `scrypt` + JWT 打造零第三方运行时依赖的同步服务，附带 Docker 与 docker-compose 一键部署配置。
- **Android 升级兼容**：保留应用标识（`io.github.musicplus.player`）、发布签名与本地数据。请安装与当前版本相同架构的 APK；使用通用包的用户继续选择 `universal.apk`。SHA-256 校验见 `SHA256SUMS.txt`。
