/* Independent grammar history avoids old cached modules overwriting new data. */
const EnglishGrammarProgress=(()=>{
  const key="englishGrammarProgress_v1";
  const number=n=>Number.isFinite(n)&&n>=0?Math.floor(n):0;
  function read(){
    try{
      const d=JSON.parse(window.localStorage.getItem(key)||"null");
      if(d?.version===1)return {version:1,sessions:number(d.sessions),questions:number(d.questions),correct:number(d.correct),seconds:number(d.seconds),history:Array.isArray(d.history)?d.history.filter(h=>h&&typeof h.date==="string"&&Number.isInteger(h.total)&&h.total>0&&Number.isInteger(h.correct)&&h.correct>=0&&h.correct<=h.total).slice(0,20):[]};
    }catch{}
    return {version:1,sessions:0,questions:0,correct:0,seconds:0,history:[]};
  }
  function record({mode,topic,total,correct,seconds}){
    if(!Number.isInteger(total)||total<=0||!Number.isInteger(correct)||correct<0||correct>total)return false;
    const d=read();d.sessions++;d.questions+=total;d.correct+=correct;d.seconds+=number(seconds);
    d.history.unshift({date:new Date().toISOString(),mode,topic,total,correct,seconds:number(seconds)});d.history=d.history.slice(0,20);
    try{window.localStorage.setItem(key,JSON.stringify(d));return true;}catch{return false;}
  }
  return {read,record};
})();
