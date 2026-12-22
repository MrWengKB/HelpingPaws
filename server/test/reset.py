"""在一次性的测试实例上检查重设密码流程。不要对正式服务运行。
用法：python3 reset.py http://127.0.0.1:8099 超级管理员邮箱 密码（测试实例专用，关掉限流）"""
import json, sys, urllib.request, urllib.error
BASE, SU, SP = sys.argv[1:4]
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
R = "/api/collections/reset_requests/records"
def login(pw, email="r1@t.test"): return call("POST", "/api/collections/parents/auth-with-password", {"identity": email, "password": pw})
admin = call("POST", "/api/collections/_superusers/auth-with-password", {"identity": SU, "password": SP})[1]["token"]
listing = lambda: call("GET", R + "?sort=-created", token=admin)[1]["items"]

n0 = len(listing())
check("建测试账号", call("POST", "/api/hp/signup", {"family": "R", "email": "r1@t.test", "password": "old-pass-1"})[0] == 200)
old = login("old-pass-1")[1]["token"]
known = call("POST", "/api/hp/forgot", {"email": "R1@t.test", "note": "x" * 500})
unknown = call("POST", "/api/hp/forgot", {"email": "nobody@t.test"})
check("有没有注册，回应相同", known == unknown == (200, {"ok": True}), (known, unknown))
for _ in range(20): call("POST", "/api/hp/forgot", {"email": "r1@t.test"})
items = listing(); check("重复提交只留一条，未注册的不保存", len(items) == n0 + 1, items)
req = items[0]; check("待审核时没有链接", req["status"] == "pending" and not req["reset_link"] and len(req["note"]) == 200, req)
check("未登录和家长都看不到、改不了请求", all(call("GET", R, token=t)[0] == 403 and call("GET", f"{R}/{req['id']}", token=t)[0] in (403, 404) and call("PATCH", f"{R}/{req['id']}", {"status": "approved"}, t)[0] in (403, 404) for t in (None, old)))
check("家长不能直接新建请求", call("POST", R, {"status": "approved"}, old)[0] == 403)
s, a = call("PATCH", f"{R}/{req['id']}", {"status": "approved"}, admin)
check("批准后立刻得到链接", s == 200 and a["reset_link"].startswith("https://paws.mrwengkb.com/#reset="), a)
link = a["reset_link"]; tok = link.split("=")[1]
s, a = call("PATCH", f"{R}/{req['id']}", {"note": "y"}, admin); check("改其他栏位不换链接", a["reset_link"] == link)
reset = lambda t, p: call("POST", "/api/hp/reset", {"token": t, "password": p})
check("错误链接", reset("a" * 40, "new-pass-1")[1]["message"] == "bad_link" and reset("", "new-pass-1")[1]["message"] == "bad_link")
check("弱密码不消耗链接", reset(tok, "123")[1]["message"] == "weak_password")
check("用链接设新密码", reset(tok, "new-pass-1")[0] == 200)
check("新密码能登录，旧密码不能", login("new-pass-1")[0] == 200 and login("old-pass-1")[0] == 400)
r = call("GET", "/api/collections/kids/records", token=old); check("旧登录失效", call("POST", "/api/hp/invite", token=old)[0] == 401, r)
check("链接只能用一次", reset(tok, "new-pass-2")[1]["message"] == "bad_link")
check("请求变成 done 且链接已清除", listing()[0]["status"] == "done" and not listing()[0]["reset_link"])
call("POST", "/api/hp/forgot", {"email": "r1@t.test"}); req = listing()[0]
tok = call("PATCH", f"{R}/{req['id']}", {"status": "approved"}, admin)[1]["reset_link"].split("=")[1]
call("PATCH", f"{R}/{req['id']}", {"status": "rejected"}, admin)
check("改为拒绝后链接作废", reset(tok, "new-pass-3")[1]["message"] == "bad_link")
tok = call("PATCH", f"{R}/{req['id']}", {"status": "approved"}, admin)[1]["reset_link"].split("=")[1]
call("PATCH", f"{R}/{req['id']}", {"link_expires": "2020-01-01 00:00:00.000Z"}, admin)
check("过期链接无效", reset(tok, "new-pass-3")[1]["message"] == "bad_link")
print("失败数", bad); sys.exit(bool(bad))
