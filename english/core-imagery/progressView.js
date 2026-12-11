(function(){
  "use strict";
  const store=window.CoreImageryProgress,root=document.getElementById("coreImageryProgress");
  if(!store||!root)return;
  const labels={"image-to-phrase":"看圖選字","phrase-to-image":"看字選圖",cloze:"填空",compare:"辨析",context:"情境", "listen-to-image":"聽音選圖",reorder:"重組",mixed:"綜合"};
  const node=(t,text)=>{const n=document.createElement(t);n.textContent=text;return n;};
  const rate=r=>r.total?Math.round(r.correct/r.total*100)+"%":"—";
  function render(){
    const data=store.read();
    const grid=document.getElementById("coreImageryStats");grid.replaceChildren();
    for(const [label,value] of [["完成輪數",data.sessions+" 次"],["累計題數",data.total+" 題"],["答對",data.correct+" 題"],["正確率",rate(data)],["收藏",store.listFavorites().length+" 筆"]]){
      const article=node("article","");article.className="progress-stat-card";const span=node("span",label);span.className="progress-stat-label";article.append(span,node("strong",value));grid.append(article);
    }
    const lessons=document.getElementById("coreImageryLessons");lessons.replaceChildren();
    for(const [i,word] of store.WORDS.entries()){
      const r=data.lessonStats[i+1],tr=node("tr",""),td=node("td",""),a=node("a",word);a.href="../core-imagery/"+store.lessonPage(i+1);td.append(a);
      tr.append(td,node("td",String(r.total)),node("td",String(r.correct)),node("td",rate(r)));lessons.append(tr);
    }
    const types=document.getElementById("coreImageryTypes");types.replaceChildren();
    for(const kind of store.kinds){const r=data.typeStats[kind],tr=node("tr","");tr.append(node("td",labels[kind]),node("td",String(r.total)),node("td",String(r.correct)),node("td",rate(r)));types.append(tr);}
    const history=document.getElementById("coreImageryHistory");history.replaceChildren();
    if(!data.history.length)history.append(node("p","尚無完成的核心意象練習。"));
    for(const r of data.history.slice(0,20)){
      const p=node("p",new Date(r.date).toLocaleString("zh-TW")+"｜"+(r.mode==="cross"?"跨課":"單課")+" · "+(labels[r.kind]||"綜合")+"｜"+r.lessons.map(i=>store.WORDS[i-1]).join(" / ")+"｜"+r.correct+"/"+r.total+"（"+rate(r)+"）"+(r.textHints?"｜文字提示 "+r.textHints+" 題":""));history.append(p);
    }
    if(data.sessions>0)document.getElementById("emptyProgressNotice").hidden=true;
  }
  window.addEventListener("pageshow",render);window.addEventListener("storage",render);render();
})();
