# MUSIC++ 账号与云同步服务

轻量 Node.js 24 服务，运行时只使用 Node 原生模块与 SQLite。账号密码使用 scrypt 保存，访问令牌使用 HS256 签名；刷新令牌以 SHA-256 摘要存储并在刷新时轮换。未设置 `JWT_SECRET` 时，服务会在数据目录首次启动时生成并持久化 32 字节随机密钥。

## 本地运行

需要 Node.js 24.22.0 或更新的 24.x 版本。可以使用根项目已安装的 TypeScript 编译：

```sh
npm run build
npm start
```

默认监听 `0.0.0.0:3000`，SQLite 数据库位于 `server/data/sync.db`。环境变量：`PORT`、`HOST`、`JWT_SECRET`。生产部署请为数据目录配置持久化存储，并通过密钥管理方式设置 `JWT_SECRET`。

## Docker Compose

```sh
cp server/.env.example server/.env
docker compose --env-file server/.env -f server/docker-compose.yml up --build -d
```

容器数据写入 `server/data/`。HTTPS 建议由反向代理终止；可通过 `CORS_ORIGIN` 配置允许的前端源，默认允许跨域请求。

## 接口

- `GET /api/health`
- `POST /api/auth/register`，请求字段 `username`、`password`，可选 `email`、`displayName`、`deviceName`、`platform`
- `POST /api/auth/login`，请求字段 `username`（可填用户名或邮箱）和 `password`
- `POST /api/auth/refresh`、`POST /api/auth/logout`，请求字段 `refreshToken`
- `GET /api/auth/me`，Bearer 访问令牌
- `POST /api/auth/change-password`，Bearer 令牌及 `currentPassword`、`newPassword`
- `GET /api/sync/meta` 与 `GET /api/sync/snapshot?domains=playlists,recentTracks`
- `PUT /api/sync/snapshot`，请求体 `{ "domains": {}, "baseVersions": {}, "force": false }`

同步写入按域乐观锁校验。版本不一致时返回 HTTP 409，响应包含冲突域当前服务端数据与版本；客户端可合并后使用最新 `baseVersions` 重试，或在明确策略下设置 `force: true`。

运行测试：`npm test`。测试应先运行 `npm run build`。
