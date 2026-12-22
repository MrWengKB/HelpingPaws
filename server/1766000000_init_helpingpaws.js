/// <reference path="../pb_data/types.d.ts" />
// HelpingPaws 初始化：建集合、设置 API Rules 和基础安全选项（首次启动时自动执行一次）
migrate((app) => {
  // PocketBase 自带的 users 集合默认允许任何人注册，删掉
  try { app.delete(app.findCollectionByNameOrId("users")) } catch (_) {}

  // 家长账号：只能由超级管理员在后台创建
  app.save(new Collection({
    type: "auth",
    name: "parents",
    listRule: null,
    viewRule: "id = @request.auth.id",
    createRule: null,
    updateRule: null,
    deleteRule: null,
  }))

  const PARENT = '@request.auth.collectionName = "parents"'
  const int = (name, extra) => Object.assign({ type: "number", name, onlyInt: true }, extra)
  const text = (name, extra) => Object.assign({ type: "text", name, max: 100 }, extra)
  const created = { type: "autodate", name: "created", onCreate: true }
  const base = (name, fields, rules) => {
    const c = new Collection(Object.assign({
      type: "base", name, fields,
      listRule: PARENT, viewRule: PARENT, createRule: PARENT, updateRule: PARENT, deleteRule: PARENT,
    }, rules))
    app.save(c)
    return c
  }

  const kids = base("kids", [
    text("name", { required: true, max: 30 }),
    int("points", { min: 0 }), // min 0：兑换不会把积分扣成负数
    text("avatar", { max: 16 }),
    created,
  ])
  base("chores", [
    text("title", { required: true }),
    int("points", { required: true, min: 1 }),
    { type: "bool", name: "is_daily" },
    created,
  ])
  base("rewards", [
    text("title", { required: true }),
    int("cost", { required: true, min: 1 }),
    created,
  ])
  // 记录只增不改；删除小朋友时其记录一起删除
  base("logs", [
    { type: "relation", name: "kid_id", collectionId: kids.id, required: true, maxSelect: 1, cascadeDelete: true },
    text("title", { required: true }),
    int("points_change", { required: true }),
    text("chore_id", { max: 30 }),
    created,
  ], { updateRule: null, deleteRule: null })

  const s = app.settings()
  s.meta.appName = "HelpingPaws"
  s.meta.appURL = "https://paws.mrwengkb.com"
  s.batch.enabled = true // 加分和写记录放在同一个事务里
  s.batch.maxRequests = 5
  s.rateLimits.enabled = true
  s.trustedProxy.headers = ["X-Forwarded-For"]
  s.trustedProxy.useLeftmostIP = false
  app.save(s)
})
