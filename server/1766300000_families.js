/// <reference path="../pb_data/types.d.ts" />
// 增加「家庭」一层：所有数据归属于一个家庭，API Rules 只允许读写自己家庭的数据。
// 已有的账号、小朋友、家务和奖励归入同一个家庭（via_signup = false，不占每月名额）。
migrate((app) => {
  const families = new Collection({
    type: "base",
    name: "families",
    fields: [
      { type: "text", name: "name", required: true, max: 30 },
      { type: "bool", name: "via_signup" }, // 访客自己注册的才计入每月名额
      { type: "text", name: "invite_code", max: 20 },
      { type: "date", name: "invite_expires" },
      { type: "autodate", name: "created", onCreate: true },
    ],
    indexes: ["CREATE UNIQUE INDEX idx_families_invite ON families (invite_code) WHERE invite_code != ''"],
    listRule: null,
    viewRule: '@request.auth.collectionName = "parents" && id = @request.auth.family',
    createRule: null,
    // 管理员只能改家庭名称
    updateRule: '@request.auth.collectionName = "parents" && id = @request.auth.family && @request.auth.is_owner = true'
      + ' && @request.body.via_signup:isset = false && @request.body.invite_code:isset = false && @request.body.invite_expires:isset = false',
    deleteRule: null,
  })
  app.save(families)

  const OWNED = ["parents", "kids", "chores", "rewards"]
  for (const name of OWNED) {
    const c = app.findCollectionByNameOrId(name)
    c.fields.add(new RelationField({ name: "family", collectionId: families.id, maxSelect: 1, cascadeDelete: true }))
    if (name === "parents") c.fields.add(new BoolField({ name: "is_owner" }))
    app.save(c)
  }

  if (app.countRecords("parents") + app.countRecords("kids") + app.countRecords("chores") + app.countRecords("rewards") > 0) {
    const home = new Record(app.findCollectionByNameOrId("families"))
    home.set("name", "我们家")
    app.save(home)
    for (const name of OWNED) {
      app.db().newQuery(`UPDATE ${name} SET family = {:f}`).bind({ f: home.id }).execute()
    }
    app.db().newQuery("UPDATE parents SET is_owner = TRUE, emailVisibility = TRUE").execute()
  }

  const PARENT = '@request.auth.collectionName = "parents"'
  const MINE = PARENT + " && family = @request.auth.family"
  for (const name of OWNED) {
    const c = app.findCollectionByNameOrId(name)
    c.fields.getByName("family").required = true
    // 邮箱不分大小写，避免同一个邮箱注册两次
    if (name === "parents") c.indexes = c.indexes.map((i) => i.replace(/\(`?email`?\)/, "(`email` COLLATE NOCASE)"))
    c.indexes = [...c.indexes, `CREATE INDEX idx_${name}_family ON ${name} (family)`]
    c.listRule = MINE
    c.viewRule = MINE
    if (name === "parents") {
      // 注册和加入家庭只能走 pb_hooks 里的接口；管理员可以移除非管理员的家人
      c.createRule = null
      c.updateRule = null
      c.deleteRule = MINE + " && @request.auth.is_owner = true && is_owner = false"
    } else {
      c.createRule = MINE
      c.updateRule = MINE + " && @request.body.family:isset = false"
      c.deleteRule = MINE
    }
    app.save(c)
  }

  const logs = app.findCollectionByNameOrId("logs")
  const MY_KID = PARENT + " && kid_id.family = @request.auth.family"
  logs.listRule = MY_KID
  logs.viewRule = MY_KID
  logs.createRule = MY_KID
  app.save(logs)

  // 注册和邀请码接口按 IP 限流，放在通用规则前面
  const s = app.settings()
  s.rateLimits.rules = [
    { label: "POST /api/hp/signup", audience: "", duration: 3600, maxRequests: 10 },
    { label: "POST /api/hp/join", audience: "", duration: 3600, maxRequests: 20 },
    ...s.rateLimits.rules,
  ]
  app.save(s)
})
