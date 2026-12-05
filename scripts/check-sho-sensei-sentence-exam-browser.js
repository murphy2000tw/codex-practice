const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium, devices } = require('playwright');
const bank = require('../japanese/shoSenseiSentencePractice.json');
const root = path.resolve(__dirname, '..');
const answer = (q, parts = q.parts) => (q.prefix || '') + parts.join('') + (q.suffix || '');

(async () => {
  for (const opts of [{ viewport: { width: 1280, height: 900 } }, devices['iPhone 13'],
    { viewport: { width: 320, height: 720 }, isMobile: true, hasTouch: true }]) {
    const browser = await chromium.launch(process.env.TEST_CHROMIUM_PATH ? {
      executablePath: process.env.TEST_CHROMIUM_PATH,
      args: ['--disable-gpu', '--disable-software-rasterizer', '--use-gl=disabled', '--no-zygote', '--single-process']
    } : {});
    try {
      const page = await browser.newPage(opts);
      const errors = [];
      let failOnce = true;
      page.on('pageerror', error => errors.push(error.message));
      page.setDefaultTimeout(6000);
      await page.route('**/*', route => {
        const url = new URL(route.request().url());
        if (url.hostname !== 'local-quiz.test') return route.abort();
        if (failOnce && url.pathname.endsWith('/shoSenseiSentencePractice.json')) {
          failOnce = false;
          return route.fulfill({ status: 503, body: '' });
        }
        const file = path.resolve(root, '.' + url.pathname + (url.pathname.endsWith('/') ? 'index.html' : ''));
        if (!file.startsWith(root + path.sep) || !fs.existsSync(file)) return route.fulfill({ status: 404, body: '' });
        return route.fulfill({ path: file });
      });

      await page.goto('http://local-quiz.test/japanese/', { waitUntil: 'domcontentloaded' });
      const activate = loc => opts.hasTouch ? loc.tap() : loc.click();
      await activate(page.locator('[data-japanese-entry="grammar"]'));
      const menu = page.locator('#japaneseGrammarMenuView');
      const entry = menu.locator('[data-japanese-grammar-entry="sho-sensei-sentence-exam"]');
      assert.equal(await entry.locator('.card-number').innerText(), '06');
      await activate(entry);
      const panel = page.locator('#shoSenseiSentenceExamView');
      const area = panel.locator('[data-sho-exam-content]');
      const byButton = name => area.getByRole('button', { name, exact: true });
      const back = panel.locator('[data-sho-exam-back]');
      await activate(byButton('開始測驗'));
      await activate(byButton('重試'));

      const seen = new Set();
      const sources = new Map();
      let starCount = 0;
      let wrongQuestion;
      for (let step = 1; step <= 10; step++) {
        const heading = area.locator('h3');
        await heading.waitFor();
        const meaning = await heading.innerText();
        const question = bank.find(item => item.meaning === meaning);
        assert.ok(question && !seen.has(question.id));
        seen.add(question.id);
        sources.set(question.source, (sources.get(question.source) || 0) + 1);
        if (Number.isInteger(question.starIndex)) {
          assert.equal(await area.locator('.sho-sentence-star').innerText(), '★');
          starCount++;
        }
        assert.match(await area.locator('.category-count').innerText(), new RegExp(`第 ${step} 題／共 10 題`));
        const next = byButton(step < 10 ? '下一題' : '準備交卷');
        assert.ok(await next.isDisabled());
        assert.equal(await area.getByText('看提示', { exact: true }).count(), 0);
        const tiles = area.locator('[data-sho-exam-tile]');
        assert.ok(await tiles.evaluateAll(nodes => nodes.every(node => {
          const r = node.getBoundingClientRect();
          return r.height >= 44 && r.left >= 0 && r.right <= innerWidth + .1;
        })));
        const indexes = question.parts.map((_, index) => index);
        if (step === 1) {
          assert.ok(await byButton('上一題').isDisabled());
          await activate(area.locator('[data-sho-exam-tile="0"]'));
          page.once('dialog', dialog => dialog.dismiss());
          await activate(back);
          assert.ok(await panel.isVisible());
          await activate(area.locator('.sho-sentence-slots button').first());
          assert.equal(await area.locator('.sho-sentence-slots button').count(), 0);
          wrongQuestion = question;
          indexes.reverse();
        }
        for (const index of indexes) await activate(area.locator(`[data-sho-exam-tile="${index}"]`));
        assert.ok(await next.isEnabled());
        assert.equal(await area.getByText('正確答案：', { exact: false }).count(), 0);
        if (step === 2) {
          await activate(byButton('上一題'));
          assert.equal(await heading.innerText(), wrongQuestion.meaning);
          assert.ok(await byButton('下一題').isEnabled());
          await activate(byButton('下一題'));
          assert.equal(await heading.innerText(), question.meaning);
          assert.ok(await next.isEnabled());
        }
        await activate(next);
      }

      assert.deepEqual(['課本原句', '手寫原句', '新編例句'].map(source => sources.get(source)), [4, 2, 4]);
      assert.ok(starCount > 0);
      assert.ok(await area.getByRole('heading', { name: '交卷確認' }).isVisible());
      await activate(byButton('返回修改'));
      assert.ok(await byButton('準備交卷').isEnabled());
      await activate(byButton('準備交卷'));
      await activate(byButton('確認交卷'));
      assert.ok(await area.getByText('9／10 題答對（90 分）').isVisible());
      const mistake = area.locator('.sho-exam-mistake');
      assert.equal(await mistake.count(), 1);
      assert.match(await mistake.locator('h5').innerText(), /^第 1 題：/);
      assert.equal(await mistake.locator('p span').nth(0).innerText(), answer(wrongQuestion, [...wrongQuestion.parts].reverse()));
      assert.equal(await mistake.locator('p span').nth(1).innerText(), answer(wrongQuestion));
      assert.ok(await mistake.getByText(wrongQuestion.hint, { exact: true }).isVisible());
      await activate(byButton('再測一回'));
      await activate(byButton('開始測驗'));
      assert.match(await area.locator('.category-count').innerText(), /第 1 題／共 10 題/);
      await activate(back);
      assert.ok(await menu.isVisible());
      assert.ok(await entry.evaluate(node => node === document.activeElement));
      assert.ok(await panel.isHidden());
      await activate(menu.locator('[data-japanese-grammar-entry="sho-sensei-sentence-practice"]'));
      await page.locator('#shoSenseiSentencePracticeView').getByRole('button', { name: '看提示' }).waitFor();
      assert.deepEqual(errors, []);
      console.log(`PASS ${opts.viewport.width}px: recovery, no hints, 10 unique questions, edit, submit, score, corrections, retake and practice route`);
    } finally {
      await browser.close();
    }
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
