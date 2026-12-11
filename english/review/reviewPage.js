"use strict";
const labels={"core-imagery":"英文核心意象",grammar:"英文文法",vocabulary:"單字",articles:"冠詞",article:"冠詞",reading:"閱讀",cloze:"填空","reading-mock":"GEPT 閱讀模擬","vocabulary-listening":"單字聽力練習","vocabulary-listening-test":"單字聽力測驗","listening:vocabulary":"單字聽力","listening:sentence":"句子聽力","listening:qa":"問答聽力","listening:geptPicture":"看圖辨義","listening:geptQuestionResponse":"GEPT 問答","listening:geptConversation":"簡短對話","listening:geptShortTalk":"短文聽解"};
const catalog=[];
for(const w of geptVocabulary)catalog.push({category:"vocabulary",id:w.id,question:w.word,answer:w.meaning,explanation:w.example+"\n"+w.translation});
for(const a of window.articleQuestions||[])for(const category of ["article","articles"])catalog.push({category,id:a.id,question:a.blankSentence||a.sentence,answer:a.answer,explanation:a.explanation});
for(const q of window.fillBlankQuestions||[])catalog.push({category:"cloze",id:q.id,question:q.blankSentence||q.sentence,answer:q.answer,explanation:q.explanation+"\n"+q.translation});
for(const a of window.readingQuestions||[])for(const q of a.questions)catalog.push({category:"reading",id:q.id,question:q.question,answer:q.answer,explanation:q.explanation,passage:a.title+"\n"+a.passage});
const el=id=>document.getElementById(id),node=(tag,text)=>{const n=document.createElement(tag);n.textContent=text;return n;};
const button=(text,fn)=>{const b=node("button",text);b.type="button";b.className="secondary-button";b.addEventListener("click",fn);return b;};
function stopReviewAudio(){
  window.EnglishListeningPlayback?.cancel();
  window.speechSynthesis?.cancel();
}
function audioButton(text){
  if(!text||!window.speechSynthesis||typeof window.SpeechSynthesisUtterance!=="function")return null;
  const b=button("播放英文",()=>{
    stopReviewAudio();
    window.EnglishListeningPlayback.schedule(()=>{
      const speech=new window.SpeechSynthesisUtterance(text);speech.lang="en-US";speech.rate=0.9;window.speechSynthesis.speak(speech);
    },b);
  });return b;
}
window.addEventListener("pagehide",stopReviewAudio);
document.addEventListener("visibilitychange",()=>{if(document.hidden)stopReviewAudio();});
let mode="words",all=false,limit=30,filter="all";let notice="";
const coreStore=window.CoreImageryProgress;
try{const params=new URLSearchParams(window.location.search);if(params.get("mode")==="core")mode="core";if(params.get("mode")==="wrong"){mode="wrong";filter=params.get("category")||"all";}}catch{}
function render(){
  stopReviewAudio();
  const saved=EnglishReview.listWords(geptVocabulary),wrong=EnglishReview.listWrong(catalog),core=coreStore?.listFavorites()||[];
  el("reviewWords").textContent="生字本 ("+saved.length+")";el("reviewWrong").textContent="錯題本 ("+wrong.length+")";
  el("reviewCore").textContent="核心意象收藏 ("+core.length+")";el("reviewCore").setAttribute("aria-pressed",String(mode==="core"));
  el("reviewWords").setAttribute("aria-pressed",String(mode==="words"));el("reviewWrong").setAttribute("aria-pressed",String(mode==="wrong"));
  el("wordControls").hidden=mode==="wrong";el("reviewSearchAll").hidden=mode!=="words";el("wrongControls").hidden=mode!=="wrong";
  const category=el("reviewCategory"),types=[...new Set(wrong.map(r=>r.category))];
  if(filter!=="all"&&!types.includes(filter))filter="all";
  category.replaceChildren(...["all",...types].map(t=>{const o=node("option",t==="all"?"全部":labels[t]||t);o.value=t;return o;}));category.value=filter;
  const q=el("reviewSearch").value.trim().toLowerCase();
  const rows=mode==="words"?(all?geptVocabulary:saved).filter(w=>!q||(w.word+" "+w.meaning).toLowerCase().includes(q)):mode==="core"?core.filter(r=>!q||(r.phrase+" "+r.sentence+" "+r.translation+" "+r.meaning).toLowerCase().includes(q)):wrong.filter(r=>filter==="all"||r.category===filter);
  el("reviewSearchAll").textContent=all?"只顯示已收藏":"搜尋全部單字";
  el("reviewStatus").textContent=(notice?notice+"｜":"")+"共 "+rows.length+" 筆";notice="";
  const list=el("reviewList");list.replaceChildren();
  for(const r of rows.slice(0,limit)){
    const card=node("article","");card.className="review-entry";
    if(mode==="words"){
      card.append(node("h3",r.word+" · "+r.partOfSpeech));const audio=audioButton(r.word);if(audio)card.append(audio);
      const detail=node("details","");detail.append(node("summary","顯示中文與例句"),node("p",r.meaning+"\n"+r.example+"\n"+r.translation));card.append(detail);
      card.append(button(EnglishReview.isSaved(r.id)?"移出生字本":"加入生字本",()=>{notice=EnglishReview.toggleWord(r.id)?"已更新收藏":"儲存失敗";render();}));
    }else if(mode==="core"){
      card.append(node("h3",r.phrase+" · "+coreStore.WORDS[r.lesson-1]));
      const audio=audioButton(r.sentence);if(audio)card.append(audio);
      const detail=node("details","");detail.append(node("summary","顯示例句與中文"),node("p",[r.meaning,r.sentence,r.translation].filter(Boolean).join("\n")));card.append(detail);
      const link=node("a","返回本課");link.href="../core-imagery/"+coreStore.lessonPage(r.lesson);link.className="secondary-button";card.append(link);
      card.append(button("取消收藏",()=>{notice=coreStore.toggleFavorite(r)?"已更新收藏":"儲存失敗";render();}));
    }else{
      const listening=(r.category==="core-imagery"&&!!r.audio)||r.category.startsWith("listening:")||r.category==="vocabulary-listening"||r.category==="vocabulary-listening-test";
      const audio=audioButton(r.audio||(r.category==="vocabulary-listening"?r.answer:r.category==="vocabulary-listening-test"?r.question:null));
      card.append(node("p",(labels[r.category]||r.category)+"｜累計錯 "+r.wrongCount+" 次"),node("h3",listening&&audio?"請先聽音訊，回想正確答案":r.question));if(audio)card.append(audio);
      if(r.passage)card.append(node("p",r.passage));
      const detail=node("details","");detail.append(node("summary","顯示答案與解析"),node("p","正解："+r.answer));if(listening)detail.append(node("p","題目："+r.question));if(r.userAnswer)detail.append(node("p","上次答案："+r.userAnswer));if(r.explanation)detail.append(node("p",r.explanation));card.append(detail);
      card.append(button("已複習",()=>{notice=EnglishReview.markReviewed(r)?"已移出待複習清單":"儲存失敗";render();}));
      if(r.category==="vocabulary"&&geptVocabulary.some(w=>w.id===r.id))card.append(button(EnglishReview.isSaved(r.id)?"移出生字本":"加入生字本",()=>{notice=EnglishReview.toggleWord(r.id)?"已更新收藏":"儲存失敗";render();}));
    }
    list.append(card);
  }
  if(!rows.length)list.append(node("p",mode==="words"?"沒有符合的單字。可搜尋全部單字並加入生字本。":mode==="core"?"尚無核心意象收藏，請在課程或圖卡加入。":"目前沒有待複習的錯題。"));
  el("reviewMore").hidden=rows.length<=limit;
}
el("reviewWords").addEventListener("click",()=>{mode="words";limit=30;render();});
el("reviewCore").addEventListener("click",()=>{mode="core";limit=30;render();});
el("reviewWrong").addEventListener("click",()=>{mode="wrong";limit=30;render();});
el("reviewSearch").addEventListener("input",()=>{limit=30;render();});el("reviewSearchAll").addEventListener("click",()=>{all=!all;limit=30;render();});
el("reviewCategory").addEventListener("change",e=>{filter=e.target.value;limit=30;render();});el("reviewMore").addEventListener("click",()=>{limit+=30;render();});
window.addEventListener("pageshow",render);window.addEventListener("storage",render);render();
