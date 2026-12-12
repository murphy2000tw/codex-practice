"use strict";
function grammarShuffle(list,random=Math.random){
  const a=[...list];for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;
}
function buildGrammarSession(topic,random=Math.random){
  const selected=topic==="all"?ENGLISH_GRAMMAR_TOPICS:ENGLISH_GRAMMAR_TOPICS.filter(t=>t.id===topic);
  const pool=selected.flatMap(t=>t.questions.map(q=>({...q,topic:t.title,options:grammarShuffle(q.options,random)})));
  return grammarShuffle(pool,random).slice(0,topic==="all"?10:6);
}
function mountGrammarPage(){
  const el=id=>document.getElementById(id),node=(tag,text)=>{const n=document.createElement(tag);n.textContent=text;return n;};
  const select=el("grammarTopic");
  let mode="practice",questions=[],answers=[],index=0,started=0,running=false;
  select.replaceChildren(...[{id:"all",title:"綜合文法"},...ENGLISH_GRAMMAR_TOPICS].map(t=>{const o=node("option",t.title);o.value=t.id;return o;}));
  select.value=ENGLISH_GRAMMAR_TOPICS[0].id;
  function lesson(){
    const t=ENGLISH_GRAMMAR_TOPICS.find(t=>t.id===select.value);
    el("grammarTitle").textContent=t?.title||"綜合文法";
    el("grammarRule").textContent=t?.rule||"綜合抽取各主題題目，檢查文法理解。";
    el("grammarExample").textContent=t?.example||"可先選擇個別主題複習觀念與例句。";
  }
  function show(id){
    for(const k of ["grammarReady","grammarRunning","grammarResult"])el(k).hidden=k!==id;
    el("grammarHistory").hidden=id==="grammarRunning";
  }
  function history(){
    const d=EnglishGrammarProgress.read(),list=el("grammarHistoryList");
    list.replaceChildren(...d.history.map(h=>node("li",new Date(h.date).toLocaleString("zh-TW")+"｜"+h.topic+"｜"+(h.mode==="quiz"?"測驗":"練習")+"｜"+h.correct+"/"+h.total)));
    if(!d.history.length)list.append(node("li","尚無紀錄。"));
  }
  function render(){
    const q=questions[index];el("grammarCount").textContent=(mode==="quiz"?"測驗":"練習")+"："+(index+1)+"/"+questions.length+"｜"+q.topic;
    el("grammarQuestion").textContent=q.question;el("grammarFeedback").className="grammar-feedback";el("grammarFeedback").textContent="";el("grammarOptions").replaceChildren();el("grammarNext").disabled=true;
    el("grammarNext").textContent=index===questions.length-1?"完成":"下一題";
    for(const option of q.options){
      const b=node("button",option);b.type="button";b.className="grammar-choice";b.setAttribute("aria-pressed","false");
      b.addEventListener("click",()=>{
        if(!running||answers.length!==index)return;
        answers.push(option);
        for(const control of el("grammarOptions").children){
          control.disabled=true;
          control.setAttribute("aria-pressed",String(control===b));
          if(mode!=="practice") continue;
          if(control.textContent===q.answer) control.className+=" is-correct";
          else if(control===b) control.className+=" is-wrong";
        }
        if(mode==="practice"){
          const correct=option===q.answer;
          el("grammarFeedback").className="grammar-feedback "+(correct?"is-correct":"is-wrong");
          el("grammarFeedback").textContent=(correct?"答對！":"答錯了，正確答案是 "+q.answer+"。")+q.explanation;
        }else el("grammarFeedback").textContent="已作答，完成後顯示解析。";
        el("grammarNext").disabled=false;
      });el("grammarOptions").append(b);
    }
    el("grammarQuestion").focus();
  }
  function start(m){
    if(running)return;mode=m;questions=buildGrammarSession(select.value);if(!questions.length)return;
    answers=[];index=0;started=Date.now();running=true;show("grammarRunning");render();
  }
  function finish(){
    if(!running||answers.length!==questions.length)return;
    running=false;
    const correct=questions.filter((q,i)=>q.answer===answers[i]).length;
    const saved=EnglishGrammarProgress.record({mode,topic:ENGLISH_GRAMMAR_TOPICS.find(t=>t.id===select.value)?.title||"綜合文法",total:questions.length,correct,seconds:Math.max(0,Math.floor((Date.now()-started)/1000))});
    if(typeof EnglishReview!=="undefined")questions.forEach((q,i)=>{if(q.answer!==answers[i])EnglishReview.record("grammar",q.id,q.question,q.answer,q.explanation,"",answers[i]);});
    el("grammarSummary").textContent="答對 "+correct+"/"+questions.length+"（"+Math.round(correct/questions.length*100)+"%）。"+(saved?"已保存成績。":"儲存失敗。");
    el("grammarReview").replaceChildren(...questions.map((q,i)=>{
      const a=node("article","");
      a.className="grammar-review";
      const correct=answers[i]===q.answer;
      const choice=node("p",(correct?"答對！":"答錯了。")+"你的答案："+answers[i]);
      choice.className="answer-review "+(correct?"is-correct":"is-wrong");
      a.append(node("h3",q.question),choice);
      if(!correct){
        const key=node("p","正確答案："+q.answer);
        key.className="answer-review is-correct";
        a.append(key);
      }
      a.append(node("p",q.explanation));
      return a;
    }));
    history();show("grammarResult");
  }
  select.addEventListener("change",lesson);el("grammarPractice").addEventListener("click",()=>start("practice"));el("grammarQuiz").addEventListener("click",()=>start("quiz"));
  el("grammarNext").addEventListener("click",()=>{if(!running||answers.length!==index+1)return;if(index===questions.length-1)finish();else{index++;render();}});
  el("grammarQuit").addEventListener("click",()=>{if(running&&confirm("放棄本次學習？未完成的紀錄不會保存。")){running=false;show("grammarReady");}});
  el("grammarRetry").addEventListener("click",()=>show("grammarReady"));
  lesson();history();show("grammarReady");
}
if(typeof document!=="undefined")mountGrammarPage();
