# 长期记忆

## pokedex 项目概况（更新于 2026-04-27）

- **项目路径**：d:/Trae/code/poke/pokedex
- **项目定位**：宝可梦竞技玩家本地工具，完全离线运行，不联外网
- **两大功能**：
  1. 宝可梦图鉴（`/`）：种族值、进化链、特性、招式、类型相克、级别对战赛季统计
  2. 2V2 对战伤害计算器（`/calc`）：双打伤害计算，支持级别对战 & Smogon NatDex 两套体系
- **技术栈**：Node.js 原生 http 模块（服务端） + 原生 HTML/CSS/JS（前端，单文件无框架）
- **启动方式**：双击 pokedex_launcher.vbs，后台启动 pokedex_server.js，监听 7788 端口
- **数据文件**：decrypted/ 目录下纯 JSON，含 953 招式、314 特性、1494 道具、40赛季数据
- **图片资源**：image/res/ 下 ~994 张 WebP 精灵图（MD5 命名）
- **伤害公式**：Gen6 标准：`floor(floor(floor(2L/5+2) × Pow × Atk/Def / 50 + 2) × modifier)`，双打扩散×0.75
- **服务端缓存**：readJSON 有内存 cache，道具文件启动时预建索引
- **最近文件更新**：第40赛季数据（2026-04-16）、pokedex_server.js（2026-04-29）、battle_calc.html（2026-04-27，新增自定义招式选择器）
- **自定义招式选择器**（2026-04-27 上线）：battle_calc.html 中，当宝可梦无赛季/NatDex 招式数据时，可点击「⚔️ 自定义招式」按钮，从全库 953 条招式中模糊搜索（支持中/英/拼音/首字母）并选最多4个，确认后立即参与伤害计算；有数据时标题旁也保留「✏️ 自定义」入口
- **自定义道具选择器**（2026-04-27 上线）：battle_calc.html 中，当宝可梦无推荐道具时，可点击「🎒 自定义道具」按钮，从全库 1494 条道具中模糊搜索（支持中/英/拼音/首字母）并选1个，确认后立即生效；有道具时标题旁也保留「✏️ 自定义」入口
- **热门队伍页面**（2026-04-29 上线）：`/teams` 独立页面，展示 pikalytics.com 热门赛事队伍数据
  - 数据文件：`decrypted/teams/topteams.json`，200支队伍，每队含 rank/player/tournament/record/pokemon(对象数组)/source
  - pokemon 对象结构：`{name, imgFile, displayName, spriteFile, alt}`，imgFile 直接对应本地 webp 精灵图（formIndex=0 基础形态）
  - 图片匹配：pikalytics 图片文件名含形态后缀（charizard_megay、floette_eternal 等），脚本提取基础名匹配 pokemon/list.json 的 enName
  - 详情查看：服务端代理 `/api/teams/detail?url=xxx`，抓取 limitless 页面提取 teamlist-pokemon 内容，弹窗展示；vrpastes 为 SPA 无法静态抓取，提供外部链接
  - 策略标签过滤：sun/rain/sand/snow/trickroom/tailwind
  - **详情翻译**（2026-04-29）：服务端 parseTeamDetail 提取 HTML 后，用本地 JSON 数据（enName→name 映射）翻译宝可梦名、道具、特性、招式为中文后返回前端；宝可梦名支持带前缀匹配（如 "Eternal Flower Floette" → 花叶蒂）
  - **主页入口**（2026-04-29）：pokedex.html 导航栏新增「🏆热门队伍」tab，点击新标签页打开 /teams
