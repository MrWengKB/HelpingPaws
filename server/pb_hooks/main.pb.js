/// <reference path="../pb_data/types.d.ts" />
// 家庭注册、邀请家人。PocketBase 的每个处理函数独立运行，所以要在函数里 require。

routerAdd("GET", "/api/hp/quota", (e) => {
  const hp = require(`${__hooks}/hp.js`)
  return e.json(200, { limit: hp.MONTHLY_FAMILIES, left: hp.slotsLeft(e.app) })
})

// 访客注册：新建家庭和第一个家长账号（管理员）。名额在事务里检查，同时提交也不会超。
routerAdd("POST", "/api/hp/signup", (e) => {
  const hp = require(`${__hooks}/hp.js`)
  const body = new DynamicModel({ family: "", email: "", password: "" })
  e.bindBody(body)
  const name = body.family.trim(), email = body.email.trim()
  return hp.run(e, (tx) => {
    if (!name || !email) return "invalid"
    if (body.password.length < 8) return "weak_password"
    if (hp.slotsLeft(tx) < 1) return "quota_full"
    if (hp.emailTaken(tx, email)) return "email_taken"
    const family = new Record(tx.findCollectionByNameOrId("families"))
    family.set("name", name)
    family.set("via_signup", true)
    tx.save(family)
    hp.addParent(tx, family.id, email, body.password, true)
  })
})

// 家人用邀请码加入，不占名额
routerAdd("POST", "/api/hp/join", (e) => {
  const hp = require(`${__hooks}/hp.js`)
  const body = new DynamicModel({ code: "", email: "", password: "" })
  e.bindBody(body)
  const code = body.code.trim().toUpperCase(), email = body.email.trim()
  return hp.run(e, (tx) => {
    if (!code) return "bad_invite"
    let family
    try {
      family = tx.findFirstRecordByFilter("families", "invite_code = {:code} && invite_expires > @now", { code })
    } catch (_) { return "bad_invite" }
    if (!email) return "invalid"
    if (body.password.length < 8) return "weak_password"
    if (tx.countRecords("parents", $dbx.hashExp({ family: family.id })) >= hp.MAX_MEMBERS) return "limit_reached"
    if (hp.emailTaken(tx, email)) return "email_taken"
    hp.addParent(tx, family.id, email, body.password, false)
  })
})

// 管理员生成邀请码：7 天有效，生成新的后旧的失效
routerAdd("POST", "/api/hp/invite", (e) => {
  if (!e.auth.getBool("is_owner")) throw new ForbiddenError()
  const family = e.app.findRecordById("families", e.auth.getString("family"))
  const code = $security.randomStringWithAlphabet(8, "ABCDEFGHJKMNPQRSTUVWXYZ23456789")
  family.set("invite_code", code)
  family.set("invite_expires", new Date(Date.now() + 7 * 86400 * 1000).toISOString())
  e.app.save(family)
  return e.json(200, { code })
}, $apis.requireAuth("parents"))

// 每个家庭的数量上限，避免有人把服务器塞满
onRecordCreateRequest((e) => {
  const max = { kids: 10, chores: 100, rewards: 100 }[e.collection.name]
  const family = e.record.getString("family")
  if (family && e.app.countRecords(e.collection.name, $dbx.hashExp({ family })) >= max) {
    throw new BadRequestError("limit_reached")
  }
  e.next()
}, "kids", "chores", "rewards")
