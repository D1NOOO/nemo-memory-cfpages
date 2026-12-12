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
| `expires 1d` / `expires -1` | `public/_headers`（HTML 和动作缓存脚本每次检查更新，版本化根脚本、字体、动作视频和姿势图缓存 1 年，其他图片和音频缓存 30 天） |

## 花园与相册

- 每次进入花园都是星夜。点右上角的太阳切到白天，点月亮再回到星夜。音乐只在点按声音按钮后加载和播放。
- 在 Nemo 身上按住或滑动可以轻抚。下方保留摸摸、玩球和喂食三个动作。球和食盆也可以拖到 Nemo 身上。再次点按当前动作可以停止。
- 回忆星图直接显示九颗星。星图旁的三张照片按顺序叠放，第一张在左、末张在右，其余照片在中间置顶。点星星、缩略图或旁边的相片都能切换，也可以左右滑动或自动播放。点照片查看原比例大图，单击大图放大，再点一次还原。放大后按住鼠标左键或用单指拖动查看细节。方向键翻页，Esc 关闭。
- 首次送出思念沿用 D1 的去重逻辑。已送出后再点「再抱抱你」只在本地触发互动。旧信仍用原域名下的 `nemo.garden.letter.` 键读取。信件内容经接口检查后留在访客浏览器，D1 只保存原有审核记录。

## 资源加载

页面为原生 HTML、CSS 和 JavaScript，直接发布 `public/` 即可，无需构建。所有上线素材均在仓库内。图片来源与生成提示词见[素材说明](docs/visual-assets.md)。

- 主页直接加载 801 × 1140 的原始 Nemo 立绘。夜景横竖版按屏宽选择，白天的图片保留在模板里，主动切换时才加载。主页、立绘和星图都是独立图层。
- 摸摸和喂食沿用原有手部素材。摸摸以视频中额头和耳根的位置为参照，手指、拇指和手腕分别转动。喂食时，食盆落地后手指才松开，掌心从碗底抽出。视频和手机帧图共用这套动作。
- 首页加载完成 1.2 秒后，页面准备手部和食盆图片，并低优先级预取三个动作。支持透明 VP9 的浏览器依次缓存完整 WebM（三个共约 8.2 MB）。iOS、Alook 和不支持透明 VP9 的浏览器优先缓存三个动作的开头，再补齐其余高清 WebP 帧图（共约 11.8 MB），每批最多两张。仅在播放时解码所需帧图。开启省流量或减少动态效果时跳过预取。
- `nemo-actions-sw.js` 只为摸摸、玩球和喂食的版本化视频、高清帧图、姿势和道具建立长期缓存。回访同一域名时优先使用浏览器 Cache Storage 中的 `nemo-actions-v1`。首页、相册、信件和思念接口不经过这层缓存。浏览器可能因空间不足、隐私模式或用户清理而删除缓存。禁用 Service Worker 时仍可使用普通 HTTP 缓存。
- 更换动作素材时递增对应 URL 的 `?v=`，新文件保存成功后才会移除同一路径的旧版本。日常部署保持缓存名称和未变素材的版本不变。新增动作路径时同步检查 `nemo-actions-sw.js` 的 `actionPaths`。
- 预取过程中点击同一动作会复用下载。尚未预取的视频可直接流式起播，慢速连接按缓冲进度调整起播时间。帧图宽 616 或 648 像素，单段超时会以相同画质重试一次。网络类型估计不参与画质选择。明确开启省流量模式或高清资源无法启动时，使用由姿势图组成的轻量动画。帧图为 24 帧/秒，每段 5 秒。每行 6 帧，首张 2 行，后续 6 张各 3 行。
- 进入回忆区时再加载星图肖像、缩略图和当前三张照片，随后低优先级加载其余原图。省流量模式下只按需加载原图。每张相纸都用对应缩略图打底，原图加载失败时尝试卡片版，联网或返回页面时重试可见原图。
- 切换照片时，三张相纸按当前位置移动和缩放，当前照片始终置顶。开启减少动态效果时直接切换。照片卡片和放大视图共用同一张原图。九张真实照片取自提交 `d74bf78` 里的高画质 WebP。
- `_headers` 对根目录脚本和样式设置长期缓存，修改文件时应同步更新 `index.html` 中的版本参数。替换同名图片或帧图时也要更新对应 URL 的版本参数。
- 开发时在本地 D1 上验证送出思念和写信，正式站验证仅调用读取接口。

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

## 从 Docker 版接续思念总数

`0002_remembrance_baseline.sql` 只创建空表。切换时，在 D1 的 `remembrance_baseline` 中一次性记录旧站总数和同一时刻已有的 Pages 记录数。页面显示旧站总数加上此后新增的去重记录数。未导入时直接显示 D1 实际记录数。

日常发布不重新导入，也不再请求旧站。迁移数据库时请同时保留 `remembrances` 和 `remembrance_baseline`。旧站公开接口只能提供总数，无法恢复 Docker 访客的去重记录。只导入总数后，旧站访客首次在 Pages 送出思念可能会再次计数。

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

- 旧版线上曾观察到 Range 请求返回 200 整文件。保留了透明视频加载、解码或播放失败后的帧图回退。
- `public/assets/site/morph/flows.json` 目前没有任何 JS 引用（原项目 HANDOFF 里的 WebGL 形变尚未接入），属冗余文件，可按需删除。
- `_headers` 对 Pages Functions 的响应不生效，`/api/*` 的 `Cache-Control: no-store` 由 Functions 自己设置。
- 站点目前走 `*.pages.dev` 域名。要绑自定义域名，在 Cloudflare 控制台 Pages 项目里添加；`letter-filter` 的 localStorage 信箱按域名隔离，换域名后旧信读不到。
