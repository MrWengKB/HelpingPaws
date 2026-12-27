# HelpingPaws 部署（与上级目录的通用规则不同）

- 线上地址 https://paws.mrwengkb.com ，静态文件目录是 `/var/www/mrwengkb/helpingpaws`。
- 服务器没有 `mrwengkb-web` 的 SSH 别名时，用 `ubuntu@52.63.59.207`。
- 同步命令：

```bash
rsync -avz --delete --chmod=D755,F644 --exclude='.git' --exclude='.gitignore' --exclude='server' --exclude='CLAUDE.md' ./ ubuntu@52.63.59.207:/var/www/mrwengkb/helpingpaws/
```

- 后端是 PocketBase：`/opt/pocketbase`，服务名 `pocketbase.service`，只监听 `127.0.0.1:8090`。
- `server/` 只放服务器配置和初始化脚本，不上传到网站目录。已经执行过的初始化脚本不会再次执行，改表结构要新增迁移文件。
- 数据按「家庭」隔离：`families` 是一户，`parents`、`kids`、`chores`、`rewards` 都带必填的 `family`，`logs` 通过 `kid_id` 归属。新增集合时也要带 `family` 并在 API Rules 里限制。在后台手动建家长账号时要选家庭。
- 注册、邀请码和每月名额在 `server/pb_hooks/`（对应服务器 `/opt/pocketbase/pb_hooks`，改动后 PocketBase 自动重载）。名额 `MONTHLY_FAMILIES` 在 `hp.js` 里，按新加坡时间的自然月计算。
- 改权限规则或接口后，用数据副本起一个临时实例（例如 8099 端口，关掉限流），运行 `python3 server/test/isolation.py http://127.0.0.1:8099`。不要对正式服务运行。
- 改正式数据库前，先停服务并备份 `/opt/pocketbase/pb_data` 到 `/opt/pocketbase/backups/`。
- 网站不发邮件。忘记密码走人工审核：请求存在 `reset_requests`（只有超级管理员能看到）；站长把 `status` 改为 `approved`，钩子生成 3 天有效的一次性 `reset_link`，由站长自己发到该账号的注册邮箱。测试脚本是 `server/test/reset.py`。
- `index.html` 引用的 js / css 带内容指纹（`?v=…`），由 `server/githooks/pre-commit` 自动更新，避免手机缓存造成新旧文件混用。先提交、再同步；新克隆的仓库要运行一次 `git config core.hooksPath server/githooks`。
- 宠物系统：`js/pet-core.js`（目录、价格、规则）由网站和服务器共用，改动后除了同步网站，还要把它复制到 `/opt/pocketbase/pb_hooks/pet-core.js`（root:pocketbase，640）。两边不一致时，页面显示的价格会和实际扣的不同。
- 星星（`kids.stars`）只由服务器改：写入正数的 `logs` 时加同样多，买宠物用品时减；兑换奖励不影响星星，前端不能直接写。穿戴存在 `kids.wardrobe`，所有宠物共用；其他东西存在各只宠物的 `pets.state`。
- 新增动物：`pet-core.js` 加毛色和物品，`pet-items.js` 加图标，`pet-art.js` 的 `ANIMALS` 加耳朵、口鼻、尾巴。身体、头和眼睛的位置不要改，否则穿戴对不上。
- 改宠物规则或接口后，在空数据库的测试实例上运行 `python3 server/test/pets.py http://127.0.0.1:8099`。
