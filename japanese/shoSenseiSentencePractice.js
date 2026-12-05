"use strict";

window.createShoSenseiSentencePractice = function (view) {
  const area = view.querySelector("[data-sho-sentence-content]");
  const title = view.querySelector("h2");
  const filter = view.querySelector("select");
  let bankRequest;
  let generation = 0;
  let round = [], cursor = 0, correct = 0, selected = [], order = [], solved = false;
  let feedback = "", showHint = false;
  const focus = node => node?.focus({ preventScroll: true });
  const element = (tag, value, classes) => {
    const el = document.createElement(tag);
    if (classes) el.className = classes;
    if (value !== undefined) el.textContent = value;
    return el;
  };
  const button = (label, action, primary = false) => {
    const el = element("button", label, primary ? "answer-button" : "secondary-button");
    el.type = "button";
    el.addEventListener("click", action);
    return el;
  };
  function shuffle(values) {
    const copy = [...values];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }
  function load() {
    if (!bankRequest) {
      const url = new URL("shoSenseiSentencePractice.json?v=1", view.ownerDocument.baseURI);
      bankRequest = fetch(url).then(response => {
        if (!response.ok) throw new Error("Question bank unavailable");
        return response.json();
      }).then(bank => {
        if (!Array.isArray(bank) || !bank.length) throw new Error("Empty question bank");
        return bank;
      }).catch(error => {
        bankRequest = null;
        throw error;
      });
    }
    return bankRequest;
  }
  function resetQuestion() {
    const q = round[cursor];
    selected = [];
    solved = false;
    feedback = "";
    showHint = false;
    const original = q.parts.map((_, i) => i);
    order = shuffle(original);
    if (order.every((value, index) => value === index)) order.push(order.shift());
  }
  function render() {
    const q = round[cursor];
    const card = element("article", undefined, "quiz-card sho-sentence-card");
    if (!q) {
      const heading = element("h3", "本回練習完成");
      heading.tabIndex = -1;
      card.append(heading, element("p", "已完成 " + correct + " 題。"), button("再練一回", start, true));
      area.replaceChildren(card);
      focus(heading);
      return;
    }
    const progress = element("p", `第 ${cursor + 1} 題／共 ${round.length} 題 ・ ${q.source} ・ ${q.pattern}`, "category-count");
    progress.tabIndex = -1;
    progress.dataset.shoSentenceProgress = "";
    const prompt = element("h3", q.meaning);
    const line = element("div", undefined, "sho-sentence-pieces sho-sentence-slots");
    line.setAttribute("aria-label", "已排列的詞塊");
    line.setAttribute("role", "group");
    if (q.prefix) {
      const prefix = element("span", q.prefix);
      prefix.lang = "ja";
      line.append(prefix);
    }
    for (let index = 0; index < q.parts.length; index++) {
      const tile = selected[index];
      const star = q.starIndex === index;
      const label = tile === undefined ? (star ? "★" : "＿") : q.parts[tile];
      const cell = tile === undefined || solved
        ? element("span", label, "sho-sentence-slot")
        : button(label, () => {
          selected.splice(index, 1);
          feedback = "";
          render();
          focus(area.querySelector(`[data-sho-tile="${tile}"]`));
        });
      if (tile !== undefined) cell.lang = "ja";
      if (star) cell.classList.add("sho-sentence-star");
      line.append(cell);
    }
    if (q.suffix) {
      const suffix = element("span", q.suffix);
      suffix.lang = "ja";
      line.append(suffix);
    }
    const pieces = element("div", undefined, "sho-sentence-pieces");
    pieces.setAttribute("role", "group");
    pieces.setAttribute("aria-label", "可選詞塊");
    for (const index of order) {
      const choice = button(q.parts[index], () => {
        if (selected.includes(index) || solved) return;
        selected.push(index);
        feedback = "";
        render();
        focus(area.querySelector("[data-sho-tile]:not(:disabled), [data-sho-confirm]:not(:disabled)"));
      });
      choice.lang = "ja";
      choice.dataset.shoTile = index;
      choice.disabled = solved || selected.includes(index);
      pieces.append(choice);
    }
    const status = element("div", feedback, "sho-sentence-feedback");
    status.setAttribute("role", "status");
    status.setAttribute("aria-live", "polite");
    status.tabIndex = -1;
    const actions = element("div", undefined, "sho-sentence-pieces");
    if (solved) {
      const answer = element("p", (q.prefix || "") + q.parts.join("") + (q.suffix || ""), "sho-sentence-answer");
      answer.lang = "ja";
      answer.dataset.shoSentenceAnswer = "";
      status.replaceChildren(document.createTextNode("答對了！"), answer, element("span", q.hint));
      actions.append(button(cursor + 1 < round.length ? "下一題" : "完成本回", () => {
        cursor++;
        if (cursor < round.length) resetQuestion();
        render();
        focus(area.querySelector("[data-sho-sentence-progress]"));
      }, true));
    } else {
      const confirm = button("確認答案", () => {
        if (selected.length !== q.parts.length || solved) return;
        solved = selected.every((idx, i) => q.parts[idx] === q.parts[i]);
        if (solved) correct++;
        else feedback = "順序還不對，可以點已選詞塊退回，再試一次。";
        render();
        focus(area.querySelector("[role='status']"));
      }, true);
      confirm.dataset.shoConfirm = "";
      confirm.disabled = selected.length !== q.parts.length;
      const clear = button("清除重排", () => {
        selected = [];
        feedback = "";
        render();
        focus(area.querySelector("[data-sho-tile]"));
      });
      clear.disabled = !selected.length;
      actions.append(confirm, clear, button(showHint ? "隱藏提示" : "看提示", () => {
        showHint = !showHint;
        render();
        focus(area.querySelector("[data-sho-hint-toggle]"));
      }));
      actions.lastElementChild.dataset.shoHintToggle = "";
    }
    card.append(progress, prompt, line, pieces, actions);
    if (showHint && !solved) card.append(element("p", q.hint));
    card.append(status);
    area.replaceChildren(card);
  }
  async function start() {
    const ticket = ++generation;
    area.replaceChildren(element("p", "正在載入題庫…"));
    try {
      const bank = await load();
      if (ticket !== generation || view.hidden) return;
      round = filter.value
        ? shuffle(bank.filter(q => q.source === filter.value)).slice(0, 10)
        : shuffle([
          ...shuffle(bank.filter(q => q.source === "課本原句")).slice(0, 4),
          ...shuffle(bank.filter(q => q.source === "手寫原句")).slice(0, 2),
          ...shuffle(bank.filter(q => q.source === "新編例句")).slice(0, 4),
        ]);
      cursor = 0;
      correct = 0;
      if (round.length) resetQuestion();
      render();
      focus(title);
    } catch {
      if (ticket !== generation || view.hidden) return;
      area.replaceChildren(element("p", "題庫暫時無法載入。"), button("重試", start, true));
    }
  }
  filter.addEventListener("change", start);
  return { start, stop() { generation++; } };
};
