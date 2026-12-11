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

const cross=require(path.join(dir,"crossPracticeData.js"));
const html=read("cross-practice.html"),all=lessons.map(l=>l.lesson);
assert.match(read("index.html"),/href="cross-practice.html"/);
assert.equal(cross.length,26);
assert.equal(new Set(cross.map(x=>x.id)).size,26);
for(const q of cross){assert.ok(q.requires.length>=2&&q.requires.every(i=>all.includes(i)));assert.equal(new Set(q.options).size,3);assert.ok(q.options.includes(q.answer));}
assert.equal(engine.crossBank(lessons,data,all,cross).length,1716);
assert.equal(engine.crossBank(lessons,data,[1],cross).length,0);
let rounds=0;
for(const ids of [all,all.slice(0,12),all.slice(12),[1,2],[8,10,13,18]]){
  const bank=engine.crossBank(lessons,data,ids,cross);
  assert.equal(bank.length,ids.length*65+cross.filter(x=>x.requires.every(n=>ids.includes(n))).length);
  for(let i=0;i<100;i++){
    const r=engine.createCrossRound(lessons,data,ids,cross,"mixed",30);
    assert.equal(r.length,30);assert.equal(new Set(r.map(x=>x.id)).size,30);
    assert.equal(new Set(r.map(x=>x.lesson)).size,ids.length);
    assert.equal(new Set(r.map(x=>x.kind)).size,7);
    for(const q of r){assert.ok(q.crossLessons.every(x=>ids.includes(x)));assert.ok(q.crossLessons.includes(q.lesson));}
    const short=engine.createCrossRound(lessons,data,ids,cross,"mixed",10);
    assert.equal(new Set(short.map(q=>q.lesson)).size,Math.min(10,ids.length));
    assert.equal(new Set(short.map(q=>q.kind)).size,7);rounds++;
  }
  for(const type of engine.TYPES){
    const r=engine.createCrossRound(lessons,data,ids,cross,type.id,50);
    assert.equal(r.length,Math.min(50,bank.filter(q=>q.kind===type.id).length));
    assert.ok(r.every(q=>q.kind===type.id&&ids.includes(q.lesson)));
  }
}
for(const q of engine.createCrossRound(lessons,data,all,cross,"compare","all")){
 assert.ok(engine.evaluate(q,q.answer).correct);
}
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

const nodes=Object.fromEntries([...html.matchAll(/id="([^"]+)"/g)].map(([,id])=>[id,new Node()]));
const doc={getElementById:id=>nodes[id],createElement:t=>new Node(t)};
const win={location:{search:"",pathname:"/english/core-imagery/cross-practice.html"},confirm:()=>true};
let deck;const wrapper={...engine,createCrossRound:(...args)=>(deck=engine.createCrossRound(...args))};
const speech={stop(){},play(){}};
page.init(doc,win,lessons,data,wrapper,art,speech,cross);
const n=nodes;
assert.equal(n.practiceError.hidden,true);assert.equal(n.practiceLesson.value,"all");assert.equal(n.crossLessonChecks.children.length,26);
assert.match(n.practiceBankInfo.textContent,/1716/);
n.practiceLesson.value="custom";n.practiceLesson.dispatch("change");
n.crossClearAll.click();assert.equal(n.practiceStart.disabled,true);
const checks=n.crossLessonChecks.children.map(x=>x.children[0]);checks[0].checked=true;checks[0].dispatch("change");assert.equal(n.practiceStart.disabled,true);
checks[1].checked=true;checks[1].dispatch("change");assert.equal(n.practiceStart.disabled,false);
n.practiceKind.value="cloze";n.practiceKind.dispatch("change");n.practiceSize.value="10";n.practiceStart.click();
assert.ok(deck.every(q=>[1,2].includes(q.lesson)));
assert.equal(n.practiceRunning.hidden,false);assert.match(n.practiceCounter.textContent,/跨課綜合/);
for(let i=0;i<deck.length;i++){
 const q=deck[i],button=n.practiceChoices.children.find(c=>c.getAttribute("data-choice-id")===q.answer);button.click();
 assert.ok(n.practiceFeedback.children.some(c=>c.textContent.startsWith("相關課程：")));
 n.practiceNext.click();
}
assert.match(n.practiceSummary.textContent,/10 \/ 10.*100%/);assert.equal(n.crossLessonScores.children.length,2);
n.practiceBack.click();assert.equal(n.practiceReady.hidden,false);
console.log("PASS: 1,716 total questions, 26 authored cross contrasts, 500 balanced cross rounds, scope validation, result breakdown and UI simulation");
