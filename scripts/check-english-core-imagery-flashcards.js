'use strict';
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");
const dir=path.join(__dirname,"../english/core-imagery");
const read=name=>fs.readFileSync(path.join(dir,name),"utf8");
const lessons=require(path.join(dir,"flashcardData.js"));
const art=require(path.join(dir,"flashcardArt.js"));
const speech=require(path.join(dir,"coreImagerySpeech.js"));
const page=require(path.join(dir,"flashcardPage.js"));
const decode=s=>s.replace(/<br\s*\/?\s*>/gi,"").replace(/&(?:#x([0-9a-f]+)|#(\d+)|([a-z]+));/gi,(_,hex,dec,word)=>hex?String.fromCodePoint(parseInt(hex,16)):dec?String.fromCodePoint(Number(dec)):({amp:"&",lt:"<",gt:">",quot:'"',apos:"'"}[word]??_));
const ids=new Set(),layouts=new Set(),svgs=new Set();
assert.equal(lessons.length,26);
const flashPage=read("flashcards.html");
assert.match(read("index.html"),/href="flashcards.html"/);
assert.match(read("index.html"),/02<\/span>\s*<h2[^>]+>圖像複習卡/);
assert.match(flashPage,/id="flashcardAnswer" hidden/);
for(const script of ["../listeningPlaybackDelay.js","coreImagerySpeech.js","flashcardData.js","flashcardArt.js","flashcardPage.js"])assert.ok(flashPage.includes(`src="${script}?v=${script==="flashcardPage.js"?"1.1":"1.0"}"`));
const sourceExamples=[];
for(const [index,lesson] of lessons.entries()) {
  assert.equal(lesson.lesson,index+1);
  assert.equal(lesson.cards.length,10);
  const html=read(lesson.page);
  assert.ok(html.includes(`href="flashcards.html?lesson=${String(lesson.lesson).padStart(2,"0")}"`));
  assert.ok(html.includes("coreImagerySpeech.js?v=1.0")&&html.includes("../listeningPlaybackDelay.js?v=1.0"));
  assert.ok(!html.includes("{caption}"));
  const match=[...html.matchAll(/<article class="imagery-example" data-example-id="([^"]+)">([\s\S]*?)<\/article>/g)];
  assert.equal(match.length,30);
  const originals=match.map(([,id,content])=>({
    id,
    phrase:decode(content.match(/<p class="imagery-phrase"><strong>([\s\S]*?)<\/strong><\/p>/)[1]),
    sentence:decode(content.match(/<p class="imagery-sentence" lang="en">([\s\S]*?)<\/p>/)[1]),
    translation:decode(content.match(/<p class="imagery-translation">([\s\S]*?)<\/p>/)[1])
  }));
  sourceExamples.push(originals);
  for(const card of lesson.cards) {
    assert.ok(!ids.has(card.id));ids.add(card.id);
    assert.ok(!layouts.has(card.layout));layouts.add(card.layout);
    const orig=originals.find(x=>x.id===card.id);assert.ok(orig,card.id);
    assert.equal(card.phrase,speech.normalizeEnglishPhrase(orig.phrase),card.id);
    assert.equal(card.sentence,orig.sentence,card.id);
    assert.equal(card.translation,orig.translation,card.id);
    assert.ok(card.meaning&&card.alt&&card.alt!==card.meaning,card.id);
    const parsed=art.parse(card.layout);
    assert.ok(parsed.some(x=>x.kind==="glyph") && parsed.length>=2,card.id);
    const svg=art.render(card.layout);
    assert.ok(svg.startsWith("<svg")&&svg.endsWith("</svg>"));
    assert.ok(!svgs.has(svg),card.id);svgs.add(svg);
    assert.ok(!/<(?:image|script|foreignObject|a)\b|https?:\/\/(?!www\.w3\.org\/2000\/svg)/i.test(svg));
    assert.ok(!/<text[^>]*>[A-Za-z]/.test(svg),"front should not disclose English phrase");
  }
  const ordered=page.createDeck(lesson,"ordered");
  assert.deepEqual(ordered,lesson.cards);assert.notEqual(ordered,lesson.cards);
  for(let i=0;i<20;i++) {
    const random=page.createDeck(lesson,"random");
    assert.deepEqual(new Set(random.map(c=>c.id)),new Set(lesson.cards.map(c=>c.id)));
  }
}
assert.equal(ids.size,260);assert.equal(layouts.size,260);assert.equal(svgs.size,260);
assert.equal(page.parseLesson("08",lessons).word,"OVER");
assert.equal(page.parseLesson("bad",lessons).word,"ON");
assert.equal(page.parseLesson("27",lessons).word,"ON");
assert.equal(speech.normalizeEnglishPhrase("run out of milk牛奶用完"),"run out of milk");
assert.equal(speech.normalizeEnglishPhrase("take off（飛機起飛）"),"take off");
assert.equal(speech.normalizeEnglishPhrase("in the box／在盒子裡"),"in the box");

class Node {
  constructor(tagName="div"){this.tagName=tagName;this.children=[];this.events={};this.attrs={};this.textContent="";this.hidden=false;this.disabled=false;this.value="";this.isConnected=true;this.focused=false;}
  appendChild(n){this.children.push(n);n.parentNode=this;return n;}
  insertBefore(n,before){const i=this.children.indexOf(before);if(i<0)return this.appendChild(n);this.children.splice(i,0,n);n.parentNode=this;return n;}
  replaceChildren(...n){this.children=n;n.forEach(x=>x.parentNode=this);}
  addEventListener(k,fn){(this.events[k]??=[]).push(fn);}
  dispatch(k,event={}){for(const fn of this.events[k]??[])fn({target:this,...event});}
  click(){if(!this.disabled)this.dispatch("click");}
  setAttribute(k,v){this.attrs[k]=String(v);}
  getAttribute(k){return this.attrs[k]??null;}
  removeAttribute(k){delete this.attrs[k];}
  closest(){return null;}
  focus(){this.focused=true;}
}
function mockEnvironment({supported=true,location="?lesson=08"}={}) {
  const doc=new Node("document");doc.createElement=t=>new Node(t);
  doc.hidden=false;doc.querySelector=()=>null;
  const win=new Node("window");win.document=doc;win.location={search:location,pathname:"/english/core-imagery/flashcards.html"};
  win.history={replaceState:(_a,_b,url)=>{win.location.search=url.slice(url.indexOf("?"));}};
  let now=0,seq=0;const timers=new Map();
  win.setTimeout=(fn,ms)=>{const id=++seq;timers.set(id,{fn,at:now+ms});return id;};
  win.clearTimeout=id=>timers.delete(id);
  const advance=ms=>{
    const target=now+ms;
    for(;;){
      const next=[...timers].filter(([,t])=>t.at<=target).sort((a,b)=>a[1].at-b[1].at)[0];
      if(!next)break;now=next[1].at;timers.delete(next[0]);next[1].fn();
    }
    now=target;
  };
  const spoken=[];let cancels=0;
  if(supported) {
    win.SpeechSynthesisUtterance=class {constructor(text){this.text=text;}};
    win.speechSynthesis={
      getVoices:()=>[{lang:"zh-TW"},{lang:"en-GB"},{lang:"en-US"}],
      speak:u=>{if(u.volume===0){u.onend?.();return;}spoken.push(u);},
      cancel:()=>{cancels++;}
    };
  }
  const script=fs.readFileSync(path.join(dir,"../listeningPlaybackDelay.js"),"utf8");
  vm.runInNewContext(script,{window:win,document:doc});
  const controller=speech.createController(win,doc,win.EnglishListeningPlayback);
  return {doc,win,controller,spoken,advance,cancels:()=>cancels,timers};
}
{
  // Actual existing iOS scheduler + this controller, with deterministic fake clock.
  const env=mockEnvironment(),{controller,spoken,advance,doc,win}=env;
  const button=new Node("button"),status=new Node("p");
  button.textContent="播放片語";
  assert.ok(controller.play("on the table",button,status));
  assert.equal(button.textContent,"準備播放…");assert.equal(button.disabled,true);
  advance(999);assert.equal(spoken.length,0);
  advance(1);assert.equal(spoken.length,1);assert.equal(button.disabled,false);
  assert.equal(spoken[0].text,"on the table");assert.equal(spoken[0].lang,"en-US");assert.equal(spoken[0].voice.lang,"en-US");
  spoken[0].onstart();assert.equal(status.textContent,"播放中…");
  spoken[0].onend();assert.equal(status.textContent,"播放完成");
  controller.play("first",button,status);advance(500);
  controller.play("second",button,status);advance(500);assert.equal(spoken.length,1);
  advance(500);assert.equal(spoken.length,2);assert.equal(spoken[1].text,"second");
  // No start event means a bounded, retryable error.
  advance(5000);assert.match(status.textContent,/語音未開始/);
  controller.play("pending",button,status);advance(500);
  controller.stop();advance(2000);assert.equal(spoken.length,2);assert.equal(button.disabled,false);
  controller.play("navigation",button,status);
  win.dispatch("pagehide");advance(2000);assert.equal(spoken.length,2);
  controller.play("hidden",button,status);doc.hidden=true;doc.dispatch("visibilitychange");advance(2000);assert.equal(spoken.length,2);
  doc.hidden=false;
  controller.play("error",button,status);advance(1000);spoken.at(-1).onerror();assert.match(status.textContent,/無法播放/);
  controller.play("long",button,status);advance(1000);spoken.at(-1).onstart();advance(30000);assert.match(status.textContent,/播放逾時/);
}
{
  const {controller}=mockEnvironment({supported:false});const button=new Node("button"),status=new Node("p");
  assert.equal(controller.play("on",button,status),false);assert.match(status.textContent,/不支援/);
}
{
  // Exercise all 26 lesson pages' dynamically inserted controls using source texts.
  for(const [index,examples] of sourceExamples.entries()){
    const {doc,controller,spoken,advance}=mockEnvironment();
    const header=new Node("header"),heading=new Node("h1");heading.textContent=lessons[index].word;header.appendChild(heading);
    const content=new Node();const cards=examples.map(x=>{
      const card=new Node("article");card.querySelector=sel=>({textContent:sel===".imagery-phrase"?x.phrase:x.sentence});
      return card;
    });
    content.querySelectorAll=()=>cards;
    doc.querySelector=sel=>sel.includes("h1")?heading:content;
    speech.initLesson(doc,controller);
    assert.equal(header.children.length,2);
    for(const card of cards){assert.equal(card.children.length,2);assert.equal(card.children[0].children.length,3);}
    const buttons=cards[0].children[0].children;
    buttons[0].click();advance(1000);assert.equal(spoken[0].text,speech.normalizeEnglishPhrase(examples[0].phrase));
    buttons[1].click();advance(1000);assert.equal(spoken[1].text,examples[0].sentence);
    buttons[2].click();assert.equal(spoken[1].onend,null);
  }
}
{
  // Flashcard state and browser interaction contract, driven through simulated DOM.
  const {doc,win,controller,spoken,advance}=mockEnvironment();
  const nodes=Object.fromEntries([...flashPage.matchAll(/id="([^"]+)"/g)].map(([,id])=>[id,new Node()]));
  nodes.flashcardOrder.value="ordered";
  doc.getElementById=id=>nodes[id];
  page.init(doc,win,lessons,art,controller);
  assert.equal(nodes.flashcardApp.hidden,false);assert.equal(nodes.flashcardLesson.children.length,26);
  assert.equal(nodes.flashcardLesson.value,"8");assert.match(nodes.flashcardCount.textContent,/08.*OVER.*1 \/ 10/);
  assert.equal(nodes.flashcardAnswer.hidden,true);assert.equal(nodes.flashcardPhrase.textContent,"");
  assert.equal(nodes.flashcardPrevious.disabled,true);
  assert.equal(nodes.flashcardAudio.children.length,0);
  assert.ok(nodes.flashcardArt.innerHTML.startsWith("<svg"));
  nodes.flashcardFlip.click();
  assert.equal(nodes.flashcardAnswer.hidden,false);
  assert.equal(nodes.flashcardPhrase.textContent,lessons[7].cards[0].phrase);
  assert.equal(nodes.flashcardSentence.textContent,lessons[7].cards[0].sentence);
  assert.equal(nodes.flashcardFlip.getAttribute("aria-expanded"),"true");
  nodes.flashcardAudio.children[0].children[0].click();
  advance(1000);assert.equal(spoken[0].text,lessons[7].cards[0].phrase);
  nodes.flashcardNext.click();
  assert.equal(spoken[0].onend,null);
  assert.equal(nodes.flashcardAnswer.hidden,true);assert.equal(nodes.flashcardPhrase.textContent,"");
  assert.match(nodes.flashcardCount.textContent,/2 \/ 10/);
  nodes.flashcardPrevious.click();assert.match(nodes.flashcardCount.textContent,/1 \/ 10/);
  nodes.flashcardLesson.value="26";nodes.flashcardLesson.dispatch("change");
  assert.match(nodes.flashcardCount.textContent,/26.*BREAK.*1 \/ 10/);
  assert.equal(nodes.flashcardLessonLink.href,"26-break.html");
  assert.match(win.location.search,/lesson=26/);
  for(let i=0;i<9;i++)nodes.flashcardNext.click();
  assert.equal(nodes.flashcardNext.disabled,true);assert.match(nodes.flashcardCount.textContent,/10 \/ 10/);
  nodes.flashcardRestart.click();assert.match(nodes.flashcardCount.textContent,/1 \/ 10/);
  nodes.flashcardOrder.value="random";nodes.flashcardOrder.dispatch("change");
  const seen=new Set();
  for(let i=0;i<10;i++){nodes.flashcardFlip.click();seen.add(nodes.flashcardPhrase.textContent);if(i<9)nodes.flashcardNext.click();}
  assert.equal(seen.size,10);
}
console.log("PASS: 26 lessons × 10 unique illustrated cards, source matches, 520 no-repeat shuffles; 780 lesson phrases/sentences, flashcard UI, one-second speech, cancellation, unsupported devices and timeouts.");
