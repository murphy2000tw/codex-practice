"use strict";
const MOCK_LIMIT = 35 * 60 * 1000;
const MOCK_HISTORY_KEY = "englishGeptReadingMockResults_v1";
const MOCK_LABELS = ["詞彙","段落填空","閱讀理解"];
function mockShuffle(values, random = Math.random) {
  const copy = [...values];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
function buildReadingMock(random = Math.random) {
  const make = (id, section, question, passage, answer, options, explanation) => ({
    id, section, question, passage, answer, options: mockShuffle(options, random), explanation
  });
  const vocabulary = mockShuffle(GEPT_MOCK_VOCAB.map((row,i) => ({row,i})),random).slice(0,10).map(({row,i}) =>
    make("mock-v-"+i,0,row[0],"",row[1],row.slice(1,5),row[5]));
  const cloze = mockShuffle(GEPT_MOCK_CLOZE.map((group,i)=>({group,i})),random).slice(0,2).flatMap(({group,i}) =>
    group.rows.map((row,j)=>make("mock-c-"+i+"-"+j,1,"Choose the best answer for blank ("+(j+1)+").",group.title+"\n\n"+group.passage,row[0],row.slice(0,4),row[4])));
  const eligible = (window.readingQuestions || []).filter(a => Array.isArray(a.questions) && a.questions.length >= 3);
  const reading = mockShuffle(eligible,random).slice(0,4).flatMap(a =>
    mockShuffle(a.questions,random).slice(0,3).map(q=>make(q.id,2,q.question,a.title+"\n\n"+a.passage,q.answer,q.options,q.explanation)));
  const questions = [...vocabulary,...cloze,...reading];
  if (questions.length !== 30 || new Set(questions.map(q=>q.id)).size !== 30 ||
      questions.some(q=>q.options.length!==4 || new Set(q.options).size!==4 || !q.options.includes(q.answer))) {
    throw new Error("題庫不足或資料格式不正確，無法開始測驗。");
  }
  return questions;
}
function scoreReadingMock(questions, answers) {
  const sections = MOCK_LABELS.map(label=>({label,total:0,correct:0,wrong:0,unanswered:0}));
  questions.forEach(q=>{
    const s=sections[q.section]; s.total++;
    if (!answers.has(q.id)) s.unanswered++;
    else if (answers.get(q.id)===q.answer) s.correct++;
    else s.wrong++;
  });
  return {sections,correct:sections.reduce((n,s)=>n+s.correct,0),wrong:sections.reduce((n,s)=>n+s.wrong,0),unanswered:sections.reduce((n,s)=>n+s.unanswered,0)};
}
function mountReadingMock() {
  const el=id=>document.getElementById(id);
  let questions=[], answers=new Map(), index=0, started=0, deadline=0, timer=null, running=false;
  const node=(tag,content)=>{const n=document.createElement(tag); n.textContent=content; return n;};
  const button=(label,fn)=>{const b=node("button",label); b.type="button"; b.addEventListener("click",fn);return b;};
  function readHistory(){
    try { const v=JSON.parse(localStorage.getItem(MOCK_HISTORY_KEY)||"[]"); return Array.isArray(v)?v.filter(x=>x&&typeof x.date==="string"&&Number.isInteger(x.correct)&&x.correct>=0&&x.correct<=30&&Number.isFinite(x.seconds)).slice(0,20):[]; }
    catch { return []; }
  }
  function renderHistory(){
    const list=el("mockHistoryList");list.replaceChildren();
    for(const h of readHistory())list.append(node("li",new Date(h.date).toLocaleString("zh-TW")+"｜"+h.correct+"/30｜"+Math.round(h.correct/30*100)+"%｜"+Math.floor(h.seconds/60)+"分"+h.seconds%60+"秒"));
    if(!list.children.length)list.append(node("li","尚未有完成紀錄。"));
  }
  function show(id){
    for(const key of ["mockReady","mockRunning","mockResult"])el(key).hidden=key!==id;
    el("mockHistory").hidden=id==="mockRunning";el("mockBack").hidden=id==="mockRunning";
  }
  function render(focus=false){
    const q=questions[index];el("mockSection").textContent="第 "+(q.section+1)+" 部分｜"+MOCK_LABELS[q.section];
    el("mockQuestion").textContent=(index+1)+". "+q.question;
    el("mockPassage").textContent=q.passage;el("mockPassage").hidden=!q.passage;
    el("mockCount").textContent="已答 "+answers.size+" / 30";
    el("mockOptions").replaceChildren();
    q.options.forEach((option,i)=>{
      const b=button(String.fromCharCode(65+i)+". "+option,()=>{
        if(!running||Date.now()>=deadline){tick();return;}
        answers.set(q.id,option);render();
        el("mockOptions").children[i]?.focus();
      });
      b.className="mock-option";b.setAttribute("aria-pressed",String(answers.get(q.id)===option));el("mockOptions").append(b);
    });
    el("mockNav").replaceChildren();
    questions.forEach((item,i)=>{
      const b=button(String(i+1),()=>go(i));b.className=answers.has(item.id)?"answered":"";
      b.setAttribute("aria-label","第 "+(i+1)+" 題"+(answers.has(item.id)?" 已答":" 未答"));
      if(i===index)b.setAttribute("aria-current","true");el("mockNav").append(b);
    });
    el("mockPrev").disabled=index===0;el("mockNext").disabled=index===questions.length-1;
    if(focus)el("mockQuestion").focus();
  }
  function go(i){if(!running)return;if(Date.now()>=deadline){tick();return;}index=Math.max(0,Math.min(questions.length-1,i));render(true);}
  function stop(){running=false;clearInterval(timer);timer=null;}
  function finish(reason){
    if(!running)return;stop();
    if(typeof EnglishReview!=="undefined") for(const q of questions) if(answers.get(q.id)!==q.answer) EnglishReview.record("reading-mock",q.id,q.question,q.answer,q.explanation,q.passage,answers.get(q.id)??"未答");
    const score=scoreReadingMock(questions,answers), date=new Date().toISOString(), seconds=Math.min(2100,Math.max(0,Math.floor((Date.now()-started)/1000)));
    el("mockSummary").textContent=(reason==="time"?"時間到，自動交卷。":"交卷完成。")+" 答對 "+score.correct+" / 30（"+Math.round(score.correct/30*100)+"%）；答錯 "+score.wrong+"；未答 "+score.unanswered+"。";
    el("mockBreakdown").replaceChildren(...score.sections.map(s=>node("li",s.label+"："+s.correct+"/"+s.total+"（答錯 "+s.wrong+"、未答 "+s.unanswered+"）")));
    el("mockReview").replaceChildren(...questions.map((q,i)=>{
      const article=node("article","");article.className="mock-review";
      article.append(node("h3",(i+1)+". "+q.question));
      if(q.passage){const p=node("p",q.passage);p.className="mock-passage";article.append(p);}
      const correct=answers.get(q.id)===q.answer;
      const choice=node("p",answers.has(q.id)?(correct?"答對！":"答錯了。")+"你的答案："+answers.get(q.id):"未答");
      choice.className="answer-review "+(correct?"is-correct":"is-wrong");
      article.append(choice);
      if(!correct){
        const key=node("p","正確答案："+q.answer);
        key.className="answer-review is-correct";
        article.append(key);
      }
      article.append(node("p",q.explanation));
      return article;
    }));
    el("mockResult").querySelector("details").open=false;
    let saved=true;
    try {localStorage.setItem(MOCK_HISTORY_KEY,JSON.stringify([{date,correct:score.correct,seconds,wrong:score.wrong,unanswered:score.unanswered,sections:score.sections},...readHistory()].slice(0,20)));}
    catch {saved=false;}
    if(typeof recordEnglishLearningSession==="function"){
      try {recordEnglishLearningSession({module:"reading", mode:"quiz",totalQuestions:30,correctCount:score.correct,wrongCount:30-score.correct,durationSeconds:seconds,startedAt:new Date(started).toISOString(),endedAt:date});}catch {saved=false;}
    }
    el("mockSaveNotice").textContent=saved?"成績已記錄於本機瀏覽器。":"無法保存部分學習紀錄，請確認瀏覽器儲存功能。";
    renderHistory();show("mockResult");el("mockSummary").scrollIntoView({block:"nearest"});
  }
  function tick(){
    if(!running)return;
    const seconds=Math.max(0,Math.ceil((deadline-Date.now())/1000));
    el("mockTime").textContent=String(Math.floor(seconds/60)).padStart(2,"0")+":"+String(seconds%60).padStart(2,"0");
    if(seconds===0)finish("time");
  }
  function start(){
    if(running)return;
    try {questions=buildReadingMock();}catch(e){el("mockError").textContent=e.message;show("mockReady");return;}
    el("mockError").textContent="";answers=new Map();index=0;started=Date.now();deadline=started+MOCK_LIMIT;running=true;
    show("mockRunning");render(true);tick();timer=setInterval(tick,250);
  }
  el("mockStart").addEventListener("click",start);
  el("mockRestart").addEventListener("click",()=>show("mockReady"));
  el("mockPrev").addEventListener("click",()=>go(index-1));el("mockNext").addEventListener("click",()=>go(index+1));
  el("mockSubmit").addEventListener("click",()=>{if(!running)return;if(Date.now()>=deadline){tick();return;}if(confirm("確認交卷？尚有 "+(30-answers.size)+" 題未答。")){if(Date.now()>=deadline)tick();else finish("manual");}});
  window.addEventListener("beforeunload",e=>{if(running){e.preventDefault();e.returnValue="";}});
  window.addEventListener("pagehide",()=>{if(running){stop();show("mockReady");}});
  document.addEventListener("visibilitychange",tick);
  renderHistory();show("mockReady");
}
if(typeof document!=="undefined")mountReadingMock();
