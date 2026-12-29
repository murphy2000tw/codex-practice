# JP-06 日文動詞變化練習題庫與出題機制

基準：JP-05 已合併 main（f393ad4a740712cb229447f685210cd69c3f5c86）。僅新增純 JavaScript 出題與回合狀態模組、測試及文件。不改既有詞庫、活用引擎、HTML、UI、快取、學習紀錄及其他題庫。題庫在記憶體由 JP-04 字典與 JP-05 引擎即時推導，不重複儲存數千筆答案。

## 出題範圍

- 只使用 kind=base、JP-05 status=ready 且 eligible=true 的詞條及形式。
- 本輪支援 10 個變化形式：ます、ません、ました、ませんでした、ない、なかった、て、た、ば、たら。辭書形為題幹，不重複考原形；否定條件形及複合進階形式不在本批。
- 可能、被動、使役、使役被動、意向、命令、禁止、たい等 8 個須語境審核的形式未開放，不以機械變化當成確定答案；固定表達和待審詞同樣排除。
- 每個唯一 key 為 `v<JP04 canonical id>:<formId>`；不是用讀音或中文詞義去重。去重來源 ID 仍可溯源。
- 596 個基本形 × 10 形式＝5,960 組；選擇及輸入兩種模式共用同一組合池，並非 11,920 個不同題目。

|類別|不同動詞|組合|
|---|---:|---:|
|五段|310|3,100|
|一段|149|1,490|
|第三類（する／来る）|137|1,370|
|全部|596|5,960|

|程度|不同動詞|組合|
|---|---:|---:|
|N5|101|1,010|
|N4|445|4,450|
|補充|51|510|

出発する 同時保留原站 N4 和 N5 程度，因此分開加總是597，不重複後為596。程度沿用原站資料，不是官方 JLPT 考綱認證。

## 回合及篩選

- 依 `levels`、`groups`、`forms` 同時篩選（各欄內 OR、欄間 AND）；未指定等於全部，空陣列等於無符合，無效選項報錯，不偷偷擴大篩選。
- mode: choice（四選一，預設）或 input（自行輸入日文）。
- 預設每輪10題，可由之後的 UI 設定 count。Fisher–Yates 隨機不放回，同回合相同「動詞 ID＋形式」不重複；同一動詞可以考不同形式。題數不足則縮短，不循環補題；明示 requestedCount、availableCount、total、shortfall。空題池安全完成，accuracy 為 null。
- 四選一：正解加同一動詞的三個其他已核准基本形式，隨機排列。以 JP-05 所有已知異寫及假名排除相同答案／讀音的選項，生成不出三個不同干擾選項則不使用該題；現有 5,960 組全部可生成四個選項。
- 輸入：使用 JP-05 判分（認可日文正字、假名及已審核異寫／NFKC 等；不接受羅馬拼音、任意部分匹配）。空白不計分。選擇題用 choice ID 提交，不直接信任畫面文字。
- 提交後回傳正誤、正確字形、假名、可接受答案；提交前不提供正確標記，不能重複提交或跳過未答題，最後一題確認後 next 完成。
- 成績包含已答、正確、錯誤、正確率（0–1 或 null）及每題紀錄。不寫 localStorage 或伺服器；畫面與既有成績儲存整合留下一階段。

## API（供後續介面使用）

瀏覽器須先載入 `japaneseVerbConjugation.js` 再載入 `japaneseVerbPractice.js`，取得 `window.JapaneseVerbPractice`；Node 支援 CommonJS。模組本身不讀檔、DOM、網路或持久化。輸入為 JP-04 schemaVersion=1 字典物件；回合對選定詞條作快照。

```js
const P = require('../japaneseVerbPractice.js');
const dictionary = require('../japaneseVerbDictionary.json');

const filters = {
  levels: ['N5'], groups: ['godan'], forms: ['te', 'nai']
};
P.getPoolInfo(dictionary, filters); // 67 verbs, 134 pairs

const session = P.createSession(dictionary, {
  filters, mode: 'choice', count: 10
});
const state = session.getState();
// 若 status === 'question'，畫面顯示 question.word、kana、meanings、label、choices。
const result = session.submit(state.question.choices[0].id);
// result.accepted 為 true 時，state.feedback 顯示正誤及答案。
session.next();
session.getSummary(); // 包含已作答紀錄；無未答題的答案。
```

- `LEVELS, GROUPS, FORMS, MODES, DEFAULT_COUNT`：可用篩選選項與預設設定。
- `normalizeFilters(filters)`、`getPool(dictionary, filters)`（僅 ID 與篩選中繼資料）、`getPoolInfo`（動詞、組合及分類數）。
- `createSession(dictionary, {filters,mode,count,rng})`：rng 預設 Math.random，可注入 [0,1) 函數供測試。
- `getState()`：question／answered／complete，進度與目前題目；feedback 只在已答後回傳。
- `submit(answer)`：選擇 ID 或輸入文字；回傳 accepted、state、（未接受時）reason；無效提交不改分數。
- `next()`：只在答題後切換，回傳 advanced 與 state；最後一題切換至 complete。
- `getSummary()`：答過的紀錄，可用於結果畫面；回傳皆為防禦性複製。
- status=complete 後不可再作答；建立新 session 重練，不修改原回合。選擇題為一般學習用途，資料在客戶端，不是防作弊考試。

## 驗證與限制

`node scripts/check-jp-06-verb-practice.js`：
- 核對整個 5,960 組唯一池、三類／程度／多重篩選、空題池、題數不足、禁止進階形式、穩定 ID。
- 四選一完整 5,960 題回合：每題四個互異詞形／讀音及唯一正解，正確位置可遍及四項，依序交替錯／對驗證 2,980 正確、50%；不放回、重複提交、未答不得下一題、最後停止。
- 輸入完整 5,960 題回合：全假名答案正確，與選擇題同 seed 的題目順序一致，100%；另驗證異寫、錯讀及空白。
- 所有回合無詞庫突變，回傳狀態防禦性複製，Node 與無 DOM 瀏覽器 global 皆可載入。

原 JP-05、JP-04、JP-03 回歸腳本通過。這是程式與資料層測試，不是 11,920 題人工語言審核，未測 iPhone 實際 UI。下一階段才建立網站入口、篩選控制、作答畫面、成績及錯題紀錄的整合；尚未新增網頁或可操作介面。
