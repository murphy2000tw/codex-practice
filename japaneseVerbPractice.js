/* JP-06: dynamic verb practice pool and in-memory session.
 * Browser: load japaneseVerbConjugation.js first; Node: require().
 * No DOM, fetch, storage, telemetry, or automatic questions on import.
 */
(function(root,factory){
  'use strict';
  if(typeof module==='object'&&module.exports) module.exports=factory(require('./japaneseVerbConjugation.js'));
  else root.JapaneseVerbPractice=factory(root.JapaneseVerbConjugation);
})(typeof globalThis!=='undefined'?globalThis:this,function(engine){
  'use strict';
  if(!engine || !Array.isArray(engine.FORMS)) throw new Error('JapaneseVerbConjugation must be loaded first');
  const LEVELS=Object.freeze(['N5','N4','補充']);
  const GROUPS=Object.freeze([
    Object.freeze({id:'godan',label:'第一類（五段動詞）'}),
    Object.freeze({id:'ichidan',label:'第二類（一段動詞）'}),
    Object.freeze({id:'irregular',label:'第三類（不規則動詞）'})
  ]);
  const FORMS=Object.freeze(engine.FORMS.filter(f=>!f.context&&f.id!=='dictionary'));
  const MODES=Object.freeze(['choice','input']);
  const DEFAULT_COUNT=10;

  function domainArray(value,allowed,label){
    if(value===undefined)return [...allowed];
    if(!Array.isArray(value)||value.some(v=>!allowed.includes(v)))
      throw new RangeError('Invalid '+label+' filter');
    return [...new Set(value)];
  }
  function normalizeFilters(filters={}){
    if(!filters||typeof filters!=='object'||Array.isArray(filters))throw new TypeError('Invalid filters');
    return {
      levels:domainArray(filters.levels,LEVELS,'level'),
      groups:domainArray(filters.groups,GROUPS.map(g=>g.id),'group'),
      forms:domainArray(filters.forms,FORMS.map(f=>f.id),'form')
    };
  }
  function groupId(e){return e.group==='suru'||e.group==='kuru'?'irregular':e.group;}
  function entriesOf(dictionary){
    if(!dictionary||dictionary.schemaVersion!==1||!Array.isArray(dictionary.entries))
      throw new TypeError('Invalid JP-04 dictionary');
    const seen=new Set();
    for(const e of dictionary.entries){
      if(!e||!Number.isInteger(e.id)||seen.has(e.id)||!['base','expression','review'].includes(e.kind)||
        !['godan','ichidan','suru','kuru'].includes(e.group)||!Array.isArray(e.levels)||!e.levels.length||
        e.levels.some(l=>!LEVELS.includes(l))||!Array.isArray(e.meanings)||!Array.isArray(e.sourceIds))
        throw new TypeError('Invalid or duplicate JP-04 entry');
      seen.add(e.id);
    }
    return dictionary.entries;
  }
  function questionId(entry,form){return 'v'+entry.id+':'+form;}
  // Pair by stable dictionary ID, never by reading or Chinese meaning.
  function collect(dictionary,filters){
    const f=normalizeFilters(filters);
    const result=[];
    for(const e of entriesOf(dictionary)){
      if(e.kind!=='base'||!e.levels.some(l=>f.levels.includes(l))||!f.groups.includes(groupId(e)))continue;
      for(const form of f.forms){
        const answer=engine.conjugate(e,form);
        if(answer.status!=='ready'||!answer.eligible)continue;
        result.push({id:questionId(e,form),entry:e,form,answer});
      }
    }
    return result;
  }
  function getPool(dictionary,filters){
    return collect(dictionary,filters).map(p=>({id:p.id,entryId:p.entry.id,form:p.form,group:groupId(p.entry),levels:[...p.entry.levels]}));
  }
  function getPoolInfo(dictionary,filters){
    const p=getPool(dictionary,filters);
    const verbs=new Set(p.map(q=>q.entryId));
    const groups=Object.fromEntries(GROUPS.map(g=>[g.id,0]));
    const forms=Object.fromEntries(FORMS.map(f=>[f.id,0]));
    for(const q of p){groups[q.group]++;forms[q.form]++;}
    return {questionCount:p.length,verbCount:verbs.size,groups,forms};
  }

  function shuffle(xs,rng){
    const out=[...xs];
    for(let i=out.length-1;i>0;i--){
      const r=rng();
      if(typeof r!=='number'||!Number.isFinite(r)||r<0||r>=1)throw new RangeError('rng must return [0,1)');
      const j=Math.floor(r*(i+1));
      [out[i],out[j]]=[out[j],out[i]];
    }
    return out;
  }
  function choiceOptions(p,rng){
    const correct=p.answer;
    // All distractors are other verified basic forms of the SAME verb.
    // Compare both glyphs and readings against every approved correct variant.
    const accepted=new Set(correct.variants.map(engine.normalizeAnswer));
    const distractors=[];
    const used=new Set(accepted);
    for(const f of FORMS){
      if(f.id===p.form)continue;
      const r=engine.conjugate(p.entry,f.id);
      if(r.status!=='ready'||!r.eligible)continue;
      const keys=r.variants.map(engine.normalizeAnswer);
      if(keys.some(k=>used.has(k)))continue;
      for(const k of keys)used.add(k);
      distractors.push({word:r.word,kana:r.kana,correct:false});
    }
    if(distractors.length<3)return null;
    const all=shuffle([{word:correct.word,kana:correct.kana,correct:true},...shuffle(distractors,rng).slice(0,3)],rng);
    return all.map((x,i)=>({...x,id:'option-'+(i+1)}));
  }
  function clone(x){return JSON.parse(JSON.stringify(x));}

  // A round samples unique verb/form pairs without replacement. No persistence.
  // Choices and correct answer are private until the learner submits.
  function createSession(dictionary,options={}){
    if(!options||typeof options!=='object'||Array.isArray(options))throw new TypeError('Invalid session options');
    const {filters,mode='choice',count=DEFAULT_COUNT,rng=Math.random}=options;
    if(!MODES.includes(mode))throw new RangeError('Invalid practice mode');
    if(!Number.isSafeInteger(count)||count<1)throw new RangeError('count must be a positive integer');
    if(typeof rng!=='function')throw new TypeError('Invalid rng');
    // Snapshot the selected data to prevent caller mutations affecting a live round.
    const candidates=shuffle(collect(dictionary,filters),rng);
    const questions=[];
    for(const c of candidates){
      if(questions.length>=count)break;
      const p={...c,entry:clone(c.entry),answer:clone(c.answer)};
      const choices=mode==='choice'?choiceOptions(p,rng):[];
      if(choices===null)continue; // Never fill with duplicate/ambiguous options.
      questions.push({...p,choices});
    }
    let index=0,completed=questions.length===0;
    const records=[];
    let correctCount=0;
    function state(){
      const total=questions.length,answered=records.length;
      const correct=correctCount;
      const current=completed?null:questions[index];
      const feedback=current&&records.length>index?records[index]:null;
      return clone({status:completed?'complete':feedback?'answered':'question',
        mode,requestedCount:count,availableCount:candidates.length,total,
        shortfall:count-total,index:completed?null:index+1,
        answered,correct,incorrect:answered-correct,
        accuracy:answered?correct/answered:null,
        question:current?{id:current.id,entryId:current.entry.id,sourceIds:current.entry.sourceIds,
          word:current.entry.word,kana:current.entry.kana,meanings:current.entry.meanings,
          levels:current.entry.levels,group:groupId(current.entry),form:current.form,label:current.answer.label,
          choices:current.choices.map(({id,word,kana})=>({id,word,kana}))}:null,
        feedback});
    }
    function submit(answer){
      if(completed)return {accepted:false,reason:'complete',state:state()};
      if(records.length>index)return {accepted:false,reason:'already-answered',state:state()};
      const q=questions[index];
      if(typeof answer!=='string'||engine.normalizeAnswer(answer)==='')
        return {accepted:false,reason:'invalid-answer',state:state()};
      let value=answer,selectedChoiceId=null;
      if(mode==='choice'){
        const choice=q.choices.find(c=>c.id===answer);
        if(!choice)return {accepted:false,reason:'invalid-choice',state:state()};
        selectedChoiceId=choice.id;value=choice.word;
      }
      const checked=engine.checkAnswer(q.entry,q.form,value);
      if(typeof checked.correct!=='boolean')throw new Error('Question no longer eligible: '+q.id);
      if(checked.correct)correctCount++;
      records.push({id:q.id,entryId:q.entry.id,sourceIds:[...q.entry.sourceIds],
        word:q.entry.word,kana:q.entry.kana,form:q.form,label:q.answer.label,
        submitted:value,selectedChoiceId,correct:checked.correct,
        correctWord:q.answer.word,correctKana:q.answer.kana,acceptedAnswers:[...q.answer.variants]});
      return {accepted:true,state:state()};
    }
    function next(){
      if(completed)return {advanced:false,reason:'complete',state:state()};
      if(records.length<=index)return {advanced:false,reason:'unanswered',state:state()};
      index++;
      if(index===questions.length)completed=true;
      return {advanced:true,state:state()};
    }
    function getSummary(){
      const s=state();
      return clone({status:s.status,mode,requestedCount:count,total:s.total,answered:s.answered,
        correct:s.correct,incorrect:s.incorrect,accuracy:s.accuracy,records});
    }
    return Object.freeze({getState:state,submit,next,getSummary});
  }

  return Object.freeze({LEVELS,GROUPS,FORMS,MODES,DEFAULT_COUNT,normalizeFilters,getPool,getPoolInfo,createSession});
});
