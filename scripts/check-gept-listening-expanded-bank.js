const assert=require("node:assert/strict");
const fs=require("node:fs");
const vm=require("node:vm");
const path=require("node:path");
const source=fs.readFileSync(path.join(__dirname,"../english/listening/listeningPage.js"),"utf8");
const marker="listeningModeButtons.forEach((button) => {";
const end=source.lastIndexOf(marker);
assert(end>0,"controller initialization boundary");
const store=new Map();
const storage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)};
const ctx=vm.createContext({document:{querySelector:()=>null,querySelectorAll:()=>[]},window:{localStorage:storage},geptVocabulary:[],console});
vm.runInContext(source.slice(0,end),ctx);
const result=vm.runInContext(`(()=>{
 const expected=[30,50,30,30], targets=[5,10,10,5], signatures=geptListeningTypes.map(()=>new Set());
 const allIds=new Set();
 for(let i=0;i<geptListeningTypes.length;i++){
  const type=geptListeningTypes[i],items=getActivityConfig(type).items;
  if(items.length!==expected[i])throw Error("unexpected pool count "+type);
  const texts=new Set();
  for(const item of items){
   const id=getListeningItemId(item,type),text=item.audioText.trim().toLowerCase();
   if(allIds.has(id)||texts.has(text))throw Error("duplicate "+id);
   allIds.add(id);texts.add(text);
   const values=item.options.map(o=>typeof o==="string"?o:o.id);
   if(values.length!==4||new Set(values).size!==4||!values.includes(item.answerId||item.answer))throw Error("bad options "+id);
   if(type==="geptPicture"&&new Set(item.options.map(o=>o.label)).size!==4)throw Error("duplicate image "+id);
  }
 }
 for(let n=0;n<100;n++){
  const paper=selectMockQuestions();
  if(paper.length!==30||new Set(paper.map(x=>getListeningItemId(x.item,x.type))).size!==30)throw Error("bad full mock");
  for(let i=0;i<geptListeningTypes.length;i++){
   const type=geptListeningTypes[i],group=paper.filter(x=>x.type===type);
   if(group.length!==targets[i])throw Error("bad section");
   signatures[i].add(group.map(x=>x.item.id).sort().join(","));
   const quiz=selectListeningTestQuestions(type);
   if(quiz.length!==10||new Set(quiz.map(x=>x.id)).size!==10)throw Error("bad quiz");
  }
 }
 // Existing incorrect record remains eligible and prioritized under unchanged selection logic.
 const type=geptListeningTypes[1], item=getActivityConfig(type).items[0], key=getListeningItemId(item,type);
 updateListeningProgress(item,type,r=>({...r,wrongCount:1,answeredCount:1}));
 const paper=selectMockQuestions();
 if(!paper.some(x=>getListeningItemId(x.item,x.type)===key))throw Error("wrong-answer priority lost");
 return {counts:expected,uniqueIds:allIds.size,distinctSets:signatures.map(s=>s.size)};
})()`,ctx);
assert.equal(result.uniqueIds,140);
assert(result.distinctSets.every(n=>n>1));
console.log("GEPT listening expansion passed: "+JSON.stringify(result));
