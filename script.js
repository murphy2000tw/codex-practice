const VOCABULARY_CARD_COUNT = 10;
const GRAMMAR_CARD_COUNT = 5;
const VOCABULARY_URL = window.JAPANESE_VOCABULARY_URL || "vocabulary.json";
const GRAMMAR_URL = window.JAPANESE_GRAMMAR_URL || "grammar.json";
const SENTENCE_COMPOSITION_URL = window.JAPANESE_SENTENCE_COMPOSITION_URL || "japaneseSentenceCompositionQuestions.json";

const JAPANESE_VOCAB_SEEN_COUNTS_KEY = "japanese_vocab_seen_counts";
const JAPANESE_GRAMMAR_SEEN_COUNTS_KEY = "japanese_grammar_seen_counts";

const JAPANESE_VOCABULARY_BOOK_KEY = "japanese_vocabulary_book_v1";
const JAPANESE_VOCABULARY_BOOK_SCHEMA_VERSION = 1;
const JAPANESE_VOCABULARY_BOOK_SOURCES = Object.freeze(["vocabulary-card", "reading-lookup"]);
let japaneseVocabularyBookMemoryRaw = null;
let japaneseVocabularyBookStorageFallback = false;

function createEmptyJapaneseVocabularyBook() {
  return { schemaVersion: JAPANESE_VOCABULARY_BOOK_SCHEMA_VERSION, itemsById: {} };
}

function normalizeJapaneseVocabularyBookId(id) {
  return String(id ?? "").trim();
}

function isAllowedJapaneseVocabularyBookSource(source) {
  return JAPANESE_VOCABULARY_BOOK_SOURCES.includes(source);
}

function normalizeJapaneseVocabularyBookData(data) {
  if (!data || typeof data !== "object" || Array.isArray(data)) return createEmptyJapaneseVocabularyBook();
  if (data.schemaVersion !== JAPANESE_VOCABULARY_BOOK_SCHEMA_VERSION) return createEmptyJapaneseVocabularyBook();
  if (!data.itemsById || typeof data.itemsById !== "object" || Array.isArray(data.itemsById)) return createEmptyJapaneseVocabularyBook();

  const normalized = createEmptyJapaneseVocabularyBook();
  Object.entries(data.itemsById).forEach(([key, item]) => {
    if (!item || typeof item !== "object" || Array.isArray(item)) return;
    const vocabularyId = normalizeJapaneseVocabularyBookId(item.vocabularyId ?? key);
    if (!vocabularyId || vocabularyId !== normalizeJapaneseVocabularyBookId(key)) return;
    if (!isAllowedJapaneseVocabularyBookSource(item.source)) return;
    const createdAt = String(item.createdAt ?? "");
    const updatedAt = String(item.updatedAt ?? "");
    if (!createdAt || Number.isNaN(Date.parse(createdAt)) || !updatedAt || Number.isNaN(Date.parse(updatedAt))) return;
    normalized.itemsById[vocabularyId] = { vocabularyId, source: item.source, createdAt, updatedAt };
  });
  return normalized;
}

function readJapaneseVocabularyBookRaw() {
  if (japaneseVocabularyBookStorageFallback) return japaneseVocabularyBookMemoryRaw;
  try {
    return window.localStorage?.getItem(JAPANESE_VOCABULARY_BOOK_KEY) ?? null;
  } catch (error) {
    japaneseVocabularyBookStorageFallback = true;
    return japaneseVocabularyBookMemoryRaw;
  }
}

function writeJapaneseVocabularyBookRaw(rawData) {
  if (japaneseVocabularyBookStorageFallback) {
    japaneseVocabularyBookMemoryRaw = rawData;
    return;
  }
  try {
    window.localStorage?.setItem(JAPANESE_VOCABULARY_BOOK_KEY, rawData);
  } catch (error) {
    japaneseVocabularyBookStorageFallback = true;
    japaneseVocabularyBookMemoryRaw = rawData;
  }
}

function readJapaneseVocabularyBook() {
  try {
    const rawData = readJapaneseVocabularyBookRaw();
    return rawData ? normalizeJapaneseVocabularyBookData(JSON.parse(rawData)) : createEmptyJapaneseVocabularyBook();
  } catch (error) {
    return createEmptyJapaneseVocabularyBook();
  }
}

function writeJapaneseVocabularyBook(book) {
  const normalized = normalizeJapaneseVocabularyBookData(book);
  writeJapaneseVocabularyBookRaw(JSON.stringify(normalized));
  return normalized;
}

function isJapaneseVocabularySaved(id) {
  const vocabularyId = normalizeJapaneseVocabularyBookId(id);
  if (!vocabularyId) return false;
  return Boolean(readJapaneseVocabularyBook().itemsById[vocabularyId]);
}

function addJapaneseVocabularyToBook(id, source, now = new Date()) {
  const vocabularyId = normalizeJapaneseVocabularyBookId(id);
  if (!vocabularyId || !isAllowedJapaneseVocabularyBookSource(source)) return readJapaneseVocabularyBook();
  const book = readJapaneseVocabularyBook();
  const timestamp = now.toISOString();
  const existing = book.itemsById[vocabularyId];
  book.itemsById[vocabularyId] = {
    vocabularyId,
    source,
    createdAt: existing?.createdAt || timestamp,
    updatedAt: timestamp,
  };
  return writeJapaneseVocabularyBook(book);
}

function removeJapaneseVocabularyFromBook(id) {
  const vocabularyId = normalizeJapaneseVocabularyBookId(id);
  const book = readJapaneseVocabularyBook();
  if (vocabularyId) delete book.itemsById[vocabularyId];
  return writeJapaneseVocabularyBook(book);
}

function clearJapaneseVocabularyBook() {
  return writeJapaneseVocabularyBook(createEmptyJapaneseVocabularyBook());
}

function resolveJapaneseVocabularyBookItems(currentVocabulary = vocabulary) {
  const byId = new Map((Array.isArray(currentVocabulary) ? currentVocabulary : []).map((entry) => [normalizeJapaneseVocabularyBookId(entry?.id), entry]));
  return Object.values(readJapaneseVocabularyBook().itemsById).map((item) => {
    const entry = byId.get(item.vocabularyId);
    return entry
      ? { ...item, status: "available", entry }
      : { ...item, status: "missing", entry: null };
  });
}

function getJapaneseVocabularyBookStorageNotice() {
  return japaneseVocabularyBookStorageFallback ? "此瀏覽器無法永久保存，資料只保留到關閉頁面" : "";
}

let japaneseVocabularyBookToastTimer = null;

function getJapaneseVocabularyBookToast() {
  let toast = document.getElementById?.("japaneseVocabularyBookToast");
  if (toast) return toast;
  toast = document.createElement("div");
  toast.id = "japaneseVocabularyBookToast";
  toast.className = "vocabulary-book-toast";
  toast.setAttribute("role", "status");
  toast.setAttribute("aria-live", "polite");
  toast.hidden = true;
  document.body?.appendChild(toast);
  return toast;
}

function showJapaneseVocabularyBookToast(message) {
  if (!message) return;
  const toast = getJapaneseVocabularyBookToast();
  if (!toast) return;
  toast.textContent = message;
  toast.hidden = false;
  toast.classList.add("is-visible");
  clearTimeout(japaneseVocabularyBookToastTimer);
  japaneseVocabularyBookToastTimer = setTimeout(() => {
    toast.classList.remove("is-visible");
    toast.hidden = true;
    toast.textContent = "";
  }, 1800);
}

function updateJapaneseVocabularyBookButtonState(button, saved) {
  button.textContent = saved ? "移除" : "生字本";
  button.setAttribute("aria-pressed", saved ? "true" : "false");
  button.setAttribute("aria-label", saved ? "移出生字本" : "加入生字本");
}

function syncJapaneseVocabularyBookButtons(vocabularyId, message = "") {
  const normalizedId = normalizeJapaneseVocabularyBookId(vocabularyId);
  const saved = isJapaneseVocabularySaved(normalizedId);
  document.querySelectorAll(`[data-vocabulary-book-id="${CSS.escape(normalizedId)}"]`).forEach((button) => {
    updateJapaneseVocabularyBookButtonState(button, saved);
    const status = button.parentElement?.querySelector(".vocabulary-book-status");
    if (status) status.textContent = [message, getJapaneseVocabularyBookStorageNotice()].filter(Boolean).join(" ");
  });
  showJapaneseVocabularyBookToast(message);
}

function createJapaneseVocabularyBookControl(vocabularyId, source) {
  const normalizedId = normalizeJapaneseVocabularyBookId(vocabularyId);
  const wrapper = document.createElement("div");
  wrapper.className = `vocabulary-book-control${source === "vocabulary-card" ? " vocabulary-card-book-control" : ""}`;
  const button = document.createElement("button");
  button.className = "secondary-button vocabulary-book-button";
  button.type = "button";
  button.dataset.vocabularyBookId = normalizedId;
  button.dataset.vocabularyBookSource = source;
  const status = document.createElement("p");
  status.className = "vocabulary-book-status";
  status.setAttribute("aria-live", "polite");
  button.addEventListener("click", () => {
    const wasSaved = isJapaneseVocabularySaved(normalizedId);
    if (wasSaved) removeJapaneseVocabularyFromBook(normalizedId);
    else addJapaneseVocabularyToBook(normalizedId, source);
    syncJapaneseVocabularyBookButtons(normalizedId, wasSaved ? "已從生字本移除" : "已加入生字本");
  });
  const saved = isJapaneseVocabularySaved(normalizedId);
  updateJapaneseVocabularyBookButtonState(button, saved);
  status.textContent = getJapaneseVocabularyBookStorageNotice();
  wrapper.append(button, status);
  return wrapper;
}


const JAPANESE_MISTAKE_BOOK_KEY = "japanese_mistake_book_v1";
const JAPANESE_MISTAKE_BOOK_SCHEMA_VERSION = 1;
const JAPANESE_MISTAKE_QUESTION_TYPES = Object.freeze({
  vocabularyMeaning: { module: "vocabulary", keyParts: ["module", "questionType", "itemId"] },
  grammarMeaning: { module: "grammar", keyParts: ["module", "questionType", "itemId"] },
  grammarCloze: { module: "grammar", keyParts: ["module", "questionType", "itemId"] },
  readingQuestion: { module: "reading", keyParts: ["module", "questionType", "relatedId", "itemId"] },
  listeningMeaning: { module: "listening", keyParts: ["module", "questionType", "itemId"] },
  sentenceComposition: { module: "grammar", keyParts: ["module", "questionType", "itemId"] },
});
let japaneseMistakeBookMemoryRaw = null;
let japaneseMistakeBookStorageFallback = false;
const japaneseMistakeBookMissingIdWarnings = new Set();

function createEmptyJapaneseMistakeBook() {
  return { schemaVersion: JAPANESE_MISTAKE_BOOK_SCHEMA_VERSION, itemsById: {} };
}

function normalizeJapaneseMistakeBookId(id) {
  return String(id ?? "").trim();
}

function isValidJapaneseMistakeTimestamp(value) {
  return typeof value === "string" && value && !Number.isNaN(Date.parse(value));
}

function getJapaneseMistakeTypeDefinition(questionType) {
  return JAPANESE_MISTAKE_QUESTION_TYPES[questionType] || null;
}

function createJapaneseMistakeDedupeKey({ module, questionType, itemId, relatedId }) {
  const definition = getJapaneseMistakeTypeDefinition(questionType);
  const normalizedModule = normalizeJapaneseMistakeBookId(module);
  const normalizedItemId = normalizeJapaneseMistakeBookId(itemId);
  const normalizedRelatedId = normalizeJapaneseMistakeBookId(relatedId ?? itemId);
  if (!definition || definition.module !== normalizedModule || !normalizedItemId || !normalizedRelatedId) return "";
  const values = { module: normalizedModule, questionType, itemId: normalizedItemId, relatedId: normalizedRelatedId };
  return definition.keyParts.map((part) => values[part]).join(":");
}

function normalizeJapaneseMistakeBookData(data) {
  if (!data || typeof data !== "object" || Array.isArray(data)) return createEmptyJapaneseMistakeBook();
  if (data.schemaVersion !== JAPANESE_MISTAKE_BOOK_SCHEMA_VERSION) return createEmptyJapaneseMistakeBook();
  if (!data.itemsById || typeof data.itemsById !== "object" || Array.isArray(data.itemsById)) return createEmptyJapaneseMistakeBook();
  const normalized = createEmptyJapaneseMistakeBook();
  Object.entries(data.itemsById).forEach(([key, item]) => {
    if (!item || typeof item !== "object" || Array.isArray(item)) return;
    const module = normalizeJapaneseMistakeBookId(item.module);
    const questionType = normalizeJapaneseMistakeBookId(item.questionType);
    const itemId = normalizeJapaneseMistakeBookId(item.itemId);
    const relatedId = normalizeJapaneseMistakeBookId(item.relatedId ?? itemId);
    const dedupeKey = createJapaneseMistakeDedupeKey({ module, questionType, itemId, relatedId });
    const wrongCount = Number(item.wrongCount);
    const createdAt = String(item.createdAt ?? "");
    const updatedAt = String(item.updatedAt ?? "");
    const lastWrongAt = String(item.lastWrongAt ?? "");
    if (!dedupeKey || dedupeKey !== normalizeJapaneseMistakeBookId(key)) return;
    if (!Number.isInteger(wrongCount) || wrongCount < 1) return;
    if (![createdAt, updatedAt, lastWrongAt].every(isValidJapaneseMistakeTimestamp)) return;
    normalized.itemsById[dedupeKey] = {
      module, questionType, itemId, relatedId, wrongCount, lastWrongAt,
      userAnswer: String(item.userAnswer ?? ""),
      correctAnswer: String(item.correctAnswer ?? ""),
      createdAt, updatedAt,
    };
    if (questionType === "sentenceComposition") {
      ["questionId", "level", "before", "after", "starSlot", "completeSentence", "kana", "meaning", "explanation", "source", "selectedChunkId", "correctStarChunkId"].forEach((field) => {
        if (item[field] !== undefined) normalized.itemsById[dedupeKey][field] = String(item[field] ?? "");
      });
      if (Array.isArray(item.chunks)) {
        normalized.itemsById[dedupeKey].chunks = item.chunks
          .filter((chunk) => chunk && typeof chunk === "object")
          .map((chunk) => ({ id: String(chunk.id ?? ""), text: String(chunk.text ?? "") }))
          .filter((chunk) => chunk.id && chunk.text);
      }
      if (Array.isArray(item.correctOrder)) normalized.itemsById[dedupeKey].correctOrder = item.correctOrder.map((id) => String(id ?? "")).filter(Boolean);
    }
  });
  return normalized;
}

function readJapaneseMistakeBookRaw() {
  if (japaneseMistakeBookStorageFallback) return japaneseMistakeBookMemoryRaw;
  try { return window.localStorage?.getItem(JAPANESE_MISTAKE_BOOK_KEY) ?? null; }
  catch (error) { japaneseMistakeBookStorageFallback = true; return japaneseMistakeBookMemoryRaw; }
}

function writeJapaneseMistakeBookRaw(rawData) {
  if (japaneseMistakeBookStorageFallback) { japaneseMistakeBookMemoryRaw = rawData; return; }
  try { window.localStorage?.setItem(JAPANESE_MISTAKE_BOOK_KEY, rawData); }
  catch (error) { japaneseMistakeBookStorageFallback = true; japaneseMistakeBookMemoryRaw = rawData; }
}

function readJapaneseMistakeBook() {
  try { const rawData = readJapaneseMistakeBookRaw(); return rawData ? normalizeJapaneseMistakeBookData(JSON.parse(rawData)) : createEmptyJapaneseMistakeBook(); }
  catch (error) { return createEmptyJapaneseMistakeBook(); }
}

function writeJapaneseMistakeBook(book) {
  const normalized = normalizeJapaneseMistakeBookData(book);
  writeJapaneseMistakeBookRaw(JSON.stringify(normalized));
  return normalized;
}

function warnJapaneseMistakeMissingIdOnce(context) {
  if (!context || japaneseMistakeBookMissingIdWarnings.has(context)) return;
  japaneseMistakeBookMissingIdWarnings.add(context);
  console.warn(`Japanese mistake book skipped missing stable ID: ${context}`);
}

function recordJapaneseMistake(payload, now = new Date()) {
  const timestamp = now.toISOString();
  const module = normalizeJapaneseMistakeBookId(payload?.module);
  const questionType = normalizeJapaneseMistakeBookId(payload?.questionType);
  const itemId = normalizeJapaneseMistakeBookId(payload?.itemId);
  const relatedId = normalizeJapaneseMistakeBookId(payload?.relatedId ?? payload?.itemId);
  const dedupeKey = createJapaneseMistakeDedupeKey({ module, questionType, itemId, relatedId });
  if (!dedupeKey) { warnJapaneseMistakeMissingIdOnce(`${module || "unknown"}:${questionType || "unknown"}`); return readJapaneseMistakeBook(); }
  const book = readJapaneseMistakeBook();
  const existing = book.itemsById[dedupeKey];
  book.itemsById[dedupeKey] = {
    module, questionType, itemId, relatedId,
    wrongCount: existing ? existing.wrongCount + 1 : 1,
    lastWrongAt: timestamp,
    userAnswer: String(payload?.userAnswer ?? ""),
    correctAnswer: String(payload?.correctAnswer ?? ""),
    createdAt: existing?.createdAt || timestamp,
    updatedAt: timestamp,
  };
  ["questionId", "level", "before", "after", "chunks", "starSlot", "correctOrder", "selectedChunkId", "correctStarChunkId", "completeSentence", "kana", "meaning", "explanation", "source"].forEach((field) => {
    if (payload?.[field] !== undefined) book.itemsById[dedupeKey][field] = payload[field];
  });
  return writeJapaneseMistakeBook(book);
}

function hasJapaneseMistake(dedupeKey) {
  return Boolean(readJapaneseMistakeBook().itemsById[normalizeJapaneseMistakeBookId(dedupeKey)]);
}

function getAllJapaneseMistakeRecords() {
  return Object.values(readJapaneseMistakeBook().itemsById);
}

function removeJapaneseMistake(dedupeKey) {
  const book = readJapaneseMistakeBook();
  delete book.itemsById[normalizeJapaneseMistakeBookId(dedupeKey)];
  return writeJapaneseMistakeBook(book);
}

function clearJapaneseMistakeBook() {
  return writeJapaneseMistakeBook(createEmptyJapaneseMistakeBook());
}

function recordActiveQuizMistake(selectedOption, correctAnswer) {
  const activeQuestion = isGrammarQuizMode() ? currentGrammarQuizQuestion : currentQuizQuestion;
  if (isGrammarQuizMode()) {
    const grammarId = activeQuestion?.grammar?.id;
    recordJapaneseMistake({ module: "grammar", questionType: isGrammarClozeQuizType() ? "grammarCloze" : "grammarMeaning", itemId: grammarId, relatedId: grammarId, userAnswer: selectedOption?.meaning, correctAnswer });
  } else {
    const vocabularyId = activeQuestion?.word?.id;
    recordJapaneseMistake({ module: "vocabulary", questionType: "vocabularyMeaning", itemId: vocabularyId, relatedId: vocabularyId, userAnswer: selectedOption?.meaning, correctAnswer });
  }
}

Object.assign(window, {
  JAPANESE_VOCABULARY_BOOK_KEY,
  createEmptyJapaneseVocabularyBook,
  normalizeJapaneseVocabularyBookData,
  readJapaneseVocabularyBook,
  writeJapaneseVocabularyBook,
  isJapaneseVocabularySaved,
  addJapaneseVocabularyToBook,
  removeJapaneseVocabularyFromBook,
  resolveJapaneseVocabularyBookItems,
  clearJapaneseVocabularyBook,
  JAPANESE_MISTAKE_BOOK_KEY,
  JAPANESE_MISTAKE_QUESTION_TYPES,
  createEmptyJapaneseMistakeBook,
  normalizeJapaneseMistakeBookData,
  readJapaneseMistakeBook,
  writeJapaneseMistakeBook,
  createJapaneseMistakeDedupeKey,
  recordJapaneseMistake,
  hasJapaneseMistake,
  getAllJapaneseMistakeRecords,
  removeJapaneseMistake,
  clearJapaneseMistakeBook,
});


function readSeenCounts(storageKey) {
  try {
    const rawCounts = window.localStorage?.getItem(storageKey);
    const parsedCounts = rawCounts ? JSON.parse(rawCounts) : {};

    if (!parsedCounts || typeof parsedCounts !== "object" || Array.isArray(parsedCounts)) {
      return {};
    }

    return parsedCounts;
  } catch (error) {
    return {};
  }
}

function writeSeenCounts(storageKey, seenCounts) {
  try {
    window.localStorage?.setItem(storageKey, JSON.stringify(seenCounts));
  } catch (error) {
    // localStorage may be unavailable in private or restricted browser contexts.
  }
}

function getSeenCount(seenCounts, itemKey) {
  const count = Number(seenCounts[itemKey]);
  return Number.isFinite(count) && count > 0 ? count : 0;
}

function incrementSeenCount(storageKey, itemKey) {
  const seenCounts = readSeenCounts(storageKey);
  seenCounts[itemKey] = getSeenCount(seenCounts, itemKey) + 1;
  writeSeenCounts(storageKey, seenCounts);
}

function getVocabularySeenKey(word) {
  return String(word.id ?? word.word);
}

function getGrammarSeenKey(grammar) {
  return String(grammar.grammarId ?? grammar.id ?? grammar.grammar);
}

function pickLeastSeenItem(items, storageKey, getItemKey, excludeKeys = new Set()) {
  if (items.length === 0) {
    return null;
  }

  const seenCounts = readSeenCounts(storageKey);
  const availableItems = items.filter((item) => !excludeKeys.has(getItemKey(item)));
  const candidates = availableItems.length > 0 ? availableItems : items;
  const leastSeenCount = Math.min(...candidates.map((item) => getSeenCount(seenCounts, getItemKey(item))));
  const leastSeenItems = candidates.filter((item) => getSeenCount(seenCounts, getItemKey(item)) === leastSeenCount);

  return getRandomItem(leastSeenItems);
}

function pickLeastSeenItems(items, itemCount, storageKey, getItemKey, previousKeys = new Set()) {
  const pickedItems = [];
  const pickedKeys = new Set();
  const previousFilteredKeys = new Set([...previousKeys].filter((key) => items.some((item) => getItemKey(item) === key)));

  while (pickedItems.length < itemCount && pickedItems.length < items.length) {
    const excludeKeys = pickedKeys.size + previousFilteredKeys.size < items.length
      ? new Set([...pickedKeys, ...previousFilteredKeys])
      : pickedKeys;
    const pickedItem = pickLeastSeenItem(items, storageKey, getItemKey, excludeKeys);

    if (!pickedItem) {
      break;
    }

    pickedItems.push(pickedItem);
    pickedKeys.add(getItemKey(pickedItem));
  }

  return pickedItems;
}

function incrementSeenCountsForItems(items, storageKey, getItemKey) {
  items.forEach((item) => incrementSeenCount(storageKey, getItemKey(item)));
}
function confirmResetJapaneseQuizProgress(resetAction) {
  const confirmed = window.confirm("確定要重設日文學習進度嗎？此動作無法復原。");

  if (!confirmed) {
    return false;
  }

  resetAction();
  window.alert("日文測驗進度已重設。");
  return true;
}

const CATEGORY_FILTERS = [
  { id: "all", label: "全部", matches: null },
  { id: "noun", label: "名詞", matches: ["名詞", "代名詞", "疑問詞", "連體詞"] },
  { id: "verb", label: "動詞", matches: ["動詞"] },
  { id: "i-adjective", label: "い形容詞", matches: ["い形容詞"] },
  { id: "na-adjective", label: "な形容詞", matches: ["な形容詞"] },
  { id: "adverb", label: "副詞", matches: ["副詞"] },
  { id: "number-counter", label: "數字／量詞", matches: ["數詞", "數量詞"] },
  { id: "expression", label: "表達句型", matches: ["感嘆詞"] },
  { id: "suffix", label: "接尾詞", matches: ["接尾詞"] },
];
const LEVEL_FILTERS = [
  { id: "all", label: "全部程度", level: null },
  { id: "n5", label: "N5", level: "N5" },
  { id: "n4", label: "N4", level: "N4" },
];
const GRAMMAR_CATEGORY_FILTERS = [
  { id: "all", label: "全部分類", category: null },
  { id: "particle", label: "助詞", category: "助詞" },
  { id: "verb-change", label: "動詞變化", category: "動詞變化" },
  { id: "desire", label: "希望", category: "希望" },
  { id: "obligation-permission", label: "義務・許可", category: "義務・許可" },
  { id: "experience", label: "經驗", category: "經驗" },
  { id: "condition", label: "條件", category: "條件" },
  { id: "giving-receiving", label: "授受", category: "授受" },
  { id: "conjecture-appearance", label: "推量・樣態", category: "推量・樣態" },
  { id: "parallel-example", label: "並列・例示", category: "並列・例示" },
  { id: "purpose-reason", label: "目的・理由", category: "目的・理由" },
  { id: "other", label: "其他", category: "其他" },
];

const PART_OF_SPEECH_GROUPS = [
  { id: "verb", matches: ["動詞"] },
  { id: "i-adjective", matches: ["い形容詞"] },
  { id: "na-adjective", matches: ["な形容詞"] },
  { id: "adverb", matches: ["副詞"] },
  { id: "number-counter", matches: ["數詞", "數量詞", "數量詞相關"] },
  { id: "noun", matches: ["名詞", "代名詞", "疑問詞"] },
  { id: "other", matches: ["連體詞", "接続詞", "感嘆詞", "表達句型"] },
];

const cardsContainer = document.querySelector("#vocabularyCards");
const categoryFilters = document.querySelector("#categoryFilters");
const levelFilters = document.querySelector("#levelFilters");
const categoryCount = document.querySelector("#categoryCount");
const categoryFilterLabel = document.querySelector("#categoryFilterLabel");
const levelFilterLabel = document.querySelector("#levelFilterLabel");
const toggleButton = document.querySelector("#toggleAnswers");
const shuffleButton = document.querySelector("#shuffleWords");
const wordSetStatus = document.querySelector("#wordSetStatus");
const wordSearchInput = document.querySelector("#wordSearch");
const searchLabel = document.querySelector("#searchLabel");
const clearSearchButton = document.querySelector("#clearSearch");
const cardModeButton = document.querySelector("#cardModeButton");
const quizModeButton = document.querySelector("#quizModeButton");
const grammarModeButton = document.querySelector("#grammarModeButton");
const grammarQuizModeButton = document.querySelector("#grammarQuizModeButton");
const controlsPanel = document.querySelector(".controls");
const quizPanel = document.querySelector("#quizPanel");
const japaneseVocabularyMenuView = document.querySelector("#japaneseVocabularyMenuView");
const japaneseVocabularyStudyView = document.querySelector("#japaneseVocabularyStudyView");
const japaneseVocabularyEntryButtons = document.querySelectorAll("[data-japanese-vocabulary-entry]");
const japaneseShoSenseiVocabularyView = document.querySelector("#japaneseShoSenseiVocabularyView");
const japaneseShoSenseiPictureQuizView = document.querySelector("#japaneseShoSenseiPictureQuizView");
const japaneseGrammarMenuView = document.querySelector("#japaneseGrammarMenuView");
const japaneseGrammarEntryButtons = document.querySelectorAll("[data-japanese-grammar-entry]");
const shoSenseiSentencePracticeView = document.querySelector("#shoSenseiSentencePracticeView");
const shoSenseiSentencePractice = shoSenseiSentencePracticeView
  ? window.createShoSenseiSentencePractice(shoSenseiSentencePracticeView)
  : null;
const shoSenseiSentenceExamView = document.querySelector("#shoSenseiSentenceExamView");
const shoSenseiSentenceExam = shoSenseiSentenceExamView
  ? window.createShoSenseiSentenceExam(shoSenseiSentenceExamView)
  : null;
const japaneseSentenceCompositionView = document.querySelector("#japaneseSentenceCompositionView");
const sentenceCompositionContent = document.querySelector("#sentenceCompositionContent");
const backToGrammarMenuFromSentenceCompositionButton = document.querySelector("#backToGrammarMenuFromSentenceComposition");
const backToVocabularyMenuFromPracticeButton = document.querySelector("#backToVocabularyMenuFromPractice");
const backToVocabularyStudyButton = document.querySelector("#backToVocabularyStudy");
const quizContent = document.querySelector("#quizContent");
const quizTitle = document.querySelector(".quiz-title");
const nextQuizQuestionButton = document.querySelector("#nextQuizQuestion");
const restartQuizButton = document.querySelector("#restartQuiz");
const quizAnsweredCount = document.querySelector("#quizAnsweredCount");
const quizCorrectCount = document.querySelector("#quizCorrectCount");
const quizAccuracy = document.querySelector("#quizAccuracy");
const grammarQuizTypeControls = document.querySelector("#grammarQuizTypeControls");
const grammarMeaningQuizTypeButton = document.querySelector("#grammarMeaningQuizTypeButton");
const grammarClozeQuizTypeButton = document.querySelector("#grammarClozeQuizTypeButton");
const japaneseContent = document.querySelector("#japaneseContent");
const japaneseHomeContent = document.querySelector("#japaneseHomeContent");
const japaneseMainContent = document.querySelector("#japaneseMainContent");
const japaneseReadingPanel = document.querySelector("#japaneseReadingPanel");
const japaneseReviewPanel = document.querySelector("#japaneseReviewPanel");
const japaneseJlptPanel = document.querySelector("#japaneseJlptPanel");
const japaneseJlptLevelSetup = document.querySelector("#japaneseJlptLevelSetup");
const japaneseJlptStatus = document.querySelector("#japaneseJlptStatus");
const japaneseJlptLevelButtons = document.querySelectorAll("[data-japanese-jlpt-level]");
const startJapaneseJlptMockButton = document.querySelector("#startJapaneseJlptMock");
const japaneseJlptQuestionContent = document.querySelector("#japaneseJlptQuestionContent");
const japaneseJlptStartActions = document.querySelector("#japaneseJlptStartActions");
const japaneseJlptUnavailableNote = document.querySelector("#japanese-jlpt-unavailable-note");
const backToJapaneseHomeFromJlptButton = document.querySelector("#backToJapaneseHomeFromJlpt");
const japaneseReviewMenuView = document.querySelector("#japaneseReviewMenuView");
const japaneseReviewContent = document.querySelector("#japaneseReviewContent");
const japaneseListeningPanel = document.querySelector("#japaneseListeningPanel");
const japaneseTabButtons = document.querySelectorAll(".japanese-tab-button");
const japaneseEntryButtons = document.querySelectorAll("[data-japanese-entry]");
const japaneseBackHomeButtons = document.querySelectorAll("[data-japanese-back-home]");
const japaneseKanaViews = new Map(Array.from(document.querySelectorAll("[data-japanese-kana-view]"),
  (panel) => [panel.dataset.japaneseKanaView, panel]));
const japaneseKanaNavigationButtons = document.querySelectorAll("[data-japanese-kana-entry], [data-japanese-kana-back]");
const modeButtons = document.querySelectorAll(".mode-button[data-mode-group]");
const modePanels = document.querySelectorAll("[data-mode-panel]");
const japaneseFeatureEyebrow = document.querySelector("#japanese-feature-eyebrow");
const japaneseFeatureTitle = document.querySelector("#vocabulary-page-title");
const japaneseFeatureDescription = document.querySelector("#japanese-feature-description");

let vocabulary = [];
let filteredVocabulary = [];
let currentWords = [];
let previousWordIds = new Set();
let grammarItems = [];
let filteredGrammar = [];
let currentGrammarItems = [];
let previousGrammarIds = new Set();
let answersVisible = false;
let currentGroupNumber = 0;
let currentGrammarGroupNumber = 0;
let reshuffleNotice = "";
let grammarReshuffleNotice = "";
let activeCategoryId = "all";
let activeLevelId = "all";
let activeGrammarCategoryId = "all";
let activeGrammarLevelId = "all";
let searchQuery = "";
let grammarSearchQuery = "";
let activeMode = "cards";
let japaneseVocabularyView = "menu";
let japaneseGrammarView = "menu";
let currentJapaneseView = "home";
let activeJapaneseTab = "home";
let currentQuizQuestion = null;
let quizAnsweredCountValue = 0;
let quizCorrectCountValue = 0;
let quizHasAnsweredCurrentQuestion = false;
let currentGrammarQuizQuestion = null;
let activeGrammarQuizType = "meaning";
let grammarQuizAnsweredCountValue = 0;
let grammarQuizCorrectCountValue = 0;
let grammarQuizHasAnsweredCurrentQuestion = false;
let wordQuizRoundSeenKeys = new Set();
let grammarQuizRoundSeenKeys = new Set();
let grammarHasLoaded = false;
let grammarIsLoading = false;
let sentenceCompositionQuestions = [];
let sentenceCompositionHasLoaded = false;
let sentenceCompositionIsLoading = false;
let activeSentenceCompositionLevel = "all";
let currentSentenceCompositionQuestion = null;
let currentSentenceCompositionAnswer = [];
let currentSentenceCompositionLocked = false;
let previousSentenceCompositionQuestionId = null;
let sentenceCompositionMode = "practice";
let selectedSentenceCompositionQuizLevel = null;
let sentenceCompositionQuizStatusText = "";
const SENTENCE_COMPOSITION_QUIZ_QUESTION_COUNT = 5;
let sentenceCompositionQuizQuestions = [];
let currentSentenceCompositionQuizIndex = 0;
let currentSentenceCompositionQuizAnswer = null;
let sentenceCompositionQuizAnswers = [];
let sentenceCompositionQuizCompleted = false;
let sentenceCompositionQuizLocked = false;
let selectedJapaneseJlptLevel = null;
let japaneseJlptQuestionBank = null;
let japaneseJlptLoadError = "";
let japaneseJlptIsLoading = false;
let japaneseJlptSession = null;
let japaneseJlptSessionBuildError = null;
let japaneseJlptProductCandidates = null;
let japaneseJlptActiveProfileVersion = "17c10-product-v1";
let japaneseJlptActiveProfileId = "site-jlpt-style-product";
let japaneseJlptProductLoadError = "";
let japaneseJlptListeningCandidates = null;
let japaneseJlptListeningVoice = null;
let japaneseJlptListeningGeneration = 0;
let japaneseJlptListeningUtterance = null;
let japaneseJlptListeningSubmitted = false;
let japaneseJlptListeningTimer = null;
let japaneseJlptListeningPlayedSourceIds = new Set();

function isJapaneseHomeTab() {
  return currentJapaneseView === "home";
}

function getModePanelView(view) {
  return view === "vocabulary" ? "vocab" : view;
}

function updateModeButtonsForJapaneseTab() {
  const activeModePanelView = getModePanelView(currentJapaneseView);

  modePanels.forEach((panel) => {
    panel.hidden = isJapaneseHomeTab() || panel.dataset.modePanel !== activeModePanelView;
  });

  modeButtons.forEach((button) => {
    button.hidden = false;
  });
}

function normalizeJapaneseView(view) {
  if (view === "vocab") return "vocabulary";
  if (japaneseKanaViews.has(view)) return view;
  if (["home", "hiragana", "katakana", "hiraganaListening", "katakanaListening", "vocabulary", "grammar", "reading", "listening", "listeningMenu", "listeningPractice", "listeningQuiz", "reviewMenu", "vocabularyBook", "mistakeBook", "jlptMock"].includes(view)) return view;
  return "home";
}

const japaneseHiraganaListeningPanel = document.querySelector("#japaneseHiraganaListeningPanel");
const japaneseHiraganaPanel = document.querySelector("#japaneseHiraganaPanel");
const japaneseKatakanaPanel = document.querySelector("#japaneseKatakanaPanel");
const japaneseKatakanaListeningPanel = document.querySelector("#japaneseKatakanaListeningPanel");

function getJapaneseViewElement(view) {
  if (view === "katakanaListening") return japaneseKatakanaListeningPanel;
  if (view === "katakana") return japaneseKatakanaPanel;
  if (japaneseKanaViews.has(view)) return japaneseKanaViews.get(view);
  if (view === "hiraganaListening") return japaneseHiraganaListeningPanel;
  if (view === "hiragana") return japaneseHiraganaPanel;
  if (view === "home") return japaneseHomeContent;
  if (view === "vocabulary" || view === "grammar") return japaneseMainContent;
  if (view === "reading") return japaneseReadingPanel;
  if (["listening", "listeningMenu", "listeningPractice", "listeningQuiz"].includes(view)) return japaneseListeningPanel;
  if (["reviewMenu", "vocabularyBook", "mistakeBook"].includes(view)) return japaneseReviewPanel;
  if (view === "jlptMock") return japaneseJlptPanel;
  return japaneseHomeContent;
}

function renderJapaneseView(view) {
  const normalizedView = normalizeJapaneseView(view);
  const nextView = getJapaneseViewElement(normalizedView) ? normalizedView : "home";
  const panelView = ["listeningMenu", "listeningPractice", "listeningQuiz"].includes(nextView) ? "listening" : (["reviewMenu", "vocabularyBook", "mistakeBook"].includes(nextView) ? "review" : nextView);
  if (panelView !== "vocabulary" && japaneseShoSenseiVocabularyView && !japaneseShoSenseiVocabularyView.hidden) {
    japaneseShoSenseiVocabularyView.hidden = true;
    stopShoSenseiVocabularySpeech();
  }
  if (panelView !== "vocabulary" && japaneseShoSenseiPictureQuizView && !japaneseShoSenseiPictureQuizView.hidden) {
    japaneseShoSenseiPictureQuizView.hidden = true;
    shoSenseiPictureQuiz.close();
  }
  if (currentJapaneseView === "listeningPractice" && panelView !== "listening") resetJapaneseListeningPractice();
  if (currentJapaneseView === "listeningQuiz" && panelView !== "listening") cancelJapaneseListeningSpeech("quiz");
  if (japaneseHiraganaPanel) japaneseHiraganaPanel.hidden = panelView !== "hiragana";
  window.japaneseHiraganaPage?.onViewChange(panelView);
  if (japaneseKatakanaPanel) japaneseKatakanaPanel.hidden = panelView !== "katakana";
  window.japaneseKatakanaPage?.onViewChange(panelView);
  if (japaneseHiraganaListeningPanel) japaneseHiraganaListeningPanel.hidden = panelView !== "hiraganaListening";
  window.japaneseHiraganaListeningPage?.onViewChange(panelView);
  if (japaneseKatakanaListeningPanel) japaneseKatakanaListeningPanel.hidden = panelView !== "katakanaListening";
  window.japaneseKatakanaListeningPage?.onViewChange(panelView);
  window.japaneseKanaPracticePage?.onViewChange(panelView);
  japaneseKanaViews.forEach((panel, name) => { panel.hidden = panelView !== name; });
  currentJapaneseView = nextView;
  activeJapaneseTab = getModePanelView(panelView);

  const nextViewElement = getJapaneseViewElement(nextView);
  if (japaneseContent && nextViewElement) {
    japaneseContent.replaceChildren(nextViewElement);
    if (panelView === "kanaListeningResults") window.kanaListeningResults?.render();
  }

  if (japaneseHomeContent) japaneseHomeContent.hidden = panelView !== "home";
  if (japaneseMainContent) japaneseMainContent.hidden = panelView !== "vocabulary" && panelView !== "grammar";
  if (japaneseFeatureEyebrow && japaneseFeatureTitle && japaneseFeatureDescription) {
    const isGrammarView = panelView === "grammar";
    japaneseFeatureEyebrow.textContent = isGrammarView ? "JAPANESE GRAMMAR" : "Japanese Vocabulary";
    japaneseFeatureTitle.textContent = isGrammarView ? "日文文法" : "日文單字";
    japaneseFeatureDescription.textContent = isGrammarView
      ? "文法區保留文法練習與文法測驗入口；練習模式可查看說明，測驗模式專注作答。"
      : "瀏覽勝老師單字，或進行單字練習與測驗。";
  }
  if (japaneseReadingPanel) japaneseReadingPanel.hidden = panelView !== "reading";
  if (japaneseListeningPanel) japaneseListeningPanel.hidden = panelView !== "listening";
  if (japaneseReviewPanel) japaneseReviewPanel.hidden = panelView !== "review";
  if (japaneseJlptPanel) japaneseJlptPanel.hidden = panelView !== "jlptMock";
  if (panelView !== "review") resetJapaneseReviewPanel();
  if (panelView !== "grammar") resetJapaneseSentenceCompositionState();
  if (panelView !== "jlptMock") resetJapaneseJlptState();

  japaneseTabButtons.forEach((button) => {
    const isActive = button.dataset.japaneseTab === panelView;
    button.classList.toggle("is-active", isActive);
    button.setAttribute("aria-selected", String(isActive));
  });

  japaneseEntryButtons.forEach((button) => {
    button.classList.remove("is-active");
    button.setAttribute("aria-pressed", "false");
  });

  updateModeButtonsForJapaneseTab();
}

async function switchJapaneseTab(tab) {
  const normalizedTab = normalizeJapaneseView(tab);
  renderJapaneseView(normalizedTab);

  if (normalizedTab === "vocabulary") {
    activeMode = "cards";
    renderJapaneseVocabularyView("menu");
  } else if (normalizedTab === "grammar") {
    activeMode = "grammar";
    renderJapaneseGrammarView("menu");
  } else if (normalizedTab === "reading" && typeof initializeReadingPanel === "function") {
    initializeReadingPanel();
  } else if (normalizedTab === "listening" && typeof initializeListeningPanel === "function") {
    initializeListeningPanel();
  } else if (["reviewMenu", "vocabularyBook", "mistakeBook"].includes(normalizedTab)) {
    await renderJapaneseReviewView(normalizedTab);
  } else if (normalizedTab === "jlptMock") {
    renderJapaneseJlptPanel();
    await loadJapaneseJlptProductBanks();
  }
}

const JAPANESE_JLPT_LEVELS = Object.freeze(["N5", "N4"]);
const JAPANESE_JLPT_POLICY_VERSION = "17b1-internal-v1";
const JAPANESE_JLPT_READING_DATA_VERSION = "17c2-n4-reading-v1";
const JAPANESE_JLPT_READING_POLICY_VERSION = "17c2-reading-internal-v1";
const JAPANESE_JLPT_READING_PROFILE_ID = "17c2-initial-fixed-v1";
const JAPANESE_JLPT_READING_SET_IDS = Object.freeze([
  "jlpt-reading-set-n4-001",
  "jlpt-reading-set-n4-002",
  "jlpt-reading-set-n4-003",
  "jlpt-reading-set-n4-016",
  "jlpt-reading-set-n4-017",
  "jlpt-reading-set-n4-026",
  "jlpt-reading-set-n4-027",
  "jlpt-reading-set-n4-031",
  "jlpt-reading-set-n4-032",
  "jlpt-reading-set-n4-015",
]);
function deepFreezeJapaneseJlptValue(value) {
  if (!value || typeof value !== "object" || Object.isFrozen(value)) return value;
  Object.values(value).forEach(deepFreezeJapaneseJlptValue);
  return Object.freeze(value);
}
function deepCloneJapaneseJlptValue(value) {
  if (Array.isArray(value)) return value.map(deepCloneJapaneseJlptValue);
  if (value && typeof value === "object")
    return Object.fromEntries(
      Object.entries(value).map(([key, nestedValue]) => [key, deepCloneJapaneseJlptValue(nestedValue)]),
    );
  return value;
}

const JAPANESE_JLPT_DERIVED_BANK_CONTRACTS = Object.freeze({
  auto: { derivationVersion: "17c7b-v1", total: 72, types: ["kanji-reading", "orthography", "context"] },
  semantic: { derivationVersion: "17c7c-v1", total: 36, types: ["paraphrase", "usage"] },
});
function adaptJapaneseJlptVocabularyDerivedQuestion(question, bankKind) {
  const contract = JAPANESE_JLPT_DERIVED_BANK_CONTRACTS[bankKind];
  if (!contract || !question || typeof question !== "object")
    throw new Error("JLPT derived question 或 bankKind 無效");
  const requiredStrings = ["id", "sourceQuestionId", "level", "section", "questionType", "sourceBank",
    "originalText", "displayText", "answerDisplay", "explanation", "kanjiPolicy", "reviewStatus",
    "reviewVersion", "reviewMethod", "derivationVersion"];
  if (requiredStrings.some((key) => !isNonEmptyString(question[key])) ||
      !contract.types.includes(question.questionType) || !["N5", "N4"].includes(question.level) ||
      question.section !== "vocabulary" || question.derivationVersion !== contract.derivationVersion ||
      (question.questionType === "usage" && question.level !== "N4") || question.questionType === "meaning" ||
      !Array.isArray(question.sourceIds) || !question.sourceIds.length ||
      !Array.isArray(question.rubyTerms) || !Array.isArray(question.reviewTags) ||
      !question.reviewTags.length || question.uniqueAnswerReviewed !== true ||
      !Array.isArray(question.options) || question.options.length !== 4 ||
      question.options.some((option) => !isNonEmptyString(option)) || new Set(question.options).size !== 4 ||
      !Number.isInteger(question.answerIndex) || question.answerIndex < 0 || question.answerIndex > 3 ||
      question.answerDisplay !== question.options[question.answerIndex])
    throw new Error(`JLPT derived question contract 不符：${question.id || "unknown"}`);
  const aligned = (key, valueKey) => Array.isArray(question[key]) && question[key].length === 4 &&
    question[key].every((item, index) => item && item[valueKey] === question.options[index]);
  const typeValid = {
    "kanji-reading": () => isNonEmptyString(question.testedWord) && isNonEmptyString(question.testedReading) &&
      Array.isArray(question.testedKanji) && question.readingReview && question.kanjiReview &&
      Array.isArray(question.distractorReviews) && Array.isArray(question.distractors),
    orthography: () => ["sourceExample", "sourceExampleKana", "sourceExampleMeaning", "correctOrthography"]
      .every((key) => isNonEmptyString(question[key])) && question.targetOccurrence &&
      Array.isArray(question.orthographyRiskTags) && question.renderingPolicy && aligned("optionReviews", "value") &&
      Array.isArray(question.distractors),
    context: () => ["sourceExample", "sourceExampleKana", "sourceExampleMeaning", "blankedPrompt",
      "blankedPromptKana", "targetPartOfSpeech"].every((key) => isNonEmptyString(question[key])) &&
      question.targetOccurrence && question.inflectionMetadata && Array.isArray(question.optionSourceIds) &&
      question.optionSourceIds.length === 4 && aligned("substitutionReviews", "value") && Array.isArray(question.distractors),
    paraphrase: () => ["targetExpression", "targetExpressionKana", "equivalentExpression",
      "equivalentExpressionKana", "interchangeabilityScope", "semanticReviewId"].every((key) => isNonEmptyString(question[key])) &&
      aligned("optionReviews", "expression"),
    usage: () => ["targetWord", "targetKana", "usageReviewId"].every((key) => isNonEmptyString(question[key])) &&
      question.correctUsageIndex === question.answerIndex && aligned("usageSentences", "sentence") &&
      question.usageSentences.every((item, index) => item.acceptedAsCorrect === (index === question.answerIndex)) &&
      Array.isArray(question.incorrectUsageReasons) && question.incorrectUsageReasons.length === 3 &&
      new Set(question.incorrectUsageReasons.map((item) => item.usageIndex)).size === 3 &&
      question.incorrectUsageReasons.every((item) => item && item.usageIndex !== question.answerIndex &&
        Number.isInteger(item.usageIndex) && item.usageIndex >= 0 && item.usageIndex < 4),
  }[question.questionType];
  if (!typeValid || !typeValid()) throw new Error(`JLPT derived ${question.questionType} metadata 不完整或未對齊`);
  const candidate = deepCloneJapaneseJlptValue(question);
  candidate.derivedBankIdentity = bankKind === "auto"
    ? "jlpt-vocabulary-derived-auto-17c7b" : "jlpt-vocabulary-derived-semantic-17c7c";
  return candidate;
}
function createJapaneseJlptVocabularyDerivedCandidates(autoBank, semanticBank) {
  const banks = [[autoBank, "auto"], [semanticBank, "semantic"]];
  const candidates = [];
  const ids = new Set();
  const sourceQuestionIds = new Set();
  banks.forEach(([bank, kind]) => {
    const contract = JAPANESE_JLPT_DERIVED_BANK_CONTRACTS[kind];
    const expectedInventory = kind === "auto"
      ? { N5: { "kanji-reading": 12, orthography: 12, context: 12, total: 36 },
        N4: { "kanji-reading": 12, orthography: 12, context: 12, total: 36 }, total: 72 }
      : { N5: { paraphrase: 12, usage: 0, total: 12 },
        N4: { paraphrase: 12, usage: 12, total: 24 }, total: 36 };
    const inventoryMatches = bank && Object.entries(expectedInventory).every(([key, expectedValue]) =>
      typeof expectedValue === "number" ? bank.inventory && bank.inventory[key] === expectedValue
        : bank.inventory && Object.entries(expectedValue).every(([nestedKey, count]) =>
          bank.inventory[key] && bank.inventory[key][nestedKey] === count));
    if (!bank || bank.schemaVersion !== "1.0.0" || bank.derivationVersion !== contract.derivationVersion ||
        !inventoryMatches || !Array.isArray(bank.questions) ||
        bank.questions.length !== contract.total)
      throw new Error(`JLPT ${kind} derived bank schema、version 或 inventory 無效`);
    bank.questions.forEach((question) => {
      const candidate = adaptJapaneseJlptVocabularyDerivedQuestion(question, kind);
      if (ids.has(candidate.id) || sourceQuestionIds.has(candidate.sourceQuestionId))
        throw new Error("JLPT derived id 或 sourceQuestionId 重複");
      ids.add(candidate.id); sourceQuestionIds.add(candidate.sourceQuestionId); candidates.push(candidate);
    });
  });
  const expected = { "N5/kanji-reading":12, "N5/orthography":12, "N5/context":12, "N5/paraphrase":12,
    "N4/kanji-reading":12, "N4/orthography":12, "N4/context":12, "N4/paraphrase":12, "N4/usage":12 };
  Object.entries(expected).forEach(([key, count]) => {
    const [level, type] = key.split("/");
    if (candidates.filter((item) => item.level === level && item.questionType === type).length !== count)
      throw new Error(`JLPT derived inventory 不符：${key}`);
  });
  if (candidates.length !== 108) throw new Error("JLPT derived inventory 總數不符");
  return candidates;
}

function adaptJapaneseJlptGrammarFormSelectionQuestion(question) {
  const requiredReviewTags = ["site-internal-editorial-reviewed", "unique-answer-reviewed",
    "prompt-kana-meaning-aligned", "display-kanji-kana-reviewed"];
  const requiredStrings = ["id", "sourceQuestionId", "level", "section", "questionType", "sourceBank",
    "prompt", "promptKana", "promptMeaning", "answerDisplay", "explanation", "grammarId", "grammar",
    "grammarKana", "structure", "usage", "example", "exampleKana", "exampleMeaning", "category",
    "kanjiPolicy", "reviewStatus", "reviewVersion", "reviewMethod", "sourceDigest", "derivationVersion"];
  if (!question || typeof question !== "object" || requiredStrings.some((key) => !isNonEmptyString(question[key])) ||
      !["N5", "N4"].includes(question.level) || question.section !== "grammar" ||
      question.questionType !== "form-selection" || question.sourceBank !== "grammar.json" ||
      question.derivationVersion !== "17c8b-v1" || question.reviewVersion !== "17c8b-review-v1" ||
      question.reviewMethod !== "site-internal-editorial" || question.reviewStatus !== "approved-for-derived-bank" ||
      question.kanjiPolicy !== "source-display-and-kana-reviewed" ||
      !Array.isArray(question.sourceIds) || question.sourceIds.length !== 1 ||
      question.sourceIds[0] !== question.grammarId ||
      question.sourceQuestionId !== `grammar.json#${question.grammarId}` ||
      question.id !== `jlpt-grammar-17c8b-${question.level && question.level.toLowerCase()}-form-selection-${question.grammarId}` ||
      !/^[0-9a-f]{64}$/.test(question.sourceDigest) ||
      !Array.isArray(question.reviewTags) || new Set(question.reviewTags).size !== question.reviewTags.length ||
      requiredReviewTags.some((tag) => !question.reviewTags.includes(tag)) ||
      question.uniqueAnswerReviewed !== true || !Array.isArray(question.options) || question.options.length !== 4 ||
      question.options.some((option) => !isNonEmptyString(option)) || new Set(question.options).size !== 4 ||
      !Number.isInteger(question.answerIndex) || question.answerIndex < 0 || question.answerIndex > 3 ||
      question.answerDisplay !== question.options[question.answerIndex] || !Array.isArray(question.optionReviews) ||
      question.optionReviews.length !== 4 || !Array.isArray(question.rubyTerms))
    throw new Error(`JLPT grammar form-selection question contract 不符：${question && question.id || "unknown"}`);
  let correctReviews = 0;
  question.optionReviews.forEach((review, index) => {
    const correct = index === question.answerIndex;
    const incorrectReason = review && typeof review.incorrectReason === "string"
      ? review.incorrectReason.trim() : "";
    if (!review || review.choiceIndex !== index || review.value !== question.options[index] ||
        review.acceptedAsCorrect !== correct || review.grammarFitReviewed !== true ||
        review.languageReviewStatus !== (correct ? "reviewed-correct" : "reviewed-incorrect") ||
        (correct ? review.incorrectReason !== null : incorrectReason.length < 8 ||
          ["錯", "不正確", "不符合文法"].includes(incorrectReason)))
      throw new Error(`JLPT grammar form-selection option review 未對齊：${question.id}`);
    if (review.acceptedAsCorrect) correctReviews += 1;
  });
  if (correctReviews !== 1) throw new Error(`JLPT grammar form-selection 正解 review 數量無效：${question.id}`);
  return deepCloneJapaneseJlptValue(question);
}
function createJapaneseJlptGrammarFormSelectionCandidates(bank) {
  const inventory = bank && bank.inventory;
  if (!bank || bank.schemaVersion !== "1.0.0" || bank.derivationVersion !== "17c8b-v1" ||
      bank.manifestVersion !== "17c8b-v1" || bank.sourcePolicyVersion !== "full-canonical-source-v1" ||
      !inventory || inventory.total !== 24 || !inventory.N5 || !inventory.N4 ||
      inventory.N5["form-selection"] !== 12 || inventory.N5.total !== 12 ||
      inventory.N4["form-selection"] !== 12 || inventory.N4.total !== 12 ||
      inventory.seedCapacity !== true || inventory.productQuota !== false ||
      !Array.isArray(bank.generatedFrom) || bank.generatedFrom.length !== 2 ||
      bank.generatedFrom[0] !== "grammar.json" ||
      bank.generatedFrom[1] !== "japaneseJlptGrammarFormSelectionReviewManifest.json" ||
      !Array.isArray(bank.questions) || bank.questions.length !== 24)
    throw new Error("JLPT grammar form-selection bank schema、version 或 inventory 無效");
  const ids = new Set();
  const sourceIds = new Set();
  const candidates = bank.questions.map((question) => {
    const candidate = adaptJapaneseJlptGrammarFormSelectionQuestion(question);
    if (ids.has(candidate.id) || sourceIds.has(candidate.sourceQuestionId))
      throw new Error("JLPT grammar form-selection id 或 sourceQuestionId 重複");
    ids.add(candidate.id); sourceIds.add(candidate.sourceQuestionId);
    return candidate;
  });
  for (const level of ["N5", "N4"])
    if (candidates.filter((candidate) => candidate.level === level).length !== 12)
      throw new Error(`JLPT grammar form-selection ${level} 必須恰好 12 題`);
  return candidates;
}

function adaptJapaneseJlptSentenceCompositionQuestion(question) {
  const requiredStrings = ["id", "level", "before", "after", "completeSentence", "kana",
    "meaning", "explanation", "reviewNote"];
  if (!question || typeof question !== "object" ||
      requiredStrings.some((key) => !isNonEmptyString(question[key])) ||
      !["N5", "N4"].includes(question.level) ||
      (Object.prototype.hasOwnProperty.call(question, "questionType") &&
        question.questionType !== "sentence-composition") ||
      !Array.isArray(question.chunks) || question.chunks.length !== 4 ||
      question.chunks.some((chunk) => !chunk || !isNonEmptyString(chunk.id) || !isNonEmptyString(chunk.text)) ||
      new Set(question.chunks.map((chunk) => chunk.id)).size !== 4 ||
      new Set(question.chunks.map((chunk) => chunk.text)).size !== 4 ||
      !Array.isArray(question.correctOrder) || question.correctOrder.length !== 4 ||
      new Set(question.correctOrder).size !== 4 ||
      !Number.isInteger(question.starSlot) || question.starSlot < 0 || question.starSlot > 3 ||
      !Array.isArray(question.slots) || question.slots.length !== 4 ||
      question.slots.filter((slot) => slot === "★").length !== 1 || question.slots[question.starSlot] !== "★" ||
      question.slots.some((slot, index) => index !== question.starSlot && slot !== "") ||
      !Array.isArray(question.grammarIds) || question.grammarIds.length === 0 ||
      question.grammarIds.some((id) => !isNonEmptyString(id)) || question.uniqueAnswerReviewed !== true)
    throw new Error("JLPT sentence-composition source question 無效");
  const chunksById = new Map(question.chunks.map((chunk) => [chunk.id, chunk]));
  if (question.correctOrder.some((id) => !chunksById.has(id)) || chunksById.size !== question.correctOrder.length)
    throw new Error("JLPT sentence-composition correctOrder 不是完整 permutation");
  const correctChunkId = question.correctOrder[question.starSlot];
  if (!isNonEmptyString(correctChunkId) || question.chunks.filter((chunk) => chunk.id === correctChunkId).length !== 1)
    throw new Error("JLPT sentence-composition correctChunkId 無法唯一解析");
  const reconstructed = question.before + question.correctOrder.map((id) => chunksById.get(id).text).join("") + question.after;
  if (reconstructed !== question.completeSentence)
    throw new Error("JLPT sentence-composition completeSentence 無法重建");
  const source = deepCloneJapaneseJlptValue(question);
  const optionChunkIds = source.chunks.map((chunk) => chunk.id);
  const options = source.chunks.map((chunk) => chunk.text);
  const answerIndex = optionChunkIds.indexOf(correctChunkId);
  if (answerIndex < 0 || optionChunkIds.filter((id) => id === correctChunkId).length !== 1)
    throw new Error("JLPT sentence-composition answer 無法唯一解析");
  return {
    id: `jlpt-grammar-17c8c-${source.level.toLowerCase()}-sentence-composition-${source.id}`,
    sourceQuestionId: source.id, level: source.level, section: "grammar",
    questionType: "sentence-composition", sourceBank: "japaneseSentenceCompositionQuestions",
    adapterVersion: "17c8c-v1", before: source.before, after: source.after, slots: source.slots,
    chunks: source.chunks, correctOrder: source.correctOrder, starSlot: source.starSlot,
    completeSentence: source.completeSentence, kana: source.kana, meaning: source.meaning,
    explanation: source.explanation, grammarIds: source.grammarIds,
    uniqueAnswerReviewed: source.uniqueAnswerReviewed, reviewNote: source.reviewNote,
    originalText: source.completeSentence,
    displayText: `${source.before}${source.slots.map((slot) => slot === "★" ? "★" : "＿").join(" ")}${source.after}`,
    options, optionChunkIds, canonicalChunkIds: source.correctOrder.slice(), correctChunkId,
    answerIndex, answerDisplay: options[answerIndex], kanjiPolicy: "source-display-and-kana-preserved",
    rubyTerms: [], reviewStatus: "approved-from-batch16d3-evidence", reviewVersion: "16d3-final-v2",
    chunkIdentityVersion: "17c8c-chunk-identity-v1",
  };
}
function createJapaneseJlptSentenceCompositionCandidates(sourceBank) {
  if (!Array.isArray(sourceBank) || sourceBank.length !== 60)
    throw new Error("JLPT sentence-composition bank 必須恰好 60 題");
  const ids = new Set();
  const candidates = sourceBank.map((question) => {
    if (question && ids.has(question.id)) throw new Error("JLPT sentence-composition source id 重複");
    if (question) ids.add(question.id);
    return adaptJapaneseJlptSentenceCompositionQuestion(question);
  });
  for (const level of ["N5", "N4"])
    if (candidates.filter((candidate) => candidate.level === level).length !== 30)
      throw new Error(`JLPT sentence-composition ${level} 必須恰好 30 題`);
  if (new Set(candidates.map((candidate) => candidate.id)).size !== 60)
    throw new Error("JLPT sentence-composition candidate id 重複");
  return candidates;
}
const JAPANESE_JLPT_PROFILE_REGISTRY = deepFreezeJapaneseJlptValue({
  schemaVersion: 1,
  profiles: {
    "17c10-product-v1": {
      profileVersion: "17c10-product-v1",
      profileId: "site-jlpt-style-product",
      profileKind: "production",
      levels: {
        N5: { total: 30, sections: {
          vocabulary: { included: true, status: "available", total: 8, questionTypes: { "kanji-reading": 2, orthography: 2, context: 2, paraphrase: 2 } },
          grammar: { included: true, status: "available", total: 4, questionTypes: { "form-selection": 2, "sentence-composition": 2 } },
          reading: { included: true, status: "available", total: 8, questionTypes: { "short-passage": 2, "medium-passage": 2, "information-search": 2, "notice-and-message": 2 } },
          listening: { included: true, status: "available", total: 10, questionTypes: { listeningMeaning: 10 } },
        } },
        N4: { total: 44, sections: {
          vocabulary: { included: true, status: "available", total: 10, questionTypes: { "kanji-reading": 2, orthography: 2, context: 2, paraphrase: 2, usage: 2 } },
          grammar: { included: true, status: "available", total: 8, questionTypes: { "form-selection": 4, "sentence-composition": 4 } },
          reading: { included: true, status: "available", total: 16, questionTypes: { "short-passage": 4, "medium-passage": 4, "information-search": 4, "notice-and-message": 4 } },
          listening: { included: true, status: "available", total: 10, questionTypes: { listeningMeaning: 10 } },
        } },
      },
    },
    "17c6-compat-v1": {
      profileVersion: "17c6-compat-v1",
      profileKind: "transitional-compatibility",
      profileId: "site-jlpt-style-compatibility",
      levels: {
        N5: { total: 20, sections: {
          vocabulary: { included: true, status: "available", total: 10, questionTypes: { meaning: 10 } },
          grammar: { included: true, status: "available", total: 10, questionTypes: { meaning: 5, cloze: 5 } },
          reading: { included: false, status: "unavailable", total: null, questionTypes: {} },
          listening: { included: false, status: "future", total: null, questionTypes: {} },
        } },
        N4: { total: 34, sections: {
          vocabulary: { included: true, status: "available", total: 10, questionTypes: { meaning: 10 } },
          grammar: { included: true, status: "available", total: 10, questionTypes: { meaning: 5, cloze: 5 } },
          reading: { included: true, status: "available", total: 14, selectionMode: "legacy-fixed-manifest", questionTypes: { "legacy-reading-question": 14 } },
          listening: { included: false, status: "future", total: null, questionTypes: {} },
        } },
      },
    },
  },
});
const JAPANESE_JLPT_COMPAT_PROFILE_VERSION = "17c6-compat-v1";
const JAPANESE_JLPT_COMPAT_PROFILE_ID = "site-jlpt-style-compatibility";
const JAPANESE_JLPT_PRODUCT_PROFILE_VERSION = "17c10-product-v1";
const JAPANESE_JLPT_PRODUCT_PROFILE_ID = "site-jlpt-style-product";

function validateJapaneseJlptProfile(registry, profileVersion, profileId, level) {
  if (!registry || registry.schemaVersion !== 1 || !["N5", "N4"].includes(level))
    throw new Error("JLPT profile registry、schemaVersion 或 level 無效");
  const profile = registry.profiles && registry.profiles[profileVersion];
  if (!profile || profile.profileVersion !== profileVersion || profile.profileId !== profileId)
    throw new Error("JLPT profileVersion 或 profileId 不存在");
  const levelProfile = profile.levels && profile.levels[level];
  if (!levelProfile || !Number.isSafeInteger(levelProfile.total) || levelProfile.total < 0)
    throw new Error(`${level} profile total 無效`);
  let levelTotal = 0;
  Object.entries(levelProfile.sections || {}).forEach(([sectionName, section]) => {
    if (!section || typeof section.included !== "boolean")
      throw new Error(`${level}/${sectionName} included 必須是 boolean`);
    if (!section.included) return;
    if (section.status !== "available" || !Number.isSafeInteger(section.total) || section.total < 0)
      throw new Error(`${level}/${sectionName} included section 狀態或 total 無效`);
    if (!section.questionTypes || typeof section.questionTypes !== "object" || Array.isArray(section.questionTypes))
      throw new Error(`${level}/${sectionName} questionTypes quota 不完整`);
    const quotas = Object.values(section.questionTypes);
    if (!quotas.length || quotas.some((quota) => !Number.isSafeInteger(quota) || quota < 0))
      throw new Error(`${level}/${sectionName} questionType quota 無效`);
    if (quotas.reduce((sum, quota) => sum + quota, 0) !== section.total)
      throw new Error(`${level}/${sectionName} questionType quota 加總不符`);
    levelTotal += section.total;
  });
  if (levelTotal !== levelProfile.total) throw new Error(`${level} section quota 加總不符`);
  return deepFreezeJapaneseJlptValue({ profile, levelProfile });
}
let japaneseJlptReadingBank = null;
let japaneseJlptReadingLoadError = "";
let japaneseJlptReadingIsLoading = false;

function isNonEmptyString(value) {
  return typeof value === "string" && value.trim().length > 0;
}

function validateJapaneseJlptQuestionBank(data) {
  if (
    !data ||
    data.schemaVersion !== 1 ||
    data.policyVersion !== JAPANESE_JLPT_POLICY_VERSION ||
    !Array.isArray(data.questions) ||
    data.questions.length !== 40
  )
    throw new Error("題庫格式或版本不符");
  JAPANESE_JLPT_LEVELS.forEach((level) => {
    const questions = data.questions.filter(
      (question) => question.level === level,
    );
    const vocabularyMeaning = questions.filter(
      (question) =>
        question.section === "vocabulary" &&
        question.questionType === "meaning",
    );
    const grammarMeaning = questions.filter(
      (question) =>
        question.section === "grammar" && question.questionType === "meaning",
    );
    const grammarCloze = questions.filter(
      (question) =>
        question.section === "grammar" && question.questionType === "cloze",
    );
    if (
      questions.length !== 20 ||
      vocabularyMeaning.length !== 10 ||
      grammarMeaning.length !== 5 ||
      grammarCloze.length !== 5
    )
      throw new Error(`${level} 題數或題型分布不符`);
    questions.forEach((question) => {
      if (
        question.kanjiPolicy !== "kana-replacement" ||
        !isNonEmptyString(question.displayText) ||
        !Array.isArray(question.options) ||
        question.options.length !== 4 ||
        question.options.some((option) => !isNonEmptyString(option)) ||
        !Number.isInteger(question.answerIndex) ||
        question.answerIndex < 0 ||
        question.answerIndex > 3 ||
        !question.answerDisplay ||
        typeof question.answerDisplay !== "object" ||
        !isNonEmptyString(question.explanation)
      )
        throw new Error(`${level} 題目資料不完整`);
    });
  });
  return data;
}

function validateJapaneseJlptReadingBank(data) {
  const availability = data && data.availability;
  const profile =
    data &&
    data.selectionProfiles &&
    data.selectionProfiles.N4 &&
    data.selectionProfiles.N4.initial;
  if (
    !data ||
    data.schemaVersion !== 1 ||
    data.dataVersion !== JAPANESE_JLPT_READING_DATA_VERSION ||
    data.policyVersion !== JAPANESE_JLPT_READING_POLICY_VERSION
  )
    throw new Error("閱讀題庫格式或版本不符");
  if (
    !availability ||
    availability.N5.available !== false ||
    availability.N5.setCount !== 0 ||
    availability.N5.questionCount !== 0 ||
    availability.N4.available !== true ||
    availability.N4.setCount !== 105 ||
    availability.N4.questionCount !== 150
  )
    throw new Error("閱讀題庫可用狀態或統計不符");
  if (
    !profile ||
    profile.profileVersion !== JAPANESE_JLPT_READING_PROFILE_ID ||
    profile.selectionMode !== "fixed-manifest" ||
    profile.setCount !== 10 ||
    profile.questionCount !== 14 ||
    !Array.isArray(profile.setIds) ||
    profile.setIds.length !== 10 ||
    profile.setIds.some(
      (id, index) => id !== JAPANESE_JLPT_READING_SET_IDS[index],
    ) ||
    new Set(profile.setIds).size !== 10
  )
    throw new Error("固定閱讀 manifest 不符");
  if (!Array.isArray(data.readingSets) || data.readingSets.length !== 105)
    throw new Error("閱讀資料組格式不符");
  const selectedSets = profile.setIds.map((id) =>
    data.readingSets.find((set) => set.id === id),
  );
  if (selectedSets.some((set) => !set))
    throw new Error("固定閱讀 manifest 找不到資料組");
  let questionCount = 0;
  selectedSets.forEach((set) => {
    if (
      set.level !== "N4" ||
      !isNonEmptyString(set.id) ||
      !isNonEmptyString(set.sourceSetId) ||
      !isNonEmptyString(set.displayTitle) ||
      !isNonEmptyString(set.displayPassage) ||
      !isNonEmptyString(set.passageKana) ||
      !Array.isArray(set.rubyTerms) ||
      !set.rubyCoverage ||
      typeof set.rubyCoverage !== "object" ||
      !isNonEmptyString(set.rubyCoverage.status) ||
      !Array.isArray(set.rubyCoverage.coveredTerms) ||
      !Array.isArray(set.rubyCoverage.uncoveredHan) ||
      !Array.isArray(set.questions) ||
      set.questions.length === 0
    )
      throw new Error(`${set.id || "未知資料組"} 閱讀本文或 ruby 資料不完整`);
    set.rubyTerms.forEach((term) => {
      if (
        !term ||
        !isNonEmptyString(term.text) ||
        !isNonEmptyString(term.reading)
      )
        throw new Error(`${set.id} rubyTerms 不完整`);
    });
    set.questions.forEach((question, questionIndex) => {
      if (
        !isNonEmptyString(question.id) ||
        !isNonEmptyString(question.displayText) ||
        !Array.isArray(question.options) ||
        question.options.length !== 4 ||
        question.options.some((option) => !isNonEmptyString(option)) ||
        !Number.isInteger(question.answerIndex) ||
        question.answerIndex < 0 ||
        question.answerIndex > 3 ||
        !isNonEmptyString(question.answerDisplay) ||
        !isNonEmptyString(question.explanation)
      )
        throw new Error(`${set.id} 閱讀問題資料不完整`);
      questionCount += 1;
    });
  });
  if (selectedSets.length !== 10 || questionCount !== 14)
    throw new Error("固定閱讀題數不符");
  return { data, selectedSets };
}

const JAPANESE_JLPT_READING_SECTIONS = [
  "short-passage", "medium-passage", "information-search", "notice-and-message",
];
const JAPANESE_JLPT_N5_READING_AUDITED_CONTRACT_VERSION = "17c9d-audited-n5-v1";
const JAPANESE_JLPT_N5_READING_AUDITED_CONTRACT = deepFreezeJapaneseJlptValue({
  "jlpt-reading-17c9b-n5-short-passage-bakery-breakfast": ["short-passage", "2d7d87b888de778cbb5ea086ed80868764e590c63e012b1a72785cff87bff06c", ["jlpt-reading-17c9b-n5-short-bakery-milk-question"], ["jlpt-reading-17c9b-n5-short-bakery-milk-source-question"]],
  "jlpt-reading-17c9b-n5-short-passage-rainy-park-plan": ["short-passage", "cc427fc009cf6911ab8ad29c2e4c5a6489305e2ae7c34fc36f2382df76393c31", ["jlpt-reading-17c9b-n5-short-rain-home-question"], ["jlpt-reading-17c9b-n5-short-rain-home-source-question"]],
  "jlpt-reading-17c9b-n5-medium-passage-family-seaside": ["medium-passage", "e083a98f2dfe143c619146d2f2ccc95f978ed3e5e73941d1d62afd3f5655c823", ["jlpt-reading-17c9b-n5-medium-sea-pack-question", "jlpt-reading-17c9b-n5-medium-sea-time-question"], ["jlpt-reading-17c9b-n5-medium-sea-pack-source-question", "jlpt-reading-17c9b-n5-medium-sea-time-source-question"]],
  "jlpt-reading-17c9b-n5-medium-passage-morning-train": ["medium-passage", "abf270c4f3d3ddc736f9942f747f132bd665cc6f353a1f16f31904deb50f6e85", ["jlpt-reading-17c9b-n5-medium-train-depart-question", "jlpt-reading-17c9b-n5-medium-train-walk-question"], ["jlpt-reading-17c9b-n5-medium-train-depart-source-question", "jlpt-reading-17c9b-n5-medium-train-walk-source-question"]],
  "jlpt-reading-17c9b-n5-information-search-fruit-shop-prices": ["information-search", "d9495fa5b2f3c161559c002e334c18bc7aaa090001028de6837b2e6e9fdec6fd", ["jlpt-reading-17c9b-n5-info-fruit-cheapest-question", "jlpt-reading-17c9b-n5-info-fruit-banana-question"], ["jlpt-reading-17c9b-n5-info-fruit-cheapest-source-question", "jlpt-reading-17c9b-n5-info-fruit-banana-source-question"]],
  "jlpt-reading-17c9b-n5-information-search-library-hours": ["information-search", "aa5832cb2f03a6cc341ea3709040fe05984d92dae261e46104e52efd88f81299", ["jlpt-reading-17c9b-n5-info-library-closed-question", "jlpt-reading-17c9b-n5-info-library-saturday-question"], ["jlpt-reading-17c9b-n5-info-library-closed-source-question", "jlpt-reading-17c9b-n5-info-library-saturday-source-question"]],
  "jlpt-reading-17c9b-n5-notice-and-message-home-curry-message": ["notice-and-message", "b6fa4c451d4bd901236d2100782932394cf1e6d83d1412a6a2aaeac0f66543b2", ["jlpt-reading-17c9b-n5-message-eat-curry-question"], ["jlpt-reading-17c9b-n5-message-eat-curry-source-question"]],
  "jlpt-reading-17c9b-n5-notice-and-message-school-trip-notice": ["notice-and-message", "86ec54c74e447367ada90fcf47262e480ed1ece5aafbf891a808f072eaebafa9", ["jlpt-reading-17c9b-n5-notice-trip-arrival-question"], ["jlpt-reading-17c9b-n5-notice-trip-arrival-source-question"]],
});
const JAPANESE_JLPT_N5_READING_SET_METADATA_CONTRACT = deepFreezeJapaneseJlptValue({
  "jlpt-reading-17c9b-n5-short-passage-bakery-breakfast": ["みじかいぶん", "表示文はひらがな・カタカナ中心とし、漢字を使わないため ruby の推測は不要。"],
  "jlpt-reading-17c9b-n5-short-passage-rainy-park-plan": ["みじかいぶん", "表示文はひらがな・カタカナ中心とし、漢字を使わないため ruby の推測は不要。"],
  "jlpt-reading-17c9b-n5-medium-passage-family-seaside": ["ちゅうくらいのぶん", "表示文はひらがな・カタカナ中心とし、漢字を使わないため ruby の推測は不要。"],
  "jlpt-reading-17c9b-n5-medium-passage-morning-train": ["ちゅうくらいのぶん", "表示文はひらがな・カタカナ中心とし、漢字を使わないため ruby の推測は不要。"],
  "jlpt-reading-17c9b-n5-information-search-fruit-shop-prices": ["ねだんひょう", "表示文はひらがな・カタカナ中心とし、漢字を使わないため ruby の推測は不要。"],
  "jlpt-reading-17c9b-n5-information-search-library-hours": ["じかんひょう", "表示文はひらがな・カタカナ中心とし、漢字を使わないため ruby の推測は不要。"],
  "jlpt-reading-17c9b-n5-notice-and-message-home-curry-message": ["いえのメッセージ", "表示文はひらがな・カタカナ中心とし、漢字を使わないため ruby の推測は不要。"],
  "jlpt-reading-17c9b-n5-notice-and-message-school-trip-notice": ["がっこうのおしらせ", "表示文はひらがな・カタカナ中心とし、漢字を使わないため ruby の推測は不要。"],
});
const JAPANESE_JLPT_N4_TYPE_TO_SECTION_CONTRACT_VERSION = "17c2-type-to-section-v1";
const JAPANESE_JLPT_N4_TYPE_TO_SECTION_CONTRACT = deepFreezeJapaneseJlptValue({
  "short-passage": ["短文理解", "文意推論", "日記", "活動紹介", "旅行メモ", "朋友訊息"],
  "medium-passage": ["中短文理解"],
  "information-search": ["情報検索", "時刻表", "分別表", "簡單行程表"],
  "notice-and-message": ["社區公告", "ホテル案内", "交通通知", "伝言メモ", "学校通知", "店家公告", "失物招領公告", "使用規則", "預約確認", "店員說明", "店家資訊", "宅配通知", "交通案内", "ホテル受付案内", "病院案内", "店長メモ", "図書館公告", "映画館公告", "活動通知"],
});
const JAPANESE_JLPT_N5_GENERIC_DISTRACTOR_REASON = /^(?:(?:這個)?(?:選項|答案)?(?:是)?(?:不正確|不符合題意|錯誤|不對|不是正確答案)|這個選項不符合題目要求，因此不是正確答案|本文と一致しないため不正解|這個答案與本文不同，所以不能選)[。.]?$/u;

const JAPANESE_JLPT_N5_READING_TEXT_CONTRACT = deepFreezeJapaneseJlptValue({"jlpt-reading-17c9b-n5-short-passage-bakery-breakfast":["パンやのあさ","パンやのあさ","あさ、みきさんはパンをかいました。でも、ぎゅうにゅうはうちにあるので、かいませんでした。","あさ、みきさんはパンをかいました。でも、ぎゅうにゅうはうちにあるので、かいませんでした。",[["みきさんはなにをかいませんでしたか。","みきさんはなにをかいませんでしたか。"]]],"jlpt-reading-17c9b-n5-short-passage-rainy-park-plan":["にちようびのよてい","にちようびのよてい","けんさんはにちようびにこうえんへいきます。あめのときは、うちでいもうととえをかきます。","けんさんはにちようびにこうえんへいきます。あめのときは、うちでいもうととえをかきます。",[["あめのとき、けんさんはなにをしますか。","あめのとき、けんさんはなにをしますか。"]]],"jlpt-reading-17c9b-n5-medium-passage-family-seaside":["かぞくでうみへ","かぞくでうみへ","さきさんのかぞくはどようびにうみへいきます。おとうさんはおにぎりをつくり、さきさんはみずとタオルをかばんにいれます。あさくじにくるまでうちをでて、ひるまでうみであそびます。","さきさんのかぞくはどようびにうみへいきます。おとうさんはおにぎりをつくり、さきさんはみずとタオルをかばんにいれます。あさくじにくるまでうちをでて、ひるまでうみであそびます。",[["さきさんはなにをかばんにいれますか。","さきさんはなにをかばんにいれますか。"],["かぞくはいつうちをでますか。","かぞくはいつうちをでますか。"]]],"jlpt-reading-17c9b-n5-medium-passage-morning-train":["でんしゃにのるあさ","でんしゃにのるあさ","ゆうたさんはまいあさしちじにおきます。きょうはでんしゃがはちじにでます。えきまであるいてじゅっぷんです。あさごはんをたべて、しちじよんじゅっぷんにうちをでます。","ゆうたさんはまいあさしちじにおきます。きょうはでんしゃがはちじにでます。えきまであるいてじゅっぷんです。あさごはんをたべて、しちじよんじゅっぷんにうちをでます。",[["ゆうたさんはなんじにうちをでますか。","ゆうたさんはなんじにうちをでますか。"],["うちからえきまで、どのくらいかかりますか。","うちからえきまで、どのくらいかかりますか。"]]],"jlpt-reading-17c9b-n5-information-search-fruit-shop-prices":["くだものや","くだものや","くだものや\nもの｜ねだん\nりんご｜ひゃくえん\nバナナ｜はちじゅうえん\nみかん｜ろくじゅうえん","くだものや\nもの｜ねだん\nりんご｜ひゃくえん\nバナナ｜はちじゅうえん\nみかん｜ろくじゅうえん",[["いちばんやすいものはどれですか。","いちばんやすいものはどれですか。"],["バナナはいくらですか。","バナナはいくらですか。"]]],"jlpt-reading-17c9b-n5-information-search-library-hours":["としょかんのじかん","としょかんのじかん","としょかんのじかん\nようび｜あいているじかん\nげつようび｜やすみ\nかようび｜くじからごじ\nどようび｜じゅうじからよじ","としょかんのじかん\nようび｜あいているじかん\nげつようび｜やすみ\nかようび｜くじからごじ\nどようび｜じゅうじからよじ",[["としょかんがやすみなのはなんようびですか。","としょかんがやすみなのはなんようびですか。"],["どようびはなんじにあきますか。","どようびはなんじにあきますか。"]]],"jlpt-reading-17c9b-n5-notice-and-message-home-curry-message":["ははのメモ","ははのメモ","たなかさんへ。れいぞうこのカレーをたべてください。サラダはまだできていません。わたしはろくじごろかえります。ははより。","たなかさんへ。れいぞうこのカレーをたべてください。サラダはまだできていません。わたしはろくじごろかえります。ははより。",[["たなかさんはなにをたべますか。","たなかさんはなにをたべますか。"]]],"jlpt-reading-17c9b-n5-notice-and-message-school-trip-notice":["えんそくのおしらせ","えんそくのおしらせ","せんせいからのおしらせです。あしたはえんそくです。はちじはんまでにがっこうのもんへきてください。おべんとうをもってきてください。","せんせいからのおしらせです。あしたはえんそくです。はちじはんまでにがっこうのもんへきてください。おべんとうをもってきてください。",[["なんじまでにがっこうへいきますか。","なんじまでにがっこうへいきますか。"]]]});

function validateJapaneseJlptN5InformationMaterial(set, question) {
  const material = set.material;
  if (!material || !isNonEmptyString(material.id) || !isNonEmptyString(material.type) ||
      !Array.isArray(material.headings) || !material.headings.length ||
      !Array.isArray(material.columns) || !material.columns.length || !Array.isArray(material.rows) || !material.rows.length)
    throw new Error("N5 information material contract 無效");
  const uniqueIds = (items) => items.every((item) => item && isNonEmptyString(item.id)) &&
    new Set(items.map((item) => item.id)).size === items.length;
  if (!uniqueIds(material.headings) || !uniqueIds(material.columns) || !uniqueIds(material.rows) ||
      material.headings.some((heading) => !isNonEmptyString(heading.label)) ||
      material.columns.some((column) => !isNonEmptyString(column.label)))
    throw new Error("N5 information material identity 無效");
  if (material.rows.some((row) => !Array.isArray(row.cells) || row.cells.length !== material.columns.length))
    throw new Error("N5 information row width 無效");
  const cells = material.rows.flatMap((row) => row.cells);
  const allMaterialIds = [...material.headings, ...material.columns, ...material.rows, ...cells].map((item) => item.id);
  if (!uniqueIds(cells) || cells.some((cell) => !isNonEmptyString(cell.text)) ||
      new Set(allMaterialIds).size !== allMaterialIds.length)
    throw new Error("N5 information cell identity 無效");
  const projection = [
    material.headings.map((heading) => heading.label).join("｜"),
    material.columns.map((column) => column.label).join("｜"),
    ...material.rows.map((row) => row.cells.map((cell) => cell.text).join("｜")),
  ].join("\n");
  if (material.plainTextProjection !== projection) throw new Error("N5 information projection 漂移");
  const rowById = new Map(material.rows.map((row) => [row.id, row]));
  if (!Array.isArray(question.informationEvidence) || !question.informationEvidence.length ||
      !["all-material-rows", "referenced-row"].includes(question.informationEvidenceScope))
    throw new Error("N5 information evidence scope 無效");
  const evidenceRows = new Set(); const evidenceCells = new Set();
  question.informationEvidence.forEach((evidence) => {
    const row = evidence && rowById.get(evidence.rowId);
    if (!row || evidenceRows.has(evidence.rowId) || !Array.isArray(evidence.cellIds) || evidence.cellIds.length < 2)
      throw new Error("N5 information evidence row 無效");
    evidenceRows.add(evidence.rowId);
    const ownedCells = new Set(row.cells.map((cell) => cell.id));
    evidence.cellIds.forEach((cellId) => {
      if (!ownedCells.has(cellId) || evidenceCells.has(cellId)) throw new Error("N5 information evidence cell 無效");
      evidenceCells.add(cellId);
    });
  });
  if (question.informationEvidenceScope === "all-material-rows" &&
      (evidenceRows.size !== material.rows.length || material.rows.some((row) => !evidenceRows.has(row.id))))
    throw new Error("N5 all-material-rows evidence 不完整");
}

function validateJapaneseJlptReadingSet(set, expectedLevel, sourceBank) {
  const audited = expectedLevel === "N5" && JAPANESE_JLPT_N5_READING_AUDITED_CONTRACT[set && set.id];
  const auditedText = expectedLevel === "N5" && JAPANESE_JLPT_N5_READING_TEXT_CONTRACT[set && set.id];
  const auditedMetadata = expectedLevel === "N5" && JAPANESE_JLPT_N5_READING_SET_METADATA_CONTRACT[set && set.id];
  if (!set || set.level !== expectedLevel || !JAPANESE_JLPT_READING_SECTIONS.includes(set.section) ||
      !isNonEmptyString(set.id) || !isNonEmptyString(set.sourceSetId) ||
      !isNonEmptyString(set.originalTitle) || !isNonEmptyString(set.displayTitle) ||
      !isNonEmptyString(set.originalPassage) || !isNonEmptyString(set.displayPassage) ||
      !isNonEmptyString(set.passageKana) || !Array.isArray(set.rubyTerms) ||
      !set.rubyCoverage || typeof set.rubyCoverage !== "object" ||
      !Array.isArray(set.rubyCoverage.coveredTerms) || !Array.isArray(set.rubyCoverage.uncoveredHan) ||
      !isNonEmptyString(set.rubyCoverage.status) || !isNonEmptyString(set.kanjiPolicy) ||
      !Array.isArray(set.questions) || !set.questions.length)
    throw new Error(`${sourceBank} reading set contract 無效`);
  if (expectedLevel === "N5" && (!audited || !auditedMetadata || set.sourceSetId !== set.id || set.section !== audited[0] ||
      set.type !== auditedMetadata[0] || set.sourceType !== auditedMetadata[0] || set.type !== set.sourceType ||
      set.kanjiPolicy !== auditedMetadata[1] || set.rubyCoverage.status !== "complete" ||
      set.rubyCoverage.coveredTerms.length !== 0 || set.rubyCoverage.uncoveredHan.length !== 0 ||
      set.rubyTerms.length !== 0 ||
      set.sourceDigest !== audited[1] || !auditedText || set.originalTitle !== auditedText[0] ||
      set.displayTitle !== auditedText[1] || set.originalPassage !== auditedText[2] ||
      set.displayPassage !== auditedText[3] || set.questions.length !== audited[2].length ||
      set.sourceSetQuestionCount !== set.questions.length || set.reviewStatus !== "approved-for-derived-bank" ||
      set.reviewVersion !== "17c9b-review-v1" || set.reviewMethod !== "site-internal-editorial" ||
      !isNonEmptyString(set.provenance) || set.originalTitle !== set.displayTitle ||
      set.originalPassage !== set.displayPassage)) throw new Error("N5 audited reading contract 無效");
  set.rubyTerms.forEach((term) => {
    if (!term || !isNonEmptyString(term.text) || !isNonEmptyString(term.reading))
      throw new Error("reading ruby contract 無效");
    if (expectedLevel === "N5" && /[一-龯々〆ヵヶ]/u.test(term.reading))
      throw new Error("N5 ruby reading 不得包含漢字");
  });
  set.questions.forEach((question, questionIndex) => {
    if (!question || !isNonEmptyString(question.id) || !isNonEmptyString(question.sourceQuestionId) ||
        !isNonEmptyString(question.originalText) || !isNonEmptyString(question.displayText) ||
        !Array.isArray(question.options) || question.options.length !== 4 ||
        question.options.some((option) => !isNonEmptyString(option)) || new Set(question.options).size !== 4 ||
        !Number.isInteger(question.answerIndex) || question.answerIndex < 0 || question.answerIndex > 3 ||
        question.answerDisplay !== question.options[question.answerIndex] || !isNonEmptyString(question.explanation))
      throw new Error(`${sourceBank} reading question contract 無效`);
    if (expectedLevel === "N5" && (question.id !== audited[2][questionIndex] ||
        question.sourceQuestionId !== audited[3][questionIndex] ||
        question.originalText !== auditedText[4][questionIndex][0] ||
        question.displayText !== auditedText[4][questionIndex][1] ||
        !isNonEmptyString(question.questionKana) ||
        question.derivationVersion !== "17c9c-v1" || question.uniqueAnswerReviewed !== true ||
        !isNonEmptyString(question.correctAnswerReview) ||
        ((!Array.isArray(question.passageEvidence) || !question.passageEvidence.length) &&
         (!Array.isArray(question.informationEvidence) || !question.informationEvidence.length)) ||
        !Array.isArray(question.optionReviews) ||
        question.optionReviews.length !== 4 || question.optionReviews.some((review, index) =>
          !review || review.optionIndex !== index || review.option !== question.options[index] ||
          !isNonEmptyString(review.verdict) || !isNonEmptyString(review.reason))))
      throw new Error("N5 reading question review contract 無效");
    if (expectedLevel === "N5") {
      const supported = question.optionReviews.filter((review) => review.verdict === "supported");
      const rejected = question.optionReviews.filter((review) => review.verdict === "rejected");
      const normalizedReasons = rejected.map((review) => review.reason.trim().replace(/[。.!！?？]+$/u, ""));
      if (supported.length !== 1 || supported[0].optionIndex !== question.answerIndex || rejected.length !== 3 ||
          new Set(normalizedReasons).size !== 3 || rejected.some((review) =>
            review.reason.trim().length < 4 || JAPANESE_JLPT_N5_GENERIC_DISTRACTOR_REASON.test(review.reason.trim())))
        throw new Error("N5 option review verdict contract 無效");
      const spanIds = new Set();
      (question.passageEvidence || []).forEach((evidence) => {
        const points = Array.from(set.displayPassage);
        if (!evidence || !isNonEmptyString(evidence.spanId) || spanIds.has(evidence.spanId) ||
            !Number.isSafeInteger(evidence.startCodePoint) || !Number.isSafeInteger(evidence.endCodePoint) ||
            evidence.startCodePoint < 0 || evidence.endCodePoint <= evidence.startCodePoint ||
            evidence.endCodePoint > points.length ||
            evidence.text !== points.slice(evidence.startCodePoint, evidence.endCodePoint).join(""))
          throw new Error("N5 passage evidence span contract 無效");
        spanIds.add(evidence.spanId);
      });
    }
    if (expectedLevel === "N5" && set.section === "information-search" &&
        (!set.material || typeof set.material !== "object" || !Array.isArray(question.informationEvidence) ||
         !question.informationEvidence.length)) throw new Error("N5 information material contract 無效");
    if (expectedLevel === "N5" && set.section === "information-search")
      validateJapaneseJlptN5InformationMaterial(set, question);
  });
}

function adaptJapaneseJlptReadingQuestion(set, question, level, sourceBank, indexes = {}) {
  validateJapaneseJlptReadingSet(set, level, sourceBank);
  if (!set.questions.includes(question)) throw new Error("reading question 不屬於 canonical set");
  const candidate = {
    level, section: "reading", questionType: set.section, sourceBank,
    setId: set.id, sourceSetId: set.sourceSetId, questionId: question.id,
    id: question.id, sourceQuestionId: question.sourceQuestionId,
    originalTitle: set.originalTitle, displayTitle: set.displayTitle,
    originalPassage: set.originalPassage, displayPassage: set.displayPassage,
    passageKana: set.passageKana, rubyTerms: set.rubyTerms, rubyCoverage: set.rubyCoverage,
    kanjiPolicy: set.kanjiPolicy, type: set.type, sourceType: set.sourceType,
    originalText: question.originalText, displayText: question.displayText,
    question: question.displayText, questionKana: question.questionKana,
    options: question.options, answerIndex: question.answerIndex,
    answerDisplay: question.answerDisplay, explanation: question.explanation,
    readingSetIndex: indexes.readingSetIndex, readingSetCount: indexes.readingSetCount,
    readingQuestionIndex: indexes.readingQuestionIndex,
    readingQuestionCount: set.questions.length, sourceSetQuestionCount: set.questions.length,
  };
  ["reviewStatus", "reviewVersion", "reviewMethod", "sourceDigest", "uniqueAnswerReviewSummary",
    "disclaimer", "provenance", "material"].forEach((key) => {
    if (Object.prototype.hasOwnProperty.call(set, key)) candidate[key] = set[key];
  });
  ["uniqueAnswerReviewed", "optionReviews", "correctAnswerReview", "passageEvidence",
    "informationEvidence", "informationEvidenceScope", "derivationVersion"].forEach((key) => {
    if (Object.prototype.hasOwnProperty.call(question, key)) candidate[key] = question[key];
  });
  return deepCloneJapaneseJlptValue(candidate);
}
function adaptJapaneseJlptN5ReadingQuestion(set, question, indexes) {
  return adaptJapaneseJlptReadingQuestion(set, question, "N5", "japaneseJlptReadingN5Questions", indexes);
}
function adaptJapaneseJlptN4ReadingQuestion(set, question, indexes) {
  return adaptJapaneseJlptReadingQuestion(set, question, "N4", "japaneseJlptReadingQuestions", indexes);
}
function createJapaneseJlptReadingCandidates(data, level) {
  const n5 = level === "N5";
  const expected = n5 ? { "short-passage": 2, "medium-passage": 4, "information-search": 4, "notice-and-message": 2 } :
    { "short-passage": 41, "medium-passage": 35, "information-search": 33, "notice-and-message": 41 };
  const expectedN5Sets = { "short-passage": 2, "medium-passage": 2, "information-search": 2, "notice-and-message": 2 };
  if (!data || data.schemaVersion !== (n5 ? "1.0.0" : 1) ||
      data.dataVersion !== (n5 ? "17c9c-n5-reading-v1" : "17c2-n4-reading-v1") ||
      (n5 ? data.derivationVersion !== "17c9c-v1" || data.sourceVersion !== "17c9b-v1" ||
        data.manifestVersion !== "17c9b-v1" || data.reviewVersion !== "17c9b-review-v1" ||
        JSON.stringify(data.generatedFrom) !== JSON.stringify(["japaneseJlptReadingN5ReviewedSource.json", "japaneseJlptReadingN5ReviewManifest.json"]) ||
        !data.inventory || data.inventory.level !== "N5" || data.inventory.setCount !== 8 ||
        data.inventory.questionCount !== 12 || data.inventory.seedCapacity !== true || data.inventory.productQuota !== false ||
        !data.inventory.sections || JAPANESE_JLPT_READING_SECTIONS.some((section) => {
          const inventory = data.inventory.sections[section];
          return !inventory || inventory.setCount !== expectedN5Sets[section] ||
            inventory.questionCount !== expected[section];
        }) || Object.keys(data.inventory.sections).length !== JAPANESE_JLPT_READING_SECTIONS.length
        : data.policyVersion !== "17c2-reading-internal-v1" || !data.availability || !data.availability.N5 ||
          data.availability.N5.available !== false || data.availability.N5.setCount !== 0 ||
          data.availability.N5.questionCount !== 0 ||
          data.availability.N4.available !== true || data.availability.N4.setCount !== 105 ||
          data.availability.N4.questionCount !== 150 ||
          JSON.stringify(data.typeToSection) !== JSON.stringify(JAPANESE_JLPT_N4_TYPE_TO_SECTION_CONTRACT)) ||
      !Array.isArray(data.readingSets) ||
      data.readingSets.length !== (n5 ? 8 : 105)) throw new Error(`${level} reading bank contract 無效`);
  const identities = { set: new Set(), sourceSet: new Set(), question: new Set(), sourceQuestion: new Set() };
  const candidates = [];
  data.readingSets.forEach((set, setIndex) => {
    validateJapaneseJlptReadingSet(set, level, n5 ? "japaneseJlptReadingN5Questions" : "japaneseJlptReadingQuestions");
    if (!n5) {
      const match = /^jlpt-reading-set-n4-(\d{3})$/.exec(set.id);
      const suffix = match && match[1];
      const allowedTypes = JAPANESE_JLPT_N4_TYPE_TO_SECTION_CONTRACT[set.section];
      if (!suffix || set.sourceSetId !== `jp-reading-set-n4-${suffix}` ||
          !Array.isArray(allowedTypes) || !allowedTypes.includes(set.type))
        throw new Error("N4 canonical set identity/type contract 無效");
    }
    if (identities.set.has(set.id) || identities.sourceSet.has(set.sourceSetId)) throw new Error("reading set identity collision");
    identities.set.add(set.id); identities.sourceSet.add(set.sourceSetId);
    set.questions.forEach((question, questionIndex) => {
      if (!n5) {
        const setSuffix = /^jlpt-reading-set-n4-(\d{3})$/.exec(set.id)[1];
        const questionSuffix = String(questionIndex + 1).padStart(2, "0");
        if (question.id !== `jlpt-reading-q-n4-${setSuffix}-${questionSuffix}` ||
            question.sourceQuestionId !== `jp-reading-q-n4-${setSuffix}-${questionSuffix}`)
          throw new Error("N4 canonical question identity contract 無效");
      }
      if (identities.question.has(question.id) || identities.sourceQuestion.has(question.sourceQuestionId))
        throw new Error("reading question identity collision");
      identities.question.add(question.id); identities.sourceQuestion.add(question.sourceQuestionId);
      const candidate = (n5 ? adaptJapaneseJlptN5ReadingQuestion : adaptJapaneseJlptN4ReadingQuestion)(set, question, {
        readingSetIndex: setIndex, readingSetCount: data.readingSets.length, readingQuestionIndex: questionIndex,
      });
      candidates.push(candidate);
    });
  });
  JAPANESE_JLPT_READING_SECTIONS.forEach((section) => {
    if (candidates.filter((candidate) => candidate.questionType === section).length !== expected[section])
      throw new Error(`${level}/${section} reading inventory 無效`);
    if (n5 && (data.readingSets.filter((set) => set.section === section).length !== expectedN5Sets[section] ||
        data.readingSets.filter((set) => set.section === section)
          .reduce((count, set) => count + set.questions.length, 0) !== expected[section]))
      throw new Error(`N5/${section} actual inventory 無效`);
  });
  return candidates;
}
function createJapaneseJlptN5ReadingCandidates(data) { return createJapaneseJlptReadingCandidates(data, "N5"); }
function createJapaneseJlptN4ReadingCandidates(data) { return createJapaneseJlptReadingCandidates(data, "N4"); }

const JAPANESE_JLPT_PRODUCT_BANKS = Object.freeze([
  ["vocabulary auto", "JAPANESE_JLPT_VOCABULARY_AUTO_URL", "japaneseJlptVocabularyAutoQuestions.json"],
  ["vocabulary semantic", "JAPANESE_JLPT_VOCABULARY_SEMANTIC_URL", "japaneseJlptVocabularySemanticQuestions.json"],
  ["grammar form-selection", "JAPANESE_JLPT_GRAMMAR_FORM_SELECTION_URL", "japaneseJlptGrammarFormSelectionQuestions.json"],
  ["sentence-composition", "JAPANESE_JLPT_SENTENCE_COMPOSITION_URL", "japaneseSentenceCompositionQuestions.json"],
  ["N5 reading", "JAPANESE_JLPT_READING_N5_URL", "japaneseJlptReadingN5Questions.json"],
  ["N4 reading", "JAPANESE_JLPT_READING_N4_URL", "japaneseJlptReadingQuestions.json"],
]);

async function buildJapaneseJlptProductCandidates(fetchProvider = fetch) {
  if (typeof fetchProvider !== "function") throw new TypeError("JLPT fetch provider 無效");
  const responses = await Promise.all(JAPANESE_JLPT_PRODUCT_BANKS.map(async ([label, globalName, path]) => {
    const response = await fetchProvider(window[globalName] || path);
    if (!response || !response.ok) throw new Error(`${label}: HTTP ${response && response.status || "未知"}`);
    return [label, response];
  }));
  const parsed = await Promise.all(responses.map(async ([label, response]) => {
    try { return await response.json(); }
    catch (error) { throw new Error(`${label}: JSON 解析失敗（${error instanceof Error ? error.message : "未知錯誤"}）`); }
  }));
  const [auto, semantic, formSelection, sentenceComposition, n5Reading, n4Reading] = parsed;
  const candidates = [
    ...createJapaneseJlptVocabularyDerivedCandidates(auto, semantic),
    ...createJapaneseJlptGrammarFormSelectionCandidates(formSelection),
    ...createJapaneseJlptSentenceCompositionCandidates(sentenceComposition),
    ...createJapaneseJlptN5ReadingCandidates(n5Reading),
    ...createJapaneseJlptN4ReadingCandidates(n4Reading),
    ...createJapaneseJlptListeningCandidates(JAPANESE_LISTENING_QUESTIONS),
  ];
  for (const level of JAPANESE_JLPT_LEVELS) {
    const { profile, levelProfile } = validateJapaneseJlptProfile(
      JAPANESE_JLPT_PROFILE_REGISTRY, JAPANESE_JLPT_PRODUCT_PROFILE_VERSION,
      JAPANESE_JLPT_PRODUCT_PROFILE_ID, level,
    );
    prepareJapaneseJlptCandidatePools(level, profile, levelProfile, candidates, profile.profileVersion);
  }
  return candidates;
}

async function loadJapaneseJlptProductBanks(fetchProvider = fetch) {
  if (japaneseJlptProductCandidates || japaneseJlptIsLoading) return;
  japaneseJlptIsLoading = true;
  japaneseJlptProductLoadError = "";
  renderJapaneseJlptPanel();
  try {
    const nextCandidates = await buildJapaneseJlptProductCandidates(fetchProvider);
    // Transaction-like commit point: candidates and active profile become visible together.
    japaneseJlptProductCandidates = nextCandidates;
    japaneseJlptListeningCandidates = deepFreezeJapaneseJlptValue(
      nextCandidates.filter((candidate) => candidate.section === "listening"),
    );
    japaneseJlptActiveProfileVersion = JAPANESE_JLPT_PRODUCT_PROFILE_VERSION;
    japaneseJlptActiveProfileId = JAPANESE_JLPT_PRODUCT_PROFILE_ID;
  } catch (error) {
    japaneseJlptProductCandidates = null;
    japaneseJlptListeningCandidates = null;
    japaneseJlptActiveProfileVersion = JAPANESE_JLPT_PRODUCT_PROFILE_VERSION;
    japaneseJlptActiveProfileId = JAPANESE_JLPT_PRODUCT_PROFILE_ID;
    japaneseJlptProductLoadError = `完整測驗題庫載入失敗，無法開始：${error instanceof Error ? error.message : "未知錯誤"}`;
    clearJapaneseJlptSession();
  } finally {
    japaneseJlptIsLoading = false;
    renderJapaneseJlptPanel();
  }
}

async function loadJapaneseJlptQuestionBank(fetchProvider = fetch) {
  if (japaneseJlptQuestionBank || japaneseJlptIsLoading) return;
  japaneseJlptIsLoading = true;
  japaneseJlptLoadError = "";
  renderJapaneseJlptPanel();
  try {
    const response = await fetchProvider(
      window.JAPANESE_JLPT_VOCABULARY_GRAMMAR_URL ||
        "japaneseJlptVocabularyGrammarQuestions.json?v=17b1",
    );
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    japaneseJlptQuestionBank = validateJapaneseJlptQuestionBank(
      await response.json(),
    );
  } catch (error) {
    japaneseJlptQuestionBank = null;
    japaneseJlptLoadError = `JLPT 單字・文法題庫載入失敗：${error instanceof Error ? error.message : "未知錯誤"}。請稍後重新整理頁面。`;
  } finally {
    japaneseJlptIsLoading = false;
    renderJapaneseJlptPanel();
  }
}

async function loadJapaneseJlptReadingBank(fetchProvider = fetch) {
  if (japaneseJlptReadingBank || japaneseJlptReadingIsLoading) return;
  japaneseJlptReadingIsLoading = true;
  japaneseJlptReadingLoadError = "";
  renderJapaneseJlptPanel();
  try {
    const response = await fetchProvider(
      window.JAPANESE_JLPT_READING_URL ||
        "japaneseJlptReadingQuestions.json?v=17c2",
    );
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    japaneseJlptReadingBank = validateJapaneseJlptReadingBank(
      await response.json(),
    );
  } catch (error) {
    japaneseJlptReadingBank = null;
    japaneseJlptReadingLoadError = `N4 閱讀題庫載入失敗：${error instanceof Error ? error.message : "未知錯誤"}。N4 暫時無法開始；N5 仍可使用。`;
  } finally {
    japaneseJlptReadingIsLoading = false;
    renderJapaneseJlptPanel();
  }
}

function clearJapaneseJlptSession() {
  resetJapaneseJlptListeningPlayback();
  japaneseJlptSession = null;
  if (japaneseJlptQuestionContent) {
    japaneseJlptQuestionContent.replaceChildren();
    japaneseJlptQuestionContent.hidden = true;
  }
}

function resetJapaneseJlptState() {
  clearJapaneseJlptSession();
  selectedJapaneseJlptLevel = null;
  japaneseJlptLevelButtons.forEach((button) => {
    button.classList.remove("is-active");
    button.setAttribute("aria-pressed", "false");
  });
  if (japaneseJlptStatus) japaneseJlptStatus.replaceChildren();
  if (japaneseJlptLevelSetup) japaneseJlptLevelSetup.hidden = false;
  if (japaneseJlptStatus) japaneseJlptStatus.hidden = false;
  if (japaneseJlptStartActions) japaneseJlptStartActions.hidden = false;
  if (japaneseJlptUnavailableNote) japaneseJlptUnavailableNote.hidden = false;
  if (startJapaneseJlptMockButton) startJapaneseJlptMockButton.disabled = true;
}

function renderJapaneseJlptPanel() {
  japaneseJlptLevelButtons.forEach((button) => {
    const selected =
      button.dataset.japaneseJlptLevel === selectedJapaneseJlptLevel;
    button.classList.toggle("is-active", selected);
    button.setAttribute("aria-pressed", String(selected));
  });
  if (!japaneseJlptStatus) return;
  japaneseJlptStatus.replaceChildren();
  let selectedLevelProfile = null;
  if (selectedJapaneseJlptLevel)
    selectedLevelProfile = validateJapaneseJlptProfile(
      JAPANESE_JLPT_PROFILE_REGISTRY, japaneseJlptActiveProfileVersion,
      japaneseJlptActiveProfileId, selectedJapaneseJlptLevel,
    ).levelProfile;
  const productActive = japaneseJlptActiveProfileVersion === JAPANESE_JLPT_PRODUCT_PROFILE_VERSION;
  const canStart = Boolean(
    selectedLevelProfile && !japaneseJlptSession &&
    (productActive ? japaneseJlptProductCandidates : japaneseJlptQuestionBank) &&
    (productActive || !selectedLevelProfile.sections.reading.included || japaneseJlptReadingBank),
  );
  if (startJapaneseJlptMockButton)
    startJapaneseJlptMockButton.disabled = !canStart;
  if (japaneseJlptIsLoading || japaneseJlptReadingIsLoading) {
    const p = document.createElement("p");
    p.textContent = "正在獨立載入並驗證 JLPT 題庫…";
    japaneseJlptStatus.appendChild(p);
  }
  if (japaneseJlptLoadError) {
    const p = document.createElement("p");
    p.textContent = japaneseJlptLoadError;
    japaneseJlptStatus.appendChild(p);
    return;
  }
  if (japaneseJlptProductLoadError) {
    const p = document.createElement("p");
    p.textContent = japaneseJlptProductLoadError;
    japaneseJlptStatus.appendChild(p);
  }
  if (!productActive && !japaneseJlptQuestionBank) {
    const p = document.createElement("p");
    p.textContent = "JLPT 單字・文法題庫尚未載入。";
    japaneseJlptStatus.appendChild(p);
    return;
  }
  if (!selectedJapaneseJlptLevel) {
    const p = document.createElement("p");
    p.textContent = "請選擇 N5 或 N4 查看目前可用資料狀態。";
    japaneseJlptStatus.appendChild(p);
    return;
  }
  const levelProfile = selectedLevelProfile;
  const heading = document.createElement("p");
  heading.className = "sentence-composition-mode";
  heading.textContent = `${productActive ? "正式模式" : "相容模式"}・已選擇 ${selectedJapaneseJlptLevel}・固定共 ${levelProfile.total} 題`;
  const list = document.createElement("ul");
  [`單字 ${levelProfile.sections.vocabulary.total} 題`, `文法 ${levelProfile.sections.grammar.total} 題`].forEach((text) => {
    const item = document.createElement("li");
    item.textContent = text;
    list.appendChild(item);
  });
  const reading = document.createElement("li");
  reading.textContent = productActive
    ? `閱讀 ${levelProfile.sections.reading.total} 題`
    : selectedJapaneseJlptLevel === "N5"
      ? "閱讀：相容模式未啟用"
      : japaneseJlptReadingLoadError ||
          (!japaneseJlptReadingBank && !japaneseJlptReadingIsLoading)
        ? japaneseJlptReadingLoadError || "N4 閱讀題庫尚未載入"
        : `閱讀 ${japaneseJlptReadingBank.selectedSets.length} 組／${levelProfile.sections.reading.total} 題`;
  const listening = document.createElement("li");
  listening.textContent = productActive
    ? `聽力 ${levelProfile.sections.listening.total} 題（每題限播放一次）`
    : "聽力：相容模式未啟用";
  list.append(reading, listening);
  japaneseJlptStatus.append(heading, list);
}

function selectJapaneseJlptLevel(level) {
  if (JAPANESE_JLPT_LEVELS.includes(level) && !japaneseJlptSession) {
    selectedJapaneseJlptLevel = level;
    renderJapaneseJlptPanel();
  }
}
function getJapaneseJlptRandomIndex(maxExclusive) {
  if (!Number.isSafeInteger(maxExclusive) || maxExclusive <= 0)
    throw new RangeError("JLPT 隨機索引範圍無效");
  const range = 0x100000000;
  const limit = range - (range % maxExclusive);
  const value = new Uint32Array(1);
  do {
    crypto.getRandomValues(value);
  } while (value[0] >= limit);
  return value[0] % maxExclusive;
}
function shuffleJapaneseJlptArray(items, randomIndexProvider = getJapaneseJlptRandomIndex) {
  if (!Array.isArray(items) || typeof randomIndexProvider !== "function")
    throw new TypeError("JLPT 洗牌參數無效");
  const shuffled = [...items];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = randomIndexProvider(index + 1);
    if (!Number.isInteger(swapIndex) || swapIndex < 0 || swapIndex > index)
      throw new RangeError("JLPT 隨機索引供應器回傳無效值");
    [shuffled[index], shuffled[swapIndex]] = [
      shuffled[swapIndex],
      shuffled[index],
    ];
  }
  return shuffled;
}
function createBalancedJapaneseJlptAnswerPositions(questionCount, randomIndexProvider = getJapaneseJlptRandomIndex) {
  if (!Number.isSafeInteger(questionCount) || questionCount <= 0)
    throw new RangeError("JLPT 題數無效");
  const positionPriority = shuffleJapaneseJlptArray(
    [0, 1, 2, 3],
    randomIndexProvider,
  );
  const counts = [0, 1, 2, 3].map(
    (position) =>
      Math.floor(questionCount / 4) +
      (positionPriority.indexOf(position) < questionCount % 4 ? 1 : 0),
  );
  const positions = counts.flatMap((count, position) =>
    Array.from({ length: count }, () => position),
  );
  return shuffleJapaneseJlptArray(positions, randomIndexProvider);
}
function randomizeJapaneseJlptQuestionOptions(questionSnapshot, targetAnswerIndex, randomIndexProvider = getJapaneseJlptRandomIndex) {
  if (
    !questionSnapshot ||
    Object.prototype.hasOwnProperty.call(questionSnapshot, "optionPermutation") ||
    !Array.isArray(questionSnapshot.options) ||
    questionSnapshot.options.length !== 4 ||
    !Number.isInteger(questionSnapshot.answerIndex) ||
    questionSnapshot.answerIndex < 0 ||
    questionSnapshot.answerIndex > 3 ||
    !Number.isInteger(targetAnswerIndex) ||
    targetAnswerIndex < 0 ||
    targetAnswerIndex > 3
  )
    throw new Error("JLPT 選項或答案索引無效");
  const randomizedSnapshot = deepCloneJapaneseJlptValue(questionSnapshot);
  const originalAnswerIndex = randomizedSnapshot.answerIndex;
  const shuffledOptions = shuffleJapaneseJlptArray(
    randomizedSnapshot.options.map((option, originalIndex) => ({
      option,
      originalIndex,
    })),
    randomIndexProvider,
  );
  const shuffledAnswerIndex = shuffledOptions.findIndex(
    (item) => item.originalIndex === originalAnswerIndex,
  );
  if (shuffledAnswerIndex < 0) throw new Error("JLPT 正確選項無法解析");
  [shuffledOptions[targetAnswerIndex], shuffledOptions[shuffledAnswerIndex]] = [
    shuffledOptions[shuffledAnswerIndex],
    shuffledOptions[targetAnswerIndex],
  ];
  const options = shuffledOptions.map((item) => item.option);
  if (options.length !== 4 || options[targetAnswerIndex] !== randomizedSnapshot.options[originalAnswerIndex])
    throw new Error("JLPT 隨機化後正確選項無法解析");
  const originalIndexes = shuffledOptions.map((item) => item.originalIndex);
  const originalIndexToRandomizedIndex = Array(4);
  originalIndexes.forEach((originalIndex, randomizedIndex) => {
    originalIndexToRandomizedIndex[originalIndex] = randomizedIndex;
  });
  const reorder = (key) => {
    if (Array.isArray(randomizedSnapshot[key]))
      randomizedSnapshot[key] = originalIndexes.map((index) => randomizedSnapshot[key][index]);
  };
  if (randomizedSnapshot.questionType === "orthography") reorder("optionReviews");
  if (randomizedSnapshot.questionType === "context") {
    reorder("optionSourceIds");
    reorder("substitutionReviews");
  }
  if (randomizedSnapshot.questionType === "paraphrase") reorder("optionReviews");
  if (randomizedSnapshot.questionType === "usage") {
    reorder("usageSentences");
    randomizedSnapshot.correctUsageIndex = targetAnswerIndex;
    const newIndexByOriginal = new Map(originalIndexes.map((originalIndex, index) => [originalIndex, index]));
    randomizedSnapshot.incorrectUsageReasons = randomizedSnapshot.incorrectUsageReasons.map((reason) => ({
      ...reason, usageIndex: newIndexByOriginal.get(reason.usageIndex),
    }));
  }
  if (["form-selection", "sentence-composition", ...JAPANESE_JLPT_READING_SECTIONS].includes(randomizedSnapshot.questionType)) {
    let canonicalOptionIds;
    if (randomizedSnapshot.questionType === "form-selection") {
      if (!isNonEmptyString(randomizedSnapshot.sourceQuestionId) || !Array.isArray(randomizedSnapshot.optionReviews) ||
          randomizedSnapshot.optionReviews.length !== 4 || randomizedSnapshot.optionReviews.some((review, index) =>
            !review || review.choiceIndex !== index || review.value !== randomizedSnapshot.options[index]))
        throw new Error("JLPT form-selection canonical option identity 無效");
      canonicalOptionIds = randomizedSnapshot.options.map((_, index) =>
        `${randomizedSnapshot.sourceQuestionId}#choice-${index}`);
      reorder("optionReviews");
      randomizedSnapshot.optionReviews = randomizedSnapshot.optionReviews.map((review, index) => ({
        ...review, originalChoiceIndex: originalIndexes[index], choiceIndex: index,
        canonicalOptionId: canonicalOptionIds[originalIndexes[index]],
      }));
    } else if (randomizedSnapshot.questionType === "sentence-composition") {
      if (!Array.isArray(randomizedSnapshot.optionChunkIds) || !Array.isArray(randomizedSnapshot.chunks) ||
          randomizedSnapshot.optionChunkIds.length !== 4 || randomizedSnapshot.chunks.length !== 4 ||
          new Set(randomizedSnapshot.optionChunkIds).size !== 4 ||
          randomizedSnapshot.optionChunkIds.some((id, index) => !isNonEmptyString(id) ||
            !randomizedSnapshot.chunks[index] || randomizedSnapshot.chunks[index].id !== id ||
            randomizedSnapshot.chunks[index].text !== randomizedSnapshot.options[index]) ||
          !isNonEmptyString(randomizedSnapshot.correctChunkId) ||
          randomizedSnapshot.optionChunkIds.filter((id) => id === randomizedSnapshot.correctChunkId).length !== 1 ||
          !Array.isArray(randomizedSnapshot.canonicalChunkIds) || randomizedSnapshot.canonicalChunkIds.length !== 4 ||
          new Set(randomizedSnapshot.canonicalChunkIds).size !== 4 ||
          randomizedSnapshot.canonicalChunkIds.some((id) => !randomizedSnapshot.optionChunkIds.includes(id)))
        throw new Error("JLPT sentence-composition chunk identity 無效");
      canonicalOptionIds = randomizedSnapshot.optionChunkIds.slice();
      reorder("optionChunkIds"); reorder("chunks");
    } else {
      if (randomizedSnapshot.section !== "reading" || !isNonEmptyString(randomizedSnapshot.sourceQuestionId))
        throw new Error("JLPT reading canonical option identity 無效");
      canonicalOptionIds = randomizedSnapshot.options.map((_, index) =>
        `${randomizedSnapshot.sourceQuestionId}#option-${index}`);
      if (Array.isArray(randomizedSnapshot.optionReviews)) {
        if (randomizedSnapshot.optionReviews.length !== 4 || randomizedSnapshot.optionReviews.some((review, index) =>
          !review || review.optionIndex !== index || review.option !== randomizedSnapshot.options[index]))
          throw new Error("JLPT reading option review identity 無效");
        reorder("optionReviews");
        randomizedSnapshot.optionReviews = randomizedSnapshot.optionReviews.map((review, index) => ({
          ...review, optionIndex: index, originalOptionIndex: originalIndexes[index],
          canonicalOptionId: canonicalOptionIds[originalIndexes[index]], option: options[index],
        }));
      }
    }
    const randomizedCanonicalOptionIds = originalIndexes.map((index) => canonicalOptionIds[index]);
    const correctCanonicalOptionId = canonicalOptionIds[originalAnswerIndex];
    randomizedSnapshot.optionPermutation = {
      version: randomizedSnapshot.section === "reading" ? "17c9d-v1" : "17c8d-v1", randomizedIndexToOriginalIndex: originalIndexes,
      originalIndexToRandomizedIndex, preRandomizationCanonicalOptionIds: canonicalOptionIds,
      randomizedCanonicalOptionIds, correctCanonicalOptionId,
      correctOriginalIndex: originalAnswerIndex, correctRandomizedIndex: targetAnswerIndex,
    };
    if (randomizedCanonicalOptionIds[targetAnswerIndex] !== correctCanonicalOptionId)
      throw new Error("JLPT permutation metadata 與正解 identity 不一致");
  }
  const randomizedQuestion = { ...randomizedSnapshot, options, answerIndex: targetAnswerIndex };
  if (["form-selection", "sentence-composition", ...JAPANESE_JLPT_READING_SECTIONS].includes(randomizedSnapshot.questionType))
    randomizedQuestion.answerDisplay = options[targetAnswerIndex];
  return randomizedQuestion;
}
function createJapaneseJlptQuestionSnapshot(question) {
  return {
    id: question.id,
    sourceQuestionId: question.id,
    level: question.level,
    section: question.section,
    questionType: question.questionType,
    sourceBank: "japaneseJlptVocabularyGrammarQuestions",
    displayText: question.displayText,
    originalText: question.originalText,
    kana: question.kana,
    rubyTerms: (question.rubyTerms || []).map((term) => ({ ...term })),
    kanjiPolicy: question.kanjiPolicy,
    options: [...question.options],
    answerIndex: question.answerIndex,
    answerDisplay: { ...question.answerDisplay },
    explanation: question.explanation,
  };
}
function createJapaneseJlptReadingSnapshots(selectedSets) {
  return selectedSets.flatMap((set, setIndex) =>
    set.questions.map((question, questionIndex) => ({
      id: question.id,
      sourceQuestionId: question.id,
      level: "N4",
      section: "reading",
      questionType: "legacy-reading-question",
      sourceBank: "japaneseJlptReadingQuestions",
      setId: set.id,
      questionId: question.id,
      readingSetId: set.id,
      sourceSetId: set.sourceSetId,
      readingSetIndex: setIndex,
      readingSetCount: selectedSets.length,
      readingQuestionIndex: questionIndex,
      readingQuestionCount: set.questions.length,
      sourceSetQuestionCount: set.questions.length,
      displayTitle: set.displayTitle,
      displayPassage: set.displayPassage,
      passageKana: set.passageKana,
      rubyTerms: set.rubyTerms.map((term) => ({
        text: term.text,
        reading: term.reading,
      })),
      rubyCoverage: {
        status: set.rubyCoverage.status,
        coveredTerms: [...set.rubyCoverage.coveredTerms],
        uncoveredHan: [...set.rubyCoverage.uncoveredHan],
      },
      displayText: question.displayText,
      options: [...question.options],
      answerIndex: question.answerIndex,
      answerDisplay: question.answerDisplay,
      explanation: question.explanation,
    })),
  );
}

function getJapaneseJlptCanonicalIdentity(question) {
  if (question.section === "listening") return `listening:${question.sourceId}`;
  return question.section === "reading"
    ? `reading:${question.setId}:${question.questionId}`
    : `${question.level}:${question.section}:${question.questionType}:${question.sourceQuestionId}`;
}
function normalizeJapaneseJlptCandidate(question) {
  if (
    !question || (!isNonEmptyString(question.sourceQuestionId) &&
      !(question.section === "listening" && isNonEmptyString(question.sourceId))) ||
    !["N5", "N4"].includes(question.level) || !isNonEmptyString(question.section) ||
    !isNonEmptyString(question.questionType) || !isNonEmptyString(question.sourceBank) ||
    !Array.isArray(question.options) || question.options.length !== 4 ||
    question.options.some((option) => !isNonEmptyString(option)) ||
    !Number.isInteger(question.answerIndex) || question.answerIndex < 0 || question.answerIndex > 3
  ) throw new Error("JLPT candidate 缺少必要 identity、分類、四個選項或正確答案");
  if (question.section === "reading" && (!isNonEmptyString(question.setId) || !isNonEmptyString(question.questionId)))
    throw new Error("JLPT reading candidate 缺少 setId 或 questionId");
  return question;
}
function prepareJapaneseJlptCandidatePools(level, profile, levelProfile, candidates, profileVersion) {
  if (!Array.isArray(candidates)) throw new TypeError("JLPT candidates 必須是陣列");
  const registeredKeys = new Set();
  Object.entries(profile.levels).forEach(([registeredLevel, registeredLevelProfile]) => {
    Object.entries(registeredLevelProfile.sections).forEach(([sectionName, section]) => {
      Object.keys(section.questionTypes || {}).forEach((questionType) =>
        registeredKeys.add(`${registeredLevel}\u0000${sectionName}\u0000${questionType}`));
    });
  });
  const normalizedCandidates = candidates.map(normalizeJapaneseJlptCandidate);
  normalizedCandidates.forEach((candidate) => {
    const key = `${candidate.level}\u0000${candidate.section}\u0000${candidate.questionType}`;
    if (!registeredKeys.has(key))
      throw new Error(`JLPT candidate 分類未註冊：${candidate.level}/${candidate.section}/${candidate.questionType}`);
  });
  const pools = new Map();
  for (const [sectionName, section] of Object.entries(levelProfile.sections)) {
    if (!section.included) continue;
    for (const [questionType, quota] of Object.entries(section.questionTypes)) {
      const key = `${level}\u0000${sectionName}\u0000${questionType}`;
      const uniquePool = [];
      const identities = new Set();
      normalizedCandidates.forEach((candidate) => {
        if (`${candidate.level}\u0000${candidate.section}\u0000${candidate.questionType}` !== key) return;
        const identity = getJapaneseJlptCanonicalIdentity(candidate);
        if (identities.has(identity))
          throw new Error(`JLPT candidate canonical identity 重複：${identity}`);
        identities.add(identity); uniquePool.push(candidate);
      });
      pools.set(key, { level, sectionName, questionType, quota, selectionMode: section.selectionMode, candidates: uniquePool });
    }
  }
  for (const pool of pools.values()) {
    if (pool.candidates.length < pool.quota) {
      const details = { level, section: pool.sectionName, questionType: pool.questionType,
        required: pool.quota, available: pool.candidates.length, profileVersion };
      const error = new Error(`${level} ${pool.sectionName}/${pool.questionType} 題庫不足（需要 ${pool.quota} 題，目前 ${pool.candidates.length} 題）`);
      error.code = "JLPT_INSUFFICIENT_POOL";
      error.details = details;
      throw error;
    }
  }
  return pools;
}
function selectJapaneseJlptQuestions(pools, randomIndexProvider = getJapaneseJlptRandomIndex) {
  const selected = [];
  const identities = new Set();
  for (const pool of pools.values()) {
      let picked = pool.selectionMode === "legacy-fixed-manifest"
        ? pool.candidates.slice(0, pool.quota)
        : shuffleJapaneseJlptArray(pool.candidates, randomIndexProvider).slice(0, pool.quota);
      if (pool.sectionName === "reading")
        picked = picked.sort((first, second) =>
          first.readingSetIndex - second.readingSetIndex || first.readingQuestionIndex - second.readingQuestionIndex);
      picked.forEach((question) => {
        const identity = getJapaneseJlptCanonicalIdentity(question);
        if (identities.has(identity)) throw new Error(`JLPT session canonical identity 重複：${identity}`);
        identities.add(identity);
        selected.push(question);
      });
  }
  return selected;
}
function createJapaneseJlptPreRandomizationSnapshot(selected, levelProfile) {
  const selectedReadingCounts = new Map();
  selected.filter((question) => question.section === "reading").forEach((question) =>
    selectedReadingCounts.set(question.setId, (selectedReadingCounts.get(question.setId) || 0) + 1));
  const questionSnapshots = selected.map((question) => {
    const snapshot = deepCloneJapaneseJlptValue(question);
    if (snapshot.section === "reading")
      snapshot.selectedSessionQuestionCount = selectedReadingCounts.get(snapshot.setId);
    return deepFreezeJapaneseJlptValue(snapshot);
  });
  for (const [sectionName, section] of Object.entries(levelProfile.sections)) {
    if (!section.included) continue;
    const count = questionSnapshots.filter((question) => question.section === sectionName).length;
    if (sectionName === "reading" && count !== section.total)
      throw new Error("reading questionSnapshots.length 與 reading quota 不符");
    if (count !== section.total) throw new Error(`${sectionName} snapshot 題數與 quota 不符`);
  }
  if (questionSnapshots.length !== levelProfile.total) throw new Error("session snapshot 總題數與 quota 不符");
  return deepFreezeJapaneseJlptValue(questionSnapshots);
}
function buildJapaneseJlptSession(level, questionBank, readingBank, randomIndexProvider = getJapaneseJlptRandomIndex) {
  const { profile, levelProfile } = validateJapaneseJlptProfile(
    JAPANESE_JLPT_PROFILE_REGISTRY, japaneseJlptActiveProfileVersion,
    japaneseJlptActiveProfileId, level,
  );
  const productActive = profile.profileVersion === JAPANESE_JLPT_PRODUCT_PROFILE_VERSION;
  let candidates = productActive
    ? japaneseJlptProductCandidates.slice()
    : questionBank.questions.map(createJapaneseJlptQuestionSnapshot);
  if (!productActive && levelProfile.sections.reading.included) {
    if (!readingBank) throw new Error(`${level} reading 題庫尚未載入`);
    candidates.push(...createJapaneseJlptReadingSnapshots(readingBank.selectedSets));
  }
  if (productActive && levelProfile.sections.listening.included) {
    if (!japaneseJlptListeningCandidates) throw new Error("JLPT listening 題庫尚未載入");
    const listeningRandom = () => randomIndexProvider(0x1000000) / 0x1000000;
    const listeningSession = buildJapaneseJlptListeningIsolatedSession(
      level, japaneseJlptListeningCandidates, listeningRandom,
    );
    candidates = candidates.filter((candidate) => candidate.section !== "listening")
      .concat(listeningSession.questions);
  }
  const pools = prepareJapaneseJlptCandidatePools(
    level, profile, levelProfile, candidates, profile.profileVersion,
  );
  const selected = selectJapaneseJlptQuestions(pools, randomIndexProvider);
  const preRandomizationSnapshot = createJapaneseJlptPreRandomizationSnapshot(selected, levelProfile);
  const targetAnswerPositions = createBalancedJapaneseJlptAnswerPositions(levelProfile.total, randomIndexProvider);
  const targetPositionCounts = [0, 1, 2, 3].map((position) =>
    targetAnswerPositions.filter((answerIndex) => answerIndex === position).length);
  const listeningPositionCounts = [0, 1, 2, 3].map((position) =>
    preRandomizationSnapshot.filter((question) =>
      question.section === "listening" && question.answerIndex === position).length);
  const remainingAnswerPositions = shuffleJapaneseJlptArray(
    targetPositionCounts.flatMap((count, position) => {
      const remaining = count - listeningPositionCounts[position];
      if (remaining < 0) throw new Error("JLPT listening answer position quota exceeds session target");
      return Array.from({ length: remaining }, () => position);
    }),
    randomIndexProvider,
  );
  if (remainingAnswerPositions.length !== levelProfile.total - levelProfile.sections.listening.total)
    throw new Error("JLPT non-listening answer position quota is incomplete");
  let remainingPositionIndex = 0;
  const questionSnapshots = preRandomizationSnapshot.map((question) => {
    if (question.section === "listening")
      return deepFreezeJapaneseJlptValue(deepCloneJapaneseJlptValue(question));
    const targetAnswerIndex = remainingAnswerPositions[remainingPositionIndex++];
    return randomizeJapaneseJlptQuestionOptions(question, targetAnswerIndex, randomIndexProvider);
  });
  return { selectedLevel: level, profileVersion: profile.profileVersion, profileId: profile.profileId,
    preRandomizationSnapshot, questionSnapshots, currentIndex: 0, answers: [] };
}
function appendJapaneseJlptDetail(parent, label, value) {
  const line = document.createElement("p");
  const strong = document.createElement("strong");
  strong.textContent = `${label}：`;
  line.append(strong, document.createTextNode(String(value)));
  parent.appendChild(line);
}
function appendJapaneseJlptRubyText(parent, value, rubyTerms) {
  renderRubyParts(parent, createRubyPartsFromTerms(value, rubyTerms));
}
function appendJapaneseJlptLabeledTable(parent, material, rubyTerms) {
  if (!material || material.type !== "labeled-table" || !Array.isArray(material.columns) ||
      !Array.isArray(material.rows)) return false;
  const wrapper = document.createElement("div");
  wrapper.className = "jlpt-reading-table-wrap";
  (Array.isArray(material.headings) ? material.headings : []).forEach((item) => {
    if (!item || !isNonEmptyString(item.label)) return;
    const heading = document.createElement("h5");
    appendJapaneseJlptRubyText(heading, item.label, rubyTerms);
    wrapper.appendChild(heading);
  });
  const table = document.createElement("table");
  const thead = document.createElement("thead");
  const headerRow = document.createElement("tr");
  material.columns.forEach((column) => {
    const th = document.createElement("th");
    appendJapaneseJlptRubyText(th, column && isNonEmptyString(column.label) ? column.label : "—", rubyTerms);
    headerRow.appendChild(th);
  });
  thead.appendChild(headerRow);
  const tbody = document.createElement("tbody");
  material.rows.forEach((row) => {
    const tr = document.createElement("tr");
    const cells = row && Array.isArray(row.cells) ? row.cells : [];
    material.columns.forEach((_, index) => {
      const td = document.createElement("td");
      const cell = cells[index];
      appendJapaneseJlptRubyText(td, cell && isNonEmptyString(cell.text) ? cell.text : "—", rubyTerms);
      tr.appendChild(td);
    });
    tbody.appendChild(tr);
  });
  table.append(thead, tbody);
  wrapper.appendChild(table);
  parent.appendChild(wrapper);
  return true;
}
function appendJapaneseJlptNewTypeAnswerDetails(parent, question) {
  const detail = (label, value) => {
    if (isNonEmptyString(value)) appendJapaneseJlptDetail(parent, label, value);
  };
  const handlers = {
    "kanji-reading": () => {
      detail("正確讀音", question.answerDisplay);
      if (question.testedReading !== question.answerDisplay) detail("假名", question.testedReading);
    },
    orthography: () => { detail("正確漢字", question.answerDisplay); detail("假名", question.kana); },
    context: () => { detail("正確選項", question.answerDisplay); detail("例句意思", question.sourceExampleMeaning); },
    paraphrase: () => { detail("原表現", question.targetExpression); detail("原假名", question.targetExpressionKana); detail("近義表現", question.answerDisplay); detail("近義假名", question.equivalentExpressionKana); },
    usage: () => { detail("目標單字", question.targetWord); detail("假名", question.targetKana); detail("正確用法句", question.answerDisplay); },
    "form-selection": () => {
      detail("正確答案", question.answerDisplay);
      detail("文法", question.grammar);
      if (question.grammarKana !== question.answerDisplay) detail("文法假名", question.grammarKana);
      detail("結構", question.structure);
      detail("用法", question.usage);
      detail("例句", question.example);
      detail("例句假名", question.exampleKana);
      detail("中文意思", question.exampleMeaning);
    },
    "sentence-composition": () => { detail("完整句子", question.completeSentence); detail("完整假名", question.kana); detail("中文意思", question.meaning); detail("★位置正解", question.answerDisplay); },
  };
  const handler = handlers[question.questionType];
  if (!handler) return false;
  handler();
  if (!isNonEmptyString(question.answerDisplay))
    detail("正確答案", question.options && question.options[question.answerIndex]);
  detail("解析", question.explanation);
  return true;
}
function appendJapaneseJlptAnswerFeedbackDetails(parent, question) {
  if (appendJapaneseJlptNewTypeAnswerDetails(parent, question)) return;
  const labels = question.section === "vocabulary"
    ? { word: "單字", kana: "假名", meaning: "意思" }
    : { grammar: "文法", kana: "假名", answer: "答案", meaning: "意思", structure: "結構" };
  if (question.answerDisplay && typeof question.answerDisplay === "object" && !Array.isArray(question.answerDisplay)) {
    Object.entries(question.answerDisplay).forEach(([key, value]) => {
      if (typeof value === "string") appendJapaneseJlptDetail(parent, labels[key] || key, value);
    });
  } else {
    const fallback = isNonEmptyString(question.answerDisplay)
      ? question.answerDisplay : question.options && question.options[question.answerIndex];
    if (isNonEmptyString(fallback)) appendJapaneseJlptDetail(parent, "正確答案", fallback);
  }
  if (isNonEmptyString(question.explanation)) appendJapaneseJlptDetail(parent, "解析", question.explanation);
}
function appendJapaneseJlptQuestionFeedback(parent, question) {
  if (question.section === "listening") {
    appendJapaneseJlptDetail(parent, "日文", question.japanese);
    appendJapaneseJlptDetail(parent, "中文意思", question.canonicalCorrectOption);
    return;
  }
  if (question.section === "reading") {
    const correctOption = question.options && question.options[question.answerIndex];
    appendJapaneseJlptDetail(parent, "正確答案", correctOption);
    if (isNonEmptyString(question.answerDisplay) && question.answerDisplay.trim() !== correctOption?.trim())
      appendJapaneseJlptDetail(parent, "答案說明", question.answerDisplay);
    appendJapaneseJlptDetail(parent, "解析", question.explanation);
    appendJapaneseJlptDetail(parent, "本文假名", question.passageKana);
    return;
  }
  appendJapaneseJlptAnswerFeedbackDetails(parent, question);
}
function answerJapaneseJlptQuestion(selectedIndex) {
  if (!japaneseJlptSession) return;
  const question =
    japaneseJlptSession.questionSnapshots[japaneseJlptSession.currentIndex];
  if (japaneseJlptSession.answers[japaneseJlptSession.currentIndex]) return;
  japaneseJlptSession.answers[japaneseJlptSession.currentIndex] = {
    selectedIndex,
    isCorrect: selectedIndex === question.answerIndex,
  };
  renderJapaneseJlptQuestion();
}

function renderJapaneseJlptQuestion() {
  if (!japaneseJlptSession || !japaneseJlptQuestionContent) return;
  const { questionSnapshots, currentIndex, answers, selectedLevel } =
    japaneseJlptSession;
  const question = questionSnapshots[currentIndex];
  const answer = answers[currentIndex];
  const isReading = question.section === "reading";
  const isListening = question.section === "listening";
  japaneseJlptQuestionContent.replaceChildren();
  japaneseJlptQuestionContent.hidden = false;
  const card = document.createElement("article");
  card.className = "quiz-card";
  const heading = document.createElement("h3");
  heading.tabIndex = -1;
  heading.textContent = `${currentIndex + 1}／${questionSnapshots.length}　${selectedLevel}　${isReading ? "閱讀" : isListening ? "聽力" : question.section === "vocabulary" ? "單字" : "文法"}`;
  card.appendChild(heading);
  if (isReading) {
    const readingProgress = document.createElement("p");
    readingProgress.className = "quiz-prompt-label";
    readingProgress.textContent = `閱讀資料 ${question.readingSetIndex + 1}／${question.readingSetCount}・問題 ${question.readingQuestionIndex + 1}／${question.readingQuestionCount}`;
    const title = document.createElement("h4");
    appendJapaneseJlptRubyText(
      title,
      question.displayTitle,
      question.rubyTerms,
    );
    card.append(readingProgress, title);
    if (!appendJapaneseJlptLabeledTable(card, question.material, question.rubyTerms)) {
      const passage = document.createElement("p");
      passage.className = "reading-passage";
      appendJapaneseJlptRubyText(passage, question.displayPassage, question.rubyTerms);
      card.appendChild(passage);
    }
  }
  const type = document.createElement("p");
  type.className = "quiz-prompt-label";
  const questionTypeLabels = {
    "kanji-reading": "漢字讀音", orthography: "漢字寫法", context: "語境選擇",
    paraphrase: "近義改寫", usage: "用法判斷", "form-selection": "文法選形",
    "sentence-composition": "句子重組", "short-passage": "短篇閱讀",
    "medium-passage": "中篇閱讀", "information-search": "資訊檢索",
    "notice-and-message": "通知與訊息", cloze: "文法填空", meaning: "意思選擇",
    "legacy-reading-question": "閱讀問題",
    listeningMeaning: "聽力理解",
  };
  type.textContent = questionTypeLabels[question.questionType] || "題型未識別";
  const prompt = document.createElement("p");
  prompt.className = "quiz-prompt";
  if (isReading)
    appendJapaneseJlptRubyText(
      prompt,
      question.displayText,
      question.rubyTerms,
    );
  else if (isListening) prompt.textContent = question.question;
  else prompt.textContent = question.displayText;
  if (isListening) {
    const play = document.createElement("button");
    play.type = "button";
    play.className = "secondary-button";
    play.textContent = japaneseJlptListeningPlayedSourceIds.has(question.sourceId) ? "已播放" : "播放日文語音（限一次）";
    play.disabled = japaneseJlptListeningPlayedSourceIds.has(question.sourceId);
    play.addEventListener("click", () => {
      play.disabled = true;
      requestJapaneseJlptListeningPlayback(question, (state) => {
        play.textContent = state === "preparing" ? "準備播放，請稍候…"
          : state === "playing" ? "正在播放日文語音…" : "已播放";
      });
    });
    card.appendChild(play);
  }
  const options = document.createElement("div");
  options.className = "quiz-options";
  question.options.forEach((option, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "quiz-option";
    if (isReading)
      appendJapaneseJlptRubyText(button, option, question.rubyTerms);
    else button.textContent = option;
    button.disabled = Boolean(answer);
    if (answer && index === question.answerIndex)
      button.classList.add("is-correct");
    if (answer && index === answer.selectedIndex && !answer.isCorrect)
      button.classList.add("is-wrong");
    button.addEventListener("click", () => answerJapaneseJlptQuestion(index));
    options.appendChild(button);
  });
  const feedback = document.createElement("div");
  feedback.className = "quiz-feedback";
  feedback.setAttribute("aria-live", "polite");
  if (answer) {
    feedback.classList.add(answer.isCorrect ? "is-correct" : "is-wrong");
    const result = document.createElement("p");
    result.textContent = answer.isCorrect ? "答對" : "答錯";
    feedback.appendChild(result);
    appendJapaneseJlptQuestionFeedback(feedback, question);
  }
  const next = document.createElement("button");
  next.type = "button";
  next.className = "answer-button";
  next.textContent =
    currentIndex === questionSnapshots.length - 1 ? "完成本輪作答" : "下一題";
  next.disabled = !answer;
  next.addEventListener("click", advanceJapaneseJlptQuestion);
  card.append(type, prompt, options, feedback, next);
  japaneseJlptQuestionContent.appendChild(card);
  heading.focus();
}

function renderJapaneseJlptCompletion() {
  if (!japaneseJlptSession || !japaneseJlptQuestionContent) return;
  const level = japaneseJlptSession.selectedLevel;
  japaneseJlptQuestionContent.replaceChildren();
  const heading = document.createElement("h3");
  heading.tabIndex = -1;
  const correct = japaneseJlptSession.answers.filter((answer) => answer && answer.isCorrect).length;
  heading.textContent = `已完成 ${level} 單字、文法、閱讀與聽力模擬測驗`;
  const note = document.createElement("p");
  note.textContent = `成績：${correct}／${japaneseJlptSession.questionSnapshots.length}`;
  const back = document.createElement("button");
  back.type = "button";
  back.className = "answer-button";
  back.textContent = "返回 JLPT 設定";
  back.addEventListener("click", returnToJapaneseJlptSetup);
  japaneseJlptQuestionContent.append(heading, note, back);
  heading.focus();
}
function advanceJapaneseJlptQuestion() {
  if (
    !japaneseJlptSession ||
    !japaneseJlptSession.answers[japaneseJlptSession.currentIndex]
  )
    return;
  if (
    japaneseJlptSession.currentIndex ===
    japaneseJlptSession.questionSnapshots.length - 1
  ) {
    cancelJapaneseJlptListeningUtterance();
    renderJapaneseJlptCompletion();
    return;
  }
  japaneseJlptSession.currentIndex += 1;
  cancelJapaneseJlptListeningUtterance();
  renderJapaneseJlptQuestion();
}
function startJapaneseJlptMock() {
  const productActive = japaneseJlptActiveProfileVersion === JAPANESE_JLPT_PRODUCT_PROFILE_VERSION;
  if (!selectedJapaneseJlptLevel || (productActive ? !japaneseJlptProductCandidates : !japaneseJlptQuestionBank)) return;
  const { levelProfile } = validateJapaneseJlptProfile(
    JAPANESE_JLPT_PROFILE_REGISTRY, japaneseJlptActiveProfileVersion,
    japaneseJlptActiveProfileId, selectedJapaneseJlptLevel,
  );
  if (
    !productActive && levelProfile.sections.reading.included && !japaneseJlptReadingBank
  )
    return;
  let nextSession;
  try {
    if (productActive) {
      const capability = validateJapaneseJlptListeningCapability({
        speechSynthesis: window.speechSynthesis,
        SpeechSynthesisUtterance: window.SpeechSynthesisUtterance,
      });
      if (!capability.ok) throw new Error(capability.message);
      japaneseJlptListeningVoice = capability.japaneseVoice;
    }
    nextSession = buildJapaneseJlptSession(
      selectedJapaneseJlptLevel,
      japaneseJlptQuestionBank,
      japaneseJlptReadingBank,
    );
  } catch (error) {
    clearJapaneseJlptSession();
    japaneseJlptSessionBuildError = error && error.details ? { ...error.details } : null;
    if (japaneseJlptStatus) {
      japaneseJlptStatus.hidden = false;
      japaneseJlptStatus.replaceChildren();
      const message = document.createElement("p");
      message.textContent = `JLPT session 建立失敗：${error instanceof Error ? error.message : "未知錯誤"}。請返回設定後再試一次。`;
      japaneseJlptStatus.appendChild(message);
    }
    return;
  }
  japaneseJlptSessionBuildError = null;
  japaneseJlptListeningPlayedSourceIds = new Set();
  japaneseJlptSession = nextSession;
  if (japaneseJlptLevelSetup) japaneseJlptLevelSetup.hidden = true;
  if (japaneseJlptStatus) {
    japaneseJlptStatus.replaceChildren();
    japaneseJlptStatus.hidden = true;
  }
  if (japaneseJlptStartActions) japaneseJlptStartActions.hidden = true;
  if (japaneseJlptUnavailableNote) japaneseJlptUnavailableNote.hidden = true;
  if (startJapaneseJlptMockButton) startJapaneseJlptMockButton.disabled = true;
  renderJapaneseJlptQuestion();
}
function returnToJapaneseJlptSetup() {
  clearJapaneseJlptSession();
  if (japaneseJlptLevelSetup) japaneseJlptLevelSetup.hidden = false;
  if (japaneseJlptStatus) japaneseJlptStatus.hidden = false;
  if (japaneseJlptStartActions) japaneseJlptStartActions.hidden = false;
  if (japaneseJlptUnavailableNote) japaneseJlptUnavailableNote.hidden = false;
  renderJapaneseJlptPanel();
}
window.showJapaneseContentView = switchJapaneseTab;


const JAPANESE_REVIEW_QUESTION_TYPE_LABELS = Object.freeze({
  vocabularyMeaning: "單字測驗", grammarMeaning: "文法意思", grammarCloze: "文法填空", readingQuestion: "閱讀測驗", listeningMeaning: "聽力測驗", sentenceComposition: "句子重組",
});
const JAPANESE_REVIEW_MODULE_LABELS = Object.freeze({ vocabulary: "單字", grammar: "文法", reading: "閱讀", listening: "聽力" });
const JAPANESE_REVIEW_MODULE_ORDER = Object.freeze(["vocabulary", "grammar", "reading", "listening"]);

function resetJapaneseReviewPanel() {
  if (japaneseReviewMenuView) japaneseReviewMenuView.replaceChildren();
  if (japaneseReviewContent) japaneseReviewContent.replaceChildren();
}

function createReviewButton(text, className, onClick) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = className || "secondary-button";
  button.textContent = text;
  button.addEventListener("click", onClick);
  return button;
}

function appendReviewField(parent, label, value) {
  const p = document.createElement("p");
  p.className = "review-field";
  const strong = document.createElement("strong");
  strong.textContent = `${label}：`;
  const span = document.createElement("span");
  span.textContent = String(value ?? "—");
  p.append(strong, span);
  parent.appendChild(p);
}

function getJapaneseReviewCounts() {
  return { vocabulary: Object.keys(readJapaneseVocabularyBook().itemsById).length, mistakes: Object.keys(readJapaneseMistakeBook().itemsById).length };
}

async function renderJapaneseReviewView(view) {
  if (!japaneseReviewMenuView || !japaneseReviewContent) return;
  resetJapaneseReviewPanel();
  if (view === "reviewMenu") return renderJapaneseReviewMenu();
  if (view === "vocabularyBook") return renderJapaneseVocabularyBookPage();
  if (view === "mistakeBook") return renderJapaneseMistakeBookPage();
}

function renderJapaneseReviewMenu() {
  const counts = getJapaneseReviewCounts();
  const section = document.createElement("section");
  section.className = "entry-section japanese-review-menu";
  const header = document.createElement("div");
  header.className = "category-header";
  const title = document.createElement("h2");
  title.id = "japanese-review-title";
  title.textContent = "複習中心";
  const count = document.createElement("p");
  count.className = "category-count";
  count.textContent = `生字 ${counts.vocabulary} 筆・錯題 ${counts.mistakes} 筆`;
  header.append(title, count);
  const grid = document.createElement("div");
  grid.className = "entry-grid japanese-review-entry-grid";
  [["01","生字本",`目前收藏總數：${counts.vocabulary}`,"查看生字本","vocabularyBook"],["02","錯題本",`目前錯題總數：${counts.mistakes}`,"查看錯題本","mistakeBook"]].forEach(([num,name,text,action,target]) => {
    const card = createReviewButton("", "word-card entry-card japanese-main-entry-card review-menu-card", () => switchJapaneseTab(target));
    const n = Object.assign(document.createElement("span"), { className: "card-number", textContent: num });
    const h = Object.assign(document.createElement("h3"), { className: "entry-card-title", textContent: name });
    const p = Object.assign(document.createElement("p"), { className: "entry-card-text", textContent: text });
    const a = Object.assign(document.createElement("span"), { className: "entry-card-action", textContent: action });
    card.append(n,h,p,a); grid.appendChild(card);
  });
  section.append(header, grid, createReviewButton("返回日文首頁", "secondary-button review-back-button", () => switchJapaneseTab("home")));
  japaneseReviewMenuView.replaceChildren(section);
}

function sourceLabel(source) { return source === "reading-lookup" ? "閱讀查字" : "單字練習"; }
function dateText(value) { const date = new Date(value); return Number.isNaN(date.getTime()) ? "日期無效" : new Intl.DateTimeFormat("zh-Hant-TW", { dateStyle:"medium", timeStyle:"short" }).format(date); }

function renderJapaneseVocabularyBookPage(message = "") {
  const items = resolveJapaneseVocabularyBookItems().sort((a,b)=>Date.parse(b.updatedAt)-Date.parse(a.updatedAt));
  const section = document.createElement("section"); section.className="japanese-review-book";
  const status = Object.assign(document.createElement("p"), { className:"status-message review-status", textContent: message }); status.setAttribute("role","status"); status.setAttribute("aria-live","polite");
  const title = Object.assign(document.createElement("h2"), { textContent:"生字本" });
  const count = Object.assign(document.createElement("p"), { className:"category-count", textContent:`收藏總數：${items.length}` });
  const actions = document.createElement("div"); actions.className="review-actions";
  actions.append(createReviewButton("返回複習中心","secondary-button",()=>switchJapaneseTab("reviewMenu")));
  const clear = createReviewButton("清空生字本","secondary-button danger-button",()=>{ if(window.confirm("確定要清空生字本嗎？此操作無法復原。")){ clearJapaneseVocabularyBook(); renderJapaneseVocabularyBookPage("已清空生字本"); }});
  clear.disabled = items.length === 0; actions.append(clear);
  const notice = Object.assign(document.createElement("p"), { className:"review-storage-notice", textContent:getJapaneseVocabularyBookStorageNotice() });
  const list = document.createElement("div"); list.className="vocabulary-book-list";
  if (!items.length) list.appendChild(Object.assign(document.createElement("p"), { className:"empty-state", textContent:"生字本目前是空的，可以從單字練習卡或閱讀查字卡加入單字。" }));
  items.forEach((item)=>{ const card=document.createElement("article"); card.className="review-card vocabulary-book-card"; if(item.status==="missing"){ appendReviewField(card,"狀態","此單字已從題庫移除"); appendReviewField(card,"vocabulary ID",item.vocabularyId); } else { const e=item.entry; appendReviewField(card,"單字",e.word); appendReviewField(card,"假名",e.kana); appendReviewField(card,"中文意思",e.meaning); appendReviewField(card,"詞性",e.partOfSpeech); appendReviewField(card,"程度",e.level); appendReviewField(card,"加入來源",sourceLabel(item.source)); const details=document.createElement("details"); const summary=document.createElement("summary"); summary.textContent="查看例句"; details.appendChild(summary); appendReviewField(details,"日文例句",e.example); appendReviewField(details,"例句假名",e.exampleKana); appendReviewField(details,"中文翻譯",e.exampleMeaning); card.appendChild(details);} const rm=createReviewButton("移除","secondary-button",()=>{removeJapaneseVocabularyFromBook(item.vocabularyId); renderJapaneseVocabularyBookPage("已從生字本移除");}); card.appendChild(rm); list.appendChild(card); });
  section.append(title,count,actions,status,notice,list); japaneseReviewContent.replaceChildren(section);
}

function findVocabularyById(id){ return vocabulary.find((x)=>String(x.id)===String(id)); }
function findGrammarById(id){ return grammarItems.find((x)=>String(x.id ?? x.grammarId)===String(id)); }
function findReadingQuestion(record){ const set=(window.JAPANESE_READING_SETS||[]).find((x)=>String(x.id)===String(record.relatedId)); const q=set?.questions?.find((x)=>String(x.id)===String(record.itemId)); return set&&q?{set,q}:null; }
function findListeningById(id){ return (window.JAPANESE_LISTENING_QUESTIONS||JAPANESE_LISTENING_QUESTIONS||[]).find((x)=>String(x.id)===String(id)); }

function appendMistakeResolvedFields(card, record) {
  let found = false;
  if (record.questionType === "vocabularyMeaning") { const e=findVocabularyById(record.itemId); if(e){found=true; ["word","kana","meaning","level","partOfSpeech"].forEach(k=>appendReviewField(card,k,e[k]));} }
  if (record.questionType === "grammarMeaning") { const e=findGrammarById(record.itemId); if(e){found=true; appendReviewField(card,"grammar",e.grammar); appendReviewField(card,"kana",e.kana); appendReviewField(card,"meaning",e.meaning); appendReviewField(card,"level",e.level); appendReviewField(card,"category",e.category);} }
  if (record.questionType === "grammarCloze") { const e=findGrammarById(record.itemId); if(e){found=true; appendReviewField(card,"quiz.clozePrompt",e.quiz?.clozePrompt); appendReviewField(card,"quiz.clozePromptKana",e.quiz?.clozePromptKana); appendReviewField(card,"quiz.clozeMeaning",e.quiz?.clozeMeaning); appendReviewField(card,"quiz.explanation",e.quiz?.explanation); appendReviewField(card,"level",e.level); appendReviewField(card,"category",e.category);} }
  if (record.questionType === "readingQuestion") { const r=findReadingQuestion(record); if(r){found=true; appendReviewField(card,"readingSet.title",r.set.title); appendReviewField(card,"readingSet.level",r.set.level); appendReviewField(card,"readingSet.type",r.set.type); appendReviewField(card,"question.question",r.q.question); appendReviewField(card,"question.explanation",r.q.explanation);} }
  if (record.questionType === "listeningMeaning") { const e=findListeningById(record.itemId); if(e){found=true; ["japanese","kana","zh","level","category","question"].forEach(k=>appendReviewField(card,k,e[k]));} }
  if (record.questionType === "sentenceComposition") { found=true; appendSentenceCompositionMistakeFields(card, record); }
  if (!found) { appendReviewField(card,"狀態","此題已從題庫移除或目前無法載入"); ["module","questionType","itemId","relatedId"].forEach(k=>appendReviewField(card,k,record[k])); }
}

async function renderJapaneseMistakeBookPage(message = "") {
  if (!grammarHasLoaded && typeof ensureGrammarLoaded === "function") await ensureGrammarLoaded();
  const records = getAllJapaneseMistakeRecords();
  const section=document.createElement("section"); section.className="japanese-review-book";
  const title=Object.assign(document.createElement("h2"),{textContent:"錯題本"}); const count=Object.assign(document.createElement("p"),{className:"category-count",textContent:`錯題總數：${records.length}`});
  const actions=document.createElement("div"); actions.className="review-actions"; actions.append(createReviewButton("返回複習中心","secondary-button",()=>switchJapaneseTab("reviewMenu")));
  const clear=createReviewButton("清空錯題本","secondary-button danger-button",()=>{ if(window.confirm("確定要清空錯題本嗎？此操作無法復原。")){ clearJapaneseMistakeBook(); renderJapaneseMistakeBookPage("已清空錯題本"); }}); clear.disabled=records.length===0; actions.append(clear);
  const status=Object.assign(document.createElement("p"),{className:"status-message review-status",textContent:message}); status.setAttribute("role","status"); status.setAttribute("aria-live","polite");
  const notice=Object.assign(document.createElement("p"),{className:"review-storage-notice",textContent:japaneseMistakeBookStorageFallback ? "此瀏覽器無法永久保存，資料只保留到關閉頁面" : ""});
  const body=document.createElement("div"); body.className="mistake-book-list";
  if(!records.length) body.appendChild(Object.assign(document.createElement("p"),{className:"empty-state",textContent:"錯題本目前是空的；日文測驗答錯的題目會記錄在這裡。"}));
  JAPANESE_REVIEW_MODULE_ORDER.forEach((module)=>{ const group=records.filter(r=>r.module===module).sort((a,b)=>Date.parse(b.lastWrongAt)-Date.parse(a.lastWrongAt)); if(!group.length)return; const sec=document.createElement("section"); sec.className="mistake-module-group"; const h=Object.assign(document.createElement("h3"),{textContent:`${JAPANESE_REVIEW_MODULE_LABELS[module]}（${group.length}）`}); sec.appendChild(h); group.forEach((record)=>{ const card=document.createElement("article"); card.className="review-card mistake-book-card"; appendReviewField(card,"題型標籤",JAPANESE_REVIEW_QUESTION_TYPE_LABELS[record.questionType] || record.questionType); appendMistakeResolvedFields(card,record); appendReviewField(card,"你的答案",record.userAnswer); appendReviewField(card,"正確答案",record.correctAnswer); appendReviewField(card,"答錯次數",record.wrongCount); appendReviewField(card,"最近答錯時間",dateText(record.lastWrongAt)); const key=createJapaneseMistakeDedupeKey(record); card.appendChild(createReviewButton("移除","secondary-button",()=>{removeJapaneseMistake(key); renderJapaneseMistakeBookPage("已從錯題本移除");})); sec.appendChild(card); }); body.appendChild(sec); });
  section.append(title,count,actions,status,notice,body); japaneseReviewContent.replaceChildren(section);
}


function isGrammarMode() {
  return activeMode === "grammar" || activeMode === "grammar-quiz";
}

window.isGrammarMode = isGrammarMode;
Object.defineProperty(window, "activeMode", {
  get: () => activeMode,
});

function isQuizMode() {
  return activeMode === "quiz" || activeMode === "grammar-quiz";
}

function isGrammarQuizMode() {
  return activeMode === "grammar-quiz";
}

function isGrammarClozeQuizType() {
  return isGrammarQuizMode() && activeGrammarQuizType === "cloze";
}

function getActiveCategory() {
  return CATEGORY_FILTERS.find((category) => category.id === activeCategoryId) ?? CATEGORY_FILTERS[0];
}

const VOCABULARY_LEVEL_FILTERS = [...LEVEL_FILTERS, { id: "supplemental", label: "補充", level: "補充" }];

function getActiveLevel() {
  return VOCABULARY_LEVEL_FILTERS.find((level) => level.id === activeLevelId) ?? VOCABULARY_LEVEL_FILTERS[0];
}

function getActiveGrammarCategory() {
  return GRAMMAR_CATEGORY_FILTERS.find((category) => category.id === activeGrammarCategoryId) ?? GRAMMAR_CATEGORY_FILTERS[0];
}

function getActiveGrammarLevel() {
  return LEVEL_FILTERS.find((level) => level.id === activeGrammarLevelId) ?? LEVEL_FILTERS[0];
}

function getPartOfSpeechValues(partOfSpeech) {
  return String(partOfSpeech ?? "")
    .split(/[／/・、,]+/)
    .map((value) => value.trim())
    .filter(Boolean);
}

function wordMatchesPartOfSpeech(word, matches) {
  return getPartOfSpeechValues(word.partOfSpeech).some((partOfSpeech) => matches.includes(partOfSpeech));
}

function getWordsForCategory(category) {
  if (!category.matches) {
    return vocabulary;
  }

  return vocabulary.filter((word) => wordMatchesPartOfSpeech(word, category.matches));
}

function getWordsForLevel(words, level) {
  if (!level.level) {
    return words;
  }

  return words.filter((word) => word.level === level.level);
}

function getWordsForActiveFilters() {
  return getWordsForLevel(getWordsForCategory(getActiveCategory()), getActiveLevel());
}

function getGrammarForCategory(category) {
  if (!category.category) {
    return grammarItems;
  }

  return grammarItems.filter((grammar) => grammar.category === category.category);
}

function getGrammarForLevel(items, level) {
  if (!level.level) {
    return items;
  }

  return items.filter((grammar) => grammar.level === level.level);
}

function getGrammarForActiveFilters() {
  return getGrammarForLevel(getGrammarForCategory(getActiveGrammarCategory()), getActiveGrammarLevel());
}

function normalizeSearchText(value) {
  return String(value ?? "").trim().toLocaleLowerCase();
}

function wordMatchesSearch(word, query) {
  if (!query) {
    return true;
  }

  const searchableFields = [
    word.word,
    word.kana,
    word.meaning,
    word.partOfSpeech,
    word.level,
    word.example,
    word.exampleKana,
    word.exampleMeaning,
    ...(word.aliases ?? []),
    ...(word.additionalExamples ?? []).flatMap(({ sentence, meaning }) => [sentence, meaning]),
  ];

  return searchableFields.some((field) => normalizeSearchText(field).includes(query));
}

function grammarMatchesSearch(grammar, query) {
  if (!query) {
    return true;
  }

  const searchableFields = [
    grammar.grammar,
    grammar.kana,
    grammar.meaning,
    grammar.structure,
    grammar.usage,
    grammar.example,
    grammar.exampleKana,
    grammar.exampleMeaning,
    grammar.note,
    Array.isArray(grammar.similar) ? grammar.similar.join("、") : grammar.similar,
    grammar.category,
    grammar.level,
    grammar.quiz?.clozePrompt,
    grammar.quiz?.clozePromptKana,
    grammar.quiz?.clozeMeaning,
    grammar.quiz?.answer,
    grammar.quiz?.explanation,
    Array.isArray(grammar.quiz?.choices) ? grammar.quiz.choices.join("、") : "",
  ];

  return searchableFields.some((field) => normalizeSearchText(field).includes(query));
}

function getFilteredVocabulary() {
  return getWordsForActiveFilters().filter((word) => wordMatchesSearch(word, searchQuery));
}

function getFilteredGrammar() {
  return getGrammarForActiveFilters().filter((grammar) => grammarMatchesSearch(grammar, grammarSearchQuery));
}

function shuffleItems(items) {
  const shuffledItems = [...items];

  for (let index = shuffledItems.length - 1; index > 0; index -= 1) {
    const randomIndex = Math.floor(Math.random() * (index + 1));
    [shuffledItems[index], shuffledItems[randomIndex]] = [shuffledItems[randomIndex], shuffledItems[index]];
  }

  return shuffledItems;
}

function getRandomItem(items) {
  return items[Math.floor(Math.random() * items.length)];
}

function getPartOfSpeechGroup(partOfSpeech) {
  const partOfSpeechValues = getPartOfSpeechValues(partOfSpeech);

  return PART_OF_SPEECH_GROUPS.find((group) => (
    partOfSpeechValues.some((value) => group.matches.includes(value))
  ))?.id ?? "other";
}

function hasSamePartOfSpeechGroup(word, referenceWord) {
  return getPartOfSpeechGroup(word.partOfSpeech) === getPartOfSpeechGroup(referenceWord.partOfSpeech);
}

function getQuizOptionCandidates(words, questionWord, usedMeanings, usedWordIds) {
  return shuffleItems(words).filter((word) => {
    if (word.id === questionWord.id || usedWordIds.has(word.id)) {
      return false;
    }

    return !usedMeanings.has(word.meaning);
  });
}

function addWrongQuizOptionsFromSource(options, sourceWords, questionWord, usedMeanings, usedWordIds) {
  const candidates = getQuizOptionCandidates(sourceWords, questionWord, usedMeanings, usedWordIds);

  candidates.some((word) => {
    options.push({ meaning: word.meaning, isCorrect: false });
    usedMeanings.add(word.meaning);
    usedWordIds.add(word.id);

    return options.length === 3;
  });
}

function createWrongQuizOptions(questionWord) {
  const wrongOptions = [];
  const usedMeanings = new Set([questionWord.meaning]);
  const usedWordIds = new Set([questionWord.id]);
  const filteredSameGroupWords = filteredVocabulary.filter((word) => hasSamePartOfSpeechGroup(word, questionWord));
  const sameLevelSameGroupWords = vocabulary.filter((word) => (
    word.level === questionWord.level && hasSamePartOfSpeechGroup(word, questionWord)
  ));
  const sameGroupWords = vocabulary.filter((word) => hasSamePartOfSpeechGroup(word, questionWord));

  [
    filteredSameGroupWords,
    sameLevelSameGroupWords,
    sameGroupWords,
    filteredVocabulary,
    vocabulary,
  ].some((sourceWords) => {
    addWrongQuizOptionsFromSource(wrongOptions, sourceWords, questionWord, usedMeanings, usedWordIds);

    return wrongOptions.length === 3;
  });

  return wrongOptions;
}

function getGrammarQuizOptionCandidates(items, questionGrammar, usedMeanings, usedGrammarIds) {
  return shuffleItems(items).filter((grammar) => {
    if (grammar.id === questionGrammar.id || usedGrammarIds.has(grammar.id)) {
      return false;
    }

    return grammar.meaning !== questionGrammar.meaning && !usedMeanings.has(grammar.meaning);
  });
}

function addWrongGrammarQuizOptionsFromSource(options, sourceGrammarItems, questionGrammar, usedMeanings, usedGrammarIds) {
  const candidates = getGrammarQuizOptionCandidates(sourceGrammarItems, questionGrammar, usedMeanings, usedGrammarIds);

  candidates.some((grammar) => {
    options.push({ meaning: grammar.meaning, isCorrect: false });
    usedMeanings.add(grammar.meaning);
    usedGrammarIds.add(grammar.id);

    return options.length === 3;
  });
}

function createWrongGrammarQuizOptions(questionGrammar) {
  const wrongOptions = [];
  const usedMeanings = new Set([questionGrammar.meaning]);
  const usedGrammarIds = new Set([questionGrammar.id]);
  const sameLevelGrammarItems = grammarItems.filter((grammar) => grammar.level === questionGrammar.level);
  const sameCategoryGrammarItems = grammarItems.filter((grammar) => grammar.category === questionGrammar.category);

  [
    sameLevelGrammarItems,
    sameCategoryGrammarItems,
    grammarItems,
  ].some((sourceGrammarItems) => {
    addWrongGrammarQuizOptionsFromSource(wrongOptions, sourceGrammarItems, questionGrammar, usedMeanings, usedGrammarIds);

    return wrongOptions.length === 3;
  });

  return wrongOptions;
}

function updateQuizStats() {
  const answeredCount = isGrammarQuizMode() ? grammarQuizAnsweredCountValue : quizAnsweredCountValue;
  const correctCount = isGrammarQuizMode() ? grammarQuizCorrectCountValue : quizCorrectCountValue;
  const accuracy = answeredCount === 0
    ? 0
    : Math.round((correctCount / answeredCount) * 100);

  quizAnsweredCount.textContent = String(answeredCount);
  quizCorrectCount.textContent = String(correctCount);
  quizAccuracy.textContent = `${accuracy}%`;
}

function resetQuizStats() {
  if (isGrammarQuizMode()) {
    grammarQuizAnsweredCountValue = 0;
    grammarQuizCorrectCountValue = 0;
  } else {
    quizAnsweredCountValue = 0;
    quizCorrectCountValue = 0;
  }

  updateQuizStats();
}

function getTotalGroups() {
  return Math.max(1, Math.ceil(filteredVocabulary.length / VOCABULARY_CARD_COUNT));
}

function getTotalGrammarGroups() {
  return Math.max(1, Math.ceil(filteredGrammar.length / GRAMMAR_CARD_COUNT));
}

function resetDeck() {
  currentGroupNumber = 0;
  reshuffleNotice = "";
}

function resetGrammarDeck() {
  currentGrammarGroupNumber = 0;
  grammarReshuffleNotice = "";
}

function getNextWordSet() {
  const cardsToShow = Math.min(VOCABULARY_CARD_COUNT, filteredVocabulary.length);
  const nextWords = pickLeastSeenItems(
    filteredVocabulary,
    cardsToShow,
    JAPANESE_VOCAB_SEEN_COUNTS_KEY,
    getVocabularySeenKey,
    previousWordIds,
  );
  currentGroupNumber += 1;

  return nextWords;
}

function getNextGrammarSet() {
  const cardsToShow = Math.min(GRAMMAR_CARD_COUNT, filteredGrammar.length);
  const nextGrammarItems = pickLeastSeenItems(
    filteredGrammar,
    cardsToShow,
    JAPANESE_GRAMMAR_SEEN_COUNTS_KEY,
    getGrammarSeenKey,
    previousGrammarIds,
  );
  currentGrammarGroupNumber += 1;

  return nextGrammarItems;
}

function formatSimilarValue(value) {
  if (Array.isArray(value)) {
    return value.join("、");
  }

  return value;
}

function createDetailRow(label, value) {
  const normalizedValue = formatSimilarValue(value);

  if (!normalizedValue) {
    return "";
  }

  return `
    <div class="answer-row">
      <span>${label}</span>
      <strong>${normalizedValue}</strong>
    </div>
  `;
}

function createCard(word, index) {
  const card = document.createElement("article");
  card.className = "word-card";

  card.innerHTML = `
    <div>
      <div class="vocabulary-card-header">
        <span class="card-number">單字 ${index + 1}</span>
      </div>
      <h2 class="japanese-word">${word.word}</h2>
      <p class="kana">${word.kana}</p>
    </div>
    <div class="answer" hidden>
      ${createDetailRow("中文意思", word.meaning)}
      ${createDetailRow("詞性", word.partOfSpeech)}
      ${createDetailRow("程度", word.level)}
      ${createDetailRow("例句", word.example)}
      ${createDetailRow("例句假名", word.exampleKana)}
      ${createDetailRow("中文翻譯", word.exampleMeaning)}
      ${createDetailRow("其他寫法", word.aliases?.join("、"))}
      ${(word.additionalExamples ?? []).map(({ sentence, meaning }) =>
        createDetailRow("補充例句", sentence) + createDetailRow("中文翻譯", meaning)
      ).join("")}
    </div>
  `;

  const vocabularyBookControl = createJapaneseVocabularyBookControl(word.id, "vocabulary-card");
  card.querySelector(".vocabulary-card-header")?.appendChild(vocabularyBookControl);

  return card;
}

function createGrammarCard(grammar, index) {
  const card = document.createElement("article");
  card.className = "word-card grammar-card";

  card.innerHTML = `
    <div>
      <span class="card-number">文法 ${index + 1}</span>
      <h2 class="japanese-word grammar-title">${grammar.grammar}</h2>
      <p class="kana">${grammar.kana}</p>
      <div class="grammar-meta" aria-label="文法基本資訊">
        <span>${grammar.level}</span>
        <span>${grammar.category}</span>
      </div>
    </div>
    <div class="answer grammar-answer" hidden>
      ${createDetailRow("中文意思", grammar.meaning)}
      ${createDetailRow("接續／結構", grammar.structure)}
      ${createDetailRow("用法說明", grammar.usage)}
      ${createDetailRow("日文例句", grammar.example)}
      ${createDetailRow("例句假名", grammar.exampleKana)}
      ${createDetailRow("中文翻譯", grammar.exampleMeaning)}
      ${createDetailRow("補充說明", grammar.note)}
      ${createDetailRow("相似用法差異", grammar.similar)}
    </div>
  `;

  return card;
}

function renderCards(words) {
  const cards = words.map((word, index) => createCard(word, index));
  cardsContainer.replaceChildren(...cards);
  updateAnswersVisibility();
}

function renderGrammarCards(items) {
  const cards = items.map((grammar, index) => createGrammarCard(grammar, index));
  cardsContainer.replaceChildren(...cards);
  updateAnswersVisibility();
}

function renderStatus(message) {
  const status = document.createElement("p");
  status.className = "status-message";
  status.textContent = message;
  cardsContainer.replaceChildren(status);
}

function renderQuizStatus(message) {
  const status = document.createElement("p");
  status.className = "status-message quiz-status-message";
  status.textContent = message;
  quizContent.replaceChildren(status);
  nextQuizQuestionButton.hidden = true;
}

function createQuizQuestion() {
  if (filteredVocabulary.length < 4) {
    currentQuizQuestion = null;
    quizHasAnsweredCurrentQuestion = false;
    renderQuizStatus("目前篩選結果不足 4 個單字，請調整分類或搜尋條件。");
    return;
  }

  const questionWord = pickLeastSeenItem(
    filteredVocabulary,
    JAPANESE_VOCAB_SEEN_COUNTS_KEY,
    getVocabularySeenKey,
    wordQuizRoundSeenKeys,
  );
  const questionWordKey = getVocabularySeenKey(questionWord);
  wordQuizRoundSeenKeys.add(questionWordKey);
  if (wordQuizRoundSeenKeys.size >= filteredVocabulary.length) {
    wordQuizRoundSeenKeys = new Set();
  }
  const wrongOptions = createWrongQuizOptions(questionWord);

  if (wrongOptions.length < 3) {
    currentQuizQuestion = null;
    quizHasAnsweredCurrentQuestion = false;
    renderQuizStatus("目前可用的選項不足 4 個，請調整分類或搜尋條件。");
    return;
  }

  const options = shuffleItems([
    { meaning: questionWord.meaning, isCorrect: true },
    ...wrongOptions,
  ]);

  currentQuizQuestion = {
    word: questionWord,
    options,
  };
  incrementSeenCount(JAPANESE_VOCAB_SEEN_COUNTS_KEY, questionWordKey);
  quizHasAnsweredCurrentQuestion = false;
  nextQuizQuestionButton.hidden = true;
  renderQuizQuestion();
}


function hasUsableGrammarClozeQuiz(grammar) {
  const quiz = grammar.quiz;

  return Boolean(
    quiz
      && quiz.clozePrompt
      && quiz.clozePromptKana
      && quiz.clozeMeaning
      && quiz.answer
      && quiz.explanation
      && Array.isArray(quiz.choices)
      && quiz.choices.length === 4
      && new Set(quiz.choices).size === 4
      && quiz.choices.includes(quiz.answer),
  );
}

function getFilteredGrammarWithClozeQuiz() {
  return filteredGrammar.filter(hasUsableGrammarClozeQuiz);
}

function createGrammarMeaningQuizQuestion() {

  if (grammarIsLoading) {
    currentGrammarQuizQuestion = null;
    grammarQuizHasAnsweredCurrentQuestion = false;
    renderQuizStatus("正在載入文法資料…");
    return;
  }

  if (filteredGrammar.length < 4) {
    currentGrammarQuizQuestion = null;
    grammarQuizHasAnsweredCurrentQuestion = false;
    renderQuizStatus("目前篩選結果不足 4 條文法，請調整分類或搜尋條件。");
    return;
  }

  const questionGrammar = pickLeastSeenItem(
    filteredGrammar,
    JAPANESE_GRAMMAR_SEEN_COUNTS_KEY,
    getGrammarSeenKey,
    grammarQuizRoundSeenKeys,
  );
  const questionGrammarKey = getGrammarSeenKey(questionGrammar);
  grammarQuizRoundSeenKeys.add(questionGrammarKey);
  if (grammarQuizRoundSeenKeys.size >= filteredGrammar.length) {
    grammarQuizRoundSeenKeys = new Set();
  }
  const wrongOptions = createWrongGrammarQuizOptions(questionGrammar);

  if (wrongOptions.length < 3) {
    currentGrammarQuizQuestion = null;
    grammarQuizHasAnsweredCurrentQuestion = false;
    renderQuizStatus("目前可用的文法選項不足 4 個，請調整分類或搜尋條件。");
    return;
  }

  const options = shuffleItems([
    { meaning: questionGrammar.meaning, isCorrect: true },
    ...wrongOptions,
  ]);

  currentGrammarQuizQuestion = {
    grammar: questionGrammar,
    options,
  };
  incrementSeenCount(JAPANESE_GRAMMAR_SEEN_COUNTS_KEY, questionGrammarKey);
  grammarQuizHasAnsweredCurrentQuestion = false;
  nextQuizQuestionButton.hidden = true;
  renderQuizQuestion();
}

function createGrammarClozeQuizQuestion() {
  if (grammarIsLoading) {
    currentGrammarQuizQuestion = null;
    grammarQuizHasAnsweredCurrentQuestion = false;
    renderQuizStatus("正在載入文法資料…");
    return;
  }

  const clozeGrammarItems = getFilteredGrammarWithClozeQuiz();

  if (clozeGrammarItems.length === 0) {
    currentGrammarQuizQuestion = null;
    grammarQuizHasAnsweredCurrentQuestion = false;
    renderQuizStatus("目前篩選結果沒有可用的填空題，請調整分類或搜尋條件。");
    return;
  }

  const questionGrammar = pickLeastSeenItem(
    clozeGrammarItems,
    JAPANESE_GRAMMAR_SEEN_COUNTS_KEY,
    getGrammarSeenKey,
    grammarQuizRoundSeenKeys,
  );
  const questionGrammarKey = getGrammarSeenKey(questionGrammar);
  grammarQuizRoundSeenKeys.add(questionGrammarKey);
  if (grammarQuizRoundSeenKeys.size >= clozeGrammarItems.length) {
    grammarQuizRoundSeenKeys = new Set();
  }
  const options = shuffleItems(questionGrammar.quiz.choices.map((choice) => ({
    meaning: choice,
    isCorrect: choice === questionGrammar.quiz.answer,
  })));

  currentGrammarQuizQuestion = {
    grammar: questionGrammar,
    options,
  };
  incrementSeenCount(JAPANESE_GRAMMAR_SEEN_COUNTS_KEY, questionGrammarKey);
  grammarQuizHasAnsweredCurrentQuestion = false;
  nextQuizQuestionButton.hidden = true;
  renderQuizQuestion();
}

function createGrammarQuizQuestion() {
  if (isGrammarClozeQuizType()) {
    createGrammarClozeQuizQuestion();
    return;
  }

  createGrammarMeaningQuizQuestion();
}

function renderQuizQuestion() {
  const activeQuestion = isGrammarQuizMode() ? currentGrammarQuizQuestion : currentQuizQuestion;

  if (!activeQuestion) {
    return;
  }

  const question = document.createElement("article");
  question.className = "quiz-card";

  const prompt = document.createElement("div");
  prompt.className = "quiz-prompt";

  if (isGrammarClozeQuizType()) {
    prompt.innerHTML = `
      <p class="quiz-prompt-label">請選出最適合放入空格「＿＿」的文法片段</p>
      <h3 class="japanese-word grammar-title cloze-prompt">${activeQuestion.grammar.quiz.clozePrompt}</h3>
      <p class="kana">${activeQuestion.grammar.quiz.clozePromptKana}</p>
      <p class="cloze-meaning">中文提示：${activeQuestion.grammar.quiz.clozeMeaning}</p>
      <div class="grammar-meta quiz-grammar-meta" aria-label="文法題目資訊">
        <span>程度：${activeQuestion.grammar.level}</span>
        <span>分類：${activeQuestion.grammar.category}</span>
      </div>
    `;
  } else if (isGrammarQuizMode()) {
    prompt.innerHTML = `
      <p class="quiz-prompt-label">這個文法的中文意思是？</p>
      <h3 class="japanese-word grammar-title">${activeQuestion.grammar.grammar}</h3>
      <p class="kana">${activeQuestion.grammar.kana}</p>
      <div class="grammar-meta quiz-grammar-meta" aria-label="文法題目資訊">
        <span>程度：${activeQuestion.grammar.level}</span>
        <span>分類：${activeQuestion.grammar.category}</span>
      </div>
    `;
  } else {
    prompt.innerHTML = `
      <p class="quiz-prompt-label">這個單字的中文意思是？</p>
      <h3 class="japanese-word">${activeQuestion.word.word}</h3>
      <p class="kana">${activeQuestion.word.kana}</p>
    `;
  }

  const optionsGroup = document.createElement("div");
  optionsGroup.className = "quiz-options";
  optionsGroup.setAttribute("role", "group");
  optionsGroup.setAttribute("aria-label", "測驗選項");

  const feedback = document.createElement("p");
  feedback.className = "quiz-feedback";
  feedback.setAttribute("aria-live", "polite");

  const optionButtons = activeQuestion.options.map((option) => {
    const button = document.createElement("button");
    button.className = "quiz-option";
    button.type = "button";
    button.textContent = option.meaning;
    button.addEventListener("click", () => handleQuizAnswer(option, optionButtons, feedback));
    return button;
  });

  optionsGroup.replaceChildren(...optionButtons);
  question.replaceChildren(prompt, optionsGroup, feedback);
  quizContent.replaceChildren(question);
}

function handleQuizAnswer(selectedOption, optionButtons, feedback) {
  const activeQuestion = isGrammarQuizMode() ? currentGrammarQuizQuestion : currentQuizQuestion;
  const hasAnsweredCurrentQuestion = isGrammarQuizMode()
    ? grammarQuizHasAnsweredCurrentQuestion
    : quizHasAnsweredCurrentQuestion;

  if (hasAnsweredCurrentQuestion || !activeQuestion) {
    return;
  }

  if (isGrammarQuizMode()) {
    grammarQuizHasAnsweredCurrentQuestion = true;
    grammarQuizAnsweredCountValue += 1;
  } else {
    quizHasAnsweredCurrentQuestion = true;
    quizAnsweredCountValue += 1;
  }

  if (selectedOption.isCorrect) {
    if (isGrammarQuizMode()) {
      grammarQuizCorrectCountValue += 1;
    } else {
      quizCorrectCountValue += 1;
    }

    feedback.textContent = "答對了！";
    feedback.classList.add("is-correct");
  } else {
    const correctMeaning = isGrammarClozeQuizType()
      ? activeQuestion.grammar.quiz.answer
      : isGrammarQuizMode() ? activeQuestion.grammar.meaning : activeQuestion.word.meaning;
    recordActiveQuizMistake(selectedOption, correctMeaning);
    feedback.textContent = `答錯了，正確答案是：${correctMeaning}`;
    feedback.classList.add("is-wrong");
  }

  if (isGrammarClozeQuizType()) {
    const explanation = document.createElement("span");
    explanation.className = "quiz-explanation";
    explanation.textContent = `解釋：${activeQuestion.grammar.quiz.explanation}`;
    feedback.appendChild(explanation);
  }

  optionButtons.forEach((button, index) => {
    const option = activeQuestion.options[index];
    button.disabled = true;
    button.classList.toggle("is-correct", option.isCorrect);
    button.classList.toggle("is-wrong", button.textContent === selectedOption.meaning && !selectedOption.isCorrect);
  });

  updateQuizStats();
  nextQuizQuestionButton.hidden = false;
}

function createActiveQuizQuestion() {
  if (isGrammarQuizMode()) {
    createGrammarQuizQuestion();
    return;
  }

  createQuizQuestion();
}

function restartQuiz() {
  if (isGrammarQuizMode()) {
    grammarQuizRoundSeenKeys = new Set();
  } else {
    wordQuizRoundSeenKeys = new Set();
  }

  resetQuizStats();
  createActiveQuizQuestion();
}

function getQuizTitle() {
  if (!isGrammarQuizMode()) {
    return "請選出正確的中文意思";
  }

  return isGrammarClozeQuizType() ? "請選出正確的文法填空答案" : "請選出正確的文法中文意思";
}

function updateGrammarQuizTypeButtons() {
  const isMeaningType = activeGrammarQuizType === "meaning";
  grammarMeaningQuizTypeButton.classList.toggle("is-active", isMeaningType);
  grammarMeaningQuizTypeButton.setAttribute("aria-pressed", String(isMeaningType));
  grammarClozeQuizTypeButton.classList.toggle("is-active", !isMeaningType);
  grammarClozeQuizTypeButton.setAttribute("aria-pressed", String(!isMeaningType));
}

function switchGrammarQuizType(type) {
  if (activeGrammarQuizType === type) {
    return;
  }

  activeGrammarQuizType = type;
  quizTitle.textContent = getQuizTitle();
  updateGrammarQuizTypeButtons();
  restartQuiz();
}

function normalizeJapaneseVocabularyView(view) {
  if (view === "study" || view === "cards") return "practice";
  if (["menu", "practice", "quiz", "sho-sensei", "picture-quiz", "sentence-composition-practice", "sentence-composition-quiz"].includes(view)) return view;
  return "menu";
}

function renderJapaneseVocabularyView(view = japaneseVocabularyView) {
  japaneseVocabularyView = normalizeJapaneseVocabularyView(view);
  const isMenuView = japaneseVocabularyView === "menu";
  const isPracticeView = japaneseVocabularyView === "practice";
  const isQuizView = japaneseVocabularyView === "quiz";

  if (japaneseShoSenseiVocabularyView) {
    const showShoSensei = japaneseVocabularyView === "sho-sensei" && currentJapaneseView === "vocabulary";
    if (!showShoSensei && !japaneseShoSenseiVocabularyView.hidden) stopShoSenseiVocabularySpeech();
    japaneseShoSenseiVocabularyView.hidden = !showShoSensei;
  }
  if (japaneseShoSenseiPictureQuizView) {
    const showPictureQuiz = japaneseVocabularyView === "picture-quiz" && currentJapaneseView === "vocabulary";
    if (!showPictureQuiz && !japaneseShoSenseiPictureQuizView.hidden) shoSenseiPictureQuiz.close();
    japaneseShoSenseiPictureQuizView.hidden = !showPictureQuiz;
  }

  if (japaneseVocabularyMenuView) {
    japaneseVocabularyMenuView.hidden = !isMenuView || currentJapaneseView !== "vocabulary";
  }

  if (japaneseVocabularyStudyView) {
    japaneseVocabularyStudyView.hidden = currentJapaneseView === "vocabulary" ? !isPracticeView : false;
  }

  if (quizPanel) {
    quizPanel.hidden = currentJapaneseView === "vocabulary" ? !isQuizView : !isGrammarQuizMode();
  }
}

function normalizeJapaneseGrammarView(view) {
  if (view === "study" || view === "cards") return "practice";
  if (["menu", "practice", "quiz", "sentence-composition-practice", "sentence-composition-quiz", "sho-sensei-sentence-practice", "sho-sensei-sentence-exam"].includes(view)) return view;
  return "menu";
}

function renderJapaneseGrammarView(view = japaneseGrammarView) {
  japaneseGrammarView = normalizeJapaneseGrammarView(view);
  const isMenuView = japaneseGrammarView === "menu";
  const isPracticeView = japaneseGrammarView === "practice";
  const isQuizView = japaneseGrammarView === "quiz";
  const isSentenceCompositionView = japaneseGrammarView === "sentence-composition-practice" || japaneseGrammarView === "sentence-composition-quiz";

  if (japaneseVocabularyMenuView && currentJapaneseView === "grammar") {
    japaneseVocabularyMenuView.hidden = true;
  }

  if (japaneseGrammarMenuView) {
    japaneseGrammarMenuView.hidden = currentJapaneseView !== "grammar" || !isMenuView;
  }

  if (japaneseVocabularyStudyView) {
    japaneseVocabularyStudyView.hidden = currentJapaneseView === "grammar" ? !isPracticeView : japaneseVocabularyStudyView.hidden;
  }

  if (shoSenseiSentencePracticeView) {
    shoSenseiSentencePracticeView.hidden = currentJapaneseView !== "grammar" || japaneseGrammarView !== "sho-sensei-sentence-practice";
    if (shoSenseiSentencePracticeView.hidden) shoSenseiSentencePractice.stop();
  }

  if (shoSenseiSentenceExamView) {
    shoSenseiSentenceExamView.hidden = currentJapaneseView !== "grammar" || japaneseGrammarView !== "sho-sensei-sentence-exam";
    if (shoSenseiSentenceExamView.hidden) shoSenseiSentenceExam.stop();
  }

  if (japaneseSentenceCompositionView) {
    japaneseSentenceCompositionView.hidden = currentJapaneseView !== "grammar" || !isSentenceCompositionView;
    if (currentJapaneseView !== "grammar" || !isSentenceCompositionView) resetJapaneseSentenceCompositionState();
  }

  if (quizPanel) {
    quizPanel.hidden = currentJapaneseView === "grammar" ? !isQuizView : quizPanel.hidden;
  }

  if (backToVocabularyMenuFromPracticeButton) {
    backToVocabularyMenuFromPracticeButton.textContent = currentJapaneseView === "grammar" ? "返回文法選單" : "返回單字選單";
  }

  if (backToVocabularyStudyButton) {
    backToVocabularyStudyButton.textContent = currentJapaneseView === "grammar" ? "返回文法選單" : "返回單字選單";
  }
}

function returnToJapaneseVocabularyMenu() {
  if (currentJapaneseView === "grammar") {
    returnToJapaneseGrammarMenu();
    return;
  }

  activeMode = "cards";
  renderJapaneseVocabularyView("menu");
}

function returnToJapaneseGrammarMenu() {
  activeMode = "grammar";
  resetJapaneseSentenceCompositionState();
  renderJapaneseGrammarView("menu");
}

const shoSenseiVocabularySpeechController = japaneseShoSenseiVocabularyView
  ? createJapaneseGeneralListeningSpeechController(getJapaneseListeningSpeechProvider())
  : null;
let shoSenseiVocabularySpeechStatus = null;
let shoSenseiVocabularyRequest = null;

function stopShoSenseiVocabularySpeech() {
  shoSenseiVocabularySpeechController?.cancel();
  if (shoSenseiVocabularySpeechStatus) shoSenseiVocabularySpeechStatus.textContent = "";
  shoSenseiVocabularySpeechStatus = null;
}

function playShoSenseiVocabularyWord(word, status) {
  stopShoSenseiVocabularySpeech();
  shoSenseiVocabularySpeechStatus = status;
  shoSenseiVocabularySpeechController.requestPlayback(word.id, word.speechText, (state) => {
    if (state === "preparing" || state === "waiting-voice") status.textContent = "準備發音…";
    else if (state === "playing") status.textContent = "播放中…";
    else if (state === "ended") status.textContent = "";
    else status.textContent = "無法播放日文語音，請檢查裝置語音設定或再試一次。";
  });
}

function getShoSenseiVocabulary() {
  if (!shoSenseiVocabularyRequest) {
    shoSenseiVocabularyRequest = fetch("./shoSenseiVocabulary.json?v=8").then((response) => {
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return response.json();
    }).catch((error) => {
      shoSenseiVocabularyRequest = null;
      throw error;
    });
  }
  return shoSenseiVocabularyRequest;
}

function createShoSenseiVocabularyCard(word, template) {
  const card = template.content.firstElementChild.cloneNode(true);
  card.dataset.wordId = word.id;
  const image = card.querySelector("img");
  if (word.imagePath) image.src = word.imagePath;
  else image.hidden = true;
  card.querySelector("h4").textContent = [word.word, ...(word.variants || [])].join("／");
  card.querySelector(".sho-sensei-kana").textContent = word.kana;
  card.querySelector(".sho-sensei-meaning").textContent = word.meaning;
  if (word.examples?.length) {
    const examples = card.querySelector(".sho-sensei-examples");
    for (const { sentence, meaning } of word.examples) {
      const example = document.createElement("li");
      const japanese = document.createElement("p");
      japanese.lang = "ja";
      japanese.textContent = sentence;
      const chinese = document.createElement("p");
      chinese.textContent = meaning;
      example.append(japanese, chinese);
      examples.append(example);
    }
    examples.hidden = false;
  }
  const button = card.querySelector("button");
  button.setAttribute("aria-label", `發音：${word.word}`);
  const status = card.querySelector(".sho-sensei-speech-status");
  button.addEventListener("click", () => playShoSenseiVocabularyWord(word, status));
  return card;
}

function createShoSenseiVocabularyView(view) {
  const cards = view.querySelector("#shoSenseiVocabularyCards");
  const status = view.querySelector("#shoSenseiVocabularyLoadStatus");
  const template = view.querySelector("#shoSenseiVocabularyCardTemplate");
  const lessonFilter = view.querySelector("#shoSenseiLessonFilter");
  const usageFilter = view.querySelector("#shoSenseiUsageFilter");
  let words;
  let latestDate;
  let visibleCards = new Map();

  function renderCards() {
    const lesson = lessonFilter.value === "latest" ? latestDate ?? "early" : lessonFilter.value;
    const usage = usageFilter.value;
    const categories = new Map();
    const nextCards = new Map();
    for (const word of words) {
      if (usage !== "all" && word.usage !== usage) continue;
      if (lesson === "early") {
        if (!(word.isEarlyMaterial ?? !word.lessonDates?.length)) continue;
      } else if (lesson !== "all" && !word.lessonDates?.includes(lesson)) {
        continue;
      }

      const card = visibleCards.get(word.id) ?? createShoSenseiVocabularyCard(word, template);
      nextCards.set(word.id, card);
      if (!categories.has(word.category)) categories.set(word.category, []);
      categories.get(word.category).push(card);
    }

    const playingCard = shoSenseiVocabularySpeechStatus?.closest(".sho-sensei-card");
    if (playingCard && !nextCards.has(playingCard.dataset.wordId)) stopShoSenseiVocabularySpeech();

    const sections = document.createDocumentFragment();
    for (const [category, matchingCards] of categories) {
      const section = document.createElement("section");
      section.className = "sho-sensei-category";
      const heading = document.createElement("h3");
      heading.textContent = category;
      const grid = document.createElement("div");
      grid.className = "cards-grid";
      grid.append(...matchingCards);
      section.append(heading, grid);
      sections.append(section);
    }
    cards.replaceChildren(sections);
    visibleCards = nextCards;
    status.textContent = nextCards.size ? `共 ${nextCards.size} 張卡片` : "共 0 張卡片，請調整篩選條件。";
  }

  lessonFilter.addEventListener("change", renderCards);
  usageFilter.addEventListener("change", renderCards);

  return async function open() {
    lessonFilter.value = "latest";
    usageFilter.value = "all";
    if (words) {
      renderCards();
      return;
    }
    if (cards.getAttribute("aria-busy") === "true") return;

    cards.setAttribute("aria-busy", "true");
    status.textContent = "正在載入單字…";
    try {
      words = await getShoSenseiVocabulary();
      const dates = [...new Set(words.flatMap((word) => word.lessonDates ?? []))].sort().reverse();
      latestDate = dates[0];
      const earlyOption = lessonFilter.options[lessonFilter.options.length - 1];
      for (const date of dates) lessonFilter.add(new Option(date, date), earlyOption);

      const usages = new Set(words.map((word) => word.usage));
      const usageLabels = CATEGORY_FILTERS.slice(1).map(({ label }) => label)
        .concat("代名詞", "時間詞", "會話短句", "接尾詞");
      for (const label of usageLabels) {
        if (usages.has(label)) usageFilter.add(new Option(label, label));
      }

      renderCards();
      lessonFilter.disabled = false;
      usageFilter.disabled = false;
    } catch (_error) {
      status.textContent = "無法載入單字，請返回單字選單後再試。";
    } finally {
      cards.removeAttribute("aria-busy");
    }
  };
}

const openShoSenseiVocabulary = japaneseShoSenseiVocabularyView
  ? createShoSenseiVocabularyView(japaneseShoSenseiVocabularyView)
  : null;

const shoSenseiPictureQuiz = japaneseShoSenseiPictureQuizView ? createShoSenseiPictureQuiz(japaneseShoSenseiPictureQuizView, {
  loadWords: getShoSenseiVocabulary,
  shuffle: shuffleJapaneseJlptArray,
  playWord: playShoSenseiVocabularyWord,
  stopSpeech: stopShoSenseiVocabularySpeech,
  onBack() {
    returnToJapaneseVocabularyMenu();
    japaneseVocabularyMenuView.querySelector('[data-japanese-vocabulary-entry="picture-quiz"]').focus();
  },
}) : null;

if (japaneseShoSenseiVocabularyView) {
  japaneseShoSenseiVocabularyView.querySelector("#backToVocabularyMenuFromShoSensei").addEventListener("click", () => {
    returnToJapaneseVocabularyMenu();
    japaneseVocabularyMenuView.querySelector('[data-japanese-vocabulary-entry="sho-sensei"]').focus();
  });
  window.addEventListener("pagehide", stopShoSenseiVocabularySpeech);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stopShoSenseiVocabularySpeech();
  });
}

function openJapaneseVocabularyPractice() {
  switchMode("cards");
}

function openJapaneseVocabularyQuiz() {
  switchMode("quiz");
}

function openJapaneseGrammarPractice() {
  switchMode("grammar");
}

function openJapaneseGrammarQuiz() {
  switchMode("grammar-quiz");
}

function resetJapaneseSentenceCompositionPracticeState() {
  currentSentenceCompositionQuestion = null;
  currentSentenceCompositionAnswer = [];
  currentSentenceCompositionLocked = false;
}

function resetJapaneseSentenceCompositionQuizSetupState() {
  selectedSentenceCompositionQuizLevel = null;
  sentenceCompositionQuizStatusText = "";
}

function resetJapaneseSentenceCompositionQuizState() {
  sentenceCompositionQuizQuestions = [];
  currentSentenceCompositionQuizIndex = 0;
  currentSentenceCompositionQuizAnswer = null;
  sentenceCompositionQuizAnswers = [];
  sentenceCompositionQuizCompleted = false;
  sentenceCompositionQuizLocked = false;
}

function resetJapaneseSentenceCompositionState() {
  resetJapaneseSentenceCompositionPracticeState();
  resetJapaneseSentenceCompositionQuizSetupState();
  resetJapaneseSentenceCompositionQuizState();
  if (sentenceCompositionContent) sentenceCompositionContent.replaceChildren();
}

function getFilteredSentenceCompositionQuestions() {
  if (activeSentenceCompositionLevel === "N5" || activeSentenceCompositionLevel === "N4") {
    return sentenceCompositionQuestions.filter((question) => question.level === activeSentenceCompositionLevel);
  }
  return sentenceCompositionQuestions.slice();
}

async function ensureSentenceCompositionLoaded() {
  if (sentenceCompositionHasLoaded || sentenceCompositionIsLoading) return true;
  sentenceCompositionIsLoading = true;
  try {
    const response = await fetch(SENTENCE_COMPOSITION_URL);
    if (!response.ok) throw new Error(`無法讀取句子重組資料：${response.status}`);
    sentenceCompositionQuestions = await response.json();
    sentenceCompositionHasLoaded = true;
    return true;
  } catch (error) {
    console.error(error);
    renderSentenceCompositionLoadError();
    return false;
  } finally {
    sentenceCompositionIsLoading = false;
  }
}

function createSentenceCompositionButton(text, className, onClick) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = className;
  button.textContent = text;
  button.addEventListener("click", onClick);
  return button;
}

function renderSentenceCompositionLoadError() {
  if (!sentenceCompositionContent) return;
  const panel = document.createElement("div");
  panel.className = "sentence-composition-card";
  const title = document.createElement("h2");
  title.textContent = "句子重組資料載入失敗";
  const text = document.createElement("p");
  text.textContent = "目前無法載入題目，請確認 japaneseSentenceCompositionQuestions.json 是否存在且格式正確。";
  const retry = createSentenceCompositionButton("重試", "secondary-button", () => { sentenceCompositionHasLoaded = false; renderJapaneseSentenceCompositionPractice(); });
  panel.append(title, text, retry);
  sentenceCompositionContent.replaceChildren(panel);
}

function chooseNextSentenceCompositionQuestion() {
  const pool = getFilteredSentenceCompositionQuestions();
  if (!pool.length) return null;
  const candidates = pool.filter((question) => question.id !== previousSentenceCompositionQuestionId);
  const source = candidates.length ? candidates : pool;
  return source[Math.floor(Math.random() * source.length)];
}

function getSentenceCompositionChunkById(question, id) {
  return question?.chunks?.find((chunk) => chunk.id === id) || null;
}

function getSentenceCompositionChunkOptionNumber(question, id) {
  const index = question?.chunks?.findIndex((chunk) => chunk.id === id) ?? -1;
  return index >= 0 ? index + 1 : null;
}

function getSentenceCompositionCorrectStarChunkId(question) {
  if (!question?.correctOrder) return null;
  return question.correctOrder[question.starSlot];
}

function formatSentenceCompositionLevel(level) {
  return level === "mixed" ? "混合" : (level || "未選擇");
}

function formatSentenceCompositionOption(question, chunkId) {
  const optionNumber = getSentenceCompositionChunkOptionNumber(question, chunkId);
  const chunk = getSentenceCompositionChunkById(question, chunkId);
  const numberText = optionNumber ? `選項 ${optionNumber}` : "選項資料缺失";
  const text = chunk?.text || "（選項內容缺失）";
  return `${numberText}：${text}`;
}

function getSentenceCompositionCorrectOrderText(question) {
  if (!Array.isArray(question?.correctOrder)) return "（正確順序資料缺失）";
  return question.correctOrder.map((id) => getSentenceCompositionChunkById(question, id)?.text || "（片語缺失）").join(" → ");
}

function getSentenceCompositionQuizPool(level) {
  if (level === "N5" || level === "N4") return sentenceCompositionQuestions.filter((question) => question.level === level);
  return sentenceCompositionQuestions.slice();
}

function drawSentenceCompositionQuizQuestions(level) {
  const pool = getSentenceCompositionQuizPool(level);
  if (pool.length < SENTENCE_COMPOSITION_QUIZ_QUESTION_COUNT) return [];
  const shuffled = pool.slice();
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
  }
  return shuffled.slice(0, SENTENCE_COMPOSITION_QUIZ_QUESTION_COUNT);
}

function createSentenceCompositionQuestionLine(question) {
  const questionLine = document.createElement("div");
  questionLine.className = "sentence-composition-line";
  const before = document.createElement("span"); before.className = "sentence-composition-text"; before.textContent = question.before;
  const answerSlots = document.createElement("span"); answerSlots.className = "sentence-composition-slots";
  for (let index = 0; index < 4; index += 1) {
    const isStarSlot = index === question.starSlot;
    const slot = document.createElement("span");
    slot.className = `sentence-composition-slot${isStarSlot ? " is-star" : ""}`;
    slot.textContent = isStarSlot ? "（★）" : "（　）";
    slot.setAttribute("aria-label", isStarSlot ? `第 ${index + 1} 格，星號答案格` : `第 ${index + 1} 格空格`);
    answerSlots.append(slot);
  }
  const after = document.createElement("span"); after.className = "sentence-composition-text"; after.textContent = question.after;
  questionLine.append(before, answerSlots, after);
  return questionLine;
}

function renderJapaneseSentenceCompositionPractice(statusText = "") {
  if (!sentenceCompositionContent) return;
  if (!sentenceCompositionHasLoaded) {
    sentenceCompositionContent.textContent = "正在載入句子重組題目…";
    ensureSentenceCompositionLoaded().then((loaded) => { if (loaded) startNextSentenceCompositionQuestion(); });
    return;
  }
  if (!currentSentenceCompositionQuestion) currentSentenceCompositionQuestion = chooseNextSentenceCompositionQuestion();
  const question = currentSentenceCompositionQuestion;
  if (!question) { sentenceCompositionContent.textContent = "此篩選沒有可用題目。"; return; }

  const wrapper = document.createElement("div");
  wrapper.className = "sentence-composition-card";
  const title = document.createElement("h2");
  title.id = "sentence-composition-title";
  title.textContent = "句子重組";
  const mode = document.createElement("p");
  mode.className = "sentence-composition-mode";
  mode.textContent = "練習模式";
  const counts = { all: sentenceCompositionQuestions.length, N5: sentenceCompositionQuestions.filter((q) => q.level === "N5").length, N4: sentenceCompositionQuestions.filter((q) => q.level === "N4").length };
  const meta = document.createElement("p");
  meta.className = "sentence-composition-meta";
  meta.textContent = `目前篩選：${activeSentenceCompositionLevel === "all" ? "全部" : activeSentenceCompositionLevel}（全部 ${counts.all} 題，N5 ${counts.N5} 題，N4 ${counts.N4} 題）`;
  const filters = document.createElement("div");
  filters.className = "sentence-composition-filters";
  filters.setAttribute("role", "group");
  filters.setAttribute("aria-label", "句子重組程度篩選");
  [["all", "全部"], ["N5", "N5"], ["N4", "N4"]].forEach(([level, label]) => {
    const button = createSentenceCompositionButton(label, `filter-button${activeSentenceCompositionLevel === level ? " is-active" : ""}`, () => { activeSentenceCompositionLevel = level; startNextSentenceCompositionQuestion(true); });
    button.setAttribute("aria-pressed", String(activeSentenceCompositionLevel === level));
    filters.append(button);
  });
  const questionLine = createSentenceCompositionQuestionLine(question);
  const prompt = document.createElement("p"); prompt.className = "sentence-composition-prompt"; prompt.textContent = "★ に入るものはどれですか。";
  const bank = document.createElement("div"); bank.className = "sentence-composition-chunks";
  bank.setAttribute("role", "group");
  bank.setAttribute("aria-label", "★ に入るものはどれですか。");
  question.chunks.forEach((chunk, index) => {
    const selected = currentSentenceCompositionAnswer[0] === chunk.id;
    const button = createSentenceCompositionButton(`${index + 1}. ${chunk.text}`, `sentence-composition-chunk${selected ? " is-selected" : ""}`, () => selectSentenceCompositionChunk(chunk.id));
    button.disabled = currentSentenceCompositionLocked;
    button.setAttribute("aria-pressed", String(selected));
    bank.append(button);
  });
  const status = document.createElement("p"); status.className = "sentence-composition-status"; status.setAttribute("role", "status"); status.setAttribute("aria-live", "polite"); status.textContent = statusText;
  const actions = document.createElement("div"); actions.className = "sentence-composition-actions";
  const clearButton = createSentenceCompositionButton("清除選擇", "secondary-button", clearSentenceCompositionAnswer);
  clearButton.disabled = currentSentenceCompositionLocked || !currentSentenceCompositionAnswer.length;
  const confirmButton = createSentenceCompositionButton("確認答案", "answer-button", submitSentenceCompositionAnswer);
  confirmButton.disabled = currentSentenceCompositionLocked || !currentSentenceCompositionAnswer.length;
  actions.append(clearButton, confirmButton, createSentenceCompositionButton("下一題", "secondary-button", () => startNextSentenceCompositionQuestion()));
  wrapper.append(title, mode, meta, filters, questionLine, prompt, bank, status, actions);
  if (currentSentenceCompositionLocked) wrapper.append(createSentenceCompositionFeedback());
  sentenceCompositionContent.replaceChildren(wrapper);
}

function createSentenceCompositionFeedback() {
  const q = currentSentenceCompositionQuestion;
  const correctStarChunkId = getSentenceCompositionCorrectStarChunkId(q);
  const correct = currentSentenceCompositionAnswer[0] === correctStarChunkId;
  const correctChunk = getSentenceCompositionChunkById(q, correctStarChunkId);
  const correctOptionNumber = getSentenceCompositionChunkOptionNumber(q, correctStarChunkId);
  const correctOrderText = q.correctOrder.map((id) => getSentenceCompositionChunkById(q, id)?.text || id).join(" → ");
  const box = document.createElement("div"); box.className = `sentence-composition-feedback ${correct ? "is-correct" : "is-wrong"}`; box.setAttribute("role", "status");
  const heading = document.createElement("h3"); heading.textContent = correct ? "答對了" : "再看看正確順序";
  const starAnswer = document.createElement("p"); starAnswer.textContent = `★格正確答案：${correctOptionNumber}. ${correctChunk?.text || ""}`;
  const order = document.createElement("p"); order.textContent = `完整正確順序：${correctOrderText}`;
  const sentence = document.createElement("p"); sentence.textContent = q.completeSentence;
  const kana = document.createElement("p"); kana.textContent = `假名：${q.kana}`;
  const meaning = document.createElement("p"); meaning.textContent = `中文：${q.meaning}`;
  const explanation = document.createElement("p"); explanation.textContent = `解析：${q.explanation}`;
  box.append(heading, starAnswer, order, sentence, kana, meaning, explanation);
  return box;
}

function selectSentenceCompositionChunk(chunkId) {
  if (currentSentenceCompositionLocked) return;
  currentSentenceCompositionAnswer = [chunkId];
  renderJapaneseSentenceCompositionPractice("已選擇選項，可改選或確認。");
}

function clearSentenceCompositionAnswer() {
  if (currentSentenceCompositionLocked) return;
  currentSentenceCompositionAnswer = [];
  renderJapaneseSentenceCompositionPractice("請選擇 ★ 格的答案");
}

function submitSentenceCompositionAnswer() {
  if (!currentSentenceCompositionQuestion || currentSentenceCompositionLocked) return;
  if (!currentSentenceCompositionAnswer.length) { renderJapaneseSentenceCompositionPractice("請選擇 ★ 格的答案"); return; }
  currentSentenceCompositionLocked = true;
  renderJapaneseSentenceCompositionPractice();
}

function startNextSentenceCompositionQuestion(forceFilterReset = false) {
  if (currentSentenceCompositionQuestion) previousSentenceCompositionQuestionId = currentSentenceCompositionQuestion.id;
  currentSentenceCompositionQuestion = forceFilterReset ? null : chooseNextSentenceCompositionQuestion();
  currentSentenceCompositionAnswer = [];
  currentSentenceCompositionLocked = false;
  renderJapaneseSentenceCompositionPractice();
}

function getSentenceCompositionQuestionCounts() {
  return {
    all: sentenceCompositionQuestions.length,
    N5: sentenceCompositionQuestions.filter((q) => q.level === "N5").length,
    N4: sentenceCompositionQuestions.filter((q) => q.level === "N4").length,
  };
}

function renderJapaneseSentenceCompositionQuizSetup() {
  if (!sentenceCompositionContent) return;
  if (!sentenceCompositionHasLoaded) {
    sentenceCompositionContent.textContent = "正在載入句子重組題庫資訊…";
    ensureSentenceCompositionLoaded().then((loaded) => { if (loaded) renderJapaneseSentenceCompositionQuizSetup(); });
    return;
  }
  const counts = getSentenceCompositionQuestionCounts();
  const wrapper = document.createElement("div");
  wrapper.className = "sentence-composition-card sentence-composition-quiz-setup";
  const title = document.createElement("h2");
  title.id = "sentence-composition-title";
  title.textContent = "句子重組";
  const mode = document.createElement("p");
  mode.className = "sentence-composition-mode";
  mode.textContent = "測驗模式";
  const description = document.createElement("p");
  description.className = "sentence-composition-meta";
  description.textContent = "每次測驗固定 5 題";
  const levels = document.createElement("div");
  levels.className = "sentence-composition-filters";
  levels.setAttribute("role", "group");
  levels.setAttribute("aria-label", "選擇句子重組測驗等級");
  [["N5", `N5：${counts.N5} 題`], ["N4", `N4：${counts.N4} 題`], ["mixed", `混合：${counts.all} 題`]].forEach(([level, label]) => {
    const button = createSentenceCompositionButton(label, `filter-button${selectedSentenceCompositionQuizLevel === level ? " is-active" : ""}`, () => {
      selectedSentenceCompositionQuizLevel = level;
      sentenceCompositionQuizStatusText = `已選擇${level === "mixed" ? "混合" : level}，可開始測驗設定。`;
      renderJapaneseSentenceCompositionQuizSetup();
    });
    button.setAttribute("aria-pressed", String(selectedSentenceCompositionQuizLevel === level));
    levels.append(button);
  });
  const status = document.createElement("p");
  status.className = "sentence-composition-status";
  status.setAttribute("role", "status");
  status.setAttribute("aria-live", "polite");
  status.textContent = sentenceCompositionQuizStatusText;
  const actions = document.createElement("div");
  actions.className = "sentence-composition-actions";
  const start = createSentenceCompositionButton("開始測驗", "answer-button", startSentenceCompositionQuizSetup);
  const back = createSentenceCompositionButton("返回文法選單", "secondary-button", returnToJapaneseGrammarMenu);
  actions.append(start, back);
  wrapper.append(title, mode, description, levels, status, actions);
  sentenceCompositionContent.replaceChildren(wrapper);
}

function startSentenceCompositionQuizSetup() {
  if (!selectedSentenceCompositionQuizLevel) {
    sentenceCompositionQuizStatusText = "請先選擇 N5、N4 或混合。";
    renderJapaneseSentenceCompositionQuizSetup();
    return;
  }
  const quizQuestions = drawSentenceCompositionQuizQuestions(selectedSentenceCompositionQuizLevel);
  if (quizQuestions.length < SENTENCE_COMPOSITION_QUIZ_QUESTION_COUNT) {
    sentenceCompositionQuizStatusText = "此等級題庫不足 5 題，暫時無法開始測驗。";
    renderJapaneseSentenceCompositionQuizSetup();
    return;
  }
  sentenceCompositionQuizQuestions = quizQuestions;
  currentSentenceCompositionQuizIndex = 0;
  currentSentenceCompositionQuizAnswer = null;
  sentenceCompositionQuizAnswers = [];
  sentenceCompositionQuizCompleted = false;
  sentenceCompositionQuizLocked = false;
  sentenceCompositionQuizStatusText = "";
  renderJapaneseSentenceCompositionQuizQuestion();
}


function buildSentenceCompositionMistakeSnapshot(question, selectedChunkId, correctStarChunkId) {
  const safeQuestion = question || {};
  return {
    questionId: safeQuestion.id,
    itemId: safeQuestion.id,
    relatedId: safeQuestion.id,
    level: safeQuestion.level,
    before: safeQuestion.before,
    after: safeQuestion.after,
    chunks: Array.isArray(safeQuestion.chunks) ? safeQuestion.chunks.map((chunk) => ({ id: String(chunk?.id ?? ""), text: String(chunk?.text ?? "") })).filter((chunk) => chunk.id && chunk.text) : [],
    starSlot: safeQuestion.starSlot,
    correctOrder: Array.isArray(safeQuestion.correctOrder) ? safeQuestion.correctOrder.map((id) => String(id ?? "")).filter(Boolean) : [],
    selectedChunkId,
    correctStarChunkId,
    completeSentence: safeQuestion.completeSentence,
    kana: safeQuestion.kana,
    meaning: safeQuestion.meaning,
    explanation: safeQuestion.explanation,
    source: safeQuestion.source,
  };
}

function recordSentenceCompositionQuizMistake(question, selectedChunkId, correctStarChunkId) {
  if (!question?.id) { warnJapaneseMistakeMissingIdOnce("grammar:sentenceComposition"); return readJapaneseMistakeBook(); }
  const selectedText = formatSentenceCompositionOption(question, selectedChunkId);
  const correctText = formatSentenceCompositionOption(question, correctStarChunkId);
  return recordJapaneseMistake({
    module: "grammar",
    questionType: "sentenceComposition",
    ...buildSentenceCompositionMistakeSnapshot(question, selectedChunkId, correctStarChunkId),
    userAnswer: selectedText,
    correctAnswer: correctText,
  });
}

function findSentenceCompositionById(id) {
  return sentenceCompositionQuestions.find((question) => String(question.id) === String(id));
}

function resolveSentenceCompositionMistakeQuestion(record) {
  const live = findSentenceCompositionById(record.itemId);
  if (live) return live;
  return {
    id: record.questionId || record.itemId,
    level: record.level,
    before: record.before,
    after: record.after,
    chunks: Array.isArray(record.chunks) ? record.chunks : [],
    starSlot: record.starSlot,
    correctOrder: Array.isArray(record.correctOrder) ? record.correctOrder : [],
    completeSentence: record.completeSentence,
    kana: record.kana,
    meaning: record.meaning,
    explanation: record.explanation,
    source: record.source,
  };
}

function appendSentenceCompositionMistakeFields(card, record) {
  const question = resolveSentenceCompositionMistakeQuestion(record);
  appendReviewField(card, "難度", question.level);
  appendReviewField(card, "題目句型／空格位置", `${question.before || ""} ★ ${question.after || ""}`.trim());
  appendReviewField(card, "使用者選擇", formatSentenceCompositionOption(question, record.selectedChunkId));
  appendReviewField(card, "正確星號位置選項", formatSentenceCompositionOption(question, record.correctStarChunkId));
  appendReviewField(card, "完整正確排列", getSentenceCompositionCorrectOrderText(question));
  appendReviewField(card, "完整句子", question.completeSentence);
  appendReviewField(card, "假名", question.kana);
  appendReviewField(card, "中文意思", question.meaning);
  appendReviewField(card, "解說", question.explanation);
  appendReviewField(card, "出處", question.source);
}


function renderJapaneseSentenceCompositionQuizQuestion(statusText = "") {
  if (!sentenceCompositionContent) return;
  if (sentenceCompositionQuizCompleted) { renderJapaneseSentenceCompositionQuizComplete(); return; }
  const question = sentenceCompositionQuizQuestions[currentSentenceCompositionQuizIndex];
  if (!question) {
    sentenceCompositionQuizStatusText = "目前沒有可作答的測驗題目，請返回設定頁重新開始。";
    renderJapaneseSentenceCompositionQuizSetup();
    return;
  }
  const wrapper = document.createElement("div");
  wrapper.className = "sentence-composition-card sentence-composition-quiz-question";
  const title = document.createElement("h2");
  title.id = "sentence-composition-title";
  title.textContent = "句子重組";
  const mode = document.createElement("p");
  mode.className = "sentence-composition-mode";
  mode.textContent = "測驗模式";
  const progress = document.createElement("p");
  progress.className = "sentence-composition-meta sentence-composition-quiz-progress";
  progress.textContent = `第 ${currentSentenceCompositionQuizIndex + 1} 題／共 ${sentenceCompositionQuizQuestions.length} 題`;
  const prompt = document.createElement("p");
  prompt.className = "sentence-composition-prompt";
  prompt.textContent = "★ に入るものはどれですか。";
  const bank = document.createElement("div");
  bank.className = "sentence-composition-chunks";
  bank.setAttribute("role", "group");
  bank.setAttribute("aria-label", "★ に入るものはどれですか。");
  question.chunks.forEach((chunk, index) => {
    const selected = currentSentenceCompositionQuizAnswer === chunk.id;
    const button = createSentenceCompositionButton(`${index + 1}. ${chunk.text}`, `sentence-composition-chunk${selected ? " is-selected" : ""}`, () => selectSentenceCompositionQuizChunk(chunk.id));
    button.disabled = sentenceCompositionQuizLocked;
    button.setAttribute("aria-pressed", String(selected));
    bank.append(button);
  });
  const status = document.createElement("p");
  status.className = "sentence-composition-status";
  status.setAttribute("role", "status");
  status.setAttribute("aria-live", "polite");
  status.textContent = statusText;
  const actions = document.createElement("div");
  actions.className = "sentence-composition-actions";
  const confirm = createSentenceCompositionButton("確認答案", "answer-button", confirmSentenceCompositionQuizAnswer);
  confirm.disabled = sentenceCompositionQuizLocked || !currentSentenceCompositionQuizAnswer;
  actions.append(confirm);
  wrapper.append(title, mode, progress, createSentenceCompositionQuestionLine(question), prompt, bank, status, actions);
  sentenceCompositionContent.replaceChildren(wrapper);
}


function selectSentenceCompositionQuizChunk(chunkId) {
  if (sentenceCompositionQuizLocked || sentenceCompositionQuizCompleted) return;
  currentSentenceCompositionQuizAnswer = chunkId;
  renderJapaneseSentenceCompositionQuizQuestion("已選擇選項，確認後將進入下一題。");
}

function confirmSentenceCompositionQuizAnswer() {
  if (sentenceCompositionQuizLocked || sentenceCompositionQuizCompleted) return;
  const question = sentenceCompositionQuizQuestions[currentSentenceCompositionQuizIndex];
  if (!question || !currentSentenceCompositionQuizAnswer) { renderJapaneseSentenceCompositionQuizQuestion("請先選擇 ★ 格的答案。"); return; }
  sentenceCompositionQuizLocked = true;
  const correctStarChunkId = getSentenceCompositionCorrectStarChunkId(question);
  sentenceCompositionQuizAnswers.push({
    questionId: question.id,
    selectedChunkId: currentSentenceCompositionQuizAnswer,
    correctStarChunkId,
    isCorrect: currentSentenceCompositionQuizAnswer === correctStarChunkId,
  });
  if (currentSentenceCompositionQuizAnswer !== correctStarChunkId) recordSentenceCompositionQuizMistake(question, currentSentenceCompositionQuizAnswer, correctStarChunkId);
  if (currentSentenceCompositionQuizIndex >= sentenceCompositionQuizQuestions.length - 1) {
    sentenceCompositionQuizCompleted = true;
    renderJapaneseSentenceCompositionQuizComplete();
    return;
  }
  currentSentenceCompositionQuizIndex += 1;
  currentSentenceCompositionQuizAnswer = null;
  sentenceCompositionQuizLocked = false;
  renderJapaneseSentenceCompositionQuizQuestion();
}

function renderJapaneseSentenceCompositionQuizComplete() {
  if (!sentenceCompositionContent) return;
  const actualQuestionCount = sentenceCompositionQuizQuestions.length;
  const hasCompleteData = sentenceCompositionQuizCompleted
    && actualQuestionCount === SENTENCE_COMPOSITION_QUIZ_QUESTION_COUNT
    && sentenceCompositionQuizAnswers.length === actualQuestionCount;
  const correctCount = sentenceCompositionQuizAnswers.filter((answer) => answer?.isCorrect === true).length;
  const wrongCount = actualQuestionCount - correctCount;
  const accuracy = actualQuestionCount ? Math.round((correctCount / actualQuestionCount) * 100) : 0;

  const wrapper = document.createElement("div");
  wrapper.className = "sentence-composition-card sentence-composition-quiz-results";
  const title = document.createElement("h2");
  title.id = "sentence-composition-title";
  title.textContent = "句子重組";
  const mode = document.createElement("p");
  mode.className = "sentence-composition-mode";
  mode.textContent = "測驗結果";
  const summary = document.createElement("div");
  summary.className = "sentence-composition-feedback";
  summary.setAttribute("role", "status");
  summary.setAttribute("aria-live", "polite");
  const level = document.createElement("p");
  level.textContent = `本次選擇的等級：${formatSentenceCompositionLevel(selectedSentenceCompositionQuizLevel)}`;
  const total = document.createElement("p");
  total.textContent = `總題數：${actualQuestionCount} 題`;
  const correct = document.createElement("p");
  correct.textContent = `答對：${correctCount} 題`;
  const wrong = document.createElement("p");
  wrong.textContent = `答錯：${wrongCount} 題`;
  const rate = document.createElement("p");
  rate.textContent = `正確率：${accuracy}%`;
  summary.append(level, total, correct, wrong, rate);
  if (!hasCompleteData) {
    const warning = document.createElement("p");
    warning.textContent = "測驗題目或答案資料不完整，請再測一次。";
    summary.append(warning);
  }

  const results = document.createElement("div");
  results.className = "sentence-composition-results-list";
  sentenceCompositionQuizQuestions.forEach((question, index) => {
    const answer = sentenceCompositionQuizAnswers[index] || {};
    const correctStarChunkId = getSentenceCompositionCorrectStarChunkId(question);
    const item = document.createElement("section");
    item.className = "sentence-composition-feedback";
    const heading = document.createElement("h3");
    heading.textContent = `第 ${index + 1} 題`;
    const itemLevel = document.createElement("p");
    itemLevel.textContent = `等級：${question?.level || "資料缺失"}`;
    const result = document.createElement("p");
    result.textContent = `本題結果：${answer.isCorrect === true ? "答對" : "答錯"}`;
    const userAnswer = document.createElement("p");
    userAnswer.textContent = `使用者答案：${formatSentenceCompositionOption(question, answer.selectedChunkId)}`;
    const starAnswer = document.createElement("p");
    starAnswer.textContent = `★ 正確答案：${formatSentenceCompositionOption(question, correctStarChunkId)}`;
    const order = document.createElement("p");
    order.textContent = `完整正確排列順序：${getSentenceCompositionCorrectOrderText(question)}`;
    const sentence = document.createElement("p");
    sentence.textContent = `完整句子：${question?.completeSentence || "（完整句子缺失）"}`;
    const kana = document.createElement("p");
    kana.textContent = `假名：${question?.kana || "（假名缺失）"}`;
    const meaning = document.createElement("p");
    meaning.textContent = `中文：${question?.meaning || "（中文缺失）"}`;
    const explanation = document.createElement("p");
    explanation.textContent = `解析：${question?.explanation || "（解析缺失）"}`;
    item.append(heading, itemLevel, result, createSentenceCompositionQuestionLine(question), userAnswer, starAnswer, order, sentence, kana, meaning, explanation);
    results.append(item);
  });

  const actions = document.createElement("div");
  actions.className = "sentence-composition-actions";
  actions.append(
    createSentenceCompositionButton("再測一次", "answer-button", startSentenceCompositionQuizSetup),
    createSentenceCompositionButton("返回文法選單", "secondary-button", returnToJapaneseGrammarMenu),
  );
  wrapper.append(title, mode, summary, results, actions);
  sentenceCompositionContent.replaceChildren(wrapper);
}

function openJapaneseSentenceCompositionPractice() {
  activeMode = "grammar";
  sentenceCompositionMode = "practice";
  resetJapaneseSentenceCompositionQuizSetupState();
  resetJapaneseSentenceCompositionPracticeState();
  renderJapaneseGrammarView("sentence-composition-practice");
  renderJapaneseSentenceCompositionPractice();
}

function openJapaneseSentenceCompositionQuizSetup() {
  activeMode = "grammar";
  sentenceCompositionMode = "quiz";
  resetJapaneseSentenceCompositionPracticeState();
  resetJapaneseSentenceCompositionQuizSetupState();
  resetJapaneseSentenceCompositionQuizState();
  renderJapaneseGrammarView("sentence-composition-quiz");
  renderJapaneseSentenceCompositionQuizSetup();
}

async function switchMode(mode) {
  activeMode = mode;
  const isQuizModeValue = isQuizMode();
  const isWordQuizModeValue = activeMode === "quiz";
  const isGrammarModeValue = isGrammarMode();
  const isGrammarCardModeValue = activeMode === "grammar";
  const isGrammarQuizModeValue = isGrammarQuizMode();

  if (cardModeButton) {
    cardModeButton.classList.toggle("is-active", activeMode === "cards");
    cardModeButton.setAttribute("aria-pressed", String(activeMode === "cards"));
  }
  if (quizModeButton) {
    quizModeButton.classList.toggle("is-active", isWordQuizModeValue);
    quizModeButton.setAttribute("aria-pressed", String(isWordQuizModeValue));
  }
  if (grammarModeButton) {
    grammarModeButton.classList.toggle("is-active", isGrammarCardModeValue);
    grammarModeButton.setAttribute("aria-pressed", String(isGrammarCardModeValue));
  }
  if (grammarQuizModeButton) {
    grammarQuizModeButton.classList.toggle("is-active", isGrammarQuizModeValue);
    grammarQuizModeButton.setAttribute("aria-pressed", String(isGrammarQuizModeValue));
  }
  updateModeButtonsForJapaneseTab();

  controlsPanel.hidden = isQuizModeValue;
  cardsContainer.hidden = isQuizModeValue;
  quizPanel.hidden = !isQuizModeValue;
  if (currentJapaneseView === "vocabulary") {
    renderJapaneseVocabularyView(isWordQuizModeValue ? "quiz" : "practice");
    renderJapaneseGrammarView("menu");
  } else if (currentJapaneseView === "grammar") {
    renderJapaneseVocabularyView("menu");
    renderJapaneseGrammarView(isGrammarQuizModeValue ? "quiz" : "practice");
  } else {
    renderJapaneseVocabularyView("practice");
    renderJapaneseGrammarView("menu");
  }
  grammarQuizTypeControls.hidden = !isGrammarQuizModeValue;
  updateGrammarQuizTypeButtons();
  quizTitle.textContent = getQuizTitle();
  shuffleButton.textContent = isGrammarModeValue ? "換一組文法" : "換一組單字";
  searchLabel.textContent = isGrammarModeValue ? "搜尋文法" : "搜尋單字";
  wordSearchInput.placeholder = isGrammarModeValue
    ? "搜尋文法、假名、意思、結構、用法、例句、填空題、分類或程度"
    : "搜尋日文、假名、中文、詞性、程度或例句";
  wordSearchInput.value = isGrammarModeValue ? grammarSearchQuery : searchQuery;

  renderCategoryFilters();

  if (isGrammarQuizModeValue) {
    await ensureGrammarLoaded();
    refreshFilteredGrammar();
    updateQuizStats();
  } else if (isWordQuizModeValue) {
    createQuizQuestion();
    updateQuizStats();
  } else if (isGrammarCardModeValue) {
    await ensureGrammarLoaded();
    refreshFilteredGrammar();
  } else {
    if (currentWords.length > 0) {
      renderCards(currentWords);
    } else {
      showNewWordSet();
    }

    updateWordSetStatus();
    updateAnswersVisibility();
  }
}

function updateCategoryCount() {
  if (isGrammarMode()) {
    const activeCategory = getActiveGrammarCategory();
    const activeLevel = getActiveGrammarLevel();
    const filterTotal = getGrammarForActiveFilters().length;
    const filterDescription = `分類「${activeCategory.label}」／程度「${activeLevel.label}」`;

    if (grammarIsLoading) {
      categoryCount.textContent = "正在載入文法資料…";
      return;
    }

    if (grammarSearchQuery) {
      categoryCount.textContent = `目前${filterDescription}共有 ${filterTotal} 條文法；搜尋「${grammarSearchQuery}」共有 ${filteredGrammar.length} 條文法`;
      return;
    }

    categoryCount.textContent = `目前${filterDescription}共有 ${filterTotal} 條文法`;
    return;
  }

  const activeCategory = getActiveCategory();
  const activeLevel = getActiveLevel();
  const filterTotal = getWordsForActiveFilters().length;
  const filterDescription = `分類「${activeCategory.label}」／程度「${activeLevel.label}」`;

  if (searchQuery) {
    categoryCount.textContent = `目前${filterDescription}共有 ${filterTotal} 個單字；搜尋「${searchQuery}」共有 ${filteredVocabulary.length} 個單字`;
    return;
  }

  categoryCount.textContent = `目前${filterDescription}共有 ${filterTotal} 個單字`;
}

function updateFilterButtons() {
  categoryFilters.querySelectorAll(".filter-button").forEach((button) => {
    const isActive = isGrammarMode()
      ? button.dataset.grammarCategoryId === activeGrammarCategoryId
      : button.dataset.categoryId === activeCategoryId;
    button.classList.toggle("is-active", isActive);
    button.setAttribute("aria-pressed", String(isActive));
  });

  levelFilters.querySelectorAll(".filter-button").forEach((button) => {
    const isActive = isGrammarMode()
      ? button.dataset.grammarLevelId === activeGrammarLevelId
      : button.dataset.levelId === activeLevelId;
    button.classList.toggle("is-active", isActive);
    button.setAttribute("aria-pressed", String(isActive));
  });
}

function updateWordSetStatus() {
  if (isGrammarMode()) {
    if (grammarIsLoading) {
      wordSetStatus.textContent = "正在載入文法資料…";
      return;
    }

    if (filteredGrammar.length === 0) {
      wordSetStatus.textContent = "找不到符合的文法，請調整分類或搜尋條件。";
      return;
    }

    const totalGroups = getTotalGrammarGroups();
    const groupText = `目前顯示第 ${currentGrammarGroupNumber} 組 / 共 ${totalGroups} 組`;
    wordSetStatus.textContent = grammarReshuffleNotice ? `${grammarReshuffleNotice} ${groupText}` : groupText;
    return;
  }

  if (filteredVocabulary.length === 0) {
    wordSetStatus.textContent = searchQuery ? "沒有符合搜尋條件的單字。" : "目前沒有可顯示的單字。";
    return;
  }

  const totalGroups = getTotalGroups();
  const groupText = `目前顯示第 ${currentGroupNumber} 組 / 共 ${totalGroups} 組`;
  wordSetStatus.textContent = reshuffleNotice ? `${reshuffleNotice} ${groupText}` : groupText;
}

function updateAnswersVisibility() {
  document.querySelectorAll(".answer").forEach((answer) => {
    answer.hidden = !answersVisible;
  });

  toggleButton.textContent = answersVisible ? "隱藏答案" : "顯示答案";
  toggleButton.setAttribute("aria-pressed", String(answersVisible));
}

function showNewWordSet() {
  if (filteredVocabulary.length === 0) {
    currentWords = [];
    currentGroupNumber = 0;
    renderStatus(searchQuery ? "找不到符合的單字，請試試其他關鍵字。" : "這個分類目前沒有單字。");
    updateWordSetStatus();
    return;
  }

  answersVisible = false;
  currentWords = getNextWordSet();
  previousWordIds = new Set(currentWords.map(getVocabularySeenKey));
  incrementSeenCountsForItems(currentWords, JAPANESE_VOCAB_SEEN_COUNTS_KEY, getVocabularySeenKey);
  renderCards(currentWords);
  updateWordSetStatus();
}

function showNewGrammarSet() {
  if (filteredGrammar.length === 0) {
    currentGrammarItems = [];
    currentGrammarGroupNumber = 0;
    renderStatus("找不到符合的文法，請調整分類或搜尋條件。");
    updateWordSetStatus();
    return;
  }

  answersVisible = false;
  currentGrammarItems = getNextGrammarSet();
  previousGrammarIds = new Set(currentGrammarItems.map(getGrammarSeenKey));
  incrementSeenCountsForItems(currentGrammarItems, JAPANESE_GRAMMAR_SEEN_COUNTS_KEY, getGrammarSeenKey);
  renderGrammarCards(currentGrammarItems);
  updateWordSetStatus();
}

function refreshFilteredVocabulary() {
  filteredVocabulary = getFilteredVocabulary();
  previousWordIds = new Set();
  resetDeck();
  updateFilterButtons();
  updateCategoryCount();
  clearSearchButton.disabled = searchQuery.length === 0;

  if (activeMode === "quiz") {
    wordQuizRoundSeenKeys = new Set();
    createQuizQuestion();
  } else if (activeMode === "cards") {
    showNewWordSet();
  }
}

function refreshFilteredGrammar() {
  filteredGrammar = getFilteredGrammar();
  previousGrammarIds = new Set();
  resetGrammarDeck();
  updateFilterButtons();
  updateCategoryCount();
  clearSearchButton.disabled = grammarSearchQuery.length === 0;

  if (isGrammarQuizMode()) {
    grammarQuizRoundSeenKeys = new Set();
    createGrammarQuizQuestion();
  } else if (isGrammarMode()) {
    showNewGrammarSet();
  }
}

function applyCategory(categoryId) {
  activeCategoryId = categoryId;
  refreshFilteredVocabulary();
}

function applyLevel(levelId) {
  activeLevelId = levelId;
  refreshFilteredVocabulary();
}

function applyGrammarCategory(categoryId) {
  activeGrammarCategoryId = categoryId;
  refreshFilteredGrammar();
}

function applyGrammarLevel(levelId) {
  activeGrammarLevelId = levelId;
  refreshFilteredGrammar();
}

function applySearch(query) {
  if (isGrammarMode()) {
    grammarSearchQuery = normalizeSearchText(query);
    refreshFilteredGrammar();
    return;
  }

  searchQuery = normalizeSearchText(query);
  refreshFilteredVocabulary();
}

function createFilterButton(label, onClick) {
  const button = document.createElement("button");
  button.className = "filter-button";
  button.type = "button";
  button.textContent = label;
  button.setAttribute("aria-pressed", "false");
  button.addEventListener("click", onClick);
  return button;
}

function renderCategoryFilters() {
  if (isGrammarMode()) {
    categoryFilterLabel.textContent = "文法分類";
    levelFilterLabel.textContent = "程度篩選";
    categoryFilters.setAttribute("aria-label", "選擇文法分類");
    levelFilters.setAttribute("aria-label", "選擇文法程度");

    const grammarCategoryButtons = GRAMMAR_CATEGORY_FILTERS.map((category) => {
      const button = createFilterButton(category.label, () => applyGrammarCategory(category.id));
      button.dataset.grammarCategoryId = category.id;
      return button;
    });

    const grammarLevelButtons = LEVEL_FILTERS.map((level) => {
      const button = createFilterButton(level.label, () => applyGrammarLevel(level.id));
      button.dataset.grammarLevelId = level.id;
      return button;
    });

    categoryFilters.replaceChildren(...grammarCategoryButtons);
    levelFilters.replaceChildren(...grammarLevelButtons);
    updateFilterButtons();
    updateCategoryCount();
    return;
  }

  categoryFilterLabel.textContent = "詞性分類";
  levelFilterLabel.textContent = "程度篩選";
  categoryFilters.setAttribute("aria-label", "選擇單字分類");
  levelFilters.setAttribute("aria-label", "選擇單字程度");

  const categoryButtons = CATEGORY_FILTERS.map((category) => {
    const button = createFilterButton(category.label, () => applyCategory(category.id));
    button.dataset.categoryId = category.id;
    return button;
  });

  const levelButtons = VOCABULARY_LEVEL_FILTERS.map((level) => {
    const button = createFilterButton(level.label, () => applyLevel(level.id));
    button.dataset.levelId = level.id;
    return button;
  });

  categoryFilters.replaceChildren(...categoryButtons);
  levelFilters.replaceChildren(...levelButtons);
  updateFilterButtons();
  updateCategoryCount();
}

async function loadVocabulary() {
  try {
    const response = await fetch(VOCABULARY_URL);

    if (!response.ok) {
      throw new Error(`無法讀取單字資料：${response.status}`);
    }

    vocabulary = await response.json();
    filteredVocabulary = getFilteredVocabulary();

    if (!isJapaneseHomeTab()) {
      renderCategoryFilters();
      applyCategory(activeCategoryId);
    }
  } catch (error) {
    console.error(error);
    renderStatus("目前無法載入單字資料，請確認 vocabulary.json 是否存在且格式正確。");
    wordSetStatus.textContent = "單字資料載入失敗。";
    categoryCount.textContent = "分類資料載入失敗。";
    toggleButton.disabled = true;
    shuffleButton.disabled = true;
    wordSearchInput.disabled = true;
    clearSearchButton.disabled = true;
    if (cardModeButton) cardModeButton.disabled = true;
    if (quizModeButton) quizModeButton.disabled = true;
    if (grammarModeButton) grammarModeButton.disabled = true;
    if (grammarQuizModeButton) grammarQuizModeButton.disabled = true;
    nextQuizQuestionButton.disabled = true;
    restartQuizButton.disabled = true;
  }
}

async function ensureGrammarLoaded() {
  if (grammarHasLoaded || grammarIsLoading) {
    return;
  }

  grammarIsLoading = true;
  renderStatus("正在載入文法資料…");
  updateCategoryCount();
  updateWordSetStatus();

  try {
    const response = await fetch(GRAMMAR_URL);

    if (!response.ok) {
      throw new Error(`無法讀取文法資料：${response.status}`);
    }

    grammarItems = await response.json();
    grammarHasLoaded = true;
  } catch (error) {
    console.error(error);
    renderStatus("目前無法載入文法資料，請確認 grammar.json 是否存在且格式正確。");
    wordSetStatus.textContent = "文法資料載入失敗。";
    categoryCount.textContent = "文法分類資料載入失敗。";
    toggleButton.disabled = true;
    shuffleButton.disabled = true;
    wordSearchInput.disabled = true;
    clearSearchButton.disabled = true;
    if (grammarQuizModeButton) grammarQuizModeButton.disabled = true;
  } finally {
    grammarIsLoading = false;
  }
}

toggleButton.addEventListener("click", () => {
  answersVisible = !answersVisible;
  updateAnswersVisibility();
});

shuffleButton.addEventListener("click", () => {
  if (isGrammarMode()) {
    showNewGrammarSet();
    return;
  }

  showNewWordSet();
});

wordSearchInput.addEventListener("input", (event) => {
  applySearch(event.target.value);
});

clearSearchButton.addEventListener("click", () => {
  wordSearchInput.value = "";
  applySearch("");
  wordSearchInput.focus();
});

window.switchMode = switchMode;

if (cardModeButton) {
  cardModeButton.addEventListener("click", () => switchMode("cards"));
}
if (quizModeButton) {
  quizModeButton.addEventListener("click", () => switchMode("quiz"));
}
if (grammarModeButton) grammarModeButton.addEventListener("click", () => switchMode("grammar"));
if (grammarQuizModeButton) grammarQuizModeButton.addEventListener("click", () => switchMode("grammar-quiz"));
nextQuizQuestionButton.addEventListener("click", createActiveQuizQuestion);
restartQuizButton.addEventListener("click", () => {
  confirmResetJapaneseQuizProgress(restartQuiz);
});
if (backToVocabularyMenuFromPracticeButton) {
  backToVocabularyMenuFromPracticeButton.addEventListener("click", returnToJapaneseVocabularyMenu);
}
if (backToVocabularyStudyButton) {
  backToVocabularyStudyButton.addEventListener("click", returnToJapaneseVocabularyMenu);
}
if (backToGrammarMenuFromSentenceCompositionButton) {
  backToGrammarMenuFromSentenceCompositionButton.addEventListener("click", returnToJapaneseGrammarMenu);
}
japaneseVocabularyEntryButtons.forEach((button) => {
  button.addEventListener("click", (event) => {
    event.preventDefault();
    if (button.dataset.japaneseVocabularyEntry === "sho-sensei") {
      renderJapaneseVocabularyView("sho-sensei");
      japaneseShoSenseiVocabularyView.querySelector("#sho-sensei-vocabulary-title").focus();
      openShoSenseiVocabulary();
      return;
    }
    if (button.dataset.japaneseVocabularyEntry === "picture-quiz") {
      renderJapaneseVocabularyView("picture-quiz");
      shoSenseiPictureQuiz.start();
      return;
    }
    if (button.dataset.japaneseVocabularyEntry === "quiz") {
      openJapaneseVocabularyQuiz();
      return;
    }
    openJapaneseVocabularyPractice();
  });
});
shoSenseiSentencePracticeView?.querySelector("[data-sho-sentence-back]").addEventListener("click", () => {
  returnToJapaneseGrammarMenu();
  document.querySelector('[data-japanese-grammar-entry="sho-sensei-sentence-practice"]')?.focus();
});
shoSenseiSentenceExamView?.querySelector("[data-sho-exam-back]").addEventListener("click", () => {
  if (shoSenseiSentenceExam.hasUnsubmittedAnswers() && !window.confirm("離開會清除本回作答，確定返回文法選單？")) return;
  returnToJapaneseGrammarMenu();
  document.querySelector('[data-japanese-grammar-entry="sho-sensei-sentence-exam"]')?.focus();
});
japaneseGrammarEntryButtons.forEach((button) => {
  button.addEventListener("click", (event) => {
    event.preventDefault();
    if (button.dataset.japaneseGrammarEntry === "sho-sensei-sentence-exam") {
      renderJapaneseGrammarView("sho-sensei-sentence-exam");
      shoSenseiSentenceExam.open();
      return;
    }
    if (button.dataset.japaneseGrammarEntry === "sho-sensei-sentence-practice") {
      renderJapaneseGrammarView("sho-sensei-sentence-practice");
      shoSenseiSentencePractice.start();
      return;
    }
    if (button.dataset.japaneseGrammarEntry === "quiz") {
      openJapaneseGrammarQuiz();
      return;
    }
    if (button.dataset.japaneseGrammarEntry === "sentence-composition-practice") {
      openJapaneseSentenceCompositionPractice();
      return;
    }
    if (button.dataset.japaneseGrammarEntry === "sentence-composition-quiz") {
      openJapaneseSentenceCompositionQuizSetup();
      return;
    }

    openJapaneseGrammarPractice();
  });
});
grammarMeaningQuizTypeButton.addEventListener("click", () => switchGrammarQuizType("meaning"));
grammarClozeQuizTypeButton.addEventListener("click", () => switchGrammarQuizType("cloze"));
japaneseTabButtons.forEach((button) => {
  button.addEventListener("click", () => switchJapaneseTab(button.dataset.japaneseTab));
});
japaneseEntryButtons.forEach((button) => {
  button.addEventListener("click", (event) => {
    event.preventDefault();
    window.showJapaneseContentView(button.dataset.japaneseEntry);
    if (button.dataset.japaneseEntry === "kanaMenu") {
      japaneseKanaViews.get("kanaMenu")?.querySelector("h2").focus();
    }
  });
});
japaneseKanaNavigationButtons.forEach((button) => {
  button.addEventListener("click", () => {
    const previousView = currentJapaneseView;
    const target = button.dataset.japaneseKanaEntry || button.dataset.japaneseKanaBack;
    window.showJapaneseContentView(target);
    const panel = getJapaneseViewElement(target);
    // Returning restores the entry button; entering a page announces its heading.
    const focusTarget = button.hasAttribute("data-japanese-kana-back")
      ? panel?.querySelector(`[data-japanese-kana-entry="${previousView}"], [data-japanese-entry="${previousView}"]`)
      : panel?.querySelector("h2");
    focusTarget?.focus();
  });
});
if (backToJapaneseHomeFromJlptButton) {
  backToJapaneseHomeFromJlptButton.addEventListener("click", (event) => {
    event.preventDefault();
    resetJapaneseJlptState();
    window.showJapaneseContentView("home");
  });
}
japaneseJlptLevelButtons.forEach((button) => {
  button.addEventListener("click", () => selectJapaneseJlptLevel(button.dataset.japaneseJlptLevel));
});
if (startJapaneseJlptMockButton) {
  startJapaneseJlptMockButton.addEventListener("click", startJapaneseJlptMock);
}

japaneseBackHomeButtons.forEach((button) => {
  button.addEventListener("click", (event) => {
    event.preventDefault();
    if (["listening", "listeningMenu", "listeningPractice", "listeningQuiz"].includes(currentJapaneseView) && typeof resetJapaneseListeningState === "function") {
      resetJapaneseListeningState();
    }
    window.showJapaneseContentView("home");
  });
});

clearSearchButton.disabled = true;
renderJapaneseView("home");
updateQuizStats();

loadVocabulary();

const JAPANESE_READING_SEEN_COUNTS_KEY = "japanese_reading_seen_counts";
const READING_QUIZ_SIZE = 10;
let japaneseReadingMenuView = document.querySelector("#japaneseReadingMenuView");
let readingPracticeModeButton = document.querySelector('[data-reading-mode="practice"]');
let readingQuizModeButton = document.querySelector('[data-reading-mode="quiz"]');
let readingContent = document.querySelector("#readingContent");
const japaneseReadingSets = Array.isArray(window.JAPANESE_READING_SETS)
  ? window.JAPANESE_READING_SETS
  : (Array.isArray(window.JAPANESE_READING_QUESTIONS) ? window.JAPANESE_READING_QUESTIONS : []);
let japaneseReadingView = "menu";
let currentReadingSet = null;
let readingPracticeAnswers = {};
let readingQuizItems = [];
let readingQuizSets = [];
let readingQuizAnswers = [];
let currentReadingQuizSetIndex = 0;

function getReadingSeenKey(readingSet) {
  return String(readingSet.id);
}

function getReadingSetQuestionCount(readingSet) {
  return Array.isArray(readingSet.questions) ? readingSet.questions.length : 0;
}

function getReadingSetById(readingSetId) {
  return japaneseReadingSets.find((readingSet) => getReadingSeenKey(readingSet) === readingSetId);
}

function normalizeJapaneseReadingView(view) {
  if (["menu", "practice", "quiz", "sentence-composition-practice", "sentence-composition-quiz"].includes(view)) return view;
  return "menu";
}

function updateReadingHeader() {
  const title = document.querySelector("#reading-page-title");
  const description = document.querySelector("#japaneseReadingPanel .feature-page-description");
  if (!title || !description) return;

  const readingHeader = document.querySelector("#japaneseReadingPanel .feature-page-header");
  if (readingHeader) readingHeader.hidden = currentJapaneseView !== "reading";

  title.textContent = "日文閱讀";
  description.textContent = "閱讀練習保留 ruby 輔助；閱讀測驗模式維持不顯示 ruby。";
}

function createReadingContentTitle(titleText) {
  const title = document.createElement("h2");
  title.className = "reading-page-mode-title";
  title.textContent = titleText;
  return title;
}

function createReadingBackMenuButton() {
  const button = document.createElement("button");
  button.className = "secondary-button vocabulary-back-menu-button reading-back-menu-button";
  button.type = "button";
  button.textContent = "返回閱讀選單";
  button.addEventListener("click", () => renderJapaneseReadingView("menu"));
  return button;
}

function setReadingContentNodes(...nodes) {
  if (!readingContent) return;
  readingContent.replaceChildren(...nodes);
}

function renderJapaneseReadingMenu() {
  clearReadingLookupCard();
  if (japaneseReadingMenuView) japaneseReadingMenuView.hidden = currentJapaneseView !== "reading";
  if (readingContent) {
    readingContent.hidden = true;
    readingContent.replaceChildren();
  }
}

function renderJapaneseReadingPractice() {
  if (japaneseReadingMenuView) japaneseReadingMenuView.hidden = true;
  if (readingContent) readingContent.hidden = false;
  showReadingPracticeQuestion();
}

function renderJapaneseReadingQuiz() {
  if (japaneseReadingMenuView) japaneseReadingMenuView.hidden = true;
  if (readingContent) readingContent.hidden = false;
  startReadingQuiz();
}

function renderJapaneseReadingView(view = japaneseReadingView) {
  clearReadingLookupCard();
  japaneseReadingView = normalizeJapaneseReadingView(view);
  updateReadingHeader();

  if (japaneseReadingView === "menu") {
    renderJapaneseReadingMenu();
    return;
  }

  if (japaneseReadingView === "practice") {
    renderJapaneseReadingPractice();
    return;
  }

  if (japaneseReadingView === "quiz") {
    renderJapaneseReadingQuiz();
  }
}

function setReadingMode(mode) {
  renderJapaneseReadingView(mode === "quiz" ? "quiz" : "practice");
}

function renderReadingUnavailable() {
  setReadingContentNodes(Object.assign(document.createElement("p"), { className: "status-message", textContent: "目前無法載入閱讀題庫。" }));
}


const rubyReadingPattern = /^[\u3041-\u3096\u30A1-\u30FAー]+$/u;
const rubyBaseKanjiPattern = /[\u3400-\u9FFF々〆ヵヶ]/u;

const commonReadingRubyTerms = [
  { text: "来週", reading: "らいしゅう" }, { text: "今週", reading: "こんしゅう" }, { text: "一週間", reading: "いっしゅうかん" },
  { text: "誕生日", reading: "たんじょうび" }, { text: "五十分", reading: "ごじゅっぷん" }, { text: "三十分", reading: "さんじゅっぷん" },
  { text: "十分", reading: "じゅっぷん" }, { text: "学習室", reading: "がくしゅうしつ" }, { text: "宿題", reading: "しゅくだい" },
  { text: "授業", reading: "じゅぎょう" }, { text: "学生料金", reading: "がくせいりょうきん" }, { text: "学生証", reading: "がくせいしょう" },
  { text: "朝食券", reading: "ちょうしょくけん" }, { text: "店長", reading: "てんちょう" }, { text: "開店前", reading: "かいてんまえ" },
  { text: "図書館", reading: "としょかん" }, { text: "市立図書館", reading: "しりつとしょかん" }, { text: "市役所前", reading: "しやくしょまえ" },
  { text: "道路工事", reading: "どうろこうじ" }, { text: "自転車置き場", reading: "じてんしゃおきば" }, { text: "地域清掃", reading: "ちいきせいそう" },
  { text: "日本語", reading: "にほんご" }, { text: "日本語の宿題", reading: "にほんごのしゅくだい" }, { text: "郵便局", reading: "ゆうびんきょく" },
  { text: "再配達", reading: "さいはいたつ" }, { text: "不在票", reading: "ふざいひょう" }, { text: "映画館", reading: "えいがかん" },
  { text: "割引", reading: "わりびき" }, { text: "受付", reading: "うけつけ" }, { text: "返却箱", reading: "へんきゃくばこ" },
  { text: "料理教室", reading: "りょうりきょうしつ" }, { text: "薬局", reading: "やっきょく" }, { text: "台所", reading: "だいどころ" },
  { text: "市民図書館のお知らせ", reading: "しみんとしょかんのおしらせ" }, { text: "市民図書館", reading: "しみんとしょかん" }, { text: "駅前スーパー", reading: "えきまえスーパー" },
  { text: "料理教室", reading: "りょうりきょうしつ" }, { text: "魚売り場", reading: "さかなうりば" }, { text: "買い物袋", reading: "かいものぶくろ" },
  { text: "使用規則", reading: "しようきそく" }, { text: "出口工事", reading: "でぐちこうじ" }, { text: "西出口", reading: "にしでぐち" },
  { text: "東出口", reading: "ひがしでぐち" }, { text: "返却箱", reading: "へんきゃくばこ" }, { text: "伝言メモ", reading: "でんごんメモ" },
  { text: "歯医者", reading: "はいしゃ" }, { text: "薬局", reading: "やっきょく" }, { text: "台所", reading: "だいどころ" },
  { text: "予約", reading: "よやく" }, { text: "受付", reading: "うけつけ" }, { text: "辞書", reading: "じしょ" }, { text: "混む", reading: "こむ" },
  { text: "期末試験", reading: "きまつしけん" }, { text: "営業時間", reading: "えいぎょうじかん" }, { text: "朝の電車", reading: "あさのでんしゃ" },
  { text: "持ち帰り", reading: "もちかえり" }, { text: "京都旅行", reading: "きょうとりょこう" }, { text: "町内会", reading: "ちょうないかい" },
  { text: "収集日", reading: "しゅうしゅうび" }, { text: "水曜日", reading: "すいようび" }, { text: "燃えるごみ", reading: "もえるごみ" },
  { text: "十分前", reading: "じゅっぷんまえ" }, { text: "一時間", reading: "いちじかん" }, { text: "来週", reading: "らいしゅう" },
  { text: "復習", reading: "ふくしゅう" }, { text: "毎晩", reading: "まいばん" }, { text: "閉店", reading: "へいてん" },
  { text: "店内", reading: "てんない" }, { text: "工事", reading: "こうじ" }, { text: "博物館", reading: "はくぶつかん" },
  { text: "屋内", reading: "おくない" }, { text: "市場", reading: "いちば" }, { text: "切符", reading: "きっぷ" },
  { text: "部屋", reading: "へや" }, { text: "受付", reading: "うけつけ" }, { text: "荷物", reading: "にもつ" },
  { text: "飲み物", reading: "のみもの" }, { text: "急行", reading: "きゅうこう" }, { text: "店長", reading: "てんちょう" },
  { text: "学校祭", reading: "がっこうさい" }, { text: "準備", reading: "じゅんび" }, { text: "予約確認", reading: "よやくかくにん" },
  { text: "前日", reading: "ぜんじつ" }, { text: "午後", reading: "ごご" }, { text: "連絡", reading: "れんらく" },
  { text: "当日", reading: "とうじつ" }, { text: "変更", reading: "へんこう" }, { text: "道路", reading: "どうろ" },
  { text: "中央公園", reading: "ちゅうおうこうえん" }, { text: "開店時間", reading: "かいてんじかん" }, { text: "平日", reading: "へいじつ" },
  { text: "来月", reading: "らいげつ" }, { text: "日曜日", reading: "にちようび" }, { text: "普通電車", reading: "ふつうでんしゃ" },
  { text: "受付", reading: "うけつけ" }, { text: "荷物", reading: "にもつ" }, { text: "朝食", reading: "ちょうしょく" },
  { text: "地域清掃", reading: "ちいきせいそう" }, { text: "軍手", reading: "ぐんて" }, { text: "飲み物", reading: "のみもの" },
  { text: "写真部", reading: "しゃしんぶ" }, { text: "建物", reading: "たてもの" }, { text: "授業", reading: "じゅぎょう" },
  { text: "学生", reading: "がくせい" }, { text: "予定", reading: "よてい" }, { text: "営業", reading: "えいぎょう" },
  { text: "時間", reading: "じかん" }, { text: "駅前", reading: "えきまえ" }, { text: "教室", reading: "きょうしつ" },
  { text: "習慣", reading: "しゅうかん" }, { text: "文化祭", reading: "ぶんかさい" }, { text: "放課後", reading: "ほうかご" },
  { text: "今週", reading: "こんしゅう" }, { text: "一週間", reading: "いっしゅうかん" }, { text: "朝食券", reading: "ちょうしょくけん" },
  { text: "開店前", reading: "かいてんまえ" }, { text: "質問", reading: "しつもん" }, { text: "説明", reading: "せつめい" },
  { text: "市役所前", reading: "しやくしょまえ" }, { text: "道路工事", reading: "どうろこうじ" }, { text: "三番バス", reading: "さんばんバス" },
  { text: "南口", reading: "みなみぐち" }, { text: "図書館", reading: "としょかん" }, { text: "読み聞かせ会", reading: "よみきかせかい" },
  { text: "参加費", reading: "さんかひ" }, { text: "自転車置き場", reading: "じてんしゃおきば" }, { text: "旅行", reading: "りょこう" },
  { text: "充電器", reading: "じゅうでんき" }, { text: "手伝う予定", reading: "てつだうよてい" }, { text: "郵便局", reading: "ゆうびんきょく" },
  { text: "再配達", reading: "さいはいたつ" }, { text: "不在票", reading: "ふざいひょう" },
];

function normalizeRubyTerms(rubyTerms) {
  if (!Array.isArray(rubyTerms)) return [];
  return rubyTerms
    .filter((term) => term && term.text && term.reading)
    .map((term) => ({ text: String(term.text).trim(), reading: String(term.reading).trim() }))
    .filter((term) => term.text && term.reading && rubyReadingPattern.test(term.reading) && rubyBaseKanjiPattern.test(term.text))
    .sort((a, b) => b.text.length - a.text.length || a.text.localeCompare(b.text, "ja"));
}

function mergeAndDedupeTerms(vocabTerms = [], manualTerms = []) {
  const merged = new Map();
  normalizeRubyTerms(vocabTerms).forEach((term) => merged.set(term.text, term));
  normalizeRubyTerms(manualTerms).forEach((term) => merged.set(term.text, term));
  return normalizeRubyTerms([...merged.values()]);
}

function getReadingRubyTerms(readingSet) {
  const vocabTerms = Array.isArray(readingSet?.vocabulary)
    ? readingSet.vocabulary.map((item) => ({ text: item?.word, reading: item?.kana }))
    : [];
  return mergeAndDedupeTerms([...commonReadingRubyTerms, ...vocabTerms], readingSet?.rubyTerms || []);
}

function createRubyPartsFromTerms(text, rubyTerms) {
  const source = String(text ?? "");
  const terms = normalizeRubyTerms(rubyTerms);
  if (!source || !terms.length) return [{ text: source }];

  const parts = [];
  const pushText = (value) => {
    if (!value) return;
    const last = parts[parts.length - 1];
    if (last && Object.prototype.hasOwnProperty.call(last, "text")) last.text += value;
    else parts.push({ text: value });
  };

  let index = 0;
  while (index < source.length) {
    const match = terms.find((term) => source.startsWith(term.text, index));
    if (match) {
      parts.push({ base: match.text, ruby: match.reading });
      index += match.text.length;
    } else {
      pushText(source[index]);
      index += 1;
    }
  }

  return parts;
}


const READING_LOOKUP_INFLECTION_WHITELIST = Object.freeze([
  { surface: "温めて", reading: "あたためて", baseWord: "温める", baseKana: "あたためる", vocabularyId: 2263 },
  { surface: "書きました", reading: "かきました", baseWord: "書く", baseKana: "かく", vocabularyId: 201 },
  { surface: "調べ", reading: "しらべ", baseWord: "調べる", baseKana: "しらべる", vocabularyId: 1028 },
  { surface: "迷っています", reading: "まよっています", baseWord: "迷う", baseKana: "まよう", vocabularyId: 2314 },
  { surface: "誘い", reading: "さそい", baseWord: "誘う", baseKana: "さそう", vocabularyId: 1024 },
]);

const READING_LOOKUP_COMPOUND_SEGMENT_WHITELIST = Object.freeze([
  {
    surface: "手伝う予定",
    reading: "てつだうよてい",
    segments: [
      { surface: "手伝う", reading: "てつだう", vocabularyId: 1040 },
      { surface: "予定", reading: "よてい", vocabularyId: 1238 },
    ],
  },
  {
    surface: "朝の電車",
    reading: "あさのでんしゃ",
    segments: [
      { surface: "朝", reading: "あさ", vocabularyId: 170 },
      { text: "の" },
      { surface: "電車", reading: "でんしゃ", vocabularyId: 348 },
    ],
  },
]);

function findVocabularyExactMatch(word, reading) {
  const exactMatches = vocabulary.filter((item) => String(item?.word ?? "") === String(word ?? ""));
  if (exactMatches.length === 0) return null;
  const readingMatch = exactMatches.find((item) => String(item?.kana ?? "") === String(reading ?? ""));
  return readingMatch || (exactMatches.length === 1 ? exactMatches[0] : null);
}

function getVocabularyByExactId(word, reading, vocabularyId) {
  const entry = findVocabularyExactMatch(word, reading);
  return entry && Number(entry.id) === Number(vocabularyId) ? entry : null;
}

function getReadingInflectionLookup(part) {
  const rule = READING_LOOKUP_INFLECTION_WHITELIST.find((item) => (
    item.surface === part?.base
      && item.reading === part?.ruby
  ));
  if (!rule) return null;

  const entry = getVocabularyByExactId(rule.baseWord, rule.baseKana, rule.vocabularyId);
  if (!entry) return null;

  return {
    entry,
    inflection: {
      surface: rule.surface,
      reading: rule.reading,
      baseWord: rule.baseWord,
      baseKana: rule.baseKana,
    },
  };
}

function getReadingLookupMatch(part) {
  if (!part?.base || !part?.ruby) return null;
  const exactEntry = findVocabularyExactMatch(part.base, part.ruby);
  if (exactEntry) return { entry: exactEntry };
  return getReadingInflectionLookup(part);
}

function getReadingCompoundSegments(part) {
  if (!part?.base || !part?.ruby) return null;
  if (findVocabularyExactMatch(part.base, part.ruby)) return null;
  if (getReadingInflectionLookup(part)) return null;

  const compound = READING_LOOKUP_COMPOUND_SEGMENT_WHITELIST.find((item) => (
    item.surface === part.base && item.reading === part.ruby
  ));
  if (!compound) return null;

  const segments = compound.segments.map((segment) => {
    if (segment.text) return { text: segment.text };
    const entry = getVocabularyByExactId(segment.surface, segment.reading, segment.vocabularyId);
    if (!entry) return null;
    return { base: segment.surface, ruby: segment.reading, lookup: { entry } };
  });
  if (segments.some((segment) => !segment)) return null;

  const coveredSurface = segments.map((segment) => segment.base ?? segment.text ?? "").join("");
  const coveredReading = segments.map((segment) => segment.ruby ?? segment.text ?? "").join("");
  if (coveredSurface !== compound.surface || coveredReading !== compound.reading) return null;
  return segments;
}

function clearReadingLookupCard() {
  document.querySelectorAll(".reading-lookup-card").forEach((card) => card.remove());
}

function appendReadingLookupRow(list, labelText, value) {
  const text = String(value ?? "").trim();
  if (!text) return;
  const row = document.createElement("div");
  row.className = "reading-lookup-row";
  const label = document.createElement("dt");
  label.textContent = labelText;
  const description = document.createElement("dd");
  description.textContent = text;
  row.append(label, description);
  list.appendChild(row);
}

// Batch 14A compatibility: clicking another term still calls the single-card update path formerly checked as showReadingLookupCard(card, entry).
function showReadingLookupCard(card, lookup) {
  clearReadingLookupCard();
  if (!card || !lookup?.entry) return;
  const { entry, inflection } = lookup;

  const lookupCard = document.createElement("section");
  lookupCard.className = "reading-lookup-card";
  lookupCard.setAttribute("aria-label", "查字資訊");

  const heading = document.createElement("h3");
  heading.textContent = "查字資訊";
  const list = document.createElement("dl");
  list.className = "reading-lookup-list";
  if (inflection) {
    appendReadingLookupRow(list, "原文形式", inflection.surface);
    appendReadingLookupRow(list, "原文假名", inflection.reading);
    appendReadingLookupRow(list, "基本形", inflection.baseWord);
    appendReadingLookupRow(list, "基本形假名", inflection.baseKana);
  }
  appendReadingLookupRow(list, "單字", entry.word);
  appendReadingLookupRow(list, "假名", entry.kana);
  appendReadingLookupRow(list, "詞性", entry.partOfSpeech);
  appendReadingLookupRow(list, "中文意思", entry.meaning);
  appendReadingLookupRow(list, "程度", entry.level);
  appendReadingLookupRow(list, "日文例句", entry.example);
  appendReadingLookupRow(list, "例句假名", entry.exampleKana);
  appendReadingLookupRow(list, "例句中文", entry.exampleMeaning);

  const close = document.createElement("button");
  close.className = "secondary-button reading-lookup-close";
  close.type = "button";
  close.textContent = "關閉";
  close.addEventListener("click", clearReadingLookupCard);

  const vocabularyBookControl = createJapaneseVocabularyBookControl(entry.id, "reading-lookup");
  lookupCard.append(heading, list, vocabularyBookControl, close);
  const passage = card.querySelector(".reading-passage");
  if (passage?.nextSibling) card.insertBefore(lookupCard, passage.nextSibling);
  else card.appendChild(lookupCard);
}

function activateReadingLookupTerm(termElement) {
  const card = termElement?.closest(".reading-card");
  const lookup = getReadingLookupMatch({
    base: termElement?.dataset.lookupSurface,
    ruby: termElement?.dataset.lookupReading,
  });
  if (card && lookup) showReadingLookupCard(card, lookup);
}

function appendRubyPart(parent, part, enableLookup) {
  const renderParts = enableLookup ? getReadingCompoundSegments(part) : null;
  if (renderParts) {
    renderParts.forEach((segment) => appendRubyPart(parent, segment, enableLookup));
    return;
  }

  if (part.base && part.ruby) {
    const ruby = document.createElement("span");
    ruby.className = "jp-ruby";
    ruby.setAttribute("role", "text");
    ruby.setAttribute("aria-label", `${part.base}（${part.ruby}）`);
    const lookup = part.lookup || (enableLookup ? getReadingLookupMatch(part) : null);
    if (lookup) {
      ruby.classList.add("is-clickable-ruby");
      ruby.dataset.lookupSurface = part.base;
      ruby.dataset.lookupReading = part.ruby;
      ruby.setAttribute("role", "button");
      ruby.tabIndex = 0;
      ruby.setAttribute("aria-label", `${part.base}（${part.ruby}）：點擊查字`);
      ruby.addEventListener("click", () => activateReadingLookupTerm(ruby));
      ruby.addEventListener("keydown", (event) => {
        if (event.key !== "Enter" && event.key !== " ") return;
        event.preventDefault();
        activateReadingLookupTerm(ruby);
      });
    }

    const rt = document.createElement("span");
    rt.className = "jp-rt";
    rt.setAttribute("aria-hidden", "true");
    rt.textContent = part.ruby;

    const rb = document.createElement("span");
    rb.className = "jp-rb";
    rb.setAttribute("aria-hidden", "true");
    rb.textContent = part.base;

    ruby.append(rt, rb);
    parent.appendChild(ruby);
  } else {
    parent.append(document.createTextNode(part.text ?? ""));
  }
}

function renderRubyParts(parent, parts, { enableLookup = false } = {}) {
  parent.replaceChildren();
  parts.forEach((part) => appendRubyPart(parent, part, enableLookup));
}

function renderRubyText(parent, text, rubyTerms, options = {}) {
  renderRubyParts(parent, createRubyPartsFromTerms(text, rubyTerms), options);
}

function getReadingTitleRubyParts(readingSet) {
  return createRubyPartsFromTerms(readingSet.title, getReadingRubyTerms(readingSet));
}

function getReadingPassageRubyParts(readingSet) {
  return createRubyPartsFromTerms(readingSet.passage, getReadingRubyTerms(readingSet));
}

function createReadingMeta(readingSet) {
  const details = document.createElement("div");
  details.className = "reading-details";

  const kanaSection = document.createElement("section");
  const kanaTitle = document.createElement("h4");
  kanaTitle.textContent = "文章假名";
  const kanaText = document.createElement("p");
  kanaText.className = "reading-kana";
  kanaText.textContent = readingSet?.passageKana || "暫無資料";
  kanaSection.append(kanaTitle, kanaText);
  details.appendChild(kanaSection);

  const vocabularySection = document.createElement("section");
  const vocabularyTitle = document.createElement("h4");
  vocabularyTitle.textContent = "重要單字";
  const vocabularyList = document.createElement("ul");
  const vocabularyItems = Array.isArray(readingSet?.vocabulary) ? readingSet.vocabulary : [];
  if (vocabularyItems.length > 0) {
    vocabularyItems.forEach((item) => {
      const listItem = document.createElement("li");
      const word = document.createElement("strong");
      word.textContent = item?.word || "暫無單字";
      listItem.append(word, `（${item?.kana || "暫無假名"}）：${item?.meaning || "暫無說明"}`);
      vocabularyList.appendChild(listItem);
    });
  } else {
    const listItem = document.createElement("li");
    listItem.textContent = "暫無資料";
    vocabularyList.appendChild(listItem);
  }
  vocabularySection.append(vocabularyTitle, vocabularyList);
  details.appendChild(vocabularySection);

  const grammarSection = document.createElement("section");
  const grammarTitle = document.createElement("h4");
  grammarTitle.textContent = "文法重點";
  const grammarList = document.createElement("ul");
  const grammarPoints = Array.isArray(readingSet?.grammarPoints) ? readingSet.grammarPoints : [];
  if (grammarPoints.length > 0) {
    grammarPoints.forEach((point) => {
      const listItem = document.createElement("li");
      listItem.textContent = point || "暫無資料";
      grammarList.appendChild(listItem);
    });
  } else {
    const listItem = document.createElement("li");
    listItem.textContent = "暫無資料";
    grammarList.appendChild(listItem);
  }
  grammarSection.append(grammarTitle, grammarList);
  details.appendChild(grammarSection);

  return details;
}


function getReadingQuestionCorrectIndex(question) {
  if (!question || !Array.isArray(question.options)) return -1;
  if (Number.isInteger(question.answerIndex)) return question.answerIndex;
  if (Number.isInteger(question.correctIndex)) return question.correctIndex;
  if (typeof question.correctAnswer === "string") return question.options.indexOf(question.correctAnswer);
  return -1;
}

function isReadingSelectedIndexCorrect(question, selectedIndex) {
  return selectedIndex === getReadingQuestionCorrectIndex(question);
}

function applyReadingOptionFeedback(button, optionIndex, question, selectedAnswer, { reveal = false } = {}) {
  const hasAnswer = selectedAnswer !== undefined;
  const shouldShowFeedback = reveal || hasAnswer;
  const correctIndex = getReadingQuestionCorrectIndex(question);
  const isCorrectOption = optionIndex === correctIndex;
  const isSelectedWrongOption = hasAnswer && selectedAnswer === optionIndex && !isCorrectOption;

  button.disabled = shouldShowFeedback;
  button.classList.toggle("is-correct", shouldShowFeedback && isCorrectOption);
  button.classList.toggle("is-wrong", shouldShowFeedback && isSelectedWrongOption);
}

function createReadingSetCard(readingSet, { reveal = false, showFeedback = false, selectedAnswers = {}, onAnswer, showRuby = false } = {}) {
  const card = document.createElement("article");
  card.className = "reading-card";

  const header = document.createElement("div");
  header.className = "reading-card-header";
  const meta = document.createElement("span");
  meta.className = "card-number";
  meta.textContent = `${readingSet.level}・${readingSet.type}`;
  const title = document.createElement("h2");
  if (showRuby) renderRubyText(title, readingSet.title, getReadingRubyTerms(readingSet), { enableLookup: true });
  else title.textContent = readingSet.title;
  header.append(meta, title);

  const passage = document.createElement("p");
  passage.className = "reading-passage";
  if (showRuby) renderRubyText(passage, readingSet.passage, getReadingRubyTerms(readingSet), { enableLookup: true });
  else passage.textContent = readingSet.passage;
  card.append(header, passage);
  readingSet.questions.forEach((question, questionIndex) => {
    const questionBlock = document.createElement("section");
    questionBlock.className = "reading-question-block";
    const feedback = document.createElement("div");
    feedback.className = "reading-feedback";
    const optionButtons = question.options.map((option, optionIndex) => {
      const button = document.createElement("button");
      button.className = "quiz-option reading-option";
      button.type = "button";
      button.dataset.optionIndex = String(optionIndex);
      if (showRuby) renderRubyText(button, option, getReadingRubyTerms(readingSet));
      else button.textContent = option;
      button.addEventListener("click", () => onAnswer?.(questionIndex, optionIndex, optionButtons, feedback));
      if (showFeedback || reveal) {
        applyReadingOptionFeedback(button, optionIndex, question, selectedAnswers[question.id], { reveal });
      }
      return button;
    });
    const selectedAnswer = selectedAnswers[question.id];
    if ((showFeedback && selectedAnswer !== undefined) || reveal) {
      const correctIndex = getReadingQuestionCorrectIndex(question);
      const correct = isReadingSelectedIndexCorrect(question, selectedAnswer);
      feedback.classList.add(correct ? "is-correct" : "is-wrong");
      feedback.innerHTML = `<strong>${correct ? "答對了！" : `答錯了，正確答案是：${question.options[correctIndex]}`}</strong><p class="reading-explanation">解析：${question.explanation}</p>`;
    }
    const options = document.createElement("div");
    options.className = "quiz-options reading-options";
    options.replaceChildren(...optionButtons);
    const prompt = document.createElement("p");
    prompt.className = "reading-question";
    prompt.append(`第 ${questionIndex + 1} 題：`);
    if (showRuby) {
      const questionText = document.createElement("span");
      renderRubyText(questionText, question.question, getReadingRubyTerms(readingSet));
      prompt.append(questionText);
    } else {
      prompt.append(question.question);
    }
    questionBlock.append(prompt, options, feedback);
    card.appendChild(questionBlock);
  });
  if (reveal) {
    card.appendChild(createReadingMeta(readingSet));
  }
  return card;
}

function showReadingPracticeQuestion() {
  if (japaneseReadingSets.length === 0) return renderReadingUnavailable();
  currentReadingSet = pickLeastSeenItem(japaneseReadingSets, JAPANESE_READING_SEEN_COUNTS_KEY, getReadingSeenKey);
  incrementSeenCount(JAPANESE_READING_SEEN_COUNTS_KEY, getReadingSeenKey(currentReadingSet));
  readingPracticeAnswers = {};
  const backToReadingMenu = createReadingBackMenuButton();
  const title = createReadingContentTitle("閱讀練習");
  const card = createReadingSetCard(currentReadingSet, { showFeedback: true, onAnswer: handleReadingPracticeAnswer, showRuby: true });
  const next = document.createElement("button");
  next.className = "answer-button";
  next.type = "button";
  next.textContent = "換一篇閱讀";
  next.addEventListener("click", showReadingPracticeQuestion);
  setReadingContentNodes(backToReadingMenu, title, card, next);
}

function handleReadingPracticeAnswer(questionIndex, selectedIndex, optionButtons, feedback) {
  if (!currentReadingSet) return;
  const question = currentReadingSet.questions[questionIndex];
  if (!question || readingPracticeAnswers[question.id] !== undefined) return;
  readingPracticeAnswers[question.id] = selectedIndex;
  const correctIndex = getReadingQuestionCorrectIndex(question);
  const correct = isReadingSelectedIndexCorrect(question, selectedIndex);
  feedback.classList.add(correct ? "is-correct" : "is-wrong");
  feedback.innerHTML = `<strong>${correct ? "答對了！" : `答錯了，正確答案是：${question.options[correctIndex]}`}</strong><p class="reading-explanation">解析：${question.explanation}</p>`;
  optionButtons.forEach((button, index) => {
    applyReadingOptionFeedback(button, index, question, selectedIndex);
  });
  if (Object.keys(readingPracticeAnswers).length === getReadingSetQuestionCount(currentReadingSet) && !feedback.closest(".reading-card").querySelector(".reading-details")) {
    feedback.closest(".reading-card").appendChild(createReadingMeta(currentReadingSet));
  }
}

function startReadingQuiz() {
  const pickedSets = [];
  let questionTotal = 0;
  while (questionTotal < READING_QUIZ_SIZE && pickedSets.length < japaneseReadingSets.length) {
    const remaining = READING_QUIZ_SIZE - questionTotal;
    const excludeKeys = new Set(pickedSets.map(getReadingSeenKey));
    const fittingSets = japaneseReadingSets.filter((set) => !excludeKeys.has(getReadingSeenKey(set)) && getReadingSetQuestionCount(set) <= remaining);
    const pool = fittingSets.length > 0 ? fittingSets : japaneseReadingSets.filter((set) => !excludeKeys.has(getReadingSeenKey(set)));
    const pickedSet = pickLeastSeenItem(pool, JAPANESE_READING_SEEN_COUNTS_KEY, getReadingSeenKey);
    if (!pickedSet) break;
    pickedSets.push(pickedSet);
    questionTotal += Math.min(getReadingSetQuestionCount(pickedSet), remaining);
  }
  incrementSeenCountsForItems(pickedSets, JAPANESE_READING_SEEN_COUNTS_KEY, getReadingSeenKey);
  readingQuizItems = pickedSets.flatMap((readingSet) => readingSet.questions.map((question) => ({ readingSetId: readingSet.id, question }))).slice(0, READING_QUIZ_SIZE);
  readingQuizSets = pickedSets.map((readingSet) => ({
    ...readingSet,
    questions: readingQuizItems.filter((item) => item.readingSetId === readingSet.id).map((item) => item.question),
  })).filter((readingSet) => readingSet.questions.length > 0);
  readingQuizAnswers = [];
  currentReadingQuizSetIndex = 0;
  renderReadingQuizQuestion();
}

function renderReadingQuizQuestion() {
  const readingSet = readingQuizSets[currentReadingQuizSetIndex];
  if (!readingSet) return renderReadingQuizResults();
  const answeredInPreviousSets = readingQuizSets.slice(0, currentReadingQuizSetIndex).reduce((sum, set) => sum + set.questions.length, 0);
  const backToReadingMenu = createReadingBackMenuButton();
  const title = createReadingContentTitle("閱讀測驗");
  const status = document.createElement("p");
  status.className = "set-status reading-quiz-status";
  status.textContent = `閱讀測驗 第 ${currentReadingQuizSetIndex + 1} 篇（${answeredInPreviousSets + 1}～${answeredInPreviousSets + readingSet.questions.length} / ${readingQuizItems.length} 題）`;
  const selectedAnswers = {};
  readingSet.questions.forEach((question, questionIndex) => {
    const answer = readingQuizAnswers[answeredInPreviousSets + questionIndex];
    if (answer !== undefined) selectedAnswers[question.id] = answer;
  });
  const card = createReadingSetCard(readingSet, { showFeedback: true, selectedAnswers, showRuby: false, onAnswer: (questionIndex, selectedIndex) => {
    if (readingQuizAnswers[answeredInPreviousSets + questionIndex] !== undefined) return;
    readingQuizAnswers[answeredInPreviousSets + questionIndex] = selectedIndex;
    const question = readingSet.questions[questionIndex];
    const correctIndex = getReadingQuestionCorrectIndex(question);
    if (!isReadingSelectedIndexCorrect(question, selectedIndex)) {
      recordJapaneseMistake({ module: "reading", questionType: "readingQuestion", itemId: question?.id, relatedId: readingSet?.id, userAnswer: question?.options?.[selectedIndex], correctAnswer: question?.options?.[correctIndex] });
    }
    renderReadingQuizQuestion();
  }});
  const setComplete = readingSet.questions.every((_question, index) => readingQuizAnswers[answeredInPreviousSets + index] !== undefined);
  const quizNodes = [backToReadingMenu, title, status, card];
  if (setComplete) {
    const next = document.createElement("button");
    next.className = "answer-button";
    next.type = "button";
    next.textContent = currentReadingQuizSetIndex + 1 >= readingQuizSets.length ? "查看測驗結果" : "下一篇閱讀";
    next.addEventListener("click", () => {
      currentReadingQuizSetIndex += 1;
      renderReadingQuizQuestion();
    });
    quizNodes.push(next);
  }
  setReadingContentNodes(...quizNodes);
}

function renderReadingQuizResults() {
  const correctCount = readingQuizItems.filter((item, i) => isReadingSelectedIndexCorrect(item.question, readingQuizAnswers[i])).length;
  const backToReadingMenu = createReadingBackMenuButton();
  const result = document.createElement("article");
  result.className = "reading-card reading-result-card";
  result.innerHTML = `<h2>閱讀測驗完成</h2><p class="reading-score">總分：${correctCount} / ${readingQuizItems.length}</p>`;
  const list = document.createElement("div");
  list.className = "reading-result-list";
  const groupedItems = readingQuizItems.reduce((groups, item, index) => {
    const readingSet = getReadingSetById(item.readingSetId);
    const group = groups.find((entry) => entry.readingSet.id === item.readingSetId);
    const answer = readingQuizAnswers[index];
    const resultItem = { question: item.question, answer, index };
    if (group) group.items.push(resultItem);
    else groups.push({ readingSet, items: [resultItem] });
    return groups;
  }, []);
  list.innerHTML = groupedItems.map(({ readingSet, items }) => `<section class="reading-result-item"><h3>${readingSet.title}</h3>${items.map(({ question, answer, index }) => {
    const correctIndex = getReadingQuestionCorrectIndex(question);
    return `<div class="reading-result-question"><p>第 ${index + 1} 題：${question.question}</p><p>你的答案：${question.options[answer] ?? "未作答"}</p><p>正確答案：${question.options[correctIndex]}</p><p>${isReadingSelectedIndexCorrect(question, answer) ? "答對" : "答錯"}</p><p>解析：${question.explanation}</p></div>`;
  }).join("")}</section>`).join("");
  const restart = document.createElement("button");
  restart.className = "answer-button";
  restart.type = "button";
  restart.textContent = "重新開始閱讀測驗";
  restart.addEventListener("click", startReadingQuiz);
  result.append(list, restart);
  setReadingContentNodes(backToReadingMenu, result);
}

function bindReadingModeButtons(readingViewElement = document.querySelector("#japaneseReadingPanel")) {
  if (!readingViewElement) return;

  japaneseReadingMenuView = readingViewElement.querySelector("#japaneseReadingMenuView");
  readingPracticeModeButton = readingViewElement.querySelector('[data-reading-mode="practice"]');
  readingQuizModeButton = readingViewElement.querySelector('[data-reading-mode="quiz"]');
  readingContent = readingViewElement.querySelector("#readingContent");

  if (readingViewElement.dataset.readingModeBound === "true") return;
  readingViewElement.dataset.readingModeBound = "true";
  readingViewElement.addEventListener("click", (event) => {
    const button = event.target.closest("[data-reading-mode]");
    if (!button || !readingViewElement.contains(button)) return;

    event.preventDefault();
    renderJapaneseReadingView(button.dataset.readingMode === "quiz" ? "quiz" : "practice");
  });
}

let readingPanelInitialized = false;
function initializeReadingPanel() {
  const readingViewElement = document.querySelector("#japaneseReadingPanel");
  bindReadingModeButtons(readingViewElement);
  readingPanelInitialized = true;

  renderJapaneseReadingView("menu");
}

window.bindReadingModeButtons = bindReadingModeButtons;

window.renderJapaneseReadingView = renderJapaneseReadingView;
window.initializeReadingPanel = initializeReadingPanel;

const JAPANESE_JLPT_LISTENING_SOURCE_BANK = "JAPANESE_LISTENING_QUESTIONS";
const JAPANESE_JLPT_LISTENING_SOURCE_VERSION = "18a2-listening-source-v1";
const JAPANESE_JLPT_LISTENING_ADAPTER_VERSION = "18a2-listening-adapter-v1";

function adaptJapaneseJlptListeningQuestion(question) {
  const requiredStrings = ["id", "level", "category", "japanese", "kana", "zh", "question"];
  if (!question || typeof question !== "object" || Array.isArray(question) ||
      requiredStrings.some((field) => typeof question[field] !== "string" || !question[field].trim()) ||
      !/^jl-(?:00[1-9]|0[1-9]\d|100)$/.test(question.id) ||
      !["N5", "N4"].includes(question.level) ||
      !Array.isArray(question.options) || question.options.length !== 4 ||
      question.options.some((option) => typeof option !== "string" || !option.trim()) ||
      !Number.isInteger(question.answerIndex) || question.answerIndex < 0 || question.answerIndex > 3 ||
      question.options[question.answerIndex] !== question.zh)
    throw new Error("JLPT listening source question contract invalid");

  const options = question.options.map((option) => option);
  return deepFreezeJapaneseJlptValue({
    id: `japanese-jlpt-listening:${question.id}`,
    sourceId: question.id,
    sourceBank: JAPANESE_JLPT_LISTENING_SOURCE_BANK,
    sourceVersion: JAPANESE_JLPT_LISTENING_SOURCE_VERSION,
    adapterVersion: JAPANESE_JLPT_LISTENING_ADAPTER_VERSION,
    level: question.level,
    section: "listening",
    questionType: "listeningMeaning",
    category: question.category,
    japanese: question.japanese,
    kana: question.kana,
    zh: question.zh,
    question: question.question,
    options,
    answerIndex: question.answerIndex,
    canonicalCorrectOption: question.zh,
  });
}

function createJapaneseJlptListeningCandidates(sourceQuestions) {
  if (!Array.isArray(sourceQuestions) || sourceQuestions.length !== 100)
    throw new Error("JLPT listening source inventory must contain exactly 100 questions");
  const expectedIds = new Set(Array.from({ length: 100 }, (_, index) =>
    `jl-${String(index + 1).padStart(3, "0")}`));
  const seenIds = new Set();
  const candidates = sourceQuestions.map((question) => {
    const candidate = adaptJapaneseJlptListeningQuestion(question);
    if (seenIds.has(candidate.sourceId)) throw new Error("JLPT listening source ID duplicated");
    seenIds.add(candidate.sourceId);
    return candidate;
  });
  if (seenIds.size !== expectedIds.size || [...expectedIds].some((id) => !seenIds.has(id)))
    throw new Error("JLPT listening source IDs must be exactly jl-001 through jl-100");
  const n5Count = candidates.filter((candidate) => candidate.level === "N5").length;
  const n4Count = candidates.filter((candidate) => candidate.level === "N4").length;
  if (n5Count !== 69 || n4Count !== 31)
    throw new Error("JLPT listening source inventory must contain N5=69 and N4=31");
  if (new Set(candidates.map((candidate) => candidate.id)).size !== candidates.length)
    throw new Error("JLPT listening candidate identity duplicated");
  return deepFreezeJapaneseJlptValue(candidates);
}

const JAPANESE_JLPT_LISTENING_SESSION_SIZE = 10;

function cancelJapaneseJlptListeningUtterance() {
  japaneseJlptListeningGeneration += 1;
  if (japaneseJlptListeningTimer !== null) window.clearTimeout(japaneseJlptListeningTimer);
  japaneseJlptListeningTimer = null;
  const ownsSubmittedUtterance = japaneseJlptListeningUtterance !== null && japaneseJlptListeningSubmitted;
  japaneseJlptListeningUtterance = null;
  japaneseJlptListeningSubmitted = false;
  if (ownsSubmittedUtterance && typeof window !== "undefined" && window.speechSynthesis) {
    try { window.speechSynthesis.cancel(); } catch (_error) {}
  }
}

function resetJapaneseJlptListeningPlayback() {
  cancelJapaneseJlptListeningUtterance();
  japaneseJlptListeningVoice = null;
  japaneseJlptListeningPlayedSourceIds = new Set();
}

function requestJapaneseJlptListeningPlayback(question, onStatus) {
  const reportStatus = typeof onStatus === "function" ? onStatus : () => {};
  if (!question || question.section !== "listening" ||
      japaneseJlptListeningPlayedSourceIds.has(question.sourceId)) return false;
  japaneseJlptListeningPlayedSourceIds.add(question.sourceId);
  const token = ++japaneseJlptListeningGeneration;
  let utterance;
  try {
    utterance = new window.SpeechSynthesisUtterance(question.japanese);
    utterance.lang = "ja-JP";
    utterance.voice = japaneseJlptListeningVoice;
    japaneseJlptListeningUtterance = utterance;
    japaneseJlptListeningSubmitted = false;
    const isCurrent = () => token === japaneseJlptListeningGeneration &&
      japaneseJlptListeningUtterance === utterance && japaneseJlptSession &&
      japaneseJlptSession.questionSnapshots[japaneseJlptSession.currentIndex] === question;
    utterance.onstart = () => { if (isCurrent()) reportStatus("playing"); };
    utterance.onend = () => { if (isCurrent()) { japaneseJlptListeningUtterance = null; japaneseJlptListeningSubmitted = false; reportStatus("ended"); } };
    utterance.onerror = () => { if (isCurrent()) { japaneseJlptListeningUtterance = null; japaneseJlptListeningSubmitted = false; reportStatus("error"); } };
    // User-requested listening preparation time; audio quality still needs device testing.
    reportStatus("preparing");
    japaneseJlptListeningTimer = window.setTimeout(() => {
      if (!isCurrent()) return;
      japaneseJlptListeningTimer = null;
      japaneseJlptListeningSubmitted = true;
      try { window.speechSynthesis.speak(utterance); }
      catch (_error) { if (isCurrent()) { japaneseJlptListeningUtterance = null; japaneseJlptListeningSubmitted = false; reportStatus("error"); } }
    }, 1000);
  } catch (_error) {
    if (japaneseJlptListeningUtterance === utterance) { japaneseJlptListeningUtterance = null; japaneseJlptListeningSubmitted = false; }
    reportStatus("error");
    return false;
  }
  return true;
}

function validateJapaneseJlptListeningCapability(provider) {
  const synthesis = provider && provider.speechSynthesis;
  const Utterance = provider && provider.SpeechSynthesisUtterance;
  if (!synthesis || typeof synthesis.getVoices !== "function" ||
      typeof synthesis.speak !== "function" || typeof synthesis.cancel !== "function" ||
      typeof Utterance !== "function")
    return Object.freeze({ ok: false, code: "speech-unavailable", message: "無法開始聽力測驗，請確認裝置語音功能後再試。" });
  let voices;
  try { voices = synthesis.getVoices(); } catch (_error) { voices = []; }
  const japaneseVoice = Array.isArray(voices)
    ? voices.find((voice) => voice && typeof voice.lang === "string" && /^ja(?:-|$)/i.test(voice.lang))
    : null;
  if (!japaneseVoice)
    return Object.freeze({ ok: false, code: "japanese-voice-unavailable", message: "無法開始聽力測驗，請確認裝置語音功能後再試。" });
  // SpeechSynthesisVoice is a browser-owned host object. Freeze only our wrapper.
  return Object.freeze({ ok: true, japaneseVoice });
}

function randomIndexJapaneseJlptListening(length, randomProvider) {
  const value = randomProvider();
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0 || value >= 1)
    throw new Error("JLPT listening random provider must return a number from 0 through less than 1");
  return Math.floor(value * length);
}

function shuffleJapaneseJlptListening(items, randomProvider) {
  const shuffled = items.slice();
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const target = randomIndexJapaneseJlptListening(index + 1, randomProvider);
    [shuffled[index], shuffled[target]] = [shuffled[target], shuffled[index]];
  }
  return shuffled;
}

function validateJapaneseJlptListeningCandidatePool(candidates, level) {
  if (!["N5", "N4"].includes(level)) throw new Error("JLPT listening level must be N5 or N4");
  if (!Array.isArray(candidates)) throw new Error("JLPT listening candidates missing");
  const expectedCount = level === "N5" ? 69 : 31;
  const identities = new Set();
  candidates.forEach((candidate) => {
    if (!candidate || !Object.isFrozen(candidate) || !Object.isFrozen(candidate.options) ||
        candidate.level !== level || !/^jl-(?:00[1-9]|0[1-9]\d|100)$/.test(candidate.sourceId) ||
        candidate.id !== `japanese-jlpt-listening:${candidate.sourceId}` ||
        candidate.sourceBank !== JAPANESE_JLPT_LISTENING_SOURCE_BANK ||
        candidate.sourceVersion !== JAPANESE_JLPT_LISTENING_SOURCE_VERSION ||
        candidate.adapterVersion !== JAPANESE_JLPT_LISTENING_ADAPTER_VERSION ||
        candidate.section !== "listening" || candidate.questionType !== "listeningMeaning" ||
        typeof candidate.japanese !== "string" || !candidate.japanese.trim() ||
        typeof candidate.canonicalCorrectOption !== "string" ||
        !Number.isInteger(candidate.answerIndex) || candidate.answerIndex < 0 || candidate.answerIndex > 3 ||
        !Array.isArray(candidate.options) || candidate.options.length !== 4 ||
        candidate.options.some((option) => typeof option !== "string" || !option.trim()) ||
        candidate.options[candidate.answerIndex] !== candidate.canonicalCorrectOption ||
        candidate.options.filter((option) => option === candidate.canonicalCorrectOption).length !== 1)
      throw new Error("JLPT listening candidate contract invalid");
    if (identities.has(candidate.sourceId)) throw new Error("JLPT listening candidate identity duplicated");
    identities.add(candidate.sourceId);
  });
  if (candidates.length !== expectedCount || candidates.length < JAPANESE_JLPT_LISTENING_SESSION_SIZE)
    throw new Error(`JLPT listening ${level} candidate inventory invalid`);
}

function buildJapaneseJlptListeningIsolatedSession(level, allCandidates, randomProvider = Math.random) {
  if (!["N5", "N4"].includes(level)) throw new Error("JLPT listening level must be N5 or N4");
  if (!Array.isArray(allCandidates) || !Object.isFrozen(allCandidates) || allCandidates.length !== 100)
    throw new Error("JLPT listening candidates missing or incomplete");
  const allIdentities = allCandidates.map((candidate) => candidate && candidate.sourceId);
  const expectedIdentities = new Set(Array.from({ length: 100 }, (_value, index) =>
    `jl-${String(index + 1).padStart(3, "0")}`));
  if (new Set(allIdentities).size !== allCandidates.length ||
      allIdentities.some((sourceId) => !expectedIdentities.has(sourceId)) ||
      [...expectedIdentities].some((sourceId) => !allIdentities.includes(sourceId)))
    throw new Error("JLPT listening candidate identities must be exactly jl-001 through jl-100");
  validateJapaneseJlptListeningCandidatePool(allCandidates.filter((candidate) => candidate && candidate.level === "N5"), "N5");
  validateJapaneseJlptListeningCandidatePool(allCandidates.filter((candidate) => candidate && candidate.level === "N4"), "N4");
  const levelCandidates = allCandidates.filter((candidate) => candidate && candidate.level === level);
  const selected = shuffleJapaneseJlptListening(levelCandidates, randomProvider).slice(0, JAPANESE_JLPT_LISTENING_SESSION_SIZE);
  const snapshot = deepFreezeJapaneseJlptValue(selected.map((candidate) => ({
    ...candidate, options: candidate.options.slice(),
  })));
  const extraPositions = shuffleJapaneseJlptListening([0, 1, 2, 3], randomProvider).slice(0, 2);
  const answerPositionInventory = [0, 1, 2, 3].flatMap((position) =>
    Array(extraPositions.includes(position) ? 3 : 2).fill(position));
  const answerPositions = shuffleJapaneseJlptListening(answerPositionInventory, randomProvider);
  const questions = snapshot.map((candidate, questionIndex) => {
    const correctCanonicalIndex = candidate.options.indexOf(candidate.canonicalCorrectOption);
    const distractorCanonicalIndexes = shuffleJapaneseJlptListening([0, 1, 2, 3].filter((index) => index !== correctCanonicalIndex), randomProvider);
    const answerIndex = answerPositions[questionIndex];
    const optionPermutation = [];
    let distractorIndex = 0;
    for (let position = 0; position < 4; position += 1)
      optionPermutation.push(position === answerIndex ? correctCanonicalIndex : distractorCanonicalIndexes[distractorIndex++]);
    return deepFreezeJapaneseJlptValue({
      id: candidate.id, sourceId: candidate.sourceId, sourceBank: candidate.sourceBank,
      sourceVersion: candidate.sourceVersion, adapterVersion: candidate.adapterVersion,
      level: candidate.level, section: candidate.section, questionType: candidate.questionType,
      category: candidate.category, japanese: candidate.japanese, question: candidate.question,
      options: optionPermutation.map((canonicalIndex) => candidate.options[canonicalIndex]),
      answerIndex, canonicalCorrectOption: candidate.canonicalCorrectOption,
      optionPermutation,
      canonicalOptionIdentities: candidate.options.map((_option, canonicalIndex) =>
        `${candidate.sourceId}:option:${canonicalIndex}`),
    });
  });
  return deepFreezeJapaneseJlptValue({ level, size: questions.length, snapshot, questions });
}

function createJapaneseJlptListeningPreAnswerViewModel(session, questionIndex, playbackRemaining) {
  const question = session && session.questions && session.questions[questionIndex];
  if (!question) return deepFreezeJapaneseJlptValue({ status: "unavailable" });
  return deepFreezeJapaneseJlptValue({
    status: "ready", level: session.level, questionNumber: questionIndex + 1,
    questionCount: session.questions.length, sourceId: question.sourceId,
    question: question.question, options: question.options.slice(),
    playbackRemaining: playbackRemaining ? 1 : 0,
  });
}

function createJapaneseJlptListeningIsolatedController(provider) {
  let generation = 0; let session = null; let questionIndex = 0;
  let playedSourceIds = new Set(); let activeUtterance = null; let japaneseVoice = null; let disposed = false;
  const cancelActive = () => {
    generation += 1;
    const ownsUtterance = activeUtterance !== null;
    activeUtterance = null;
    if (ownsUtterance) {
      try { provider.speechSynthesis.cancel(); } catch (_error) {}
    }
  };
  return {
    start(level, candidates, randomProvider = Math.random) {
      cancelActive(); disposed = false; session = null; playedSourceIds = new Set(); questionIndex = 0;
      const capability = validateJapaneseJlptListeningCapability(provider);
      japaneseVoice = capability.ok ? capability.japaneseVoice : null;
      if (!capability.ok) return capability;
      session = buildJapaneseJlptListeningIsolatedSession(level, candidates, randomProvider);
      return deepFreezeJapaneseJlptValue({ ok: true, level, questionCount: session.questions.length });
    },
    getViewModel() {
      if (disposed || !session) return deepFreezeJapaneseJlptValue({ status: "unavailable" });
      const sourceId = session.questions[questionIndex].sourceId;
      return createJapaneseJlptListeningPreAnswerViewModel(session, questionIndex, !playedSourceIds.has(sourceId));
    },
    requestPlayback() {
      if (disposed || !session) return false;
      const question = session.questions[questionIndex];
      if (playedSourceIds.has(question.sourceId)) return false;
      playedSourceIds.add(question.sourceId);
      const token = ++generation;
      let utterance;
      try {
        utterance = new provider.SpeechSynthesisUtterance(question.japanese);
        utterance.lang = "ja-JP";
        utterance.voice = japaneseVoice;
        activeUtterance = utterance;
        const isCurrent = () => !disposed && session && token === generation && activeUtterance === utterance &&
          session.questions[questionIndex].sourceId === question.sourceId;
        utterance.onstart = () => { if (isCurrent() && provider.onStatus) provider.onStatus("playing"); };
        utterance.onend = () => { if (isCurrent()) { activeUtterance = null; if (provider.onStatus) provider.onStatus("ended"); } };
        utterance.onerror = () => { if (isCurrent()) { activeUtterance = null; if (provider.onStatus) provider.onStatus("error"); } };
        provider.speechSynthesis.speak(utterance);
      } catch (_error) {
        if (activeUtterance === utterance) activeUtterance = null;
        return false;
      }
      return true;
    },
    moveTo(index) {
      if (!session || !Number.isInteger(index) || index < 0 || index >= session.questions.length) return false;
      cancelActive(); questionIndex = index; return true;
    },
    reset() { cancelActive(); session = null; japaneseVoice = null; playedSourceIds = new Set(); questionIndex = 0; },
    dispose() { cancelActive(); session = null; japaneseVoice = null; playedSourceIds = new Set(); disposed = true; },
  };
}

const JAPANESE_LISTENING_QUESTIONS = [
  {id:"jl-001",level:"N5",category:"日常",japanese:"今日は雨です。",kana:"きょうは あめです。",zh:"今天下雨。",question:"這句日文的意思是什麼？",options:["今天下雨。","明天放晴。","今天很熱。","昨天很冷。"],answerIndex:0},
  {id:"jl-002",level:"N5",category:"交通",japanese:"駅まで歩いて行きます。",kana:"えきまで あるいて いきます。",zh:"我走路去車站。",question:"這句日文的意思是什麼？",options:["我坐車去學校。","我走路去車站。","我在車站等朋友。","我騎腳踏車回家。"],answerIndex:1},
  {id:"jl-003",level:"N5",category:"餐廳",japanese:"水を一杯ください。",kana:"みずを いっぱい ください。",zh:"請給我一杯水。",question:"這句日文的意思是什麼？",options:["請給我一杯茶。","請給我菜單。","請給我一杯水。","請再說一次。"],answerIndex:2},
  {id:"jl-004",level:"N5",category:"學校",japanese:"明日は学校へ行きません。",kana:"あしたは がっこうへ いきません。",zh:"明天不去學校。",question:"這句日文的意思是什麼？",options:["今天要去學校。","昨天沒去公司。","明天要去圖書館。","明天不去學校。"],answerIndex:3},
  {id:"jl-005",level:"N5",category:"交通",japanese:"この電車は東京へ行きますか。",kana:"この でんしゃは とうきょうへ いきますか。",zh:"這班電車會去東京嗎？",question:"這句日文的意思是什麼？",options:["這班電車會去東京嗎？","這班巴士幾點來？","東京車站在哪裡？","我想買電車票。"],answerIndex:0},
  {id:"jl-006",level:"N5",category:"日常",japanese:"昨日、友だちと映画を見ました。",kana:"きのう、ともだちと えいがを みました。",zh:"昨天和朋友看了電影。",question:"這句日文的意思是什麼？",options:["今天和家人吃飯。","昨天和朋友看了電影。","明天想去看電影。","昨天在家讀書。"],answerIndex:1},
  {id:"jl-007",level:"N5",category:"日常",japanese:"すみません、トイレはどこですか。",kana:"すみません、トイレは どこですか。",zh:"不好意思，廁所在哪裡？",question:"這句日文的意思是什麼？",options:["不好意思，車站在哪裡？","請問現在幾點？","不好意思，廁所在哪裡？","請問這個多少錢？"],answerIndex:2},
  {id:"jl-008",level:"N4",category:"工作",japanese:"朝ごはんを食べてから、会社へ行きます。",kana:"あさごはんを たべてから、かいしゃへ いきます。",zh:"吃完早餐後去公司。",question:"這句日文的意思是什麼？",options:["下班後去吃晚餐。","沒吃早餐就去學校。","吃完午餐後回家。","吃完早餐後去公司。"],answerIndex:3},
  {id:"jl-009",level:"N5",category:"日常",japanese:"もう一度言ってください。",kana:"もういちど いってください。",zh:"請再說一次。",question:"這句日文的意思是什麼？",options:["請再說一次。","請慢慢寫。","請等一下。","請看這裡。"],answerIndex:0},
  {id:"jl-010",level:"N5",category:"時間",japanese:"バスは十時に来ます。",kana:"バスは じゅうじに きます。",zh:"公車十點會來。",question:"這句日文的意思是什麼？",options:["電車九點出發。","公車十點會來。","朋友十點回家。","學校八點開始。"],answerIndex:1},
  {id:"jl-011",level:"N5",category:"日常",japanese:"毎朝七時に起きます。",kana:"まいあさ しちじに おきます。",zh:"我每天早上七點起床。",question:"這句日文的意思是什麼？",options:["我每天晚上七點睡覺。","我今天早上八點出門。","我每天早上七點起床。","我昨天七點回家。"],answerIndex:2},
  {id:"jl-012",level:"N5",category:"家庭",japanese:"母は料理が上手です。",kana:"ははは りょうりが じょうずです。",zh:"媽媽很會做菜。",question:"這句日文的意思是什麼？",options:["爸爸正在買菜。","姐姐不喜歡做菜。","弟弟想吃晚餐。","媽媽很會做菜。"],answerIndex:3},
  {id:"jl-013",level:"N5",category:"學校",japanese:"図書館で本を読みます。",kana:"としょかんで ほんを よみます。",zh:"我在圖書館看書。",question:"這句日文的意思是什麼？",options:["我在圖書館看書。","我在教室寫字。","我在書店買書。","我在公園散步。"],answerIndex:0},
  {id:"jl-014",level:"N5",category:"日常",japanese:"今日はとても忙しいです。",kana:"きょうは とても いそがしいです。",zh:"今天非常忙。",question:"這句日文的意思是什麼？",options:["今天非常安靜。","今天非常忙。","明天很有空。","昨天很開心。"],answerIndex:1},
  {id:"jl-015",level:"N5",category:"日常",japanese:"犬と公園へ行きました。",kana:"いぬと こうえんへ いきました。",zh:"我和狗去了公園。",question:"這句日文的意思是什麼？",options:["我和貓在家。","我和朋友去了學校。","我和狗去了公園。","我在公園看見狗。"],answerIndex:2},
  {id:"jl-016",level:"N5",category:"交通",japanese:"次の駅で降ります。",kana:"つぎの えきで おります。",zh:"我在下一站下車。",question:"這句日文的意思是什麼？",options:["我在這站上車。","電車很快到站。","車站在前面。","我在下一站下車。"],answerIndex:3},
  {id:"jl-017",level:"N5",category:"交通",japanese:"自転車で学校へ行きます。",kana:"じてんしゃで がっこうへ いきます。",zh:"我騎腳踏車去學校。",question:"這句日文的意思是什麼？",options:["我騎腳踏車去學校。","我搭公車去公司。","我走路去車站。","我坐電車回家。"],answerIndex:0},
  {id:"jl-018",level:"N5",category:"交通",japanese:"切符を二枚買いました。",kana:"きっぷを にまい かいました。",zh:"我買了兩張票。",question:"這句日文的意思是什麼？",options:["我拿了一張地圖。","我買了兩張票。","我忘了車票。","我賣了兩本書。"],answerIndex:1},
  {id:"jl-019",level:"N5",category:"購物",japanese:"このかばんはいくらですか。",kana:"この かばんは いくらですか。",zh:"這個包包多少錢？",question:"這句日文的意思是什麼？",options:["這個包包在哪裡？","這雙鞋多少錢？","這個包包多少錢？","那個包包很重嗎？"],answerIndex:2},
  {id:"jl-020",level:"N5",category:"餐廳",japanese:"ラーメンを一つお願いします。",kana:"ラーメンを ひとつ おねがいします。",zh:"請給我一碗拉麵。",question:"這句日文的意思是什麼？",options:["請給我一杯咖啡。","請給我兩份壽司。","請把菜單給我。","請給我一碗拉麵。"],answerIndex:3},
  {id:"jl-021",level:"N5",category:"購物",japanese:"白いシャツを探しています。",kana:"しろい シャツを さがしています。",zh:"我正在找白色襯衫。",question:"這句日文的意思是什麼？",options:["我正在找白色襯衫。","我正在穿藍色外套。","我想買黑色鞋子。","我看見紅色帽子。"],answerIndex:0},
  {id:"jl-022",level:"N5",category:"餐廳",japanese:"ここで食べてもいいですか。",kana:"ここで たべても いいですか。",zh:"可以在這裡吃嗎？",question:"這句日文的意思是什麼？",options:["可以在這裡拍照嗎？","可以在這裡吃嗎？","要在那裡等嗎？","要一起吃飯嗎？"],answerIndex:1},
  {id:"jl-023",level:"N4",category:"天氣",japanese:"明日は暑くなるでしょう。",kana:"あしたは あつく なるでしょう。",zh:"明天可能會變熱。",question:"這句日文的意思是什麼？",options:["今天可能會下雪。","昨天變得很冷。","明天可能會變熱。","明天早上會下雨。"],answerIndex:2},
  {id:"jl-024",level:"N5",category:"時間",japanese:"今、何時ですか。",kana:"いま、なんじですか。",zh:"現在幾點？",question:"這句日文的意思是什麼？",options:["今天星期幾？","你幾點起床？","車站在哪裡？","現在幾點？"],answerIndex:3},
  {id:"jl-025",level:"N5",category:"天氣",japanese:"外は少し寒いです。",kana:"そとは すこし さむいです。",zh:"外面有點冷。",question:"這句日文的意思是什麼？",options:["外面有點冷。","房間裡很熱。","外面非常吵。","今天有點忙。"],answerIndex:0},
  {id:"jl-026",level:"N4",category:"日常",japanese:"宿題が終わったら、テレビを見ます。",kana:"しゅくだいが おわったら、テレビを みます。",zh:"作業做完後看電視。",question:"這句日文的意思是什麼？",options:["看完電視後做作業。","作業做完後看電視。","作業還沒做完。","我一邊看電視一邊寫信。"],answerIndex:1},
  {id:"jl-027",level:"N4",category:"工作",japanese:"会議は三時から始まります。",kana:"かいぎは さんじから はじまります。",zh:"會議從三點開始。",question:"這句日文的意思是什麼？",options:["會議在三點結束。","工作從九點開始。","會議從三點開始。","課程在三點取消。"],answerIndex:2},
  {id:"jl-028",level:"N4",category:"旅行",japanese:"ホテルを予約してあります。",kana:"ホテルを よやくして あります。",zh:"我已經訂好飯店了。",question:"這句日文的意思是什麼？",options:["我正在找飯店。","我取消了機票。","我想換房間。","我已經訂好飯店了。"],answerIndex:3},
  {id:"jl-029",level:"N4",category:"旅行",japanese:"道に迷ったので、地図を見ました。",kana:"みちに まよったので、ちずを みました。",zh:"因為迷路了，所以看了地圖。",question:"這句日文的意思是什麼？",options:["因為迷路了，所以看了地圖。","因為下雨了，所以回飯店。","因為很累，所以搭計程車。","因為地圖不見了，所以問路。"],answerIndex:0},
  {id:"jl-030",level:"N4",category:"工作",japanese:"仕事が終わってから、友だちに会います。",kana:"しごとが おわってから、ともだちに あいます。",zh:"工作結束後去見朋友。",question:"這句日文的意思是什麼？",options:["見完朋友後去工作。","工作結束後去見朋友。","工作開始前去買東西。","朋友下班後回家。"],answerIndex:1},
  {id:"jl-031",level:"N5",category:"日常生活",japanese:"朝、コーヒーを飲みます。",kana:"あさ、コーヒーを のみます。",zh:"早上喝咖啡。",question:"這句日文的意思是什麼？",options:["晚上喝茶。","中午吃麵包。","早上喝咖啡。","早上買牛奶。"],answerIndex:2},
  {id:"jl-032",level:"N5",category:"學校",japanese:"先生に質問しました。",kana:"せんせいに しつもんしました。",zh:"我問了老師問題。",question:"這句日文的意思是什麼？",options:["老師回答了朋友。","我在教室睡覺。","學生寫了名字。","我問了老師問題。"],answerIndex:3},
  {id:"jl-033",level:"N5",category:"交通",japanese:"バス停はあそこです。",kana:"バスていは あそこです。",zh:"公車站在那裡。",question:"這句日文的意思是什麼？",options:["公車站在那裡。","電車站在這裡。","計程車很貴。","公車已經走了。"],answerIndex:0},
  {id:"jl-034",level:"N5",category:"餐廳",japanese:"この店の料理はおいしいです。",kana:"この みせの りょうりは おいしいです。",zh:"這家店的料理很好吃。",question:"這句日文的意思是什麼？",options:["那家店離車站很遠。","這家店的料理很好吃。","這個房間非常安靜。","這道菜有一點辣。"],answerIndex:1},
  {id:"jl-035",level:"N5",category:"購物",japanese:"赤い靴を買いました。",kana:"あかい くつを かいました。",zh:"我買了紅色鞋子。",question:"這句日文的意思是什麼？",options:["我穿了白色襯衫。","我賣了黑色包包。","我買了紅色鞋子。","我正在找藍色帽子。"],answerIndex:2},
  {id:"jl-036",level:"N5",category:"時間",japanese:"授業は九時半に始まります。",kana:"じゅぎょうは くじはんに はじまります。",zh:"課九點半開始。",question:"這句日文的意思是什麼？",options:["課十點結束。","會議八點半開始。","學校今天休息。","課九點半開始。"],answerIndex:3},
  {id:"jl-037",level:"N5",category:"天氣",japanese:"今日は風が強いです。",kana:"きょうは かぜが つよいです。",zh:"今天風很大。",question:"這句日文的意思是什麼？",options:["今天風很大。","今天雨很小。","明天會很熱。","昨天雪很大。"],answerIndex:0},
  {id:"jl-038",level:"N5",category:"家庭",japanese:"弟は部屋にいます。",kana:"おとうとは へやに います。",zh:"弟弟在房間裡。",question:"這句日文的意思是什麼？",options:["姐姐在廚房裡。","弟弟在房間裡。","爸爸在公司。","媽媽去了車站。"],answerIndex:1},
  {id:"jl-039",level:"N5",category:"旅行",japanese:"写真をたくさん撮りました。",kana:"しゃしんを たくさん とりました。",zh:"拍了很多照片。",question:"這句日文的意思是什麼？",options:["買了很多禮物。","看了很多書。","拍了很多照片。","走了很長的路。"],answerIndex:2},
  {id:"jl-040",level:"N5",category:"工作",japanese:"今日は会社を休みます。",kana:"きょうは かいしゃを やすみます。",zh:"今天請假不上班。",question:"這句日文的意思是什麼？",options:["今天去公司開會。","明天開始工作。","昨天工作很忙。","今天請假不上班。"],answerIndex:3},
  {id:"jl-041",level:"N5",category:"醫院 / 藥局",japanese:"頭が痛いです。",kana:"あたまが いたいです。",zh:"我頭痛。",question:"這句日文的意思是什麼？",options:["我頭痛。","我肚子餓。","我很想睡。","我牙齒痛。"],answerIndex:0},
  {id:"jl-042",level:"N5",category:"便利商店",japanese:"お弁当を温めてください。",kana:"おべんとうを あたためてください。",zh:"請幫我加熱便當。",question:"這句日文的意思是什麼？",options:["請幫我影印文件。","請幫我加熱便當。","請給我一個袋子。","請找我零錢。"],answerIndex:1},
  {id:"jl-043",level:"N5",category:"電話 / 約定",japanese:"あとで電話します。",kana:"あとで でんわします。",zh:"我等一下打電話。",question:"這句日文的意思是什麼？",options:["我現在寫信。","我明天見朋友。","我等一下打電話。","我昨天收到電話。"],answerIndex:2},
  {id:"jl-044",level:"N5",category:"方向 / 地點",japanese:"銀行は郵便局の隣です。",kana:"ぎんこうは ゆうびんきょくの となりです。",zh:"銀行在郵局旁邊。",question:"這句日文的意思是什麼？",options:["郵局在車站前面。","銀行在學校後面。","醫院在公園裡。","銀行在郵局旁邊。"],answerIndex:3},
  {id:"jl-045",level:"N4",category:"請求 / 許可",japanese:"ここに座ってもいいですか。",kana:"ここに すわっても いいですか。",zh:"可以坐在這裡嗎？",question:"這句日文的意思是什麼？",options:["可以坐在這裡嗎？","可以站在那裡嗎？","請坐在教室裡。","不要坐在這裡。"],answerIndex:0},
  {id:"jl-046",level:"N4",category:"日常生活",japanese:"シャワーを浴びてから寝ます。",kana:"シャワーを あびてから ねます。",zh:"洗完澡後睡覺。",question:"這句日文的意思是什麼？",options:["睡醒後洗澡。","洗完澡後睡覺。","洗完衣服後出門。","吃完飯後讀書。"],answerIndex:1},
  {id:"jl-047",level:"N5",category:"學校",japanese:"ノートを忘れました。",kana:"ノートを わすれました。",zh:"我忘了帶筆記本。",question:"這句日文的意思是什麼？",options:["我買了新鉛筆。","我交了作業。","我忘了帶筆記本。","我借了字典。"],answerIndex:2},
  {id:"jl-048",level:"N5",category:"交通",japanese:"電車が少し遅れています。",kana:"でんしゃが すこし おくれています。",zh:"電車有點誤點。",question:"這句日文的意思是什麼？",options:["公車很快到了。","電車非常空。","車票有點貴。","電車有點誤點。"],answerIndex:3},
  {id:"jl-049",level:"N4",category:"餐廳",japanese:"辛い物は食べられません。",kana:"からい ものは たべられません。",zh:"我不能吃辣的東西。",question:"這句日文的意思是什麼？",options:["我不能吃辣的東西。","我想吃甜的東西。","我不喝冷的飲料。","我已經吃飽了。"],answerIndex:0},
  {id:"jl-050",level:"N5",category:"購物",japanese:"もう少し安い物はありますか。",kana:"もうすこし やすい ものは ありますか。",zh:"有再便宜一點的東西嗎？",question:"這句日文的意思是什麼？",options:["有再大一點的房間嗎？","有再便宜一點的東西嗎？","可以用信用卡嗎？","這個東西很貴嗎？"],answerIndex:1},
  {id:"jl-051",level:"N5",category:"時間",japanese:"日曜日に友だちと会います。",kana:"にちようびに ともだちと あいます。",zh:"星期日和朋友見面。",question:"這句日文的意思是什麼？",options:["星期六和家人吃飯。","星期一去學校。","星期日和朋友見面。","星期五看電影。"],answerIndex:2},
  {id:"jl-052",level:"N4",category:"天氣",japanese:"雨が降りそうです。",kana:"あめが ふりそうです。",zh:"看起來快要下雨了。",question:"這句日文的意思是什麼？",options:["雨已經停了。","天氣變得很冷。","明天應該會放晴。","看起來快要下雨了。"],answerIndex:3},
  {id:"jl-053",level:"N4",category:"家庭",japanese:"妹は歌を歌いながら歩きます。",kana:"いもうとは うたを うたいながら あるきます。",zh:"妹妹一邊唱歌一邊走路。",question:"這句日文的意思是什麼？",options:["妹妹一邊唱歌一邊走路。","姐姐一邊走路一邊看書。","妹妹唱完歌後回家。","弟弟一邊跑步一邊笑。"],answerIndex:0},
  {id:"jl-054",level:"N4",category:"旅行",japanese:"京都へ行ったことがあります。",kana:"きょうとへ いったことが あります。",zh:"我去過京都。",question:"這句日文的意思是什麼？",options:["我想去東京。","我去過京都。","我住在大阪。","我明天去奈良。"],answerIndex:1},
  {id:"jl-055",level:"N4",category:"工作",japanese:"明日までに資料を出さなければなりません。",kana:"あしたまでに しりょうを ださなければなりません。",zh:"必須在明天前交資料。",question:"這句日文的意思是什麼？",options:["明天之前不用開會。","今天要看完資料。","必須在明天前交資料。","資料已經交出去了。"],answerIndex:2},
  {id:"jl-056",level:"N5",category:"醫院 / 藥局",japanese:"この薬を飲んでください。",kana:"この くすりを のんでください。",zh:"請服用這個藥。",question:"這句日文的意思是什麼？",options:["請量一下體溫。","請在這裡等。","請買這個藥。","請服用這個藥。"],answerIndex:3},
  {id:"jl-057",level:"N5",category:"便利商店",japanese:"レシートをください。",kana:"レシートを ください。",zh:"請給我收據。",question:"這句日文的意思是什麼？",options:["請給我收據。","請給我筷子。","請給我袋子。","請給我水。"],answerIndex:0},
  {id:"jl-058",level:"N4",category:"電話 / 約定",japanese:"六時に駅で会いましょう。",kana:"ろくじに えきで あいましょう。",zh:"六點在車站見面吧。",question:"這句日文的意思是什麼？",options:["七點在學校上課吧。","六點在車站見面吧。","六點搭電車回家吧。","明天在公園散步吧。"],answerIndex:1},
  {id:"jl-059",level:"N5",category:"方向 / 地點",japanese:"まっすぐ行ってください。",kana:"まっすぐ いってください。",zh:"請直走。",question:"這句日文的意思是什麼？",options:["請右轉。","請等一下。","請直走。","請坐下。"],answerIndex:2},
  {id:"jl-060",level:"N4",category:"請求 / 許可",japanese:"窓を開けてもいいですか。",kana:"まどを あけても いいですか。",zh:"可以打開窗戶嗎？",question:"這句日文的意思是什麼？",options:["請關上門好嗎？","可以借這本書嗎？","請把窗戶擦乾淨。","可以打開窗戶嗎？"],answerIndex:3},
  {id:"jl-061",level:"N5",category:"日常生活",japanese:"朝ごはんにパンを食べます。",kana:"あさごはんに パンを たべます。",zh:"早餐吃麵包。",question:"這句日文的意思是什麼？",options:["早餐吃麵包。","午餐吃米飯。","晚餐喝湯。","早上買水果。"],answerIndex:0},
  {id:"jl-062",level:"N4",category:"日常生活",japanese:"部屋を掃除してから、出かけます。",kana:"へやを そうじしてから、でかけます。",zh:"打掃房間後出門。",question:"這句日文的意思是什麼？",options:["回家後打掃房間。","打掃房間後出門。","出門前洗衣服。","打掃教室後回家。"],answerIndex:1},
  {id:"jl-063",level:"N5",category:"學校",japanese:"教室に学生がいます。",kana:"きょうしつに がくせいが います。",zh:"教室裡有學生。",question:"這句日文的意思是什麼？",options:["圖書館裡有老師。","學生在操場跑步。","教室裡有學生。","教室裡沒有桌子。"],answerIndex:2},
  {id:"jl-064",level:"N4",category:"學校",japanese:"明日、漢字のテストがあると思います。",kana:"あした、かんじの テストが あると おもいます。",zh:"我想明天有漢字考試。",question:"這句日文的意思是什麼？",options:["我覺得今天沒有課。","明天要交日記。","昨天有數學考試。","我想明天有漢字考試。"],answerIndex:3},
  {id:"jl-065",level:"N5",category:"交通",japanese:"タクシーで空港へ行きます。",kana:"タクシーで くうこうへ いきます。",zh:"搭計程車去機場。",question:"這句日文的意思是什麼？",options:["搭計程車去機場。","搭公車去學校。","坐電車去公司。","走路去車站。"],answerIndex:0},
  {id:"jl-066",level:"N4",category:"交通",japanese:"電車よりバスのほうが安いです。",kana:"でんしゃより バスの ほうが やすいです。",zh:"公車比電車便宜。",question:"這句日文的意思是什麼？",options:["電車比公車快。","公車比電車便宜。","計程車比公車貴。","公車站比車站遠。"],answerIndex:1},
  {id:"jl-067",level:"N5",category:"餐廳",japanese:"メニューを見せてください。",kana:"メニューを みせてください。",zh:"請給我看菜單。",question:"這句日文的意思是什麼？",options:["請給我水。","請結帳。","請給我看菜單。","請幫我加熱。"],answerIndex:2},
  {id:"jl-068",level:"N4",category:"餐廳",japanese:"予約をしていないので、少し待ちます。",kana:"よやくを していないので、すこし まちます。",zh:"因為沒有預約，所以稍等一下。",question:"這句日文的意思是什麼？",options:["因為已經吃飽，所以回家。","因為菜很辣，所以喝水。","因為店很近，所以走路去。","因為沒有預約，所以稍等一下。"],answerIndex:3},
  {id:"jl-069",level:"N5",category:"購物",japanese:"この店でお土産を買います。",kana:"この みせで おみやげを かいます。",zh:"在這家店買伴手禮。",question:"這句日文的意思是什麼？",options:["在這家店買伴手禮。","在那家店吃晚餐。","在車站買票。","在書店看雜誌。"],answerIndex:0},
  {id:"jl-070",level:"N5",category:"購物",japanese:"カードで払ってもいいですか。",kana:"カードで はらっても いいですか。",zh:"可以用卡付款嗎？",question:"這句日文的意思是什麼？",options:["可以在這裡坐嗎？","可以用卡付款嗎？","要用現金付款嗎？","請給我收據。"],answerIndex:1},
  {id:"jl-071",level:"N5",category:"時間",japanese:"午後二時に来てください。",kana:"ごご にじに きてください。",zh:"請下午兩點來。",question:"這句日文的意思是什麼？",options:["請早上九點走。","我晚上七點回家。","請下午兩點來。","公車十點出發。"],answerIndex:2},
  {id:"jl-072",level:"N4",category:"時間",japanese:"宿題は今夜までにしなければなりません。",kana:"しゅくだいは こんやまでに しなければなりません。",zh:"作業必須在今晚以前做完。",question:"這句日文的意思是什麼？",options:["作業明天不用交。","今晚想看電視。","考試必須早上開始。","作業必須在今晚以前做完。"],answerIndex:3},
  {id:"jl-073",level:"N5",category:"天氣",japanese:"今日は雪が降っています。",kana:"きょうは ゆきが ふっています。",zh:"今天正在下雪。",question:"這句日文的意思是什麼？",options:["今天正在下雪。","明天會下雨。","今天風很大。","昨天很熱。"],answerIndex:0},
  {id:"jl-074",level:"N4",category:"天氣",japanese:"寒いので、コートを着ます。",kana:"さむいので、コートを きます。",zh:"因為很冷，所以穿外套。",question:"這句日文的意思是什麼？",options:["因為很熱，所以開窗。","因為很冷，所以穿外套。","因為下雨，所以帶傘。","因為風大，所以回家。"],answerIndex:1},
  {id:"jl-075",level:"N5",category:"家庭",japanese:"父は新聞を読んでいます。",kana:"ちちは しんぶんを よんでいます。",zh:"爸爸正在看報紙。",question:"這句日文的意思是什麼？",options:["媽媽正在做晚餐。","哥哥正在看電視。","爸爸正在看報紙。","妹妹正在寫作業。"],answerIndex:2},
  {id:"jl-076",level:"N5",category:"家庭",japanese:"家族で晩ごはんを食べました。",kana:"かぞくで ばんごはんを たべました。",zh:"和家人吃了晚餐。",question:"這句日文的意思是什麼？",options:["和朋友看了電影。","一個人去了公園。","和同事喝了咖啡。","和家人吃了晚餐。"],answerIndex:3},
  {id:"jl-077",level:"N5",category:"旅行",japanese:"駅で地図をもらいました。",kana:"えきで ちずを もらいました。",zh:"在車站拿了地圖。",question:"這句日文的意思是什麼？",options:["在車站拿了地圖。","在飯店買了票。","在機場等朋友。","在公園拍了照片。"],answerIndex:0},
  {id:"jl-078",level:"N4",category:"旅行",japanese:"来年、日本へ旅行する予定です。",kana:"らいねん、にほんへ りょこうする よていです。",zh:"明年預定去日本旅行。",question:"這句日文的意思是什麼？",options:["去年去了日本留學。","明年預定去日本旅行。","明天要去東京出差。","今年不打算旅行。"],answerIndex:1},
  {id:"jl-079",level:"N5",category:"工作",japanese:"机の上に書類があります。",kana:"つくえの うえに しょるいが あります。",zh:"桌上有文件。",question:"這句日文的意思是什麼？",options:["椅子下有包包。","書架上有雜誌。","桌上有文件。","門口有客人。"],answerIndex:2},
  {id:"jl-080",level:"N4",category:"工作",japanese:"今日は早く帰るつもりです。",kana:"きょうは はやく かえる つもりです。",zh:"今天打算早點回去。",question:"這句日文的意思是什麼？",options:["明天想早點上班。","今天必須加班。","昨天很晚才回家。","今天打算早點回去。"],answerIndex:3},
  {id:"jl-081",level:"N5",category:"醫院 / 藥局",japanese:"病院は駅の近くです。",kana:"びょういんは えきの ちかくです。",zh:"醫院在車站附近。",question:"這句日文的意思是什麼？",options:["醫院在車站附近。","藥局在學校旁邊。","車站在醫院後面。","銀行在公園附近。"],answerIndex:0},
  {id:"jl-082",level:"N4",category:"醫院 / 藥局",japanese:"熱があるので、薬局へ行きます。",kana:"ねつが あるので、やっきょくへ いきます。",zh:"因為發燒，所以去藥局。",question:"這句日文的意思是什麼？",options:["因為肚子餓，所以去餐廳。","因為發燒，所以去藥局。","因為頭痛，所以回學校。","因為很累，所以去銀行。"],answerIndex:1},
  {id:"jl-083",level:"N5",category:"便利商店",japanese:"コピーを一枚お願いします。",kana:"コピーを いちまい おねがいします。",zh:"請幫我影印一份。",question:"這句日文的意思是什麼？",options:["請給我一個便當。","請加熱一杯咖啡。","請幫我影印一份。","請找我一百日圓。"],answerIndex:2},
  {id:"jl-084",level:"N5",category:"便利商店",japanese:"袋は要りません。",kana:"ふくろは いりません。",zh:"我不需要袋子。",question:"這句日文的意思是什麼？",options:["我想要筷子。","請給我收據。","袋子在哪裡？","我不需要袋子。"],answerIndex:3},
  {id:"jl-085",level:"N5",category:"電話 / 約定",japanese:"明日の約束を忘れないでください。",kana:"あしたの やくそくを わすれないでください。",zh:"請不要忘記明天的約定。",question:"這句日文的意思是什麼？",options:["請不要忘記明天的約定。","請取消今天的約定。","請明天打電話給我。","請不要忘記帶傘。"],answerIndex:0},
  {id:"jl-086",level:"N4",category:"電話 / 約定",japanese:"用事があるので、約束の時間を変えたいです。",kana:"ようじが あるので、やくそくの じかんを かえたいです。",zh:"因為有事，想改約定時間。",question:"這句日文的意思是什麼？",options:["因為沒空，想取消旅行。","因為有事，想改約定時間。","因為遲到，想搭計程車。","因為很忙，想早點睡。"],answerIndex:1},
  {id:"jl-087",level:"N5",category:"方向 / 地點",japanese:"トイレは二階にあります。",kana:"トイレは にかいに あります。",zh:"廁所在二樓。",question:"這句日文的意思是什麼？",options:["教室在一樓。","電梯在右邊。","廁所在二樓。","出口在前面。"],answerIndex:2},
  {id:"jl-088",level:"N5",category:"方向 / 地點",japanese:"ここを右に曲がってください。",kana:"ここを みぎに まがってください。",zh:"請在這裡右轉。",question:"這句日文的意思是什麼？",options:["請在前面左轉。","請直走到車站。","請在那裡停車。","請在這裡右轉。"],answerIndex:3},
  {id:"jl-089",level:"N5",category:"請求 / 許可",japanese:"ペンを貸してください。",kana:"ペンを かしてください。",zh:"請借我筆。",question:"這句日文的意思是什麼？",options:["請借我筆。","請給我紙。","請寫名字。","請看黑板。"],answerIndex:0},
  {id:"jl-090",level:"N4",category:"請求 / 許可",japanese:"写真を撮ってもいいですか。",kana:"しゃしんを とっても いいですか。",zh:"可以拍照嗎？",question:"這句日文的意思是什麼？",options:["可以唱歌嗎？","可以拍照嗎？","請幫我拍照。","請不要拍照。"],answerIndex:1},
  {id:"jl-091",level:"N5",category:"郵局 / 銀行",japanese:"郵便局で切手を買います。",kana:"ゆうびんきょくで きってを かいます。",zh:"在郵局買郵票。",question:"這句日文的意思是什麼？",options:["在銀行換錢。","在便利商店買信封。","在郵局買郵票。","在車站買車票。"],answerIndex:2},
  {id:"jl-092",level:"N4",category:"郵局 / 銀行",japanese:"銀行でお金をおろすことができます。",kana:"ぎんこうで おかねを おろすことが できます。",zh:"可以在銀行提款。",question:"這句日文的意思是什麼？",options:["可以在郵局寄信。","可以在店裡刷卡。","可以在車站買票。","可以在銀行提款。"],answerIndex:3},
  {id:"jl-093",level:"N5",category:"圖書館",japanese:"静かに本を読んでください。",kana:"しずかに ほんを よんでください。",zh:"請安靜地看書。",question:"這句日文的意思是什麼？",options:["請安靜地看書。","請大聲說話。","請在教室寫字。","請把書買回家。"],answerIndex:0},
  {id:"jl-094",level:"N5",category:"圖書館",japanese:"この本は来週返します。",kana:"この ほんは らいしゅう かえします。",zh:"這本書下週歸還。",question:"這句日文的意思是什麼？",options:["那本書今天購買。","這本書下週歸還。","這本書昨天借出。","雜誌明天送到。"],answerIndex:1},
  {id:"jl-095",level:"N5",category:"飯店 / 住宿",japanese:"チェックインをお願いします。",kana:"チェックインを おねがいします。",zh:"我要辦理入住。",question:"這句日文的意思是什麼？",options:["我要辦理退房。","請打掃房間。","我要辦理入住。","請叫計程車。"],answerIndex:2},
  {id:"jl-096",level:"N4",category:"飯店 / 住宿",japanese:"部屋が寒いので、毛布をください。",kana:"へやが さむいので、もうふを ください。",zh:"因為房間很冷，請給我毛毯。",question:"這句日文的意思是什麼？",options:["因為房間很熱，請開窗。","因為房間很吵，想換房間。","因為床很大，請拍照。","因為房間很冷，請給我毛毯。"],answerIndex:3},
  {id:"jl-097",level:"N5",category:"休假 / 週末",japanese:"週末は家で休みます。",kana:"しゅうまつは いえで やすみます。",zh:"週末在家休息。",question:"這句日文的意思是什麼？",options:["週末在家休息。","平日去公司。","假日去學校。","晚上在外面吃飯。"],answerIndex:0},
  {id:"jl-098",level:"N4",category:"休假 / 週末",japanese:"日曜日は映画を見に行くつもりです。",kana:"にちようびは えいがを みに いく つもりです。",zh:"星期日打算去看電影。",question:"這句日文的意思是什麼？",options:["星期六預定去旅行。","星期日打算去看電影。","明天必須去上班。","週末想在家讀書。"],answerIndex:1},
  {id:"jl-099",level:"N5",category:"身體狀況",japanese:"今日は少し疲れています。",kana:"きょうは すこし つかれています。",zh:"今天有點累。",question:"這句日文的意思是什麼？",options:["今天很開心。","昨天有點冷。","今天有點累。","明天很忙。"],answerIndex:2},
  {id:"jl-100",level:"N4",category:"身體狀況",japanese:"早く寝たほうがいいです。",kana:"はやく ねた ほうが いいです。",zh:"最好早點睡。",question:"這句日文的意思是什麼？",options:["可以晚點起床。","必須早點出門。","想慢慢吃飯。","最好早點睡。"],answerIndex:3}
];

const LISTENING_QUIZ_SIZE = 10;

function createJapaneseListeningModeSpeechController(provider, { maxPlaysPerItem = null, unlockOnGesture = false, startTimeoutMs = 0, completionTimeoutMs = 0, voiceWaitTimeoutMs = 0 } = {}) {
  let generation = 0;
  let activeUtterance = null;
  let utteranceSubmitted = false;
  let preparationTimer = null;
  let startTimer = null;
  let completionTimer = null;
  let voiceDeadlineTimer = null;
  let voicePollTimer = null;
  let voiceChangeListener = null;
  let gestureUtterance = null;
  let gestureSubmitted = false;
  const clearStartTimer = () => {
    if (startTimer !== null) provider.clearTimeout(startTimer);
    startTimer = null;
  };
  const clearCompletionTimer = () => {
    if (completionTimer !== null) provider.clearTimeout(completionTimer);
    completionTimer = null;
  };
  const clearVoiceWait = () => {
    if (voiceDeadlineTimer !== null) provider.clearTimeout(voiceDeadlineTimer);
    if (voicePollTimer !== null) provider.clearTimeout(voicePollTimer);
    voiceDeadlineTimer = voicePollTimer = null;
    if (voiceChangeListener) provider.speechSynthesis.removeEventListener("voiceschanged", voiceChangeListener);
    voiceChangeListener = null;
  };
  let playedItemIds = new Set();
  const cancel = () => {
    generation += 1;
    if (preparationTimer !== null) provider.clearTimeout(preparationTimer);
    preparationTimer = null;
    clearStartTimer();
    clearCompletionTimer();
    clearVoiceWait();
    const ownsSubmittedUtterance = (activeUtterance !== null && utteranceSubmitted) || gestureSubmitted;
    activeUtterance = null;
    utteranceSubmitted = false;
    gestureUtterance = null;
    gestureSubmitted = false;
    if (ownsSubmittedUtterance) {
      try { provider.speechSynthesis.cancel(); } catch (_error) {}
    }
  };
  return {
    requestPlayback(itemId, text, onStatus) {
      if (maxPlaysPerItem === 1 && playedItemIds.has(itemId)) return false;
      if (activeUtterance !== null) return false;
      if (maxPlaysPerItem === 1) playedItemIds.add(itemId);
      const token = ++generation;
      let utterance;
      try {
        if (!provider || !provider.speechSynthesis || typeof provider.speechSynthesis.speak !== "function" ||
            typeof provider.SpeechSynthesisUtterance !== "function") {
          cancel();
          onStatus("error", "speech-unavailable");
          return false;
        }
        utterance = new provider.SpeechSynthesisUtterance(text);
        activeUtterance = utterance;
        utteranceSubmitted = false;
        const isCurrent = () => token === generation && activeUtterance === utterance;
        utterance.lang = "ja-JP"; utterance.rate = 0.86; utterance.pitch = 1; utterance.volume = 1;
        const findJapaneseVoice = () => {
          let voices;
          try { voices = provider.speechSynthesis.getVoices?.(); } catch (_error) { voices = []; }
          return Array.isArray(voices)
            ? voices.find((voice) => voice && /^ja(?:-|$)/i.test(voice.lang || "")) || null : null;
        };
        utterance.voice = findJapaneseVoice();
        utterance.onstart = () => {
          if (!isCurrent()) return;
          clearStartTimer();
          clearCompletionTimer();
          if (completionTimeoutMs > 0) {
            completionTimer = provider.setTimeout(() => {
              if (!isCurrent()) return;
              cancel();
              onStatus("timeout", "completion-timeout");
            }, completionTimeoutMs);
          }
          onStatus("playing");
        };
        utterance.onend = () => { if (isCurrent()) { clearStartTimer(); clearCompletionTimer(); activeUtterance = null; utteranceSubmitted = false; onStatus("ended"); } };
        utterance.onerror = (event) => { if (isCurrent()) { clearStartTimer(); clearCompletionTimer(); activeUtterance = null; utteranceSubmitted = false; onStatus("error", event?.error || "speech-error"); } };
        onStatus("preparing");
        if (unlockOnGesture) {
          // WebKit removes its iOS gesture restriction inside speak(), before queueing.
          // Keep this call on the click stack; do not speak the answer during preparation.
          // https://github.com/WebKit/WebKit/blob/main/Source/WebCore/Modules/speech/SpeechSynthesis.cpp
          const unlock = new provider.SpeechSynthesisUtterance("");
          unlock.lang = "ja-JP";
          unlock.voice = utterance.voice;
          unlock.volume = 0;
          gestureUtterance = unlock;
          gestureSubmitted = true;
          const releaseUnlock = () => {
            if (gestureUtterance === unlock) {
              gestureUtterance = null;
              gestureSubmitted = false;
            }
          };
          unlock.onend = releaseUnlock;
          unlock.onerror = releaseUnlock;
          provider.speechSynthesis.speak(unlock);
          // Retire an unfinished empty unlock on the gesture stack, BEFORE the
          // preparation delay. Native cancel completion can arrive asynchronously;
          // cancelling here gives it the existing 1s interval to drain. Never
          // cancel the unlock and submit the answer together in the delayed task.
          if (gestureSubmitted) {
            releaseUnlock();
            provider.speechSynthesis.cancel();
          }
        }
        const submitPreparedUtterance = () => {
          if (!isCurrent() || utteranceSubmitted) return;
          try {
            // General listening opts in: select from the CURRENT list, after the
            // full preparation interval, rather than keeping a null/stale voice.
            if (voiceWaitTimeoutMs > 0) {
              const voice = findJapaneseVoice();
              if (!voice) {
                if (voiceDeadlineTimer === null) {
                  onStatus("waiting-voice");
                  voiceDeadlineTimer = provider.setTimeout(() => {
                    if (!isCurrent() || voiceDeadlineTimer === null) return;
                    cancel();
                    onStatus("error", "japanese-voice-unavailable");
                  }, voiceWaitTimeoutMs);
                  const synthesis = provider.speechSynthesis;
                  if (typeof synthesis.addEventListener === "function" && typeof synthesis.removeEventListener === "function") {
                    voiceChangeListener = submitPreparedUtterance;
                    synthesis.addEventListener("voiceschanged", voiceChangeListener);
                  }
                  // Some engines never emit voiceschanged. Poll only while this
                  // request owns the wait; cancellation removes both paths.
                  const poll = () => {
                    if (!isCurrent() || voiceDeadlineTimer === null) return;
                    voicePollTimer = null;
                    submitPreparedUtterance();
                    if (isCurrent() && voiceDeadlineTimer !== null)
                      voicePollTimer = provider.setTimeout(poll, 100);
                  };
                  voicePollTimer = provider.setTimeout(poll, 100);
                }
                return;
              }
              utterance.voice = voice;
              clearVoiceWait();
            }
            if (startTimeoutMs > 0) {
              startTimer = provider.setTimeout(() => {
                if (!isCurrent() || startTimer === null) return;
                cancel();
                onStatus("timeout");
              }, startTimeoutMs);
            }
            utteranceSubmitted = true;
            provider.speechSynthesis.speak(utterance);
          } catch (_error) {
            if (isCurrent()) {
              if (unlockOnGesture || startTimeoutMs > 0) cancel();
              else { activeUtterance = null; utteranceSubmitted = false; }
              onStatus("error", "speech-error");
            }
          }
        };
        preparationTimer = provider.setTimeout(() => {
          if (!isCurrent()) return;
          preparationTimer = null;
          submitPreparedUtterance();
        }, 1000);
      } catch (_error) {
        cancel();
        onStatus("error");
        return false;
      }
      return true;
    },
    hasPlayback(itemId) { return maxPlaysPerItem !== 1 || !playedItemIds.has(itemId); },
    cancel,
    resetPlayback() { cancel(); playedItemIds = new Set(); },
  };
}

function getJapaneseListeningSpeechProvider() {
  return {
    isIOS: typeof navigator !== "undefined" && (/iPad|iPhone|iPod/.test(navigator.userAgent) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)),
    speechSynthesis: typeof window !== "undefined" ? window.speechSynthesis : null,
    SpeechSynthesisUtterance: typeof SpeechSynthesisUtterance === "function" ? SpeechSynthesisUtterance : null,
    setTimeout: (callback, delay) => window.setTimeout(callback, delay),
    clearTimeout: (timer) => window.clearTimeout(timer),
  };
}

function createJapaneseGeneralListeningSpeechController(provider, { maxPlaysPerItem = null } = {}) {
  return createJapaneseListeningModeSpeechController(provider, {
    maxPlaysPerItem,
    unlockOnGesture: provider.isIOS === true,
    startTimeoutMs: 5000,
    completionTimeoutMs: 60000,
    voiceWaitTimeoutMs: 5000,
  });
}

let japaneseListeningMenuView = document.querySelector("#japaneseListeningMenuView");
let japaneseListeningContent = document.querySelector("#japaneseListeningContent");
let japaneseListeningView = "menu";
let currentListeningIndex = 0;
let listeningPracticeItems = [];
let listeningQuizIndex = 0;
let listeningQuizCorrectCount = 0;
let listeningQuizAnswered = false;
let listeningQuizSelectedIndex = null;
let listeningQuizItems = [];
const listeningPracticeSpeechController = createJapaneseGeneralListeningSpeechController(getJapaneseListeningSpeechProvider());
const listeningQuizSpeechController = createJapaneseGeneralListeningSpeechController(getJapaneseListeningSpeechProvider(), { maxPlaysPerItem: 1 });

function normalizeJapaneseListeningView(view) {
  return ["menu", "practice", "quiz"].includes(view) ? view : "menu";
}

function cancelJapaneseListeningSpeech(mode = "all") {
  // Ownership is enforced by each controller; never call window.speechSynthesis.cancel() globally here.
  if (mode === "all" || mode === "practice") listeningPracticeSpeechController.cancel();
  if (mode === "all" || mode === "quiz") listeningQuizSpeechController.cancel();
}

function shuffleItems(items) {
  return [...items].sort(() => Math.random() - 0.5);
}

function createListeningQuizItems() {
  return shuffleItems(JAPANESE_LISTENING_QUESTIONS).slice(0, Math.min(LISTENING_QUIZ_SIZE, JAPANESE_LISTENING_QUESTIONS.length));
}

// Practice owns its shuffle; the legacy shuffleItems definitions serve other modes.
function createListeningPracticeItems(previousItemId = null, random = Math.random) {
  const items = [...JAPANESE_LISTENING_QUESTIONS];
  for (let index = items.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1));
    [items[index], items[swapIndex]] = [items[swapIndex], items[index]];
  }
  if (items.length > 1 && items[0].id === previousItemId) {
    const swapIndex = 1 + Math.floor(random() * (items.length - 1));
    [items[0], items[swapIndex]] = [items[swapIndex], items[0]];
  }
  return items;
}

function resetJapaneseListeningPractice() {
  listeningPracticeItems = [];
  currentListeningIndex = 0;
  listeningPracticeSpeechController.cancel();
}

function resetJapaneseListeningState() {
  japaneseListeningView = "menu";
  currentJapaneseView = "listeningMenu";
  resetJapaneseListeningPractice();
  listeningQuizIndex = 0;
  listeningQuizCorrectCount = 0;
  listeningQuizAnswered = false;
  listeningQuizSelectedIndex = null;
  listeningQuizItems = [];
  listeningQuizSpeechController.resetPlayback();
  cancelJapaneseListeningSpeech();
  if (japaneseListeningContent) {
    japaneseListeningContent.replaceChildren();
    japaneseListeningContent.hidden = true;
  }
}

function createListeningBackMenuButton() {
  const button = document.createElement("button");
  button.className = "secondary-button reading-back-menu-button listening-back-menu-button";
  button.type = "button";
  button.textContent = "返回聽力選單";
  button.addEventListener("click", () => {
    resetJapaneseListeningState();
    renderJapaneseListeningView("menu");
  });
  return button;
}

function setListeningContentNodes(...nodes) {
  cancelJapaneseListeningSpeech();
  if (!japaneseListeningContent) return;
  japaneseListeningContent.replaceChildren(...nodes);
  japaneseListeningContent.hidden = false;
}

function createListeningPlayButton(item, status, { onePlay = false } = {}) {
  const controller = onePlay ? listeningQuizSpeechController : listeningPracticeSpeechController;
  const button = document.createElement("button");
  button.className = "answer-button listening-play-button";
  button.type = "button";
  button.textContent = "播放音訊";
  button.disabled = !controller.hasPlayback(item.id);
  if (button.disabled) status.textContent = "本題播放額度已使用，無法再次播放。";
  button.addEventListener("click", () => {
    if (!controller.hasPlayback(item.id)) return;
    button.disabled = true;
    controller.requestPlayback(item.id, item.japanese, (state, errorCode) => {
      if (state === "preparing") status.textContent = "準備播放，請稍候…";
      else if (state === "waiting-voice") status.textContent = "正在等待日文語音載入，請稍候…";
      else if (state === "playing") status.textContent = "正在播放日文音訊…";
      else if (state === "ended") {
        button.disabled = onePlay;
        status.textContent = onePlay ? "播放完成，本題無法再次播放。" : "播放完成，可再次播放。";
      } else {
        button.disabled = onePlay;
        const message = state === "timeout" ? (errorCode === "completion-timeout" ? "語音播放未能完成。" : "語音未能開始播放。")
          : errorCode === "japanese-voice-unavailable" ? "尚未取得可用的日文語音，請稍後再試或檢查裝置日文語音設定。"
          : errorCode === "speech-unavailable" ? "此瀏覽器未提供語音合成功能。"
          : errorCode === "not-allowed" ? "瀏覽器未允許這次語音播放。"
          : ["voice-unavailable", "language-unavailable"].includes(errorCode) ? "裝置目前無法使用指定的日文語音。"
          : "日文語音播放失敗，請確認裝置音量與語音服務。";
        status.textContent = `${message}${onePlay ? "本題播放額度已使用，無法再次播放。" : "可再次點擊播放重試。"}`;
      }
    });
  });
  return button;
}

function renderJapaneseListeningMenu() {
  resetJapaneseListeningState();
  currentJapaneseView = "listeningMenu";
  if (japaneseListeningMenuView) japaneseListeningMenuView.hidden = false;
}

function renderJapaneseListeningPractice() {
  listeningQuizSpeechController.cancel();
  listeningQuizIndex = 0;
  listeningQuizCorrectCount = 0;
  listeningQuizAnswered = false;
  listeningQuizSelectedIndex = null;
  currentJapaneseView = "listeningPractice";
  if (currentListeningIndex >= listeningPracticeItems.length) {
    const previousItemId = listeningPracticeItems.at(-1)?.id;
    listeningPracticeItems = createListeningPracticeItems(previousItemId);
    currentListeningIndex = 0;
  }
  const item = listeningPracticeItems[currentListeningIndex];
  if (japaneseListeningMenuView) japaneseListeningMenuView.hidden = true;
  const status = Object.assign(document.createElement("p"), { className: "status-message", textContent: "請按播放音訊，可重複播放。" });
  const title = Object.assign(document.createElement("h3"), { className: "reading-content-title", textContent: "聽力練習" });
  const card = document.createElement("article");
  card.className = "reading-card listening-card";
  card.innerHTML = `<div class="reading-card-header"><span class="card-number">${item.level}・${item.category}</span><h2>題目卡片</h2></div><p class="listening-japanese">${item.japanese}</p><p class="reading-kana listening-kana">${item.kana}</p><p class="reading-translation listening-translation">${item.zh}</p>`;
  card.insertBefore(createListeningPlayButton(item, status), card.children[1]);
  card.appendChild(status);
  const next = Object.assign(document.createElement("button"), { className: "secondary-button", type: "button", textContent: "下一題 / 換一題" });
  next.addEventListener("click", () => { currentListeningIndex += 1; renderJapaneseListeningPractice(); });
  setListeningContentNodes(createListeningBackMenuButton(), title, card, next);
}

function startJapaneseListeningQuiz() {
  resetJapaneseListeningPractice();
  listeningQuizIndex = 0;
  listeningQuizCorrectCount = 0;
  listeningQuizAnswered = false;
  listeningQuizSelectedIndex = null;
  listeningQuizSpeechController.resetPlayback();
  listeningQuizItems = createListeningQuizItems();
  renderJapaneseListeningQuizQuestion();
}

function renderJapaneseListeningQuizQuestion() {
  currentJapaneseView = "listeningQuiz";
  const item = listeningQuizItems[listeningQuizIndex];
  if (!item) return renderJapaneseListeningQuizResults();
  if (japaneseListeningMenuView) japaneseListeningMenuView.hidden = true;
  const status = Object.assign(document.createElement("p"), { className: "status-message", textContent: "請先聽音訊，再選擇中文意思。" });
  const title = Object.assign(document.createElement("h3"), { className: "reading-content-title", textContent: "聽力測驗" });
  const progress = Object.assign(document.createElement("p"), { className: "set-status", textContent: `第 ${listeningQuizIndex + 1} 題 / ${listeningQuizItems.length} 題` });
  const card = document.createElement("article");
  card.className = "quiz-card listening-card";
  const prompt = document.createElement("div");
  prompt.className = "quiz-prompt";
  prompt.innerHTML = `<p class="quiz-prompt-label">${item.question}</p>`;
  const options = document.createElement("div");
  options.className = "quiz-options";
  const feedback = Object.assign(document.createElement("div"), { className: "quiz-feedback", textContent: "" });
  const detail = document.createElement("div");
  detail.className = "reading-details listening-answer-details";
  detail.hidden = !listeningQuizAnswered;
  detail.innerHTML = `<p>正確答案：${item.options[item.answerIndex]}</p><p>日文句子：${item.japanese}</p><p>假名：${item.kana}</p><p>中文意思：${item.zh}</p>`;
  item.options.forEach((option, index) => {
    const button = Object.assign(document.createElement("button"), { className: "quiz-option", type: "button", textContent: option, disabled: listeningQuizAnswered });
    if (listeningQuizAnswered) {
      button.classList.toggle("is-correct", index === item.answerIndex);
      button.classList.toggle("is-wrong", index === listeningQuizSelectedIndex && index !== item.answerIndex);
    }
    button.addEventListener("click", () => {
      listeningQuizAnswered = true;
      listeningQuizSelectedIndex = index;
      if (index === item.answerIndex) listeningQuizCorrectCount += 1;
      else recordJapaneseMistake({ module: "listening", questionType: "listeningMeaning", itemId: item?.id, relatedId: item?.id, userAnswer: item?.options?.[index], correctAnswer: item?.options?.[item.answerIndex] });
      renderJapaneseListeningQuizQuestion();
    });
    options.appendChild(button);
  });
  if (listeningQuizAnswered) feedback.textContent = listeningQuizSelectedIndex === item.answerIndex ? "答對了！" : "答錯了，請查看正確答案。";
  card.append(createListeningPlayButton(item, status, { onePlay: true }), status, prompt, options, feedback, detail);
  const nodes = [createListeningBackMenuButton(), title, progress, card];
  if (listeningQuizAnswered) {
    const next = Object.assign(document.createElement("button"), { className: "answer-button", type: "button", textContent: listeningQuizIndex + 1 >= listeningQuizItems.length ? "查看結果" : "下一題" });
    next.addEventListener("click", () => { listeningQuizIndex += 1; listeningQuizAnswered = false; listeningQuizSelectedIndex = null; renderJapaneseListeningQuizQuestion(); });
    nodes.push(next);
  }
  setListeningContentNodes(...nodes);
}

function renderJapaneseListeningQuizResults() {
  currentJapaneseView = "listeningQuiz";
  if (japaneseListeningMenuView) japaneseListeningMenuView.hidden = true;
  const total = listeningQuizItems.length;
  const accuracy = Math.round((listeningQuizCorrectCount / total) * 100);
  const result = document.createElement("section");
  result.className = "reading-card listening-result-card";
  result.innerHTML = `<h3>聽力測驗完成</h3><p>總答題數：${total}</p><p>答對題數：${listeningQuizCorrectCount}</p><p>正確率：${accuracy}%</p>`;
  const restart = Object.assign(document.createElement("button"), { className: "answer-button", type: "button", textContent: "重新開始測驗" });
  restart.addEventListener("click", startJapaneseListeningQuiz);
  result.appendChild(restart);
  setListeningContentNodes(createListeningBackMenuButton(), result);
}

function renderJapaneseListeningView(view = japaneseListeningView) {
  japaneseListeningView = normalizeJapaneseListeningView(view);
  if (japaneseListeningView === "practice") resetJapaneseListeningPractice();
  if (japaneseListeningView === "menu") return renderJapaneseListeningMenu();
  if (japaneseListeningView === "practice") return renderJapaneseListeningPractice();
  if (japaneseListeningView === "quiz") return startJapaneseListeningQuiz();
  return renderJapaneseListeningMenu();
}

function bindListeningModeButtons(listeningViewElement = document.querySelector("#japaneseListeningPanel")) {
  if (!listeningViewElement) return;
  japaneseListeningMenuView = listeningViewElement.querySelector("#japaneseListeningMenuView");
  japaneseListeningContent = listeningViewElement.querySelector("#japaneseListeningContent");
  listeningViewElement.querySelectorAll("[data-listening-mode]").forEach((button) => {
    if (button.dataset.listeningBound === "true") return;
    button.dataset.listeningBound = "true";
    button.addEventListener("click", () => renderJapaneseListeningView(button.dataset.listeningMode === "quiz" ? "quiz" : "practice"));
  });
}

function initializeListeningPanel() {
  bindListeningModeButtons();
  resetJapaneseListeningState();
  renderJapaneseListeningView("menu");
}

window.LISTENING_QUIZ_SIZE = LISTENING_QUIZ_SIZE;
window.initializeListeningPanel = initializeListeningPanel;
window.renderJapaneseListeningView = renderJapaneseListeningView;
window.resetJapaneseListeningState = resetJapaneseListeningState;
window.addEventListener?.("pagehide", () => cancelJapaneseListeningSpeech());
window.addEventListener?.("pageshow", (event) => {
  if (!event.persisted) return;
  // Rebuild controls after a bfcache return, keeping the question and quiz budget.
  if (currentJapaneseView === "listeningPractice") renderJapaneseListeningPractice();
  else if (currentJapaneseView === "listeningQuiz") renderJapaneseListeningQuizQuestion();
});
