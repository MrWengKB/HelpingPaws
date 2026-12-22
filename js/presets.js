/* 推荐清单：家长管理里一键导入。每项：[图标, 积分, 中文名, 中文说明, 英文名, 英文说明] */
(() => {
  'use strict';
  const daily = [
    ['teeth', 5, '早上刷牙洗脸', '起床后完成', 'Morning brush and wash', 'After getting up'],
    ['teeth', 5, '睡前刷牙洗脸', '上床前完成', 'Bedtime brush and wash', 'Before bed'],
    ['dress', 10, '自己穿衣、整理被子', '拉平盖好就可以', 'Get dressed and make the bed', 'Pulled flat is good enough'],
    ['basket', 5, '脏衣服放进洗衣篮', '换下来就放好', 'Dirty clothes in the basket', 'Right after changing'],
    ['dishes', 5, '饭后收碗筷到水槽', '顺便擦干净自己的桌面', 'Take dishes to the sink', 'And wipe your spot'],
    ['toys', 10, '睡前收好玩具和绘本', '玩具归位，书放回书架', 'Tidy toys and books', 'Toys away, books on the shelf'],
    ['backpack', 10, '整理明天的书包和水壶', '课本、文具、校服备好', 'Pack tomorrow’s school bag', 'Books, pencils, uniform, bottle'],
    ['shoes', 5, '鞋子摆进鞋柜', '进门马上做', 'Put shoes away', 'As soon as you get home'],
  ];
  const helper = [
    ['dishes', 5, '饭前摆碗筷、发纸巾', '', 'Set the table and hand out napkins', ''],
    ['plant', 10, '给小植物浇水', '', 'Water the plants', ''],
    ['wipe', 10, '用湿抹布擦桌子或茶几', '饭后或周末大扫除', 'Wipe the table', 'After meals or on weekends'],
    ['laundry', 15, '折好自己的小衣服', '从袜子、手帕、T恤开始', 'Fold your own clothes', 'Start with socks and T-shirts'],
    ['trash', 10, '扎好垃圾袋扔掉', '轻便的小垃圾', 'Tie up and take out trash', 'Light bags only'],
    ['broom', 15, '清扫碎屑', '小扫把或手持吸尘器', 'Sweep up crumbs', 'Small broom or hand vacuum'],
    ['sort', 10, '帮大人分拣衣服', '按家人分成几堆', 'Sort the clean laundry', 'One pile per person'],
    ['parcel', 10, '帮忙拿快递或整理购物袋', '拿轻的东西', 'Help with parcels or shopping', 'Light items only'],
  ];
  const rewards = [
    ['story', 30, '睡前多听一个故事', '', 'One extra bedtime story', ''],
    ['tv', 50, '多看 20 分钟动画片或游戏', '', '20 extra minutes of screen time', ''],
    ['meal', 100, '决定周末一顿饭吃什么', '早餐或晚餐', 'Choose a weekend meal', 'Breakfast or dinner'],
    ['movie', 150, '选周末全家看的电影', '', 'Pick the family movie', ''],
    ['sticker', 200, '挑一份小贴纸或小文具', '', 'Choose stickers or stationery', ''],
    ['park', 300, '公园或游乐场多玩半小时', '或一次特别出游', 'Extra half hour at the park', 'Or a special outing'],
  ];

  // 返回当前语言的待导入记录；同名（中英任一）的已有项目会跳过
  function missing(lang, chores, existingRewards) {
    const zh = lang === 'zh';
    const build = (list, existing, extra) => {
      const have = new Set(existing.map((x) => x.title));
      return list
        .filter(([, , zhName, , enName]) => !have.has(zhName) && !have.has(enName))
        .map(([icon, n, zhName, zhNote, enName, enNote]) => extra(n, { icon, title: zh ? zhName : enName, note: zh ? zhNote : enNote }));
    };
    return {
      chores: [
        ...build(daily, chores, (points, r) => ({ ...r, points, is_daily: true })),
        ...build(helper, chores, (points, r) => ({ ...r, points, is_daily: false })),
      ],
      rewards: build(rewards, existingRewards, (cost, r) => ({ ...r, cost })),
    };
  }

  // 添加家务时下拉菜单用的预设，按当前语言返回
  function chorePresets(lang) {
    const zh = lang === 'zh';
    const map = (list, isDaily) => list.map(([icon, points, zhName, zhNote, enName, enNote]) => ({ icon, points, title: zh ? zhName : enName, note: zh ? zhNote : enNote, is_daily: isDaily }));
    return { daily: map(daily, true), helper: map(helper, false) };
  }

  window.PawPresets = { missing, chorePresets };
})();
