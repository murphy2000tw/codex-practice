'use strict';

// EN-07A static course integrity checks; no browser or third-party dependencies.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const dir = path.join(root, 'english', 'core-imagery');
const words = 'ON OFF IN AT OUT UP DOWN OVER UNDER THROUGH BY FOR GET TAKE GO COME PUT GIVE MAKE TURN KEEP BRING RUN CARRY SET BREAK'.split(' ');
const read = (name) => fs.readFileSync(path.join(dir, name), 'utf8');
const num = (i) => String(i).padStart(2, '0');
const filename = (i) => `${num(i)}-${words[i - 1].toLowerCase()}.html`;
const count = (s, pattern) => [...s.matchAll(pattern)].length;
const home = fs.readFileSync(path.join(root, 'english', 'index.html'), 'utf8');
assert.match(home, /href="core-imagery\/"[\s\S]*?<span class="card-number">09<\/span>[\s\S]*?英文核心意象學習/);
assert.match(home, /九個英文學習入口/);
assert.equal(count(home, /class="word-card entry-card"/g), 9);
const index = read('index.html');
assert.match(index, /01 課程學習/);
assert.equal(count(index, /data-lesson-link="/g), 26);
assert.deepEqual(fs.readdirSync(dir).filter(p => /^\d\d-.+\.html$/.test(p)).sort(), words.map((_, i) => filename(i + 1)));
let examples = 0, questions = 0, images = 0, answers = 0;
const referencedImages = new Set();
for (let n = 1; n <= words.length; n++) {
  const file = filename(n);
  const word = words[n - 1];
  const html = read(file);
  assert.match(index, new RegExp(`data-lesson-link="${num(n)}" href="${file}"`));
  assert.ok(html.includes(`<h1 lang="en">${word}</h1>`));
  assert.ok(html.includes(`data-lesson="${num(n)}"`));
  assert.ok(html.includes('name="viewport" content="width=device-width, initial-scale=1"'));
  assert.ok(html.includes('core-imagery.css?v=1.1'));
  assert.ok(html.includes('核心記憶：'));
  assert.equal(count(html, /data-example-id="/g), 30);
  assert.equal(count(html, /data-question-id="/g), 6);
  assert.equal(count(html, /data-answer-id="/g), 6);
  assert.equal(count(html, /class="imagery-sentence" lang="en">[^<]+/g), 30);
  assert.equal(count(html, /class="imagery-translation">[^<]+/g), 30);
  for (let i = 1; i <= 30; i++) {
    assert.ok(html.includes(`data-example-id="lesson-${num(n)}-e${num(i)}"`));
  }
  for (let i = 1; i <= 6; i++) {
    const id = `lesson-${num(n)}-q${num(i)}`;
    const question = html.match(new RegExp(`data-question-id="${id}">([\\s\\S]*?)</div>`));
    const answer = html.match(new RegExp(`data-answer-id="${id}">([\\s\\S]*?)</div>`));
    assert.ok(question && answer, id);
    const options = question[1].replace(/<br>/g, " ").match(/選項：(.*?)\s*(?:我的答案|答案)：/);
    const correct = answer[1].match(/<p>\d+\. ([^　]+)　/);
    assert.ok(options && correct, id);
    assert.ok(options[1].split(' / ').map(x => x.trim()).includes(correct[1].trim()), `${id} answer must appear among options`);
  }
  assert.match(html, /<details class="imagery-section imagery-answer-section" id="section-7">/);
  assert.ok(html.indexOf('data-answer-id=') > html.indexOf('<details'));
  assert.ok(html.lastIndexOf('data-answer-id=') < html.indexOf('</details>'));
  for (let s = 1; s <= (n === 1 ? 9 : 8); s++) {
    assert.equal(count(html, new RegExp(`id="section-${s}"`, 'g')), 1);
    if (s !== 7) assert.ok(html.includes(`href="#section-${s}"`));
  }
  assert.ok(html.includes('30 秒複習卡'));
  const imgs = [...html.matchAll(/<img src="(images\/[^"]+)" alt="([^"]+)" width="(\d+)" height="(\d+)"/g)];
  assert.equal(imgs.length, n === 1 ? 2 : 1);
  for (const [, src, alt, width, height] of imgs) {
    assert.ok(alt.trim().length > 8);
    assert.ok(src.startsWith(`images/${num(n)}-${word.toLowerCase()}-`));
    assert.ok(html.includes(`href="${src}"`));
    const data = fs.readFileSync(path.join(dir, src));
    assert.equal(data.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
    assert.equal(data.readUInt32BE(16), Number(width));
    assert.equal(data.readUInt32BE(20), Number(height));
    assert.ok(!referencedImages.has(src));
    referencedImages.add(src);
  }
  if (n > 1) assert.ok(html.includes(`href="${filename(n - 1)}"\>`));
  else assert.ok(!html.includes('上一課'));
  if (n < 26) assert.ok(html.includes(`href="${filename(n + 1)}"\>`));
  else assert.ok(!html.includes('下一課'));
  assert.ok(html.includes('href="./">課程列表'));
  for (const [, link] of html.matchAll(/href="([^"]+)"/g)) {
    if (link.startsWith('https://') || link.startsWith('#') || link.startsWith('../')) continue;
    assert.ok(fs.existsSync(path.resolve(dir, link.split('?')[0])), `${file}: broken relative link ${link}`);
  }
  examples += count(html, /data-example-id="/g);
  questions += count(html, /data-question-id="/g);
  answers += count(html, /data-answer-id="/g);
  images += imgs.length;
}
assert.deepEqual([examples, questions, answers, images], [780, 156, 156, 27]);
assert.equal(fs.readdirSync(path.join(dir, 'images')).length, 27);
assert.ok(read('04-at.html').includes('八點是明確時間點'));
assert.ok(read('26-break.html').includes('過去式和過去分詞分別是 broke／broken'));
console.log('PASS: 26 lessons, 780 examples, 156 self-check questions and answers, 27 original PNGs, links and navigation.');
