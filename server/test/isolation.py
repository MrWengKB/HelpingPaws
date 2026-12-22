"""在一次性的测试实例上检查家庭隔离和每月名额。不要对正式服务运行（会占用名额）。
用法：python3 isolation.py http://127.0.0.1:8099
测试实例需要先关掉限流（rateLimits.enabled = false）。"""
import json, sys, urllib.request, urllib.error
from concurrent.futures import ThreadPoolExecutor

BASE = sys.argv[1]
assert ":8090" not in BASE and "mrwengkb" not in BASE, "不要对正式服务运行"
bad = 0

def call(method, path, body=None, token=None):
    req = urllib.request.Request(BASE + path, method=method, data=None if body is None else json.dumps(body).encode(),
                                 headers={"Content-Type": "application/json", **({"Authorization": token} if token else {})})
    try:
        with urllib.request.urlopen(req) as r: raw = r.read(); return r.status, json.loads(raw) if raw else {}
    except urllib.error.HTTPError as e: raw = e.read(); return e.code, json.loads(raw) if raw else {}

def check(name, ok, info=""):
    global bad
    bad += not ok
    print("ok  " if ok else "FAIL", name, "" if ok else info)

rec = lambda c, i="": f"/api/collections/{c}/records" + (f"/{i}" if i else "")
def login(email):
    s, r = call("POST", "/api/collections/parents/auth-with-password", {"identity": email, "password": "test-pass-1"})
    return r["token"], r["record"]
def signup(email, fam="F"): return call("POST", "/api/hp/signup", {"family": fam, "email": email, "password": "test-pass-1"})

left0 = call("GET", "/api/hp/quota")[1]["left"]
check("名额初始 20", left0 == 20, left0)
check("弱密码", call("POST", "/api/hp/signup", {"family": "x", "email": "w@t.test", "password": "123"})[1]["message"] == "weak_password")
r = signup("not-an-email"); check("邮箱格式", r[0] == 400, r)
check("失败不占名额", call("GET", "/api/hp/quota")[1]["left"] == 20)
r = signup("a@t.test", "A"); check("注册 A", r[0] == 200, r)
r = signup("b@t.test", "B"); check("注册 B", r[0] == 200, r)
r = signup("A@t.test"); check("重复邮箱", r[0] == 400, r)
A, a = login("a@t.test"); B, b = login("b@t.test")
check("A 是管理员", a["is_owner"] and a["family"] != b["family"], a)

items = {"kids": {"name": "k", "points": 0}, "chores": {"title": "c", "points": 5}, "rewards": {"title": "r", "cost": 5}}
mine = {}
for c, d in items.items():
    s, r = call("POST", rec(c), {**d, "family": a["family"]}, A); mine[c] = r.get("id", "")
    check(f"A 建 {c}", s == 200, r)
    check(f"B 不能往 A 家建 {c}", call("POST", rec(c), {**d, "family": a["family"]}, B)[0] == 400)
    check(f"没有家庭的 {c} 被拒", call("POST", rec(c), d, B)[0] == 400)
    check(f"未登录不能建 {c}", call("POST", rec(c), {**d, "family": a["family"]})[0] == 400)
    check(f"B 看不到 A 的 {c}", call("GET", rec(c), token=B)[1]["items"] == [] and call("GET", rec(c, r["id"]), token=B)[0] == 404)
    check(f"未登录看不到 {c}", call("GET", rec(c))[1]["items"] == [])
    check(f"B 不能改删 A 的 {c}", call("PATCH", rec(c, r["id"]), {"note": "x", "name": "x"}, B)[0] == 404 and call("DELETE", rec(c, r["id"]), token=B)[0] == 404)
    check(f"A 不能把 {c} 移到 B 家", call("PATCH", rec(c, r["id"]), {"family": b["family"]}, A)[0] == 404)

def score(token, kid, delta):
    return call("POST", "/api/batch", {"requests": [
        {"method": "PATCH", "url": rec("kids", kid), "body": {"points+": delta} if delta > 0 else {"points-": -delta}},
        {"method": "POST", "url": rec("logs"), "body": {"kid_id": kid, "title": "t", "points_change": delta}}]}, token)[0]
check("A 打卡加分", score(A, mine["kids"], 5) == 200)
check("A 积分不够不能兑换", score(A, mine["kids"], -9) == 400)
check("B 不能给 A 的小孩加分", score(B, mine["kids"], 5) == 400)
check("B 不能给 A 的小孩写记录", call("POST", rec("logs"), {"kid_id": mine["kids"], "title": "t", "points_change": 1}, B)[0] == 400)
logs = call("GET", rec("logs"), token=A)[1]["items"]
check("A 积分和记录正确", len(logs) == 1 and call("GET", rec("kids", mine["kids"]), token=A)[1]["points"] == 5, logs)
check("B 看不到 A 的记录", call("GET", rec("logs"), token=B)[1]["items"] == [] and call("GET", rec("logs") + "?filter=(kid_id.name='k')", token=B)[1]["items"] == [])
check("B 展开关联也拿不到 A 的数据", "expand" not in json.dumps(call("GET", rec("parents") + "?expand=family.kids_via_family", token=B)[1].get("items", [{}])[0].get("expand", {}).get("family", {}).get("expand", {})))

check("未登录不能生成邀请码", call("POST", "/api/hp/invite")[0] == 401)
code = call("POST", "/api/hp/invite", token=A)[1]["code"]
check("B 看不到 A 的家庭和邀请码", call("GET", rec("families", a["family"]), token=B)[0] == 404)
check("错误邀请码", call("POST", "/api/hp/join", {"code": "XXXXXXXX", "email": "c@t.test", "password": "test-pass-1"})[1]["message"] == "bad_invite")
check("空邀请码", call("POST", "/api/hp/join", {"code": "", "email": "c@t.test", "password": "test-pass-1"})[1]["message"] == "bad_invite")
r = call("POST", "/api/hp/join", {"code": code.lower(), "email": "c@t.test", "password": "test-pass-1"}); check("家人用邀请码加入", r[0] == 200, r)
C, c = login("c@t.test")
check("家人能看到同一个小孩", len(call("GET", rec("kids"), token=C)[1]["items"]) == 1 and c["family"] == a["family"])
check("家人能打卡", score(C, mine["kids"], 5) == 200)
check("家人不是管理员", not c["is_owner"] and call("POST", "/api/hp/invite", token=C)[0] == 403)
check("家人不能把自己改成管理员", call("PATCH", rec("parents", c["id"]), {"is_owner": True}, C)[0] == 403)
check("家人不能移除管理员", call("DELETE", rec("parents", a["id"]), token=C)[0] == 404)
check("家人不能改家庭名", call("PATCH", rec("families", a["family"]), {"name": "x"}, C)[0] == 404)
check("B 看不到 A 家的账号", [p["id"] for p in call("GET", rec("parents"), token=B)[1]["items"]] == [b["id"]])
check("B 不能移除 A 家的家人", call("DELETE", rec("parents", c["id"]), token=B)[0] == 404)
check("管理员能改家庭名", call("PATCH", rec("families", a["family"]), {"name": "新名"}, A)[0] == 200)
check("管理员不能改名额标记", call("PATCH", rec("families", a["family"]), {"via_signup": False}, A)[0] == 404)
check("不能直接建账号或家庭", call("POST", rec("parents"), {"email": "z@t.test", "password": "test-pass-1", "passwordConfirm": "test-pass-1", "family": a["family"]}, A)[0] == 403 and call("POST", rec("families"), {"name": "z"}, A)[0] == 403)
check("管理员能移除家人", call("DELETE", rec("parents", c["id"]), token=A)[0] == 204)
r = call("GET", rec("kids"), token=C); check("移除后旧登录失效", r[0] in (401, 403) or r[1].get("items") == [], r)
check("登录不分大小写", login("A@T.test")[1]["id"] == a["id"])
new = call("POST", "/api/hp/invite", token=A)[1]["code"]
check("旧邀请码失效", new != code and call("POST", "/api/hp/join", {"code": code, "email": "d@t.test", "password": "test-pass-1"})[1]["message"] == "bad_invite")
for i in range(9): call("POST", rec("kids"), {"name": "k", "family": a["family"]}, A)
check("小孩数量上限 10", call("POST", rec("kids"), {"name": "k", "family": a["family"]}, A)[0] == 400 and call("GET", rec("kids"), token=A)[1]["totalItems"] == 10)

check("加入不占名额", call("GET", "/api/hp/quota")[1]["left"] == 18)
with ThreadPoolExecutor(30) as ex: res = list(ex.map(lambda i: signup(f"q{i}@t.test"), range(30)))
ok = sum(s == 200 for s, _ in res)
check("30 个同时注册只成功 18 个", ok == 18 and all(r["message"] == "quota_full" for s, r in res if s != 200), (ok, res))
check("名额用完", call("GET", "/api/hp/quota")[1]["left"] == 0)
print("失败数", bad); sys.exit(bool(bad))
