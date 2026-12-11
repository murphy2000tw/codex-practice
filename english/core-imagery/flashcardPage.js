(function(root) {
  "use strict";
  function shuffled(items,rand=Math.random) {
    const deck=items.slice();
    for(let i=deck.length-1;i>0;i--) {
      const j=Math.floor(rand()*(i+1));
      [deck[i],deck[j]]=[deck[j],deck[i]];
    }
    return deck;
  }
  function parseLesson(value,lessons) {
    const index=Number(value);
    return lessons.find(lesson=>index===lesson.lesson)||lessons[0];
  }
  function createDeck(lesson,order,rand=Math.random) {
    return order==="random"?shuffled(lesson.cards,rand):lesson.cards.slice();
  }
  function init(doc,win,lessons,art,speech,store) {
    const $=id=>doc.getElementById(id);
    const app=$("flashcardApp"), error=$("flashcardError");
    if(!app)return;
    try{
      if(!Array.isArray(lessons)||!lessons.length||!art||!speech)throw Error("Flashcard data unavailable");
      const select=$("flashcardLesson"), order=$("flashcardOrder"), count=$("flashcardCount"), progress=$("flashcardProgress");
      const heading=$("flashcardHeading"), artBox=$("flashcardArt"), answer=$("flashcardAnswer"), prompt=$("flashcardPrompt");
      const flip=$("flashcardFlip"), previous=$("flashcardPrevious"), next=$("flashcardNext"), restart=$("flashcardRestart"), lessonLink=$("flashcardLessonLink");
      const url=new URLSearchParams(win.location.search);
      let lesson=parseLesson(url.get("lesson"),lessons), deck=[],position=0,revealed=false;
      lessons.forEach(item=>{
        const option=doc.createElement("option");
        option.value=String(item.lesson);option.textContent=`Lesson ${String(item.lesson).padStart(2,"0")} · ${item.word}`;
        select.appendChild(option);
      });
      select.value=String(lesson.lesson);
      function drawAnswer() {
        const card=deck[position];
        $("flashcardPhrase").textContent=card.phrase;
        $("flashcardMeaning").textContent=card.meaning;
        $("flashcardSentence").textContent=card.sentence;
        $("flashcardTranslation").textContent=card.translation;
        const audio=$("flashcardAudio");
        audio.replaceChildren();
        speech.makeControls(audio,card.phrase,card.sentence);
        if(store&&$("flashcardFavorite"))$("flashcardFavorite").replaceChildren(store.favoriteButton(doc,card));
      }
      function setFace(value,focus=false) {
        speech.stop();
        revealed=value;
        answer.hidden=!value;prompt.hidden=value;
        flip.setAttribute("aria-expanded",String(value));
        flip.textContent=value?"翻回圖片":"翻面看答案";
        heading.textContent=value?"答案與例句":"觀察圖片";
        if(value)drawAnswer();
        else {
          $("flashcardPhrase").textContent="";
          $("flashcardMeaning").textContent="";
          $("flashcardSentence").textContent="";
          $("flashcardTranslation").textContent="";
          $("flashcardAudio").replaceChildren();
          $("flashcardFavorite")?.replaceChildren();
        }
        if(focus)heading.focus();
      }
      function render(focus=false) {
        const card=deck[position];
        setFace(false);
        count.textContent=`第 ${String(lesson.lesson).padStart(2,"0")} 課 · ${lesson.word}　${position+1} / ${deck.length}`;
        progress.max=deck.length;progress.value=position+1;
        artBox.innerHTML=art.render(card.layout);
        artBox.setAttribute("aria-label",card.alt);
        previous.disabled=position===0;
        next.disabled=position===deck.length-1;
        next.textContent=position===deck.length-1?"本輪最後一張":"下一張";
        lessonLink.href=lesson.page;
        if(focus)heading.focus();
      }
      function reset(focus=false) {
        deck=createDeck(lesson,order.value);
        position=0;
        render(focus);
      }
      select.addEventListener("change",()=>{
        lesson=parseLesson(select.value,lessons);
        // Update the link for bookmarks without reloading the deck.
        try {
          const params=new URLSearchParams(win.location.search);
          params.set("lesson",String(lesson.lesson).padStart(2,"0"));
          win.history.replaceState(null,"",`${win.location.pathname}?${params.toString()}`);
        }catch(_error){}
        reset();
      });
      order.addEventListener("change",()=>reset());
      flip.addEventListener("click",()=>setFace(!revealed));
      previous.addEventListener("click",()=>{if(position>0){position--;render(true);}});
      next.addEventListener("click",()=>{if(position+1<deck.length){position++;render(true);}});
      restart.addEventListener("click",()=>reset(true));
      const refreshFavorite=()=> $("flashcardFavorite")?.firstElementChild?.refreshFavorite?.();
      win.addEventListener?.("pageshow",refreshFavorite);win.addEventListener?.("storage",refreshFavorite);
      reset();
      app.hidden=false;
      error.hidden=true;
    }catch(_error){
      speech?.stop();
      app.hidden=true;error.hidden=false;
    }
  }
  const api={shuffled,parseLesson,createDeck,init};
  if(typeof module!=="undefined"&&module.exports)module.exports=api;
  else init(root.document,root,root.CoreImageryCards,root.CoreImageryArt,root.CoreImagerySpeech,root.CoreImageryProgress);
})(typeof window!=="undefined"?window:globalThis);
