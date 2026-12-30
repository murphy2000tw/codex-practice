/* JP-07: scoped UI for the JP-06 in-memory verb practice engine. */
(function(root) {
  'use strict';
  const DICTIONARY_URL='../japaneseVerbDictionary.json?v=jp04-1';
  const counts=[5,10,20,30,50];
  const el=(tag,cls,text)=>{
    const node=document.createElement(tag);
    if(cls)node.className=cls;
    if(text!==undefined)node.textContent=text;
    return node;
  };
  const button=(text,cls,handler)=>{
    const node=el('button',cls,text);node.type='button';node.addEventListener('click',handler);return node;
  };
  const focus=node=>node?.focus({preventScroll:true});

  function createJapaneseVerbPracticePage(view){
    const host=view.querySelector('[data-verb-practice-content]');
    const P=root.JapaneseVerbPractice;
    let dictionary=null,session=null,controller=null,generation=0,active=false;
    let roundId=null,roundSaved=null,mistakeNotice="";
    let filters=P?P.normalizeFilters():null,mode='choice',count=P?.DEFAULT_COUNT||10;
    const hasActiveRound=()=>Boolean(session&&session.getState().status!=='complete');
    const clear=()=>host.replaceChildren();
    function stop(){
      active=false;generation++;
      controller?.abort();controller=null;session=null;roundId=null;roundSaved=null;mistakeNotice="";clear();
    }
    function error(message,retry){
      clear();
      const p=el('p','status-message',message);p.setAttribute('role','alert');
      host.append(p,button('重新載入','secondary-button',retry));
    }
    async function open(){
      active=true;
      session=null;
      if(!P){
        error('練習程式載入失敗，請重新整理頁面。',()=>root.location.reload());
        return;
      }
      const token=++generation;
      controller?.abort();
      if(dictionary){renderSetup();return;}
      clear();host.append(el('p','status-message','正在載入動詞資料…'));
      controller=new AbortController();
      try{
        const response=await fetch(DICTIONARY_URL,{signal:controller.signal});
        if(!response.ok)throw new Error('Dictionary HTTP '+response.status);
        const data=await response.json();
        P.getPoolInfo(data); // Validate upstream schema before presenting controls.
        if(!active||token!==generation)return;
        dictionary=data;controller=null;
        renderSetup();
      }catch(e){
        if(!active||token!==generation)return;
        controller=null;dictionary=null;
        error('目前無法載入動詞資料，請確認網路連線後再試。',open);
      }
    }
    function renderSetup(){
      if(!active||!dictionary)return;
      session=null;roundId=null;roundSaved=null;mistakeNotice="";clear();
      const panel=el('section','verb-panel');
      const intro=el('p','verb-help','從辭書形練習指定的變化形式。所有篩選都可複選。');
      const info=el('p','verb-pool-info');info.setAttribute('role','status');
      const start=button('開始練習','answer-button verb-start',startRound);
      function update(){
        const stats=P.getPoolInfo(dictionary,filters);
        const effective=Math.min(count,stats.questionCount);
        info.textContent=stats.questionCount
          ? '符合 '+stats.verbCount.toLocaleString()+' 個動詞／'+stats.questionCount.toLocaleString()+' 個題目組合。本回 '+effective+' 題。'+(effective<count?' 題數不足，將縮短本回。':'')
          : '沒有符合條件的題目，請調整篩選。';
        start.disabled=stats.questionCount===0;
      }
      function filterSection(name,title,options){
        const field=el('fieldset','verb-field');
        field.append(el('legend','',title));
        const actions=el('div','verb-filter-actions');
        const checks=el('div','verb-filter-grid');
        const nodes=[];
        function sync(){
          for(const [value,input] of nodes)input.checked=filters[name].includes(value);
          update();
        }
        actions.append(
          button('全選','secondary-button verb-mini',()=>{filters[name]=options.map(x=>x.id);sync();}),
          button('清除','secondary-button verb-mini',()=>{filters[name]=[];sync();})
        );
        for(const op of options){
          const label=el('label','verb-chip');
          const input=el('input');input.type='checkbox';input.name=name;input.value=op.id;
          input.checked=filters[name].includes(op.id);
          input.addEventListener('change',()=>{
            const selected=new Set(filters[name]);
            if(input.checked)selected.add(op.id);else selected.delete(op.id);
            filters[name]=options.map(x=>x.id).filter(x=>selected.has(x));update();
          });
          label.append(input,el('span','',op.label));checks.append(label);nodes.push([op.id,input]);
        }
        field.append(actions,checks);return field;
      }
      panel.append(intro,
        filterSection('levels','程度篩選',P.LEVELS.map(id=>({id,label:id}))),
        filterSection('groups','動詞類別',P.GROUPS),
        filterSection('forms','變化形式',P.FORMS)
      );
      const config=el('div','verb-settings-grid');
      const modeField=el('fieldset','verb-field');modeField.append(el('legend','','練習模式'));
      const modeOptions=el('div','verb-filter-grid');
      for(const [value,labelText] of [['choice','四選一'],['input','自行輸入']]){
        const label=el('label','verb-chip');
        const input=el('input');input.type='radio';input.name='verb-mode';input.value=value;input.checked=mode===value;
        input.addEventListener('change',()=>{if(input.checked)mode=value;});
        label.append(input,el('span','',labelText));modeOptions.append(label);
      }
      modeField.append(modeOptions);
      const countField=el('div','verb-count-field');
      const label=el('label','','每回題數');label.htmlFor='verb-practice-count';
      const select=el('select','verb-select');select.id='verb-practice-count';
      for(const n of counts){const option=el('option','',n+' 題');option.value=String(n);select.append(option);}
      select.value=String(count);
      select.addEventListener('change',()=>{count=Number(select.value);update();});
      countField.append(label,select);config.append(modeField,countField);
      panel.append(config,info,start,button("查看學習紀錄","secondary-button verb-settings-back",()=>root.showJapaneseContentView?.("verbPracticeResults")),el('p','verb-help verb-small','本階段開放 10 種基本變化形式。錯題即時記錄；完成整回才保存成績（此裝置）。'));
      host.append(panel);update();
    }
    function startRound(){
      if(!active||!dictionary)return;
      try{
        session=P.createSession(dictionary,{filters,mode,count});
        roundId=root.crypto?.randomUUID?.() || Date.now()+"-"+Math.random().toString(36).slice(2);
        roundSaved=null;mistakeNotice="";
        renderRound(true);
      }catch(e){
        session=null;
        error('無法建立本回練習，請返回設定後再試。',renderSetup);
      }
    }
    function toSetup(){
      if(hasActiveRound()&&!root.confirm('返回設定會清除本回作答，確定返回？'))return;
      renderSetup();
      focus(view.querySelector('h2'));view.scrollIntoView({block:'start'});
    }
    function renderRound(scroll){
      if(!active||!session)return;
      const state=session.getState();
      if(state.status==='complete'){renderResult();return;}
      clear();
      const q=state.question,f=state.feedback;
      const stats=el('div','verb-round-stats');
      stats.append(el('span','','第 '+state.index+' 題／共 '+state.total+' 題'),
        el('span','','答對 '+state.correct+'／已答 '+state.answered));
      const progress=el('progress','verb-progress');progress.max=state.total;progress.value=state.answered;
      progress.setAttribute('aria-label','作答進度');
      const card=el('article','quiz-card verb-question-card');
      const tags=el('div','verb-tags');
      tags.append(el('span','card-number',q.levels.join('／')),el('span','card-number',P.GROUPS.find(g=>g.id===q.group).label));
      const heading=el('h3','verb-question-heading','請'+(state.mode==='choice'?'選出':'輸入')+'正確的'+q.label);
      heading.tabIndex=-1;
      const word=el('p','verb-word',q.word);word.lang='ja';
      const kana=el('p','verb-kana',q.kana);kana.lang='ja';
      const meaning=el('p','verb-meaning',q.meanings.join('；'));
      card.append(tags,heading,word,kana,meaning);
      let next=null;
      if(state.mode==='choice'){
        const choices=el('div','quiz-options verb-choices');
        for(const choice of q.choices){
          const option=button(choice.word,'quiz-option',()=>submit(choice.id));
          option.lang='ja';option.dataset.choiceId=choice.id;option.disabled=Boolean(f);
          if(f){
            if(choice.word===f.correctWord)option.classList.add('is-correct');
            else if(choice.id===f.selectedChoiceId)option.classList.add('is-wrong');
          }
          choices.append(option);
        }
        card.append(choices);
      }else{
        const form=el('form','verb-input-form');
        const label=el('label','','輸入日文答案');label.htmlFor='verb-practice-answer';
        const input=el('input','verb-answer-input');input.id='verb-practice-answer';input.name='answer';
        input.type='text';input.lang='ja';input.autocomplete='off';input.autocapitalize='off';input.spellcheck=false;
        input.placeholder='漢字或假名';input.disabled=Boolean(f);if(f)input.value=f.submitted;
        const submitButton=el('button','answer-button','確認答案');submitButton.type='submit';submitButton.disabled=Boolean(f);
        let composing=false,imeEnter=false;
        const note=el('p','verb-help');note.setAttribute('role','status');
        input.addEventListener('compositionstart',()=>{composing=true;});
        input.addEventListener('compositionend',()=>{composing=false;});
        input.addEventListener('keydown',e=>{
          if(e.key==='Enter'&&(e.isComposing||e.keyCode===229||composing)){
            imeEnter=true;setTimeout(()=>{imeEnter=false;},0);
          }
        });
        form.addEventListener('submit',e=>{
          e.preventDefault();
          if(composing||imeEnter||f)return;
          if(!input.value.trim()){note.textContent='請先輸入答案。';focus(input);return;}
          submit(input.value);
        });
        form.append(label,input,submitButton,note);card.append(form);
      }
      if(f){
        const feedback=el('div','verb-feedback '+(f.correct?'verb-feedback-correct':'verb-feedback-wrong'));
        feedback.setAttribute('role','status');
        feedback.append(el('strong','',f.correct?'✓ 答對了！':'✗ 答錯了'),
          el('p','','正確答案：'+f.correctWord+'（'+f.correctKana+'）'));
        if(!f.correct && mistakeNotice)feedback.append(el("p","verb-small",mistakeNotice));
        card.append(feedback);
        next=button(state.index===state.total?'查看結果':'下一題','answer-button verb-next',()=>{
          if(session.next().advanced)renderRound(true);
        });
        card.append(next);
      }
      host.append(stats,progress,card,button('返回練習設定','secondary-button verb-settings-back',toSetup));
      if(scroll){focus(heading);card.scrollIntoView({block:'start'});}
      else if(next)focus(next);
    }
    function submit(answer){
      if(!active||!session)return;
      const result=session.submit(answer);
      if(!result.accepted)return;
      const f=result.state.feedback,q=result.state.question;
      if(!f.correct){
        try{
          if(typeof root.recordJapaneseMistake!=="function")throw Error("missing mistake book");
          root.recordJapaneseMistake({module:"grammar",questionType:"verbConjugation",itemId:q.id,relatedId:q.entryId,
            userAnswer:f.submitted,correctAnswer:f.correctWord,verbWord:q.word,verbKana:q.kana,
            verbForm:q.form,verbFormLabel:q.label,verbCorrectKana:f.correctKana,verbMeaning:q.meanings.join("；")});
          mistakeNotice=root.isJapaneseMistakeBookPersistent?.()===false?"錯題僅保留在本頁記憶體。":"已記錄至錯題本。";
        }catch(e){mistakeNotice="錯題儲存失敗；仍可查看本回結果。";}
      }
      const state=result.state;
      if(state.total>0&&state.answered===state.total&&!roundSaved){
        try{
          roundSaved=root.JapaneseVerbPracticeHistory?.save({id:roundId,completedAt:new Date().toISOString(),mode:state.mode,
            total:state.total,correct:state.correct,incorrect:state.incorrect,requestedCount:state.requestedCount,
            accuracy:Math.round(state.accuracy*100),filters:P.normalizeFilters(filters)}) || {saved:false,persistent:false};
        }catch(e){roundSaved={saved:false,persistent:false};}
      }
      renderRound(false);
    }
    function renderResult(){
      if(!active||!session)return;
      clear();
      const summary=session.getSummary();
      const panel=el('section','verb-panel verb-result-panel');
      const title=el('h3','','本回練習完成');title.tabIndex=-1;
      const accuracy=summary.accuracy===null?'—':Math.round(summary.accuracy*100)+'%';
      panel.append(title,el('p','verb-result-score',accuracy),el('p','verb-help','正確率'));
      const stats=el('div','verb-result-stats');
      for(const [label,value] of [['已答',summary.answered],['答對',summary.correct],['答錯',summary.incorrect]]){
        const box=el('div','verb-stat');box.append(el('strong','',value),el('span','',label));stats.append(box);
      }
      panel.append(stats);
      const wrong=summary.records.filter(x=>!x.correct);
      if(wrong.length){
        const list=el('ul','verb-mistakes');list.setAttribute('aria-label','本回錯題');
        panel.append(el('h4','','本回錯題'));
        for(const r of wrong){
          const item=el('li','verb-mistake');
          item.append(el('strong','',r.word+' → '+r.label),el('p','verb-wrong-text','你的答案：'+r.submitted),
            el('p','','正確答案：'+r.correctWord+'（'+r.correctKana+'）'));
          list.append(item);
        }
        panel.append(list);
      }else panel.append(el('p','verb-help','本回沒有錯題。'));
      const actions=el('div','verb-result-actions');
      actions.append(button('再練一回','answer-button',startRound),button('調整練習設定','secondary-button',toSetup));
      actions.append(button("查看學習紀錄","secondary-button",()=>root.showJapaneseContentView?.("verbPracticeResults")));
      panel.append(actions,el('p','verb-help verb-small',roundSaved?.saved?(roundSaved.persistent?"本回成績已儲存至學習紀錄（此裝置）。":"本回成績暫存於頁面記憶體，無法永久保存。"):"本回成績未能保存，仍可查看目前結果。"));
      host.append(panel);focus(title);panel.scrollIntoView({block:'start'});
    }
    return Object.freeze({open,stop,hasActiveRound});
  }
  root.createJapaneseVerbPracticePage=createJapaneseVerbPracticePage;
})(window);
