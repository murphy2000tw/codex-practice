"use strict";
const assert = require("node:assert/strict");
const vm = require("node:vm");
const fs = require("node:fs");
const path = require("node:path");
const read = file => fs.readFileSync(path.join(__dirname, "../english", file), "utf8");

for (const file of [
  "grammar/index", "reading/gept-mock", "vocabulary/index", "vocabulary/quiz",
  "vocabulary/listening-quiz", "core-imagery/practice", "core-imagery/cross-practice",
  ...["articles", "reading", "listening", "fill-in-the-blank"].flatMap(dir =>
    [dir + "/practice", dir + "/quiz"])
]) assert.match(read(file + ".html"), /href="\.\.\/answer-feedback\.css\?v=/, file);

class Element {
  constructor() {
    this.children = [];
    this.events = {};
    this.attrs = {};
    this.className = "";
    this.classList = new Set();
    this.classList.remove = (...names) => names.forEach(name => this.classList.delete(name));
    this.classList.toggle = (name, on) => on ? this.classList.add(name) : this.classList.delete(name);
  }
  setAttribute(key, value) { this.attrs[key] = value; }
  addEventListener(key, fn) { this.events[key] = fn; }
  append(...nodes) { this.children.push(...nodes); }
  replaceChildren(...nodes) { this.children = nodes; }
  click() { this.events.click(); }
  focus() {}
}
const ids = new Map();
function get(id) {
  if (!ids.has(id)) ids.set(id, new Element());
  return ids.get(id);
}
const document = {
  getElementById: get, querySelector: selector => get(selector.slice(1)),
  querySelectorAll: () => [], createElement: () => new Element()
};
const context = vm.createContext({
  document, window: { setTimeout() {}, fillBlankQuestions: [{answer: "go"}] },
  EnglishListeningPlayback: { cancel() {}, guard: fn => fn, unlock() {} },
  geptVocabulary: []
});
const run = src => vm.runInContext(src, context);
for (const file of ["grammarData", "grammarProgress", "grammarPage"]) run(read("grammar/" + file + ".js"));
const choices = () => get("grammarOptions").children;
const correct = () => run("ENGLISH_GRAMMAR_TOPICS[0].questions")
  .find(q => q.question === get("grammarQuestion").textContent).answer;
get("grammarPractice").click();
for (const right of [false, true, false, true, true, false]) {
  const answer = correct();
  assert(choices().every(b => b.className === "grammar-choice"));
  assert.equal(get("grammarFeedback").className, "grammar-feedback");
  const picked = choices().find(b => (b.textContent === answer) === right);
  picked.click();
  for (const b of choices()) {
    const state = b.textContent === answer ? " is-correct" : b === picked ? " is-wrong" : "";
    assert.equal(b.className, "grammar-choice" + state);
    assert.equal(b.attrs["aria-pressed"], String(b === picked));
  }
  assert.match(get("grammarFeedback").textContent, right ? /^答對！[^。]/ : /^答錯/);
  get("grammarNext").click();
}
get("grammarRetry").click();
get("grammarQuiz").click();
for (let i = 0; i < 6; i++) {
  const answer = correct();
  choices().find(b => (b.textContent === answer) === (i === 0)).click();
  assert(choices().every(b => b.className === "grammar-choice"));
  assert.equal(get("grammarFeedback").textContent, "已作答，完成後顯示解析。");
  get("grammarNext").click();
}
const review = get("grammarReview").children;
assert.match(review[0].children[1].className, /is-correct/);
assert.match(review[1].children[1].className, /is-wrong/);
assert.match(review[1].children[2].className, /is-correct/);

run(read("fill-in-the-blank/fillBlankPracticeOnlyPage.js"));
const input = get("fillBlankAnswerInput");
for (const value of ["no", "go"]) {
  assert.equal(input.classList.size, 0);
  input.value = value;
  get("checkFillBlankAnswer").click();
  assert(input.classList.has(value === "go" ? "is-correct" : "is-wrong"));
  get("nextFillBlankQuestion").click();
}

const source = read("listening/listeningPage.js");
run(source.slice(0, source.lastIndexOf("listeningModeButtons.forEach((button) => {")));
const buttons = [new Element(), new Element()];
get("listeningContent").querySelectorAll = () => buttons;
context.buttons = buttons;
run('mockPhase="running";mockQuestions=selectMockQuestions();');
for (let i = 0; i < 2; i++) {
  const key = run("getItemAnswer(mockQuestions["+i+"].item,mockQuestions["+i+"].type)");
  buttons[0].dataset = { answer: key };
  buttons[1].dataset = { answer: "wrong" };
  run("handleMockAnswer(buttons["+i+"],mockQuestions["+i+"])");
  buttons.forEach((b, j) => {
    assert.equal(b.disabled, true);
    assert.equal(b.attrs["aria-pressed"], String(i === j));
    assert.equal(b.classList.size, 0);
  });
}
assert.equal(run("mockCorrectCount"), 1);
const results = run("createMockResultList()").children;
assert.match(results[0].children[0].children[0].className, /is-correct/);
assert.match(results[1].children[0].children[0].className, /is-wrong/);
assert.match(results[1].children[0].children[1].className, /is-correct/);
run("applyListeningAnswerFeedback(buttons[1], buttons[0].dataset.answer)");
assert(buttons[0].classList.has("is-correct"));
assert(buttons[1].classList.has("is-wrong"));
console.log("PASS: stylesheet links, grammar, cloze reset, listening mock isolation and review (simulated DOM)");
