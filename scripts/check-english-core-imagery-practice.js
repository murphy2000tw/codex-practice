"use strict";
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const dir=path.resolve(__dirname,"../english/core-imagery");
const read=name=>fs.readFileSync(path.join(dir,name),"utf8");
const lessons=require(path.join(dir,"flashcardData.js"));
const data=require(path.join(dir,"practiceData.js"));
const art=require(path.join(dir,"flashcardArt.js"));
const engine=require(path.join(dir,"practiceEngine.js"));
const page=require(path.join(dir,"practicePage.js"));
const decode=s=>s.replace(/<br\s*\/?\s*>/gi,"").replace(/&(?:#x([0-9a-f]+)|#(\d+)|([a-z]+));/gi,(_,hex,dec,word)=>hex?String.fromCodePoint(parseInt(hex,16)):dec?String.fromCodePoint(Number(dec)):({amp:"&",lt:"<",gt:">",quot:'"',apos:"'"}[word]??_));
const expected={"image-to-phrase":10,"phrase-to-image":10,cloze:10,compare:5,context:10,"listen-to-image":10,reorder:10};
function rng(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}
const ids=new Set(),totals=Object.fromEntries(Object.keys(expected).map(x=>[x,0]));
let sourceChecks=0,authored=0,randomRuns=0;
const html=read("practice.html");
assert.match(read("index.html"),/href="practice.html"/);
assert.match(read("index.html"),/03<\/span>\s*<h2[^>]+>單課練習/);
assert.match(html,/id="practiceReorder"[^>]*hidden/);
assert.match(html,/id="practiceListening"[^>]*hidden/);
assert.match(html,/id="practiceTranscript"[^>]*hidden/);
assert.ok(!/localStorage|EnglishReview|englishLearningProgress/.test(read("practicePage.js")));
for(const script of ["../listeningPlaybackDelay.js","coreImagerySpeech.js","flashcardData.js","flashcardArt.js","practiceData.js","practiceEngine.js","practicePage.js"])assert.ok(html.includes(`src="${script}?v=${["practiceEngine.js","practicePage.js"].includes(script)?"1.1":"1.0"}"`));
for(let i=0;i<26;i++){
  const lesson=lessons[i],d=data[i];
  assert.equal(lesson.lesson,i+1);assert.equal(d.lesson,i+1);
  const source=read(lesson.page);
  assert.ok(source.includes(`href="practice.html?lesson=${String(i+1).padStart(2,"0")}"`));
  const original=[...source.matchAll(/<article class="imagery-example" data-example-id="([^"]+)">([\s\S]*?)<\/article>/g)].map(([,id,c])=>[
    id,{sentence:decode(c.match(/<p class="imagery-sentence" lang="en">([\s\S]*?)<\/p>/)[1]),translation:decode(c.match(/<p class="imagery-translation">([\s\S]*?)<\/p>/)[1])}
  ]);
  const byId=new Map(original);
  for(const q of [...d.context,...d.reorder]){
    assert.equal(q.sentence,byId.get(q.source).sentence,q.id);
    assert.equal(q.translation,byId.get(q.source).translation,q.id);
  }
  for(const entry of d.cloze){
    if(entry.source==="new"){authored++;continue;}
    const found=source.match(new RegExp(`data-answer-id="${entry.source}"><p>\\d+\\. ([^　]+)　`));
    assert.ok(found,entry.id);assert.equal(entry.answer,decode(found[1]),entry.id);sourceChecks++;
  }
  authored+=d.compare.length;
  const bank=engine.createBank(lesson,d);
  assert.equal(bank.length,65);
  for(const [kind,n] of Object.entries(expected)){
    assert.equal(engine.typeCount(bank,kind),n);
    totals[kind]+=n;
  }
  for(const q of bank){assert.ok(!ids.has(q.id));ids.add(q.id);assert.equal(q.lesson,i+1);}
  // Every item is rendered and evaluated at least once, including all image
  // alternatives and repeated-word ordering cases.
  const all=engine.createRound(lesson,d,"mixed","all",rng(100+i));
  assert.equal(all.length,65);assert.equal(new Set(all.map(q=>q.id)).size,65);
  for(const q of all){
    assert.ok(q.prompt&&q.explanation&&q.answerLabel);
    if(q.kind==="reorder"){
      assert.ok(q.tokens.length>=4);assert.equal(new Set(q.tokens.map(t=>t.id)).size,q.tokens.length);
      assert.notEqual(q.tokens.map(t=>t.text).join(" "),q.answer);
      const correct=q.tokens.slice().sort((a,b)=>Number(a.id.slice(1))-Number(b.id.slice(1))).map(t=>t.id);
      assert.equal(engine.evaluate(q,correct).correct,true);
      assert.equal(engine.evaluate(q,correct.slice(0,-1)),null);
      assert.equal(engine.evaluate(q,correct.map(()=>correct[0])),null);
      const wrong=correct.slice();const j=wrong.findIndex(id=>q.tokens.find(t=>t.id===id).text!==q.tokens.find(t=>t.id===wrong[0]).text);
      [wrong[0],wrong[j]]=[wrong[j],wrong[0]];assert.equal(engine.evaluate(q,wrong).correct,false);
    }else{
      assert.ok(q.choices.length>=2&&q.choices.length<=4);
      assert.equal(new Set(q.choices.map(c=>c.id)).size,q.choices.length);
      assert.equal(new Set(q.choices.map(c=>c.label)).size,q.choices.length);
      assert.equal(q.choices.filter(c=>c.id===q.answer).length,1);
      assert.equal(engine.evaluate(q,q.answer).correct,true);
      assert.equal(engine.evaluate(q,q.choices.find(c=>c.id!==q.answer).id).correct,false);
      assert.equal(engine.evaluate(q,"invalid-id"),null);
    }
    if(q.art)assert.ok(art.render(q.art.layout).startsWith("<svg"));
    for(const c of q.choices||[])if(c.art)assert.ok(art.render(c.art.layout).startsWith("<svg"));
    if(q.kind==="listen-to-image")assert.ok(q.audio&&!q.prompt.includes(q.audio)&&!q.secondary&&!q.hint&&q.choices.every(c=>c.art));
    if(engine.visualKinds.includes(q.kind)){
      const target=lesson.cards.find(c=>c.id===q.source);assert.ok(target);
      const pool=engine.visualPool(lesson,target).map(c=>c.id);
      assert.ok(q.choices.filter(c=>c.id!==q.answer).every(c=>pool.includes(c.id)));
    }
  }
  for(let seed=1;seed<=100;seed++){
    const round=engine.createRound(lesson,d,"mixed",10,rng(seed*100+i));
    assert.equal(round.length,10);assert.equal(new Set(round.map(q=>q.id)).size,10);
    assert.equal(new Set(round.map(q=>q.kind)).size,7);
    assert.ok(round.every(q=>q.lesson===lesson.lesson));
    for(const q of round)if(q.choices)assert.equal(new Set(q.choices.map(c=>c.label)).size,q.choices.length);
    randomRuns++;
  }
  for(const kind of Object.keys(expected)){
    const round=engine.createRound(lesson,d,kind,5,rng(i+11));
    assert.equal(round.length,5);assert.ok(round.every(q=>q.kind===kind&&q.lesson===lesson.lesson));
  }
}
assert.equal(ids.size,1690);assert.equal(sourceChecks,156);assert.equal(authored,234);
assert.equal(randomRuns,2600);
assert.deepEqual(engine.summary([{correct:true},{correct:false},{correct:true}]),{total:3,correct:2,wrong:1,accuracy:67});
assert.deepEqual(engine.summary([]),{total:0,correct:0,wrong:0,accuracy:0});

class Node{
  constructor(tag="div"){
    this.tagName=tag;this.children=[];this.events={};this.attrs={};this.hidden=false;this.disabled=false;this.value="";this.textContent="";this.className="";this.innerHTML="";
    this.classList={add:x=>{if(!this.className.split(" ").includes(x))this.className=(this.className+" "+x).trim();},
      toggle:(x,on)=>{this.className=this.className.split(" ").filter(k=>k!==x).join(" ");if(on)this.classList.add(x);}};
  }
  appendChild(n){this.children.push(n);return n;}
  replaceChildren(...n){this.children=n;}
  addEventListener(k,fn){(this.events[k]??=[]).push(fn);}
  dispatch(k){for(const fn of this.events[k]??[])fn({target:this});}
  click(){if(!this.disabled)this.dispatch("click");}
  setAttribute(k,v){this.attrs[k]=String(v);}
  getAttribute(k){return this.attrs[k]??null;}
  removeAttribute(k){delete this.attrs[k];}
  focus(){this.focused=true;}
}
function env(lessonArg="08"){
  const nodes=Object.fromEntries([...html.matchAll(/id="([^"]+)"/g)].map(([,id])=>[id,new Node()]));
  const doc={getElementById:id=>nodes[id],createElement:t=>new Node(t)};
  const win={location:{search:"?lesson="+lessonArg,pathname:"/english/core-imagery/practice.html"},history:{replaceState:(_a,_b,url)=>{win.location.search=url.slice(url.indexOf("?"));}},confirm:()=>true};
  let lastDeck,stops=0,played=[];
  const wrapper={...engine,createRound:(l,d,k,n)=>(lastDeck=engine.createRound(l,d,k,n,rng(17)))};
  const speech={stop:()=>{stops++;},play:(value,button,status)=>{played.push(value);status.textContent="準備播放…";}};
  page.init(doc,win,lessons,data,wrapper,art,speech);
  return {nodes,win,deck:()=>lastDeck,stops:()=>stops,played};
}
function setKind(e,kind,size="5"){
  e.nodes.practiceKind.value=kind;e.nodes.practiceKind.dispatch("change");e.nodes.practiceSize.value=size;
  e.nodes.practiceStart.click();
  assert.equal(e.nodes.practiceReady.hidden,true);
  assert.equal(e.nodes.practiceRunning.hidden,false);
}
function choose(e,id){
  const button=e.nodes.practiceChoices.children.find(n=>n.getAttribute("data-choice-id")===id);
  assert.ok(button,"choice missing");button.click();return button;
}
{
  const e=env(),n=e.nodes;
  assert.equal(n.practiceApp.hidden,false);assert.equal(n.practiceError.hidden,true);
  assert.equal(n.practiceLesson.children.length,26);assert.equal(n.practiceLesson.value,"8");
  assert.equal(n.practiceKind.children.length,8);assert.match(n.practiceBankInfo.textContent,/65/);
  assert.equal(n.practiceLessonLink.href,"08-over.html");
  setKind(e,"image-to-phrase");
  const q=e.deck()[0];
  assert.ok(n.practiceArt.innerHTML.startsWith("<svg")&&!n.practiceArt.hidden);
  assert.equal(n.practiceNext.disabled,true);
  const bad=q.choices.find(c=>c.id!==q.answer);
  const selected=choose(e,bad.id);
  assert.ok(selected.className.includes("imagery-choice-wrong"));
  assert.ok(n.practiceChoices.children.find(x=>x.getAttribute("data-choice-id")===q.answer).className.includes("imagery-choice-correct"));
  assert.equal(n.practiceFeedback.hidden,false);
  assert.equal(n.practiceNext.disabled,false);
  selected.dispatch("click"); // locked even if a DOM event is dispatched again
  n.practiceNext.click();
  assert.match(n.practiceCounter.textContent,/2 \/ 5/);
  assert.equal(n.practiceFeedback.hidden,true);
  n.practiceQuit.click();assert.equal(n.practiceReady.hidden,false);
}
{
  for(const kind of ["phrase-to-image","cloze","compare","context"]){
    const e=env("17"),n=e.nodes;
    setKind(e,kind);
    const q=e.deck()[0];
    if(kind==="phrase-to-image"){
      assert.equal(n.practiceSecondary.textContent,q.secondary);
      assert.equal(n.practiceChoices.children.length,4);
      assert.ok(n.practiceChoices.children.every(b=>b.children.some(c=>c.innerHTML.startsWith("<svg"))));
    }
    choose(e,q.answer);assert.ok(n.practiceFeedback.className.includes("is-correct"));
    n.practiceQuit.click();
    assert.equal(n.practiceResult.hidden,true);
  }
}
{
  const e=env("23"),n=e.nodes;setKind(e,"listen-to-image");
  const q=e.deck()[0];
  assert.equal(n.practiceListening.hidden,false);
  assert.equal(n.practiceTranscript.hidden,true);assert.equal(n.practiceTranscript.textContent,"");
  n.practicePlay.click();assert.equal(e.played[0],q.audio);
  n.practiceListenHelp.click();assert.equal(n.practiceTranscript.hidden,false);assert.equal(n.practiceTranscript.textContent,q.audio);
  choose(e,q.answer);assert.equal(n.practiceListenHelp.hidden,true);
  const stopped=e.stops();n.practiceNext.click();assert.ok(e.stops()>stopped);
  assert.equal(n.practiceTranscript.hidden,true);assert.equal(n.practiceTranscript.textContent,"");
  for(let i=1;i<5;i++){choose(e,e.deck()[i].answer);n.practiceNext.click();}
  assert.equal(n.practiceResult.hidden,false);assert.match(n.practiceSummary.textContent,/5 \/ 5.*100%/);
  assert.match(n.practiceHelpSummary.textContent,/1 題/);assert.equal(n.practiceHelpSummary.hidden,false);
  assert.equal(n.practiceResultLesson.href,"23-run.html");
  n.practiceRetry.click();assert.equal(n.practiceRunning.hidden,false);assert.equal(n.practiceResult.hidden,true);
}
{
  const e=env("26"),n=e.nodes;setKind(e,"reorder");
  const q=e.deck()[0];assert.equal(n.practiceReorder.hidden,false);
  assert.equal(n.practiceChoices.hidden,true);assert.equal(n.practiceSubmit.disabled,true);
  n.practiceTokens.children[0].click();assert.equal(n.practiceUndo.disabled,false);n.practiceUndo.click();assert.equal(n.practiceUndo.disabled,true);
  n.practiceTokens.children[0].click();n.practiceClear.click();assert.equal(n.practiceUndo.disabled,true);
  const original=q.tokens.slice().sort((a,b)=>Number(a.id.slice(1))-Number(b.id.slice(1))).map(t=>t.id);
  for(const id of original){n.practiceTokens.children[q.tokens.findIndex(t=>t.id===id)].click();}
  assert.equal(n.practiceSubmit.disabled,false);n.practiceSubmit.click();
  assert.ok(n.practiceFeedback.className.includes("is-correct"));assert.equal(n.practiceSubmit.disabled,true);
  n.practiceNext.click();assert.equal(n.practiceSubmit.disabled,true);
}
{
  const e=env("bad"),n=e.nodes;assert.equal(n.practiceLesson.value,"1");
  n.practiceLesson.value="12";n.practiceLesson.dispatch("change");assert.match(e.win.location.search,/lesson=12/);
  n.practiceKind.value="mixed";n.practiceKind.dispatch("change");n.practiceSize.value="10";n.practiceStart.click();
  for(let i=0;i<10;i++){
    const q=e.deck()[i];
    if(q.kind==="reorder"){
      const order=q.tokens.slice().sort((a,b)=>Number(a.id.slice(1))-Number(b.id.slice(1)));
      for(const token of order)n.practiceTokens.children[q.tokens.findIndex(t=>t.id===token.id)].click();
      n.practiceSubmit.click();
    }else choose(e,i===0?q.choices.find(c=>c.id!==q.answer).id:q.answer);
    n.practiceNext.click();
  }
  assert.equal(n.practiceResult.hidden,false);
  assert.equal(n.practiceTypeScores.children.length,7);
  assert.ok(n.practiceReview.children.length>=1);
  n.practiceBack.click();assert.equal(n.practiceReady.hidden,false);assert.equal(n.practiceResult.hidden,true);
}
console.log("PASS: 26 × 65 questions, 1,690 stable unique IDs, all 7 types, 156 source answers + 234 authored questions, 2,600 balanced no-repeat randomized rounds; DOM simulation for choices, listening fallback, reorder, scoring, retry and quit.");
