const assert=require("node:assert/strict");
const vm=require("node:vm");
const fs=require("node:fs");
const path=require("node:path");
const root=path.resolve(__dirname,"..");
const sandbox={window:{}};
vm.createContext(sandbox);
for(const filename of ["readingQuestions.js","geptReadingMockData.js","geptReadingMock.js"])vm.runInContext(fs.readFileSync(path.join(root,"english/reading",filename),"utf8"),sandbox);

// Full bank validation, not merely the sampled questions.
const bank = vm.runInContext(`(()=>{
  const norm=s=>s.trim().toLowerCase().replace(/\\s+/g," ");
  const assertRow=(row,offset)=>row.length===(offset?6:5) &&
    row.every(x=>typeof x==="string"&&x.trim()) &&
    new Set(row.slice(offset,offset+4).map(norm)).size===4;
  if(GEPT_MOCK_VOCAB.length!==40||GEPT_MOCK_CLOZE.length!==8||window.readingQuestions.length!==70)throw Error("bank counts");
  if(new Set(GEPT_MOCK_VOCAB.map(row=>norm(row[0]))).size!==40||GEPT_MOCK_VOCAB.some(row=>!assertRow(row,1)))throw Error("vocabulary integrity");
  if(new Set(GEPT_MOCK_CLOZE.map(g=>norm(g.passage))).size!==8)throw Error("duplicate cloze");
  for(const group of GEPT_MOCK_CLOZE){
    if(group.rows.length!==4||group.rows.some(row=>!assertRow(row,0)))throw Error("cloze options");
    for(let n=1;n<=4;n++)if(!group.passage.includes("("+n+") ___"))throw Error("missing blank");
  }
  return [40,8,70];
})()`,sandbox);
assert.equal(JSON.stringify(bank),"[40,8,70]");
console.log("Full reading mock bank: 40 vocabulary, 8 cloze groups, 70 passages passed.");

const report=vm.runInContext(`(()=>{
  const signatures=new Set();
  for(let i=0;i<100;i++){
    const q=buildReadingMock();
    if(q.length!==30||new Set(q.map(x=>x.id)).size!==30)throw Error("invalid count");
    if(JSON.stringify([0,1,2].map(s=>q.filter(x=>x.section===s).length))!=="[10,8,12]")throw Error("wrong section sizes");
    for(const s of [1,2]){
      const groups=new Map();
      q.filter(x=>x.section===s).forEach(x=>groups.set(x.passage,(groups.get(x.passage)||0)+1));
      if(groups.size!==(s===1?2:4)||[...groups.values()].some(n=>n!==(s===1?4:3)))throw Error("split group");
    }
    if(q.some(x=>x.options.length!==4||new Set(x.options).size!==4||!x.options.includes(x.answer)))throw Error("invalid options");
    signatures.add(q.map(x=>x.id).join(","));
    const all=scoreReadingMock(q,new Map(q.map(x=>[x.id,x.answer])));
    if(all.correct!==30||all.wrong||all.unanswered)throw Error("all correct");
    const empty=scoreReadingMock(q,new Map());
    if(empty.unanswered!==30||empty.correct||empty.wrong)throw Error("unanswered");
    const mixed=scoreReadingMock(q,new Map([[q[0].id,q[0].answer],[q[1].id,q[1].options.find(x=>x!==q[1].answer)]]));
    if(mixed.correct!==1||mixed.wrong!==1||mixed.unanswered!==28)throw Error("mixed scoring");
  }
  return signatures.size;
})()`,sandbox);
assert(report>1);
console.log("GEPT mock: 100 randomized papers, group integrity, answer validity and scoring passed.");

// Exercise the controller with a lightweight DOM and controllable clock.
class Element {
  constructor(){this.children=[];this.attrs={};this.listeners={};this.hidden=false;}
  addEventListener(k,fn){this.listeners[k]=fn;}
  click(){this.listeners.click?.();}
  append(...n){this.children.push(...n);}
  replaceChildren(...n){this.children=n;}
  setAttribute(k,v){this.attrs[k]=v;}
  focus(){}
  scrollIntoView(){}
  querySelector(){return this.details ||= new Element();}
}
const ids=new Map(),storage=new Map();
const get=id=>{if(!ids.has(id))ids.set(id,new Element());return ids.get(id);};
const dom={getElementById:get,createElement:()=>new Element(),addEventListener(){}};
let now=1700000000000, interval, sessions=[];
class TestDate extends Date {constructor(...a){super(...(a.length?a:[now]));}static now(){return now;}}
Object.assign(sandbox,{document:dom,Date:TestDate,localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)},setInterval:fn=>{interval=fn;return 1;},clearInterval:()=>{interval=null;},confirm:()=>true,recordEnglishLearningSession:x=>sessions.push(x)});
sandbox.window.addEventListener=()=>{};
vm.runInContext("mountReadingMock()",sandbox);
get("mockStart").click();
assert.equal(get("mockNav").children.length,30);
assert.equal(get("mockTime").textContent,"35:00");
get("mockOptions").children[0].click();
get("mockNext").click();get("mockPrev").click();
assert.equal(get("mockOptions").children[0].attrs["aria-pressed"],"true");
get("mockOptions").children[1].click();
get("mockNav").children[10].click();
assert.match(get("mockPassage").textContent,/\(1\)/);
get("mockNav").children[18].click();
assert.match(get("mockSection").textContent,/閱讀理解/);
get("mockSubmit").click();get("mockSubmit").click();
assert.equal(get("mockResult").hidden,false);
assert.match(get("mockSummary").textContent,/未答 29/);
assert.equal(get("mockReview").children.length,30);
const unanswered=get("mockReview").children[1].children;
assert.equal(unanswered[1].textContent,"未答");
assert.equal(unanswered[1].className,"answer-review is-wrong");
assert.equal(unanswered[2].className,"answer-review is-correct");
assert.equal(sessions.length,1);
assert.equal(JSON.parse(storage.get("englishGeptReadingMockResults_v1")).length,1);
get("mockRestart").click();get("mockStart").click();now+=2100000;interval();
assert.match(get("mockSummary").textContent,/自動交卷/);
assert.equal(sessions.length,2);
assert.equal(JSON.parse(storage.get("englishGeptReadingMockResults_v1")).length,2);
assert.equal(get("mockHistoryList").children.length,2);
console.log("GEPT mock: navigation, answer editing, manual/automatic submission, duplicate prevention, history and progress passed (DOM simulation).");
