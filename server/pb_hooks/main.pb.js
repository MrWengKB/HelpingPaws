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

// 忘记密码：只记录请求，等站长审核。无论邮箱有没有注册，都返回同样的结果。
// 没注册的邮箱不保存；同一账号同时只有一条待审核，所以大量提交也不会堆积。
routerAdd("POST", "/api/hp/forgot", (e) => {
  const body = new DynamicModel({ email: "", note: "" })
  e.bindBody(body)
  try {
    const account = e.app.findAuthRecordByEmail("parents", body.email.trim())
    if (e.app.countRecords("reset_requests", $dbx.hashExp({ account: account.id, status: "pending" })) === 0) {
      const r = new Record(e.app.findCollectionByNameOrId("reset_requests"))
      r.set("account", account.id)
      r.set("email", account.email())
      r.set("note", body.note.trim().slice(0, 200))
      r.set("status", "pending")
      e.app.save(r)
    }
  } catch (_) {}
  return e.json(200, { ok: true })
})

// 站长在后台把 status 改成 approved 时，生成 3 天有效的一次性链接
onRecordUpdateRequest((e) => {
  const status = e.record.getString("status")
  if (status !== e.record.original().getString("status")) {
    const approved = status === "approved"
    e.record.set("reset_link", approved ? `${e.app.settings().meta.appURL}/#reset=${$security.randomString(40)}` : "")
    e.record.set("link_expires", approved ? new Date(Date.now() + 3 * 86400 * 1000).toISOString() : "")
  }
  e.next()
}, "reset_requests")

// 用链接设新密码；成功后链接作废，该账号在所有设备上的旧登录也失效
routerAdd("POST", "/api/hp/reset", (e) => {
  const hp = require(`${__hooks}/hp.js`)
  const body = new DynamicModel({ token: "", password: "" })
  e.bindBody(body)
  return hp.run(e, (tx) => {
    if (body.token.length !== 40) return "bad_link"
    if (body.password.length < 8) return "weak_password"
    let r
    try {
      r = tx.findFirstRecordByFilter("reset_requests", "status = 'approved' && link_expires > @now && reset_link = {:link}",
        { link: `${tx.settings().meta.appURL}/#reset=${body.token}` })
    } catch (_) { return "bad_link" }
    const account = tx.findRecordById("parents", r.getString("account"))
    account.setPassword(body.password)
    tx.save(account)
    r.set("status", "done")
    r.set("reset_link", "")
    tx.save(r)
  })
})
