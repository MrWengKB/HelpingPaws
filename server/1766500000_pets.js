/// <reference path="../pb_data/types.d.ts" />
// 宠物系统：小朋友增加星星和衣柜，新增 pets 集合。
// 星星只由服务器改：加分记录写入时增加，买宠物用品时减少（见 pb_hooks/main.pb.js）。
// 以前加过的分补发同样多的星星：按 logs 里的正数合计，兑换用掉的不扣。
migrate((app) => {
  const kids = app.findCollectionByNameOrId("kids")
  kids.fields.add(new NumberField({ name: "stars", onlyInt: true, min: 0 }))
  kids.fields.add(new JSONField({ name: "wardrobe", maxSize: 2000 })) // 已有的穿戴，所有宠物通用
  const LOCKED = " && @request.body.stars:isset = false && @request.body.wardrobe:isset = false"
  kids.createRule += LOCKED
  kids.updateRule += LOCKED
  app.save(kids)
  app.db().newQuery("UPDATE kids SET stars = (SELECT COALESCE(SUM(points_change), 0) FROM logs WHERE logs.kid_id = kids.id AND points_change > 0)").execute()

  const MY_KID = '@request.auth.collectionName = "parents" && kid_id.family = @request.auth.family'
  app.save(new Collection({
    type: "base",
    name: "pets",
    fields: [
      { type: "relation", name: "kid_id", collectionId: kids.id, required: true, maxSelect: 1, cascadeDelete: true },
      { type: "text", name: "species", required: true, max: 20 },
      { type: "text", name: "coat", required: true, max: 20 },
      { type: "text", name: "name", required: true, max: 12 },
      { type: "json", name: "state", maxSize: 20000 }, // 健康、快乐、背包等，结构见 js/pet-core.js 的 newState
      { type: "autodate", name: "created", onCreate: true },
    ],
    indexes: ["CREATE INDEX idx_pets_kid ON pets (kid_id)"],
    // 只能看；领养、喂食、购买都走 /api/hp/pet
    listRule: MY_KID, viewRule: MY_KID, createRule: null, updateRule: null, deleteRule: null,
  }))
})
