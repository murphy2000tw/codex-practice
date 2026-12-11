/* EN-07B: English core-imagery speech, shared by lessons and flashcards.
   Reuses the existing iOS gesture + one-second scheduler without changing it. */
(function(root) {
  "use strict";
  function normalizeEnglishPhrase(value) {
    return String(value ?? "").split(/[／（\u3400-\u9fff]/u)[0].trim().replace(/\s+/g," ");
  }
  function createController(win, doc, scheduler) {
    let active=null, serial=0;
    const supported=()=> Boolean(scheduler && win.speechSynthesis && typeof win.SpeechSynthesisUtterance==="function");
    const say=(status,text)=>{if(status)status.textContent=text;};
    function clearRequest(request) {
      if(!request)return;
      win.clearTimeout(request.startTimer);
      win.clearTimeout(request.endTimer);
      if(request.utterance) {
        request.utterance.onstart=null;
        request.utterance.onend=null;
        request.utterance.onerror=null;
      }
    }
    function stop() {
      ++serial;
      const request=active;active=null;
      clearRequest(request);
      scheduler?.cancel();
      if(supported())try{win.speechSynthesis.cancel();}catch(_error){}
      if(request)say(request.status,"");
    }
    function finish(request,text) {
      if(active!==request)return;
      active=null;
      clearRequest(request);
      say(request.status,text);
    }
    function fail(request,text) {
      if(active!==request)return;
      active=null;
      clearRequest(request);
      try{win.speechSynthesis.cancel();}catch(_error){}
      say(request.status,text);
    }
    function play(value,button,status) {
      // Cancel a previous request including its preparation timer; no queue.
      stop();
      const text=String(value??"").trim();
      if(!text)return false;
      if(!supported()) {
        say(status,"此裝置的瀏覽器不支援英文語音，仍可閱讀教材。");
        return false;
      }
      const request={token:serial,button,status,utterance:null,startTimer:null,endTimer:null};
      active=request;
      say(status,"準備播放…");
      const scheduled=scheduler.schedule(()=>{
        if(active!==request || request.token!==serial) return;
        try{
          const utterance=new win.SpeechSynthesisUtterance(text);
          request.utterance=utterance;
          utterance.lang="en-US";
          utterance.rate=0.9;
          utterance.pitch=1;
          utterance.volume=1;
          const voices=win.speechSynthesis.getVoices?.()||[];
          const english=voices.find(v=>/^en-US$/i.test(v.lang))||voices.find(v=>/^en(?:-|$)/i.test(v.lang));
          if(english)utterance.voice=english;
          utterance.onstart=()=>{
            if(active!==request)return;
            win.clearTimeout(request.startTimer);
            say(status,"播放中…");
            request.endTimer=win.setTimeout(()=>fail(request,"播放逾時，請再試一次。"),30000);
          };
          utterance.onend=()=>finish(request,"播放完成");
          utterance.onerror=()=>fail(request,"無法播放，請確認裝置英文語音設定後再試。");
          request.startTimer=win.setTimeout(()=>fail(request,"語音未開始，請確認裝置英文語音設定後再試。"),5000);
          // Do not cancel again here; iOS can swallow the prepared utterance.
          win.speechSynthesis.speak(utterance);
        }catch(_error){fail(request,"無法播放，請稍後再試。");}
      },button);
      if(!scheduled){finish(request,"語音暫時無法播放，請再試一次。");return false;}
      return true;
    }
    function addButton(parent,label,text,status) {
      const button=doc.createElement("button");
      button.type="button";
      button.className="secondary-button imagery-audio-button";
      button.textContent=label;
      button.setAttribute("aria-label",label+"："+text);
      button.addEventListener("click",()=>play(text,button,status));
      parent.appendChild(button);
      return button;
    }
    function makeControls(parent,phrase,sentence,label="播放片語") {
      const row=doc.createElement("div");
      row.className="imagery-audio-row";
      const status=doc.createElement("p");
      status.className="imagery-audio-status";
      status.setAttribute("role","status");
      status.setAttribute("aria-live","polite");
      if(phrase)addButton(row,label,phrase,status);
      if(sentence)addButton(row,"播放例句",sentence,status);
      // The stop button is available at the current audio location and never reveals
      // any answer on the front of a flashcard.
      const stopButton=doc.createElement("button");
      stopButton.type="button";stopButton.className="secondary-button imagery-audio-button";
      stopButton.textContent="停止語音";
      stopButton.addEventListener("click",stop);
      row.appendChild(stopButton);
      parent.appendChild(row);
      parent.appendChild(status);
      return {row,status};
    }
    win.addEventListener("pagehide",stop);
    win.addEventListener("beforeunload",stop);
    win.addEventListener("hashchange",stop);
    doc.addEventListener("visibilitychange",()=>{if(doc.hidden)stop();});
    doc.addEventListener("click",event=>{if(event.target.closest?.("a[href]"))stop();},true);
    return {play,stop,makeControls,supported,normalizeEnglishPhrase};
  }
  function initLesson(doc,controller) {
    const content=doc.querySelector(".imagery-content[data-lesson]");
    if(!content)return;
    const heading=doc.querySelector(".imagery-hero h1[lang='en']");
    if(heading) {
      const box=doc.createElement("div");
      heading.parentNode.insertBefore(box,heading.nextSibling);
      controller.makeControls(box,heading.textContent.trim(),null,"播放單字");
    }
    content.querySelectorAll("[data-example-id]").forEach(card=>{
      const phrase=normalizeEnglishPhrase(card.querySelector(".imagery-phrase")?.textContent);
      const sentence=card.querySelector(".imagery-sentence")?.textContent.trim();
      if(phrase&&sentence)controller.makeControls(card,phrase,sentence);
    });
  }
  const api={createController,normalizeEnglishPhrase,initLesson};
  if(typeof module!=="undefined"&&module.exports)module.exports=api;
  else {
    const speech=createController(root,root.document,root.EnglishListeningPlayback);
    root.CoreImagerySpeech=speech;
    initLesson(root.document,speech);
  }
})(typeof window!=="undefined"?window:globalThis);
