// Read the two existing histories without loading a quiz controller or saving a session.
(function () {
  "use strict";

  const listening = {
    key: "englishListeningMockResults_v1", target: "listeningScores", limit: 50,
    parts: [
      ["geptPicture", "看圖辨義"], ["geptQuestionResponse", "問答"],
      ["geptConversation", "簡短對話"], ["geptShortTalk", "短文聽解"]
    ]
  };
  const reading = {
    key: "englishGeptReadingMockResults_v1", target: "readingScores", limit: 20,
    parts: [[0, "詞彙"], [1, "段落填空"], [2, "閱讀理解"]]
  };
  const exams = [listening, reading];
  const count = n => Number.isInteger(n) && n >= 0;
  const rate = row => 100 * row.correct / row.total;
  const percent = row => Number(rate(row).toFixed(1)) + "%";
  const score = row => row.correct + "/" + row.total;
  const timestamp = value => typeof value === "string" ? Date.parse(value) : NaN;
  const sum = rows => rows.reduce((acc, row) => ({
    correct: acc.correct + row.correct, total: acc.total + row.total
  }), { correct: 0, total: 0 });

  function normalize(exam, record) {
    const audio = exam === listening;
    const correct = audio ? record?.correctCount : record?.correct;
    // The listening controller can issue a shorter paper if a pool is incomplete.
    const total = audio ? record?.totalQuestions : 30;
    const started = timestamp(record?.startedAt);
    const finished = timestamp(audio ? record?.finishedAt : record?.date);
    const date = audio && !Number.isFinite(finished) ? started : finished;
    if (!Number.isFinite(date) || !count(correct) || !count(total) ||
        !total || total > 30 || correct > total) return null;

    const seconds = audio ? Math.round((finished - started) / 1000) : record.seconds;
    const unanswered = record.unanswered;
    const parts = exam.parts.map(([key, label]) => {
      const part = record.sections?.[key];
      if (!part || !count(part.correct) || !count(part.total) || part.correct > part.total ||
          (!audio && part.label !== label)) return null;
      return { correct: part.correct, total: part.total };
    });
    // Keep old totals even if section details are missing or inconsistent.
    const breakdown = parts.every(Boolean) ? sum(parts) : null;
    return {
      correct, total, date: new Date(date),
      seconds: count(seconds) ? seconds : null,
      unanswered: !audio && count(unanswered) && unanswered <= total - correct ? unanswered : null,
      parts: breakdown?.total === total && breakdown.correct === correct ? parts : null
    };
  }

  function read(exam) {
    let raw;
    try {
      raw = window.localStorage.getItem(exam.key);
    } catch {
      return { rows: [], notice: "無法讀取本機成績，請確認瀏覽器儲存設定。" };
    }
    if (raw === null) return { rows: [] };
    try {
      const saved = JSON.parse(raw);
      const entries = exam === listening ? saved?.attempts : saved;
      if (!Array.isArray(entries)) throw new Error("Invalid history");
      const rows = entries.map(item => normalize(exam, item)).filter(Boolean)
        .sort((a, b) => b.date - a.date);
      const notice = rows.length < entries.length ? "已略過格式不完整的成績。" : "";
      return { rows: rows.slice(0, exam.limit), notice };
    } catch {
      return { rows: [], notice: "無法辨識本機成績格式，原始紀錄仍保留。" };
    }
  }

  function node(tag, text = "", className = "") {
    const el = document.createElement(tag);
    el.textContent = text;
    el.className = className;
    return el;
  }

  function comparison(latest, previous) {
    if (!previous) return "再完成一次就能比較成績。";
    const delta = Number((rate(latest) - rate(previous)).toFixed(1));
    if (!delta) return "正確率與上次相同";
    return "比上次" + (delta > 0 ? "提高 " : "降低 ") + Math.abs(delta) + " 個百分點";
  }

  function chart(rows) {
    const recent = rows.slice(0, 5).reverse();
    const plot = node("ol", "", "mock-plot");
    plot.setAttribute("aria-label", "每次正確率，由舊到新");
    for (const row of recent) {
      const column = node("li");
      const track = node("div", "", "mock-track");
      const bar = node("div");
      bar.style.height = rate(row) + "%";
      track.setAttribute("aria-hidden", "true");
      track.append(bar);
      column.append(node("strong", percent(row)), track,
        node("span", (row.date.getMonth() + 1) + "/" + row.date.getDate()));
      plot.append(column);
    }
    return plot;
  }

  function breakdown(container, exam, rows) {
    const detailed = rows.filter(row => row.parts);
    if (!detailed.length) {
      container.append(node("p", "這些紀錄沒有完整的題型明細。"));
      return;
    }
    container.append(node("h4", "各題型累計答對率（" + detailed.length + " 次）"));
    exam.parts.forEach(([, label], i) => {
      const result = sum(detailed.map(row => row.parts[i]));
      const line = node("div", "", "mock-part");
      line.append(node("span", label), node("span", score(result)),
        node("strong", result.total ? percent(result) : "—"));
      container.append(line);
    });
  }

  function history(exam, rows) {
    const details = node("details");
    details.append(node("summary", "查看歷次成績（" + rows.length + " 次）"));
    const list = node("ol", "", "mock-history");
    for (const row of rows) {
      const item = node("li");
      item.append(node("strong", row.date.toLocaleString("zh-TW")));
      const result = [score(row) + "（" + percent(row) + "）"];
      if (row.unanswered !== null) result.push("未答 " + row.unanswered + " 題");
      if (row.seconds !== null) result.push(Math.floor(row.seconds / 60) + " 分 " + row.seconds % 60 + " 秒");
      item.append(node("div", result.join(" · ")));
      if (row.parts) item.append(node("div", row.parts.map((part, i) =>
        exam.parts[i][1] + " " + score(part)).join("、")));
      list.append(item);
    }
    details.append(list);
    return details;
  }

  function renderExam(exam) {
    const container = document.getElementById(exam.target);
    const expanded = container.querySelector("details")?.open;
    const { rows, notice } = read(exam);
    container.replaceChildren();
    if (notice) container.append(node("p", notice));
    if (!rows.length) {
      if (!notice) container.append(node("p", "尚無成績。完成第一次模擬測驗後，就能在這裡查看結果。"));
      return Boolean(notice);
    }
    const [latest, previous] = rows;
    const best = rows.reduce((a, b) => rate(a) >= rate(b) ? a : b);
    container.append(
      node("p", "最新 " + score(latest) + "（" + percent(latest) + "）", "mock-latest"),
      node("p", latest.date.toLocaleDateString("zh-TW") + " · " + comparison(latest, previous)),
      node("p", rows.length + " 次總正確率 " + percent(sum(rows)) + " · 最高 " + percent(best))
    );
    if (previous) container.append(node("h4", "最近 " + Math.min(5, rows.length) + " 次正確率（由舊到新）"), chart(rows));
    breakdown(container, exam, rows);
    const log = history(exam, rows);
    log.open = Boolean(expanded);
    container.append(log);
    return true;
  }

  function render() {
    const hasScores = exams.map(renderExam).some(Boolean);
    if (hasScores) document.getElementById("emptyProgressNotice").hidden = true;
  }

  render();
  window.addEventListener("pageshow", event => { if (event.persisted) render(); });
  window.addEventListener("storage", event => {
    if (event.key === null || exams.some(exam => exam.key === event.key)) render();
  });
})();
