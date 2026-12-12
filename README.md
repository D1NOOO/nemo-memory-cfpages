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
| `expires 1d` / `expires -1` | `public/_headers`（HTML no-cache；版本化根脚本 1 年 immutable；字体 1 年；图片/视频 30 天） |

前端文件里 `styles.css`、`letter-filter.js` 与原版逐字节相同；`app.js` 额外加了回忆星图底片的后台预热，并在「摸摸/玩球/喂食」预加载完成后提前触发，不必等用户滚动；`nemo-pet-video.js` 调整为 Android/其他支持 VP9 alpha 的移动浏览器走透明视频，iOS/Alook 保留 frame sheets，并让 frame canvas 按实际显示尺寸和设备像素比渲染；`nemo-gesture.js` 在 pose/视频版本号和资源 URL 之外，新增了互动资源预加载队列：页面加载后延迟 1.2s、空闲时先完整加载「摸摸」资源，完成后让「玩球」「喂食」并行加载；桌面和支持视频的移动端预取完整透明视频，iOS 预取完整 frame sheets。点击某个动作时，会抢占其他动作的后台队列，优先当前点击项。九张 720 卡片版在页面顶部不请求，等互动资源预加载完成或回忆星图滑到视口中线才换真实预览并预取解码，优先保证首屏「摸摸/玩球/喂食」资源。点星星直接命中 720 卡片版；打开灯箱时先上 720 预览，再按需加载 1080 原图替换。首屏主图压到 700w（另出 480w 响应式版本，DPR1 桌面走 480w、视网膜走 700w），九张 1080 原图重编码到 WebP q80，`index.html` 里对应把脚本版本提到 `app.js?v=10`、`letter-filter.js?v=1`；所有改过内容的图片 URL 追加 `?v=2`，避免老访客继续命中 30 天缓存里的旧大图。

互动资源也做了一轮压缩：17 张 pose WebP 用 q80 重编码（1,244,736B → 942,318B），四个 WebM 用 VP9 CRF32 重编码（12,945,693B → 6,825,737B，保留 alpha），四张互动 poster 用 q80（266,578B → 165,156B）。`nemo-gesture.js` 提到 `v=16`、`nemo-pet-video.js` 提到 `v=8`，pose 图片加 `?v=2`，视频/poster 的版本号同步上调；frame sheets 重编码收益接近 0，保留原文件，避免为了几 KB 降低画质。原文件备份在仓库内 `legacy/originals-20261211/`（已在 `.gitignore` 中，不入版本库；同一份原图也可以从提交 `d74bf78` 取回，例如 `git show d74bf78:public/assets/site/poses/bow.webp > bow.webp`）。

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

必须在仓库根目录执行；如果在 `public/` 目录里执行，Wrangler 找不到根目录的 `functions/`，`/api/remembrances` 和 `/api/letters` 会变成 404。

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
