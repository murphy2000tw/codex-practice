/* JP-08: device-local completed round history, independent of the mistake book. */
(function(root,factory){
  'use strict';
  if(typeof module==='object'&&module.exports)module.exports=factory();
  else root.JapaneseVerbPracticeHistory=factory().create(()=>root.localStorage);
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  const KEY='japanese_verb_practice_history_v1';
  const allowed={levels:['N5','N4','補充'],groups:['godan','ichidan','irregular'],forms:['masu','masen','mashita','masenDeshita','nai','nakatta','te','ta','conditionalBa','conditionalTara']};
  const valid=(x)=>{
    if(!x||typeof x.id!=='string'||!x.id||typeof x.completedAt!=='string'||!Number.isFinite(Date.parse(x.completedAt))||
      !['choice','input'].includes(x.mode)||!Number.isInteger(x.total)||x.total<1||
      !Number.isInteger(x.correct)||x.correct<0||x.correct>x.total||x.incorrect!==x.total-x.correct||
      !Number.isInteger(x.requestedCount)||x.requestedCount<x.total||x.accuracy!==Math.round(x.correct/x.total*100))return false;
    return Object.keys(allowed).every(k=>Array.isArray(x.filters?.[k])&&x.filters[k].length&&x.filters[k].every(v=>allowed[k].includes(v)));
  };
  function normalize(x){
    if(!valid(x))return null;
    return {id:x.id,completedAt:x.completedAt,mode:x.mode,total:x.total,correct:x.correct,incorrect:x.incorrect,
      requestedCount:x.requestedCount,accuracy:x.accuracy,filters:Object.fromEntries(Object.keys(allowed).map(k=>[k,[...new Set(x.filters[k])]]))};
  }
  function create(getStorage){
    let memory=[],fallback=false;
    function read(){
      if(!fallback){
        try{
          const storage=getStorage();
          if(!storage)throw Error('unavailable');
          const raw=storage.getItem(KEY);
          const data=raw===null?[]:JSON.parse(raw);
          if(!Array.isArray(data))throw Error('invalid history');
          const seen=new Set();
          memory=data.map(normalize).filter(x=>x&&!seen.has(x.id)&&seen.add(x.id));
        }catch(e){fallback=true;}
      }
      return memory.map(normalize).sort((a,b)=>Date.parse(b.completedAt)-Date.parse(a.completedAt));
    }
    function save(record){
      const item=normalize(record);
      if(!item)return {saved:false,persistent:false};
      const list=read();
      if(!list.some(x=>x.id===item.id))list.push(item);
      memory=list;
      if(!fallback){
        try{getStorage().setItem(KEY,JSON.stringify(list));}
        catch(e){fallback=true;}
      }
      return {saved:true,persistent:!fallback};
    }
    return Object.freeze({read,save,isPersistent:()=>!fallback});
  }
  return Object.freeze({KEY,create,normalize});
});
