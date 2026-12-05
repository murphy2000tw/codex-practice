"use strict";

window.createShoSenseiSentenceExam = function (view) {
  const area = view.querySelector("[data-sho-exam-content]");
  const title = view.querySelector("h2");
  const roundSize = 10;
  let bankRequest, generation = 0, round = [], cursor = 0, phase = "setup";

  function element(tag, text, className) {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    if (className) node.className = className;
    return node;
  }

  function button(label, action, primary = false) {
    const node = element("button", label, primary ? "answer-button" : "secondary-button");
    node.type = "button";
    node.addEventListener("click", action);
    return node;
  }

  function show(card, focus = card.querySelector("h3")) {
    area.replaceChildren(card);
    if (focus) {
      if (focus.tagName === "H3") focus.tabIndex = -1;
      focus.focus({ preventScroll: true });
    }
  }

  function shuffle(values) {
    const copy = [...values];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function loadBank() {
    if (!bankRequest) {
      const url = new URL("shoSenseiSentencePractice.json?v=1", view.ownerDocument.baseURI);
      bankRequest = fetch(url).then(response => {
        if (!response.ok) throw new Error("Question bank unavailable");
        return response.json();
      }).then(bank => {
        if (!Array.isArray(bank)) throw new Error("Invalid question bank");
        return bank;
      }).catch(error => {
        bankRequest = null;
        throw error;
      });
    }
    return bankRequest;
  }

  function makeRound(bank) {
    const unique = [...new Map(bank.map(q => [q.id, q])).values()];
    const from = source => unique.filter(q => q.source === source);
    const textbook = from("課本原句");
    const star = shuffle(textbook.filter(q => Number.isInteger(q.starIndex)))[0];
    const draw = shuffle([
      ...(star ? [star] : []),
      ...shuffle(textbook.filter(q => q !== star)).slice(0, star ? 3 : 4),
      ...shuffle(from("手寫原句")).slice(0, 2),
      ...shuffle(from("新編例句")).slice(0, 4),
    ]);
    if (draw.length !== roundSize) throw new Error("Not enough questions");
    return draw.map(q => {
      const original = q.parts.map((_, i) => i);
      const order = shuffle(original);
      if (order.every((value, index) => q.parts[value] === q.parts[index])) order.push(order.shift());
      return { q, order, selected: [] };
    });
  }

  function setup() {
    generation++;
    phase = "setup";
    round = [];
    cursor = 0;
    const card = element("article", undefined, "quiz-card sho-sentence-card");
    card.append(
      element("h3", "測驗說明"),
      element("p", "每回 10 題，不限時。依中文意思排列全部詞塊，★ 題也要排完整。交卷前可回上一題修改；交卷後才顯示分數、正解與錯題解析。"),
      button("開始測驗", startRound, true)
    );
    show(card, title);
  }

  async function startRound() {
    if (phase === "loading") return;
    phase = "loading";
    const ticket = ++generation;
    const status = element("p", "正在載入題庫…");
    status.setAttribute("role", "status");
    area.replaceChildren(status);
    try {
      const bank = await loadBank();
      if (generation !== ticket || view.hidden) return;
      round = makeRound(bank);
      cursor = 0;
      phase = "question";
      renderQuestion();
    } catch {
      if (generation !== ticket || view.hidden) return;
      bankRequest = null;
      phase = "setup";
      const card = element("article", undefined, "quiz-card sho-sentence-card");
      card.append(element("h3", "題庫暫時無法載入"), button("重試", startRound, true));
      show(card);
    }
  }

  function renderQuestion(focusSelector) {
    const { q, order, selected } = round[cursor];
    const card = element("article", undefined, "quiz-card sho-sentence-card");
    const progress = element("p", `第 ${cursor + 1} 題／共 ${round.length} 題`, "category-count");
    const slots = element("div", undefined, "sho-sentence-pieces sho-sentence-slots");
    slots.setAttribute("role", "group");
    slots.setAttribute("aria-label", "已排列的詞塊");
    function fixed(text) {
      const node = element("span", text);
      node.lang = "ja";
      slots.append(node);
    }
    if (q.prefix) fixed(q.prefix);
    q.parts.forEach((_, index) => {
      const tile = selected[index];
      const star = index === q.starIndex;
      const cell = tile === undefined ? element("span", star ? "★" : "＿", "sho-sentence-slot")
        : button(q.parts[tile], () => {
          selected.splice(index, 1);
          renderQuestion(`[data-sho-exam-tile="${tile}"]`);
        });
      if (tile !== undefined) {
        cell.lang = "ja";
        if (star) cell.setAttribute("aria-label", `★ ${q.parts[tile]}`);
      }
      if (star) cell.classList.add("sho-sentence-star");
      slots.append(cell);
    });
    if (q.suffix) fixed(q.suffix);

    const tiles = element("div", undefined, "sho-sentence-pieces");
    tiles.setAttribute("role", "group");
    tiles.setAttribute("aria-label", "可選詞塊");
    for (const i of order) {
      const choice = button(q.parts[i], () => {
        if (selected.includes(i)) return;
        selected.push(i);
        renderQuestion(selected.length === q.parts.length ? "[data-sho-exam-next]"
          : "[data-sho-exam-tile]:not(:disabled)");
      });
      choice.dataset.shoExamTile = i;
      choice.lang = "ja";
      choice.disabled = selected.includes(i);
      tiles.append(choice);
    }

    const clear = button("清除重排", () => {
      selected.length = 0;
      renderQuestion("[data-sho-exam-tile]");
    });
    clear.disabled = !selected.length;
    const edit = element("div", undefined, "sho-sentence-pieces");
    edit.append(clear);
    const actions = element("div", undefined, "sho-exam-actions");
    const prev = button("上一題", () => {
      if (cursor === 0) return;
      cursor--;
      renderQuestion();
    });
    prev.disabled = cursor === 0;
    const last = cursor + 1 === round.length;
    const next = button(last ? "準備交卷" : "下一題", () => {
      if (selected.length !== q.parts.length) return;
      if (last) {
        if (round.every(answer => answer.selected.length === answer.q.parts.length)) renderSubmit();
      } else {
        cursor++;
        renderQuestion();
      }
    }, true);
    next.dataset.shoExamNext = "";
    next.disabled = selected.length !== q.parts.length;
    actions.append(prev, next);
    card.append(progress, element("h3", q.meaning), slots, tiles, edit, actions);
    show(card, focusSelector ? card.querySelector(focusSelector) : undefined);
  }

  function renderSubmit() {
    phase = "submit";
    const card = element("article", undefined, "quiz-card sho-sentence-card");
    const actions = element("div", undefined, "sho-exam-actions");
    actions.append(button("返回修改", () => {
      phase = "question";
      renderQuestion();
    }), button("確認交卷", renderResults, true));
    card.append(element("h3", "交卷確認"), element("p", `已完成 ${round.length} 題。交卷後就不能修改答案。`), actions);
    show(card);
  }

  function renderResults() {
    if (phase !== "submit") return;
    phase = "results";
    const wrong = round.map(({ q, selected }, index) => ({ q, index, answer: selected.map(i => q.parts[i]) }))
      .filter(({ q, answer }) => !q.parts.every((part, index) => part === answer[index]));
    const correct = round.length - wrong.length;
    const card = element("article", undefined, "quiz-card sho-sentence-card");
    const score = element("p", `${correct}／${round.length} 題答對（${correct * 10} 分）`, "sho-sentence-answer");
    const report = element("div", undefined, "sho-exam-mistakes");
    report.append(element("h4", "錯題訂正"));
    if (!wrong.length) report.append(element("p", "全部答對，沒有錯題。"));
    for (const { q, index, answer } of wrong) {
      const item = element("article", undefined, "sho-exam-mistake");
      item.append(element("h5", `第 ${index + 1} 題：${q.meaning}`));
      for (const [label, parts] of [["你的答案：", answer], ["正確答案：", q.parts]]) {
        const line = element("p", label);
        const value = element("span", (q.prefix || "") + parts.join("") + (q.suffix || ""));
        value.lang = "ja";
        line.append(value);
        item.append(line);
      }
      item.append(element("p", q.hint));
      report.append(item);
    }
    const actions = element("div", undefined, "sho-sentence-pieces");
    actions.append(button("再測一回", setup, true));
    card.append(element("h3", "本回成績"), score, report, actions);
    show(card);
  }

  return {
    open: setup,
    stop() { generation++; phase = "setup"; round = []; area.replaceChildren(); },
    hasUnsubmittedAnswers() {
      return (phase === "question" || phase === "submit") && round.some(answer => answer.selected.length);
    },
  };
};
