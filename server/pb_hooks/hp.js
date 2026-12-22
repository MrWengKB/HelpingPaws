// 家庭注册的公用函数（由 main.pb.js 引用）
const MONTHLY_FAMILIES = 20 // 每个自然月（新加坡时间）开放的家庭名额
const MAX_MEMBERS = 10
const SGT = 8 * 3600 * 1000

// 本月 1 日 00:00（新加坡时间）对应的 UTC 时间，格式与数据库一致
function monthStart(now) {
  const local = new Date(now.getTime() + SGT)
  return new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), 1) - SGT).toISOString().replace("T", " ")
}

function slotsLeft(app) {
  const used = app.countRecords("families", $dbx.exp("via_signup = TRUE AND created >= {:t}", { t: monthStart(new Date()) }))
  return Math.max(0, MONTHLY_FAMILIES - used)
}

function emailTaken(app, email) {
  try { app.findAuthRecordByEmail("parents", email); return true } catch (_) { return false }
}

function addParent(app, familyId, email, password, isOwner) {
  const p = new Record(app.findCollectionByNameOrId("parents"))
  p.set("family", familyId)
  p.set("is_owner", isOwner)
  p.setEmail(email)
  p.setEmailVisibility(true) // 只有同一个家庭的成员能看到
  p.setPassword(password)
  app.save(p)
}

// 在事务里执行 fn；fn 返回错误代码时回滚
function run(e, fn) {
  let code = ""
  try {
    e.app.runInTransaction((tx) => {
      code = fn(tx) || ""
      if (code) throw new Error(code)
    })
  } catch (err) {
    if (!code) {
      code = "invalid"
      e.app.logger().warn("hp request failed", "error", String(err))
    }
  }
  return code ? e.json(400, { status: 400, message: code, data: {} }) : e.json(200, { ok: true })
}

module.exports = { MONTHLY_FAMILIES, MAX_MEMBERS, monthStart, slotsLeft, emailTaken, addParent, run }
