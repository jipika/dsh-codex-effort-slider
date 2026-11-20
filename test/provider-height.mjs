#!/usr/bin/env node
/**
 * providers 二级面板高度：双行行（通道名 + 模型名/倍率）不能按单行 rowHeight 算。
 * 从 client.js 原样抽生产公式，行高期望值从同一份文件的 CSS 解析（不复制实现），
 * 断言公式算出的弹窗高度装得下全部行。
 */
import assert from 'node:assert/strict';
import { clientSrc } from './extract.mjs';

const P = '.dsh-codex-reasoning-effort-slider';

/** 取某选择器块里某个属性的 px 值；media 指定时用窄屏块覆盖基础块。 */
function cssPx(selector, prop, media) {
  const needle = `${P}${selector}{`;
  // 只认独立选择器块：取 `{` 前最后一个空白/逗号/花括号之后的完整选择器，
  // 必须恰好等于目标类名，排除 `-option-meta-name{`、`:focus-visible{` 这类块。
  function find(from) {
    let at = clientSrc.indexOf(needle, from);
    while (at >= 0) {
      const selStart = Math.max(clientSrc.lastIndexOf(' ', at), clientSrc.lastIndexOf('\n', at),
        clientSrc.lastIndexOf(',', at), clientSrc.lastIndexOf('{', at)) + 1;
      if (clientSrc.slice(selStart, at + needle.length) === `${P}${selector}{`) return at;
      at = clientSrc.indexOf(needle, at + 1);
    }
    return -1;
  }
  const base = find(0);
  assert.ok(base >= 0, `CSS 缺少 ${selector}`);
  let block = clientSrc.slice(base, clientSrc.indexOf('}', base));
  if (media) {
    // 有两个窄屏 media 块（设置行 / 面板），面板块以这条注释开头，从它之后找。
    const anchor = clientSrc.indexOf('/* 窄屏（H5）：与 dsh-h5-adapter 同一断点。');
    const m = clientSrc.indexOf(media, anchor >= 0 ? anchor : 0);
    assert.ok(m > base, '窄屏 media 块应在基础样式之后');
    const at = find(m);
    if (at >= 0 && at < clientSrc.indexOf('\n      }', m)) {
      block = clientSrc.slice(at, clientSrc.indexOf('}', at));
    }
  }
  const re = new RegExp(`(?:^|[{;])${prop}:([^;}]+)`);
  const hit = block.match(re);
  assert.ok(hit, `${selector} 缺少 ${prop}`);
  const px = hit[1].match(/(\d+(?:\.\d+)?)px/);
  assert.ok(px, `${selector} 的 ${prop} 不是 px：${hit[1]}`);
  // padding 简写的第一个值就是上下（1~3 值同上下，4 值时一/三为上下）。
  const tokens = hit[1].trim().split(/\s+/);
  return Number(tokens[0].match(/(\d+(?:\.\d+)?)px/)[1]);
}

/** 双行行实际高度 = name 行高 + sub 行高 + 上下 padding（min-height 只是下限）。 */
function renderedRowHeight(narrow) {
  const media = narrow ? '@media (max-width:1023px){' : null;
  const name = cssPx('-option-name', 'line-height', media);
  const sub = cssPx('-option-sub', 'line-height', media);
  const padding = cssPx('-option', 'padding', media) * 2;
  return Math.max(cssPx('-option', 'min-height', media), name + sub + padding);
}

/** 固定开销 = 面板上下 padding + 行内最高控件（标题/返回/搜索）+ 行 margin。 */
function renderedChrome(narrow) {
  const media = narrow ? '@media (max-width:1023px){' : null;
  const panePad = cssPx('-models', 'padding', media) * 2;
  const title = cssPx('-panel-title', 'line-height', media);
  const back = cssPx('-menu-back', 'height', media);
  const search = narrow ? cssPx('-search', 'min-height', media) : cssPx('-search', 'height', media);
  // search-row margin 简写：第一个值=上，第二个=下。
  const at = clientSrc.indexOf(`${P}-search-row{`, clientSrc.indexOf('/* 窄屏（H5）：与 dsh-h5-adapter 同一断点。') >= 0 && media ? clientSrc.indexOf('/* 窄屏（H5）：与 dsh-h5-adapter 同一断点。') : 0);
  const block = clientSrc.slice(at, clientSrc.indexOf('}', at));
  const margin = (block.match(/margin:([^;}]+)/) || [null, '2px 0 3px'])[1].trim().split(/\s+/).map(v => Number((v.match(/(\d+(?:\.\d+)?)px/) || [null, '0'])[1]));
  return panePad + Math.max(title, back, search) + margin[0] + (margin[1] ?? margin[0]);
}

// 生产公式原样抽取：rowHeight → providerHeight 整段。
const start = clientSrc.indexOf('      const rowHeight = narrow ?');
const end = clientSrc.indexOf('      const providersView', start);
assert.ok(start >= 0 && end > start, '找不到生产高度公式');
const formula = new Function('narrow', 'visibleModels', 'grouping', 'filteredGroups', 'sourceEntry', [
  clientSrc.slice(start, end),
  'return { rowHeight, menuHeight, providerRowHeight, providerHeight };',
].join('\n'));

let checks = 0;
for (const narrow of [false, true]) {
  const row = renderedRowHeight(narrow);
  const chrome = renderedChrome(narrow);
  for (const count of [0, 1, 2, 3, 8]) {
    const rows = Array.from({ length: count }, (_, i) => ({ provider: { id: `p${i}` }, model: { id: `m${i}` } }));
    const { providerHeight, providerRowHeight } = formula(narrow, 1, 'model', [], { sources: rows });
    assert.ok(providerRowHeight >= row, `${narrow ? 'H5' : 'PC'} 行高公式 ${providerRowHeight} < 实际 ${row}`);
    // 固定开销之外必须装下全部行。
    assert.ok(providerHeight - chrome >= Math.max(1, count) * row,
      `${narrow ? 'H5' : 'PC'} ${count} 通道：弹窗 ${providerHeight} 装不下 ${Math.max(1, count)} × ${row} + ${chrome}`);
    checks += 2;
  }
  // 单行模型列表口径不变：rowHeight 仍等于单行行实际高度。
  const { rowHeight, menuHeight } = formula(narrow, 5, 'model', [], null);
  const single = Math.max(cssPx('-option', 'min-height', narrow ? '@media (max-width:1023px){' : null),
    cssPx('-option-name', 'line-height', narrow ? '@media (max-width:1023px){' : null) + cssPx('-option', 'padding', narrow ? '@media (max-width:1023px){' : null) * 2);
  assert.equal(rowHeight, single, '单行行高口径漂移');
  assert.ok(menuHeight - chrome >= 5 * single, '模型列表高度装不下 5 行');
  checks += 2;
}
console.log(`✅ providers 双行行高与弹窗高度：${checks} 项通过`);