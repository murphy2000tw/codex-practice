#!/usr/bin/env node
'use strict';
// Run with Node + Playwright + Chromium; CHROMIUM_PATH optionally overrides executable.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const http=require('node:http');
const {chromium}=require('playwright');
const D=require('../japaneseVerbDictionary.json');
const E=require('../japaneseVerbConjugation.js');
const root=path.resolve(__dirname,'..');
const MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.png':'image/png','.webmanifest':'application/manifest+json'};
const server=http.createServer((req,res)=>{
  try{
    const url=new URL(req.url,'http://localhost');
    let file=path.resolve(root,'.'+decodeURIComponent(url.pathname));
    if(file!==root&&!file.startsWith(root+path.sep))throw Error('invalid path');
    if(fs.statSync(file).isDirectory())file=path.join(file,'index.html');
    const data=fs.readFileSync(file);
    res.writeHead(200,{'Content-Type':MIME[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(data);
  }catch(e){res.writeHead(404);res.end('not found');}
});
const view='#japaneseVerbPracticeView';
const visible=async loc=>{await loc.waitFor({state:'visible'});assert(await loc.isVisible());};
function entryByWord(word){const e=D.entries.find(x=>x.word===word);assert(e,word);return e;}
const expectedForm={
  'ます形':'masu','ません形':'masen','ました形':'mashita','ませんでした形':'masenDeshita',
  'ない形':'nai','なかった形':'nakatta','て形':'te','た形':'ta','ば形':'conditionalBa','たら形':'conditionalTara'
};
async function currentAnswer(page){
  const word=await page.locator(view+' .verb-word').innerText();
  const prompt=await page.locator(view+' .verb-question-heading').innerText();
  const label=prompt.replace(/^請(?:選出|輸入)正確的/,'');
  return E.conjugate(entryByWord(word),expectedForm[label]);
}
async function openPractice(page){
  await page.locator('[data-japanese-entry="grammar"]').click();
  await visible(page.locator('[data-japanese-grammar-entry="verb-practice"]'));
  await page.locator('[data-japanese-grammar-entry="verb-practice"]').click();
  await visible(page.locator(view));
}
async function setOnly(page,name,value){
  const field=page.locator(view+' fieldset').filter({has:page.locator('input[name="'+name+'"]')});
  await field.getByRole('button',{name:'清除',exact:true}).click();
  if(value)await field.locator('input[value="'+value+'"]').check();
}
async function assertNoOverflow(page){
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'horizontal overflow');
}
(async()=>{
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const base='http://127.0.0.1:'+server.address().port;
  const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||(fs.existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined),args:['--no-sandbox']});
  const errors=[];
  try{
    const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});
    page.on('pageerror',e=>errors.push(e.message));
    let fail=true,requests=0;
    await page.route('**/japaneseVerbDictionary.json*',route=>{
      requests++;
      if(fail){fail=false;return route.fulfill({status:503,body:'unavailable'});}
      return route.continue();
    });
    await page.goto(base+'/japanese/');
    await visible(page.locator('[data-japanese-entry="grammar"]'));
    assert.equal(requests,0,'dictionary unexpectedly fetched on home');
    await openPractice(page);
    await visible(page.getByText('目前無法載入動詞資料，請確認網路連線後再試。'));
    await page.getByRole('button',{name:'重新載入'}).click();
    await visible(page.getByText(/符合 596 個動詞／5,960 個題目組合/));
    assert.equal(requests,2);
    await assertNoOverflow(page);
    if(process.env.JP07_SCREENSHOT_DIR)await page.screenshot({path:path.join(process.env.JP07_SCREENSHOT_DIR,'setup.png'),fullPage:true});
    await setOnly(page,'levels','N5');
    await setOnly(page,'groups','godan');
    await setOnly(page,'forms','te');
    await visible(page.getByText(/符合 67 個動詞／67 個題目組合/));
    await setOnly(page,'forms',null);
    assert(await page.getByRole('button',{name:'開始練習',exact:true}).isDisabled());
    await visible(page.getByText('沒有符合條件的題目，請調整篩選。'));
    await setOnly(page,'forms','te');
    await page.locator('#verb-practice-count').selectOption('5');
    await page.getByRole('button',{name:'開始練習',exact:true}).click();
    await visible(page.locator(view+' .verb-question-card'));
    const seen=new Set();
    for(let i=0;i<5;i++){
      const word=await page.locator(view+' .verb-word').innerText();
      assert(!seen.has(word));seen.add(word);
      assert(entryByWord(word).levels.includes('N5'));assert.equal(entryByWord(word).group,'godan');
      const answer=await currentAnswer(page);
      const choices=page.locator(view+' .quiz-option');
      assert.equal(await choices.count(),4);
      assert.equal(await page.locator(view+' .is-correct').count(),0);
      const texts=await choices.allTextContents();
      assert.equal(texts.filter(x=>x===answer.word).length,1);
      const choice=i===0?texts.find(x=>x!==answer.word):answer.word;
      await choices.nth(texts.indexOf(choice)).click();
      await visible(page.locator(view+' .verb-feedback'));
      assert.equal(await page.locator(view+' .quiz-option.is-correct').innerText(),answer.word);
      assert.equal(await page.locator(view+' .quiz-option:disabled').count(),4);
      if(i===0){
        assert.equal(await page.locator(view+' .quiz-option.is-wrong').count(),1);
        if(process.env.JP07_SCREENSHOT_DIR)await page.screenshot({path:path.join(process.env.JP07_SCREENSHOT_DIR,'feedback.png'),fullPage:true});
      }
      await page.getByRole('button',{name:i===4?'查看結果':'下一題',exact:true}).click();
    }
    await visible(page.getByText('本回練習完成'));
    assert.equal(await page.locator(view+' .verb-result-score').innerText(),'80%');
    assert.equal(await page.locator(view+' .verb-mistake').count(),1);
    if(process.env.JP07_SCREENSHOT_DIR)await page.screenshot({path:path.join(process.env.JP07_SCREENSHOT_DIR,'result.png'),fullPage:true});
    await assertNoOverflow(page);
    await page.getByRole('button',{name:'再練一回'}).click();
    await visible(page.locator(view+' .verb-question-card'));
    page.once('dialog',d=>d.dismiss());
    await page.getByRole('button',{name:'返回練習設定'}).click();
    await visible(page.locator(view+' .verb-question-card'));
    page.once('dialog',d=>d.accept());
    await page.getByRole('button',{name:'返回練習設定'}).click();
    await visible(page.getByRole('button',{name:'開始練習',exact:true}));
    assert(await page.locator('input[name="levels"][value="N5"]').isChecked());
    await page.locator('input[name="verb-mode"][value="input"]').check();
    await page.getByRole('button',{name:'開始練習',exact:true}).click();
    for(let i=0;i<5;i++){
      const answer=await currentAnswer(page);
      const input=page.locator('#verb-practice-answer');
      if(i===0){
        await page.getByRole('button',{name:'確認答案'}).click();
        await visible(page.getByText('請先輸入答案。'));
        assert.equal(await page.locator(view+' .verb-feedback').count(),0);
        if(process.env.JP07_SCREENSHOT_DIR)await page.screenshot({path:path.join(process.env.JP07_SCREENSHOT_DIR,'input.png'),fullPage:true});
      }
      await input.fill(answer.kana);
      await page.getByRole('button',{name:'確認答案'}).click();
      await visible(page.getByText('✓ 答對了！'));
      await page.getByRole('button',{name:i===4?'查看結果':'下一題',exact:true}).click();
    }
    assert.equal(await page.locator(view+' .verb-result-score').innerText(),'100%');
    await page.locator('[data-verb-practice-back]').click();
    await visible(page.locator('#japaneseGrammarMenuView'));
    assert.equal(await page.locator(view).isVisible(),false);
    assert.equal(await page.locator('[data-japanese-grammar-entry="verb-practice"]').evaluate(e=>e===document.activeElement),true);
    // Other flows still navigate, and the new view cannot leak into vocabulary.
    await page.locator('[data-japanese-grammar-entry="practice"]').click();
    await visible(page.locator('#japaneseVocabularyStudyView'));
    await page.locator('#backToVocabularyMenuFromPractice').click();
    await visible(page.locator('#japaneseGrammarMenuView'));
    await page.locator('[data-japanese-back-home]').first().click();
    await visible(page.locator('#japaneseHomeContent'));
    await page.locator('[data-japanese-entry="vocabulary"]').click();
    await visible(page.locator('#japaneseVocabularyMenuView'));
    assert.equal(await page.locator(view).isVisible(),false);
    await page.locator('[data-japanese-vocabulary-entry="practice"]').click();
    await visible(page.locator('#wordSearch'));
    await page.locator('#wordSearch').fill('友達');
    assert.equal(await page.locator('#wordSearch').inputValue(),'友達');
    await page.locator('#backToVocabularyMenuFromPractice').click();
    await page.locator('[data-japanese-back-home]').first().click();
    await visible(page.locator('#japaneseHomeContent'));
    await openPractice(page);
    assert.equal(requests,2,'validated dictionary should be cached for this page lifetime');
    // Home navigation from an active round requires explicit confirmation.
    await page.getByRole('button',{name:'開始練習',exact:true}).click();
    page.once('dialog',d=>d.dismiss());
    await page.locator('[data-japanese-back-home]').first().click();
    await visible(page.locator(view+' .verb-question-card'));
    page.once('dialog',d=>d.accept());
    await page.locator('[data-japanese-back-home]').first().click();
    await visible(page.locator('#japaneseHomeContent'));
    await page.close();

    // Narrow and desktop layouts.
    for(const width of [320,1280]){
      const p=await browser.newPage({viewport:{width,height:900}});
      p.on('pageerror',e=>errors.push(e.message));
      await p.goto(base+'/japanese/');
      await openPractice(p);
      await visible(p.getByRole('button',{name:'開始練習',exact:true}));
      await assertNoOverflow(p);
      await p.getByRole('button',{name:'開始練習',exact:true}).click();
      await visible(p.locator(view+' .verb-question-card'));
      await assertNoOverflow(p);
      await p.close();
    }
    assert.deepEqual(errors,[]);
    console.log('JP-07 PASS: real Chromium UI, 390px mobile, 320px narrow, desktop, both modes, load/retry, filters, results, navigation & regression');
  }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
