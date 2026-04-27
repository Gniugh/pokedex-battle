========================================
  宝可梦图鉴 & 对战计算器  本地工具
========================================

【使用方法】
1. 确保已安装 Node.js（https://nodejs.org 下载 LTS 版）
2. 双击 "pokedex_launcher.vbs" 启动
3. 浏览器会自动打开 http://localhost:7788

【功能说明】
- 主页（/）：完整宝可梦图鉴，包含种族值、进化链、特性、招式、类型相克
- 对战计算器（/calc）：2V2 双打伤害计算器，支持级别对战/Smogon数据

【目录结构】
  pokedex_launcher.vbs   — 双击启动器（无需黑窗口）
  pokedex_server.js      — 本地服务器（Node.js）
  pokedex.html           — 图鉴前端页面
  battle_calc.html       — 对战计算器前端页面
  decrypted/             — 所有数据库（JSON格式）
    pokemon/             — 宝可梦基础数据（种族值/类型/特性等）
    move/                — 招式数据库（953个招式）
    ability/             — 特性数据库（314个特性）
    item/                — 道具数据库（1494个道具）
    battle/season/       — 级别对战赛季数据（第40赛季）
    battle/smogon/       — Smogon竞技数据
    type/                — 类型相克表
    game/                — 性格等基础数据
  apk_unzip/.../image/   — 宝可梦图片资源（WebP格式）

【注意事项】
- 服务器运行在本地 7788 端口，不会向外网发送任何数据
- 关闭命令行窗口即可停止服务器
- 如遇端口冲突，可修改 pokedex_server.js 第13行的 PORT 值

【数据来源】
数据来源于官方宝可梦图鉴 App（解包整理），Smogon竞技数据来自 smogon.com/stats

========================================
