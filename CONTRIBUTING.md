# 贡献与规范指南

## 环境要求

- Node.js `>= 22.23.4`（推荐 Node 24 LTS，与 CI 一致）
- pnpm `10.18.1`（建议启用 `corepack enable`）

## 日常开发与提交前检查

```bash
pnpm install --frozen-lockfile
pnpm dev
```

提交 PR 前必须通过完整校验：

```bash
pnpm verify
```

模拟 GitHub Pages 项目子路径构建与校验：

```bash
BASE_PATH=/vector-lab pnpm build
BASE_PATH=/vector-lab pnpm verify:dist
```

## 新增课程 / 课时清单

1. 在 `src/pages/<course>/<lesson>.astro` 新增页面（使用 `PorcelainShell.astro`）。
2. 在 `src/data/courses.ts` 注册课时元数据，`href` 统一使用 `withBase('/<course>/<lesson>/')`（必须以 `/` 结尾）。
3. 站内所有链接与跳转统一走 `withBase()`（`@/lib/url`），禁止硬编码根路径 `/` 或 `window.location.href = '/...'`。
4. 样式只使用 `--pl-*` 变量，不新增裸色值或历史遗留变量。
5. 可点击 SVG 元素（`<g role="button">`）须提供 `tabIndex={0}`、`aria-label` 与键盘事件（Enter / Space）。
6. 新场景尽量拆分为场景数据、几何计算、视图组件与实验台容器，避免单文件超过 500 行。

## 启用 GitHub Pages

1. 初始化并推送仓库到 GitHub（默认分支 `main`）。
2. 打开仓库 **Settings → Pages → Build and deployment → Source**，选择 **GitHub Actions**。
3. 推送到 `main` 或手动触发 **CI & Deploy GitHub Pages** 工作流即可自动校验并发布；`actions/configure-pages@v5` 会自动注入 `SITE_URL` 和 `BASE_PATH`。
