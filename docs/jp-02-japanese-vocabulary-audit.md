# JP-02 日文全站詞彙重新盤點

基準：main，`927093f2b3c8f114c8c376720682704770cda3f8`（PR #363 合併後）。本階段只有稽核，不修改正式資料或網站。
正式詞庫 3,396 筆，ID 不重複，動詞相關詞性 587 筆（動詞 563、名詞兼する動詞 24）。未把活用形式算成新單字。

## 實際盤點來源

|來源|檔案／資料陣列|項目數|題數|去重表面形式|精確字形／異寫對應詞庫 ID 數|
|---|---|---:|---:|---:|---:|
| grammar | `grammar.json` | 290 | 130 | 812 | 322 |
| reading | `japaneseReadingQuestions.js` | 105 | 150 | 1206 | 630 |
| listening | `script.js:JAPANESE_LISTENING_QUESTIONS` | 100 | 100 | 274 | 136 |
| sentence | `japaneseSentenceCompositionQuestions.json` | 60 | 60 | 274 | 121 |
| sho-sentence | `japanese/shoSenseiSentencePractice.json` | 56 | 56 | 99 | 57 |
| jlpt-auto | `japaneseJlptVocabularyAutoQuestions.json` | 72 | 72 | 486 | 196 |
| jlpt-semantic | `japaneseJlptVocabularySemanticQuestions.json` | 36 | 36 | 436 | 192 |
| jlpt-grammar | `japaneseJlptGrammarFormSelectionQuestions.json` | 24 | 24 | 180 | 61 |
| jlpt-legacy | `japaneseJlptVocabularyGrammarQuestions.json` | 40 | 40 | 117 | 36 |
| jlpt-reading-n5 | `japaneseJlptReadingN5Questions.json` | 8 | 12 | 154 | 17 |
| jlpt-reading-n4 | `japaneseJlptReadingQuestions.json` | 105 | 150 | 1176 | 624 |

JLPT 聽力與句子重組會使用一般聽力 100 題、一般句子重組 60 題的來源，故沒有再算一份。JLPT N4 閱讀為一般閱讀來源衍生題庫；亦掃描其實際題幹與選項以檢查衍生差異，但全站字形只去重計一次。舊 JLPT 詞彙文法題庫也保留盤點，不表示每筆皆為現行出題池。勝老師句子練習與測驗共用教材，計一次。假名表、英文頁、刪除的勝老師圖片單字舊入口、測試/編審 manifest、中文釋義/翻譯不是本次詞彙來源。

## 跨來源去重結果

- 2,284 個不同表面形式（不等於基本形或正式單字數）。
- 953 個既有正式詞庫 ID 可由精確字形或明列異寫對應；同形詞在語境中的詞義仍需確認。
- 餘下 1,309 個 review 列含讀音對應、活用可能、同音歧義、文法助詞與未匹配片段；不能視為要新增 1,309 筆。
- 285 個 unmatched 形式優先檢查；99 個單字元/斷詞片段另列；均未認定為漏詞。
- 下階段 JP-03 才確認詞義、讀音、詞性、基本形、同義異寫及是否新增。JP-04 才整理動詞分類。

|掃描分類|不同表面形式數|
|---|---:|
| grammar-element-or-homophone | 39 |
| grammar-element | 5 |
| reading | 258 |
| unmatched | 285 |
| exact | 952 |
| fragment-or-single-word-review | 99 |
| possible-inflection | 578 |
| ambiguous-possible-inflection | 35 |
| name | 16 |
| alias | 2 |
| ambiguous-reading | 9 |
| instruction-or-grammar-review | 6 |

例：`友だち` 可能只是 `友達` 的異寫；`くだ`、`てい` 常為分詞片段；`パスポート`、`閉店`、`開店`、`今夜`、`最も` 是優先核對詞庫是否確實缺漏的例子。不可將候選自動匯入。

## 產物及方法

- `scripts/audit-jp-02.js`：從目前清單中的資料來源白名單重新產出報告；Node.js 24.24.0 驗證。
- `docs/jp-02-vocabulary-summary.json`：各資料檔題量、狀態和去重統計。
- `docs/jp-02-vocabulary-review.tsv`：每個待審表面形式、分類、可能詞庫 ID、可能原形、次數、來源模組次數、最多三個題號與代表上下文。完整題句可沿來源 ID 回查。

以 Unicode NFKC、Intl.Segmenter 日文切詞、相鄰片段的詞庫字形/讀音/可能活用匹配建立候選。只讀白名單明確的日文內容，跳過完整中文教學說明；混合文字僅盡量擷取日文內容。優先檢查常見助詞同音衝突，保留人工 review。讀音對應、活用推測即使單一候選也不代表詞義正確；尤其五段/一段未分型時存在過度匹配。全假名重複轉寫不逐字重算，但全假名題幹及選項仍盤點。次數為資料欄位曝光計數，衍生題庫、選項或同一句不同欄仍可能重複，非獨立實際使用頻率。

Intl.Segmenter 不是完整形態分析器，可能誤切、混入日文教學術語、讀音同形或漏掉假名片段。既有 Batch 11/13B 盤點 1,498 個基本形與 84 個缺漏候選使用不同白名單和規則，不能與本次表面形式直接相減。JP-02 不宣稱精確基本形總量或最終新增量。沒有新增正式單字、改動 UI、發音、測驗或 PWA。

## 驗證

所有 12 個輸入檔案比對基準 Git blob SHA 完全一致；正式詞庫 ID 唯一。重複執行結果一致（相同 Node/ICU）。以 `node scripts/audit-jp-02.js` 在 repo 根目錄重新產出 summary 與 review 檔案；本批不需網站介面實機驗收，未進行瀏覽器測試。
