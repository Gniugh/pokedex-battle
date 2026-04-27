/**
 * 宝可梦图鉴 Web 服务器
 * 按需提供 JSON 数据，支持完整图鉴功能
 */
const http = require('http');
const fs = require('fs');
const path = require('path');
const url = require('url');

const ROOT = __dirname;
const BASE = ROOT + '/decrypted';
const IMG_DIR = ROOT + '/image';
const PORT = 7788;

// 缓存 list 数据（小文件，常用）
const cache = {};
function readJSON(fp) {
  if (!cache[fp]) {
    try { cache[fp] = JSON.parse(fs.readFileSync(fp, 'utf8')); }
    catch(e) { return null; }
  }
  return cache[fp];
}

// 建立道具 ID → 文件名 索引（道具文件名格式: {id}_{name}.json）
const itemFileIndex = {};
try {
  const itemDir = BASE + '/item/items';
  fs.readdirSync(itemDir).forEach(f => {
    const m = f.match(/^(\d+)_/);
    if (m) itemFileIndex[m[1]] = itemDir + '/' + f;
    else if (f.match(/^\d+\.json$/)) itemFileIndex[f.replace('.json','')] = itemDir + '/' + f;
  });
} catch(e) { console.warn('道具索引构建失败', e.message); }

const CORS = { 'Access-Control-Allow-Origin': '*', 'Content-Type': 'application/json;charset=utf-8' };

function send(res, data, status=200) {
  const body = JSON.stringify(data);
  res.writeHead(status, { ...CORS, 'Content-Length': Buffer.byteLength(body) });
  res.end(body);
}

function sendHTML(res, fp) {
  try {
    const data = fs.readFileSync(fp);
    res.writeHead(200, { 'Content-Type': 'text/html;charset=utf-8' });
    res.end(data);
  } catch(e) {
    res.writeHead(404); res.end('Not found');
  }
}

function sendFile(res, fp, mime) {
  try {
    const data = fs.readFileSync(fp);
    res.writeHead(200, { 'Content-Type': mime, 'Cache-Control': 'public, max-age=86400' });
    res.end(data);
  } catch(e) {
    res.writeHead(404); res.end('Not found');
  }
}

http.createServer((req, res) => {
  const parsed = url.parse(req.url, true);
  const p = parsed.pathname;

  // 静态 HTML
  if (p === '/' || p === '/index.html') return sendHTML(res, ROOT + '/pokedex.html');

  // ---- API ----
  // GET /api/pokemon/list
  if (p === '/api/pokemon/list') {
    return send(res, readJSON(BASE + '/pokemon/list.json') || []);
  }
  // GET /api/pokemon/:id
  const pkMatch = p.match(/^\/api\/pokemon\/(\d+(?:\.\d+)?)$/);
  if (pkMatch) {
    const data = readJSON(BASE + `/pokemon/items/${pkMatch[1]}.json`);
    return data ? send(res, data) : send(res, { error: 'not found' }, 404);
  }
  // GET /api/move/list
  if (p === '/api/move/list') {
    return send(res, readJSON(BASE + '/move/list.json') || []);
  }
  // GET /api/move/:id
  const mvMatch = p.match(/^\/api\/move\/(\d+)$/);
  if (mvMatch) {
    const data = readJSON(BASE + `/move/items/${mvMatch[1]}.json`);
    return data ? send(res, data) : send(res, { error: 'not found' }, 404);
  }
  // GET /api/ability/list
  if (p === '/api/ability/list') {
    return send(res, readJSON(BASE + '/ability/list.json') || []);
  }
  // GET /api/ability/:id
  const abMatch = p.match(/^\/api\/ability\/(\d+)$/);
  if (abMatch) {
    const data = readJSON(BASE + `/ability/items/${abMatch[1]}.json`);
    return data ? send(res, data) : send(res, { error: 'not found' }, 404);
  }
  // GET /api/item/list
  if (p === '/api/item/list') {
    return send(res, readJSON(BASE + '/item/list.json') || []);
  }
  // GET /api/item/:id
  // 道具文件名格式: {id}_{name}.json，使用启动时建立的索引查找
  const itMatch = p.match(/^\/api\/item\/(\d+)$/);
  if (itMatch) {
    const fp = itemFileIndex[itMatch[1]];
    const data = fp ? readJSON(fp) : null;
    return data ? send(res, data) : send(res, { error: 'not found' }, 404);
  }
  // GET /api/type/defense
  if (p === '/api/type/defense') {
    return send(res, readJSON(BASE + '/type/typedefense.json') || {});
  }
  // GET /api/type/hit
  if (p === '/api/type/hit') {
    return send(res, readJSON(BASE + '/type/typehit.json') || {});
  }
  // GET /api/smogon/list
  if (p === '/api/smogon/list') {
    const data = readJSON(BASE + '/battle/smogon/list.json');
    return send(res, data || []);
  }
  // GET /api/smogon/rank/list  -- 赛季格式列表
  if (p === '/api/smogon/rank/list') {
    const files = fs.readdirSync(BASE + '/battle/smogon/rank').filter(f=>f.endsWith('.json')).sort().reverse();
    return send(res, files.map(f => f.replace('.json', '')));
  }
  // GET /api/smogon/rank/:name  -- 某赛季格式的排名列表
  const sgRankMatch = p.match(/^\/api\/smogon\/rank\/(.+)$/);
  if (sgRankMatch) {
    const data = readJSON(BASE + `/battle/smogon/rank/${sgRankMatch[1]}.json`);
    return data ? send(res, data) : send(res, { error: 'not found' }, 404);
  }
  // GET /api/smogon/detail/:filename  -- 单个detail文件
  const sgDetailMatch = p.match(/^\/api\/smogon\/detail\/(.+)$/);
  if (sgDetailMatch) {
    const data = readJSON(BASE + `/battle/smogon/detail/${sgDetailMatch[1]}.json`);
    return data ? send(res, data) : send(res, [], 404);
  }
  // GET /api/smogon/pokemon/:id?format=xxx  -- 聚合某宝可梦在所有赛季的对战数据
  const sgPkMatch = p.match(/^\/api\/smogon\/pokemon\/(\d+)$/);
  if (sgPkMatch) {
    const pkId = parseInt(sgPkMatch[1]);
    const formatFilter = parsed.query.format || '';

    const detailDir = BASE + '/battle/smogon/detail';
    const allFiles = fs.readdirSync(detailDir).filter(f => f.endsWith('.json'));

    // 每个 (format, rating) 只保留最新日期的数据
    const bestMap = {}; // key: "format_rating" -> {date, file, entry}

    for (const fname of allFiles) {
      // 文件名: {date}_{gen}_{format}_{rating}_{page}.json
      const base = fname.replace('.json', '');
      const parts = base.split('_');
      // date = parts[0], gen = parts[1], 后面的组合成 format+rating
      // 格式可能包含下划线，rating 是纯数字，page 是纯数字
      const date = parts[0];
      const gen = parts[1];
      // 从末尾找纯数字的 page/rating
      let endIdx = parts.length;
      if (!isNaN(parseInt(parts[endIdx-1])) && parseInt(parts[endIdx-1]) < 100) {
        // 最后一个是 page (1,2,3...)
        const page = parseInt(parts[endIdx-1]);
        if (page !== 1) continue; // 只读第1页
        endIdx--;
      }
      const rating = !isNaN(parseInt(parts[endIdx-1])) ? parseInt(parts[endIdx-1]) : 1500;
      const format = parts.slice(2, endIdx - (isNaN(parseInt(parts[endIdx-1])) ? 0 : 1)).join('_');

      if (formatFilter && !format.includes(formatFilter)) continue;

      const mapKey = `${format}_${rating}`;
      // 只保留最新日期
      if (bestMap[mapKey] && bestMap[mapKey].date >= date) continue;

      const detail = readJSON(detailDir + '/' + fname);
      if (!detail) continue;
      const entry = Array.isArray(detail) ? detail.find(e => e.id === pkId) : null;
      if (!entry) continue;

      bestMap[mapKey] = { date, gen, format, rating, file: base, data: entry };
    }

    const results = Object.values(bestMap).sort(
      (a, b) => b.date.localeCompare(a.date) || b.rating - a.rating
    );
    return send(res, results);
  }

  // ============================================================
  // Smogon NatDex 专用 API（独立于级别对战 season API）
  // ============================================================

  // GET /api/smogon/natdex/formats  -- 返回所有含 nationaldex 的格式+日期列表
  if (p === '/api/smogon/natdex/formats') {
    const rankDir = BASE + '/battle/smogon/rank';
    const files = fs.readdirSync(rankDir).filter(f => f.endsWith('.json') && f.includes('nationaldex'));
    // 解析 {date}_{gen}_{format}.json，按日期倒序
    const formats = files.map(f => {
      const base = f.replace('.json', '');
      const parts = base.split('_');
      const date = parts[0];
      const gen = parts[1];
      const fmt = parts.slice(2).join('_');
      return { date, gen, format: fmt, file: base };
    }).sort((a, b) => b.date.localeCompare(a.date));
    // 每个 format 只保留最新一期
    const seen = {};
    const deduped = formats.filter(f => {
      if (seen[f.format]) return false;
      seen[f.format] = true;
      return true;
    });
    return send(res, deduped);
  }

  // GET /api/smogon/natdex/pokemon/:id?form=0&format=nationaldex&rating=1760
  //   -- 从 smogon rank+detail 数据查该宝可梦在指定 nationaldex 格式下的对战数据
  const ndPkMatch = p.match(/^\/api\/smogon\/natdex\/pokemon\/(\d+)$/);
  if (ndPkMatch) {
    const pkId = parseInt(ndPkMatch[1]);
    const formIndex = parsed.query.form !== undefined ? parseInt(parsed.query.form) : 0;
    const format = parsed.query.format || 'nationaldex';
    const rating = parseInt(parsed.query.rating || '1760');

    const rankDir = BASE + '/battle/smogon/rank';
    const detailDir = BASE + '/battle/smogon/detail';

    // 找所有含该 format 的 rank 文件，按日期倒序
    const rankFiles = fs.readdirSync(rankDir)
      .filter(f => f.endsWith('.json') && f.includes(format))
      .sort().reverse();

    const results = [];
    for (const rfname of rankFiles) {
      const base = rfname.replace('.json', '');
      const parts = base.split('_');
      const date = parts[0];
      const fmt = parts.slice(2).join('_');
      if (fmt !== format) continue;

      // 从 rank 文件中查找该宝可梦
      const rankData = readJSON(rankDir + '/' + rfname);
      if (!rankData) continue;
      const rankEntry = rankData.find(r => r.id === pkId && r.form === formIndex && r.rating === rating);
      if (!rankEntry) continue;

      // 找对应的 detail 文件
      const detailPrefix = `${date}_gen9_${format}_${rating}_`;
      const detailFiles = fs.readdirSync(detailDir)
        .filter(f => f.startsWith(detailPrefix) && f.endsWith('.json'))
        .sort();

      let detailEntry = null;
      for (const dfname of detailFiles) {
        const detail = readJSON(detailDir + '/' + dfname);
        if (!detail) continue;
        const entry = Array.isArray(detail) ? detail.find(e => e.id === pkId && e.form === formIndex) : null;
        if (entry) { detailEntry = entry; break; }
      }

      results.push({
        date,
        format: fmt,
        rating,
        rank: rankEntry.rank,
        usage: rankEntry.usage,
        detail: detailEntry
      });
    }

    return send(res, results);
  }

  // GET /api/season/list  -- 赛季元数据列表（含开始结束时间、名称）
  if (p === '/api/season/list') {
    const data = readJSON(BASE + '/battle/season/list.json') || [];
    // 按 no 倒序，只返回元数据（不含 pokemonIds）
    const meta = [...data].sort((a,b)=>b.no-a.no).map(s => ({
      no: s.no,
      name: s.name,
      startTime: s.startTime,
      endTime: s.endTime,
      regulation: s.regulation,
      rule0Count: s.rule0?.rankCount,
      rule1Count: s.rule1?.rankCount,
    }));
    return send(res, meta);
  }
  // GET /api/season/rank/:no/:rule  -- 某赛季+规则的排名列表（rule:0=单打,1=双打）
  const ssRankMatch = p.match(/^\/api\/season\/rank\/(\d+)\/(\d)$/);
  if (ssRankMatch) {
    const no = parseInt(ssRankMatch[1]);
    const rule = parseInt(ssRankMatch[2]);
    const data = readJSON(BASE + `/battle/season/${no}_rank.json`);
    if (!data) return send(res, { error: 'not found' }, 404);
    const filtered = data.filter(r => r.rule === rule);
    return send(res, filtered);
  }
  // GET /api/season/pokemon/:id?form=0  -- 某宝可梦在级别对战各赛季的数据（支持按form过滤）
  const ssPkMatch = p.match(/^\/api\/season\/pokemon\/(\d+)$/);
  if (ssPkMatch) {
    const pkId = parseInt(ssPkMatch[1]);
    const formIndex = parsed.query.form !== undefined ? parseInt(parsed.query.form) : null;
    const seasonList = readJSON(BASE + '/battle/season/list.json') || [];
    const seasonDir = BASE + '/battle/season';

    // 找所有包含该宝可梦的赛季 rank 数据 + detail 数据
    const results = [];
    for (const season of seasonList) {
      const no = season.no;
      const rankData = readJSON(seasonDir + `/${no}_rank.json`);
      if (!rankData) continue;

      // 按 id 过滤，若指定 form 则同时匹配 form 字段
      const rankEntries = rankData.filter(r => {
        if (r.id !== pkId) return false;
        if (formIndex !== null && r.form !== undefined && r.form !== formIndex) return false;
        return true;
      });
      if (!rankEntries.length) continue;

      // 按 rule 分组
      const byRule = {};
      for (const r of rankEntries) {
        byRule[r.rule] = r.rank;
      }

      // 找 detail 数据（每个 rule 都找）
      const detailByRule = {};
      for (const rule of Object.keys(byRule)) {
        // 找该赛季rule的所有detail页
        const allFiles = fs.readdirSync(seasonDir).filter(f => f.startsWith(`${no}_${rule}_rank_detail`));
        for (const fname of allFiles) {
          const detail = readJSON(seasonDir + '/' + fname);
          if (!detail) continue;
          const entry = Array.isArray(detail) ? detail.find(e => {
            if (e.id !== pkId) return false;
            if (formIndex !== null && e.formIndex !== undefined && e.formIndex !== formIndex) return false;
            return true;
          }) : null;
          if (entry) {
            detailByRule[rule] = entry;
            break;
          }
        }
      }

      results.push({
        seasonNo: no,
        seasonName: season.name,
        startTime: season.startTime,
        endTime: season.endTime,
        regulation: season.regulation,
        ranks: byRule,         // { 0: rank单打, 1: rank双打 }
        details: detailByRule  // { 0: info单打, 1: info双打 }
      });
    }

    // 按赛季倒序
    results.sort((a,b) => b.seasonNo - a.seasonNo);
    return send(res, results);
  }
  // GET /api/game/nature
  if (p === '/api/game/nature') {
    return send(res, readJSON(BASE + '/game/nature.json') || []);
  }
  // GET /api/nature/:id  -- 单个性格
  const natMatch = p.match(/^\/api\/nature\/(\d+)$/);
  if (natMatch) {
    const nats = readJSON(BASE + '/game/nature.json') || [];
    const nat = nats.find(n => n.id === parseInt(natMatch[1]));
    return nat ? send(res, nat) : send(res, { error: 'not found' }, 404);
  }

  // 2V2 对战计算器
  if (p === '/calc' || p === '/calc.html') return sendHTML(res, ROOT + '/battle_calc.html');

  // ---- 图片资源 ----
  // GET /img/res/:filename  (宝可梦图片 webp)
  const imgResMatch = p.match(/^\/img\/res\/([0-9a-f]{32}\.webp)$/);
  if (imgResMatch) {
    return sendFile(res, IMG_DIR + '/res/' + imgResMatch[1], 'image/webp');
  }
  // GET /img/type/:filename
  const imgTypeMatch = p.match(/^\/img\/type\/(.+\.(?:webp|png|svg))$/);
  if (imgTypeMatch) {
    return sendFile(res, IMG_DIR + '/type/' + decodeURIComponent(imgTypeMatch[1]), 'image/webp');
  }
  // GET /img/shape/:filename
  const imgShapeMatch = p.match(/^\/img\/shape\/(.+\.(?:webp|png|svg))$/);
  if (imgShapeMatch) {
    return sendFile(res, IMG_DIR + '/shape/' + decodeURIComponent(imgShapeMatch[1]), 'image/webp');
  }
  // GET /img/footprint/:filename (F025.png 等)
  const imgFpMatch = p.match(/^\/img\/footprint\/(F\d+\.png)$/);
  if (imgFpMatch) {
    // 足迹图可能在 special-attribute 或其他目录
    const candidates = [IMG_DIR + '/res/' + imgFpMatch[1], ROOT + '/apk_unzip/res/' + imgFpMatch[1]];
    for (const c of candidates) {
      if (fs.existsSync(c)) return sendFile(res, c, 'image/png');
    }
    res.writeHead(404); return res.end('Not found');
  }

  res.writeHead(404); res.end('Not found');

}).listen(PORT, () => {
  console.log(`🎮 宝可梦图鉴服务器已启动: http://localhost:${PORT}`);
});
