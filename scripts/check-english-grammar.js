const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm"),path=require("node:path");
const root=path.resolve(__dirname,".."),db=new Map();
const context=vm.createContext({window:{localStorage:{getItem:k=>db.get(k)??null,setItem:(k,v)=>db.set(k,v)}},console});
const run=s=>vm.runInContext(s,context);
for(const p of ["english/englishReviewStore.js","english/grammar/grammarProgress.js","english/grammar/grammarData.js","english/grammar/grammarPage.js"])run(fs.readFileSync(path.join(root,p),"utf8"));
const results=run(`(()=>{
const topics=ENGLISH_GRAMMAR_TOPICS,ids=new Set(),signatures=new Set();
if(topics.length!==15)throw Error("topic count");
for(const t of topics){
 if(!t.title||!t.rule||!t.example||t.questions.length!==6)throw Error("invalid topic");
 for(const q of t.questions){
  if(ids.has(q.id)||!q.question||!q.explanation||q.options.length!==4||new Set(q.options).size!==4||!q.options.includes(q.answer))throw Error("invalid question "+q.id);
  ids.add(q.id);
 }
 for(let i=0;i<10;i++){const sample=buildGrammarSession(t.id);if(sample.length!==6||!sample.every(q=>q.topic===t.title))throw Error("topic isolation");}
}
for(let i=0;i<100;i++){const s=buildGrammarSession("all");if(s.length!==10||new Set(s.map(q=>q.id)).size!==10)throw Error("quiz size");signatures.add(s.map(q=>q.id).sort().join(","));}
return {questions:ids.size,distinct:signatures.size};
})()`);
assert.equal(results.questions,90);assert(results.distinct>1);
const original=JSON.stringify({version:1,days:{}});db.set("englishLearningDailyProgressV1",original);
class El{constructor(){this.children=[];this.value="";this.listeners={};}append(...a){this.children.push(...a)}replaceChildren(...a){this.children=a}setAttribute(){}addEventListener(k,fn){this.listeners[k]=fn}click(){this.listeners.click?.()}focus(){}querySelector(){return new El()}}
const els=new Map(),get=id=>{if(!els.has(id))els.set(id,new El());return els.get(id)};
context.document={getElementById:get,createElement:()=>new El()};context.confirm=()=>true;
run("mountGrammarPage()");
get("grammarPractice").click();
assert.match(get("grammarCount").textContent,/1\/6/);
for(let i=0;i<6;i++){get("grammarOptions").children[0].click();assert.match(get("grammarFeedback").textContent,/答對|正確答案/);get("grammarNext").click();}
assert.equal(get("grammarResult").hidden,false);
assert.equal(run("EnglishGrammarProgress.read().sessions"),1);
get("grammarRetry").click();get("grammarTopic").value="all";get("grammarTopic").listeners.change();get("grammarQuiz").click();
for(let i=0;i<10;i++){get("grammarOptions").children[0].click();assert.match(get("grammarFeedback").textContent,/已作答/);get("grammarNext").click();}
assert.equal(run("EnglishGrammarProgress.read().questions"),16);
assert.equal(run("EnglishGrammarProgress.read().history.length"),2);
assert(run("EnglishReview.listWrong([]).every(x=>x.category==='grammar')"));
assert.equal(db.get("englishLearningDailyProgressV1"),original);
get("grammarRetry").click();get("grammarPractice").click();get("grammarQuit").click();assert.equal(run("EnglishGrammarProgress.read().sessions"),2);
console.log("Grammar: 15 topics, 90 questions, 100 randomized quizzes, DOM practice/quiz, progress, wrong records, quit isolation PASS");
