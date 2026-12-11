(function(){
  "use strict";
  const store=window.CoreImageryProgress;
  if(!store)return;
  const buttons=[];
  for(const article of document.querySelectorAll("[data-example-id]")){
    const get=selector=>article.querySelector(selector)?.textContent.trim()||"";
    const item={id:article.getAttribute("data-example-id"),phrase:get(".imagery-phrase"),sentence:get(".imagery-sentence"),translation:get(".imagery-translation")};
    const button=store.favoriteButton(document,item);buttons.push(button);article.appendChild(button);
  }
  const refresh=()=>buttons.forEach(b=>b.refreshFavorite());
  window.addEventListener("pageshow",refresh);window.addEventListener("storage",refresh);
})();
