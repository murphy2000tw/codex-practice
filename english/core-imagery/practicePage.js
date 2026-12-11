(function(root){
  "use strict";
  function init(doc,win,lessons,content,engine,art,speech,contrasts=[],store,reviewStore){
    const $=id=>doc.getElementById(id);
    const app=$("practiceApp"),error=$("practiceError");
    if(!app)return;
    try{
      if(!Array.isArray(lessons)||!Array.isArray(content)||!engine||!art||!speech)throw Error("Practice data unavailable");
      const cross=!!$("crossCustom"),checks=[];
      const ready=$("practiceReady"),running=$("practiceRunning"),result=$("practiceResult");
      const lessonSelect=$("practiceLesson"),kindSelect=$("practiceKind"),sizeSelect=$("practiceSize");
      const choices=$("practiceChoices"),artBox=$("practiceArt"),feedback=$("practiceFeedback");
      const listen=$("practiceListening"),transcript=$("practiceTranscript"),listenHelp=$("practiceListenHelp"),play=$("practicePlay"),audioStatus=$("practiceAudioStatus");
      const reorder=$("practiceReorder"),placedBox=$("practicePlaced"),tokensBox=$("practiceTokens"),undo=$("practiceUndo"),clear=$("practiceClear"),submit=$("practiceSubmit"),next=$("practiceNext");
      let roundId="",roundSaved=false,roundSequence=0;
      let activeLesson,activeData,deck=[],at=0,answers=[],locked=false,selectedTokens=[],usedTextHint=false;
      const q=()=>deck[at];
      const addOption=(select,value,text)=>{
        const option=doc.createElement("option");option.value=String(value);option.textContent=text;select.appendChild(option);
      };
      const element=(tag,label,cls="")=>{
        const node=doc.createElement(tag);node.textContent=label;if(cls)node.className=cls;return node;
      };
      function setScreen(screen){
        speech.stop();
        ready.hidden=screen!==ready;running.hidden=screen!==running;result.hidden=screen!==result;
      }
      function selectedLesson(){
        return lessons.find(l=>l.lesson===Number(lessonSelect.value))||lessons[0];
      }
      function dataFor(lesson){return content.find(d=>d.lesson===lesson.lesson);}
      function selectedIds(){
        if(!cross)return [selectedLesson().lesson];
        if(lessonSelect.value==="first")return lessons.filter(l=>l.lesson<=12).map(l=>l.lesson);
        if(lessonSelect.value==="last")return lessons.filter(l=>l.lesson>=13).map(l=>l.lesson);
        if(lessonSelect.value==="custom")return checks.filter(c=>c.checked).map(c=>Number(c.value));
        return lessons.map(l=>l.lesson);
      }
      function lessonNames(ids){return ids.map(id=>lessons.find(l=>l.lesson===id)?.word||id).join(" / ");}
      function updateSettings(){
        if(cross){
          $("crossCustom").hidden=lessonSelect.value!=="custom";
          const selected=selectedIds(),count=engine.typeCount(engine.crossBank(lessons,content,selected,contrasts),kindSelect.value);
          const previous=sizeSelect.value;sizeSelect.replaceChildren();
          const sizes=[10,20,30,50].filter(n=>n<=count);
          if(count&&count<10)sizes.push(count);
          for(const n of sizes)addOption(sizeSelect,n,n+" 題");
          sizeSelect.value=sizes.map(String).includes(previous)?previous:String(sizes.includes(20)?20:sizes[0]||"");
          $("practiceStart").disabled=selected.length<2||!count;
          $("practiceBankInfo").textContent=selected.length<2?"請選擇至少兩課。":`已選 ${selected.length} 課，共 ${count} 道可抽取題目。`;
          return;
        }

        const lesson=selectedLesson(),data=dataFor(lesson);
        const count=engine.typeCount(engine.createBank(lesson,data),kindSelect.value);
        const previous=sizeSelect.value;
        sizeSelect.replaceChildren();
        const sizes=(kindSelect.value==="mixed"?[10,20]:[5,10]).filter(n=>n<count);
        for(const n of sizes)addOption(sizeSelect,n,`${n} 題`);
        addOption(sizeSelect,"all",`全部 ${count} 題`);
        const valid=[...sizes.map(String),"all"];
        sizeSelect.value=valid.includes(previous)?previous:(valid.includes("10")?"10":valid[0]);
        $("practiceBankInfo").textContent=`Lesson ${String(lesson.lesson).padStart(2,"0")} · ${lesson.word}，${kindSelect.value==="mixed"?"七種題型":engine.labels[kindSelect.value]}共 ${count} 道可抽取題目。`;
        $("practiceLessonLink").href=lesson.page;
      }
      function drawReorder(){
        const question=q();
        placedBox.replaceChildren();tokensBox.replaceChildren();
        if(!selectedTokens.length)placedBox.appendChild(element("span","尚未選擇單字","imagery-placed-placeholder"));
        for(const id of selectedTokens){
          const token=question.tokens.find(t=>t.id===id);
          placedBox.appendChild(element("span",token.text,"imagery-placed-token"));
        }
        for(const token of question.tokens){
          const button=element("button",token.text,"secondary-button imagery-token-button");
          button.type="button";button.lang="en";
          button.disabled=locked||selectedTokens.includes(token.id);
          button.addEventListener("click",()=>{
            if(locked||selectedTokens.includes(token.id))return;
            selectedTokens.push(token.id);drawReorder();
            // Preserve keyboard operation after replacing the token buttons.
            const available=Array.from(tokensBox.children).find(b=>!b.disabled);
            (available||submit).focus?.();
          });
          tokensBox.appendChild(button);
        }
        undo.disabled=locked||selectedTokens.length===0;
        clear.disabled=locked||selectedTokens.length===0;
        submit.disabled=locked||selectedTokens.length!==question.tokens.length;
      }
      function drawChoices(question){
        choices.replaceChildren();choices.classList.toggle("imagery-image-choice-grid",question.choices?.some(c=>c.art)===true);
        for(const [i,choice] of (question.choices||[]).entries()){
          const button=element("button","","imagery-choice");
          button.type="button";
          button.setAttribute("data-choice-id",choice.id);
          const label=element("span",String.fromCharCode(65+i),"imagery-choice-letter");
          button.appendChild(label);
          if(choice.art){
            const picture=element("span","","imagery-choice-art");
            picture.innerHTML=art.render(choice.art.layout);
            picture.setAttribute("aria-hidden","true");
            button.setAttribute("aria-label",String.fromCharCode(65+i)+"："+choice.art.alt);
            button.appendChild(picture);
          }else{
            const text=element("span",choice.label,"imagery-choice-label");
            if(/[A-Za-z]/.test(choice.label)&&!/[\u3400-\u9fff]/u.test(choice.label))text.lang="en";
            button.appendChild(text);
          }
          button.addEventListener("click",()=>answer(choice.id));
          choices.appendChild(button);
        }
      }
      function draw(focus=true){
        speech.stop();
        const question=q();
        locked=false;selectedTokens=[];usedTextHint=false;
        $("practiceCounter").textContent=`${cross?"跨課綜合":activeLesson.word} · 第 ${at+1} / ${deck.length} 題`;
        $("practiceProgress").max=deck.length;$("practiceProgress").value=at+1;
        $("practiceTypeLabel").textContent=engine.labels[question.kind];
        $("practicePrompt").textContent=question.prompt;
        $("practiceSecondary").hidden=!question.secondary;
        $("practiceSecondary").textContent=question.secondary||"";
        $("practiceHint").hidden=!question.hint;
        $("practiceHint").textContent=question.hint||"";
        artBox.hidden=!question.art;
        artBox.innerHTML=question.art?art.render(question.art.layout):"";
        if(question.art)artBox.setAttribute("aria-label",question.art.alt);else artBox.removeAttribute("aria-label");
        listen.hidden=!question.audio;audioStatus.textContent="";
        transcript.hidden=true;transcript.textContent="";listenHelp.hidden=false;listenHelp.setAttribute("aria-expanded","false");
        play.disabled=false;
        reorder.hidden=question.kind!=="reorder";
        choices.hidden=question.kind==="reorder";
        drawChoices(question);
        if(question.kind==="reorder")drawReorder();
        else {placedBox.replaceChildren();tokensBox.replaceChildren();}
        feedback.hidden=true;feedback.replaceChildren();feedback.className="imagery-practice-feedback";
        next.disabled=true;next.textContent=at+1===deck.length?"查看結果":"下一題";
        if(focus)$("practicePrompt").focus();
      }
      function answer(response){
        if(locked||running.hidden)return;
        const question=q(),scored=engine.evaluate(question,response);
        if(!scored)return;
        speech.stop();locked=true;
        answers.push({...scored,kind:question.kind,id:question.id,prompt:question.prompt,secondary:question.secondary||"",hint:question.hint||"",explanation:question.explanation,usedTextHint,lesson:question.lesson,crossLessons:question.crossLessons||[question.lesson]});
        if(question.kind==="reorder")drawReorder();
        else for(const button of Array.from(choices.children)){
          const id=button.getAttribute("data-choice-id");
          button.disabled=true;
          if(id===question.answer) {
            button.classList.add("imagery-choice-correct");
            button.appendChild(element("span","正確答案","imagery-choice-state"));
          }else if(id===response) {
            button.classList.add("imagery-choice-wrong");
            button.appendChild(element("span","你的選擇","imagery-choice-state"));
          }
        }
        listenHelp.hidden=true;
        feedback.className="imagery-practice-feedback "+(scored.correct?"is-correct":"is-wrong");
        feedback.appendChild(element("strong",scored.correct?"答對了！":"再想想，這題答錯了。"));
        feedback.appendChild(element("p","正確答案："+scored.answer));
        feedback.appendChild(element("p",question.explanation));
        if(cross)feedback.appendChild(element("p","相關課程："+lessonNames(question.crossLessons)));
        feedback.hidden=false;next.disabled=false;next.focus();
      }
      function start(){
        activeLesson=selectedLesson();activeData=dataFor(activeLesson);
        if(cross){
          const ids=selectedIds();if(ids.length<2)return;
          deck=engine.createCrossRound(lessons,content,ids,contrasts,kindSelect.value,sizeSelect.value);
        }else deck=engine.createRound(activeLesson,activeData,kindSelect.value,sizeSelect.value);
        roundId=Date.now().toString(36)+"-"+(++roundSequence)+"-"+Math.random().toString(36).slice(2);roundSaved=false;
        at=0;answers=[];setScreen(running);draw();
      }
      function showResult(){
        const summary=engine.summary(answers);
        if(!roundSaved&&answers.length===deck.length){
          roundSaved=true;
          let ok=!!store?.recordRound({id:roundId,mode:cross?"cross":"single",lessons:[...new Set(deck.flatMap(q=>q.crossLessons||[q.lesson]))],kind:kindSelect.value,answers});
          let wrongOK=!!reviewStore;
          for(const a of answers.filter(r=>!r.correct)){
            const q=deck.find(q=>q.id===a.id);
            const passage=[q.hint,q.art?.alt?"圖片："+q.art.alt:"",q.choices?"選項："+q.choices.map(c=>c.art?.alt||c.label).join("；"):"",q.tokens?"待排列："+q.tokens.map(t=>t.text).join(" / "):""].filter(Boolean).join("\n");
            if(!reviewStore?.record("core-imagery",a.id,[q.prompt,q.secondary].filter(Boolean).join(" — "),a.answer,a.explanation,passage,a.userAnswer,q.audio||""))wrongOK=false;
          }
          if($("practiceSaveStatus"))$("practiceSaveStatus").textContent=ok&&wrongOK?"已保存本輪學習紀錄及錯題。":"部分紀錄未能儲存，請確認瀏覽器儲存空間或權限。";
        }
        setScreen(result);
        $("practiceSummary").textContent=`${cross?"跨課綜合":activeLesson.word}：答對 ${summary.correct} / ${summary.total} 題（${summary.accuracy}%），答錯 ${summary.wrong} 題。`;
        const help=answers.filter(r=>r.usedTextHint).length;
        $("practiceHelpSummary").hidden=!help;
        $("practiceHelpSummary").textContent=help?`有 ${help} 題聽音題使用文字提示。本輪正確率包含這些練習題，不代表純聽力成績。`:"";
        const scores=$("practiceTypeScores");
        scores.replaceChildren();
        for(const t of engine.TYPES){
          const rows=answers.filter(r=>r.kind===t.id);
          if(rows.length)scores.appendChild(element("li",`${t.label}：${rows.filter(r=>r.correct).length} / ${rows.length}`));
        }
        if(cross){
          const scores=$("crossLessonScores");scores.replaceChildren();
          for(const l of lessons){
            const rows=answers.filter(r=>r.lesson===l.lesson);
            if(rows.length)scores.appendChild(element("li",l.word+"："+rows.filter(r=>r.correct).length+" / "+rows.length));
          }
        }
        const review=$("practiceReview");
        review.replaceChildren();
        const wrong=answers.filter(r=>!r.correct);
        if(!wrong.length)review.appendChild(element("p","本輪全數答對！"));
        else for(const a of wrong){
          const card=element("article","","imagery-practice-review-card");
          card.appendChild(element("h4",engine.labels[a.kind]+"｜"+a.prompt));
          if(cross)card.appendChild(element("p","相關課程："+lessonNames(a.crossLessons)));
          if(a.secondary)card.appendChild(element("p",a.secondary));
          if(a.hint)card.appendChild(element("p",a.hint));
          card.appendChild(element("p","你的答案："+a.userAnswer));
          card.appendChild(element("p","正確答案："+a.answer));
          card.appendChild(element("p",a.explanation));
          review.appendChild(card);
        }
        $("practiceReviewDetails").open=wrong.length>0;
        if(!cross)$("practiceResultLesson").href=activeLesson.page;
        $("practiceResultTitle").focus();
      }
      function returnReady(){
        deck=[];answers=[];at=0;locked=false;setScreen(ready);updateSettings();$("practiceReadyTitle").focus?.();
      }
      const url=new URLSearchParams(win.location.search);
      const initial=lessons.find(l=>l.lesson===Number(url.get("lesson")))||lessons[0];
      if(!cross)for(const l of lessons)addOption(lessonSelect,l.lesson,`Lesson ${String(l.lesson).padStart(2,"0")} · ${l.word}`);
      addOption(kindSelect,"mixed",cross?"跨課綜合（七種題型）":"單課綜合（七種題型）");
      for(const t of engine.TYPES)addOption(kindSelect,t.id,t.label);
      if(cross){
        for(const l of lessons){
          const label=element("label","");const input=doc.createElement("input");
          input.type="checkbox";input.value=String(l.lesson);input.checked=l.lesson<=2;
          input.addEventListener("change",updateSettings);checks.push(input);
          label.appendChild(input);label.appendChild(element("span"," "+l.word));$("crossLessonChecks").appendChild(label);
        }
        $("crossSelectAll").addEventListener("click",()=>{checks.forEach(c=>c.checked=true);updateSettings();});
        $("crossClearAll").addEventListener("click",()=>{checks.forEach(c=>c.checked=false);updateSettings();});
        lessonSelect.value="all";
      }else lessonSelect.value=String(initial.lesson);
      kindSelect.value="mixed";sizeSelect.value=cross?"20":"10";updateSettings();
      lessonSelect.addEventListener("change",()=>{
        if(!cross)try{
          const params=new URLSearchParams(win.location.search);
          params.set("lesson",String(selectedLesson().lesson).padStart(2,"0"));
          win.history.replaceState(null,"",win.location.pathname+"?"+params.toString());
        }catch(_error){}
        updateSettings();
      });
      kindSelect.addEventListener("change",()=>{sizeSelect.value="";updateSettings();});
      $("practiceStart").addEventListener("click",start);
      play.addEventListener("click",()=>{if(q()?.audio&&!running.hidden)speech.play(q().audio,play,audioStatus);});
      $("practiceStop").addEventListener("click",()=>speech.stop());
      listenHelp.addEventListener("click",()=>{
        if(!q()?.audio||locked)return;
        usedTextHint=true;transcript.textContent=q().audio;transcript.hidden=false;listenHelp.setAttribute("aria-expanded","true");
      });
      undo.addEventListener("click",()=>{if(!locked){selectedTokens.pop();drawReorder();}});
      clear.addEventListener("click",()=>{if(!locked){selectedTokens=[];drawReorder();}});
      submit.addEventListener("click",()=>answer(selectedTokens.slice()));
      next.addEventListener("click",()=>{if(locked){if(at+1===deck.length)showResult();else{at++;draw();}}});
      $("practiceQuit").addEventListener("click",()=>{
        if(win.confirm("確定結束本輪？本輪尚未完成的練習不計分。"))returnReady();
      });
      $("practiceRetry").addEventListener("click",start);
      $("practiceBack").addEventListener("click",returnReady);
      app.hidden=false;error.hidden=true;
    }catch(_error){
      speech?.stop();app.hidden=true;error.hidden=false;
    }
  }
  const api={init};
  if(typeof module!=="undefined"&&module.exports)module.exports=api;
  else init(root.document,root,root.CoreImageryCards,root.CoreImageryPracticeData,root.CoreImageryPracticeEngine,root.CoreImageryArt,root.CoreImagerySpeech,root.CoreImageryCrossData,root.CoreImageryProgress,typeof EnglishReview!=="undefined"?EnglishReview:null);
})(typeof window!=="undefined"?window:globalThis);
