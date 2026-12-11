"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const dir=path.resolve(__dirname,"../english/core-imagery"),read=n=>fs.readFileSync(path.join(dir,n),"utf8");
const lessons=require(path.join(dir,"flashcardData.js")),data=require(path.join(dir,"practiceData.js")),engine=require(path.join(dir,"practiceEngine.js")),art=require(path.join(dir,"flashcardArt.js")),page=require(path.join(dir,"practicePage.js")),cross=require(path.join(dir,"crossPracticeData.js")),store=require(path.join(dir,"coreImageryProgress.js"));
const values=new Map(),ls={getItem:k=>values.get(k)||null,setItem:(k,v)=>values.set(k,v)};
global.localStorage=ls;
const ctx=vm.createContext({window:{localStorage:ls},console});
vm.runInContext(fs.readFileSync(path.join(dir,"../englishReviewStore.js"),"utf8"),ctx);
const review=vm.runInContext("EnglishReview",ctx);
ls.setItem("englishQuizProgress_v1",JSON.stringify({questions:{old:{category:"article",wrongCount:1}}}));
const old=ls.getItem("englishQuizProgress_v1");
for(const l of lessons){assert.equal(store.lessonPage(l.lesson),l.page);assert.match(read(l.page),/lessonFavorites.js/);}
const item=lessons[0].cards[0];
assert.ok(store.toggleFavorite(item));assert.ok(store.isFavorite(item.id));assert.equal(store.listFavorites().length,1);
assert.ok(store.toggleFavorite({...item,meaning:""}));assert.equal(store.listFavorites().length,0);
assert.equal(store.toggleFavorite({...item,id:"bad"}),false);
assert.ok(store.toggleFavorite(item));
assert.equal(store.listFavorites()[0].lesson,1);
const answers=[{lesson:1,kind:"cloze",correct:true},{lesson:2,kind:"compare",correct:false,usedTextHint:false}];
assert.ok(store.recordRound({id:"a",mode:"cross",lessons:[1,2],kind:"mixed",answers}));
assert.ok(store.recordRound({id:"a",mode:"cross",lessons:[1,2],kind:"mixed",answers}));
assert.equal(store.read().sessions,1);assert.equal(store.read().total,2);assert.equal(store.read().lessonStats[2].correct,0);
assert.equal(store.recordRound({id:"invalid",mode:"cross",lessons:[1],answers}),false);
for(let i=0;i<60;i++)assert.ok(store.recordRound({id:"old-"+i,mode:"single",lessons:[1],kind:"cloze",answers:[answers[0]]}));
assert.equal(store.read().history.length,50);assert.equal(store.read().sessions,61);assert.equal(store.read().total,62);
assert.ok(review.record("core-imagery","test","Prompt","Answer","Explain","Image description","Wrong","English audio"));
let wrong=review.listWrong([]).find(x=>x.id==="test");assert.equal(wrong.audio,"English audio");assert.ok(review.markReviewed(wrong));
assert.ok(!review.listWrong([]).some(x=>x.id==="test"));assert.ok(review.record("core-imagery","test","Prompt","Answer"));
assert.equal(review.listWrong([]).find(x=>x.id==="test").wrongCount,2);assert.equal(ls.getItem("englishQuizProgress_v1"),old);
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

function setup(crossMode=false){
 const html=read(crossMode?"cross-practice.html":"practice.html"),nodes=Object.fromEntries([...html.matchAll(/id="([^"]+)"/g)].map(([,id])=>[id,new Node()]));
 const doc={getElementById:id=>nodes[id],createElement:t=>new Node(t)},win={location:{search:"?lesson=01",pathname:"practice.html"},confirm:()=>true};
 let deck;
 const wrap={...engine,createRound:(...args)=>(deck=engine.createRound(...args)),createCrossRound:(...args)=>(deck=engine.createCrossRound(...args))};
 page.init(doc,win,lessons,data,wrap,art,{stop(){},play(){}},cross,store,review);
 return {nodes,deck:()=>deck};
}
for(const crossMode of [false,true]){
 const e=setup(crossMode),n=e.nodes;
 n.practiceKind.value="cloze";n.practiceKind.dispatch("change");n.practiceSize.value=crossMode?"10":"5";
 const before=store.read().sessions;
 n.practiceStart.click();let deck=e.deck();
 n.practiceQuit.click();assert.equal(store.read().sessions,before);
 n.practiceStart.click();deck=e.deck();
 for(let i=0;i<deck.length;i++){
  const q=deck[i],selected=i===0?q.choices.find(c=>c.id!==q.answer).id:q.answer;
  n.practiceChoices.children.find(c=>c.getAttribute("data-choice-id")===selected).click();n.practiceNext.click();
 }
 assert.equal(store.read().sessions,before+1);assert.match(n.practiceSaveStatus.textContent,/已保存/);
 assert.ok(review.listWrong([]).some(r=>r.id===deck[0].id&&r.category==="core-imagery"));
 n.practiceNext.click();assert.equal(store.read().sessions,before+1);
}
const b=store.favoriteButton({createElement:t=>new Node(t)},item);assert.equal(b.getAttribute("aria-pressed"),"true");b.click();assert.equal(b.getAttribute("aria-pressed"),"false");
const setItem=ls.setItem;ls.setItem=()=>{throw Error("quota")};assert.equal(store.toggleFavorite(item),false);assert.equal(store.recordRound({id:"fail",mode:"single",lessons:[1],kind:"cloze",answers:[answers[0]]}),false);ls.setItem=setItem;
assert.equal(ls.getItem("englishQuizProgress_v1"),old);
console.log("PASS: persistent single/cross rounds, idempotence, quit isolation, history cap, lesson/type counts, stable shared favorites, wrong review/reappearance, audio context and quota failure.");
