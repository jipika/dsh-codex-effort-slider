/**
 * 从 client.js 抽出纯函数来测。
 *
 * 为什么不复制实现：复制会漂移，测的就不是线上跑的那份。
 * 为什么不 import：client.js 是给 __ModuleLoader__ 用的工厂函数，不是 ES module，
 * 这里按名字把需要的函数体切出来，再 `new Function` 执行。
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
export const clientSrc = readFileSync(join(here, '..', 'client.js'), 'utf8');

/** 按名字切出一个顶层具名函数（缩进 4 空格，即模块作用域）。 */
export function grabFunction(name) {
  const re = new RegExp(`function ${name}\\([^)]*\\)\\s*\\{[\\s\\S]*?\\n    \\}`);
  const m = clientSrc.match(re);
  if (m === null) throw new Error(`在 client.js 里找不到函数 ${name}，结构变了需要人工看一眼`);
  return m[0];
}

/** 按名字切出一个顶层 const 声明（单行）。 */
export function grabConst(name) {
  const re = new RegExp(`const ${name} = [^\\n]+;`);
  const m = clientSrc.match(re);
  if (m === null) throw new Error(`在 client.js 里找不到常量 ${name}，结构变了需要人工看一眼`);
  return m[0];
}

/**
 * 组装「归一键」相关的整段代码：几个函数互相引用，必须一起执行。
 * @returns 可直接 new Function 的源码，执行后返回 modelKey。
 */
export function buildKeysSrc() {
  return [
    grabFunction('nameKeyOf'),
    grabFunction('idKeyOf'),
    grabFunction('modelKey'),
    grabFunction('hasDecoratedName'),
    grabFunction('sameModel'),
    'return { nameKeyOf, idKeyOf, modelKey, hasDecoratedName, sameModel };',
  ].join('\n');
}
