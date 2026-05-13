# IdeaCraft 云服务器部署指南

## 你的情况

- 框架：Next.js 16 (App Router)
- 数据库：PostgreSQL + Prisma
- AI：DeepSeek API
- 进程管理：PM2
- 反向代理：Nginx

---

## 第一步：服务器环境初始化

SSH 登录你的云服务器（推荐 Ubuntu 22.04），依次执行：

```bash
# 1. 更新系统
sudo apt update && sudo apt upgrade -y

# 2. 安装 Node.js 20
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs

# 3. 验证 node/npm 版本
node -v   # 应该是 v20.x.x
npm -v    # 应该是 10.x.x

# 4. 安装 PM2
sudo npm install -g pm2

# 5. 安装 Nginx
sudo apt install -y nginx

# 6. 安装 Git
sudo apt install -y git
```

## 第二步：安装并配置 PostgreSQL

```bash
# 安装 PostgreSQL
sudo apt install -y postgresql postgresql-contrib

# 启动服务
sudo systemctl start postgresql
sudo systemctl enable postgresql

# 创建数据库和用户
sudo -u postgres psql

# 在 psql 中执行：
CREATE DATABASE ideacraft;
CREATE USER ideacraft_user WITH PASSWORD '你的强密码';
GRANT ALL PRIVILEGES ON DATABASE ideacraft TO ideacraft_user;
\q

# 授权 schema（PostgreSQL 15+ 需要）
sudo -u postgres psql -d ideacraft -c "GRANT ALL ON SCHEMA public TO ideacraft_user;"
```

## 第三步：上传项目代码

方式 A — Git（推荐）：

```bash
cd /var/www
sudo mkdir ideacraft
sudo chown -R $USER:$USER /var/www/ideacraft
cd /var/www/ideacraft

# 如果你还没有 Git 仓库，先在本地初始化或用 scp 上传
git clone <你的仓库地址> .
```

方式 B — scp 从本地上传：

```bash
# 在你的 Windows 电脑上执行
scp -r D:\project_anylase\idealens-next\* 你的用户名@服务器IP:/var/www/ideacraft/
```

## 第四步：配置环境变量

```bash
cd /var/www/ideacraft
nano .env.local
```

填入以下内容（按你的实际情况修改）：

```
# 数据库
DATABASE_URL="postgresql://ideacraft_user:你的强密码@localhost:5432/ideacraft"

# 认证（至少32位随机字符串，可以用 openssl rand -hex 32 生成）
JWT_SECRET="替换为你的JWT密钥"

# DeepSeek AI
DEEPSEEK_API_KEY="sk-你的deepseek-key"

# 应用地址（先用 IP，绑域名后改成 https://你的域名）
NEXT_PUBLIC_APP_URL="http://你的服务器IP"
```

保存：Ctrl+O 回车，Ctrl+X 退出

## 第五步：安装依赖 + 数据库迁移 + 构建

```bash
cd /var/www/ideacraft

# 安装依赖
npm install

# 生成 Prisma 客户端 + 创建数据库表
npx prisma generate
npx prisma db push

# 构建
npm run build
```

如果 build 报错，检查 .env.local 里的 DATABASE_URL 是否正确。

## 第六步：用 PM2 启动

```bash
# 启动
pm2 start npm --name "ideacraft" -- start

# 设置开机自启
pm2 startup
# ⚠️ 它会输出一行命令，复制那行命令执行！

pm2 save

# 验证
pm2 status
pm2 logs ideacraft --lines 20
```

此时应用跑在 `http://127.0.0.1:3000`，还需要 Nginx 反代才能从外网访问。

## 第七步：配置 Nginx 反向代理

```bash
sudo nano /etc/nginx/sites-available/ideacraft
```

写入：

```nginx
server {
    listen 80;
    server_name _;  # 先用 IP 访问，绑域名后改为你的域名

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;

        # SSE 流式分析必须关掉 buffer
        proxy_buffering off;
        proxy_read_timeout 300s;
    }
}
```

启用配置：

```bash
sudo ln -s /etc/nginx/sites-available/ideacraft /etc/nginx/sites-enabled/
sudo rm /etc/nginx/sites-enabled/default
sudo nginx -t           # 测试配置，必须显示 "syntax is ok"
sudo systemctl restart nginx
```

## 第八步：开放防火墙

在腾讯云控制台 → 防火墙，添加规则：

| 协议 | 端口 | 策略 |
|------|------|------|
| TCP | 80 | 允许 |
| TCP | 22 | 允许 (SSH) |
| TCP | 443 | 允许 (HTTPS，后续用) |

如果服务器本地有 ufw：

```bash
sudo ufw allow 80/tcp
sudo ufw allow 22/tcp
sudo ufw enable
```

## 第九步：验证

浏览器访问 `http://你的服务器IP`

你应该看到 IdeaCraft 首页。测试：
1. 注册一个账号
2. 输入一个产品创意
3. 等待分析完成
4. 查看报告

## 后续：绑定域名 + HTTPS

```bash
# 1. 域名 A 记录指向服务器 IP（在域名管理后台操作）

# 2. 修改 Nginx 配置
sudo nano /etc/nginx/sites-available/ideacraft
# 把 server_name _ 改为 server_name yourdomain.com

# 3. 安装 SSL 证书
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d yourdomain.com

# 4. 更新环境变量
nano /var/www/ideacraft/.env.local
# NEXT_PUBLIC_APP_URL="https://yourdomain.com"

# 5. 重启
pm2 restart ideacraft
sudo systemctl restart nginx
```

## 常用运维命令

```bash
# 查看应用状态
pm2 status

# 查看日志（排错用）
pm2 logs ideacraft

# 重启应用
pm2 restart ideacraft

# 更新代码后重新部署
cd /var/www/ideacraft
git pull
npm install
npx prisma db push    # 如果有数据库变更
npm run build
pm2 restart ideacraft

# Nginx
sudo nginx -t                    # 测试配置
sudo systemctl restart nginx     # 重启
sudo systemctl status nginx      # 查看状态
```
