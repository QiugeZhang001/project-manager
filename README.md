# 项目管理协作系统 — 部署教程

## 项目结构

```
project-manager/
├── backend/          # Node.js + Express 后端API
├── frontend/         # Flutter 跨平台前端（iOS + Android + Web）
└── docker-compose.yml
```

---

## 一、后端部署（3分钟启动）

### 方案A：Docker 部署（推荐）

**前提：安装 Docker 和 Docker Compose**

```bash
# 1. 进入项目目录
cd project-manager

# 2. 启动（PostgreSQL + API 自动运行）
docker-compose up -d

# 3. 查看运行状态
docker-compose ps

# 4. 查看日志
docker-compose logs -f api
```

启动后 API 地址：`http://服务器IP:3000`

### 方案B：直接部署（无Docker）

**前提：安装 Node.js 18+ 和 PostgreSQL 16**

```bash
# 1. 创建数据库
psql -U postgres -c "CREATE DATABASE project_manager;"

# 2. 进入后端目录安装依赖
cd project-manager/backend
npm install

# 3. 配置环境变量
cp .env .env.local
# 编辑 .env.local，修改 DATABASE_URL 和 JWT_SECRET

# 4. 初始化数据库表
DATABASE_URL=postgresql://postgres:password@localhost:5432/project_manager \
  node src/config/migrate.js

# 5. 启动服务
node src/index.js
# 或开发模式（热重载）
npm run dev
```

---

## 二、验证后端是否正常

```bash
# 健康检查
curl http://localhost:3000/api/health

# 注册第一个用户（管理员）
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","email":"admin@test.com","password":"admin123","displayName":"管理员"}'

# 登录
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"admin123"}'
# 返回的 token 后续请求需要带上
```

---

## 三、启动Flutter前端

### 前提：安装 Flutter SDK 3.16+

```bash
# 1. 进入前端目录
cd project-manager/frontend

# 2. 安装依赖
flutter pub get

# 3. 修改API地址
# 编辑 lib/config/api_config.dart
# 将 baseUrl 改为你的服务器地址
# 例如: static const String baseUrl = 'http://192.168.1.100:3000/api';

# 4. 启动到不同平台：
```

### 启动到 iOS（真机/模拟器）

```bash
# 需要 macOS + Xcode
flutter run -d ios
```

### 启动到 Android

```bash
flutter run -d android
```

### 启动到 Web（电脑浏览器）

```bash
flutter run -d chrome
# 或
flutter build web
# 然后把 build/web 目录部署到任意Web服务器
```

---

## 四、打包成安装包

### iOS 打包（.ipa）

```bash
# 需要 Apple Developer 账号
flutter build ios --release
# 然后在 Xcode 中 Archive → Distribute App
```

### Android 打包（.apk）

```bash
flutter build apk --release
# 生成文件: build/app/outputs/flutter-apk/app-release.apk
```

### Web 部署

```bash
flutter build web --release
# 生成文件: build/web/
# 可以部署到 Nginx / Vercel / Cloudflare Pages
```

#### Nginx 部署示例

```nginx
server {
    listen 80;
    server_name your-domain.com;
    
    location / {
        root /var/www/project-manager-web;
        index index.html;
        try_files $uri $uri/ /index.html;
    }
    
    # 反向代理到后端API
    location /api/ {
        proxy_pass http://localhost:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
```

---

## 五、服务器推荐配置

| 用途 | 配置 | 价格参考 |
|:----|:----|:---------|
| 最小配置（试用） | 1核2G + 20G SSD | 约¥50/月 |
| 推荐配置（正式） | 2核4G + 50G SSD | 约¥150/月 |
| 高并发配置 | 4核8G + 100G SSD | 约¥400/月 |

### 国内云服务商

- **阿里云**：ecs.t6-c1m1.large（2核2G，约¥95/月）
- **腾讯云**：轻量应用服务器（2核4G，约¥108/月）
- **华为云**：HECS（2核4G，约¥120/月）

---

## 六、常见问题

### Q: 数据库连接失败？
A: 检查 PostgreSQL 是否启动，检查 .env 中的 DATABASE_URL 是否正确

### Q: Flutter 构建报错？
A: 运行 `flutter doctor` 检查环境，确保各平台SDK已安装

### Q: iOS 真机无法安装？
A: 需要 Apple Developer 账号（¥688/年）才能签名发布到真机
   开发阶段可以用模拟器：`flutter run -d 'iPhone 15'`

### Q: 如何修改端口？
A: 修改 .env 中的 PORT=3000，或 docker-compose.yml 中的 ports 映射

---

## 七、自动编译 APK（CI/CD）

本项目内置 GitHub Actions 工作流，可自动编译 Android APK。

### 使用方法：

1. 把源码推送到 GitHub 仓库
2. 每次 push 到 main 分支，或手动触发 workflow
3. 在 GitHub Actions 页面下载编译好的 APK

```bash
# 推送到 GitHub（需先创建仓库）
git init
git add .
git commit -m "init"
git remote add origin https://github.com/你的用户名/project-manager.git
git push -u origin main
```

推送完成 → 打开 GitHub Actions 页面 → 等待约3-5分钟 → 下载 APK

> 手动触发：GitHub → Actions → Build APK → Run workflow → 选择 main 分支 → Run

---

## 八、已编译的 Web 版（可直接使用）

Web 版已在 `build/web/` 目录编译好，无需安装任何工具即可使用：

### 电脑端使用
直接在浏览器打开 `build/web/index.html`

### 手机端安装（PWA）
1. 把 `build/web/` 目录部署到任意 Web 服务器（Nginx/Apache/Vercel）
2. 手机浏览器打开网址
3. 浏览器菜单 → 「添加到主屏幕」→ 像原生APP一样使用
### Q: 如何添加管理员？
A: 注册后直接在数据库执行：
```sql
UPDATE users SET role = 'admin' WHERE username = '你的用户名';
```
