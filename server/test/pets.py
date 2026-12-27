"""在一次性的测试实例上检查星星和宠物。不要对正式服务运行。
用法：python3 pets.py http://127.0.0.1:8099
测试实例需要先关掉限流；和 isolation.py 分开用各自的空数据库。"""
import datetime, json, sys, urllib.request, urllib.error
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
def account(email):
    assert call("POST", "/api/hp/signup", {"family": "F", "email": email, "password": "test-pass-1"})[0] == 200
    r = call("POST", "/api/collections/parents/auth-with-password", {"identity": email, "password": "test-pass-1"})[1]
    return r["token"], r["record"]["family"]
A, fa = account("pa@t.test"); B, fb = account("pb@t.test")
def newkid(t, f): return call("POST", rec("kids"), {"name": "k", "points": 0, "family": f}, t)[1]["id"]
k = newkid(A, fa); k2 = newkid(A, fa); kb = newkid(B, fb)
def score(kid, n, t=A):
    return call("POST", "/api/batch", {"requests": [
        {"method": "PATCH", "url": rec("kids", kid), "body": {"points+": n} if n > 0 else {"points-": -n}},
        {"method": "POST", "url": rec("logs"), "body": {"kid_id": kid, "title": "t", "points_change": n}}]}, t)[0]
def kid(i=None): r = call("GET", rec("kids", i or k), token=A)[1]; return r["points"], r["stars"]
today = datetime.date.today()
def pet(action, t=A, day=today, **kw): return call("POST", "/api/hp/pet", {"kid": k, "action": action, "day": str(day), **kw}, t)

check("新小朋友 0 星", kid() == (0, 0), kid())
score(k, 10); check("加 10 分得 10 星", kid() == (10, 10), kid())
score(k, -4); check("兑换只扣分不扣星", kid() == (6, 10), kid())
check("分不够时整笔取消，星星不变", score(k, -99) == 400 and kid() == (6, 10), kid())
check("失败的加分不给星", score(kb, 5) == 400)
for b in ({"stars": 999}, {"stars+": 999}, {"wardrobe": ["cape"]}):
    call("PATCH", rec("kids", k), b, A); check(f"不能直接改 {list(b)[0]}", kid() == (6, 10), kid())
check("建小朋友时不能带星星", call("POST", rec("kids"), {"name": "x", "family": fa, "stars": 5}, A)[0] == 400)
check("改名仍然可以", call("PATCH", rec("kids", k), {"name": "新名"}, A)[0] == 200)

r = pet("adopt", species="dog", coat="shiba", name="旺旺"); check("第一只免费领养", r[0] == 200 and r[1]["stars"] == 10 and r[1]["pet"]["state"]["bag"] == {"d-bone": 3}, r)
P = r[1]["pet"]["id"]
check("第二只要 100 星", pet("adopt", species="cat", coat="ginger", name="a")[1]["message"] == "not_enough")
for kw in ({"species": "dragon", "coat": "x", "name": "a"}, {"species": "cat", "coat": "shiba", "name": "a"}, {"species": "cat", "coat": "ginger", "name": " "}, {"species": "cat", "coat": "ginger", "name": "字" * 13}, {"species": "constructor", "coat": "name", "name": "a"}):
    check(f"领养参数不对 {kw['species']}", pet("adopt", **kw)[1]["message"] == "invalid")
r = pet("use", pet=P, item="d-bone"); check("喂食", r[1]["event"]["code"] == "eat" and r[1]["pet"]["state"]["bag"]["d-bone"] == 2, r)
check("没有的东西不能用", pet("use", pet=P, item="d-steak")[0] == 400)
check("不能买别的动物的东西", pet("buy", pet=P, item="fish")[0] == 400)
r = pet("buy", pet=P, item="d-steak"); check("星星不够", r[1]["message"] == "not_enough", r)
r = pet("buy", pet=P, item="d-pumpkin"); check("买食物扣星不扣分", r[0] == 200 and kid() == (6, 0), (r, kid()))
check("升级送的不能买", pet("buy", pet=P, item="crown")[0] == 400)
check("没有的穿戴不能穿", pet("wear", pet=P, item="cape")[0] == 400)
score(k, 500)
r = pet("buy", pet=P, item="cape"); check("买披风并穿上", r[1]["wardrobe"] == ["cape"] and r[1]["pet"]["state"]["worn"] == {"back": "cape"}, r)
check("不能重复买", pet("buy", pet=P, item="cape")[1]["message"] == "owned")
r = pet("adopt", species="capybara", coat="brown", name="豚豚"); P2 = r[1]["pet"]["id"]; check("第二只扣 100 星", r[1]["stars"] == 340, r)
r = pet("wear", pet=P2, item="cape"); check("披风水豚也能穿", r[1]["pet"]["state"]["worn"] == {"back": "cape"}, r)
r = pet("wear", pet=P2, item="cape"); check("脱下", r[1]["pet"]["state"]["worn"] == {}, r)
for _ in range(8): r = pet("cuddle", pet=P2)
check("摸摸 8 次", r[1]["event"] == {"code": "cuddle", "love": 1}, r)
check("第 9 次不再加", pet("cuddle", pet=P2)[1]["event"]["code"] == "cuddleMax")
r = pet("visit", pet=P2, day=today + datetime.timedelta(1)); check("第二天回来有奖励", r[1]["event"]["code"] == "back" and r[1]["pet"]["state"]["day"]["cuddles"] == 0, r)
check("日期倒退不重复领", pet("visit", pet=P2)[1]["event"]["code"] == "")
check("日期太远被拒", pet("visit", pet=P2, day="2020-01-01")[0] == 400 and pet("visit", pet=P2, day="x")[0] == 400)
check("未知动作被拒", pet("hack", pet=P2, item="cape")[0] == 400)

s0 = kid()[1]
with ThreadPoolExecutor(20) as ex: res = list(ex.map(lambda _: pet("buy", pet=P, item="d-steak")[0], range(40)))
ok = res.count(200); check("40 个同时购买，星星算得对", ok == s0 // 15 and kid()[1] == s0 - 15 * ok, (s0, ok, kid()))
with ThreadPoolExecutor(10) as ex: list(ex.map(lambda i: score(k, 5) if i % 2 else pet("cuddle", pet=P), range(20)))
check("一边加分一边玩，星星不丢", kid()[1] == s0 - 15 * ok + 50, kid())

check("B 看不到 A 的宠物", call("GET", rec("pets"), token=B)[1]["items"] == [] and call("GET", rec("pets", P), token=B)[0] == 404)
check("B 不能动 A 的宠物", pet("cuddle", B, pet=P)[0] == 400 and pet("adopt", B, species="cat", coat="ginger", name="a")[0] == 400)
check("B 用自己的小孩也不能动 A 的宠物", call("POST", "/api/hp/pet", {"kid": kb, "pet": P, "action": "cuddle", "day": str(today)}, B)[0] == 400)
check("兄弟姐妹的宠物不能混用", call("POST", "/api/hp/pet", {"kid": k2, "pet": P, "action": "cuddle", "day": str(today)}, A)[0] == 400)
check("未登录不行", pet("cuddle", None, pet=P)[0] == 401)
check("不能绕过接口改宠物", call("PATCH", rec("pets", P), {"name": "x"}, A)[0] == 403 and call("POST", rec("pets"), {"kid_id": k, "species": "cat", "coat": "ginger", "name": "x"}, A)[0] == 403 and call("DELETE", rec("pets", P), token=A)[0] == 403)
check("删除小朋友时宠物一起删除", call("DELETE", rec("kids", k), token=A)[0] == 204 and call("GET", rec("pets"), token=A)[1]["items"] == [])
print("失败数", bad); sys.exit(bool(bad))
