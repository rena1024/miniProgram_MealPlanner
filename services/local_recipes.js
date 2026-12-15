// services/local_recipes.js
// Paste your JSON list of recipes here
const localRecipes = [
    {
        "id": "local_001",
        "name": "红豆沙",
        "category": "甜品",
        "cuisineType": "中餐",
        "difficulty": 2,
        "time": 40,
        "calories": 220,
        "healthy": true,
        "ingredients": ["红豆", "冰糖", "水"],
        "steps": ["红豆浸泡", "煮至软烂", "加糖搅匀"]
    },
    {
        "id": "local_002",
        "name": "银耳雪梨羹",
        "category": "甜品",
        "cuisineType": "中餐",
        "difficulty": 2,
        "time": 60,
        "calories": 150,
        "healthy": true,
        "ingredients": ["银耳", "雪梨", "冰糖", "枸杞", "水"],
        "steps": ["银耳泡发", "切梨", "与枸杞煮至软糯"]
    },
    {
        "id": "local_003",
        "name": "芒果布丁",
        "category": "甜品",
        "cuisineType": "中餐",
        "difficulty": 2,
        "time": 20,
        "calories": 260,
        "healthy": false,
        "ingredients": ["芒果", "牛奶", "淡奶油", "吉利丁", "糖"],
        "steps": ["溶吉利丁", "加奶煮热", "混合芒果泥", "冷藏成型"]
    },
    {
        "id": "local_004",
        "name": "西米露",
        "category": "甜品",
        "cuisineType": "中餐",
        "difficulty": 2,
        "time": 25,
        "calories": 280,
        "healthy": false,
        "ingredients": ["西米", "椰奶", "糖", "水"],
        "steps": ["煮西米", "冲凉水", "与椰奶混合"]
    },
    {
        "id": "local_005",
        "name": "杨枝甘露",
        "category": "甜品",
        "cuisineType": "中餐",
        "difficulty": 3,
        "time": 30,
        "calories": 350,
        "healthy": false,
        "ingredients": ["芒果", "西柚", "西米", "椰奶", "淡奶"],
        "steps": ["煮西米", "芒果打泥", "混合果肉与椰奶"]
    },
    {
        "id": "local_006",
        "name": "绿豆沙",
        "category": "甜品",
        "cuisineType": "中餐",
        "difficulty": 1,
        "time": 30,
        "calories": 190,
        "healthy": true,
        "ingredients": ["绿豆", "冰糖", "水"],
        "steps": ["煮绿豆", "搅打成泥", "加糖煮匀"]
    },
    {
        "id": "local_007",
        "name": "红糖糍粑",
        "category": "甜品",
        "cuisineType": "中餐",
        "difficulty": 2,
        "time": 20,
        "calories": 320,
        "healthy": false,
        "ingredients": ["糯米糍粑", "红糖", "黄豆粉"],
        "steps": ["煎糍粑", "熬红糖汁", "裹黄豆粉"]
    },
    {
        "id": "local_008",
        "name": "爆浆奶香紫米露",
        "category": "甜品",
        "cuisineType": "中餐",
        "difficulty": 3,
        "time": 45,
        "calories": 310,
        "healthy": false,
        "ingredients": ["黑糯米", "椰奶", "牛奶", "糖"],
        "steps": ["煮紫米", "加入椰奶", "调甜度"]
    },
    {
        "id": "local_009",
        "name": "椰汁芒果糯米饭",
        "category": "甜品",
        "cuisineType": "东南亚",
        "difficulty": 3,
        "time": 40,
        "calories": 420,
        "healthy": false,
        "ingredients": ["糯米", "芒果", "椰奶", "糖", "盐"],
        "steps": ["蒸糯米", "加椰奶", "配芒果"]
    },
    {
        "id": "local_010",
        "name": "水果捞",
        "category": "甜品",
        "cuisineType": "中餐",
        "difficulty": 1,
        "time": 10,
        "calories": 280,
        "healthy": true,
        "ingredients": ["西瓜", "草莓", "芒果", "椰奶", "淡奶"],
        "steps": ["切水果", "倒椰奶", "拌匀"]
    },
    {
        "id": "local_011",
        "name": "红糖冰粉",
        "category": "甜品",
        "cuisineType": "中餐",
        "difficulty": 1,
        "time": 15,
        "calories": 160,
        "healthy": true,
        "ingredients": ["冰粉粉", "红糖", "花生碎", "葡萄干"],
        "steps": ["调冰粉水", "冷藏", "浇红糖"]
    },
    {
        "id": "local_012",
        "name": "奶茶冻",
        "category": "甜品",
        "cuisineType": "中餐",
        "difficulty": 1,
        "time": 20,
        "calories": 250,
        "healthy": false,
        "ingredients": ["红茶", "牛奶", "吉利丁", "糖"],
        "steps": ["煮奶茶", "加入吉利丁", "冷藏成型"]
    },
    {
        "id": "local_013",
        "name": "焦糖布丁",
        "category": "甜品",
        "cuisineType": "法式",
        "difficulty": 2,
        "time": 40,
        "calories": 300,
        "healthy": false,
        "ingredients": ["鸡蛋", "牛奶", "糖", "香草"],
        "steps": ["做焦糖", "混合蛋奶液", "水浴烤"]
    },
    {
        "id": "local_014",
        "name": "可可布朗尼",
        "category": "烘焙",
        "cuisineType": "美式",
        "difficulty": 2,
        "time": 35,
        "calories": 480,
        "healthy": false,
        "ingredients": ["巧克力", "黄油", "糖", "鸡蛋", "低粉"],
        "steps": ["融巧克力", "拌面糊", "烤制"]
    },
    {
        "id": "local_015",
        "name": "提拉米苏",
        "category": "甜品",
        "cuisineType": "意式",
        "difficulty": 3,
        "time": 30,
        "calories": 450,
        "healthy": false,
        "ingredients": ["马斯卡彭", "咖啡", "可可粉", "手指饼"],
        "steps": ["打奶油奶酪", "浸咖啡", "分层组合"]
    },
    {
        "id": "local_016",
        "name": "草莓奶昔",
        "category": "甜品",
        "cuisineType": "美式",
        "difficulty": 1,
        "time": 5,
        "calories": 260,
        "healthy": false,
        "ingredients": ["草莓", "牛奶", "冰淇淋"],
        "steps": ["全部搅拌"]
    },
    {
        "id": "local_017",
        "name": "巧克力慕斯",
        "category": "甜品",
        "cuisineType": "法式",
        "difficulty": 2,
        "time": 20,
        "calories": 380,
        "healthy": false,
        "ingredients": ["巧克力", "淡奶油", "糖", "蛋白"],
        "steps": ["融巧克力", "打发奶油", "混合冷藏"]
    },
    {
        "id": "local_018",
        "name": "芝士蛋糕",
        "category": "烘焙",
        "cuisineType": "美式",
        "difficulty": 3,
        "time": 60,
        "calories": 520,
        "healthy": false,
        "ingredients": ["奶油奶酪", "鸡蛋", "饼干", "黄油", "糖"],
        "steps": ["压底", "搅拌奶酪糊", "烤制"]
    },
    {
        "id": "local_019",
        "name": "柠檬冻",
        "category": "甜品",
        "cuisineType": "中餐",
        "difficulty": 1,
        "time": 10,
        "calories": 90,
        "healthy": true,
        "ingredients": ["柠檬汁", "蜂蜜", "吉利丁"],
        "steps": ["融吉利丁", "混合柠檬水", "冷藏"]
    },
    {
        "id": "local_020",
        "name": "芋圆",
        "category": "甜品",
        "cuisineType": "中餐",
        "difficulty": 2,
        "time": 30,
        "calories": 300,
        "healthy": false,
        "ingredients": ["芋头", "木薯粉", "糖"],
        "steps": ["蒸芋头", "揉面团", "搓圆煮熟"]
    },

    {
        "id": "local_021",
        "name": "珍珠奶茶",
        "category": "饮品",
        "cuisineType": "中餐",
        "difficulty": 2,
        "time": 25,
        "calories": 350,
        "healthy": false,
        "ingredients": ["珍珠", "红茶", "牛奶", "糖"],
        "steps": ["煮珍珠", "泡红茶", "混合奶茶"]
    },
    {
        "id": "local_022",
        "name": "椰奶冻",
        "category": "甜品",
        "cuisineType": "中餐",
        "difficulty": 1,
        "time": 15,
        "calories": 180,
        "healthy": true,
        "ingredients": ["椰奶", "牛奶", "吉利丁", "糖"],
        "steps": ["煮奶液", "加吉利丁", "冷藏"]
    },
    {
        "id": "local_023",
        "name": "椰香小方",
        "category": "甜品",
        "cuisineType": "中餐",
        "difficulty": 2,
        "time": 25,
        "calories": 280,
        "healthy": false,
        "ingredients": ["椰浆", "牛奶", "糖", "玉米淀粉", "椰蓉"],
        "steps": ["煮浆糊", "放凉切块", "滚椰蓉"]
    },
    {
        "id": "local_024",
        "name": "巧克力饼干",
        "category": "烘焙",
        "cuisineType": "美式",
        "difficulty": 2,
        "time": 20,
        "calories": 420,
        "healthy": false,
        "ingredients": ["黄油", "糖", "鸡蛋", "面粉", "可可粉"],
        "steps": ["打发黄油", "混合面团", "烤制"]
    },
    {
        "id": "local_025",
        "name": "葡式蛋挞",
        "category": "烘焙",
        "cuisineType": "葡式",
        "difficulty": 3,
        "time": 40,
        "calories": 380,
        "healthy": false,
        "ingredients": ["蛋挞皮", "淡奶油", "牛奶", "糖"],
        "steps": ["调挞液", "倒入饼皮", "烤制"]
    },
    {
        "id": "local_026",
        "name": "牛奶炖蛋",
        "category": "甜品",
        "cuisineType": "中餐",
        "difficulty": 1,
        "time": 15,
        "calories": 200,
        "healthy": true,
        "ingredients": ["牛奶", "鸡蛋", "糖"],
        "steps": ["混合牛奶蛋液", "蒸熟"]
    },
    {
        "id": "local_027",
        "name": "蜂蜜柚子冻",
        "category": "甜品",
        "cuisineType": "中餐",
        "difficulty": 1,
        "time": 10,
        "calories": 120,
        "healthy": true,
        "ingredients": ["柚子茶", "吉利丁", "水"],
        "steps": ["融吉利丁", "混合柚子茶", "冷藏"]
    },
    {
        "id": "local_028",
        "name": "香蕉煎饼",
        "category": "甜品",
        "cuisineType": "东南亚",
        "difficulty": 1,
        "time": 10,
        "calories": 260,
        "healthy": false,
        "ingredients": ["香蕉", "鸡蛋", "面粉"],
        "steps": ["调面糊", "煎熟"]
    },
    {
        "id": "local_029",
        "name": "红豆双皮奶",
        "category": "甜品",
        "cuisineType": "中餐",
        "difficulty": 3,
        "time": 35,
        "calories": 300,
        "healthy": false,
        "ingredients": ["牛奶", "蛋清", "糖", "红豆"],
        "steps": ["做奶皮", "加蛋清蒸", "配红豆"]
    },
    {
        "id": "local_030",
        "name": "奶香玉米布丁",
        "category": "甜品",
        "cuisineType": "中餐",
        "difficulty": 2,
        "time": 20,
        "calories": 260,
        "healthy": true,
        "ingredients": ["甜玉米", "牛奶", "糖", "吉利丁"],
        "steps": ["打玉米泥", "煮奶液", "冷藏成型"]
    },

    {
        "id": "local_031",
        "name": "南瓜羹",
        "category": "甜品",
        "cuisineType": "中餐",
        "difficulty": 1,
        "time": 20,
        "calories": 110,
        "healthy": true,
        "ingredients": ["南瓜", "牛奶", "糖"],
        "steps": ["蒸南瓜", "搅成泥", "加奶煮匀"]
    },
    {
        "id": "local_032",
        "name": "白凉粉水果杯",
        "category": "甜品",
        "cuisineType": "中餐",
        "difficulty": 1,
        "time": 10,
        "calories": 160,
        "healthy": true,
        "ingredients": ["白凉粉", "糖", "水果"],
        "steps": ["冲凉粉", "冷藏", "加水果"]
    },
    {
        "id": "local_033",
        "name": "酸奶杯",
        "category": "甜品",
        "cuisineType": "中餐",
        "difficulty": 1,
        "time": 5,
        "calories": 180,
        "healthy": true,
        "ingredients": ["酸奶", "燕麦", "水果"],
        "steps": ["分层摆放"]
    },
    {
        "id": "local_034",
        "name": "红枣银耳羹",
        "category": "甜品",
        "cuisineType": "中餐",
        "difficulty": 2,
        "time": 50,
        "calories": 160,
        "healthy": true,
        "ingredients": ["银耳", "红枣", "冰糖"],
        "steps": ["煮银耳", "加枣和糖", "煮至浓稠"]
    },
    {
        "id": "local_035",
        "name": "抹茶牛奶冻",
        "category": "甜品",
        "cuisineType": "日式",
        "difficulty": 2,
        "time": 15,
        "calories": 230,
        "healthy": false,
        "ingredients": ["抹茶粉", "牛奶", "吉利丁", "糖"],
        "steps": ["加热牛奶", "融抹茶与吉利丁", "冷藏"]
    },
    {
        "id": "local_036",
        "name": "红糖姜撞奶",
        "category": "甜品",
        "cuisineType": "中餐",
        "difficulty": 3,
        "time": 10,
        "calories": 200,
        "healthy": true,
        "ingredients": ["牛奶", "姜汁", "红糖"],
        "steps": ["取姜汁", "加热牛奶", "冲入定型"]
    },
    {
        "id": "local_037",
        "name": "水果酸奶冰棒",
        "category": "甜品",
        "cuisineType": "中餐",
        "difficulty": 1,
        "time": 5,
        "calories": 120,
        "healthy": true,
        "ingredients": ["酸奶", "水果"],
        "steps": ["倒入冰棍模具并冷冻"]
    },
    {
        "id": "local_038",
        "name": "香蕉船",
        "category": "甜品",
        "cuisineType": "美式",
        "difficulty": 1,
        "time": 5,
        "calories": 350,
        "healthy": false,
        "ingredients": ["香蕉", "冰淇淋", "巧克力酱"],
        "steps": ["切香蕉", "放冰淇淋", "淋酱"]
    },
    {
        "id": "local_039",
        "name": "奶油泡芙",
        "category": "烘焙",
        "cuisineType": "法式",
        "difficulty": 3,
        "time": 45,
        "calories": 380,
        "healthy": false,
        "ingredients": ["黄油", "面粉", "鸡蛋", "淡奶油"],
        "steps": ["煮面糊", "挤泡芙", "烤制", "夹奶油"]
    },
    {
        "id": "local_040",
        "name": "提子蛋糕",
        "category": "烘焙",
        "cuisineType": "中餐",
        "difficulty": 2,
        "time": 40,
        "calories": 320,
        "healthy": false,
        "ingredients": ["鸡蛋", "面粉", "糖", "葡萄干"],
        "steps": ["打发蛋糊", "加入葡萄干", "烤制"]
    },
    {
        "id": "local_041",
        "name": "芝麻糊",
        "category": "甜品",
        "cuisineType": "中餐",
        "difficulty": 1,
        "time": 15,
        "calories": 180,
        "healthy": true,
        "ingredients": ["黑芝麻", "糯米", "糖"],
        "steps": ["炒芝麻", "打粉", "煮成糊"]
    },
    {
        "id": "local_042",
        "name": "木瓜牛奶",
        "category": "甜品",
        "cuisineType": "中餐",
        "difficulty": 1,
        "time": 5,
        "calories": 160,
        "healthy": true,
        "ingredients": ["木瓜", "牛奶"],
        "steps": ["搅拌即可"]
    },
    {
        "id": "local_043",
        "name": "水果布丁",
        "category": "甜品",
        "cuisineType": "中餐",
        "difficulty": 1,
        "time": 15,
        "calories": 200,
        "healthy": false,
        "ingredients": ["布丁粉", "水果"],
        "steps": ["煮布丁液", "冷藏", "加水果"]
    },
    {
        "id": "local_044",
        "name": "奥利奥奶昔",
        "category": "甜品",
        "cuisineType": "美式",
        "difficulty": 1,
        "time": 5,
        "calories": 320,
        "healthy": false,
        "ingredients": ["奥利奥", "牛奶", "冰淇淋"],
        "steps": ["搅拌即可"]
    },
    {
        "id": "local_045",
        "name": "酒酿丸子",
        "category": "甜品",
        "cuisineType": "中餐",
        "difficulty": 1,
        "time": 10,
        "calories": 220,
        "healthy": true,
        "ingredients": ["酒酿", "小汤圆", "糖"],
        "steps": ["煮汤圆", "加酒酿"]
    },
    {
        "id": "local_046",
        "name": "桂花酒酿蛋",
        "category": "甜品",
        "cuisineType": "中餐",
        "difficulty": 1,
        "time": 10,
        "calories": 240,
        "healthy": true,
        "ingredients": ["酒酿", "鸡蛋", "桂花"],
        "steps": ["煮酒酿", "打蛋煮匀"]
    },
    {
        "id": "local_047",
        "name": "香蕉巧克力片",
        "category": "甜品",
        "cuisineType": "中餐",
        "difficulty": 1,
        "time": 5,
        "calories": 200,
        "healthy": false,
        "ingredients": ["香蕉", "黑巧克力"],
        "steps": ["香蕉切片", "蘸巧克力"]
    },
    {
        "id": "local_048",
        "name": "牛奶小方",
        "category": "甜品",
        "cuisineType": "中餐",
        "difficulty": 2,
        "time": 20,
        "calories": 260,
        "healthy": false,
        "ingredients": ["牛奶", "糖", "玉米淀粉", "椰蓉"],
        "steps": ["煮奶糊", "冷藏切块", "滚椰蓉"]
    },
    {
        "id": "local_049",
        "name": "芝士焗红薯",
        "category": "甜品",
        "cuisineType": "中餐",
        "difficulty": 1,
        "time": 20,
        "calories": 280,
        "healthy": true,
        "ingredients": ["红薯", "芝士", "牛奶"],
        "steps": ["蒸红薯", "压泥", "撒芝士焗烤"]
    },
    {
        "id": "local_050",
        "name": "椰汁糕",
        "category": "甜品",
        "cuisineType": "中餐",
        "difficulty": 2,
        "time": 15,
        "calories": 200,
        "healthy": false,
        "ingredients": ["椰浆", "牛奶", "糖", "吉利丁"],
        "steps": ["煮奶液", "冷藏成型"]
    },
    {
        "id": "local_051",
        "name": "黑糖奶冻",
        "category": "甜品",
        "cuisineType": "中餐",
        "difficulty": 2,
        "time": 10,
        "calories": 250,
        "healthy": false,
        "ingredients": ["牛奶", "黑糖", "吉利丁"],
        "steps": ["加热牛奶", "融吉利丁", "冷藏"]
    },
    {
        "id": "local_052",
        "name": "抹茶冰淇淋",
        "category": "甜品",
        "cuisineType": "日式",
        "difficulty": 2,
        "time": 20,
        "calories": 320,
        "healthy": false,
        "ingredients": ["淡奶油", "牛奶", "抹茶粉", "糖"],
        "steps": ["煮奶液", "冷冻搅拌"]
    },
    {
        "id": "local_053",
        "name": "柠檬蜂蜜饮",
        "category": "甜品",
        "cuisineType": "中餐",
        "difficulty": 1,
        "time": 5,
        "calories": 80,
        "healthy": true,
        "ingredients": ["柠檬", "蜂蜜", "水"],
        "steps": ["切柠檬", "加蜂蜜和水"]
    },
    {
        "id": "local_054",
        "name": "鲜芋仙综合芋圆",
        "category": "甜品",
        "cuisineType": "中餐",
        "difficulty": 3,
        "time": 45,
        "calories": 420,
        "healthy": false,
        "ingredients": ["芋头", "南瓜", "木薯粉", "西米", "椰奶"],
        "steps": ["做芋圆地瓜圆", "煮西米", "加椰奶"]
    },
    {
        "id": "local_055",
        "name": "蓝莓酸奶冰沙",
        "category": "甜品",
        "cuisineType": "中餐",
        "difficulty": 1,
        "time": 5,
        "calories": 150,
        "healthy": true,
        "ingredients": ["蓝莓", "酸奶", "蜂蜜"],
        "steps": ["搅拌即可"]
    },
    {
        "id": "local_056",
        "name": "豆花",
        "category": "甜品",
        "cuisineType": "中餐",
        "difficulty": 3,
        "time": 40,
        "calories": 180,
        "healthy": true,
        "ingredients": ["黄豆", "葡萄糖酸内酯", "糖水"],
        "steps": ["磨豆浆", "点浆", "配糖水"]
    },
    {
        "id": "local_057",
        "name": "椰汁芋头西米露",
        "category": "甜品",
        "cuisineType": "中餐",
        "difficulty": 3,
        "time": 40,
        "calories": 330,
        "healthy": false,
        "ingredients": ["芋头", "西米", "椰奶", "糖"],
        "steps": ["煮西米", "煮芋头", "加椰奶"]
    },
    {
        "id": "local_058",
        "name": "华夫饼",
        "category": "烘焙",
        "cuisineType": "美式",
        "difficulty": 2,
        "time": 15,
        "calories": 380,
        "healthy": false,
        "ingredients": ["鸡蛋", "面粉", "牛奶", "黄油"],
        "steps": ["调面糊", "烤制"]
    },
    {
        "id": "local_059",
        "cuisineType": "中餐",
        "name": "康师傅红烧牛肉面",
        "category": "速食",
        "difficulty": 1,
        "time": 10,
        "calories": 510,
        "healthy": false,
        "ingredients": ["开水"],
        "steps": []
    },
    {
        "id": "local_060",
        "cuisineType": "中餐",
        "name": "统一老坛酸菜牛肉面",
        "category": "速食",
        "difficulty": 1,
        "time": 10,
        "calories": 480,
        "healthy": false,
        "ingredients": ["开水"],
        "steps": []
    },
    {
        "id": "local_061",
        "cuisineType": "中餐",
        "name": "今麦郎拉面伴侣香辣牛肉面",
        "category": "速食",
        "difficulty": 1,
        "time": 10,
        "calories": 520,
        "healthy": false,
        "ingredients": ["开水"],
        "steps": []
    },
    {
        "id": "local_062",
        "cuisineType": "中餐",
        "name": "白家陈记酸辣粉",
        "category": "速食",
        "difficulty": 1,
        "time": 10,
        "calories": 435,
        "healthy": false,
        "ingredients": ["开水"],
        "steps": []
    },
    {
        "id": "local_063",
        "cuisineType": "中餐",
        "name": "好欢螺螺蛳粉",
        "category": "速食",
        "difficulty": 1,
        "time": 10,
        "calories": 560,
        "healthy": false,
        "ingredients": ["开水"],
        "steps": []
    },
    {
        "id": "local_064",
        "cuisineType": "中餐",
        "name": "螺霸王螺蛳粉",
        "category": "速食",
        "difficulty": 1,
        "time": 10,
        "calories": 585,
        "healthy": false,
        "ingredients": ["开水"],
        "steps": []
    },
    {
        "id": "local_065",
        "cuisineType": "中餐",
        "name": "海底捞自热火锅",
        "category": "速食",
        "difficulty": 1,
        "time": 10,
        "calories": 720,
        "healthy": false,
        "ingredients": ["开水"],
        "steps": []
    },
    {
        "id": "local_066",
        "cuisineType": "中餐",
        "name": "海底捞番茄自热米饭",
        "category": "速食",
        "difficulty": 1,
        "time": 10,
        "calories": 630,
        "healthy": false,
        "ingredients": ["开水"],
        "steps": []
    },
    {
        "id": "local_067",
        "cuisineType": "中餐",
        "name": "自嗨锅麻辣牛肉自热火锅",
        "category": "速食",
        "difficulty": 1,
        "time": 10,
        "calories": 780,
        "healthy": false,
        "ingredients": ["开水"],
        "steps": []
    },
    {
        "id": "local_068",
        "cuisineType": "中餐",
        "name": "霸蛮酸汤肥牛粉",
        "category": "速食",
        "difficulty": 1,
        "time": 10,
        "calories": 510,
        "healthy": false,
        "ingredients": ["开水"],
        "steps": []
    },
    {
        "id": "local_069",
        "cuisineType": "中餐",
        "name": "五叔拌面（香辣味）",
        "category": "速食",
        "difficulty": 1,
        "time": 10,
        "calories": 610,
        "healthy": false,
        "ingredients": ["开水"],
        "steps": []
    },
    {
        "id": "local_070",
        "cuisineType": "中餐",
        "name": "臭宝螺蛳粉",
        "category": "速食",
        "difficulty": 1,
        "time": 10,
        "calories": 565,
        "healthy": false,
        "ingredients": ["开水"],
        "steps": []
    },
    {
        "id": "local_071",
        "cuisineType": "中餐",
        "name": "霸蛮湖南米粉（原味）",
        "category": "速食",
        "difficulty": 1,
        "time": 10,
        "calories": 470,
        "healthy": false,
        "ingredients": ["开水"],
        "steps": []
    },
    {
        "id": "local_072",
        "cuisineType": "中餐",
        "name": "白家阿宽红油面皮",
        "category": "速食",
        "difficulty": 1,
        "time": 10,
        "calories": 550,
        "healthy": false,
        "ingredients": ["开水"],
        "steps": []
    },
    {
        "id": "local_073",
        "cuisineType": "中餐",
        "name": "阿宽重庆小面",
        "category": "速食",
        "difficulty": 1,
        "time": 10,
        "calories": 590,
        "healthy": false,
        "ingredients": ["开水"],
        "steps": []
    },
    {
        "id": "local_074",
        "cuisineType": "中餐",
        "name": "良品铺子土豆粉速食",
        "category": "速食",
        "difficulty": 1,
        "time": 10,
        "calories": 520,
        "healthy": false,
        "ingredients": ["开水"],
        "steps": []
    },
    {
        "id": "local_075",
        "cuisineType": "中餐",
        "name": "福忠锅贴速食拌面",
        "category": "速食",
        "difficulty": 1,
        "time": 10,
        "calories": 600,
        "healthy": false,
        "ingredients": ["开水"],
        "steps": []
    },
    {
        "id": "local_076",
        "cuisineType": "中餐",
        "name": "青岛辣鲜生海鲜面",
        "category": "速食",
        "difficulty": 1,
        "time": 10,
        "calories": 505,
        "healthy": false,
        "ingredients": ["开水"],
        "steps": []
    },
    {
        "id": "local_077",
        "cuisineType": "中餐",
        "name": "汤达人日式豚骨拉面",
        "category": "速食",
        "difficulty": 1,
        "time": 10,
        "calories": 530,
        "healthy": false,
        "ingredients": ["开水"],
        "steps": []
    },
    {
        "id": "local_078",
        "name": "糖醋里脊",
        "category": "家常",
        "cuisineType": "中餐",
        "difficulty": 3,
        "time": 25,
        "calories": 450,
        "healthy": false,
        "ingredients": [
            "猪里脊",
            "糖",
            "醋",
            "盐",
            "淀粉",
            "油",
            "番茄酱"
        ],
        "steps": [
            "里脊切条裹淀粉炸至金黄",
            "调糖醋番茄酱",
            "下里脊翻炒出锅"
        ]
    },
    {
        "id": "local_079",
        "name": "红烧鸡块",
        "category": "家常",
        "cuisineType": "中餐",
        "difficulty": 3,
        "time": 30,
        "calories": 400,
        "healthy": true,
        "ingredients": [
            "鸡块",
            "姜",
            "葱",
            "生抽",
            "老抽",
            "糖",
            "盐",
            "油"
        ],
        "steps": [
            "鸡块煎香",
            "加入调料炖 20 分钟出锅"
        ]
    },
    {
        "id": "local_080",
        "name": "蚝油牛肉",
        "category": "家常",
        "cuisineType": "中餐",
        "difficulty": 3,
        "time": 20,
        "calories": 450,
        "healthy": true,
        "ingredients": [
            "牛肉片",
            "洋葱",
            "青椒",
            "蚝油",
            "盐",
            "油",
            "黑胡椒"
        ],
        "steps": [
            "牛肉片腌制",
            "炒洋葱青椒",
            "加入牛肉翻炒调味出锅"
        ]
    },
    {
        "id": "local_081",
        "name": "葱爆羊肉",
        "category": "家常",
        "cuisineType": "中餐",
        "difficulty": 3,
        "time": 25,
        "calories": 500,
        "healthy": true,
        "ingredients": [
            "羊肉片",
            "葱",
            "姜",
            "生抽",
            "盐",
            "油"
        ],
        "steps": [
            "羊肉片腌制",
            "炒葱姜",
            "加入羊肉翻炒调味出锅"
        ]
    },
    {
        "id": "local_082",
        "name": "麻婆豆腐",
        "category": "川菜",
        "cuisineType": "中餐",
        "difficulty": 3,
        "time": 20,
        "calories": 250,
        "healthy": true,
        "ingredients": [
            "豆腐",
            "肉末",
            "豆瓣酱",
            "花椒粉",
            "蒜",
            "姜",
            "葱",
            "盐",
            "油"
        ],
        "steps": [
            "豆腐切块焯水",
            "炒肉末蒜姜豆瓣酱",
            "加入豆腐翻炒",
            "加花椒粉葱出锅"
        ]
    },
    {
        "id": "local_083",
        "name": "酸菜鱼",
        "category": "川菜",
        "cuisineType": "中餐",
        "difficulty": 4,
        "time": 40,
        "calories": 500,
        "healthy": true,
        "ingredients": [
            "鱼片",
            "酸菜",
            "干辣椒",
            "花椒",
            "姜",
            "蒜",
            "盐",
            "油",
            "生抽"
        ],
        "steps": [
            "酸菜炒香",
            "加入水煮鱼片",
            "调味出锅撒花椒干辣椒"
        ]
    },
    {
        "id": "local_084",
        "name": "辣子鸡",
        "category": "川菜",
        "cuisineType": "中餐",
        "difficulty": 4,
        "time": 35,
        "calories": 550,
        "healthy": false,
        "ingredients": [
            "鸡块",
            "干辣椒",
            "花椒",
            "姜",
            "蒜",
            "盐",
            "油"
        ],
        "steps": [
            "鸡块炸至金黄",
            "炒干辣椒花椒姜蒜",
            "加入鸡块翻炒调味出锅"
        ]
    },
    {
        "id": "local_085",
        "name": "剁椒蒸茄子",
        "category": "湘菜",
        "cuisineType": "中餐",
        "difficulty": 2,
        "time": 20,
        "calories": 180,
        "healthy": true,
        "ingredients": [
            "茄子",
            "剁椒",
            "蒜",
            "盐",
            "油",
            "葱"
        ],
        "steps": [
            "茄子切条蒸熟",
            "炒蒜剁椒淋茄子",
            "撒葱出锅"
        ]
    },
    {
        "id": "local_086",
        "name": "剁椒蒸肉末",
        "category": "湘菜",
        "cuisineType": "中餐",
        "difficulty": 3,
        "time": 25,
        "calories": 300,
        "healthy": true,
        "ingredients": [
            "猪肉末",
            "剁椒",
            "蒜",
            "盐",
            "油",
            "葱"
        ],
        "steps": [
            "肉末拌剁椒蒜",
            "蒸 15 分钟",
            "撒葱出锅"
        ]
    },
    {
        "id": "local_087",
        "name": "广式蒸排骨",
        "category": "粤菜",
        "cuisineType": "中餐",
        "difficulty": 3,
        "time": 30,
        "calories": 400,
        "healthy": true,
        "ingredients": [
            "排骨",
            "豆豉",
            "蒜",
            "生抽",
            "盐",
            "料酒"
        ],
        "steps": [
            "排骨切块腌制",
            "加入豆豉蒜蒸 20 分钟出锅"
        ]
    },
    {
        "id": "local_088",
        "name": "白灼芥蓝",
        "category": "粤菜",
        "cuisineType": "中餐",
        "difficulty": 1,
        "time": 10,
        "calories": 100,
        "healthy": true,
        "ingredients": [
            "芥蓝",
            "盐",
            "油",
            "蒜"
        ],
        "steps": [
            "芥蓝焯水",
            "蒜炒香",
            "加入芥蓝翻炒加盐出锅"
        ]
    },
    {
        "id": "local_089",
        "name": "椒盐虾",
        "category": "粤菜",
        "cuisineType": "中餐",
        "difficulty": 3,
        "time": 20,
        "calories": 250,
        "healthy": true,
        "ingredients": [
            "虾",
            "盐",
            "椒盐粉",
            "油",
            "蒜"
        ],
        "steps": [
            "虾洗净",
            "裹椒盐炸至金黄",
            "撒蒜出锅"
        ]
    },
    {
        "id": "local_090",
        "name": "意式番茄烩饭",
        "category": "意大利菜",
        "cuisineType": "西餐",
        "difficulty": 3,
        "time": 25,
        "calories": 400,
        "healthy": true,
        "ingredients": [
            "米饭",
            "番茄",
            "洋葱",
            "橄榄油",
            "盐",
            "胡椒"
        ],
        "steps": [
            "洋葱番茄炒香",
            "加入米饭翻炒",
            "调味出锅"
        ]
    },
    {
        "id": "local_091",
        "name": "奶油蘑菇汤",
        "category": "西餐",
        "cuisineType": "西餐",
        "difficulty": 2,
        "time": 20,
        "calories": 150,
        "healthy": true,
        "ingredients": [
            "蘑菇",
            "洋葱",
            "奶油",
            "盐",
            "胡椒",
            "水"
        ],
        "steps": [
            "洋葱蘑菇炒香",
            "加水煮 10 分钟",
            "加奶油盐胡椒调味出锅"
        ]
    },
    {
        "id": "local_092",
        "name": "培根意面",
        "category": "意大利菜",
        "cuisineType": "西餐",
        "difficulty": 2,
        "time": 20,
        "calories": 450,
        "healthy": false,
        "ingredients": [
            "意面",
            "培根",
            "洋葱",
            "奶油",
            "盐",
            "黑胡椒"
        ],
        "steps": [
            "意面煮熟",
            "培根洋葱炒香",
            "加奶油拌意面调味出锅"
        ]
    },
    {
        "id": "local_093",
        "name": "鸡肉凯撒沙拉",
        "category": "西餐",
        "cuisineType": "西餐",
        "difficulty": 2,
        "time": 15,
        "calories": 300,
        "healthy": true,
        "ingredients": [
            "生菜",
            "鸡胸肉",
            "面包丁",
            "凯撒酱",
            "帕尔马干酪"
        ],
        "steps": [
            "鸡胸煎熟切片",
            "生菜拌酱",
            "撒面包丁和干酪"
        ]
    },
    {
        "id": "local_094",
        "name": "番茄烤蔬菜意面",
        "category": "意大利菜",
        "cuisineType": "西餐",
        "difficulty": 3,
        "time": 25,
        "calories": 400,
        "healthy": true,
        "ingredients": [
            "意面",
            "番茄",
            "茄子",
            "西葫芦",
            "橄榄油",
            "盐",
            "胡椒"
        ],
        "steps": [
            "蔬菜切块烤香",
            "意面煮熟混合蔬菜调味出锅"
        ]
    },
    {
        "id": "local_095",
        "name": "焗芝士土豆",
        "category": "西餐",
        "cuisineType": "西餐",
        "difficulty": 3,
        "time": 30,
        "calories": 350,
        "healthy": false,
        "ingredients": [
            "土豆",
            "奶酪",
            "盐",
            "黑胡椒",
            "奶油"
        ],
        "steps": [
            "土豆蒸熟切块",
            "加奶酪奶油调味烤 10 分钟出锅"
        ]
    },
    {
        "id": "local_096",
        "name": "清炒时蔬",
        "category": "家常",
        "cuisineType": "中餐",
        "difficulty": 1,
        "time": 10,
        "calories": 120,
        "healthy": true,
        "ingredients": [
            "青菜",
            "蒜",
            "盐",
            "油"
        ],
        "steps": [
            "锅中热油炒蒜",
            "加入青菜快速翻炒",
            "加盐出锅"
        ]
    },
    {
        "id": "local_097",
        "name": "蒜蓉西兰花",
        "category": "家常",
        "cuisineType": "中餐",
        "difficulty": 1,
        "time": 15,
        "calories": 150,
        "healthy": true,
        "ingredients": [
            "西兰花",
            "蒜",
            "盐",
            "油"
        ],
        "steps": [
            "西兰花焯水",
            "蒜炒香",
            "加入西兰花翻炒加盐出锅"
        ]
    },
    {
        "id": "local_098",
        "name": "红烧狮子头",
        "category": "淮扬菜",
        "cuisineType": "中餐",
        "difficulty": 4,
        "time": 60,
        "calories": 550,
        "healthy": true,
        "ingredients": [
            "猪肉末",
            "葱",
            "姜",
            "鸡蛋",
            "生抽",
            "老抽",
            "糖",
            "盐",
            "油"
        ],
        "steps": [
            "猪肉末加蛋葱姜调匀",
            "做大肉丸煎至金黄",
            "加调料炖 40 分钟出锅"
        ]
    },
    {
        "id": "local_099",
        "name": "狮子头小白菜汤",
        "category": "淮扬菜",
        "cuisineType": "中餐",
        "difficulty": 3,
        "time": 40,
        "calories": 350,
        "healthy": true,
        "ingredients": [
            "猪肉末",
            "小白菜",
            "姜",
            "盐",
            "鸡蛋",
            "料酒"
        ],
        "steps": [
            "肉丸加蛋葱姜调匀",
            "煮小白菜汤加入肉丸炖熟",
            "调盐出锅"
        ]
    },
    {
        "id": "local_100",
        "name": "鱼香茄子",
        "category": "川菜",
        "cuisineType": "中餐",
        "difficulty": 3,
        "time": 25,
        "calories": 300,
        "healthy": true,
        "ingredients": [
            "茄子",
            "蒜",
            "姜",
            "豆瓣酱",
            "糖",
            "醋",
            "盐",
            "油"
        ],
        "steps": [
            "茄子切条炸软",
            "炒蒜姜豆瓣酱",
            "加入茄子翻炒加糖醋盐出锅"
        ]
    },
    {
        "id": "local_101",
        "name": "回锅肉",
        "category": "川菜",
        "cuisineType": "中餐",
        "difficulty": 3,
        "time": 30,
        "calories": 550,
        "healthy": false,
        "ingredients": [
            "五花肉",
            "青蒜",
            "豆瓣酱",
            "姜",
            "蒜",
            "酱油",
            "糖",
            "油"
        ],
        "steps": [
            "五花肉煮熟切片",
            "炒姜蒜豆瓣酱",
            "下肉片翻炒",
            "加青蒜出锅"
        ]
    },
    {
        "id": "local_102",
        "name": "宫保鸡丁",
        "category": "川菜",
        "cuisineType": "中餐",
        "difficulty": 3,
        "time": 25,
        "calories": 400,
        "healthy": true,
        "ingredients": [
            "鸡胸肉",
            "花生",
            "干辣椒",
            "蒜",
            "姜",
            "酱油",
            "糖",
            "盐",
            "油"
        ],
        "steps": [
            "鸡丁腌制",
            "炒干辣椒蒜姜",
            "加入鸡丁翻炒",
            "加花生调味出锅"
        ]
    },
    {
        "id": "local_103",
        "name": "蒜泥白肉",
        "category": "川菜",
        "cuisineType": "中餐",
        "difficulty": 4,
        "time": 30,
        "calories": 400,
        "healthy": true,
        "ingredients": [
            "猪肉五花",
            "蒜",
            "辣椒油",
            "酱油",
            "醋",
            "盐"
        ],
        "steps": [
            "五花肉煮熟切薄片",
            "蒜泥调料拌匀",
            "浇在肉片上"
        ]
    },
    {
        "id": "local_104",
        "name": "水煮牛肉",
        "category": "川菜",
        "cuisineType": "中餐",
        "difficulty": 4,
        "time": 40,
        "calories": 500,
        "healthy": true,
        "ingredients": [
            "牛肉片",
            "豆芽",
            "干辣椒",
            "花椒",
            "姜",
            "蒜",
            "盐",
            "油",
            "生抽"
        ],
        "steps": [
            "豆芽铺底焯水",
            "炒底料辣椒花椒姜蒜",
            "加入牛肉片煮熟",
            "浇热油出香"
        ]
    },
    {
        "id": "local_105",
        "name": "香菇青菜",
        "category": "家常",
        "cuisineType": "中餐",
        "difficulty": 1,
        "time": 10,
        "calories": 150,
        "healthy": true,
        "ingredients": [
            "香菇",
            "青菜",
            "盐",
            "油",
            "蒜"
        ],
        "steps": [
            "香菇切片炒香",
            "加青菜翻炒",
            "加盐出锅"
        ]
    },
    {
        "id": "local_106",
        "name": "蚝油生菜",
        "category": "家常",
        "cuisineType": "中餐",
        "difficulty": 1,
        "time": 10,
        "calories": 100,
        "healthy": true,
        "ingredients": [
            "生菜",
            "蚝油",
            "盐",
            "油",
            "蒜"
        ],
        "steps": [
            "生菜焯水",
            "蒜炒香",
            "加入生菜翻炒",
            "加蚝油盐出锅"
        ]
    },
    {
        "id": "local_107",
        "name": "红烧肉",
        "category": "家常",
        "cuisineType": "中餐",
        "difficulty": 4,
        "time": 60,
        "calories": 600,
        "healthy": false,
        "ingredients": [
            "五花肉",
            "生抽",
            "老抽",
            "糖",
            "料酒",
            "盐",
            "姜",
            "葱"
        ],
        "steps": [
            "五花肉切块煎香",
            "加调料炖 40–50 分钟",
            "收汁出锅"
        ]
    },
    {
        "id": "local_108",
        "name": "清炒虾仁",
        "category": "家常",
        "cuisineType": "中餐",
        "difficulty": 2,
        "time": 15,
        "calories": 200,
        "healthy": true,
        "ingredients": [
            "虾仁",
            "青椒",
            "盐",
            "油",
            "蒜",
            "姜"
        ],
        "steps": [
            "虾仁焯水",
            "炒蒜姜青椒",
            "加虾仁翻炒",
            "加盐出锅"
        ]
    },
    {
        "id": "local_109",
        "name": "蒸蛋羹",
        "category": "家常",
        "cuisineType": "中餐",
        "difficulty": 1,
        "time": 15,
        "calories": 150,
        "healthy": true,
        "ingredients": [
            "鸡蛋",
            "水",
            "盐",
            "葱"
        ],
        "steps": [
            "鸡蛋打匀加水盐",
            "蒸 10 分钟",
            "撒葱花出锅"
        ]
    },
    {
        "id": "local_110",
        "name": "香辣蟹",
        "category": "湘菜",
        "cuisineType": "中餐",
        "difficulty": 4,
        "time": 50,
        "calories": 600,
        "healthy": false,
        "ingredients": [
            "螃蟹",
            "干辣椒",
            "花椒",
            "蒜",
            "姜",
            "葱",
            "盐",
            "油"
        ],
        "steps": [
            "螃蟹洗净切块",
            "炒底料干辣椒花椒姜蒜",
            "加入螃蟹翻炒至熟",
            "撒葱出锅"
        ]
    },
    {
        "id": "local_111",
        "name": "剁椒蒸鱼",
        "category": "湘菜",
        "cuisineType": "中餐",
        "difficulty": 3,
        "time": 25,
        "calories": 300,
        "healthy": true,
        "ingredients": [
            "鱼",
            "剁椒",
            "姜",
            "蒜",
            "葱",
            "盐",
            "油"
        ],
        "steps": [
            "鱼清洗抹盐",
            "铺剁椒姜蒜蒸 15 分钟",
            "撒葱出锅"
        ]
    },
    {
        "id": "local_112",
        "name": "白灼菜心",
        "category": "粤菜",
        "cuisineType": "中餐",
        "difficulty": 1,
        "time": 10,
        "calories": 100,
        "healthy": true,
        "ingredients": [
            "菜心",
            "盐",
            "油",
            "蒜"
        ],
        "steps": [
            "菜心焯水",
            "蒜炒香",
            "淋菜心翻炒加盐出锅"
        ]
    },
    {
        "id": "local_113",
        "name": "蒸排骨",
        "category": "粤菜",
        "cuisineType": "中餐",
        "difficulty": 3,
        "time": 30,
        "calories": 400,
        "healthy": true,
        "ingredients": [
            "排骨",
            "蒜",
            "豆豉",
            "盐",
            "生抽",
            "料酒"
        ],
        "steps": [
            "排骨切块腌制",
            "加入豆豉蒜蒸 20 分钟出锅"
        ]
    },
    {
        "id": "local_114",
        "name": "蒸鸡蛋羹",
        "category": "家常",
        "cuisineType": "中餐",
        "difficulty": 1,
        "time": 15,
        "calories": 150,
        "healthy": true,
        "ingredients": [
            "鸡蛋",
            "水",
            "盐",
            "葱花"
        ],
        "steps": [
            "鸡蛋加水盐打匀",
            "蒸 10 分钟",
            "撒葱花"
        ]
    },
    {
        "id": "local_115",
        "name": "铁板牛肉",
        "category": "家常",
        "cuisineType": "中餐",
        "difficulty": 3,
        "time": 20,
        "calories": 450,
        "healthy": true,
        "ingredients": [
            "牛肉片",
            "洋葱",
            "青红椒",
            "盐",
            "黑胡椒",
            "油"
        ],
        "steps": [
            "牛肉腌制",
            "铁板炒洋葱青红椒",
            "下牛肉翻炒调味出锅"
        ]
    },
    {
        "id": "local_116",
        "name": "黑椒鸡排",
        "category": "西餐",
        "cuisineType": "西餐",
        "difficulty": 3,
        "time": 25,
        "calories": 400,
        "healthy": true,
        "ingredients": [
            "鸡胸肉",
            "盐",
            "黑胡椒",
            "油",
            "迷迭香"
        ],
        "steps": [
            "鸡胸腌制",
            "煎至熟",
            "撒黑胡椒迷迭香出锅"
        ]
    },
    {
        "id": "local_117",
        "name": "烤羊排",
        "category": "西餐",
        "cuisineType": "西餐",
        "difficulty": 4,
        "time": 50,
        "calories": 600,
        "healthy": false,
        "ingredients": [
            "羊排",
            "盐",
            "黑胡椒",
            "橄榄油",
            "迷迭香"
        ],
        "steps": [
            "羊排抹盐黑胡椒橄榄油",
            "烤 40 分钟",
            "撒迷迭香"
        ]
    },
    {
        "id": "local_118",
        "name": "蘑菇汤",
        "category": "西餐",
        "cuisineType": "西餐",
        "difficulty": 2,
        "time": 20,
        "calories": 150,
        "healthy": true,
        "ingredients": [
            "蘑菇",
            "洋葱",
            "奶油",
            "盐",
            "胡椒粉",
            "水"
        ],
        "steps": [
            "洋葱蘑菇炒香",
            "加水煮 10 分钟",
            "加奶油盐胡椒调味出锅"
        ]
    },
    {
        "id": "local_119",
        "name": "番茄意面",
        "category": "意大利菜",
        "cuisineType": "西餐",
        "difficulty": 2,
        "time": 20,
        "calories": 400,
        "healthy": true,
        "ingredients": [
            "意面",
            "番茄",
            "洋葱",
            "蒜",
            "橄榄油",
            "盐",
            "胡椒"
        ],
        "steps": [
            "意面煮熟",
            "番茄洋葱蒜炒香",
            "拌意面调味出锅"
        ]
    },
    {
        "id": "local_120",
        "name": "香煎三文鱼",
        "category": "西餐",
        "cuisineType": "西餐",
        "difficulty": 2,
        "time": 15,
        "calories": 350,
        "healthy": true,
        "ingredients": [
            "三文鱼",
            "盐",
            "黑胡椒",
            "橄榄油",
            "柠檬"
        ],
        "steps": [
            "三文鱼抹盐黑胡椒橄榄油煎熟",
            "挤柠檬出锅"
        ]
    },
    {
        "id": "local_121",
        "name": "烤蔬菜沙拉",
        "category": "西餐",
        "cuisineType": "西餐",
        "difficulty": 2,
        "time": 20,
        "calories": 200,
        "healthy": true,
        "ingredients": [
            "西葫芦",
            "茄子",
            "红椒",
            "橄榄油",
            "盐",
            "胡椒"
        ],
        "steps": [
            "蔬菜切块拌油盐胡椒",
            "烤 15 分钟出锅"
        ]
    },
    {
        "id": "local_122",
        "name": "奶油蘑菇意面",
        "category": "意大利菜",
        "cuisineType": "西餐",
        "difficulty": 3,
        "time": 25,
        "calories": 450,
        "healthy": true,
        "ingredients": [
            "意面",
            "蘑菇",
            "奶油",
            "洋葱",
            "盐",
            "胡椒"
        ],
        "steps": [
            "意面煮熟",
            "蘑菇洋葱炒香加奶油",
            "拌意面调味出锅"
        ]
    },
    {
        "id": "local_123",
        "name": "烤土豆",
        "category": "西餐",
        "cuisineType": "西餐",
        "difficulty": 2,
        "time": 30,
        "calories": 200,
        "healthy": true,
        "ingredients": [
            "土豆",
            "橄榄油",
            "盐",
            "迷迭香"
        ],
        "steps": [
            "土豆切块拌油盐迷迭香",
            "烤 25 分钟出锅"
        ]
    },
    {
        "id": "local_124",
        "name": "鸡肉烤蔬菜卷",
        "category": "西餐",
        "cuisineType": "西餐",
        "difficulty": 3,
        "time": 25,
        "calories": 350,
        "healthy": true,
        "ingredients": [
            "鸡胸肉",
            "彩椒",
            "洋葱",
            "盐",
            "黑胡椒",
            "油"
        ],
        "steps": [
            "鸡胸切片包彩椒洋葱卷",
            "煎至熟出锅"
        ]
    },
    {
        "id": "local_125",
        "name": "牛肉焗饭",
        "category": "西餐",
        "cuisineType": "西餐",
        "difficulty": 3,
        "time": 30,
        "calories": 500,
        "healthy": true,
        "ingredients": [
            "牛肉末",
            "米饭",
            "洋葱",
            "番茄酱",
            "奶酪",
            "盐",
            "黑胡椒"
        ],
        "steps": [
            "炒牛肉洋葱加番茄酱",
            "拌入米饭",
            "撒奶酪烤 10 分钟出锅"
        ]
    },
    {
        "id": "local_126",
        "name": "蔬菜披萨",
        "category": "意大利菜",
        "cuisineType": "西餐",
        "difficulty": 4,
        "time": 50,
        "calories": 450,
        "healthy": true,
        "ingredients": [
            "披萨饼底",
            "番茄酱",
            "洋葱",
            "彩椒",
            "奶酪",
            "橄榄油"
        ],
        "steps": [
            "铺饼底涂番茄酱",
            "铺蔬菜奶酪",
            "烤 20–25 分钟出锅"
        ]
    },
    {
        "id": "local_127",
        "name": "焗鸡翅",
        "category": "西餐",
        "cuisineType": "西餐",
        "difficulty": 2,
        "time": 35,
        "calories": 400,
        "healthy": false,
        "ingredients": [
            "鸡翅",
            "盐",
            "黑胡椒",
            "橄榄油",
            "迷迭香"
        ],
        "steps": [
            "鸡翅抹盐黑胡椒橄榄油",
            "烤 30 分钟",
            "撒迷迭香出锅"
        ]
    },
    {
        "id": "local_128",
        "name": "牛排沙拉",
        "category": "西餐",
        "cuisineType": "西餐",
        "difficulty": 3,
        "time": 20,
        "calories": 350,
        "healthy": true,
        "ingredients": [
            "牛排",
            "生菜",
            "彩椒",
            "盐",
            "黑胡椒",
            "橄榄油"
        ],
        "steps": [
            "牛排煎熟切片",
            "生菜彩椒拌橄榄油盐胡椒",
            "摆牛排"
        ]
    },
    {
        "id": "local_129",
        "name": "奶油焗土豆泥",
        "category": "西餐",
        "cuisineType": "西餐",
        "difficulty": 2,
        "time": 25,
        "calories": 300,
        "healthy": true,
        "ingredients": [
            "土豆",
            "奶油",
            "盐",
            "黑胡椒",
            "牛奶"
        ],
        "steps": [
            "土豆蒸熟压泥",
            "加奶油牛奶盐胡椒拌匀",
            "烤 10 分钟出锅"
        ]
    },
    {
        "id": "local_130",
        "name": "培根蔬菜卷",
        "category": "西餐",
        "cuisineType": "西餐",
        "difficulty": 3,
        "time": 20,
        "calories": 350,
        "healthy": true,
        "ingredients": [
            "培根",
            "彩椒",
            "洋葱",
            "盐",
            "黑胡椒",
            "油"
        ],
        "steps": [
            "彩椒洋葱切条卷培根",
            "煎至熟出锅"
        ]
    },
    {
        "id": "local_131",
        "name": "意大利烤蔬菜千层面",
        "category": "意大利菜",
        "cuisineType": "西餐",
        "difficulty": 4,
        "time": 60,
        "calories": 500,
        "healthy": true,
        "ingredients": [
            "千层面片",
            "番茄酱",
            "茄子",
            "西葫芦",
            "奶酪",
            "盐",
            "橄榄油"
        ],
        "steps": [
            "蔬菜切片烤香",
            "铺面片番茄酱蔬菜奶酪",
            "烤 30 分钟出锅"
        ]
    },
    {
        "id": "local_132",
        "name": "麻辣豆腐",
        "category": "川菜",
        "cuisineType": "中餐",
        "difficulty": 3,
        "time": 20,
        "calories": 250,
        "healthy": true,
        "ingredients": [
            "豆腐",
            "肉末",
            "豆瓣酱",
            "蒜",
            "姜",
            "葱",
            "花椒粉",
            "油",
            "盐"
        ],
        "steps": [
            "豆腐切块焯水",
            "炒肉末蒜姜豆瓣酱",
            "加豆腐翻炒",
            "调花椒粉葱出锅"
        ]
    },
    {
        "id": "local_133",
        "name": "水煮鱼片",
        "category": "川菜",
        "cuisineType": "中餐",
        "difficulty": 4,
        "time": 40,
        "calories": 500,
        "healthy": true,
        "ingredients": [
            "草鱼片",
            "豆芽",
            "干辣椒",
            "花椒",
            "姜",
            "蒜",
            "盐",
            "油",
            "生抽"
        ],
        "steps": [
            "豆芽铺底焯水",
            "炒底料辣椒花椒姜蒜",
            "加入鱼片煮熟",
            "浇热油出香"
        ]
    },
    {
        "id": "local_134",
        "name": "酸辣土豆丝",
        "category": "家常",
        "cuisineType": "中餐",
        "difficulty": 1,
        "time": 15,
        "calories": 150,
        "healthy": true,
        "ingredients": [
            "土豆",
            "干辣椒",
            "醋",
            "盐",
            "油",
            "蒜"
        ],
        "steps": [
            "土豆切丝焯水",
            "炒蒜干辣椒",
            "下土豆丝快炒",
            "加醋盐出锅"
        ]
    },
    {
        "id": "local_135",
        "name": "京酱肉丝",
        "category": "家常",
        "cuisineType": "中餐",
        "difficulty": 3,
        "time": 25,
        "calories": 400,
        "healthy": true,
        "ingredients": [
            "猪里脊",
            "甜面酱",
            "黄瓜",
            "葱",
            "油"
        ],
        "steps": [
            "肉切丝腌制",
            "炒肉丝加甜面酱",
            "卷葱黄瓜出锅"
        ]
    },
    {
        "id": "local_136",
        "name": "红烧鲫鱼",
        "category": "家常",
        "cuisineType": "中餐",
        "difficulty": 3,
        "time": 35,
        "calories": 350,
        "healthy": true,
        "ingredients": [
            "鲫鱼",
            "姜",
            "葱",
            "酱油",
            "糖",
            "油",
            "盐"
        ],
        "steps": [
            "鱼清洗抹盐",
            "煎鱼两面",
            "加调料炖 20 分钟出锅"
        ]
    },
    {
        "id": "local_137",
        "name": "剁椒鱼头",
        "category": "湘菜",
        "cuisineType": "中餐",
        "difficulty": 4,
        "time": 45,
        "calories": 450,
        "healthy": true,
        "ingredients": [
            "鱼头",
            "剁椒",
            "姜",
            "蒜",
            "葱",
            "盐",
            "油"
        ],
        "steps": [
            "鱼头洗净切块",
            "铺剁椒姜蒜",
            "蒸 15–20 分钟",
            "撒葱出锅"
        ]
    },
    {
        "id": "local_138",
        "name": "辣椒炒肉",
        "category": "湘菜",
        "cuisineType": "中餐",
        "difficulty": 2,
        "time": 20,
        "calories": 350,
        "healthy": true,
        "ingredients": [
            "猪肉片",
            "青红辣椒",
            "蒜",
            "姜",
            "盐",
            "油"
        ],
        "steps": [
            "肉片腌制",
            "炒蒜姜辣椒",
            "下肉片翻炒",
            "加盐出锅"
        ]
    },
    {
        "id": "local_139",
        "name": "口蘑滑鸡",
        "category": "粤菜",
        "cuisineType": "中餐",
        "difficulty": 2,
        "time": 25,
        "calories": 300,
        "healthy": true,
        "ingredients": [
            "鸡腿肉",
            "口蘑",
            "姜",
            "葱",
            "盐",
            "油",
            "料酒"
        ],
        "steps": [
            "鸡切块焯水",
            "炒姜葱口蘑",
            "下鸡块翻炒",
            "加料酒盐出锅"
        ]
    },
    {
        "id": "local_140",
        "name": "清蒸鲈鱼",
        "category": "粤菜",
        "cuisineType": "中餐",
        "difficulty": 3,
        "time": 25,
        "calories": 250,
        "healthy": true,
        "ingredients": [
            "鲈鱼",
            "姜",
            "葱",
            "蒸鱼豉油",
            "油"
        ],
        "steps": [
            "鱼清洗抹盐",
            "铺姜葱蒸 10–12 分钟",
            "淋豉油热油出锅"
        ]
    },
    {
        "id": "local_141",
        "name": "干锅鸡",
        "category": "川菜",
        "cuisineType": "中餐",
        "difficulty": 4,
        "time": 50,
        "calories": 600,
        "healthy": false,
        "ingredients": [
            "鸡块",
            "干辣椒",
            "花椒",
            "姜",
            "蒜",
            "洋葱",
            "青红椒",
            "盐",
            "油"
        ],
        "steps": [
            "鸡块焯水",
            "炒底料干辣椒花椒姜蒜",
            "加鸡块炒匀",
            "加入蔬菜调味出锅"
        ]
    },
    {
        "id": "local_142",
        "name": "铁板豆腐",
        "category": "家常",
        "cuisineType": "中餐",
        "difficulty": 2,
        "time": 15,
        "calories": 200,
        "healthy": true,
        "ingredients": [
            "豆腐",
            "青椒",
            "红椒",
            "蒜",
            "盐",
            "油",
            "生抽"
        ],
        "steps": [
            "豆腐切块煎至金黄",
            "炒青红椒蒜",
            "加豆腐翻炒",
            "调味出锅"
        ]
    },
    {
        "id": "local_143",
        "name": "鱼香肉丝",
        "category": "川菜",
        "cuisineType": "中餐",
        "difficulty": 3,
        "time": 25,
        "calories": 400,
        "healthy": true,
        "ingredients": [
            "猪里脊",
            "胡萝卜",
            "木耳",
            "蒜",
            "姜",
            "葱",
            "豆瓣酱",
            "糖",
            "醋",
            "盐",
            "油"
        ],
        "steps": [
            "里脊切丝腌制",
            "炒蒜姜豆瓣酱",
            "加入蔬菜肉丝翻炒",
            "加糖醋盐出锅"
        ]
    },
    {
        "id": "local_144",
        "name": "青椒土豆丝",
        "category": "家常",
        "cuisineType": "中餐",
        "difficulty": 1,
        "time": 15,
        "calories": 150,
        "healthy": true,
        "ingredients": [
            "土豆",
            "青椒",
            "盐",
            "油",
            "蒜"
        ],
        "steps": [
            "土豆切丝焯水",
            "炒蒜青椒",
            "加土豆丝快炒",
            "加盐出锅"
        ]
    },
    {
        "id": "local_145",
        "name": "香煎带鱼",
        "category": "家常",
        "cuisineType": "中餐",
        "difficulty": 3,
        "time": 25,
        "calories": 300,
        "healthy": true,
        "ingredients": [
            "带鱼",
            "盐",
            "姜",
            "料酒",
            "油"
        ],
        "steps": [
            "带鱼切段抹盐姜料酒腌",
            "煎至两面金黄出锅"
        ]
    },
    {
        "id": "local_146",
        "name": "红烧豆腐",
        "category": "家常",
        "cuisineType": "中餐",
        "difficulty": 2,
        "time": 20,
        "calories": 200,
        "healthy": true,
        "ingredients": [
            "豆腐",
            "生抽",
            "老抽",
            "糖",
            "葱",
            "油",
            "盐"
        ],
        "steps": [
            "豆腐切块煎至微黄",
            "炒葱加调料炖豆腐",
            "收汁出锅"
        ]
    },
    {
        "id": "local_147",
        "name": "椒盐排骨",
        "category": "家常",
        "cuisineType": "中餐",
        "difficulty": 3,
        "time": 40,
        "calories": 500,
        "healthy": false,
        "ingredients": [
            "排骨",
            "盐",
            "椒盐粉",
            "面粉",
            "油"
        ],
        "steps": [
            "排骨切段焯水",
            "裹面粉炸至金黄",
            "撒椒盐粉出锅"
        ]
    },
    {
        "id": "local_148",
        "name": "蒜香小龙虾",
        "category": "湘菜",
        "cuisineType": "中餐",
        "difficulty": 4,
        "time": 50,
        "calories": 600,
        "healthy": false,
        "ingredients": [
            "小龙虾",
            "蒜",
            "干辣椒",
            "花椒",
            "姜",
            "葱",
            "盐",
            "油"
        ],
        "steps": [
            "小龙虾洗净剪须",
            "炒蒜姜辣椒花椒",
            "加小龙虾翻炒至熟",
            "撒葱出锅"
        ]
    },
    {
        "id": "local_149",
        "name": "清蒸大闸蟹",
        "category": "家常",
        "cuisineType": "中餐",
        "difficulty": 3,
        "time": 30,
        "calories": 350,
        "healthy": true,
        "ingredients": [
            "大闸蟹",
            "姜",
            "料酒"
        ],
        "steps": [
            "蟹洗净",
            "铺姜料酒蒸 15–20 分钟"
        ]
    },
    {
        "id": "local_150",
        "name": "黑椒鸡丁",
        "category": "家常",
        "cuisineType": "中餐",
        "difficulty": 2,
        "time": 20,
        "calories": 350,
        "healthy": true,
        "ingredients": [
            "鸡胸肉",
            "青红椒",
            "黑胡椒粉",
            "盐",
            "油",
            "蒜"
        ],
        "steps": [
            "鸡丁腌制",
            "炒青红椒蒜",
            "下鸡丁翻炒",
            "加黑胡椒盐出锅"
        ]
    },
    {
        "id": "local_151",
        "name": "西芹百合炒虾仁",
        "category": "粤菜",
        "cuisineType": "中餐",
        "difficulty": 3,
        "time": 20,
        "calories": 250,
        "healthy": true,
        "ingredients": [
            "西芹",
            "百合",
            "虾仁",
            "盐",
            "油",
            "姜",
            "葱"
        ],
        "steps": [
            "虾仁焯水",
            "炒西芹百合姜葱",
            "加入虾仁翻炒",
            "调盐出锅"
        ]
    },
    {
        "id": "local_152",
        "name": "白灼虾",
        "category": "粤菜",
        "cuisineType": "中餐",
        "difficulty": 2,
        "time": 15,
        "calories": 200,
        "healthy": true,
        "ingredients": [
            "虾",
            "姜",
            "葱",
            "盐",
            "料酒"
        ],
        "steps": [
            "虾洗净剪须",
            "加姜葱料酒水煮熟",
            "沥水出锅"
        ]
    },
    {
        "id": "local_153",
        "name": "番茄牛腩意面",
        "category": "意大利菜",
        "cuisineType": "西餐",
        "difficulty": 3,
        "time": 35,
        "calories": 500,
        "healthy": true,
        "ingredients": [
            "意面",
            "牛腩",
            "番茄",
            "洋葱",
            "蒜",
            "盐",
            "黑胡椒",
            "橄榄油"
        ],
        "steps": [
            "牛腩炖熟",
            "番茄洋葱蒜炒香",
            "加牛腩翻炒",
            "拌意面出锅"
        ]
    },
    {
        "id": "local_154",
        "name": "蘑菇鸡肉烩饭",
        "category": "西餐",
        "cuisineType": "西餐",
        "difficulty": 3,
        "time": 30,
        "calories": 400,
        "healthy": true,
        "ingredients": [
            "鸡胸肉",
            "蘑菇",
            "米饭",
            "洋葱",
            "盐",
            "黑胡椒",
            "奶油"
        ],
        "steps": [
            "炒洋葱蘑菇鸡肉",
            "加米饭翻炒",
            "调味加奶油收汁"
        ]
    },
    {
        "id": "local_155",
        "name": "烤蔬菜千层面",
        "category": "意大利菜",
        "cuisineType": "西餐",
        "difficulty": 4,
        "time": 60,
        "calories": 450,
        "healthy": true,
        "ingredients": [
            "千层面片",
            "西葫芦",
            "茄子",
            "番茄酱",
            "奶酪",
            "盐",
            "橄榄油"
        ],
        "steps": [
            "蔬菜切片烤香",
            "千层面片铺层番茄酱蔬菜奶酪",
            "烤 30 分钟出锅"
        ]
    },
    {
        "id": "local_156",
        "name": "麻辣香锅",
        "category": "川菜",
        "cuisineType": "中餐",
        "difficulty": 4,
        "time": 45,
        "calories": 600,
        "healthy": false,
        "ingredients": [
            "虾",
            "鱿鱼",
            "午餐肉",
            "土豆片",
            "藕片",
            "干辣椒",
            "花椒",
            "姜",
            "蒜",
            "豆瓣酱",
            "油",
            "葱"
        ],
        "steps": [
            "食材焯水备用",
            "炒底料辣椒花椒姜蒜豆瓣酱",
            "加入主料翻炒",
            "调味收汁",
            "撒葱"
        ]
    },
    {
        "id": "local_157",
        "name": "辣炒花蛤",
        "category": "湘菜",
        "cuisineType": "中餐",
        "difficulty": 3,
        "time": 20,
        "calories": 200,
        "healthy": true,
        "ingredients": [
            "花蛤",
            "干辣椒",
            "蒜",
            "姜",
            "豆瓣酱",
            "油",
            "葱",
            "盐"
        ],
        "steps": [
            "花蛤清洗吐沙",
            "炒干辣椒姜蒜豆瓣酱",
            "倒入花蛤翻炒",
            "加盐调味出锅",
            "撒葱"
        ]
    },
    {
        "id": "local_158",
        "name": "剁椒鸡翅",
        "category": "湘菜",
        "cuisineType": "中餐",
        "difficulty": 3,
        "time": 35,
        "calories": 400,
        "healthy": false,
        "ingredients": [
            "鸡翅中",
            "剁椒",
            "姜",
            "蒜",
            "料酒",
            "盐",
            "油"
        ],
        "steps": [
            "鸡翅清洗切口",
            "腌制剁椒姜蒜料酒",
            "蒸 20 分钟",
            "出锅撒葱"
        ]
    },
    {
        "id": "local_159",
        "name": "清炒芥兰",
        "category": "粤菜",
        "cuisineType": "中餐",
        "difficulty": 1,
        "time": 10,
        "calories": 80,
        "healthy": true,
        "ingredients": [
            "芥兰",
            "蒜",
            "盐",
            "油"
        ],
        "steps": [
            "芥兰切段焯水",
            "热锅爆蒜",
            "加入芥兰快炒",
            "加盐调味出锅"
        ]
    },
    {
        "id": "local_160",
        "name": "蒜蓉蒸虾",
        "category": "粤菜",
        "cuisineType": "中餐",
        "difficulty": 2,
        "time": 15,
        "calories": 220,
        "healthy": true,
        "ingredients": [
            "大虾",
            "蒜",
            "盐",
            "油",
            "葱"
        ],
        "steps": [
            "虾清洗去须剪脚",
            "蒜剁末铺在虾上",
            "蒸 8–10 分钟",
            "撒葱淋热油"
        ]
    },
    {
        "id": "local_161",
        "name": "干煸四季豆",
        "category": "川菜",
        "cuisineType": "中餐",
        "difficulty": 3,
        "time": 20,
        "calories": 250,
        "healthy": true,
        "ingredients": [
            "四季豆",
            "干辣椒",
            "蒜",
            "油",
            "盐",
            "酱油"
        ],
        "steps": [
            "四季豆洗净切段炸至皱",
            "炒蒜干辣椒",
            "加入四季豆翻炒",
            "加盐酱油调味"
        ]
    },
    {
        "id": "local_162",
        "name": "红烧茄子",
        "category": "家常",
        "cuisineType": "中餐",
        "difficulty": 2,
        "time": 25,
        "calories": 300,
        "healthy": true,
        "ingredients": [
            "茄子",
            "葱",
            "姜",
            "蒜",
            "酱油",
            "糖",
            "油"
        ],
        "steps": [
            "茄子切条煎软",
            "爆葱姜蒜",
            "加入茄子翻炒",
            "加酱油糖收汁"
        ]
    },
    {
        "id": "local_163",
        "name": "辣炒鱿鱼",
        "category": "湘菜",
        "cuisineType": "中餐",
        "difficulty": 3,
        "time": 20,
        "calories": 250,
        "healthy": true,
        "ingredients": [
            "鱿鱼",
            "干辣椒",
            "姜",
            "蒜",
            "青椒",
            "盐",
            "油"
        ],
        "steps": [
            "鱿鱼洗净切圈焯水",
            "炒姜蒜干辣椒",
            "加入鱿鱼和青椒快炒",
            "加盐调味"
        ]
    },
    {
        "id": "local_164",
        "name": "三丝炒米粉",
        "category": "家常",
        "cuisineType": "中餐",
        "difficulty": 2,
        "time": 20,
        "calories": 300,
        "healthy": true,
        "ingredients": [
            "米粉",
            "胡萝卜",
            "青椒",
            "肉丝",
            "葱",
            "盐",
            "油",
            "酱油"
        ],
        "steps": [
            "米粉泡软",
            "炒肉丝胡萝卜青椒",
            "加米粉翻炒",
            "调盐酱油出锅"
        ]
    },
    {
        "id": "local_165",
        "name": "葱油拌面",
        "category": "家常",
        "cuisineType": "中餐",
        "difficulty": 1,
        "time": 15,
        "calories": 350,
        "healthy": true,
        "ingredients": [
            "面条",
            "葱",
            "油",
            "酱油",
            "盐"
        ],
        "steps": [
            "面条煮熟",
            "葱切丝炒香",
            "倒油拌面",
            "加酱油盐调味"
        ]
    },
    {
        "id": "local_166",
        "name": "土豆烧牛肉",
        "category": "家常",
        "cuisineType": "中餐",
        "difficulty": 3,
        "time": 60,
        "calories": 550,
        "healthy": true,
        "ingredients": [
            "牛肉块",
            "土豆",
            "姜",
            "葱",
            "生抽",
            "老抽",
            "盐",
            "油"
        ],
        "steps": [
            "牛肉焯水",
            "煸姜葱",
            "加入牛肉土豆翻炒",
            "加水炖 40 分钟",
            "调盐出锅"
        ]
    },
    {
        "id": "local_167",
        "name": "红烧狮子头（家常版）",
        "category": "苏菜",
        "cuisineType": "中餐",
        "difficulty": 4,
        "time": 90,
        "calories": 600,
        "healthy": false,
        "ingredients": [
            "猪肉末",
            "蛋清",
            "葱姜",
            "淀粉",
            "老抽",
            "生抽",
            "糖",
            "盐",
            "高汤"
        ],
        "steps": [
            "肉末加蛋清葱姜拌匀",
            "搓大丸子",
            "煎至微黄",
            "红烧加高汤慢炖"
        ]
    },
    {
        "id": "local_168",
        "name": "清蒸带鱼",
        "category": "家常",
        "cuisineType": "中餐",
        "difficulty": 3,
        "time": 25,
        "calories": 300,
        "healthy": true,
        "ingredients": [
            "带鱼",
            "姜",
            "葱",
            "蒸鱼豉油",
            "盐",
            "油"
        ],
        "steps": [
            "带鱼洗净切段",
            "腌盐",
            "铺姜葱蒸 10–12 分钟",
            "淋豉油"
        ]
    },
    {
        "id": "local_169",
        "name": "干煎豆腐",
        "category": "家常",
        "cuisineType": "中餐",
        "difficulty": 2,
        "time": 15,
        "calories": 200,
        "healthy": true,
        "ingredients": [
            "豆腐",
            "盐",
            "葱",
            "油"
        ],
        "steps": [
            "豆腐切块煎至两面金黄",
            "撒葱花出锅"
        ]
    },
    {
        "id": "local_170",
        "name": "红烧排骨",
        "category": "家常",
        "cuisineType": "中餐",
        "difficulty": 3,
        "time": 50,
        "calories": 500,
        "healthy": false,
        "ingredients": [
            "排骨",
            "生抽",
            "老抽",
            "糖",
            "姜",
            "葱",
            "盐",
            "油"
        ],
        "steps": [
            "排骨焯水",
            "煸姜葱",
            "下排骨煎香",
            "加调料炖 40 分钟"
        ]
    },
    {
        "id": "local_171",
        "name": "咖喱鸡块",
        "category": "家常",
        "cuisineType": "西餐",
        "difficulty": 2,
        "time": 40,
        "calories": 500,
        "healthy": true,
        "ingredients": [
            "鸡块",
            "洋葱",
            "土豆",
            "胡萝卜",
            "咖喱粉",
            "椰奶",
            "油",
            "盐"
        ],
        "steps": [
            "炒鸡块洋葱",
            "加蔬菜翻炒",
            "加入咖喱粉椰奶煮 20 分钟",
            "调盐出锅"
        ]
    },
    {
        "id": "local_172",
        "name": "意大利香蒜面",
        "category": "意大利菜",
        "cuisineType": "西餐",
        "difficulty": 2,
        "time": 20,
        "calories": 400,
        "healthy": true,
        "ingredients": [
            "意面",
            "蒜",
            "橄榄油",
            "盐",
            "黑胡椒",
            "帕尔马干酪"
        ],
        "steps": [
            "煮意面",
            "蒜炒香橄榄油",
            "加入意面翻炒",
            "撒干酪黑胡椒出锅"
        ]
    },
    {
        "id": "local_173",
        "name": "青椒肉丝",
        "category": "家常",
        "cuisineType": "中餐",
        "difficulty": 2,
        "time": 20,
        "calories": 300,
        "healthy": true,
        "ingredients": [
            "猪肉丝",
            "青椒",
            "葱姜蒜",
            "盐",
            "油",
            "酱油"
        ],
        "steps": [
            "肉丝腌制",
            "炒肉丝",
            "加葱姜蒜青椒翻炒",
            "加盐酱油出锅"
        ]
    },
    {
        "id": "local_174",
        "name": "蒜香烤鸡翅",
        "category": "家常",
        "cuisineType": "西餐",
        "difficulty": 2,
        "time": 35,
        "calories": 400,
        "healthy": false,
        "ingredients": [
            "鸡翅",
            "蒜",
            "盐",
            "黑胡椒",
            "橄榄油"
        ],
        "steps": [
            "鸡翅腌制蒜盐胡椒",
            "烤 25–30 分钟翻面",
            "出炉"
        ]
    },
    {
        "id": "local_175",
        "name": "牛油果吐司",
        "category": "西餐",
        "cuisineType": "西餐",
        "difficulty": 1,
        "time": 10,
        "calories": 250,
        "healthy": true,
        "ingredients": [
            "吐司",
            "牛油果",
            "盐",
            "黑胡椒",
            "橄榄油",
            "柠檬汁"
        ],
        "steps": [
            "吐司烤香",
            "牛油果捣成泥",
            "加盐黑胡椒橄榄油柠檬汁拌匀",
            "涂在吐司上"
        ]
    },
    {
        "id": "local_176",
        "name": "什锦烤蔬菜",
        "category": "西餐",
        "cuisineType": "西餐",
        "difficulty": 2,
        "time": 35,
        "calories": 200,
        "healthy": true,
        "ingredients": [
            "红椒",
            "西葫芦",
            "茄子",
            "洋葱",
            "橄榄油",
            "盐",
            "黑胡椒",
            "迷迭香"
        ],
        "steps": [
            "蔬菜切块拌油盐胡椒迷迭香",
            "烤 30 分钟翻一次"
        ]
    },
    {
        "id": "local_177",
        "name": "奶油菠菜汤",
        "category": "西餐",
        "cuisineType": "西餐",
        "difficulty": 2,
        "time": 25,
        "calories": 150,
        "healthy": true,
        "ingredients": [
            "菠菜",
            "洋葱",
            "奶油",
            "牛奶",
            "盐",
            "黑胡椒"
        ],
        "steps": [
            "洋葱炒软",
            "加入菠菜翻炒",
            "加牛奶奶油煮",
            "打泥，调味"
        ]
    },
    {
        "id": "local_178",
        "name": "鸡肉意面",
        "category": "意大利菜",
        "cuisineType": "西餐",
        "difficulty": 2,
        "time": 25,
        "calories": 450,
        "healthy": true,
        "ingredients": [
            "意面",
            "鸡胸肉",
            "番茄酱",
            "洋葱",
            "盐",
            "黑胡椒",
            "橄榄油"
        ],
        "steps": [
            "意面煮熟",
            "鸡肉切块炒熟",
            "加番茄酱洋葱炒匀",
            "拌意面"
        ]
    },
    {
        "id": "local_179",
        "name": "三文鱼沙拉",
        "category": "西餐",
        "cuisineType": "西餐",
        "difficulty": 2,
        "time": 15,
        "calories": 300,
        "healthy": true,
        "ingredients": [
            "三文鱼",
            "生菜",
            "黄瓜",
            "樱桃番茄",
            "橄榄油",
            "柠檬汁",
            "盐",
            "黑胡椒"
        ],
        "steps": [
            "三文鱼煎熟",
            "生菜黄瓜番茄切块",
            "加三文鱼拌油柠檬盐胡椒"
        ]
    },
    {
        "id": "local_180",
        "name": "牛肉蔬菜炒面",
        "category": "家常",
        "cuisineType": "中餐",
        "difficulty": 3,
        "time": 25,
        "calories": 500,
        "healthy": true,
        "ingredients": [
            "面条",
            "牛肉片",
            "胡萝卜",
            "青椒",
            "洋葱",
            "酱油",
            "盐",
            "油"
        ],
        "steps": [
            "牛肉腌制",
            "炒牛肉蔬菜",
            "加煮熟面条翻炒",
            "加盐酱油出锅"
        ]
    },
    {
        "id": "local_181",
        "name": "可乐鸡翅",
        "category": "家常",
        "cuisineType": "中餐",
        "difficulty": 2,
        "time": 35,
        "calories": 450,
        "healthy": false,
        "ingredients": [
            "鸡翅",
            "可乐",
            "生抽",
            "老抽",
            "姜",
            "葱",
            "盐"
        ],
        "steps": [
            "鸡翅煎香",
            "加可乐酱油炖至汁浓",
            "调盐出锅"
        ]
    },
    {
        "id": "local_182",
        "name": "黄焖鸡米饭",
        "category": "家常",
        "cuisineType": "中餐",
        "difficulty": 3,
        "time": 40,
        "calories": 550,
        "healthy": true,
        "ingredients": [
            "鸡块",
            "土豆",
            "胡萝卜",
            "洋葱",
            "生抽",
            "老抽",
            "盐",
            "油"
        ],
        "steps": [
            "鸡块煎香",
            "加蔬菜炒",
            "加调料加水炖",
            "收汁配米饭"
        ]
    },
    {
        "id": "local_183",
        "name": "糖醋排骨",
        "category": "家常",
        "cuisineType": "中餐",
        "difficulty": 3,
        "time": 50,
        "calories": 550,
        "healthy": false,
        "ingredients": [
            "排骨",
            "糖",
            "醋",
            "生抽",
            "老抽",
            "姜",
            "葱",
            "盐",
            "油"
        ],
        "steps": [
            "排骨焯水煎香",
            "炒糖色",
            "加排骨调料炖至入味"
        ]
    },
    {
        "id": "local_184",
        "name": "番茄炒蛋",
        "category": "家常",
        "cuisineType": "中餐",
        "difficulty": 1,
        "time": 15,
        "calories": 250,
        "healthy": true,
        "ingredients": [
            "鸡蛋",
            "番茄",
            "盐",
            "糖",
            "油",
            "葱"
        ],
        "steps": [
            "鸡蛋炒熟盛出",
            "番茄炒软",
            "加蛋翻炒",
            "调味撒葱"
        ]
    },
    {
        "id": "local_185",
        "name": "干锅花菜",
        "category": "川菜",
        "cuisineType": "中餐",
        "difficulty": 3,
        "time": 25,
        "calories": 300,
        "healthy": true,
        "ingredients": [
            "花菜",
            "五花肉",
            "干辣椒",
            "花椒",
            "姜",
            "蒜",
            "盐",
            "油"
        ],
        "steps": [
            "花菜焯水",
            "炒肉五花肉干辣椒花椒",
            "加花菜翻炒",
            "调味收汁"
        ]
    },
    {
        "id": "local_186",
        "name": "口水鸡",
        "category": "川菜",
        "cuisineType": "中餐",
        "difficulty": 4,
        "time": 30,
        "calories": 350,
        "healthy": true,
        "ingredients": [
            "鸡胸肉",
            "花椒油",
            "辣椒粉",
            "酱油",
            "醋",
            "蒜",
            "姜",
            "葱",
            "糖"
        ],
        "steps": [
            "鸡蒸熟切块",
            "调料拌匀浇在鸡上"
        ]
    },
    {
        "id": "local_187",
        "name": "孜然牛肉",
        "category": "家常",
        "cuisineType": "中餐",
        "difficulty": 3,
        "time": 20,
        "calories": 400,
        "healthy": true,
        "ingredients": [
            "牛肉片",
            "孜然粉",
            "辣椒粉",
            "盐",
            "油",
            "洋葱"
        ],
        "steps": [
            "牛肉腌制",
            "炒洋葱牛肉快炒",
            "加孜然辣椒粉出锅"
        ]
    },
    {
        "id": "local_188",
        "name": "黑椒牛柳",
        "category": "西餐",
        "cuisineType": "西餐",
        "difficulty": 3,
        "time": 20,
        "calories": 450,
        "healthy": true,
        "ingredients": [
            "牛肉条",
            "洋葱",
            "黑胡椒粉",
            "盐",
            "油"
        ],
        "steps": [
            "牛肉腌黑胡椒盐",
            "快炒洋葱牛肉",
            "调味出锅"
        ]
    },
    {
        "id": "local_189",
        "name": "烤三文鱼",
        "category": "西餐",
        "cuisineType": "西餐",
        "difficulty": 2,
        "time": 20,
        "calories": 350,
        "healthy": true,
        "ingredients": [
            "三文鱼",
            "盐",
            "黑胡椒",
            "橄榄油",
            "柠檬"
        ],
        "steps": [
            "鱼抹盐黑胡椒橄榄油",
            "烤 12–15 分钟",
            "出炉挤柠檬汁"
        ]
    },
    {
        "id": "local_190",
        "name": "意大利肉酱面",
        "category": "意大利菜",
        "cuisineType": "西餐",
        "difficulty": 3,
        "time": 30,
        "calories": 500,
        "healthy": true,
        "ingredients": [
            "意面",
            "牛肉末",
            "番茄酱",
            "洋葱",
            "蒜",
            "盐",
            "黑胡椒",
            "橄榄油"
        ],
        "steps": [
            "炒洋葱蒜牛肉末",
            "加番茄酱炖煮",
            "拌意面出锅"
        ]
    },
    {
        "id": "local_191",
        "name": "法式焗土豆泥",
        "category": "西餐",
        "cuisineType": "西餐",
        "difficulty": 2,
        "time": 35,
        "calories": 300,
        "healthy": true,
        "ingredients": [
            "土豆",
            "奶油",
            "牛奶",
            "盐",
            "黑胡椒",
            "帕尔马干酪"
        ],
        "steps": [
            "土豆煮软捣泥",
            "加奶油牛奶调匀",
            "入烤箱焗 15 分钟",
            "撒干酪出炉"
        ]
    },
    {
        "id": "local_192",
        "name": "烤鸡胸",
        "category": "西餐",
        "cuisineType": "西餐",
        "difficulty": 2,
        "time": 25,
        "calories": 250,
        "healthy": true,
        "ingredients": [
            "鸡胸肉",
            "盐",
            "黑胡椒",
            "橄榄油",
            "迷迭香"
        ],
        "steps": [
            "鸡胸腌制",
            "烤 20 分钟",
            "撒迷迭香"
        ]
    },
    {
        "id": "local_193",
        "name": "意式烤蔬菜",
        "category": "意大利菜",
        "cuisineType": "西餐",
        "difficulty": 2,
        "time": 30,
        "calories": 200,
        "healthy": true,
        "ingredients": [
            "西葫芦",
            "茄子",
            "红椒",
            "橄榄油",
            "盐",
            "迷迭香"
        ],
        "steps": [
            "蔬菜切块拌油盐迷迭香",
            "烤 25 分钟翻一次"
        ]
    },
    {
        "id": "local_194",
        "name": "培根炒蛋",
        "category": "西餐",
        "cuisineType": "西餐",
        "difficulty": 1,
        "time": 10,
        "calories": 300,
        "healthy": false,
        "ingredients": [
            "鸡蛋",
            "培根",
            "盐",
            "黑胡椒",
            "油"
        ],
        "steps": [
            "培根煎香",
            "加入鸡蛋炒熟",
            "加盐黑胡椒出锅"
        ]
    },
    {
        "id": "local_195",
        "name": "香煎牛排",
        "category": "西餐",
        "cuisineType": "西餐",
        "difficulty": 3,
        "time": 20,
        "calories": 500,
        "healthy": true,
        "ingredients": [
            "牛排",
            "盐",
            "黑胡椒",
            "黄油",
            "迷迭香"
        ],
        "steps": [
            "牛排抹盐黑胡椒",
            "煎至喜欢熟度",
            "加黄油迷迭香"
        ]
    },
    {
        "id": "local_196",
        "name": "意式蔬菜汤",
        "category": "意大利菜",
        "cuisineType": "西餐",
        "difficulty": 2,
        "time": 30,
        "calories": 150,
        "healthy": true,
        "ingredients": [
            "西红柿",
            "胡萝卜",
            "洋葱",
            "西葫芦",
            "盐",
            "橄榄油"
        ],
        "steps": [
            "蔬菜切块炒香",
            "加水煮至熟",
            "调味出锅"
        ]
    },
    {
        "id": "local_197",
        "name": "凯撒沙拉",
        "category": "西餐",
        "cuisineType": "西餐",
        "difficulty": 2,
        "time": 15,
        "calories": 200,
        "healthy": true,
        "ingredients": [
            "生菜",
            "鸡胸肉",
            "面包丁",
            "凯撒酱",
            "帕尔马干酪"
        ],
        "steps": [
            "鸡胸煎熟切片",
            "生菜拌酱",
            "撒面包丁干酪"
        ]
    },
    {
        "id": "local_198",
        "name": "培根卷芦笋",
        "category": "西餐",
        "cuisineType": "西餐",
        "difficulty": 2,
        "time": 15,
        "calories": 180,
        "healthy": true,
        "ingredients": [
            "芦笋",
            "培根",
            "盐",
            "黑胡椒",
            "橄榄油"
        ],
        "steps": [
            "芦笋卷培根",
            "烤 12 分钟",
            "撒盐黑胡椒"
        ]
    },
    {
        "id": "local_199",
        "name": "水煮鱼",
        "category": "川菜",
        "cuisineType": "中餐",
        "difficulty": 4,
        "time": 40,
        "calories": 500,
        "healthy": false,
        "ingredients": [
            "草鱼",
            "豆芽",
            "辣椒",
            "花椒",
            "姜",
            "蒜",
            "豆瓣酱",
            "油",
            "盐"
        ],
        "steps": [
            "鱼切片",
            "准备配菜豆芽",
            "炒底料（辣椒花椒姜蒜）",
            "加入豆瓣酱",
            "煮水加鱼片",
            "浇热油"
        ]
    },
    {
        "id": "local_200",
        "name": "湘西外婆菜",
        "category": "湘菜",
        "cuisineType": "中餐",
        "difficulty": 2,
        "time": 30,
        "calories": 250,
        "healthy": true,
        "ingredients": [
            "腊肉",
            "干豆角",
            "南瓜",
            "姜",
            "蒜",
            "盐",
            "油"
        ],
        "steps": [
            "腊肉切片煸香",
            "豆角泡发切段",
            "南瓜切块",
            "一同翻炒姜蒜",
            "加水焖熟",
            "调味出锅"
        ]
    },
    {
        "id": "local_201",
        "name": "口味虾（小龙虾）",
        "category": "湘菜",
        "cuisineType": "中餐",
        "difficulty": 4,
        "time": 50,
        "calories": 700,
        "healthy": false,
        "ingredients": [
            "小龙虾",
            "啤酒",
            "干辣椒",
            "花椒",
            "蒜",
            "姜",
            "豆瓣酱",
            "盐",
            "糖",
            "香菜"
        ],
        "steps": [
            "虾洗净开背",
            "炒香姜蒜干辣椒花椒",
            "加豆瓣酱煸香",
            "倒啤酒",
            "放虾煮",
            "收汁撒香菜"
        ]
    },
    {
        "id": "local_202",
        "name": "白切鸡",
        "category": "粤菜",
        "cuisineType": "中餐",
        "difficulty": 2,
        "time": 25,
        "calories": 300,
        "healthy": true,
        "ingredients": [
            "整鸡",
            "葱",
            "姜",
            "盐",
            "香油"
        ],
        "steps": [
            "鸡洗净",
            "水煮鸡加葱姜",
            "煮熟后冰水冷却",
            "切块摆盘",
            "浇香油蘸盐或姜葱油"
        ]
    },
    {
        "id": "local_203",
        "name": "干炒牛河",
        "category": "粤菜",
        "cuisineType": "中餐",
        "difficulty": 3,
        "time": 20,
        "calories": 500,
        "healthy": false,
        "ingredients": [
            "河粉",
            "牛肉",
            "豆芽",
            "葱",
            "酱油",
            "油",
            "盐"
        ],
        "steps": [
            "牛肉切片腌制",
            "热锅快炒牛肉",
            "加入河粉",
            "加入豆芽葱",
            "调酱油盐快速翻炒"
        ]
    },
    {
        "id": "local_204",
        "name": "咕噜肉（糖醋咕噜肉）",
        "category": "粤菜",
        "cuisineType": "中餐",
        "difficulty": 3,
        "time": 30,
        "calories": 550,
        "healthy": false,
        "ingredients": [
            "猪里脊肉",
            "菠萝",
            "青椒",
            "洋葱",
            "番茄酱",
            "糖",
            "醋",
            "淀粉",
            "油"
        ],
        "steps": [
            "肉切块裹淀粉炸",
            "菠萝洋葱青椒切块",
            "炒料（番茄酱糖醋）",
            "加入蔬菜和肉块",
            "稍煮收汁"
        ]
    },
    {
        "id": "local_205",
        "name": "蒸排骨（豉汁蒸排骨）",
        "category": "粤菜",
        "cuisineType": "中餐",
        "difficulty": 2,
        "time": 25,
        "calories": 450,
        "healthy": false,
        "ingredients": [
            "猪小排",
            "豉汁（豆豉）",
            "蒜",
            "姜",
            "生抽",
            "油",
            "糖"
        ],
        "steps": [
            "排骨切小段",
            "用豆豉蒜姜生抽腌制",
            "摆盘蒸约 15–20 分钟",
            "取出淋一点油"
        ]
    },
    {
        "id": "local_206",
        "name": "剁椒蒸豆腐",
        "category": "湘菜",
        "cuisineType": "中餐",
        "difficulty": 2,
        "time": 20,
        "calories": 150,
        "healthy": true,
        "ingredients": [
            "嫩豆腐",
            "剁椒",
            "蒜",
            "姜",
            "葱",
            "盐",
            "油"
        ],
        "steps": [
            "豆腐切块",
            "剁椒蒜姜铺上",
            "蒸 8–10 分钟",
            "撒葱、淋油"
        ]
    },
    {
        "id": "local_207",
        "name": "农家小炒肉",
        "category": "湘菜",
        "cuisineType": "中餐",
        "difficulty": 3,
        "time": 30,
        "calories": 500,
        "healthy": false,
        "ingredients": [
            "五花肉",
            "青椒",
            "干辣椒",
            "蒜",
            "姜",
            "酱油",
            "盐",
            "油"
        ],
        "steps": [
            "肉切片煸出油",
            "放姜蒜干辣椒爆香",
            "加入青椒和肉片",
            "调味翻炒"
        ]
    },
    {
        "id": "local_208",
        "name": "地三鲜",
        "category": "东北菜",
        "cuisineType": "中餐",
        "difficulty": 2,
        "time": 25,
        "calories": 320,
        "healthy": true,
        "ingredients": [
            "土豆",
            "茄子",
            "青椒",
            "蒜",
            "盐",
            "酱油",
            "油"
        ],
        "steps": [
            "土豆茄子切块炸或煎",
            "青椒切块",
            "炒蒜爆香",
            "加入三种蔬菜翻炒",
            "加盐酱油调味"
        ]
    },
    {
        "id": "local_209",
        "name": "锅包肉",
        "category": "东北菜",
        "cuisineType": "中餐",
        "difficulty": 3,
        "time": 35,
        "calories": 600,
        "healthy": false,
        "ingredients": [
            "猪里脊肉",
            "淀粉",
            "糖",
            "醋",
            "葱",
            "姜",
            "油"
        ],
        "steps": [
            "肉切片裹淀粉炸",
            "调糖醋汁",
            "炸好的肉回锅浇汁",
            "撒葱姜出锅"
        ]
    },
    {
        "id": "local_210",
        "name": "小鸡炖蘑菇",
        "category": "东北菜",
        "cuisineType": "中餐",
        "difficulty": 3,
        "time": 60,
        "calories": 450,
        "healthy": true,
        "ingredients": [
            "小鸡（或鸡块）",
            "干蘑菇",
            "土豆",
            "姜",
            "葱",
            "盐",
            "油",
            "水"
        ],
        "steps": [
            "鸡块焯水",
            "蘑菇泡发",
            "锅中加油炒鸡块",
            "加土豆蘑菇",
            "加水炖 40–50 分钟",
            "调盐出锅"
        ]
    },
    {
        "id": "local_211",
        "name": "锅塌豆腐",
        "category": "鲁菜",
        "cuisineType": "中餐",
        "difficulty": 3,
        "time": 30,
        "calories": 300,
        "healthy": true,
        "ingredients": [
            "豆腐",
            "鸡蛋",
            "葱",
            "姜",
            "酱油",
            "盐",
            "油"
        ],
        "steps": [
            "豆腐切块拍蛋液",
            "煎豆腐两面金黄",
            "加葱姜煸",
            "加少量水和酱油煮",
            "收汁出锅"
        ]
    },
    {
        "id": "local_212",
        "name": "九转大肠",
        "category": "鲁菜",
        "cuisineType": "中餐",
        "difficulty": 4,
        "time": 90,
        "calories": 750,
        "healthy": false,
        "ingredients": [
            "猪大肠",
            "豆瓣酱",
            "糖",
            "醋",
            "料酒",
            "姜",
            "蒜",
            "辣椒",
            "酱油"
        ],
        "steps": [
            "大肠清洗干净",
            "焯水",
            "煸香姜蒜",
            "加入调料和大肠慢炖",
            "调酸甜咸辣味",
            "收汁"
        ]
    },
    {
        "id": "local_213",
        "name": "糖醋鲤鱼",
        "category": "鲁菜",
        "cuisineType": "中餐",
        "difficulty": 4,
        "time": 50,
        "calories": 650,
        "healthy": false,
        "ingredients": [
            "鲤鱼",
            "番茄酱",
            "糖",
            "醋",
            "姜",
            "蒜",
            "盐",
            "油",
            "葱",
            "水淀粉"
        ],
        "steps": [
            "鱼处理干净",
            "炸至金黄",
            "调糖醋汁",
            "将汁浇在鱼上",
            "撒葱姜"
        ]
    },
    {
        "id": "local_214",
        "name": "文思豆腐",
        "category": "苏菜",
        "cuisineType": "中餐",
        "difficulty": 3,
        "time": 40,
        "calories": 200,
        "healthy": true,
        "ingredients": [
            "嫩豆腐",
            "高汤",
            "鸡胸肉",
            "姜",
            "盐",
            "鸡蛋清",
            "香油"
        ],
        "steps": [
            "豆腐切丝",
            "鸡肉切丝",
            "煮高汤",
            "把豆腐鸡肉放入汤中",
            "打蛋清勾芡",
            "淋香油"
        ]
    },
    {
        "id": "local_215",
        "name": "清汤狮子头",
        "category": "苏菜",
        "cuisineType": "中餐",
        "difficulty": 4,
        "time": 90,
        "calories": 500,
        "healthy": false,
        "ingredients": [
            "猪肉末",
            "蛋清",
            "葱姜",
            "盐",
            "高汤",
            "淀粉",
            "青菜"
        ],
        "steps": [
            "肉末加蛋清葱姜拌",
            "搓成大丸子",
            "下锅煮至浮起",
            "加高汤炖",
            "配青菜"
        ]
    },
    {
        "id": "local_216",
        "name": "叫化鸡",
        "category": "浙菜",
        "cuisineType": "中餐",
        "difficulty": 4,
        "time": 120,
        "calories": 700,
        "healthy": false,
        "ingredients": [
            "整鸡",
            "香菇",
            "咸蛋黄",
            "荷叶",
            "盐",
            "葱",
            "姜",
            "油"
        ],
        "steps": [
            "鸡腌制",
            "香菇蛋黄塞入鸡中",
            "用荷叶包裹",
            "泥封包裹外层",
            "烤或炖 1–2 小时"
        ]
    },
    {
        "id": "local_217",
        "name": "西湖醋鱼",
        "category": "浙菜",
        "cuisineType": "中餐",
        "difficulty": 4,
        "time": 45,
        "calories": 400,
        "healthy": true,
        "ingredients": [
            "草鱼",
            "糖",
            "醋",
            "姜",
            "葱",
            "淀粉",
            "水",
            "盐"
        ],
        "steps": [
            "鱼切片",
            "调糖醋汁",
            "煮汁淋鱼",
            "勾芡出锅撒葱姜"
        ]
    },
    {
        "id": "local_218",
        "name": "毛豆炖排骨",
        "category": "徽菜",
        "cuisineType": "中餐",
        "difficulty": 3,
        "time": 70,
        "calories": 450,
        "healthy": true,
        "ingredients": [
            "猪排骨",
            "毛豆",
            "姜",
            "葱",
            "盐",
            "料酒",
            "水"
        ],
        "steps": [
            "排骨焯水",
            "毛豆洗净",
            "排骨和豆一起炖",
            "加姜葱",
            "炖熟后调盐"
        ]
    },
    {
        "id": "local_219",
        "name": "佛跳墙",
        "category": "闽菜",
        "cuisineType": "中餐",
        "difficulty": 5,
        "time": 240,
        "calories": 800,
        "healthy": false,
        "ingredients": [
            "海参",
            "鲍鱼",
            "鱼翅",
            "鸽蛋",
            "鸡肉",
            "猪蹄筋",
            "火腿",
            "香菇",
            "高汤",
            "料酒",
            "姜",
            "葱"
        ],
        "steps": [
            "所有主料切块",
            "香菇泡发",
            "将食材逐层放入砂锅",
            "加高汤料酒",
            "慢火炖数小时"
        ]
    },
    {
        "id": "local_220",
        "name": "清炖甲鱼",
        "category": "闽菜",
        "cuisineType": "中餐",
        "difficulty": 4,
        "time": 180,
        "calories": 600,
        "healthy": true,
        "ingredients": [
            "甲鱼",
            "姜",
            "葱",
            "盐",
            "料酒",
            "水"
        ],
        "steps": [
            "甲鱼处理干净",
            "焯水去腥",
            "加姜葱和水炖",
            "慢火炖 2–3 小时",
            "调盐出锅"
        ]
    },
    {
        "id": "local_221",
        "name": "干贝扒菜心",
        "category": "粤菜",
        "cuisineType": "中餐",
        "difficulty": 3,
        "time": 25,
        "calories": 220,
        "healthy": true,
        "ingredients": [
            "菜心",
            "干贝",
            "蒜",
            "盐",
            "油",
            "鸡汤",
            "淀粉"
        ],
        "steps": [
            "干贝泡发",
            "菜心焯水",
            "蒜末爆香",
            "加鸡汤和干贝",
            "勾芡",
            "浇在菜心上"
        ]
    },
    {
        "id": "local_222",
        "name": "豆豉蒸排骨",
        "category": "粤菜",
        "cuisineType": "中餐",
        "difficulty": 2,
        "time": 25,
        "calories": 430,
        "healthy": false,
        "ingredients": [
            "排骨",
            "豆豉",
            "蒜",
            "姜",
            "生抽",
            "糖",
            "油"
        ],
        "steps": [
            "排骨切小块",
            "腌豆豉蒜姜生抽",
            "蒸 15–20 分钟",
            "起锅前淋少量油"
        ]
    },
    {
        "id": "local_223",
        "name": "上海红烧肉",
        "category": "苏菜",
        "cuisineType": "中餐",
        "difficulty": 3,
        "time": 75,
        "calories": 700,
        "healthy": false,
        "ingredients": [
            "五花肉",
            "生抽",
            "老抽",
            "冰糖",
            "姜",
            "葱",
            "料酒",
            "水"
        ],
        "steps": [
            "五花肉切块焯水",
            "煸香姜葱",
            "下肉煎出油",
            "加入调料和水",
            "小火红烧 1 小时左右"
        ]
    },
    {
        "id": "local_224",
        "name": "叫化童鸡",
        "category": "浙菜",
        "cuisineType": "中餐",
        "difficulty": 4,
        "time": 120,
        "calories": 650,
        "healthy": false,
        "ingredients": [
            "小鸡",
            "糯米",
            "香菇",
            "咸蛋黄",
            "荷叶",
            "泥土",
            "盐",
            "姜",
            "葱"
        ],
        "steps": [
            "鸡腌制",
            "糯米香菇蛋黄塞入鸡",
            "荷叶包裹",
            "外裹泥",
            "烤或焖几小时"
        ]
    },
    {
        "id": "local_225",
        "name": "龙井虾仁",
        "category": "浙菜",
        "cuisineType": "中餐",
        "difficulty": 3,
        "time": 25,
        "calories": 280,
        "healthy": true,
        "ingredients": [
            "虾仁",
            "龙井茶叶",
            "鸡蛋清",
            "盐",
            "淀粉",
            "油"
        ],
        "steps": [
            "虾仁腌制",
            "鸡蛋清打发",
            "虾仁挂蛋清淀粉",
            "热锅快炒",
            "最后撒茶叶轻拌"
        ]
    },
    {
        "id": "local_226",
        "name": "红烧甲鱼",
        "category": "徽菜",
        "cuisineType": "中餐",
        "difficulty": 4,
        "time": 180,
        "calories": 700,
        "healthy": false,
        "ingredients": [
            "甲鱼",
            "红枣",
            "枸杞",
            "姜",
            "料酒",
            "盐",
            "老抽",
            "糖",
            "高汤"
        ],
        "steps": [
            "甲鱼处理",
            "焯水",
            "与红枣枸杞姜一起下锅",
            "加料酒老抽糖高汤",
            "慢火炖 2–3 小时"
        ]
    },
    {
        "id": "local_227",
        "name": "葱烧海参",
        "category": "鲁菜",
        "cuisineType": "中餐",
        "difficulty": 4,
        "time": 90,
        "calories": 480,
        "healthy": true,
        "ingredients": [
            "海参",
            "葱",
            "姜",
            "酱油",
            "糖",
            "高汤",
            "料酒"
        ],
        "steps": [
            "海参泡发",
            "葱姜爆香",
            "下海参煸",
            "加入高汤酱油糖",
            "慢炖 1 小时"
        ]
    },
    {
        "id": "local_228",
        "name": "扬州炒饭",
        "category": "苏菜",
        "cuisineType": "中餐",
        "difficulty": 2,
        "time": 20,
        "calories": 550,
        "healthy": false,
        "ingredients": [
            "米饭",
            "鸡蛋",
            "虾仁",
            "火腿",
            "豌豆",
            "胡萝卜",
            "葱",
            "盐",
            "油"
        ],
        "steps": [
            "鸡蛋炒散",
            "虾仁火腿胡萝卜切丁",
            "热锅炒饭",
            "加入所有配料",
            "加盐调味"
        ]
    },
    {
        "id": "local_229",
        "name": "芙蓉蛋",
        "category": "家常",
        "cuisineType": "中餐",
        "difficulty": 1,
        "time": 10,
        "calories": 150,
        "healthy": true,
        "ingredients": [
            "鸡蛋",
            "盐",
            "水",
            "油"
        ],
        "steps": [
            "鸡蛋打匀加水",
            "热锅少油",
            "倒蛋液慢煎",
            "轻翻面",
            "稍微定型出锅"
        ]
    },
    {
        "id": "local_230",
        "name": "回锅豆腐",
        "category": "川菜",
        "cuisineType": "中餐",
        "difficulty": 3,
        "time": 25,
        "calories": 300,
        "healthy": true,
        "ingredients": [
            "老豆腐",
            "豆瓣酱",
            "青蒜",
            "盐",
            "油",
            "姜",
            "蒜"
        ],
        "steps": [
            "豆腐切块煎至微黄",
            "炒姜蒜爆香",
            "加豆瓣酱",
            "加入豆腐翻炒",
            "放青蒜出锅"
        ]
    },
    {
        "id": "local_231",
        "name": "三杯鸡",
        "category": "闽菜",
        "cuisineType": "中餐",
        "difficulty": 3,
        "time": 45,
        "calories": 500,
        "healthy": false,
        "ingredients": [
            "鸡腿肉",
            "酱油",
            "米酒",
            "香油",
            "姜",
            "蒜",
            "罗勒叶",
            "糖"
        ],
        "steps": [
            "鸡切块",
            "热锅加油炒姜蒜",
            "加鸡肉煎",
            "分别加入一杯酱油一杯酒一杯香油",
            "加罗勒叶",
            "中火煮到收汁"
        ]
    },
    {
        "id": "local_232",
        "name": "清汤牛腩",
        "category": "粤菜",
        "cuisineType": "中餐",
        "difficulty": 3,
        "time": 120,
        "calories": 450,
        "healthy": true,
        "ingredients": [
            "牛腩",
            "萝卜",
            "姜",
            "葱",
            "盐",
            "水"
        ],
        "steps": [
            "牛腩焯水",
            "加萝卜姜葱和水",
            "慢火炖 2 小时",
            "调盐出锅"
        ]
    },
    {
        "id": "local_233",
        "name": "西式牛肉炖蔬菜（Beef Stew）",
        "category": "西餐",
        "cuisineType": "西餐",
        "difficulty": 3,
        "time": 120,
        "calories": 600,
        "healthy": true,
        "ingredients": [
            "牛腩",
            "胡萝卜",
            "土豆",
            "洋葱",
            "番茄罐头",
            "牛肉高汤",
            "盐",
            "黑胡椒",
            "油"
        ],
        "steps": [
            "牛肉切块煎香",
            "加洋葱炒",
            "加入番茄罐头、高汤",
            "放胡萝卜土豆",
            "炖 1.5–2 小时",
            "调味出锅"
        ]
    },
    {
        "id": "local_234",
        "name": "白汁蘑菇鸡肉（Creamy Mushroom Chicken）",
        "category": "西餐",
        "cuisineType": "西餐",
        "difficulty": 3,
        "time": 40,
        "calories": 500,
        "healthy": false,
        "ingredients": [
            "鸡胸肉",
            "蘑菇",
            "洋葱",
            "奶油",
            "牛奶",
            "盐",
            "黑胡椒",
            "面粉"
        ],
        "steps": [
            "鸡肉切块煎到金黄",
            "炒蘑菇洋葱",
            "加入面粉炒",
            "倒入牛奶和奶油",
            "煮至浓稠",
            "调味"
        ]
    },
    {
        "id": "local_235",
        "name": "凯撒沙拉（Caesar Salad）",
        "category": "西餐",
        "cuisineType": "西餐",
        "difficulty": 2,
        "time": 20,
        "calories": 300,
        "healthy": true,
        "ingredients": [
            "生菜",
            "帕尔马干酪",
            "面包丁",
            "鸡蛋",
            "橄榄油",
            "刺山柑",
            "蒜",
            "柠檬汁",
            "安康鱼（可选）",
            "黑胡椒",
            "盐"
        ],
        "steps": [
            "面包丁煎脆",
            "做沙拉酱（鸡蛋、蒜、柠檬汁、安康鱼泥）",
            "拌生菜面包丁和酱",
            "撒干酪黑胡椒"
        ]
    },
    {
        "id": "local_236",
        "name": "法式洋葱汤（French Onion Soup）",
        "category": "西餐",
        "cuisineType": "西餐",
        "difficulty": 3,
        "time": 60,
        "calories": 250,
        "healthy": false,
        "ingredients": [
            "洋葱",
            "牛油或黄油",
            "高汤（鸡或牛）",
            "面包片",
            "帕尔马干酪",
            "盐",
            "黑胡椒"
        ],
        "steps": [
            "洋葱切丝慢炒至焦糖色",
            "加高汤煮",
            "汤倒入碗上面放面包片加干酪",
            "烤至干酪融化"
        ]
    },
    {
        "id": "local_237",
        "name": "煎三文鱼（Pan‑seared Salmon）",
        "category": "西餐",
        "cuisineType": "西餐",
        "difficulty": 2,
        "time": 20,
        "calories": 400,
        "healthy": true,
        "ingredients": [
            "三文鱼排",
            "盐",
            "黑胡椒",
            "橄榄油",
            "柠檬"
        ],
        "steps": [
            "三文鱼抹盐黑胡椒",
            "热锅加油煎皮面",
            "翻面煎",
            "出锅挤柠檬"
        ]
    },
    {
        "id": "local_238",
        "name": "意式蔬菜烤宽面条（Lasagna Vegetariana）",
        "category": "意大利菜",
        "cuisineType": "西餐",
        "difficulty": 4,
        "time": 90,
        "calories": 650,
        "healthy": true,
        "ingredients": [
            "宽面条片",
            "西葫芦",
            "茄子",
            "番茄酱",
            "马苏里拉奶酪",
            "洋葱",
            "橄榄油",
            "盐",
            "黑胡椒"
        ],
        "steps": [
            "蔬菜切片煎软",
            "做番茄酱",
            "排列面条蔬菜酱和奶酪分层",
            "烤 30–40 分钟"
        ]
    },
    {
        "id": "local_239",
        "name": "地中海烤蔬菜（Mediterranean Roasted Vegetables）",
        "category": "西餐",
        "cuisineType": "西餐",
        "difficulty": 2,
        "time": 40,
        "calories": 200,
        "healthy": true,
        "ingredients": [
            "茄子",
            "红椒",
            "西葫芦",
            "洋葱",
            "橄榄油",
            "盐",
            "黑胡椒",
            "迷迭香"
        ],
        "steps": [
            "蔬菜切块",
            "拌油盐黑胡椒迷迭香",
            "平铺烤盘",
            "烤 30–35 分钟"
        ]
    },
    {
        "id": "local_240",
        "name": "经典汉堡（Beef Burger）",
        "category": "西餐",
        "cuisineType": "西餐",
        "difficulty": 3,
        "time": 25,
        "calories": 650,
        "healthy": false,
        "ingredients": [
            "牛肉末",
            "汉堡胚",
            "生菜",
            "番茄",
            "洋葱",
            "芝士片",
            "盐",
            "黑胡椒",
            "油"
        ],
        "steps": [
            "牛肉末加盐胡椒拌",
            "做肉饼煎",
            "汉堡胚切开煎或烤",
            "夹生菜、番茄、洋葱、芝士、肉饼"
        ]
    },
    {
        "id": "local_241",
        "name": "西班牙海鲜饭（Paella）",
        "category": "西餐",
        "cuisineType": "西餐",
        "difficulty": 4,
        "time": 60,
        "calories": 600,
        "healthy": false,
        "ingredients": [
            "短米饭",
            "鸡肉",
            "虾",
            "贻贝",
            "洋葱",
            "红椒",
            "番茄",
            "鸡汤",
            "藏红花",
            "豌豆",
            "橄榄油",
            "盐"
        ],
        "steps": [
            "炒鸡肉洋葱红椒",
            "加番茄和米炒",
            "倒鸡汤藏红花",
            "加入虾和贻贝",
            "煮至米熟",
            "撒豌豆"
        ]
    },
    {
        "id": "local_242",
        "name": "土耳其烤肉串（Shish Kebab）",
        "category": "西餐",
        "cuisineType": "西餐",
        "difficulty": 3,
        "time": 30,
        "calories": 500,
        "healthy": false,
        "ingredients": [
            "羊肉块或牛肉块",
            "洋葱",
            "红椒",
            "青椒",
            "盐",
            "黑胡椒",
            "橄榄油",
            "柠檬汁",
            "香菜"
        ],
        "steps": [
            "肉块加盐胡椒柠檬汁腌",
            "蔬菜切块",
            "肉蔬菜串在签里",
            "烤或炙烤至熟",
            "撒香菜"
        ]
    },
    {
        "id": "local_243",
        "name": "日式照烧鸡腿（Teriyaki Chicken）",
        "category": "日本菜",
        "cuisineType": "西餐",
        "difficulty": 2,
        "time": 30,
        "calories": 450,
        "healthy": false,
        "ingredients": [
            "鸡腿",
            "酱油",
            "味醂",
            "糖",
            "姜",
            "蒜",
            "油"
        ],
        "steps": [
            "鸡腿切块",
            "调照烧汁",
            "煎鸡腿",
            "倒汁煮到浓稠",
            "收汁出锅"
        ]
    },
    {
        "id": "local_244",
        "name": "日式味增汤（Miso Soup）",
        "category": "日本菜",
        "cuisineType": "西餐",
        "difficulty": 1,
        "time": 10,
        "calories": 60,
        "healthy": true,
        "ingredients": [
            "味增（豆味噌）",
            "豆腐",
            "海带",
            "葱",
            "水"
        ],
        "steps": [
            "水煮海带",
            "加入味增调开",
            "放豆腐",
            "煮一分钟",
            "撒葱出锅"
        ]
    },
    {
        "id": "local_245",
        "name": "韩国泡菜炒饭（Kimchi Fried Rice）",
        "category": "韩国菜",
        "cuisineType": "西餐",
        "difficulty": 2,
        "time": 20,
        "calories": 500,
        "healthy": false,
        "ingredients": [
            "米饭",
            "泡菜",
            "火腿或午餐肉",
            "鸡蛋",
            "葱",
            "油",
            "酱油"
        ],
        "steps": [
            "火腿切丁炒香",
            "加泡菜翻炒",
            "加入米饭",
            "打鸡蛋拌",
            "加葱和酱油调味"
        ]
    },
    {
        "id": "local_246",
        "name": "越南牛肉粉（Phở bò）",
        "category": "越南菜",
        "cuisineType": "西餐",
        "difficulty": 3,
        "time": 90,
        "calories": 550,
        "healthy": true,
        "ingredients": [
            "米粉",
            "牛肉片",
            "洋葱",
            "姜",
            "香茅",
            "八角",
            "桂皮",
            "盐",
            "蔬菜（豆芽、香菜等）"
        ],
        "steps": [
            "牛骨汤熬制加香料",
            "粉煮熟",
            "牛肉片烫熟",
            "组合米粉、牛肉、汤和配菜"
        ]
    },
    {
        "id": "local_247",
        "name": "希腊沙拉（Greek Salad）",
        "category": "西餐",
        "cuisineType": "西餐",
        "difficulty": 1,
        "time": 15,
        "calories": 250,
        "healthy": true,
        "ingredients": [
            "番茄",
            "黄瓜",
            "红洋葱",
            "橄榄",
            "羊奶酪",
            "橄榄油",
            "柠檬汁",
            "盐",
            "黑胡椒"
        ],
        "steps": [
            "番茄黄瓜切块",
            "洋葱切丝",
            "加橄榄和奶酪",
            "拌橄榄油柠檬汁盐黑胡椒"
        ]
    },
    {
        "id": "local_248",
        "name": "法式烤鸡（Roast Chicken）",
        "category": "西餐",
        "cuisineType": "西餐",
        "difficulty": 3,
        "time": 90,
        "calories": 700,
        "healthy": false,
        "ingredients": [
            "整鸡",
            "黄油",
            "盐",
            "黑胡椒",
            "迷迭香",
            "柠檬",
            "大蒜"
        ],
        "steps": [
            "鸡内外抹盐胡椒",
            "塞香草大蒜柠檬",
            "鸡身涂黄油",
            "烤约 1.5 小时",
            "中途翻或浇汁"
        ]
    },
    {
        "id": "local_249",
        "name": "意式南瓜汤（Pumpkin Soup）",
        "category": "西餐",
        "cuisineType": "西餐",
        "difficulty": 2,
        "time": 40,
        "calories": 200,
        "healthy": true,
        "ingredients": [
            "南瓜",
            "洋葱",
            "鸡汤或蔬菜汤",
            "盐",
            "奶油",
            "奶（可选）"
        ],
        "steps": [
            "南瓜切块蒸或煮熟",
            "洋葱炒软",
            "加入南瓜和汤煮",
            "用搅拌机打成泥",
            "加奶油奶调味"
        ]
    },
    {
        "id": "local_250",
        "name": "墨西哥玉米饼（Tacos）",
        "category": "西餐",
        "cuisineType": "西餐",
        "difficulty": 3,
        "time": 30,
        "calories": 450,
        "healthy": false,
        "ingredients": [
            "玉米饼或面饼",
            "牛肉末或鸡肉",
            "生菜",
            "番茄",
            "洋葱",
            "芝士",
            "塔可调味料",
            "油"
        ],
        "steps": [
            "肉煎熟拌调味料",
            "蔬菜切丁",
            "玉米饼加肉蔬菜芝士",
            "可稍微加热"
        ]
    },
    {
        "id": "local_251",
        "name": "希腊烤羊排（Greek Grilled Lamb Chops）",
        "category": "西餐",
        "cuisineType": "西餐",
        "difficulty": 3,
        "time": 35,
        "calories": 650,
        "healthy": false,
        "ingredients": [
            "羊排",
            "橄榄油",
            "迷迭香",
            "蒜",
            "盐",
            "黑胡椒",
            "柠檬汁"
        ],
        "steps": [
            "羊排抹油盐迷迭香蒜",
            "腌制",
            "烤或煎至喜欢熟度",
            "出锅挤柠檬汁"
        ]
    },
    {
        "id": "local_252",
        "cuisineType": "中餐",
        "name": "土豆炖牛肉",
        "category": "家常菜",
        "difficulty": 3,
        "time": 60,
        "calories": 400,
        "healthy": true,
        "ingredients": [
            "牛肉",
            "土豆",
            "葱",
            "姜",
            "酱油",
            "料酒",
            "盐"
        ],
        "steps": [
            "牛肉切块焯水",
            "炒葱姜",
            "加入牛肉翻炒",
            "加入土豆炖煮",
            "调味出锅"
        ]
    },
    {
        "id": "local_253",
        "cuisineType": "中餐",
        "name": "炸酱面",
        "category": "京菜",
        "difficulty": 2,
        "time": 25,
        "calories": 350,
        "healthy": false,
        "ingredients": [
            "面条",
            "猪肉末",
            "黄豆酱",
            "葱",
            "黄瓜"
        ],
        "steps": [
            "煮面",
            "炒肉末",
            "加入酱料",
            "拌面",
            "加入黄瓜丝"
        ]
    },
    {
        "id": "local_254",
        "cuisineType": "中餐",
        "name": "西红柿牛腩汤",
        "category": "家常菜",
        "difficulty": 2,
        "time": 60,
        "calories": 250,
        "healthy": true,
        "ingredients": [
            "牛腩",
            "西红柿",
            "葱",
            "姜",
            "盐"
        ],
        "steps": [
            "牛腩切块焯水",
            "西红柿切块",
            "炖牛腩",
            "加入西红柿煮",
            "调味出锅"
        ]
    },
    {
        "id": "local_255",
        "cuisineType": "中餐",
        "name": "清炒菠菜",
        "category": "家常菜",
        "difficulty": 1,
        "time": 8,
        "calories": 50,
        "healthy": true,
        "ingredients": [
            "菠菜",
            "蒜",
            "盐",
            "油"
        ],
        "steps": [
            "菠菜洗净",
            "蒜切末炒香",
            "加菠菜翻炒",
            "调味出锅"
        ]
    },
    {
        "id": "local_256",
        "cuisineType": "中餐",
        "name": "酱爆茄子",
        "category": "川菜",
        "difficulty": 2,
        "time": 20,
        "calories": 180,
        "healthy": true,
        "ingredients": [
            "茄子",
            "蒜",
            "豆瓣酱",
            "葱",
            "生抽",
            "糖",
            "油"
        ],
        "steps": [
            "茄子切条",
            "炸茄子",
            "炒蒜葱",
            "加入茄子和调料翻炒",
            "出锅"
        ]
    },
    {
        "id": "local_257",
        "cuisineType": "中餐",
        "name": "清蒸虾",
        "category": "粤菜",
        "difficulty": 2,
        "time": 15,
        "calories": 120,
        "healthy": true,
        "ingredients": [
            "虾",
            "姜",
            "葱",
            "盐",
            "油"
        ],
        "steps": [
            "虾洗净",
            "铺姜葱",
            "蒸虾",
            "调味出锅"
        ]
    },
    {
        "id": "local_258",
        "cuisineType": "中餐",
        "name": "番茄牛腩面",
        "category": "家常菜",
        "difficulty": 2,
        "time": 40,
        "calories": 350,
        "healthy": true,
        "ingredients": [
            "面条",
            "牛腩",
            "西红柿",
            "葱",
            "姜",
            "盐"
        ],
        "steps": [
            "牛腩炖煮",
            "西红柿切块",
            "煮面",
            "面加入汤和牛腩",
            "撒葱花"
        ]
    },
    {
        "id": "local_259",
        "cuisineType": "中餐",
        "name": "香菇炒青菜",
        "category": "家常菜",
        "difficulty": 1,
        "time": 12,
        "calories": 70,
        "healthy": true,
        "ingredients": [
            "香菇",
            "青菜",
            "蒜",
            "盐",
            "油"
        ],
        "steps": [
            "香菇切片",
            "青菜洗净",
            "炒蒜香",
            "加入香菇青菜翻炒",
            "调味出锅"
        ]
    },
    {
        "id": "local_260",
        "cuisineType": "中餐",
        "name": "蒜蓉粉丝蒸扇贝",
        "category": "粤菜",
        "difficulty": 3,
        "time": 25,
        "calories": 180,
        "healthy": true,
        "ingredients": [
            "扇贝",
            "粉丝",
            "蒜",
            "葱",
            "盐",
            "油"
        ],
        "steps": [
            "粉丝泡软",
            "蒜切末炒香",
            "扇贝铺粉丝加蒜",
            "蒸扇贝",
            "撒葱花"
        ]
    },
    {
        "id": "local_261",
        "cuisineType": "中餐",
        "name": "家常豆腐",
        "category": "家常菜",
        "difficulty": 1,
        "time": 15,
        "calories": 150,
        "healthy": true,
        "ingredients": [
            "豆腐",
            "葱",
            "蒜",
            "生抽",
            "盐",
            "油"
        ],
        "steps": [
            "豆腐切块",
            "炒葱蒜",
            "加入豆腐翻炒",
            "调味出锅"
        ]
    },
    {
        "id": "local_262",
        "cuisineType": "中餐",
        "name": "番茄牛腩炖土豆",
        "category": "家常菜",
        "difficulty": 3,
        "time": 70,
        "calories": 420,
        "healthy": true,
        "ingredients": [
            "牛腩",
            "番茄",
            "土豆",
            "葱",
            "姜",
            "盐"
        ],
        "steps": [
            "牛腩切块焯水",
            "番茄土豆切块",
            "炖牛腩",
            "加入土豆番茄煮",
            "调味出锅"
        ]
    },
    {
        "id": "local_263",
        "cuisineType": "中餐",
        "name": "木须肉",
        "category": "东北菜",
        "difficulty": 2,
        "time": 20,
        "calories": 280,
        "healthy": false,
        "ingredients": [
            "猪肉",
            "鸡蛋",
            "黄瓜",
            "木耳",
            "葱",
            "蒜",
            "酱油"
        ],
        "steps": [
            "猪肉切丝炒熟",
            "炒鸡蛋",
            "加入蔬菜翻炒",
            "加入调料出锅"
        ]
    },
    {
        "id": "local_264",
        "cuisineType": "中餐",
        "name": "炒鱿鱼须",
        "category": "家常菜",
        "difficulty": 2,
        "time": 15,
        "calories": 150,
        "healthy": true,
        "ingredients": [
            "鱿鱼须",
            "葱",
            "姜",
            "蒜",
            "盐",
            "油"
        ],
        "steps": [
            "鱿鱼须洗净",
            "炒葱姜蒜",
            "加入鱿鱼须快炒",
            "调味出锅"
        ]
    },
    {
        "id": "local_265",
        "cuisineType": "中餐",
        "name": "香菇炖鸡",
        "category": "家常菜",
        "difficulty": 3,
        "time": 50,
        "calories": 380,
        "healthy": true,
        "ingredients": [
            "鸡肉",
            "香菇",
            "葱",
            "姜",
            "料酒",
            "盐"
        ],
        "steps": [
            "鸡肉切块焯水",
            "香菇泡发",
            "炖鸡肉香菇",
            "调味出锅"
        ]
    },
    {
        "id": "local_266",
        "cuisineType": "中餐",
        "name": "凉拌黄瓜",
        "category": "家常菜",
        "difficulty": 1,
        "time": 10,
        "calories": 50,
        "healthy": true,
        "ingredients": [
            "黄瓜",
            "蒜",
            "醋",
            "盐",
            "糖"
        ],
        "steps": [
            "黄瓜切片",
            "蒜切末",
            "拌入调料",
            "冷藏片刻"
        ]
    },
    {
        "id": "local_267",
        "cuisineType": "中餐",
        "name": "香菇油菜",
        "category": "粤菜",
        "difficulty": 1,
        "time": 12,
        "calories": 70,
        "healthy": true,
        "ingredients": [
            "香菇",
            "油菜",
            "蒜",
            "盐",
            "油"
        ],
        "steps": [
            "香菇切片",
            "油菜洗净",
            "炒蒜香",
            "加入菜炒匀",
            "调味出锅"
        ]
    },
    {
        "id": "local_268",
        "cuisineType": "中餐",
        "name": "红焖羊肉",
        "category": "新疆菜",
        "difficulty": 3,
        "time": 90,
        "calories": 500,
        "healthy": false,
        "ingredients": [
            "羊肉",
            "葱",
            "姜",
            "料酒",
            "盐",
            "老抽",
            "糖"
        ],
        "steps": [
            "羊肉切块焯水",
            "炒葱姜",
            "加入羊肉翻炒",
            "加水慢炖",
            "调味出锅"
        ]
    },
    {
        "id": "local_269",
        "cuisineType": "中餐",
        "name": "炸春卷",
        "category": "家常菜",
        "difficulty": 2,
        "time": 30,
        "calories": 350,
        "healthy": false,
        "ingredients": [
            "春卷皮",
            "猪肉末",
            "胡萝卜",
            "白菜",
            "酱油",
            "油"
        ],
        "steps": [
            "准备馅料",
            "包春卷",
            "油炸至金黄",
            "装盘"
        ]
    },
    {
        "id": "local_270",
        "cuisineType": "中餐",
        "name": "葱油鸡",
        "category": "粤菜",
        "difficulty": 2,
        "time": 35,
        "calories": 320,
        "healthy": true,
        "ingredients": [
            "鸡",
            "葱",
            "姜",
            "酱油",
            "油",
            "盐"
        ],
        "steps": [
            "鸡处理干净",
            "蒸熟鸡肉",
            "炒葱姜油",
            "淋在鸡上"
        ]
    },
    {
        "id": "local_271",
        "cuisineType": "中餐",
        "name": "糖醋鱼",
        "category": "鲁菜",
        "difficulty": 3,
        "time": 40,
        "calories": 360,
        "healthy": false,
        "ingredients": [
            "鱼",
            "糖",
            "醋",
            "生抽",
            "盐",
            "油"
        ],
        "steps": [
            "鱼清理干净",
            "煎鱼",
            "调糖醋汁",
            "鱼裹汁出锅"
        ]
    },
    {
        "id": "local_272",
        "cuisineType": "中餐",
        "name": "韭菜炒鸡蛋",
        "category": "家常菜",
        "difficulty": 1,
        "time": 10,
        "calories": 150,
        "healthy": true,
        "ingredients": [
            "韭菜",
            "鸡蛋",
            "盐",
            "油"
        ],
        "steps": [
            "鸡蛋打散炒熟",
            "韭菜切段",
            "加入韭菜翻炒",
            "调味出锅"
        ]
    },
    {
        "id": "local_273",
        "cuisineType": "中餐",
        "name": "蚂蚁上树",
        "category": "川菜",
        "difficulty": 2,
        "time": 20,
        "calories": 180,
        "healthy": true,
        "ingredients": [
            "粉丝",
            "猪肉末",
            "豆瓣酱",
            "葱",
            "姜",
            "蒜",
            "油"
        ],
        "steps": [
            "粉丝泡软",
            "炒肉末和调料",
            "加入粉丝翻炒",
            "出锅"
        ]
    },
    {
        "id": "local_274",
        "cuisineType": "中餐",
        "name": "豉汁蒸排骨",
        "category": "粤菜",
        "difficulty": 2,
        "time": 25,
        "calories": 350,
        "healthy": true,
        "ingredients": [
            "排骨",
            "豆豉",
            "葱",
            "姜",
            "盐"
        ],
        "steps": [
            "排骨切块腌制",
            "铺豆豉",
            "蒸排骨",
            "撒葱姜出锅"
        ]
    },
    {
        "id": "local_275",
        "cuisineType": "中餐",
        "name": "干锅鸡翅",
        "category": "川菜",
        "difficulty": 3,
        "time": 30,
        "calories": 400,
        "healthy": false,
        "ingredients": [
            "鸡翅",
            "干辣椒",
            "花椒",
            "葱",
            "姜",
            "蒜",
            "盐",
            "油"
        ],
        "steps": [
            "鸡翅焯水",
            "炒辣椒花椒",
            "加入鸡翅翻炒",
            "调味出锅"
        ]
    },
    {
        "id": "local_276",
        "cuisineType": "中餐",
        "name": "木耳炒蛋",
        "category": "家常菜",
        "difficulty": 1,
        "time": 10,
        "calories": 130,
        "healthy": true,
        "ingredients": [
            "木耳",
            "鸡蛋",
            "盐",
            "油",
            "葱"
        ],
        "steps": [
            "木耳泡发",
            "鸡蛋打散炒熟",
            "加入木耳翻炒",
            "调味出锅"
        ]
    },
    {
        "id": "local_277",
        "cuisineType": "中餐",
        "name": "清炖鸡汤",
        "category": "家常菜",
        "difficulty": 2,
        "time": 60,
        "calories": 180,
        "healthy": true,
        "ingredients": [
            "鸡",
            "葱",
            "姜",
            "盐",
            "枸杞"
        ],
        "steps": [
            "鸡清理干净",
            "炖鸡汤",
            "加入枸杞",
            "调味出锅"
        ]
    },
    {
        "id": "local_278",
        "cuisineType": "中餐",
        "name": "蒜香排骨",
        "category": "家常菜",
        "difficulty": 2,
        "time": 40,
        "calories": 400,
        "healthy": false,
        "ingredients": [
            "排骨",
            "蒜",
            "盐",
            "油",
            "生抽",
            "糖"
        ],
        "steps": [
            "排骨焯水",
            "蒜切末炒香",
            "加入排骨翻炒",
            "加调料收汁出锅"
        ]
    },
    {
        "id": "local_279",
        "cuisineType": "中餐",
        "name": "番茄鸡蛋汤",
        "category": "家常菜",
        "difficulty": 1,
        "time": 10,
        "calories": 90,
        "healthy": true,
        "ingredients": [
            "番茄",
            "鸡蛋",
            "盐",
            "葱"
        ],
        "steps": [
            "番茄切块",
            "鸡蛋打散",
            "煮番茄",
            "倒入鸡蛋",
            "调味出锅"
        ]
    },
    {
        "id": "local_280",
        "cuisineType": "中餐",
        "name": "干煸豆角",
        "category": "川菜",
        "difficulty": 2,
        "time": 20,
        "calories": 180,
        "healthy": true,
        "ingredients": [
            "豆角",
            "干辣椒",
            "蒜",
            "盐",
            "油"
        ],
        "steps": [
            "豆角洗净切段",
            "煸炒豆角",
            "加入干辣椒蒜炒香",
            "调味出锅"
        ]
    },
    {
        "id": "local_281",
        "cuisineType": "中餐",
        "name": "青椒炒蛋",
        "category": "家常菜",
        "difficulty": 1,
        "time": 10,
        "calories": 160,
        "healthy": true,
        "ingredients": [
            "青椒",
            "鸡蛋",
            "盐",
            "油"
        ],
        "steps": [
            "鸡蛋打散炒熟",
            "青椒切片炒香",
            "加入鸡蛋翻炒",
            "调味出锅"
        ]
    },
    {
        "id": "local_282",
        "cuisineType": "中餐",
        "name": "酸辣汤",
        "category": "川菜",
        "difficulty": 2,
        "time": 20,
        "calories": 120,
        "healthy": true,
        "ingredients": [
            "豆腐",
            "木耳",
            "鸡蛋",
            "醋",
            "辣椒油",
            "盐"
        ],
        "steps": [
            "准备食材切丝",
            "煮汤底",
            "加入豆腐木耳",
            "倒入鸡蛋液",
            "调味出锅"
        ]
    },
    {
        "id": "local_283",
        "cuisineType": "中餐",
        "name": "韭菜炒虾仁",
        "category": "家常菜",
        "difficulty": 2,
        "time": 15,
        "calories": 200,
        "healthy": true,
        "ingredients": [
            "虾仁",
            "韭菜",
            "盐",
            "油",
            "蒜"
        ],
        "steps": [
            "虾仁处理干净",
            "韭菜切段",
            "炒虾仁",
            "加入韭菜翻炒",
            "调味出锅"
        ]
    },
    {
        "id": "local_284",
        "cuisineType": "中餐",
        "name": "干锅土豆片",
        "category": "川菜",
        "difficulty": 2,
        "time": 25,
        "calories": 200,
        "healthy": true,
        "ingredients": [
            "土豆",
            "干辣椒",
            "蒜",
            "盐",
            "油",
            "葱"
        ],
        "steps": [
            "土豆切片泡水",
            "干辣椒蒜炒香",
            "加入土豆片翻炒",
            "调味出锅"
        ]
    },
    {
        "id": "local_285",
        "cuisineType": "中餐",
        "name": "清炒黄豆芽",
        "category": "家常菜",
        "difficulty": 1,
        "time": 8,
        "calories": 50,
        "healthy": true,
        "ingredients": [
            "黄豆芽",
            "蒜",
            "盐",
            "油"
        ],
        "steps": [
            "黄豆芽洗净",
            "蒜切末炒香",
            "加入豆芽快速翻炒",
            "调味出锅"
        ]
    },
    {
        "id": "local_286",
        "cuisineType": "中餐",
        "name": "蒜香空心菜",
        "category": "家常菜",
        "difficulty": 1,
        "time": 10,
        "calories": 60,
        "healthy": true,
        "ingredients": [
            "空心菜",
            "蒜",
            "盐",
            "油"
        ],
        "steps": [
            "空心菜洗净切段",
            "蒜切末炒香",
            "加入空心菜翻炒",
            "调味出锅"
        ]
    },
    {
        "id": "local_287",
        "cuisineType": "中餐",
        "name": "豆豉蒸鱼",
        "category": "粤菜",
        "difficulty": 3,
        "time": 25,
        "calories": 220,
        "healthy": true,
        "ingredients": [
            "鱼",
            "豆豉",
            "葱",
            "姜",
            "盐"
        ],
        "steps": [
            "鱼清理干净",
            "铺豆豉葱姜",
            "蒸鱼",
            "调味出锅"
        ]
    },
    {
        "id": "local_288",
        "cuisineType": "中餐",
        "name": "牛肉炒芹菜",
        "category": "家常菜",
        "difficulty": 2,
        "time": 20,
        "calories": 280,
        "healthy": true,
        "ingredients": [
            "牛肉",
            "芹菜",
            "盐",
            "油",
            "姜",
            "蒜"
        ],
        "steps": [
            "牛肉切片炒熟",
            "芹菜切段",
            "加入芹菜翻炒",
            "调味出锅"
        ]
    },
    {
        "id": "local_289",
        "cuisineType": "中餐",
        "name": "麻婆豆腐干",
        "category": "川菜",
        "difficulty": 2,
        "time": 25,
        "calories": 220,
        "healthy": true,
        "ingredients": [
            "豆腐干",
            "猪肉末",
            "豆瓣酱",
            "蒜",
            "姜",
            "葱",
            "油",
            "盐"
        ],
        "steps": [
            "豆腐干切丁焯水",
            "炒肉末",
            "加入豆腐干和调料翻炒",
            "出锅"
        ]
    },
    {
        "id": "local_290",
        "cuisineType": "中餐",
        "name": "清蒸桂花鱼",
        "category": "粤菜",
        "difficulty": 3,
        "time": 25,
        "calories": 200,
        "healthy": true,
        "ingredients": [
            "桂花鱼",
            "葱",
            "姜",
            "盐",
            "油"
        ],
        "steps": [
            "鱼处理干净",
            "铺葱姜蒸鱼",
            "调味出锅"
        ]
    },
    {
        "id": "local_291",
        "cuisineType": "中餐",
        "name": "家常焖面",
        "category": "东北菜",
        "difficulty": 2,
        "time": 30,
        "calories": 350,
        "healthy": false,
        "ingredients": [
            "面条",
            "猪肉",
            "白菜",
            "葱",
            "姜",
            "盐",
            "油"
        ],
        "steps": [
            "炒肉白菜",
            "加入煮面翻炒",
            "调味出锅"
        ]
    },
    {
        "id": "local_292",
        "cuisineType": "中餐",
        "name": "香菇滑鸡",
        "category": "粤菜",
        "difficulty": 3,
        "time": 35,
        "calories": 350,
        "healthy": true,
        "ingredients": [
            "鸡肉",
            "香菇",
            "葱",
            "姜",
            "盐",
            "油"
        ],
        "steps": [
            "鸡肉切块焯水",
            "香菇泡发",
            "炖鸡肉香菇",
            "调味出锅"
        ]
    },
    {
        "id": "local_293",
        "cuisineType": "中餐",
        "name": "蒜蓉西兰花炒虾仁",
        "category": "家常菜",
        "difficulty": 2,
        "time": 15,
        "calories": 220,
        "healthy": true,
        "ingredients": [
            "西兰花",
            "虾仁",
            "蒜",
            "盐",
            "油"
        ],
        "steps": [
            "西兰花切小朵",
            "虾仁处理干净",
            "炒蒜香",
            "加入西兰花虾仁翻炒",
            "调味出锅"
        ]
    },
    {
        "id": "local_294",
        "cuisineType": "中餐",
        "name": "清炒蘑菇",
        "category": "家常菜",
        "difficulty": 1,
        "time": 10,
        "calories": 80,
        "healthy": true,
        "ingredients": [
            "蘑菇",
            "蒜",
            "盐",
            "油"
        ],
        "steps": [
            "蘑菇切片",
            "蒜切末炒香",
            "加入蘑菇翻炒",
            "调味出锅"
        ]
    },
    {
        "id": "local_295",
        "cuisineType": "中餐",
        "name": "红烧鸡翅",
        "category": "家常菜",
        "difficulty": 3,
        "time": 35,
        "calories": 350,
        "healthy": false,
        "ingredients": [
            "鸡翅",
            "生抽",
            "老抽",
            "糖",
            "姜",
            "葱",
            "盐",
            "油"
        ],
        "steps": [
            "鸡翅焯水",
            "炒调料",
            "加入鸡翅红烧",
            "炖至入味出锅"
        ]
    },
    {
        "id": "local_296",
        "cuisineType": "中餐",
        "name": "干锅肥肠",
        "category": "川菜",
        "difficulty": 4,
        "time": 50,
        "calories": 500,
        "healthy": false,
        "ingredients": [
            "肥肠",
            "干辣椒",
            "花椒",
            "葱",
            "姜",
            "蒜",
            "盐",
            "油"
        ],
        "steps": [
            "肥肠焯水",
            "炒香辣椒花椒",
            "加入肥肠翻炒",
            "调味收汁出锅"
        ]
    },
    {
        "id": "local_297",
        "cuisineType": "中餐",
        "name": "葱油拌豆腐",
        "category": "家常菜",
        "difficulty": 1,
        "time": 10,
        "calories": 100,
        "healthy": true,
        "ingredients": [
            "豆腐",
            "葱",
            "酱油",
            "油"
        ],
        "steps": [
            "豆腐切块",
            "葱切末炒香",
            "淋在豆腐上",
            "拌匀即可"
        ]
    },
    {
        "id": "local_298",
        "cuisineType": "中餐",
        "name": "香辣小龙虾",
        "category": "川菜",
        "difficulty": 4,
        "time": 60,
        "calories": 600,
        "healthy": false,
        "ingredients": [
            "小龙虾",
            "干辣椒",
            "花椒",
            "姜",
            "蒜",
            "啤酒",
            "盐",
            "油"
        ],
        "steps": [
            "小龙虾清理干净",
            "炒辣椒花椒",
            "加入小龙虾翻炒",
            "加啤酒炖煮",
            "调味出锅"
        ]
    },
    {
        "id": "local_299",
        "cuisineType": "中餐",
        "name": "青菜豆腐汤",
        "category": "家常菜",
        "difficulty": 1,
        "time": 15,
        "calories": 80,
        "healthy": true,
        "ingredients": [
            "豆腐",
            "青菜",
            "葱",
            "盐"
        ],
        "steps": [
            "豆腐切块",
            "青菜洗净",
            "煮汤底",
            "加入豆腐青菜",
            "调味出锅"
        ]
    },
    {
        "id": "local_300",
        "cuisineType": "中餐",
        "name": "香煎鸡排",
        "category": "家常菜",
        "difficulty": 2,
        "time": 20,
        "calories": 300,
        "healthy": false,
        "ingredients": [
            "鸡胸肉",
            "盐",
            "胡椒粉",
            "油"
        ],
        "steps": [
            "鸡胸肉拍平",
            "调味腌制",
            "煎至两面金黄",
            "装盘"
        ]
    },
    {
        "id": "local_301",
        "cuisineType": "中餐",
        "name": "番茄炒虾仁",
        "category": "家常菜",
        "difficulty": 2,
        "time": 15,
        "calories": 200,
        "healthy": true,
        "ingredients": [
            "虾仁",
            "番茄",
            "盐",
            "油",
            "葱"
        ],
        "steps": [
            "虾仁处理干净",
            "番茄切块",
            "炒虾仁",
            "加入番茄翻炒",
            "调味出锅"
        ]
    },
    {
        "id": "local_302",
        "cuisineType": "中餐",
        "name": "木耳炒肉片",
        "category": "家常菜",
        "difficulty": 2,
        "time": 20,
        "calories": 280,
        "healthy": true,
        "ingredients": [
            "猪肉",
            "木耳",
            "葱",
            "姜",
            "盐",
            "油"
        ],
        "steps": [
            "猪肉切片炒熟",
            "木耳泡发",
            "加入木耳翻炒",
            "调味出锅"
        ]
    },
    {
        "id": "local_303",
        "cuisineType": "中餐",
        "name": "蒸南瓜",
        "category": "家常菜",
        "difficulty": 1,
        "time": 15,
        "calories": 80,
        "healthy": true,
        "ingredients": [
            "南瓜"
        ],
        "steps": [
            "南瓜去皮切块",
            "蒸熟即可"
        ]
    },
    {
        "id": "local_304",
        "cuisineType": "中餐",
        "name": "孜然羊肉",
        "category": "新疆菜",
        "difficulty": 3,
        "time": 25,
        "calories": 350,
        "healthy": false,
        "ingredients": [
            "羊肉",
            "孜然粉",
            "盐",
            "油",
            "葱"
        ],
        "steps": [
            "羊肉切片炒熟",
            "加入孜然翻炒",
            "调味出锅"
        ]
    },
    {
        "id": "local_305",
        "cuisineType": "中餐",
        "name": "糖醋莲藕",
        "category": "家常菜",
        "difficulty": 2,
        "time": 20,
        "calories": 150,
        "healthy": true,
        "ingredients": [
            "莲藕",
            "糖",
            "醋",
            "盐",
            "油"
        ],
        "steps": [
            "莲藕切片焯水",
            "炒糖醋汁",
            "加入莲藕翻炒",
            "出锅"
        ]
    },
    {
        "id": "local_306",
        "cuisineType": "中餐",
        "name": "西红柿炒豆腐",
        "category": "家常菜",
        "difficulty": 1,
        "time": 15,
        "calories": 150,
        "healthy": true,
        "ingredients": [
            "豆腐",
            "番茄",
            "盐",
            "油",
            "葱"
        ],
        "steps": [
            "豆腐切块",
            "番茄切块",
            "炒番茄",
            "加入豆腐翻炒",
            "调味出锅"
        ]
    },
    {
        "id": "local_307",
        "cuisineType": "中餐",
        "name": "咖喱牛肉",
        "category": "家常菜",
        "difficulty": 3,
        "time": 40,
        "calories": 400,
        "healthy": false,
        "ingredients": [
            "牛肉",
            "土豆",
            "胡萝卜",
            "咖喱块",
            "盐",
            "油"
        ],
        "steps": [
            "牛肉切块炒香",
            "加入蔬菜翻炒",
            "加咖喱炖煮",
            "调味出锅"
        ]
    },
    {
        "id": "local_308",
        "cuisineType": "中餐",
        "name": "蒜蓉扇贝",
        "category": "粤菜",
        "difficulty": 3,
        "time": 20,
        "calories": 180,
        "healthy": true,
        "ingredients": [
            "扇贝",
            "蒜",
            "葱",
            "油",
            "盐"
        ],
        "steps": [
            "扇贝清理干净",
            "蒜切末炒香",
            "铺在扇贝上蒸熟",
            "撒葱花出锅"
        ]
    },
    {
        "id": "local_309",
        "cuisineType": "中餐",
        "name": "番茄豆腐汤",
        "category": "家常菜",
        "difficulty": 1,
        "time": 15,
        "calories": 90,
        "healthy": true,
        "ingredients": [
            "番茄",
            "豆腐",
            "葱",
            "盐"
        ],
        "steps": [
            "番茄切块",
            "豆腐切块",
            "煮汤底",
            "加入番茄豆腐",
            "调味出锅"
        ]
    },
    {
        "id": "local_310",
        "cuisineType": "中餐",
        "name": "清炒西葫芦",
        "category": "家常菜",
        "difficulty": 1,
        "time": 10,
        "calories": 70,
        "healthy": true,
        "ingredients": [
            "西葫芦",
            "蒜",
            "盐",
            "油"
        ],
        "steps": [
            "西葫芦切片",
            "炒蒜香",
            "加入西葫芦翻炒",
            "调味出锅"
        ]
    },
    {
        "id": "local_311",
        "cuisineType": "中餐",
        "name": "红烧牛腩",
        "category": "家常菜",
        "difficulty": 3,
        "time": 60,
        "calories": 400,
        "healthy": true,
        "ingredients": [
            "牛腩",
            "葱",
            "姜",
            "生抽",
            "老抽",
            "糖",
            "油",
            "盐"
        ],
        "steps": [
            "牛腩切块焯水",
            "炒葱姜",
            "加入牛腩翻炒",
            "加水红烧至入味",
            "调味出锅"
        ]
    },
    {
        "id": "local_312",
        "cuisineType": "中餐",
        "name": "蒜蓉茄子",
        "category": "川菜",
        "difficulty": 2,
        "time": 20,
        "calories": 180,
        "healthy": true,
        "ingredients": [
            "茄子",
            "蒜",
            "盐",
            "油",
            "葱"
        ],
        "steps": [
            "茄子切条",
            "蒜切末炒香",
            "加入茄子翻炒",
            "调味出锅"
        ]
    },
    {
        "id": "local_313",
        "cuisineType": "中餐",
        "name": "番茄牛肉",
        "category": "家常菜",
        "difficulty": 2,
        "time": 25,
        "calories": 320,
        "healthy": true,
        "ingredients": [
            "牛肉",
            "番茄",
            "盐",
            "油",
            "葱",
            "姜"
        ],
        "steps": [
            "牛肉切片炒熟",
            "番茄切块",
            "加入番茄翻炒",
            "调味出锅"
        ]
    },
    {
        "id": "local_314",
        "cuisineType": "中餐",
        "name": "凉拌海带丝",
        "category": "家常菜",
        "difficulty": 1,
        "time": 10,
        "calories": 50,
        "healthy": true,
        "ingredients": [
            "海带丝",
            "蒜",
            "醋",
            "盐",
            "辣椒油"
        ],
        "steps": [
            "海带丝泡发",
            "蒜切末",
            "拌入调料",
            "冷藏片刻"
        ]
    },
    {
        "id": "local_315",
        "cuisineType": "中餐",
        "name": "麻辣香肠炒土豆",
        "category": "川菜",
        "difficulty": 2,
        "time": 25,
        "calories": 320,
        "healthy": false,
        "ingredients": [
            "土豆",
            "香肠",
            "干辣椒",
            "葱",
            "盐",
            "油"
        ],
        "steps": [
            "土豆切片炒熟",
            "香肠切片",
            "加入土豆翻炒",
            "调味出锅"
        ]
    },
    {
        "id": "local_316",
        "cuisineType": "中餐",
        "name": "炒牛河",
        "category": "粤菜",
        "difficulty": 3,
        "time": 20,
        "calories": 350,
        "healthy": true,
        "ingredients": [
            "河粉",
            "牛肉",
            "豆芽",
            "葱",
            "生抽",
            "盐",
            "油"
        ],
        "steps": [
            "牛肉切片炒熟",
            "炒河粉和豆芽",
            "加入牛肉翻炒",
            "调味出锅"
        ]
    },
    {
        "id": "local_317",
        "cuisineType": "中餐",
        "name": "红烧狮子头小份",
        "category": "淮扬菜",
        "difficulty": 4,
        "time": 60,
        "calories": 400,
        "healthy": false,
        "ingredients": [
            "猪肉馅",
            "豆腐",
            "葱",
            "姜",
            "盐",
            "酱油",
            "糖",
            "油"
        ],
        "steps": [
            "调馅做丸子",
            "炸或煎丸子",
            "红烧至入味出锅"
        ]
    },
    {
        "id": "local_318",
        "cuisineType": "中餐",
        "name": "蒜香龙利鱼",
        "category": "家常菜",
        "difficulty": 2,
        "time": 20,
        "calories": 200,
        "healthy": true,
        "ingredients": [
            "龙利鱼片",
            "蒜",
            "盐",
            "油",
            "葱"
        ],
        "steps": [
            "鱼片处理干净",
            "蒜切末炒香",
            "加入鱼片翻炒",
            "调味出锅"
        ]
    },
    {
        "id": "local_319",
        "cuisineType": "中餐",
        "name": "干煸牛肉丝",
        "category": "川菜",
        "difficulty": 3,
        "time": 25,
        "calories": 320,
        "healthy": true,
        "ingredients": [
            "牛肉",
            "干辣椒",
            "花椒",
            "葱",
            "姜",
            "盐",
            "油"
        ],
        "steps": [
            "牛肉切丝炒熟",
            "干辣椒花椒炒香",
            "加入牛肉翻炒",
            "调味出锅"
        ]
    },
    {
        "id": "local_320",
        "cuisineType": "中餐",
        "name": "红烧猪蹄",
        "category": "家常菜",
        "difficulty": 3,
        "time": 60,
        "calories": 450,
        "healthy": false,
        "ingredients": [
            "猪蹄",
            "生抽",
            "老抽",
            "糖",
            "葱",
            "姜",
            "盐",
            "油"
        ],
        "steps": [
            "猪蹄焯水",
            "炒调料",
            "加入猪蹄红烧至入味出锅"
        ]
    },
    {
        "id": "local_321",
        "cuisineType": "中餐",
        "name": "青椒炒鸡丁",
        "category": "家常菜",
        "difficulty": 2,
        "time": 20,
        "calories": 250,
        "healthy": true,
        "ingredients": [
            "鸡胸肉",
            "青椒",
            "盐",
            "油",
            "葱",
            "姜"
        ],
        "steps": [
            "鸡肉切丁炒熟",
            "青椒切块翻炒",
            "加入鸡肉翻炒",
            "调味出锅"
        ]
    },
    {
        "id": "local_322",
        "cuisineType": "中餐",
        "name": "炒菠菜",
        "category": "家常菜",
        "difficulty": 1,
        "time": 8,
        "calories": 60,
        "healthy": true,
        "ingredients": [
            "菠菜",
            "蒜",
            "盐",
            "油"
        ],
        "steps": [
            "菠菜洗净",
            "蒜切末炒香",
            "加入菠菜翻炒",
            "调味出锅"
        ]
    },
    {
        "id": "local_323",
        "cuisineType": "中餐",
        "name": "回锅肉小份",
        "category": "川菜",
        "difficulty": 3,
        "time": 25,
        "calories": 400,
        "healthy": false,
        "ingredients": [
            "五花肉",
            "青蒜",
            "豆瓣酱",
            "盐",
            "油"
        ],
        "steps": [
            "五花肉煮熟切片",
            "炒豆瓣酱",
            "加入肉片回锅炒",
            "加入青蒜出锅"
        ]
    },
    {
        "id": "local_324",
        "cuisineType": "中餐",
        "name": "蒜香西兰花",
        "category": "家常菜",
        "difficulty": 1,
        "time": 10,
        "calories": 70,
        "healthy": true,
        "ingredients": [
            "西兰花",
            "蒜",
            "盐",
            "油"
        ],
        "steps": [
            "西兰花切小朵",
            "蒜切末炒香",
            "加入西兰花翻炒",
            "调味出锅"
        ]
    },
    {
        "id": "local_325",
        "cuisineType": "中餐",
        "name": "番茄豆腐炒蛋",
        "category": "家常菜",
        "difficulty": 1,
        "time": 15,
        "calories": 150,
        "healthy": true,
        "ingredients": [
            "番茄",
            "豆腐",
            "鸡蛋",
            "盐",
            "油"
        ],
        "steps": [
            "鸡蛋炒熟",
            "番茄豆腐切块",
            "加入翻炒",
            "调味出锅"
        ]
    },
    {
        "id": "local_326",
        "cuisineType": "中餐",
        "name": "辣子鸡丁",
        "category": "川菜",
        "difficulty": 3,
        "time": 25,
        "calories": 350,
        "healthy": false,
        "ingredients": [
            "鸡肉",
            "干辣椒",
            "花椒",
            "盐",
            "油",
            "葱"
        ],
        "steps": [
            "鸡肉切丁炸熟",
            "炒辣椒花椒",
            "加入鸡肉翻炒",
            "调味出锅"
        ]
    },
    {
        "id": "local_327",
        "cuisineType": "中餐",
        "name": "干锅花菜小份",
        "category": "川菜",
        "difficulty": 2,
        "time": 25,
        "calories": 200,
        "healthy": true,
        "ingredients": [
            "花菜",
            "五花肉",
            "干辣椒",
            "蒜",
            "姜",
            "盐",
            "油"
        ],
        "steps": [
            "花菜洗净切块",
            "五花肉炒香",
            "加入花菜翻炒",
            "调味出锅"
        ]
    },
    {
        "id": "local_328",
        "cuisineType": "中餐",
        "name": "清炒胡萝卜丝",
        "category": "家常菜",
        "difficulty": 1,
        "time": 10,
        "calories": 70,
        "healthy": true,
        "ingredients": [
            "胡萝卜",
            "盐",
            "油"
        ],
        "steps": [
            "胡萝卜切丝",
            "快速翻炒",
            "调味出锅"
        ]
    },
    {
        "id": "local_329",
        "cuisineType": "中餐",
        "name": "孜然牛肉粒",
        "category": "家常菜",
        "difficulty": 3,
        "time": 25,
        "calories": 320,
        "healthy": true,
        "ingredients": [
            "牛肉",
            "孜然粉",
            "盐",
            "油",
            "葱",
            "姜"
        ],
        "steps": [
            "牛肉切粒炒熟",
            "加入孜然粉翻炒",
            "调味出锅"
        ]
    },
    {
        "id": "local_330",
        "cuisineType": "中餐",
        "name": "清炒荷兰豆",
        "category": "家常菜",
        "difficulty": 1,
        "time": 10,
        "calories": 60,
        "healthy": true,
        "ingredients": [
            "荷兰豆",
            "蒜",
            "盐",
            "油"
        ],
        "steps": [
            "荷兰豆洗净",
            "蒜切末炒香",
            "加入荷兰豆翻炒",
            "调味出锅"
        ]
    },
    {
        "id": "local_331",
        "cuisineType": "中餐",
        "name": "蒜蓉粉丝蒸虾",
        "category": "粤菜",
        "difficulty": 3,
        "time": 20,
        "calories": 220,
        "healthy": true,
        "ingredients": [
            "虾",
            "粉丝",
            "蒜",
            "葱",
            "盐",
            "油"
        ],
        "steps": [
            "粉丝泡软铺盘",
            "虾清理干净铺在粉丝上",
            "蒜蓉炒香浇在虾上",
            "蒸熟出锅"
        ]
    },
    {
        "id": "local_332",
        "cuisineType": "中餐",
        "name": "咖喱蔬菜",
        "category": "家常菜",
        "difficulty": 2,
        "time": 25,
        "calories": 180,
        "healthy": true,
        "ingredients": [
            "土豆",
            "胡萝卜",
            "洋葱",
            "咖喱块",
            "盐",
            "油"
        ],
        "steps": [
            "蔬菜切块炒香",
            "加入咖喱炖煮",
            "调味出锅"
        ]
    },
    {
        "id": "local_333",
        "cuisineType": "中餐",
        "name": "糖醋莲藕片",
        "category": "家常菜",
        "difficulty": 2,
        "time": 20,
        "calories": 150,
        "healthy": true,
        "ingredients": [
            "莲藕",
            "糖",
            "醋",
            "盐",
            "油"
        ],
        "steps": [
            "莲藕切片焯水",
            "炒糖醋汁",
            "加入莲藕翻炒",
            "出锅"
        ]
    },
    {
        "id": "local_334",
        "cuisineType": "中餐",
        "name": "家常炒面",
        "category": "家常菜",
        "difficulty": 2,
        "time": 20,
        "calories": 300,
        "healthy": false,
        "ingredients": [
            "面条",
            "胡萝卜",
            "青椒",
            "葱",
            "盐",
            "油"
        ],
        "steps": [
            "面条煮熟",
            "炒蔬菜",
            "加入面条翻炒",
            "调味出锅"
        ]
    },
    {
        "id": "local_335",
        "cuisineType": "中餐",
        "name": "番茄炒青菜",
        "category": "家常菜",
        "difficulty": 1,
        "time": 10,
        "calories": 80,
        "healthy": true,
        "ingredients": [
            "青菜",
            "番茄",
            "盐",
            "油"
        ],
        "steps": [
            "青菜洗净",
            "番茄切块",
            "炒青菜",
            "加入番茄翻炒",
            "调味出锅"
        ]
    },
    {
        "id": "local_336",
        "cuisineType": "中餐",
        "name": "蒜蓉生菜",
        "category": "家常菜",
        "difficulty": 1,
        "time": 8,
        "calories": 50,
        "healthy": true,
        "ingredients": [
            "生菜",
            "蒜",
            "盐",
            "油"
        ],
        "steps": [
            "生菜洗净",
            "蒜切末炒香",
            "加入生菜翻炒",
            "调味出锅"
        ]
    },
    {
        "id": "local_337",
        "cuisineType": "中餐",
        "name": "红烧羊肉",
        "category": "家常菜",
        "difficulty": 3,
        "time": 50,
        "calories": 400,
        "healthy": false,
        "ingredients": [
            "羊肉",
            "葱",
            "姜",
            "生抽",
            "老抽",
            "糖",
            "盐",
            "油"
        ],
        "steps": [
            "羊肉切块焯水",
            "炒调料",
            "加入羊肉红烧至入味",
            "调味出锅"
        ]
    },
    {
        "id": "local_338",
        "cuisineType": "中餐",
        "name": "干锅香辣虾",
        "category": "川菜",
        "difficulty": 4,
        "time": 50,
        "calories": 500,
        "healthy": false,
        "ingredients": [
            "虾",
            "干辣椒",
            "花椒",
            "葱",
            "姜",
            "蒜",
            "盐",
            "油"
        ],
        "steps": [
            "虾清理干净",
            "炒干辣椒花椒",
            "加入虾翻炒",
            "调味收汁出锅"
        ]
    },
    {
        "id": "local_339",
        "cuisineType": "中餐",
        "name": "炒时蔬",
        "category": "家常菜",
        "difficulty": 1,
        "time": 10,
        "calories": 70,
        "healthy": true,
        "ingredients": [
            "时蔬",
            "蒜",
            "盐",
            "油"
        ],
        "steps": [
            "蔬菜洗净切块",
            "炒蒜香",
            "加入蔬菜翻炒",
            "调味出锅"
        ]
    },
    {
        "id": "local_340",
        "cuisineType": "中餐",
        "name": "红烧牛尾",
        "category": "家常菜",
        "difficulty": 4,
        "time": 70,
        "calories": 450,
        "healthy": false,
        "ingredients": [
            "牛尾",
            "葱",
            "姜",
            "生抽",
            "老抽",
            "糖",
            "盐",
            "油"
        ],
        "steps": [
            "牛尾焯水",
            "炒调料",
            "加入牛尾红烧至入味",
            "调味出锅"
        ]
    },
    {
        "id": "local_341",
        "cuisineType": "中餐",
        "name": "蒜蓉炒空心菜",
        "category": "家常菜",
        "difficulty": 1,
        "time": 10,
        "calories": 60,
        "healthy": true,
        "ingredients": [
            "空心菜",
            "蒜",
            "盐",
            "油"
        ],
        "steps": [
            "空心菜洗净切段",
            "蒜切末炒香",
            "加入空心菜翻炒",
            "调味出锅"
        ]
    },
    {
        "id": "local_342",
        "cuisineType": "中餐",
        "name": "清炒西兰花胡萝卜",
        "category": "家常菜",
        "difficulty": 1,
        "time": 10,
        "calories": 80,
        "healthy": true,
        "ingredients": [
            "西兰花",
            "胡萝卜",
            "蒜",
            "盐",
            "油"
        ],
        "steps": [
            "蔬菜切小块",
            "炒蒜香",
            "加入蔬菜翻炒",
            "调味出锅"
        ]
    },
    {
        "id": "local_343",
        "cuisineType": "中餐",
        "name": "木耳炒鸡蛋",
        "category": "家常菜",
        "difficulty": 1,
        "time": 12,
        "calories": 150,
        "healthy": true,
        "ingredients": [
            "木耳",
            "鸡蛋",
            "盐",
            "油",
            "葱"
        ],
        "steps": [
            "木耳泡发切丝",
            "鸡蛋炒熟",
            "加入木耳翻炒",
            "调味出锅"
        ]
    },
    {
        "id": "local_344",
        "cuisineType": "中餐",
        "name": "香煎豆腐",
        "category": "家常菜",
        "difficulty": 2,
        "time": 15,
        "calories": 150,
        "healthy": true,
        "ingredients": [
            "豆腐",
            "盐",
            "油",
            "葱",
            "蒜"
        ],
        "steps": [
            "豆腐切块煎香",
            "炒葱蒜",
            "加入豆腐翻炒",
            "调味出锅"
        ]
    },
    {
        "id": "local_345",
        "cuisineType": "中餐",
        "name": "干煸鸭脯",
        "category": "川菜",
        "difficulty": 3,
        "time": 30,
        "calories": 350,
        "healthy": false,
        "ingredients": [
            "鸭脯",
            "干辣椒",
            "花椒",
            "盐",
            "油",
            "葱",
            "姜"
        ],
        "steps": [
            "鸭脯切片炒熟",
            "炒干辣椒花椒",
            "加入鸭脯翻炒",
            "调味出锅"
        ]
    },
    {
        "id": "local_346",
        "cuisineType": "中餐",
        "name": "紫菜蛋花汤",
        "category": "家常菜",
        "difficulty": 1,
        "time": 8,
        "calories": 60,
        "healthy": true,
        "ingredients": [
            "紫菜",
            "鸡蛋",
            "盐",
            "葱",
            "水"
        ],
        "steps": [
            "水烧开",
            "加入紫菜",
            "打入鸡蛋搅散",
            "加盐和葱花调味"
        ]
    },
    {
        "id": "local_347",
        "cuisineType": "中餐",
        "name": "土豆炖牛腩",
        "category": "家常菜",
        "difficulty": 3,
        "time": 60,
        "calories": 480,
        "healthy": true,
        "ingredients": [
            "牛腩",
            "土豆",
            "胡萝卜",
            "葱",
            "姜",
            "盐",
            "油",
            "生抽"
        ],
        "steps": [
            "牛腩焯水",
            "炒调料",
            "加入蔬菜炖煮至熟",
            "调味出锅"
        ]
    },
    {
        "id": "local_348",
        "cuisineType": "中餐",
        "name": "蒜蓉西兰花虾仁",
        "category": "家常菜",
        "difficulty": 2,
        "time": 20,
        "calories": 220,
        "healthy": true,
        "ingredients": [
            "西兰花",
            "虾仁",
            "蒜",
            "盐",
            "油"
        ],
        "steps": [
            "西兰花焯水",
            "虾仁炒熟",
            "蒜炒香加入西兰花虾仁翻炒",
            "调味出锅"
        ]
    },
    {
        "id": "local_349",
        "cuisineType": "中餐",
        "name": "酸辣白菜",
        "category": "家常菜",
        "difficulty": 1,
        "time": 10,
        "calories": 60,
        "healthy": true,
        "ingredients": [
            "白菜",
            "醋",
            "辣椒",
            "盐",
            "油",
            "蒜"
        ],
        "steps": [
            "白菜切丝焯水",
            "炒蒜辣椒",
            "加入白菜翻炒",
            "加醋调味出锅"
        ]
    },
    {
        "id": "local_350",
        "cuisineType": "中餐",
        "name": "红烧鱼块",
        "category": "家常菜",
        "difficulty": 3,
        "time": 30,
        "calories": 300,
        "healthy": true,
        "ingredients": [
            "鱼块",
            "生抽",
            "老抽",
            "糖",
            "葱",
            "姜",
            "盐",
            "油"
        ],
        "steps": [
            "鱼块焯水",
            "炒调料",
            "加入鱼块红烧",
            "炖至入味出锅"
        ]
    },
    {
        "id": "local_351",
        "cuisineType": "中餐",
        "name": "咖喱牛腩",
        "category": "家常菜",
        "difficulty": 3,
        "time": 45,
        "calories": 450,
        "healthy": true,
        "ingredients": [
            "牛腩",
            "土豆",
            "胡萝卜",
            "咖喱块",
            "盐",
            "油"
        ],
        "steps": [
            "牛腩切块焯水",
            "炒蔬菜",
            "加入咖喱块和牛腩焖煮",
            "调味出锅"
        ]
    },
    {
        "id": "local_352",
        "cuisineType": "中餐",
        "name": "蒜香茄子",
        "category": "家常菜",
        "difficulty": 2,
        "time": 20,
        "calories": 160,
        "healthy": true,
        "ingredients": [
            "茄子",
            "蒜",
            "盐",
            "油"
        ],
        "steps": [
            "茄子切条煎香",
            "蒜炒香",
            "加入茄子翻炒",
            "调味出锅"
        ]
    },
    {
        "id": "local_353",
        "cuisineType": "中餐",
        "name": "蒜蓉粉丝娃娃菜",
        "category": "家常菜",
        "difficulty": 2,
        "time": 15,
        "calories": 120,
        "healthy": true,
        "ingredients": [
            "娃娃菜",
            "粉丝",
            "蒜",
            "盐",
            "油"
        ],
        "steps": [
            "粉丝泡软",
            "娃娃菜切块",
            "炒蒜香",
            "加入娃娃菜和粉丝翻炒出锅"
        ]
    },
    {
        "id": "local_354",
        "cuisineType": "中餐",
        "name": "咖喱蔬菜饭",
        "category": "家常菜",
        "difficulty": 2,
        "time": 25,
        "calories": 280,
        "healthy": true,
        "ingredients": [
            "土豆",
            "胡萝卜",
            "洋葱",
            "咖喱块",
            "米饭",
            "盐",
            "油"
        ],
        "steps": [
            "蔬菜切块炒香",
            "加入咖喱焖煮",
            "浇在米饭上出锅"
        ]
    },
    {
        "id": "local_355",
        "cuisineType": "中餐",
        "name": "清蒸豆腐",
        "category": "家常菜",
        "difficulty": 1,
        "time": 10,
        "calories": 100,
        "healthy": true,
        "ingredients": [
            "豆腐",
            "葱",
            "盐",
            "油"
        ],
        "steps": [
            "豆腐切块摆盘",
            "撒葱花蒸熟",
            "调味出锅"
        ]
    },
    {
        "id": "local_356",
        "cuisineType": "中餐",
        "name": "虾仁炒蛋",
        "category": "家常菜",
        "difficulty": 2,
        "time": 15,
        "calories": 220,
        "healthy": true,
        "ingredients": [
            "虾仁",
            "鸡蛋",
            "盐",
            "油",
            "葱"
        ],
        "steps": [
            "虾仁炒熟",
            "鸡蛋炒熟",
            "混合翻炒",
            "调味出锅"
        ]
    },
    {
        "id": "local_357",
        "cuisineType": "中餐",
        "name": "蒜香茼蒿",
        "category": "家常菜",
        "difficulty": 1,
        "time": 10,
        "calories": 60,
        "healthy": true,
        "ingredients": [
            "茼蒿",
            "蒜",
            "盐",
            "油"
        ],
        "steps": [
            "茼蒿洗净",
            "蒜切末炒香",
            "加入茼蒿翻炒",
            "调味出锅"
        ]
    },
    {
        "id": "local_358",
        "cuisineType": "中餐",
        "name": "葱油饼",
        "category": "家常菜",
        "difficulty": 2,
        "time": 25,
        "calories": 220,
        "healthy": false,
        "ingredients": [
            "面粉",
            "葱",
            "盐",
            "油",
            "水"
        ],
        "steps": [
            "和面",
            "擀成饼",
            "撒葱花煎至两面金黄",
            "出锅"
        ]
    },
    {
        "id": "local_359",
        "cuisineType": "中餐",
        "name": "红烧鳕鱼",
        "category": "家常菜",
        "difficulty": 3,
        "time": 30,
        "calories": 280,
        "healthy": true,
        "ingredients": [
            "鳕鱼",
            "生抽",
            "老抽",
            "葱",
            "姜",
            "盐",
            "油"
        ],
        "steps": [
            "鳕鱼切块焯水",
            "炒调料",
            "加入鳕鱼红烧",
            "调味出锅"
        ]
    },
    {
        "id": "local_360",
        "cuisineType": "中餐",
        "name": "黑椒牛排",
        "category": "西餐",
        "difficulty": 3,
        "time": 20,
        "calories": 400,
        "healthy": true,
        "ingredients": [
            "牛排",
            "黑胡椒粉",
            "盐",
            "油"
        ],
        "steps": [
            "牛排调味",
            "煎至所需熟度",
            "出锅装盘"
        ]
    },
    {
        "id": "local_361",
        "cuisineType": "中餐",
        "name": "番茄牛肉面",
        "category": "家常菜",
        "difficulty": 2,
        "time": 30,
        "calories": 350,
        "healthy": true,
        "ingredients": [
            "牛肉",
            "番茄",
            "面条",
            "葱",
            "姜",
            "盐",
            "油"
        ],
        "steps": [
            "牛肉焯水炒香",
            "番茄切块加入炒",
            "煮面条",
            "加入牛肉番茄拌匀出锅"
        ]
    },
    {
        "id": "local_362",
        "cuisineType": "中餐",
        "name": "蚝油芥蓝",
        "category": "粤菜",
        "difficulty": 1,
        "time": 10,
        "calories": 70,
        "healthy": true,
        "ingredients": [
            "芥蓝",
            "蒜",
            "蚝油",
            "盐",
            "油"
        ],
        "steps": [
            "芥蓝洗净切段",
            "蒜炒香",
            "加入芥蓝翻炒",
            "加入蚝油调味出锅"
        ]
    },
    {
        "id": "local_363",
        "cuisineType": "中餐",
        "name": "清炒豆苗",
        "category": "家常菜",
        "difficulty": 1,
        "time": 8,
        "calories": 60,
        "healthy": true,
        "ingredients": [
            "豆苗",
            "蒜",
            "盐",
            "油"
        ],
        "steps": [
            "豆苗洗净",
            "蒜炒香",
            "加入豆苗翻炒",
            "调味出锅"
        ]
    },
    {
        "id": "local_364",
        "cuisineType": "中餐",
        "name": "蚝油生蚝",
        "category": "粤菜",
        "difficulty": 3,
        "time": 20,
        "calories": 250,
        "healthy": true,
        "ingredients": [
            "生蚝",
            "蚝油",
            "蒜",
            "盐",
            "油"
        ],
        "steps": [
            "生蚝清理干净",
            "蒜炒香",
            "加入生蚝翻炒",
            "加蚝油调味出锅"
        ]
    },
    {
        "id": "local_365",
        "cuisineType": "中餐",
        "name": "孜然羊肉串",
        "category": "新疆菜",
        "difficulty": 3,
        "time": 30,
        "calories": 380,
        "healthy": false,
        "ingredients": [
            "羊肉",
            "孜然粉",
            "盐",
            "油",
            "洋葱"
        ],
        "steps": [
            "羊肉切块腌制",
            "穿串",
            "烤至金黄撒孜然粉出锅"
        ]
    },
    {
        "id": "local_366",
        "cuisineType": "中餐",
        "name": "干煸辣椒虾",
        "category": "川菜",
        "difficulty": 3,
        "time": 25,
        "calories": 300,
        "healthy": true,
        "ingredients": [
            "虾",
            "干辣椒",
            "花椒",
            "葱",
            "盐",
            "油"
        ],
        "steps": [
            "虾洗净炸至金黄",
            "炒辣椒花椒",
            "加入虾翻炒",
            "调味出锅"
        ]
    },
    {
        "id": "local_367",
        "cuisineType": "中餐",
        "name": "鱼香豆腐",
        "category": "川菜",
        "difficulty": 3,
        "time": 20,
        "calories": 200,
        "healthy": true,
        "ingredients": [
            "豆腐",
            "猪肉末",
            "豆瓣酱",
            "葱",
            "姜",
            "蒜",
            "盐",
            "油"
        ],
        "steps": [
            "豆腐切块煎香",
            "炒肉末加调料",
            "加入豆腐翻炒",
            "调味出锅"
        ]
    },
    {
        "id": "local_368",
        "cuisineType": "中餐",
        "name": "三鲜汤",
        "category": "家常菜",
        "difficulty": 2,
        "time": 20,
        "calories": 150,
        "healthy": true,
        "ingredients": [
            "虾仁",
            "鸡蛋",
            "木耳",
            "盐",
            "葱",
            "水"
        ],
        "steps": [
            "水烧开",
            "加入虾仁木耳煮熟",
            "打蛋花",
            "调味出锅"
        ]
    },
    {
        "id": "local_369",
        "cuisineType": "中餐",
        "name": "香煎鳕鱼",
        "category": "西餐",
        "difficulty": 3,
        "time": 20,
        "calories": 280,
        "healthy": true,
        "ingredients": [
            "鳕鱼",
            "盐",
            "胡椒粉",
            "油",
            "柠檬"
        ],
        "steps": [
            "鳕鱼调味",
            "煎至两面金黄",
            "挤柠檬出锅"
        ]
    },
    {
        "id": "local_370",
        "cuisineType": "中餐",
        "name": "蒜蓉粉丝扇贝",
        "category": "粤菜",
        "difficulty": 3,
        "time": 25,
        "calories": 250,
        "healthy": true,
        "ingredients": [
            "扇贝",
            "粉丝",
            "蒜",
            "盐",
            "油"
        ],
        "steps": [
            "粉丝泡软铺盘",
            "扇贝放上粉丝",
            "蒜炒香浇上",
            "蒸熟出锅"
        ]
    },
    {
        "id": "local_371",
        "cuisineType": "中餐",
        "name": "香菇鸡汤",
        "category": "家常菜",
        "difficulty": 3,
        "time": 50,
        "calories": 300,
        "healthy": true,
        "ingredients": [
            "鸡肉",
            "香菇",
            "葱",
            "姜",
            "盐",
            "水"
        ],
        "steps": [
            "鸡肉焯水",
            "香菇泡发",
            "加入水炖煮",
            "调味出锅"
        ]
    },
    {
        "id": "local_372",
        "cuisineType": "中餐",
        "name": "麻辣香肠炒饭",
        "category": "家常菜",
        "difficulty": 2,
        "time": 20,
        "calories": 350,
        "healthy": false,
        "ingredients": [
            "米饭",
            "香肠",
            "鸡蛋",
            "辣椒",
            "葱",
            "盐",
            "油"
        ],
        "steps": [
            "香肠切片炒香",
            "鸡蛋炒熟",
            "加入米饭翻炒",
            "调味出锅"
        ]
    },
    {
        "id": "local_373",
        "cuisineType": "中餐",
        "name": "芹菜炒牛肉",
        "category": "家常菜",
        "difficulty": 2,
        "time": 20,
        "calories": 330,
        "healthy": true,
        "ingredients": [
            "牛肉",
            "芹菜",
            "葱",
            "盐",
            "油",
            "生抽"
        ],
        "steps": [
            "牛肉切片炒熟",
            "芹菜炒香",
            "加入牛肉翻炒",
            "调味出锅"
        ]
    },
    {
        "id": "local_374",
        "cuisineType": "中餐",
        "name": "醋溜白菜",
        "category": "家常菜",
        "difficulty": 1,
        "time": 10,
        "calories": 80,
        "healthy": true,
        "ingredients": [
            "白菜",
            "醋",
            "盐",
            "油",
            "蒜"
        ],
        "steps": [
            "白菜切丝炒香蒜",
            "加入白菜翻炒",
            "加醋调味出锅"
        ]
    },
    {
        "id": "local_375",
        "cuisineType": "中餐",
        "name": "红烧豆角",
        "category": "家常菜",
        "difficulty": 2,
        "time": 20,
        "calories": 160,
        "healthy": true,
        "ingredients": [
            "豆角",
            "生抽",
            "老抽",
            "盐",
            "葱",
            "油"
        ],
        "steps": [
            "豆角切段焯水",
            "炒调料",
            "加入豆角翻炒",
            "出锅"
        ]
    },
    {
        "id": "local_376",
        "cuisineType": "中餐",
        "name": "鱼香肉片",
        "category": "川菜",
        "difficulty": 3,
        "time": 25,
        "calories": 330,
        "healthy": true,
        "ingredients": [
            "猪里脊",
            "木耳",
            "胡萝卜",
            "葱",
            "姜",
            "蒜",
            "豆瓣酱",
            "盐",
            "油",
            "醋"
        ],
        "steps": [
            "猪肉切片炒熟",
            "炒配料加入木耳胡萝卜",
            "加入猪肉翻炒",
            "调味出锅"
        ]
    },
    {
        "id": "local_377",
        "cuisineType": "中餐",
        "name": "青椒土豆片",
        "category": "家常菜",
        "difficulty": 1,
        "time": 12,
        "calories": 120,
        "healthy": true,
        "ingredients": [
            "土豆",
            "青椒",
            "盐",
            "油",
            "蒜"
        ],
        "steps": [
            "土豆切片焯水",
            "炒蒜香",
            "加入青椒土豆翻炒",
            "调味出锅"
        ]
    },
    {
        "id": "local_378",
        "cuisineType": "中餐",
        "name": "蒸水蛋",
        "category": "家常菜",
        "difficulty": 1,
        "time": 12,
        "calories": 100,
        "healthy": true,
        "ingredients": [
            "鸡蛋",
            "水",
            "盐",
            "葱"
        ],
        "steps": [
            "鸡蛋打散加水搅匀",
            "蒸熟",
            "撒葱花出锅"
        ]
    },
    {
        "id": "local_379",
        "cuisineType": "中餐",
        "name": "蚝油西兰花",
        "category": "家常菜",
        "difficulty": 1,
        "time": 10,
        "calories": 80,
        "healthy": true,
        "ingredients": [
            "西兰花",
            "蚝油",
            "盐",
            "油",
            "蒜"
        ],
        "steps": [
            "西兰花切小朵焯水",
            "蒜炒香",
            "加入西兰花翻炒",
            "加入蚝油调味出锅"
        ]
    },
    {
        "id": "local_380",
        "cuisineType": "中餐",
        "name": "干锅茶树菇",
        "category": "川菜",
        "difficulty": 2,
        "time": 25,
        "calories": 180,
        "healthy": true,
        "ingredients": [
            "茶树菇",
            "五花肉",
            "干辣椒",
            "葱",
            "姜",
            "盐",
            "油"
        ],
        "steps": [
            "茶树菇切段焯水",
            "炒五花肉香",
            "加入茶树菇翻炒",
            "调味出锅"
        ]
    },
    {
        "id": "local_381",
        "cuisineType": "中餐",
        "name": "咖喱鸡饭",
        "category": "家常菜",
        "difficulty": 2,
        "time": 25,
        "calories": 350,
        "healthy": true,
        "ingredients": [
            "鸡肉",
            "土豆",
            "胡萝卜",
            "咖喱块",
            "米饭",
            "盐",
            "油"
        ],
        "steps": [
            "鸡肉切块炒香",
            "加入蔬菜和咖喱块焖煮",
            "浇在米饭上出锅"
        ]
    },
    {
        "id": "local_382",
        "cuisineType": "中餐",
        "name": "麻辣豆腐干",
        "category": "川菜",
        "difficulty": 2,
        "time": 15,
        "calories": 180,
        "healthy": true,
        "ingredients": [
            "豆腐干",
            "干辣椒",
            "花椒",
            "盐",
            "油",
            "蒜"
        ],
        "steps": [
            "豆腐干切条",
            "干辣椒花椒炒香",
            "加入豆腐干翻炒",
            "调味出锅"
        ]
    },
    {
        "id": "local_383",
        "cuisineType": "中餐",
        "name": "番茄焖鸡块",
        "category": "家常菜",
        "difficulty": 2,
        "time": 25,
        "calories": 320,
        "healthy": true,
        "ingredients": [
            "鸡块",
            "番茄",
            "葱",
            "姜",
            "盐",
            "油"
        ],
        "steps": [
            "鸡块焯水",
            "番茄炒香加入鸡块焖煮",
            "调味出锅"
        ]
    },
    {
        "id": "local_384",
        "cuisineType": "中餐",
        "name": "香煎豆腐丸",
        "category": "家常菜",
        "difficulty": 2,
        "time": 20,
        "calories": 200,
        "healthy": true,
        "ingredients": [
            "豆腐",
            "葱",
            "姜",
            "盐",
            "油",
            "淀粉"
        ],
        "steps": [
            "豆腐捣碎加入调料和淀粉搅拌",
            "做成丸子煎至金黄",
            "出锅装盘"
        ]
    },
    {
        "id": "local_385",
        "cuisineType": "中餐",
        "name": "红烧鳝鱼",
        "category": "家常菜",
        "difficulty": 3,
        "time": 35,
        "calories": 400,
        "healthy": true,
        "ingredients": [
            "鳝鱼",
            "生抽",
            "老抽",
            "糖",
            "葱",
            "姜",
            "盐",
            "油"
        ],
        "steps": [
            "鳝鱼清理切段",
            "炒调料加入鳝鱼红烧",
            "焖至入味出锅"
        ]
    },
    {
        "id": "local_386",
        "cuisineType": "中餐",
        "name": "蒜香茄丁",
        "category": "家常菜",
        "difficulty": 1,
        "time": 10,
        "calories": 120,
        "healthy": true,
        "ingredients": [
            "茄子",
            "蒜",
            "盐",
            "油"
        ],
        "steps": [
            "茄子切丁",
            "蒜炒香",
            "加入茄子翻炒",
            "调味出锅"
        ]
    },
    {
        "id": "local_387",
        "cuisineType": "中餐",
        "name": "洋葱炒鸡蛋",
        "category": "家常菜",
        "difficulty": 1,
        "time": 10,
        "calories": 180,
        "healthy": true,
        "ingredients": [
            "鸡蛋",
            "洋葱",
            "盐",
            "油"
        ],
        "steps": [
            "洋葱切丝炒香",
            "加入鸡蛋炒熟",
            "调味出锅"
        ]
    },
    {
        "id": "local_388",
        "cuisineType": "中餐",
        "name": "干煸杏鲍菇",
        "category": "川菜",
        "difficulty": 2,
        "time": 15,
        "calories": 140,
        "healthy": true,
        "ingredients": [
            "杏鲍菇",
            "干辣椒",
            "花椒",
            "盐",
            "油",
            "蒜"
        ],
        "steps": [
            "杏鲍菇切条焯水",
            "炒干辣椒花椒蒜",
            "加入杏鲍菇翻炒",
            "调味出锅"
        ]
    },
    {
        "id": "local_389",
        "cuisineType": "中餐",
        "name": "葱爆猪肝",
        "category": "家常菜",
        "difficulty": 3,
        "time": 15,
        "calories": 250,
        "healthy": true,
        "ingredients": [
            "猪肝",
            "葱",
            "姜",
            "盐",
            "油"
        ],
        "steps": [
            "猪肝切片焯水",
            "葱姜炒香加入猪肝快速翻炒",
            "调味出锅"
        ]
    },
    {
        "id": "local_390",
        "cuisineType": "中餐",
        "name": "香辣豆角",
        "category": "川菜",
        "difficulty": 2,
        "time": 15,
        "calories": 150,
        "healthy": true,
        "ingredients": [
            "豆角",
            "干辣椒",
            "盐",
            "油",
            "蒜"
        ],
        "steps": [
            "豆角切段焯水",
            "炒干辣椒蒜香",
            "加入豆角翻炒",
            "调味出锅"
        ]
    },
    {
        "id": "local_391",
        "cuisineType": "中餐",
        "name": "家常炒蛤蜊",
        "category": "家常菜",
        "difficulty": 2,
        "time": 15,
        "calories": 180,
        "healthy": true,
        "ingredients": [
            "蛤蜊",
            "蒜",
            "葱",
            "盐",
            "油"
        ],
        "steps": [
            "蛤蜊洗净",
            "蒜葱炒香",
            "加入蛤蜊翻炒",
            "调味出锅"
        ]
    },
    {
        "id": "local_392",
        "cuisineType": "中餐",
        "name": "咖喱豆腐",
        "category": "家常菜",
        "difficulty": 2,
        "time": 20,
        "calories": 180,
        "healthy": true,
        "ingredients": [
            "豆腐",
            "土豆",
            "胡萝卜",
            "咖喱块",
            "盐",
            "油"
        ],
        "steps": [
            "豆腐切块蔬菜切块",
            "炒香加入咖喱焖煮",
            "调味出锅"
        ]
    },
    {
        "id": "local_393",
        "cuisineType": "中餐",
        "name": "香煎鱼排",
        "category": "家常菜",
        "difficulty": 2,
        "time": 15,
        "calories": 220,
        "healthy": true,
        "ingredients": [
            "鱼排",
            "盐",
            "黑胡椒",
            "油",
            "柠檬"
        ],
        "steps": [
            "鱼排调味煎香",
            "挤柠檬出锅"
        ]
    },
    {
        "id": "local_394",
        "cuisineType": "中餐",
        "name": "青椒炒豆腐",
        "category": "家常菜",
        "difficulty": 1,
        "time": 10,
        "calories": 150,
        "healthy": true,
        "ingredients": [
            "豆腐",
            "青椒",
            "盐",
            "油"
        ],
        "steps": [
            "豆腐切块焯水",
            "青椒炒香",
            "加入豆腐翻炒",
            "调味出锅"
        ]
    },
    {
        "id": "local_395",
        "cuisineType": "中餐",
        "name": "蒜香蚕豆",
        "category": "家常菜",
        "difficulty": 1,
        "time": 8,
        "calories": 100,
        "healthy": true,
        "ingredients": [
            "蚕豆",
            "蒜",
            "盐",
            "油"
        ],
        "steps": [
            "蚕豆煮熟",
            "蒜炒香",
            "加入蚕豆翻炒",
            "调味出锅"
        ]
    },
    {
        "id": "local_396",
        "cuisineType": "中餐",
        "name": "家常红烧鸡爪",
        "category": "家常菜",
        "difficulty": 3,
        "time": 40,
        "calories": 350,
        "healthy": false,
        "ingredients": [
            "鸡爪",
            "生抽",
            "老抽",
            "糖",
            "盐",
            "葱",
            "姜",
            "油"
        ],
        "steps": [
            "鸡爪焯水",
            "炒调料加入鸡爪红烧",
            "焖至入味出锅"
        ]
    },
    {
        "id": "local_397",
        "cuisineType": "中餐",
        "name": "香辣小白菜",
        "category": "家常菜",
        "difficulty": 1,
        "time": 8,
        "calories": 60,
        "healthy": true,
        "ingredients": [
            "小白菜",
            "干辣椒",
            "蒜",
            "盐",
            "油"
        ],
        "steps": [
            "小白菜洗净",
            "蒜干辣椒炒香",
            "加入小白菜翻炒",
            "调味出锅"
        ]
    },
    {
        "id": "local_398",
        "cuisineType": "中餐",
        "name": "家常豆腐泡",
        "category": "家常菜",
        "difficulty": 1,
        "time": 12,
        "calories": 150,
        "healthy": true,
        "ingredients": [
            "豆腐泡",
            "葱",
            "盐",
            "油"
        ],
        "steps": [
            "豆腐泡切块",
            "葱炒香",
            "加入豆腐泡翻炒",
            "调味出锅"
        ]
    },
    {
        "id": "local_399",
        "cuisineType": "中餐",
        "name": "红烧黄鳝",
        "category": "家常菜",
        "difficulty": 3,
        "time": 35,
        "calories": 400,
        "healthy": true,
        "ingredients": [
            "黄鳝",
            "生抽",
            "老抽",
            "糖",
            "葱",
            "姜",
            "盐",
            "油"
        ],
        "steps": [
            "黄鳝处理切段",
            "炒调料加入黄鳝红烧",
            "焖至入味出锅"
        ]
    },
    {
        "id": "local_400",
        "cuisineType": "中餐",
        "name": "香煎玉米饼",
        "category": "家常菜",
        "difficulty": 1,
        "time": 15,
        "calories": 200,
        "healthy": true,
        "ingredients": [
            "玉米面",
            "盐",
            "水",
            "油"
        ],
        "steps": [
            "玉米面加水和盐拌匀",
            "煎成小饼两面金黄",
            "出锅"
        ]
    },
    {
        "id": "local_401",
        "cuisineType": "中餐",
        "name": "蒜香豆苗",
        "category": "家常菜",
        "difficulty": 1,
        "time": 8,
        "calories": 50,
        "healthy": true,
        "ingredients": [
            "豆苗",
            "蒜",
            "盐",
            "油"
        ],
        "steps": [
            "豆苗洗净",
            "蒜炒香",
            "加入豆苗翻炒",
            "调味出锅"
        ]
    },
    {
        "id": "local_402",
        "cuisineType": "中餐",
        "name": "家常红烧肘子",
        "category": "家常菜",
        "difficulty": 4,
        "time": 60,
        "calories": 550,
        "healthy": false,
        "ingredients": [
            "猪肘子",
            "生抽",
            "老抽",
            "糖",
            "盐",
            "葱",
            "姜",
            "油"
        ],
        "steps": [
            "肘子焯水",
            "炒调料加入肘子红烧",
            "炖至入味出锅"
        ]
    },
    {
        "id": "local_403",
        "cuisineType": "中餐",
        "name": "番茄炖豆腐",
        "category": "家常菜",
        "difficulty": 1,
        "time": 15,
        "calories": 150,
        "healthy": true,
        "ingredients": [
            "番茄",
            "豆腐",
            "盐",
            "葱",
            "油"
        ],
        "steps": [
            "番茄切块炒香",
            "加入豆腐炖煮",
            "调味出锅"
        ]
    },
    {
        "id": "local_404",
        "cuisineType": "中餐",
        "name": "孜然鸡腿",
        "category": "家常菜",
        "difficulty": 2,
        "time": 25,
        "calories": 320,
        "healthy": true,
        "ingredients": [
            "鸡腿",
            "孜然粉",
            "盐",
            "油"
        ],
        "steps": [
            "鸡腿切块调味",
            "煎至两面金黄",
            "撒孜然粉出锅"
        ]
    },
    {
        "id": "local_405",
        "cuisineType": "中餐",
        "name": "蒜香荷兰豆",
        "category": "家常菜",
        "difficulty": 1,
        "time": 10,
        "calories": 80,
        "healthy": true,
        "ingredients": [
            "荷兰豆",
            "蒜",
            "盐",
            "油"
        ],
        "steps": [
            "荷兰豆洗净",
            "蒜炒香",
            "加入荷兰豆翻炒",
            "调味出锅"
        ]
    },
    {
        "id": "local_406",
        "cuisineType": "中餐",
        "name": "红烧土鸡",
        "category": "家常菜",
        "difficulty": 3,
        "time": 40,
        "calories": 380,
        "healthy": true,
        "ingredients": [
            "土鸡",
            "生抽",
            "老抽",
            "糖",
            "葱",
            "姜",
            "盐",
            "油"
        ],
        "steps": [
            "鸡切块焯水",
            "炒调料加入鸡块红烧",
            "焖至入味出锅"
        ]
    },
    {
        "id": "local_407",
        "cuisineType": "中餐",
        "name": "干煸豇豆",
        "category": "川菜",
        "difficulty": 2,
        "time": 15,
        "calories": 140,
        "healthy": true,
        "ingredients": [
            "豇豆",
            "干辣椒",
            "花椒",
            "盐",
            "油",
            "蒜"
        ],
        "steps": [
            "豇豆切段焯水",
            "干辣椒花椒炒香",
            "加入豇豆翻炒",
            "调味出锅"
        ]
    },
    {
        "id": "local_408",
        "cuisineType": "中餐",
        "name": "咖喱羊肉",
        "category": "西餐",
        "difficulty": 3,
        "time": 35,
        "calories": 400,
        "healthy": true,
        "ingredients": [
            "羊肉",
            "土豆",
            "胡萝卜",
            "洋葱",
            "咖喱块",
            "盐",
            "油"
        ],
        "steps": [
            "羊肉切块炒香",
            "加入蔬菜和咖喱块焖煮",
            "调味出锅"
        ]
    },
    {
        "id": "local_409",
        "cuisineType": "中餐",
        "name": "干锅牛蛙小份",
        "category": "川菜",
        "difficulty": 4,
        "time": 30,
        "calories": 350,
        "healthy": false,
        "ingredients": [
            "牛蛙",
            "干辣椒",
            "花椒",
            "蒜",
            "姜",
            "盐",
            "油"
        ],
        "steps": [
            "牛蛙切块焯水",
            "炒调料加入牛蛙翻炒",
            "调味出锅"
        ]
    },
    {
        "id": "local_410",
        "cuisineType": "中餐",
        "name": "香煎豆皮",
        "category": "家常菜",
        "difficulty": 1,
        "time": 12,
        "calories": 130,
        "healthy": true,
        "ingredients": [
            "豆皮",
            "盐",
            "油",
            "葱"
        ],
        "steps": [
            "豆皮切片煎香",
            "撒葱花出锅",
            "调味即可"
        ]
    },
    {
        "id": "local_411",
        "cuisineType": "中餐",
        "name": "蒜香苦瓜",
        "category": "家常菜",
        "difficulty": 1,
        "time": 10,
        "calories": 90,
        "healthy": true,
        "ingredients": [
            "苦瓜",
            "蒜",
            "盐",
            "油"
        ],
        "steps": [
            "苦瓜切片焯水",
            "蒜炒香",
            "加入苦瓜翻炒",
            "调味出锅"
        ]
    },
    {
        "id": "local_412",
        "cuisineType": "中餐",
        "name": "红烧茭白",
        "category": "家常菜",
        "difficulty": 2,
        "time": 20,
        "calories": 120,
        "healthy": true,
        "ingredients": [
            "茭白",
            "生抽",
            "老抽",
            "盐",
            "葱",
            "油"
        ],
        "steps": [
            "茭白切段炒香",
            "加入调料翻炒",
            "出锅"
        ]
    },
    {
        "id": "local_413",
        "cuisineType": "中餐",
        "name": "香煎银鳕鱼",
        "category": "西餐",
        "difficulty": 3,
        "time": 20,
        "calories": 280,
        "healthy": true,
        "ingredients": [
            "银鳕鱼",
            "盐",
            "黑胡椒",
            "油",
            "柠檬"
        ],
        "steps": [
            "银鳕鱼调味煎香",
            "挤柠檬出锅"
        ]
    },
    {
        "id": "local_414",
        "cuisineType": "中餐",
        "name": "蒜香豆干炒肉",
        "category": "家常菜",
        "difficulty": 2,
        "time": 20,
        "calories": 250,
        "healthy": true,
        "ingredients": [
            "豆干",
            "猪肉",
            "蒜",
            "盐",
            "油"
        ],
        "steps": [
            "豆干切条炒香",
            "猪肉炒熟",
            "加入豆干翻炒",
            "调味出锅"
        ]
    },
    {
        "id": "local_415",
        "cuisineType": "中餐",
        "name": "咖喱虾仁",
        "category": "家常菜",
        "difficulty": 2,
        "time": 20,
        "calories": 250,
        "healthy": true,
        "ingredients": [
            "虾仁",
            "土豆",
            "胡萝卜",
            "咖喱块",
            "盐",
            "油"
        ],
        "steps": [
            "虾仁炒香",
            "加入蔬菜和咖喱焖煮",
            "调味出锅"
        ]
    },
    {
        "id": "local_416",
        "cuisineType": "中餐",
        "name": "干锅兔肉",
        "category": "川菜",
        "difficulty": 4,
        "time": 35,
        "calories": 350,
        "healthy": false,
        "ingredients": [
            "兔肉",
            "干辣椒",
            "花椒",
            "蒜",
            "盐",
            "油"
        ],
        "steps": [
            "兔肉焯水",
            "炒调料加入兔肉翻炒",
            "调味出锅"
        ]
    },
    {
        "id": "local_417",
        "cuisineType": "中餐",
        "name": "蒜香小白菜",
        "category": "家常菜",
        "difficulty": 1,
        "time": 8,
        "calories": 50,
        "healthy": true,
        "ingredients": [
            "小白菜",
            "蒜",
            "盐",
            "油"
        ],
        "steps": [
            "小白菜洗净",
            "蒜炒香",
            "加入小白菜翻炒",
            "调味出锅"
        ]
    },
    {
        "id": "local_418",
        "cuisineType": "中餐",
        "name": "香煎藕饼",
        "category": "家常菜",
        "difficulty": 2,
        "time": 15,
        "calories": 200,
        "healthy": true,
        "ingredients": [
            "藕",
            "淀粉",
            "盐",
            "油"
        ],
        "steps": [
            "藕切泥加淀粉搅拌",
            "煎成小饼两面金黄",
            "出锅"
        ]
    },
    {
        "id": "local_419",
        "cuisineType": "中餐",
        "name": "红烧黄花鱼",
        "category": "家常菜",
        "difficulty": 3,
        "time": 30,
        "calories": 300,
        "healthy": true,
        "ingredients": [
            "黄花鱼",
            "生抽",
            "老抽",
            "糖",
            "葱",
            "姜",
            "盐",
            "油"
        ],
        "steps": [
            "黄花鱼清理切段",
            "炒调料红烧",
            "焖至入味出锅"
        ]
    },
    {
        "id": "local_420",
        "cuisineType": "中餐",
        "name": "香煎鸡蛋饼",
        "category": "家常菜",
        "difficulty": 1,
        "time": 12,
        "calories": 180,
        "healthy": true,
        "ingredients": [
            "鸡蛋",
            "面粉",
            "盐",
            "油"
        ],
        "steps": [
            "面粉鸡蛋调匀",
            "煎成饼两面金黄",
            "出锅"
        ]
    },
    {
        "id": "local_421",
        "cuisineType": "中餐",
        "name": "干锅猪蹄",
        "category": "川菜",
        "difficulty": 4,
        "time": 45,
        "calories": 400,
        "healthy": false,
        "ingredients": [
            "猪蹄",
            "干辣椒",
            "花椒",
            "蒜",
            "盐",
            "油"
        ],
        "steps": [
            "猪蹄焯水",
            "炒调料加入猪蹄翻炒",
            "调味出锅"
        ]
    },
    {
        "id": "local_422",
        "cuisineType": "中餐",
        "name": "蒜香南瓜",
        "category": "家常菜",
        "difficulty": 1,
        "time": 10,
        "calories": 90,
        "healthy": true,
        "ingredients": [
            "南瓜",
            "蒜",
            "盐",
            "油"
        ],
        "steps": [
            "南瓜切片炒香",
            "蒜炒香",
            "加入南瓜翻炒",
            "调味出锅"
        ]
    },
    {
        "id": "local_423",
        "cuisineType": "中餐",
        "name": "红烧鸡翅小份",
        "category": "家常菜",
        "difficulty": 2,
        "time": 25,
        "calories": 300,
        "healthy": true,
        "ingredients": [
            "鸡翅",
            "生抽",
            "老抽",
            "糖",
            "葱",
            "姜",
            "盐",
            "油"
        ],
        "steps": [
            "鸡翅焯水",
            "炒调料加入鸡翅红烧",
            "焖至入味出锅"
        ]
    },
    {
        "id": "local_424",
        "cuisineType": "中餐",
        "name": "香煎豆腐干",
        "category": "家常菜",
        "difficulty": 1,
        "time": 10,
        "calories": 120,
        "healthy": true,
        "ingredients": [
            "豆腐干",
            "盐",
            "油",
            "葱"
        ],
        "steps": [
            "豆腐干切片煎香",
            "撒葱花出锅",
            "调味即可"
        ]
    },
    {
        "id": "local_425",
        "cuisineType": "中餐",
        "name": "干煸菠菜",
        "category": "家常菜",
        "difficulty": 2,
        "time": 10,
        "calories": 100,
        "healthy": true,
        "ingredients": [
            "菠菜",
            "干辣椒",
            "花椒",
            "盐",
            "油",
            "蒜"
        ],
        "steps": [
            "菠菜焯水",
            "干辣椒花椒蒜炒香",
            "加入菠菜翻炒",
            "调味出锅"
        ]
    },
    {
        "id": "local_426",
        "cuisineType": "中餐",
        "name": "咖喱猪肉",
        "category": "家常菜",
        "difficulty": 3,
        "time": 30,
        "calories": 350,
        "healthy": true,
        "ingredients": [
            "猪肉",
            "土豆",
            "胡萝卜",
            "咖喱块",
            "盐",
            "油"
        ],
        "steps": [
            "猪肉切块炒香",
            "加入蔬菜咖喱焖煮",
            "调味出锅"
        ]
    },
    {
        "id": "local_427",
        "cuisineType": "中餐",
        "name": "蒜香鸡胸",
        "category": "家常菜",
        "difficulty": 2,
        "time": 20,
        "calories": 200,
        "healthy": true,
        "ingredients": [
            "鸡胸肉",
            "蒜",
            "盐",
            "油"
        ],
        "steps": [
            "鸡胸肉切片炒香",
            "蒜炒香",
            "加入鸡胸肉翻炒",
            "调味出锅"
        ]
    },
    {
        "id": "local_428",
        "cuisineType": "中餐",
        "name": "干锅土豆牛肉",
        "category": "川菜",
        "difficulty": 3,
        "time": 30,
        "calories": 320,
        "healthy": true,
        "ingredients": [
            "土豆",
            "牛肉",
            "干辣椒",
            "花椒",
            "盐",
            "油"
        ],
        "steps": [
            "土豆牛肉切块焯水",
            "炒调料加入土豆牛肉翻炒",
            "调味出锅"
        ]
    },
    {
        "id": "local_429",
        "cuisineType": "中餐",
        "name": "香煎茼蒿",
        "category": "家常菜",
        "difficulty": 1,
        "time": 8,
        "calories": 60,
        "healthy": true,
        "ingredients": [
            "茼蒿",
            "蒜",
            "盐",
            "油"
        ],
        "steps": [
            "茼蒿洗净",
            "蒜炒香",
            "加入茼蒿翻炒",
            "调味出锅"
        ]
    },
    {
        "id": "local_430",
        "cuisineType": "中餐",
        "name": "椒盐藕片",
        "category": "家常菜",
        "difficulty": 2,
        "time": 15,
        "calories": 160,
        "healthy": true,
        "ingredients": [
            "藕",
            "椒盐",
            "油"
        ],
        "steps": [
            "藕切片",
            "炸至金黄",
            "撒椒盐出锅"
        ]
    },
    {
        "id": "local_431",
        "cuisineType": "中餐",
        "name": "香煎冬瓜片",
        "category": "家常菜",
        "difficulty": 1,
        "time": 12,
        "calories": 70,
        "healthy": true,
        "ingredients": [
            "冬瓜",
            "盐",
            "油",
            "蒜"
        ],
        "steps": [
            "冬瓜切片",
            "蒜炒香",
            "加入冬瓜煎至两面金黄",
            "出锅"
        ]
    },
    {
        "id": "local_432",
        "cuisineType": "中餐",
        "name": "红烧豆腐皮卷",
        "category": "家常菜",
        "difficulty": 2,
        "time": 25,
        "calories": 180,
        "healthy": true,
        "ingredients": [
            "豆腐皮",
            "胡萝卜",
            "青椒",
            "生抽",
            "糖",
            "油"
        ],
        "steps": [
            "豆腐皮卷入蔬菜",
            "炒调料加入卷煎香",
            "焖煮入味出锅"
        ]
    },
    {
        "id": "local_433",
        "cuisineType": "中餐",
        "name": "孜然蘑菇丁",
        "category": "家常菜",
        "difficulty": 1,
        "time": 10,
        "calories": 90,
        "healthy": true,
        "ingredients": [
            "蘑菇",
            "孜然粉",
            "盐",
            "油"
        ],
        "steps": [
            "蘑菇切丁",
            "炒孜然粉和蘑菇",
            "调味出锅"
        ]
    },
    {
        "id": "local_434",
        "cuisineType": "中餐",
        "name": "糖醋洋葱圈",
        "category": "家常菜",
        "difficulty": 1,
        "time": 15,
        "calories": 120,
        "healthy": false,
        "ingredients": [
            "洋葱",
            "糖",
            "醋",
            "油"
        ],
        "steps": [
            "洋葱切圈炸至金黄",
            "加糖醋调味出锅"
        ]
    },
    {
        "id": "local_435",
        "cuisineType": "中餐",
        "name": "蒜香香椿豆腐",
        "category": "家常菜",
        "difficulty": 2,
        "time": 15,
        "calories": 110,
        "healthy": true,
        "ingredients": [
            "香椿",
            "豆腐",
            "蒜",
            "盐",
            "油"
        ],
        "steps": [
            "豆腐切块焯水",
            "蒜香炒香香椿",
            "加入豆腐翻炒调味出锅"
        ]
    },
    {
        "id": "local_436",
        "cuisineType": "中餐",
        "name": "干煸茼蒿",
        "category": "川菜",
        "difficulty": 2,
        "time": 12,
        "calories": 80,
        "healthy": true,
        "ingredients": [
            "茼蒿",
            "干辣椒",
            "花椒",
            "盐",
            "油",
            "蒜"
        ],
        "steps": [
            "茼蒿洗净切段",
            "干辣椒花椒蒜炒香",
            "加入茼蒿翻炒",
            "出锅"
        ]
    },
    {
        "id": "local_437",
        "cuisineType": "中餐",
        "name": "香煎杏仁豆腐",
        "category": "家常菜",
        "difficulty": 2,
        "time": 20,
        "calories": 160,
        "healthy": true,
        "ingredients": [
            "杏仁豆腐",
            "油"
        ],
        "steps": [
            "杏仁豆腐切块",
            "煎至两面微黄出锅"
        ]
    },
    {
        "id": "local_438",
        "cuisineType": "中餐",
        "name": "咖喱胡萝卜丝",
        "category": "家常菜",
        "difficulty": 1,
        "time": 10,
        "calories": 90,
        "healthy": true,
        "ingredients": [
            "胡萝卜",
            "咖喱粉",
            "盐",
            "油"
        ],
        "steps": [
            "胡萝卜切丝",
            "炒咖喱粉加入胡萝卜翻炒",
            "调味出锅"
        ]
    },
    {
        "id": "local_439",
        "cuisineType": "中餐",
        "name": "香葱炒玉米粒",
        "category": "家常菜",
        "difficulty": 1,
        "time": 10,
        "calories": 100,
        "healthy": true,
        "ingredients": [
            "玉米粒",
            "香葱",
            "盐",
            "油"
        ],
        "steps": [
            "玉米粒炒香",
            "加入葱花翻炒调味出锅"
        ]
    },
    {
        "id": "local_440",
        "cuisineType": "中餐",
        "name": "红烧金针菇卷",
        "category": "家常菜",
        "difficulty": 2,
        "time": 20,
        "calories": 120,
        "healthy": true,
        "ingredients": [
            "金针菇",
            "胡萝卜",
            "青椒",
            "生抽",
            "糖",
            "油"
        ],
        "steps": [
            "金针菇卷入蔬菜",
            "炒调料加入卷焖煮出锅"
        ]
    },
    {
        "id": "local_441",
        "cuisineType": "中餐",
        "name": "孜然豆干片",
        "category": "家常菜",
        "difficulty": 2,
        "time": 15,
        "calories": 140,
        "healthy": true,
        "ingredients": [
            "豆干",
            "孜然粉",
            "盐",
            "油"
        ],
        "steps": [
            "豆干切片",
            "炒孜然粉加入豆干翻炒",
            "调味出锅"
        ]
    },
    {
        "id": "local_442",
        "cuisineType": "中餐",
        "name": "蒜香西葫芦片",
        "category": "家常菜",
        "difficulty": 1,
        "time": 10,
        "calories": 70,
        "healthy": true,
        "ingredients": [
            "西葫芦",
            "蒜",
            "盐",
            "油"
        ],
        "steps": [
            "西葫芦切片",
            "蒜炒香",
            "加入西葫芦翻炒调味出锅"
        ]
    },
    {
        "id": "local_443",
        "cuisineType": "中餐",
        "name": "干煸金针菇",
        "category": "川菜",
        "difficulty": 2,
        "time": 12,
        "calories": 90,
        "healthy": true,
        "ingredients": [
            "金针菇",
            "干辣椒",
            "花椒",
            "盐",
            "油",
            "蒜"
        ],
        "steps": [
            "金针菇洗净切段",
            "干辣椒花椒蒜炒香",
            "加入金针菇翻炒出锅"
        ]
    },
    {
        "id": "local_444",
        "cuisineType": "中餐",
        "name": "红烧胡萝卜块",
        "category": "家常菜",
        "difficulty": 1,
        "time": 15,
        "calories": 80,
        "healthy": true,
        "ingredients": [
            "胡萝卜",
            "生抽",
            "老抽",
            "糖",
            "盐",
            "油"
        ],
        "steps": [
            "胡萝卜切块",
            "炒调料加入胡萝卜翻炒焖煮出锅"
        ]
    },
    {
        "id": "local_445",
        "cuisineType": "中餐",
        "name": "香煎莴笋片",
        "category": "家常菜",
        "difficulty": 1,
        "time": 12,
        "calories": 70,
        "healthy": true,
        "ingredients": [
            "莴笋",
            "盐",
            "油"
        ],
        "steps": [
            "莴笋切片煎香出锅"
        ]
    },
    {
        "id": "local_446",
        "cuisineType": "中餐",
        "name": "干锅娃娃菜",
        "category": "川菜",
        "difficulty": 2,
        "time": 15,
        "calories": 80,
        "healthy": true,
        "ingredients": [
            "娃娃菜",
            "干辣椒",
            "花椒",
            "盐",
            "油",
            "蒜"
        ],
        "steps": [
            "娃娃菜切段焯水",
            "干辣椒花椒蒜炒香加入娃娃菜翻炒出锅"
        ]
    },
    {
        "id": "local_447",
        "cuisineType": "中餐",
        "name": "蒜香茄卷",
        "category": "家常菜",
        "difficulty": 2,
        "time": 20,
        "calories": 120,
        "healthy": true,
        "ingredients": [
            "茄子",
            "胡萝卜",
            "蒜",
            "盐",
            "油"
        ],
        "steps": [
            "茄子切片卷入胡萝卜",
            "蒜炒香加入茄卷翻炒调味出锅"
        ]
    },
    {
        "id": "local_448",
        "cuisineType": "中餐",
        "name": "红烧杏鲍菇",
        "category": "家常菜",
        "difficulty": 2,
        "time": 20,
        "calories": 140,
        "healthy": true,
        "ingredients": [
            "杏鲍菇",
            "生抽",
            "老抽",
            "糖",
            "盐",
            "油"
        ],
        "steps": [
            "杏鲍菇切块炒香",
            "加入调料红烧焖煮出锅"
        ]
    },
    {
        "id": "local_449",
        "cuisineType": "中餐",
        "name": "咖喱土豆丝",
        "category": "家常菜",
        "difficulty": 1,
        "time": 12,
        "calories": 100,
        "healthy": true,
        "ingredients": [
            "土豆",
            "咖喱粉",
            "盐",
            "油"
        ],
        "steps": [
            "土豆切丝炒咖喱粉翻炒调味出锅"
        ]
    },
    {
        "id": "local_450",
        "cuisineType": "中餐",
        "name": "香煎豆皮卷",
        "category": "家常菜",
        "difficulty": 2,
        "time": 15,
        "calories": 130,
        "healthy": true,
        "ingredients": [
            "豆皮",
            "胡萝卜",
            "青椒",
            "油",
            "盐"
        ],
        "steps": [
            "豆皮卷入蔬菜煎香出锅"
        ]
    },
    {
        "id": "local_451",
        "cuisineType": "中餐",
        "name": "干煸西葫芦",
        "category": "川菜",
        "difficulty": 2,
        "time": 12,
        "calories": 90,
        "healthy": true,
        "ingredients": [
            "西葫芦",
            "干辣椒",
            "花椒",
            "盐",
            "油",
            "蒜"
        ],
        "steps": [
            "西葫芦切段焯水",
            "干辣椒花椒蒜炒香加入西葫芦翻炒出锅"
        ]
    },
    {
        "id": "local_452",
        "cuisineType": "中餐",
        "name": "蒜香豌豆尖",
        "category": "家常菜",
        "difficulty": 1,
        "time": 8,
        "calories": 60,
        "healthy": true,
        "ingredients": [
            "豌豆尖",
            "蒜",
            "盐",
            "油"
        ],
        "steps": [
            "豌豆尖洗净",
            "蒜炒香加入豌豆尖翻炒出锅"
        ]
    }
];

module.exports = localRecipes;
