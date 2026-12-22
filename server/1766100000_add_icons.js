/// <reference path="../pb_data/types.d.ts" />
// 家务和奖励增加图标字段（保存图标的名字，图形在前端 js/icons.js）
migrate((app) => {
  for (const name of ["chores", "rewards"]) {
    const c = app.findCollectionByNameOrId(name)
    c.fields.add(new TextField({ name: "icon", max: 30 }))
    app.save(c)
  }
})
