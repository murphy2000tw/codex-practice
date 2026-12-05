const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium, devices } = require('playwright');
const bank = require('../japanese/shoSenseiSentencePractice.json');
const words = require('../japanese/shoSenseiVocabulary.json');
const root = path.resolve(__dirname, '..');
const sources = ['課本原句', '手寫原句', '新編例句'];
const answer = q => (q.prefix || '') + q.parts.join('') + (q.suffix || '');
assert.equal(bank.length, 56);
assert.equal(new Set(bank.map(answer)).size, 56);
assert.deepEqual(sources.map(source => bank.filter(q => q.source === source).length), [20,10,26]);
assert.deepEqual(bank.filter(q => q.starIndex !== undefined).map(answer),
  ['私は教師ではありません。', '林さんも台中出身ですか。', 'リリーさんはイギリスから来ました。']);
assert.ok(bank.some(q => answer(q) === '柔らかいまくらで寝ます。'));
assert.equal(words.length, 343);
assert.equal(new Set(words.map(w => w.id)).size, words.length);
assert.equal(new Set(words.map(w => w.word)).size, words.length);
assert.equal(words.filter(w => w.pictureQuizEligible).length, 145);
assert.ok(words.some(w => w.word === '留学生'));

(async () => {
  for (const opts of [{viewport: {width:1280,height:900}}, devices['iPhone 13'], {viewport:{width:320,height:720},isMobile:true,hasTouch:true}]) {
    const browser = await chromium.launch(process.env.TEST_CHROMIUM_PATH ? {
      executablePath:process.env.TEST_CHROMIUM_PATH,
      args:['--disable-gpu','--disable-software-rasterizer','--use-gl=disabled','--no-zygote','--single-process']
    } : {});
    try {
      const page = await browser.newPage(opts);
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      page.setDefaultTimeout(6000);
      await page.route('**/*', route => {
        const url = new URL(route.request().url());
        if (url.hostname !== 'local-quiz.test') return route.abort();
        const file = path.resolve(root, '.' + url.pathname + (url.pathname.endsWith('/') ? 'index.html' : ''));
        if (!file.startsWith(root + path.sep) || !fs.existsSync(file)) return route.fulfill({status:404,body:''});
        return route.fulfill({path:file});
      });
      await page.goto('http://local-quiz.test/japanese/', {waitUntil:'domcontentloaded'});
      await page.locator('[data-japanese-entry="grammar"]').click();
      const menu = page.locator('#japaneseGrammarMenuView');
      const entry = page.locator('[data-japanese-grammar-entry="sho-sensei-sentence-practice"]');
      assert.ok(await menu.getByRole('button',{name:/勝老師句子重組測驗/}).isDisabled());
      const panel = page.locator('#shoSenseiSentencePracticeView');
      const area = panel.locator('[data-sho-sentence-content]');
      const progress = area.locator('[data-sho-sentence-progress]');
      const activate = loc => opts.hasTouch ? loc.tap() : loc.click();
      await activate(entry);
      await progress.waitFor();
      const question = async () => {
        const meaning = await area.locator('h3').innerText();
        const source = await progress.innerText();
        return bank.find(q => meaning === q.meaning && source.includes(q.source));
      };
      const choose = async (q, indexes) => {
        for (const i of indexes) await activate(area.locator(`[data-sho-tile="${i}"]`));
        await activate(area.getByRole('button',{name:'確認答案'}));
      };
      let q = await question();
      assert.ok(q);
      assert.ok(await area.getByRole('button',{name:'確認答案'}).isDisabled());
      await activate(area.getByRole('button',{name:'看提示'}));
      assert.ok((await area.innerText()).includes(q.hint));
      const tileBoundaries = await area.locator('[data-sho-tile]').evaluateAll(els => els.every(el=>{
        const r=el.getBoundingClientRect();
        return r.height>=44 && r.left>=0 && r.right<=innerWidth+0.1;
      }));
      assert.ok(tileBoundaries);
      await choose(q, q.parts.map((_,i)=>i).reverse());
      assert.match(await area.locator('[role=status]').innerText(), /順序還不對/);
      await activate(area.getByRole('button',{name:'清除重排'}));
      assert.ok(await area.getByRole('button',{name:'確認答案'}).isDisabled());
      const seen = new Set(), counts = new Map();
      for (let i = 1; i <= 10; i++) {
        q = await question();
        assert.ok(q && !seen.has(q.id));
        seen.add(q.id);
        counts.set(q.source, (counts.get(q.source) || 0) + 1);
        assert.match(await progress.innerText(), new RegExp(`第 ${i} 題／共 10 題`));
        await choose(q,q.parts.map((_,i)=>i));
        assert.equal(await area.locator('[data-sho-sentence-answer]').innerText(),answer(q));
        await activate(area.getByRole('button',{name:i<10?'下一題':'完成本回'}));
      }
      assert.deepEqual(sources.map(source=>counts.get(source)), [4,2,4]);
      assert.ok(await area.getByRole('heading',{name:'本回練習完成'}).isVisible());
      await panel.locator('select').selectOption('手寫原句');
      assert.match(await progress.innerText(),/第 1 題／共 10 題.*手寫原句/);
      await activate(panel.getByRole('button',{name:'返回文法選單'}));
      assert.ok(await menu.isVisible());
      assert.ok(await entry.evaluate(el=>el===document.activeElement));
      await menu.locator('[data-japanese-grammar-entry="sentence-composition-practice"]').click();
      assert.ok(await page.locator('#japaneseSentenceCompositionView').isVisible());
      assert.ok(await panel.isHidden());
      await page.goto('http://local-quiz.test/japanese/', {waitUntil:'domcontentloaded'});
      await page.locator('[data-japanese-entry="vocabulary"]').click();
      await page.locator('[data-japanese-vocabulary-entry="sho-sensei"]').click();
      await page.locator('#shoSenseiLessonFilter').selectOption('all');
      const card=page.locator('[data-word-id="international-student"]');
      assert.ok(await card.isVisible());
      assert.equal(await card.locator('h4').innerText(),'留学生');
      assert.equal(await card.locator('img').evaluate(async el=>{el.loading='eager';await el.decode();return el.naturalWidth;}),384);
      assert.deepEqual(errors,[]);
      console.log(`PASS ${opts.viewport.width}px: original and new questions, grading, filters, navigation, vocabulary`);
    } finally { await browser.close(); }
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
