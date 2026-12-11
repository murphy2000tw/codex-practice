/* EN-07C: deterministic question IDs, independent lesson decks and scoring.
   A pure engine used by the practice page; EN-07D/E may reuse these APIs. */
(function(root){
  "use strict";
  const TYPES=[
    {id:"image-to-phrase",label:"看圖選字"},
    {id:"phrase-to-image",label:"看字選圖"},
    {id:"cloze",label:"句子填空"},
    {id:"compare",label:"相近用法辨析"},
    {id:"context",label:"情境選擇"},
    {id:"listen-to-image",label:"聽音選圖"},
    {id:"reorder",label:"英文句子重組"}
  ];
  const labels=Object.fromEntries(TYPES.map(t=>[t.id,t.label]));
  const pad=n=>String(n).padStart(2,"0");
  function shuffle(values,rand=Math.random) {
    const result=values.slice();
    for(let i=result.length-1;i>0;i--){
      const j=Math.floor(rand()*(i+1));
      [result[i],result[j]]=[result[j],result[i]];
    }
    return result;
  }
  // Keep near-synonymous or overlapping illustrations out of each other's
  // random distractor pools. Numbers are the source example suffixes.
  const overlap={
    1:[[11,12]],2:[[1,2]],4:[[2,3]],6:[[1,2,3],[5,6]],7:[[1,2,3],[9,10]],
    8:[[2,8],[3,5,8]],9:[[5,6],[7,10]],10:[[8,9,10],[1,6]],
    12:[[1,2,3]],13:[[1,4]],14:[[1,3]],15:[[1,17]],16:[[4,5,7],[2,3]],
    18:[[1,2]],21:[[1,2,3]],22:[[1,10],[5,6]],23:[[1,2,3,4,5,6,7,8]],
    24:[[1,8],[10,18]],25:[[5,6,9],[1,2]],26:[[1,7],[2,8]]
  };
  // Generic 'come here' / 'run fast' should not be wrong choices for scenes
  // which could also be described that way. For the target itself, choose
  // specific alternatives whose unique details are not present in its scene.
  const number=c=>Number(c.id.slice(-2));
  function visualPool(lesson,target){
    const n=number(target),group=overlap[lesson.lesson]||[];
    if(lesson.lesson===16 && n===1) return lesson.cards.filter(c=>[3,14,26].includes(number(c)));
    if(lesson.lesson===23 && n===1) return lesson.cards.filter(c=>[5,19,23].includes(number(c)));
    return lesson.cards.filter(c=>{
      const other=number(c);
      if(c.id===target.id || c.phrase===target.phrase)return false;
      if((lesson.lesson===16||lesson.lesson===23)&&other===1)return false;
      // For RUN, moving to distinct landmarks is sufficiently different; the
      // generic fast card is excluded above instead of suppressing all running.
      if(lesson.lesson===23)return true;
      return !group.some(set=>set.includes(n)&&set.includes(other));
    });
  }
  const visualKinds=["image-to-phrase","phrase-to-image","listen-to-image"];
  function createBank(lesson,data){
    if(!lesson||!data||lesson.lesson!==data.lesson)throw Error("Missing lesson data");
    const prefix=`ci-l${pad(lesson.lesson)}-`;
    const visual=visualKinds.flatMap(kind=>lesson.cards.map(card=>({
      id:prefix+kind+"-"+card.id.slice(-2),kind,source:card.id,card,lesson:lesson.lesson,word:lesson.word
    })));
    const other=["cloze","compare","context","reorder"].flatMap(kind=>data[kind].map(q=>({...q,kind,lesson:lesson.lesson,word:lesson.word})));
    return [...visual,...other];
  }
  function prepare(template,lesson,data,rand=Math.random){
    const kind=template.kind;
    const base={id:template.id,kind,lesson:template.lesson,word:template.word,source:template.source};
    if(visualKinds.includes(kind)){
      const target=template.card;
      const wrong=[],phrases=new Set([target.phrase]);
      for(const card of shuffle(visualPool(lesson,target),rand)){
        if(phrases.has(card.phrase))continue;
        phrases.add(card.phrase);wrong.push(card);
        if(wrong.length===3)break;
      }
      if(wrong.length!==3)throw Error("Insufficient visual alternatives "+target.id);
      const cards=shuffle([target,...wrong],rand);
      const explanation=`${target.phrase}：${target.meaning}。例句：${target.sentence}　${target.translation}`;
      const imageOption=c=>({id:c.id,art:{layout:c.layout,alt:c.alt},label:c.alt,reviewLabel:c.phrase+"（"+c.alt+"）"});
      const textOption=c=>({id:c.id,label:c.phrase,reviewLabel:c.phrase});
      if(kind==="image-to-phrase")return {...base,prompt:"哪個英文片語最符合這張圖片？",art:{layout:target.layout,alt:target.alt},choices:cards.map(textOption),answer:target.id,answerLabel:target.phrase,explanation};
      if(kind==="phrase-to-image")return {...base,prompt:target.phrase,secondary:target.sentence,choices:cards.map(imageOption),answer:target.id,answerLabel:target.phrase+"（"+target.alt+"）",explanation};
      return {...base,prompt:"聆聽英文例句，選擇最符合的圖像。",audio:target.sentence,choices:cards.map(imageOption),answer:target.id,answerLabel:target.phrase+"（"+target.alt+"）",explanation};
    }
    if(kind==="cloze"||kind==="compare"){
      return {...base,prompt:template.prompt,hint:template.hint,choices:shuffle(template.options,rand).map(s=>({id:s,label:s})),answer:template.answer,answerLabel:template.answer,explanation:template.explanation};
    }
    if(kind==="context"){
      const wrong=[],sentences=new Set([template.sentence]);
      for(const item of shuffle(data.context.filter(x=>x.id!==template.id&&x.translation!==template.translation),rand)){
        if(sentences.has(item.sentence))continue;
        sentences.add(item.sentence);wrong.push(item);
        if(wrong.length===3)break;
      }
      if(wrong.length!==3)throw Error("Insufficient context alternatives");
      return {...base,prompt:"哪一句英文最符合以下情境？",hint:template.translation,choices:shuffle([template,...wrong],rand).map(x=>({id:x.id,label:x.sentence})),answer:template.id,answerLabel:template.sentence,explanation:`${template.phrase}：${template.translation}　教材原句：${template.sentence}`};
    }
    if(kind==="reorder"){
      const words=template.sentence.trim().split(/\s+/);
      let tokens=shuffle(words.map((text,i)=>({id:"t"+i,text})),rand);
      // Never display an already completed sentence as the starting order.
      if(tokens.map(t=>t.text).join(" ")===words.join(" ")){
        const other=tokens.findIndex(t=>t.text!==tokens[0].text);
        if(other>0)[tokens[0],tokens[other]]=[tokens[other],tokens[0]];
      }
      return {...base,prompt:"依教材原句順序，排列以下英文單字。",hint:template.translation,tokens,answer:words.join(" "),answerLabel:words.join(" "),explanation:`教材原句：${template.sentence}　${template.translation}`};
    }
    throw Error("Unknown question type "+kind);
  }
  function typeCount(bank,kind){return kind==="mixed"?bank.length:bank.filter(q=>q.kind===kind).length;}
  function roundSize(total,count){
    if(count==="all")return total;
    const n=Number(count);
    return Math.max(1,Math.min(total,Number.isInteger(n)&&n>0?n:10));
  }
  function createRound(lesson,data,kind="mixed",count=10,rand=Math.random){
    const bank=createBank(lesson,data),total=typeCount(bank,kind);
    if(!total)throw Error("No questions");
    const size=roundSize(total,count);
    let selected=[];
    if(kind!=="mixed")selected=shuffle(bank.filter(q=>q.kind===kind),rand).slice(0,size);
    else {
      const queues=Object.fromEntries(TYPES.map(t=>[t.id,shuffle(bank.filter(q=>q.kind===t.id),rand)]));
      const usedSources=new Set();
      while(selected.length<size){
        for(const t of shuffle(TYPES,rand)){
          if(selected.length>=size)break;
          const queue=queues[t.id];if(!queue.length)continue;
          const source=q=>q.source==="new"?q.id:q.source;
          const distinct=queue.findIndex(q=>!usedSources.has(source(q)));
          const [q]=queue.splice(distinct<0?0:distinct,1);
          selected.push(q);usedSources.add(source(q));
        }
      }
    }
    return selected.map(q=>prepare(q,lesson,data,rand));
  }
  function crossBank(lessons,content,selected,contrasts=[]){
    const ids=new Set(selected.map(Number));
    const chosen=lessons.filter(l=>ids.has(l.lesson));
    if(chosen.length<2)return [];
    const bank=chosen.flatMap(l=>createBank(l,content.find(d=>d.lesson===l.lesson)));
    for(const c of contrasts){
      if(c.requires.every(id=>ids.has(id))){
        const l=chosen.find(x=>x.lesson===c.requires[0]);
        bank.push({...c,kind:"compare",source:c.id,lesson:l.lesson,word:l.word,crossLessons:c.requires.slice()});
      }
    }
    return bank;
  }
  function createCrossRound(lessons,content,selected,contrasts,kind="mixed",count=20,rand=Math.random){
    const bank=crossBank(lessons,content,selected,contrasts).filter(q=>kind==="mixed"||q.kind===kind);
    if(!bank.length)throw Error("Select at least two lessons with available questions");
    const size=roundSize(bank.length,count);
    const remaining=shuffle(bank,rand),taken=[],lessonCounts=new Map(),kindCounts=new Map(),usedSources=new Set();
    while(taken.length<size){
      // Use the least represented lesson first, then the least represented
      // question type. Until all seven types appear, prefer unseen types among
      // those least-represented lessons (with a global fallback if necessary).
      let minLesson=Infinity;
      for(const q of remaining)minLesson=Math.min(minLesson,lessonCounts.get(q.lesson)||0);
      let eligible=remaining.filter(q=>(lessonCounts.get(q.lesson)||0)===minLesson);
      if(kind==="mixed"){
        const unused=eligible.filter(q=>!kindCounts.has(q.kind));
        if(unused.length)eligible=unused;
        else {
          const minKind=Math.min(...eligible.map(q=>kindCounts.get(q.kind)||0));
          eligible=eligible.filter(q=>(kindCounts.get(q.kind)||0)===minKind);
        }
      }
      const source=q=>q.source==="new"?q.id:q.source;
      const distinct=eligible.filter(q=>!usedSources.has(source(q)));
      if(distinct.length)eligible=distinct;
      const q=eligible[0];
      remaining.splice(remaining.indexOf(q),1);taken.push(q);
      lessonCounts.set(q.lesson,(lessonCounts.get(q.lesson)||0)+1);
      kindCounts.set(q.kind,(kindCounts.get(q.kind)||0)+1);usedSources.add(source(q));
    }
    return taken.map(q=>{
      const l=lessons.find(x=>x.lesson===q.lesson),d=content.find(x=>x.lesson===q.lesson);
      return {...prepare(q,l,d,rand),crossLessons:q.crossLessons||[q.lesson]};
    });
  }
  function evaluate(question,response){
    if(question.kind==="reorder"){
      if(!Array.isArray(response)||response.length!==question.tokens.length||new Set(response).size!==response.length)return null;
      const items=response.map(id=>question.tokens.find(t=>t.id===id));
      if(items.some(x=>!x))return null;
      const actual=items.map(t=>t.text).join(" ");
      return {correct:actual===question.answer,userAnswer:actual,answer:question.answerLabel};
    }
    const choice=question.choices.find(c=>c.id===response);
    if(!choice)return null;
    return {correct:choice.id===question.answer,userAnswer:choice.reviewLabel||choice.label,answer:question.answerLabel};
  }
  function summary(results){
    const total=results.length,correct=results.filter(r=>r.correct).length;
    return {total,correct,wrong:total-correct,accuracy:total?Math.round(100*correct/total):0};
  }
  const api={TYPES,labels,visualKinds,shuffle,visualPool,createBank,prepare,typeCount,createRound,crossBank,createCrossRound,evaluate,summary};
  if(typeof module!=="undefined"&&module.exports)module.exports=api;
  else root.CoreImageryPracticeEngine=api;
})(typeof window!=="undefined"?window:globalThis);
