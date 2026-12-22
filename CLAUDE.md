# HelpingPaws 部署（与上级目录的通用规则不同）

- 线上地址 https://paws.mrwengkb.com ，静态文件目录是 `/var/www/paws`（不是 `/var/www/mrwengkb/helpingpaws`）。
- 服务器没有 `mrwengkb-web` 的 SSH 别名时，用 `ubuntu@52.63.59.207`。
- 同步命令：

```bash
rsync -avz --delete --chmod=D755,F644 --exclude='.git' --exclude='.gitignore' --exclude='server' --exclude='CLAUDE.md' ./ ubuntu@52.63.59.207:/var/www/paws/
```

- 后端是 PocketBase：`/opt/pocketbase`，服务名 `pocketbase.service`，只监听 `127.0.0.1:8090`。
- `server/` 只放服务器配置和初始化脚本，不上传到网站目录。已经执行过的初始化脚本不会再次执行，改表结构要新增迁移文件。
