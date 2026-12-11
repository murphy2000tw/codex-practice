/* Review-only storage. The original progress keys remain untouched. */
const EnglishReview = (() => {
  const key = "englishReviewCenter_v1";
  const count = n => Number.isFinite(Number(n)) ? Math.max(0,Math.floor(Number(n))) : 0;
  const object = x => x && typeof x === "object" && !Array.isArray(x) ? x : {};
  const read = k => {try{return object(JSON.parse(window.localStorage.getItem(k)||"{}"));}catch{return {};}};
  const load = () => {const s=read(key);return {version:1,words:object(s.words),extra:object(s.extra),reviewed:object(s.reviewed)};};
  const save = s => {try{window.localStorage.setItem(key,JSON.stringify(s));return true;}catch{return false;}};
  const isSaved = id => Object.hasOwn(load().words,id);
  function toggleWord(id){
    if(typeof id!=="string"||!id)return false;
    const s=load(); if(Object.hasOwn(s.words,id))delete s.words[id];else s.words[id]=new Date().toISOString();
    return save(s);
  }
  function record(category,id,question,answer,explanation="",passage="",userAnswer="",audio=""){
    if(!id||!category||!question||!answer)return false;
    const s=load(),k="extra:"+category+":"+id,old=object(s.extra[k]);
    s.extra[k]={category,id,question:String(question),answer:String(answer),explanation:String(explanation||""),passage:String(passage||""),userAnswer:String(userAnswer||""),audio:String(audio||""),wrongCount:count(old.wrongCount)+1,date:new Date().toISOString()};
    return save(s);
  }
  function listWords(vocab){
    const s=load();return vocab.filter(w=>Object.hasOwn(s.words,w.id));
  }
  function listWrong(catalog){
    const s=load(),rows=new Map();
    const lookup=new Map(catalog.map(x=>[x.category+":"+x.id,x]));
    function add(k,category,id,n,date,fallback={}){
      if(!n)return;
      const data=lookup.get(category+":"+id)||fallback;
      const previous=rows.get(k);
      if(previous && previous.wrongCount>=n)return;
      rows.set(k,{...data,key:k,category,id,question:data.question||id,answer:data.answer||"（舊紀錄未保存答案）",wrongCount:n,date:date||""});
    }
    for(const [id,r] of Object.entries(object(read("englishQuizProgress_v1").questions))){
      if(!r||typeof r!=="object")continue;
      const c=String(r.category||"other"),qid=String(r.questionId||id);
      add("quiz:"+c+":"+qid,c,qid,Math.max(count(r.wrongCount),count(r.timeoutCount)),r.lastAnsweredAt);
    }
    for(const [id,r] of Object.entries(object(read("englishVocabProgress_v1").words))){
      if(!r||typeof r!=="object")continue;
      add("quiz:vocabulary:"+id,"vocabulary",id,count(r.testWrongCount??r.wrongCount),r.lastTestedAt,{question:r.word||id});
    }
    for(const [id,r] of Object.entries(object(read("englishListeningProgress_v1").items))){
      if(!r||typeof r!=="object")continue;
      const c="listening:"+String(r.type||"other"),qid=String(r.itemId||id);
      add("listen:"+qid,c,qid,count(r.wrongCount),r.lastAnsweredAt,{question:r.text||qid,answer:r.type==="geptPicture"?(r.text||"請重聽原題"):r.answer||"",audio:r.text||""});
    }
    for(const [k,r] of Object.entries(s.extra)){
      if(!r||typeof r!=="object")continue;
      if(r.category==="article"||r.category==="cloze"){
        const combined="quiz:"+r.category+":"+r.id,previous=rows.get(combined);
        add(combined,r.category,r.id,count(r.wrongCount)+count(previous?.wrongCount),r.date,{...r});
        if(rows.has(combined)&&r.userAnswer)rows.get(combined).userAnswer=r.userAnswer;
      }else add(k,r.category,r.id,count(r.wrongCount),r.date,r);
    }
    return [...rows.values()].filter(r=>r.wrongCount>count(s.reviewed[r.key])).sort((a,b)=>b.wrongCount-a.wrongCount||String(b.date).localeCompare(String(a.date)));
  }
  function markReviewed(row){
    const s=load();s.reviewed[row.key]=count(row.wrongCount);return save(s);
  }
  return {isSaved,toggleWord,record,listWords,listWrong,markReviewed};
})();
