# 服务器部署指南

本项目为纯前端静态站点（已离线内置 Three.js、MediaPipe WASM 与手部模型及 11 张记忆照片，无需后端接口）。

## 方式一：直接部署静态编译包（推荐，最省事）

使用 **`christmas-gesture-tree-dist.zip`**，无需在服务器安装 Node.js：

1. 将 `christmas-gesture-tree-dist.zip` 上传到服务器并解压至站点目录（例如 `/var/www/christmas`）。
2. 用 Nginx / 宝塔面板 / 1Panel / Caddy 将网站根目录指向解压后的目录（可参考同目录 `nginx.conf.example`）。
3. **重要提示（摄像头手势识别）**：浏览器出于安全策略，**仅在 `https://` 或 `localhost` 环境下允许调用摄像头**。上线公网域名请务必配置 SSL/HTTPS 证书（如 Let's Encrypt / 宝塔一键免费证书）。

## 方式二：在服务器从源码构建部署

使用 **`christmas-gesture-tree-source.zip`**（需要 Node.js >= 18）：

```bash
unzip christmas-gesture-tree-source.zip
cd christmas-gesture-tree
npm ci            # 或 npm install
npm run build     # 编译产物输出到 dist/ 目录
```

构建完成后，将生成的 `dist/` 目录作为静态站点根目录即可；也可直接通过 `npx vite preview --host 0.0.0.0 --port 4173` 临时预览。

## Nginx 注意事项
- 已支持子路径部署（`vite.config.js` 使用 `base: './'`），无论是根目录 `https://your-domain.com/` 还是子路径 `https://your-domain.com/christmas/` 都能正常加载模型与照片。
- 请确认 Nginx 支持 `.wasm` MIME 类型（`application/wasm`），并在 `nginx.conf.example` 中已为你配置好 gzip 与长效静态缓存。
