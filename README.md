# Nemo 的星光花园 · Cloudflare Pages 版

`F:\self_workspace\nemo-memory` 的 Cloudflare Pages 移植版。原 Docker 版保持不动。

## 线上信息

| 项 | 值 |
|---|---|
| 站点 | https://nemo-memory.pages.dev |
| Pages 项目 | `nemo-memory`（生产分支 `main`） |
| D1 数据库 | `nemo-garden`，区域 APAC |
| 部署方式 | Direct Upload（`wrangler pages deploy`），已无法再切 Git 集成 |

`wrangler.toml` 里的 `database_id` 是 D1 的资源标识符，不是密钥——它只是让 Wrangler 知道往哪个库写，没有账号凭据改不了任何东西。真正的凭据在 `wrangler login` 的本地 OAuth token 里，不会进仓库。

## 与 Docker 版的差异

| 原 Docker 版 | Pages 版 |
|---|---|
| nginx 容器提供静态文件 | `public/` 直接上传为静态资源 |
| nginx 反向代理 `/api/*` | `functions/api/*.js`（Pages Functions） |
| `node:sqlite` + Docker 数据卷 | D1 数据库 `nemo-garden` |
| 审计记录追加到 `submissions.jsonl` | D1 的 `submissions` 表 |
| 客户端 IP 来自 `X-Nemo-Client-IP` | `CF-Connecting-IP` |
| `try_files $uri $uri/ =404` | 顶层 `404.html`（同时关闭 SPA 回退） |
| `expires 1d` / `expires -1` | `public/_headers` |

前端文件（`index.html`、`styles.css`、`app.js`、`nemo-pet-video.js`、`nemo-gesture.js`、`letter-filter.js`）与原版逐字节相同，未做任何改动。

## 目录

```
public/            静态资源（上传目录，pages_build_output_dir）
  _routes.json     只有 /api/* 走 Functions，静态请求保持免费无限
  _headers         缓存策略
  404.html         404 页
functions/api/     letters.js、remembrances.js
migrations/        D1 schema
wrangler.toml      项目与 D1 绑定
```

## 首次部署（已完成，仅作记录）

```powershell
npm install
npx wrangler login
npx wrangler d1 create nemo-garden
npx wrangler pages project create nemo-memory --production-branch=main
npx wrangler d1 migrations apply nemo-garden --remote
npx wrangler pages deploy ./public --project-name=nemo-memory --branch=main
```

`wrangler pages deploy` 不会自动建项目，必须先跑 `wrangler pages project create`，否则报
`The Pages project "xxx" does not exist`。

## 日常更新

```powershell
npx wrangler pages deploy ./public --project-name=nemo-memory --branch=main
```

改了 `migrations/` 之后要先跑一次 `npx wrangler d1 migrations apply nemo-garden --remote`。

## 本地开发

```powershell
npx wrangler d1 migrations apply nemo-garden --local
npx wrangler pages dev ./public
```

## 查看发送记录

原 Docker 版用 `docker compose exec -T api tail -n 30 /var/lib/nemo-garden/submissions.jsonl`，这里改为查 D1：

```powershell
npx wrangler d1 execute nemo-garden --remote --command "SELECT time, ip, result, user_agent FROM submissions ORDER BY time DESC LIMIT 30"
```

## 已知限制

- **Pages 对 Range 请求返回 200 整文件**，不给 206（线上实测确认：无 `Content-Range`、无 `Accept-Ranges`）。桌面端优先播放的透明 WebM 在 Safari 上可能受影响；`nemo-gesture.js` 已有 `replaceVideo` 回退到透明 WebP 帧，最坏情况是降级而非白屏。
- `public/assets/site/morph/flows.json` 目前没有任何 JS 引用（原项目 HANDOFF 里的 WebGL 形变尚未接入），属冗余文件，可按需删除。
- `_headers` 对 Pages Functions 的响应不生效，`/api/*` 的 `Cache-Control: no-store` 由 Functions 自己设置。
- 根目录的 `test-*.mjs` / `verify-prod.mjs` 是验证脚本，不在 `public/` 内，不会被上传，可随时删除。
- 站点目前走 `*.pages.dev` 域名。要绑自定义域名，在 Cloudflare 控制台 Pages 项目里添加；`letter-filter` 的 localStorage 信箱按域名隔离，换域名后旧信读不到。
