#!/usr/bin/env node
'use strict';
// Dependency-free DOM contract simulation, not a browser rendering test.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const D=require('../japaneseVerbDictionary.json');
const E=require('../japaneseVerbConjugation.js');
const P=require('../japaneseVerbPractice.js');
const H=require('../japanese/verbPracticeHistory.js');
const historyData=new Map();
const history=H.create(()=>({getItem:k=>historyData.get(k)??null,setItem:(k,v)=>historyData.set(k,v)}));
const mistakes=[];
const root=path.resolve(__dirname,'..');
let focused=null;
class Node{
  constructor(tag,cls=''){
    this.tagName=tag.toUpperCase();this.className=cls;this.children=[];this.events={};this.attributes={};
    this.dataset={};this._text='';this.disabled=false;this.checked=false;this.value='';
    this.classList={add:(x)=>{this.className+=' '+x;}};
  }
  get textContent(){return this._text+this.children.map(x=>x.textContent).join('');}
  set textContent(s){this._text=String(s);this.children=[];}
  setAttribute(k,v){this.attributes[k]=String(v);}
  append(...nodes){this.children.push(...nodes);}
  replaceChildren(...nodes){this._text='';this.children=nodes;}
  addEventListener(t,f){(this.events[t]??=[]).push(f);}
  emit(t,event={}){for(const f of this.events[t]||[])f({preventDefault(){},...event});}
  click(){if(!this.disabled)this.emit('click');}
  focus(){focused=this;}
  scrollIntoView(){}
  querySelector(selector){
    if(selector==='h2')return find(this,n=>n.tagName==='H2');
    if(selector==='[data-verb-practice-content]')return find(this,n=>n.attributes['data-verb-practice-content']!==undefined);
    return null;
  }
}
function all(n,p){return [...(p(n)?[n]:[]),...n.children.flatMap(c=>all(c,p))];}
function find(n,p){return all(n,p)[0]||null;}
const cls=(n,k)=>n.className.split(/\s+/).includes(k);
const byClass=(n,k)=>find(n,x=>cls(x,k));
const btn=(n,label)=>find(n,x=>x.tagName==='BUTTON'&&x.textContent===label);
const input=(n,name,value)=>find(n,x=>x.tagName==='INPUT'&&x.name===name&&x.value===value);
const field=(n,name)=>find(n,x=>x.tagName==='FIELDSET'&&Boolean(find(x,y=>y.name===name)));
const view=new Node('section');const heading=new Node('h2');const host=new Node('div');
host.setAttribute('data-verb-practice-content','');view.append(heading,host);
let confirm=true,loads=0,fetcher=async()=>({ok:++loads>1,status:503,json:async()=>D});
const ctx={window:{JapaneseVerbPractice:P,JapaneseVerbPracticeHistory:history,recordJapaneseMistake:r=>mistakes.push(r),isJapaneseMistakeBookPersistent:()=>true,confirm:()=>confirm,location:{reload(){}}},document:{createElement:t=>new Node(t)},fetch:(...args)=>fetcher(...args),AbortController,setTimeout,console};
vm.createContext(ctx);vm.runInContext(fs.readFileSync(path.join(root,'japanese/verbPractice.js'),'utf8'),ctx);
const page=ctx.window.createJapaneseVerbPracticePage(view);
const tick=()=>new Promise(r=>setImmediate(r));
function chooseOnly(name,value){
  btn(field(host,name),'清除').click();
  if(value){const c=input(host,name,value);c.checked=true;c.emit('change');}
}
function setCount(n){const c=find(host,x=>x.id==='verb-practice-count');c.value=String(n);c.emit('change');}
function answer(){
  const word=byClass(host,'verb-word').textContent;
  const h=byClass(host,'verb-question-heading').textContent;
  const e=D.entries.find(x=>x.word===word);const label=h.replace(/^請(?:選出|輸入)正確的/,'');
  const f=E.FORMS.find(x=>x.label===label);
  return {e,result:E.conjugate(e,f.id)};
}
(async()=>{
  await page.open();
  assert(host.textContent.includes('目前無法載入動詞資料'));
  btn(host,'重新載入').click();await tick();
  assert(host.textContent.includes('596 個動詞／5,960 個題目組合'));
  chooseOnly('levels','N5');chooseOnly('groups','godan');chooseOnly('forms','te');
  assert(host.textContent.includes('67 個動詞／67 個題目組合'));
  chooseOnly('forms',null);
  assert(btn(host,'開始練習').disabled);
  chooseOnly('forms','te');setCount(5);
  btn(host,'開始練習').click();assert(page.hasActiveRound());
  const seen=new Set();
  for(let i=0;i<5;i++){
    const {e,result}=answer();assert(!seen.has(e.id));seen.add(e.id);
    assert(e.levels.includes('N5'));assert.equal(e.group,'godan');
    const choices=all(host,x=>cls(x,'quiz-option'));
    assert.equal(choices.length,4);
    assert.equal(choices.filter(x=>x.textContent===result.word).length,1);
    assert(!choices.some(x=>cls(x,'is-correct')));
    (i===0?choices.find(x=>x.textContent!==result.word):choices.find(x=>x.textContent===result.word)).click();
    const locked=all(host,x=>cls(x,'quiz-option'));
    assert(locked.every(x=>x.disabled));
    assert.equal(locked.find(x=>cls(x,'is-correct')).textContent,result.word);
    assert.equal(all(host,x=>cls(x,'is-wrong')).length,i===0?1:0);
    assert(host.textContent.includes(i===0?'答錯了':'答對了'));
    assert.equal(focused.textContent,i===4?'查看結果':'下一題');
    btn(host,i===4?'查看結果':'下一題').click();
  }
  assert(!page.hasActiveRound());assert.equal(byClass(host,'verb-result-score').textContent,'80%');
  assert.equal(all(host,x=>cls(x,'verb-mistake')).length,1);
  assert.equal(mistakes.length,1);assert.equal(mistakes[0].questionType,'verbConjugation');
  assert.equal(history.read().length,1);assert.equal(history.read()[0].accuracy,80);
  btn(host,'再練一回').click();assert(page.hasActiveRound());
  confirm=false;btn(host,'返回練習設定').click();assert(page.hasActiveRound());
  confirm=true;btn(host,'返回練習設定').click();assert(!page.hasActiveRound());
  assert(input(host,'levels','N5').checked);
  const radio=input(host,'verb-mode','input');radio.checked=true;radio.emit('change');
  btn(host,'開始練習').click();
  for(let i=0;i<5;i++){
    const {result}=answer();
    const form=byClass(host,'verb-input-form'),inp=find(form,x=>x.id==='verb-practice-answer');
    if(i===0){
      form.emit('submit');assert(host.textContent.includes('請先輸入答案'));
      inp.value=result.kana;inp.emit('compositionstart');form.emit('submit');assert(!byClass(host,'verb-feedback'));
      inp.emit('compositionend');
    }
    inp.value=result.kana;form.emit('submit');
    assert(host.textContent.includes('答對了'));
    assert(find(host,x=>x.id==='verb-practice-answer').disabled);
    btn(host,i===4?'查看結果':'下一題').click();
  }
  assert.equal(byClass(host,'verb-result-score').textContent,'100%');
  assert.equal(history.read().length,2);assert.equal(history.read().filter(r=>r.accuracy===100).length,1);assert.equal(mistakes.length,1);
  assert.equal(all(host,x=>cls(x,'verb-mistake')).length,0);
  page.stop();assert.equal(host.children.length,0);
  await page.open();assert(btn(host,'開始練習'));assert.equal(loads,2);
  page.stop();
  // Delayed fetch after exit must never revive a hidden round.
  let resolve;fetcher=()=>new Promise(r=>{resolve=r;});
  const other=ctx.window.createJapaneseVerbPracticePage(view);
  const pending=other.open();other.stop();resolve({ok:true,json:async()=>D});await pending;
  assert.equal(host.children.length,0);
  // Static wiring plus execute the actual grammar router in a minimal VM.
  const html=fs.readFileSync(path.join(root,'japanese/index.html'),'utf8');
  const script=fs.readFileSync(path.join(root,'script.js'),'utf8');
  assert.equal((html.match(/data-japanese-grammar-entry="verb-practice"/g)||[]).length,1);
  assert(html.includes('id="japaneseVerbPracticeView"'));assert(html.includes('data-verb-practice-back'));
  assert(html.indexOf('japaneseVerbConjugation.js?v=jp05-1')<html.indexOf('japaneseVerbPractice.js?v=jp06-1'));
  assert(html.indexOf('japaneseVerbPractice.js?v=jp06-1')<html.indexOf('verbPractice.js?v=jp08-1'));
  assert(html.indexOf('verbPractice.js?v=jp08-1')<html.indexOf('script.js?v=4.31'));
  const router=script.slice(script.indexOf('function normalizeJapaneseGrammarView('),script.indexOf('function returnToJapaneseVocabularyMenu('));
  const stub={currentJapaneseView:'grammar',japaneseGrammarView:'menu',japaneseVocabularyMenuView:{},japaneseGrammarMenuView:{},
    japaneseVocabularyStudyView:{},shoSenseiSentencePracticeView:{},shoSenseiSentenceExamView:{},
    shoSenseiSentencePractice:{stop(){}},shoSenseiSentenceExam:{stop(){}},japaneseSentenceCompositionView:{},
    japaneseVerbPracticeView:{},japaneseVerbPracticePage:{stop(){stub.stops++;}},stops:0,
    resetJapaneseSentenceCompositionState(){},quizPanel:{},backToVocabularyMenuFromPracticeButton:{},backToVocabularyStudyButton:{}};
  vm.createContext(stub);vm.runInContext(router,stub);
  stub.renderJapaneseGrammarView('verb-practice');
  assert.equal(stub.japaneseVerbPracticeView.hidden,false);
  assert.equal(stub.japaneseGrammarMenuView.hidden,true);
  assert.equal(stub.japaneseVocabularyStudyView.hidden,true);
  assert.equal(stub.quizPanel.hidden,true);
  stub.renderJapaneseGrammarView('menu');
  assert.equal(stub.japaneseGrammarMenuView.hidden,false);
  assert.equal(stub.japaneseVerbPracticeView.hidden,true);assert.equal(stub.stops,1);
  stub.renderJapaneseGrammarView('practice');
  assert.equal(stub.japaneseVocabularyStudyView.hidden,false);assert.equal(stub.japaneseVerbPracticeView.hidden,true);
  console.log('JP-07 PASS: simulated DOM controller, load/retry/cancel, filters, choice/input, IME guard, score/results, route wiring');
})().catch(e=>{console.error(e);process.exitCode=1;});
