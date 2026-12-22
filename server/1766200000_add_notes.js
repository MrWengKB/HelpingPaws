/// <reference path="../pb_data/types.d.ts" />
// 家务和奖励增加可选的说明文字
migrate((app) => {
  for (const name of ["chores", "rewards"]) {
    const c = app.findCollectionByNameOrId(name)
    c.fields.add(new TextField({ name: "note", max: 100 }))
    app.save(c)
  }
})
