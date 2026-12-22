/// <reference path="../pb_data/types.d.ts" />
// 忘记密码的重设请求。网站不发邮件：站长在后台审核，把 reset_link 发到对方的注册邮箱。
// 所有 API Rules 都是 null，只有超级管理员能看到。
migrate((app) => {
  const parents = app.findCollectionByNameOrId("parents")
  app.save(new Collection({
    type: "base",
    name: "reset_requests",
    fields: [
      { type: "text", name: "email", max: 255, presentable: true },
      { type: "select", name: "status", required: true, maxSelect: 1, values: ["pending", "approved", "rejected", "done"] },
      { type: "text", name: "reset_link", max: 300 },
      { type: "date", name: "link_expires" },
      { type: "text", name: "note", max: 200 },
      { type: "relation", name: "account", collectionId: parents.id, required: true, maxSelect: 1, cascadeDelete: true },
      { type: "autodate", name: "created", onCreate: true },
    ],
    indexes: ["CREATE UNIQUE INDEX idx_reset_pending ON reset_requests (account) WHERE status = 'pending'"],
    listRule: null, viewRule: null, createRule: null, updateRule: null, deleteRule: null,
  }))

  const s = app.settings()
  s.rateLimits.rules = [
    { label: "POST /api/hp/forgot", audience: "", duration: 3600, maxRequests: 5 },
    { label: "POST /api/hp/reset", audience: "", duration: 3600, maxRequests: 20 },
    ...s.rateLimits.rules,
  ]
  app.save(s)
})
