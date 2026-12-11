/* EN-07E: separate local storage for completed rounds and saved examples. */
(function(root){
  "use strict";
  const WORDS="ON OFF IN AT OUT UP DOWN OVER UNDER THROUGH BY FOR GET TAKE GO COME PUT GIVE MAKE TURN KEEP BRING RUN CARRY SET BREAK".split(" ");
  const kinds=["image-to-phrase","phrase-to-image","cloze","compare","context","listen-to-image","reorder"];
  const progressKey="englishCoreImageryProgress_v1",favoriteKey="englishCoreImageryFavorites_v1";
  const blank=()=>({total:0,correct:0});
  const number=n=>Number.isInteger(n)&&n>=0?n:0;
  function pair(v){const total=number(v?.total);return {total,correct:Math.min(number(v?.correct),total)};}
  const plain=x=>x&&typeof x==="object"&&!Array.isArray(x)?x:{};
  const read=(key)=>{try{return plain(JSON.parse(root.localStorage.getItem(key)||"{}"));}catch{return {};}};
  const write=(key,v)=>{try{root.localStorage.setItem(key,JSON.stringify(v));return true;}catch{return false;}};
  const validLesson=n=>Number.isInteger(n)&&n>=1&&n<=26;
  function readProgress(){
    const d=read(progressKey);
    const lessonStats=Object.fromEntries(WORDS.map((_,i)=>[i+1,pair(d.lessonStats?.[i+1])]));
    const typeStats=Object.fromEntries(kinds.map(k=>[k,pair(d.typeStats?.[k])]));
    const history=Array.isArray(d.history)?d.history.filter(h=>h&&typeof h.id==="string"&&typeof h.date==="string"&&["single","cross"].includes(h.mode)&&Array.isArray(h.lessons)&&h.lessons.length&&h.lessons.every(validLesson)&&Number.isInteger(h.total)&&h.total>0&&Number.isInteger(h.correct)&&h.correct>=0&&h.correct<=h.total).slice(0,50):[];
    return {version:1,sessions:number(d.sessions),...pair(d),lessonStats,typeStats,history};
  }
  function recordRound({id,mode,lessons,kind,answers}){
    if(typeof id!=="string"||!id||!["single","cross"].includes(mode)||!Array.isArray(lessons)||!lessons.length||!lessons.every(validLesson)||!Array.isArray(answers)||!answers.length||answers.some(a=>!a||!validLesson(a.lesson)||!lessons.includes(a.lesson)||!kinds.includes(a.kind)||typeof a.correct!=="boolean"))return false;
    const d=readProgress();
    if(d.history.some(h=>h.id===id))return true;
    const correct=answers.filter(a=>a.correct).length;
    d.sessions++;d.total+=answers.length;d.correct+=correct;
    for(const a of answers){
      for(const bucket of [d.lessonStats[a.lesson],d.typeStats[a.kind]]){
        bucket.total++;if(a.correct)bucket.correct++;
      }
    }
    d.history.unshift({id,date:new Date().toISOString(),mode,lessons:[...new Set(lessons)],kind:kinds.includes(kind)?kind:"mixed",total:answers.length,correct,textHints:answers.filter(a=>a.usedTextHint).length});
    d.history=d.history.slice(0,50);
    return write(progressKey,d);
  }
  function validExample(id){return /^lesson-(0[1-9]|1[0-9]|2[0-6])-e(0[1-9]|[12][0-9]|30)$/.test(id);}
  function listFavorites(){
    const d=read(favoriteKey);
    return Object.entries(plain(d.items)).filter(([id,v])=>validExample(id)&&v&&typeof v.phrase==="string"&&typeof v.sentence==="string"&&typeof v.translation==="string").map(([id,v])=>({id,lesson:Number(id.slice(7,9)),phrase:v.phrase,meaning:typeof v.meaning==="string"?v.meaning:"",sentence:v.sentence,translation:v.translation,date:typeof v.date==="string"?v.date:""})).sort((a,b)=>b.date.localeCompare(a.date)||a.id.localeCompare(b.id));
  }
  function isFavorite(id){return listFavorites().some(v=>v.id===id);}
  function toggleFavorite(item){
    if(!item||!validExample(item.id)||!item.phrase||!item.sentence||!item.translation)return false;
    const d=read(favoriteKey),items=plain(d.items);
    if(Object.hasOwn(items,item.id))delete items[item.id];
    else items[item.id]={phrase:String(item.phrase),meaning:String(item.meaning||""),sentence:String(item.sentence),translation:String(item.translation),date:new Date().toISOString()};
    return write(favoriteKey,{version:1,items});
  }
  function lessonPage(n){return validLesson(n)?String(n).padStart(2,"0")+"-"+WORDS[n-1].toLowerCase()+".html":"index.html";}
  // Shared UI hook: flip cards and lesson examples use exactly the same ID.
  function favoriteButton(doc,item){
    const b=doc.createElement("button");b.type="button";b.className="secondary-button";
    const refresh=()=>{const saved=isFavorite(item.id);b.textContent=saved?"★ 已收藏（點擊取消）":"☆ 收藏此用法";b.setAttribute("aria-pressed",String(saved));};
    b.refreshFavorite=refresh;refresh();
    b.addEventListener("click",()=>{if(toggleFavorite(item))refresh();else b.textContent="儲存失敗，請再試";});
    return b;
  }
  const api={WORDS,kinds,read:readProgress,recordRound,listFavorites,isFavorite,toggleFavorite,lessonPage,favoriteButton};
  if(typeof module!=="undefined"&&module.exports)module.exports=api;else root.CoreImageryProgress=api;
})(typeof window!=="undefined"?window:globalThis);
