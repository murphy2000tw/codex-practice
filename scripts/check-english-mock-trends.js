"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const read = name => fs.readFileSync(path.join(__dirname, "../english", name), "utf8");
const listening = "englishListeningMockResults_v1";
const reading = "englishGeptReadingMockResults_v1";
const data = new Map();
const put = (key, value) => data.set(key, JSON.stringify(value));
const storage = {
  getItem: key => data.get(key) ?? null,
  setItem: (key, value) => data.set(key, value),
  removeItem: key => data.delete(key)
};

class Element {
  constructor(tag) {
    this.tag = tag;
    this.children = [];
    this.listeners = {};
    this.style = {};
    this.textContent = "";
  }
  get text() { return this.textContent + this.children.map(c => c.text).join(" "); }
  addEventListener(key, handler) { this.listeners[key] = handler; }
  click() { this.listeners.click(); }
  append(...nodes) { this.children.push(...nodes); }
  replaceChildren(...nodes) { this.children = nodes; }
  querySelector(tag) { return this.children.find(child => child.tag === tag); }
  setAttribute() {}
  scrollIntoView() {}
  focus() {}
}

const elements = new Map();
function get(id) {
  if (!elements.has(id)) elements.set(id, new Element("div"));
  return elements.get(id);
}
const document = {
  getElementById: get, createElement: tag => new Element(tag),
  querySelector: selector => get(selector.slice(1)), querySelectorAll: () => [],
  addEventListener() {}
};
const events = {};
const window = { localStorage: storage, addEventListener: (key, fn) => { events[key] = fn; } };
const page = vm.createContext({ window, document });
const audio = get("listeningScores"), text = get("readingScores");
const update = key => events.storage({ key });
const progress = read("progress/index.html");
for (const id of ["mockTrends", "listeningTrends", "readingTrends", "listeningScores", "readingScores"]) {
  assert.ok(progress.includes('id="' + id + '"'));
}
assert.match(progress, /mockTrends\.js/);
assert.match(progress, /quiz\.html\?type=geptFullMock/);
assert.match(progress, /reading\/gept-mock\.html/);
assert.match(read("reading/gept-mock.html"), /progress\/#readingTrends/);

// Exercise both controllers' actual history writers against the same storage.
const exam = vm.createContext({
  window, document, localStorage: storage, geptVocabulary: [], EnglishListeningPlayback: { cancel() {} },
  recordEnglishLearningSession() {}, confirm: () => true, setInterval() {}, clearInterval() {}
});
const source = read("listening/listeningPage.js");
const boundary = source.lastIndexOf("listeningModeButtons.forEach((button) => {");
assert.ok(boundary > 0);
vm.runInContext(source.slice(0, boundary), exam);
vm.runInContext(`
  mockResults = mockSectionDefinitions.flatMap(section =>
    Array.from({length: section.targetCount}, (_, i) => ({
      type: section.type, item: {options: []}, result: i ? "correct" : "wrong"
    })));
  mockCorrectCount = 26;
  renderMockCompletePanel();
`, exam);
assert.match(get("listeningContent").text, /查看聽力成績趨勢/);
assert.equal(vm.runInContext("createMockTrendsLink().href", exam), "../progress/#listeningTrends");
get("mockResult").append(new Element("details"));
for (const script of ["readingQuestions", "geptReadingMockData", "geptReadingMock"]) {
  vm.runInContext(read("reading/" + script + ".js"), exam);
}
get("mockStart").click();
get("mockSubmit").click();

const before = [...data];
storage.setItem = storage.removeItem = () => assert.fail("Unexpected history write");
vm.runInContext(read("progress/mockTrends.js"), page);
assert.match(audio.text, /最新 26\/30（86.7%）/);
assert.match(audio.text, /看圖辨義 4\/5/);
assert.match(audio.text, /短文聽解 4\/5/);
assert.match(text.text, /最新 0\/30（0%）/);
assert.match(text.text, /未答 30 題/);
assert.match(text.text, /段落填空 0\/8/);
assert.match(text.text, /閱讀理解 0\/12/);
assert.match(text.text, /再完成一次/);
assert.equal(get("emptyProgressNotice").hidden, true);
assert.deepEqual([...data], before);

const date = i => new Date(Date.UTC(2026, 0, 1, 0, i)).toISOString();
const row = (i, correct) => ({ date: date(i), correct, seconds: 65 });
const first = JSON.parse(data.get(reading))[0];
const full = { ...row(2, 30), sections: first.sections.map(s => ({ ...s, correct: s.total, wrong: 0, unanswered: 0 })) };
put(reading, [{ ...first, date: date(1) }, full, { ...row(3, 10), sections: full.sections }]);
update(reading);
assert.match(text.text, /3 次總正確率 44.4%/);
assert.match(text.text, /各題型累計答對率（2 次）/);
assert.match(text.text, /段落填空 8\/16 50%/);
put(reading, [row(2, 21), row(1, 30), row(4, 24), row(3, 18), null, row(8, 31)]);
update(reading);
assert.match(text.text, /最新 24\/30（80%）/);
assert.match(text.text, /提高 20 個百分點/);
assert.match(text.text, /4 次總正確率 77.5% · 最高 100%/);
assert.match(text.text, /沒有完整的題型明細/);
assert.match(text.text, /已略過/);
assert.match(text.text, /1 分 5 秒/);
assert.deepEqual(text.querySelector("ol").children.map(c => c.children[0].text), ["100%", "70%", "60%", "80%"]);
text.querySelector("details").open = true;
put(listening, { attempts: [
  { startedAt: date(1), totalQuestions: 10, correctCount: 10, accuracy: 0 },
  { startedAt: date(2), finishedAt: date(4), totalQuestions: 30, correctCount: 15, accuracy: 99 },
  { finishedAt: "bad", totalQuestions: 30, correctCount: 29 },
  { finishedAt: date(9), totalQuestions: 0, correctCount: 0 }
] });
events.pageshow({ persisted: true });
assert.equal(text.querySelector("details").open, true);
assert.match(audio.text, /降低 50 個百分點/);
assert.match(audio.text, /2 次總正確率 62.5% · 最高 100%/);
assert.match(audio.text, /2 分 0 秒/);
assert.equal(audio.querySelector("ol").children[1].children[1].children[0].style.height, "50%");
put(reading, Array.from({ length: 60 }, (_, i) => row(i, i < 40 ? 30 : 12)));
put(listening, { attempts: Array.from({ length: 60 }, (_, i) =>
  ({ finishedAt: date(i), correctCount: 0, totalQuestions: 30 })) });
update(null);
assert.match(text.text, /20 次總正確率 40% · 最高 40%/);
assert.match(text.text, /與上次相同/);
assert.equal(text.querySelector("ol").children.length, 5);
assert.equal(audio.querySelector("details").querySelector("ol").children.length, 50);
data.set(reading, "{");
update(reading);
assert.match(text.text, /無法辨識/);
assert.match(audio.text, /50 次總正確率 0%/);
assert.equal(data.get(reading), "{");
data.clear();
update(null);
assert.match(audio.text, /尚無成績/);
assert.match(text.text, /尚無成績/);
storage.getItem = () => { throw Error("storage unavailable"); };
update(null);
assert.match(audio.text, /無法讀取/);
assert.match(text.text, /無法讀取/);
console.log("PASS: real mock history writers, trends, sections, limits, refresh, invalid/unavailable storage and read-only behavior (simulated DOM).");
