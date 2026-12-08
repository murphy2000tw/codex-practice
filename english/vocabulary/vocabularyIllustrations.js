// Local artwork paths and curated picture cues live in data/englishVocabularyIllustrationData.js.
function createEnglishVocabularyIllustration(entry) {
  const visual = typeof englishVocabularyIllustrations === "undefined"
    ? null : englishVocabularyIllustrations[entry.word.toLowerCase()];
  if (!Array.isArray(visual)) return null;

  const figure = document.createElement("figure");
  figure.className = "english-vocabulary-picture";
  figure.dataset.pictureType = visual[0];
  if (visual[0] === "asset") {
    const image = document.createElement("img");
    image.src = "../../japanese/" + visual[1];
    image.alt = "";
    image.width = 384;
    image.height = 240;
    image.decoding = "async";
    image.addEventListener("error", () => figure.remove(), { once: true });
    figure.append(image);
  } else {
    const scene = document.createElement("div");
    scene.className = "english-vocabulary-scene";
    scene.setAttribute("aria-hidden", "true");
    if (visual[0] === "color") {
      const swatch = document.createElement("span");
      swatch.className = "english-vocabulary-swatch";
      swatch.style.backgroundColor = visual[1];
      scene.append(swatch);
    } else if (visual[0] === "fridge" || visual[0] === "relation") {
      const ns = "http://www.w3.org/2000/svg";
      const svg = document.createElementNS(ns, "svg");
      svg.setAttribute("viewBox", "0 0 160 94");
      for (const [tag, attributes] of (visual[0] === "fridge" ? [
        ["rect", {x:53,y:8,width:54,height:78,rx:9,fill:"#eaf7ff",stroke:"#20435d","stroke-width":3}],
        ["path", {d:"M54 34h52M64 21v5m0 17v17",stroke:"#20435d","stroke-width":4,"stroke-linecap":"round"}],
        ["path", {d:"M78 19h15m-8-6v13m-5-11 10 10m0-10-10 10",stroke:"#489dd0","stroke-width":1.5}],
      ] : [
        ["rect", {x:55,y:34,width:50,height:32,rx:4,fill:"#91cbe8",stroke:"#22455f","stroke-width":3}],
        ["circle", {cx:visual[1],cy:visual[2],r:8,fill:"#ed775e",stroke:"#703125","stroke-width":2}],
      ])) {
        const shape = document.createElementNS(ns, tag);
        Object.entries(attributes).forEach(([name,value]) => shape.setAttribute(name, value));
        svg.append(shape);
      }
      scene.append(svg);
    } else {
      for (const icon of visual.slice(1)) {
        const item = document.createElement("span");
        item.textContent = icon;
        scene.append(item);
      }
    }
    figure.append(scene);
  }
  if (visual[0] === "context") {
    const caption = document.createElement("figcaption");
    caption.textContent = "例句情境";
    figure.append(caption);
  }
  return figure;
}
