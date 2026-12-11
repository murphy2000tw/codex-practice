/* Original GEPT elementary grammar practice material. */
const ENGLISH_GRAMMAR_TOPICS = [
  {
    "id": "be",
    "title": "be 動詞",
    "rule": "主詞與 be 動詞配合：I am；he/she/it is；you/we/they are。否定在 be 後加 not，疑問將 be 移到主詞前。",
    "example": "She is my friend.｜她是我的朋友。",
    "questions": [
      {
        "id": "grammar-be-01",
        "question": "I ___ a student.",
        "answer": "am",
        "options": [
          "am",
          "is",
          "are",
          "be"
        ],
        "explanation": "I 搭配 am。"
      },
      {
        "id": "grammar-be-02",
        "question": "These books ___ new.",
        "answer": "are",
        "options": [
          "are",
          "am",
          "is",
          "be"
        ],
        "explanation": "複數 These books 搭配 are。"
      },
      {
        "id": "grammar-be-03",
        "question": "My brother ___ at home now.",
        "answer": "is",
        "options": [
          "is",
          "are",
          "am",
          "be"
        ],
        "explanation": "第三人稱單數用 is。"
      },
      {
        "id": "grammar-be-04",
        "question": "___ you ready?",
        "answer": "Are",
        "options": [
          "Are",
          "Is",
          "Am",
          "Be"
        ],
        "explanation": "you 用 are，疑問放在主詞前。"
      },
      {
        "id": "grammar-be-05",
        "question": "The weather ___ not cold today.",
        "answer": "is",
        "options": [
          "is",
          "are",
          "am",
          "be"
        ],
        "explanation": "weather 為單數不可數名詞。"
      },
      {
        "id": "grammar-be-06",
        "question": "___ she your teacher?",
        "answer": "Is",
        "options": [
          "Is",
          "Are",
          "Am",
          "Be"
        ],
        "explanation": "she 搭配 is。"
      }
    ]
  },
  {
    "id": "present",
    "title": "現在簡單式",
    "rule": "描述習慣或事實；第三人稱單數動詞多加 -s/-es。否定及疑問使用 do/does，之後接原形動詞。",
    "example": "He plays baseball every Sunday.｜他每週日打棒球。",
    "questions": [
      {
        "id": "grammar-present-01",
        "question": "Tom ___ to school every day.",
        "answer": "walks",
        "options": [
          "walks",
          "walk",
          "walking",
          "walked"
        ],
        "explanation": "Tom 是第三人稱單數。"
      },
      {
        "id": "grammar-present-02",
        "question": "My parents ___ coffee every morning.",
        "answer": "drink",
        "options": [
          "drink",
          "drinks",
          "drinking",
          "drank"
        ],
        "explanation": "複數主詞用原形。"
      },
      {
        "id": "grammar-present-03",
        "question": "Does Mia ___ English?",
        "answer": "like",
        "options": [
          "like",
          "likes",
          "liked",
          "liking"
        ],
        "explanation": "does 後用原形。"
      },
      {
        "id": "grammar-present-04",
        "question": "Ben doesn't ___ meat.",
        "answer": "eat",
        "options": [
          "eat",
          "eats",
          "ate",
          "eating"
        ],
        "explanation": "doesn't 後用原形。"
      },
      {
        "id": "grammar-present-05",
        "question": "The sun ___ in the east.",
        "answer": "rises",
        "options": [
          "rises",
          "rise",
          "rising",
          "rose"
        ],
        "explanation": "自然事實用現在簡單式。"
      },
      {
        "id": "grammar-present-06",
        "question": "___ your friends play tennis on Fridays?",
        "answer": "Do",
        "options": [
          "Do",
          "Does",
          "Is",
          "Are"
        ],
        "explanation": "複數主詞搭配 do。"
      }
    ]
  },
  {
    "id": "continuous",
    "title": "現在進行式",
    "rule": "am/is/are + V-ing 描述現在正在進行的動作。注意 make → making、run → running。",
    "example": "They are reading now.｜他們現在正在閱讀。",
    "questions": [
      {
        "id": "grammar-continuous-01",
        "question": "Look! The dog ___ in the park.",
        "answer": "is running",
        "options": [
          "is running",
          "runs yesterday",
          "are running",
          "run"
        ],
        "explanation": "Look! 提示正在發生，dog 搭配 is。"
      },
      {
        "id": "grammar-continuous-02",
        "question": "I am ___ dinner now.",
        "answer": "making",
        "options": [
          "making",
          "make",
          "made",
          "makes"
        ],
        "explanation": "現在進行式使用 making。"
      },
      {
        "id": "grammar-continuous-03",
        "question": "Listen! Someone ___ the piano.",
        "answer": "is playing",
        "options": [
          "is playing",
          "are playing",
          "play",
          "played yesterday"
        ],
        "explanation": "someone 為單數，現在進行式。"
      },
      {
        "id": "grammar-continuous-04",
        "question": "We ___ watching TV right now.",
        "answer": "are",
        "options": [
          "are",
          "is",
          "am",
          "be"
        ],
        "explanation": "we 搭配 are。"
      },
      {
        "id": "grammar-continuous-05",
        "question": "What ___ you doing?",
        "answer": "are",
        "options": [
          "are",
          "is",
          "am",
          "do"
        ],
        "explanation": "進行式疑問用 are。"
      },
      {
        "id": "grammar-continuous-06",
        "question": "The children are ___ in the pool.",
        "answer": "swimming",
        "options": [
          "swimming",
          "swim",
          "swims",
          "swam"
        ],
        "explanation": "swim 要雙寫 m 再加 ing。"
      }
    ]
  },
  {
    "id": "past",
    "title": "過去簡單式",
    "rule": "描述已發生的事：規則動詞加 -ed；不規則如 go→went、eat→ate。did/didn't 後用原形。",
    "example": "We went to the zoo yesterday.｜我們昨天去了動物園。",
    "questions": [
      {
        "id": "grammar-past-01",
        "question": "I ___ my homework last night.",
        "answer": "finished",
        "options": [
          "finished",
          "finish",
          "finishes",
          "finishing"
        ],
        "explanation": "last night 是過去時間。"
      },
      {
        "id": "grammar-past-02",
        "question": "She ___ to Taipei yesterday.",
        "answer": "went",
        "options": [
          "went",
          "go",
          "goes",
          "going"
        ],
        "explanation": "go 的過去式為 went。"
      },
      {
        "id": "grammar-past-03",
        "question": "Did you ___ breakfast this morning?",
        "answer": "eat",
        "options": [
          "eat",
          "ate",
          "eats",
          "eating"
        ],
        "explanation": "did 後用原形。"
      },
      {
        "id": "grammar-past-04",
        "question": "He didn't ___ his keys yesterday.",
        "answer": "find",
        "options": [
          "find",
          "found",
          "finds",
          "finding"
        ],
        "explanation": "didn't 後用原形。"
      },
      {
        "id": "grammar-past-05",
        "question": "We ___ happy at the party last week.",
        "answer": "were",
        "options": [
          "were",
          "are",
          "was",
          "is"
        ],
        "explanation": "we 的 be 過去式為 were。"
      },
      {
        "id": "grammar-past-06",
        "question": "My aunt ___ a cake for us last Sunday.",
        "answer": "made",
        "options": [
          "made",
          "make",
          "makes",
          "making"
        ],
        "explanation": "make 的過去式為 made。"
      }
    ]
  },
  {
    "id": "future",
    "title": "未來式",
    "rule": "will + 原形表示未來；be going to + 原形常表達計畫。否定可用 won't。",
    "example": "I will call you tomorrow.｜我明天會打電話給你。",
    "questions": [
      {
        "id": "grammar-future-01",
        "question": "I will ___ you tomorrow.",
        "answer": "visit",
        "options": [
          "visit",
          "visits",
          "visited",
          "visiting"
        ],
        "explanation": "will 後接原形。"
      },
      {
        "id": "grammar-future-02",
        "question": "They are going to ___ basketball after school.",
        "answer": "play",
        "options": [
          "play",
          "plays",
          "played",
          "playing"
        ],
        "explanation": "going to 後用原形。"
      },
      {
        "id": "grammar-future-03",
        "question": "She ___ going to study tonight.",
        "answer": "is",
        "options": [
          "is",
          "are",
          "am",
          "be"
        ],
        "explanation": "she 搭配 is。"
      },
      {
        "id": "grammar-future-04",
        "question": "___ you come to the party tomorrow?",
        "answer": "Will",
        "options": [
          "Will",
          "Did",
          "Was",
          "Were"
        ],
        "explanation": "詢問未來可用 Will。"
      },
      {
        "id": "grammar-future-05",
        "question": "We won't ___ late tomorrow.",
        "answer": "be",
        "options": [
          "be",
          "are",
          "was",
          "being"
        ],
        "explanation": "won't 後用原形。"
      },
      {
        "id": "grammar-future-06",
        "question": "I am going ___ buy a new bag.",
        "answer": "to",
        "options": [
          "to",
          "at",
          "on",
          "for"
        ],
        "explanation": "be going to + 原形。"
      }
    ]
  },
  {
    "id": "pronouns",
    "title": "人稱代名詞與所有格",
    "rule": "主格 I/he/they 作主詞；受格 me/him/them 作受詞；my/his/their 後接名詞，mine/his/theirs 可獨立使用。",
    "example": "This is my book. It is mine.｜這是我的書。它是我的。",
    "questions": [
      {
        "id": "grammar-pronouns-01",
        "question": "___ is my sister.",
        "answer": "She",
        "options": [
          "She",
          "Her",
          "Hers",
          "Him"
        ],
        "explanation": "主詞用主格 She。"
      },
      {
        "id": "grammar-pronouns-02",
        "question": "Please give the book to ___.",
        "answer": "me",
        "options": [
          "me",
          "I",
          "my",
          "mine"
        ],
        "explanation": "to 後用受格 me。"
      },
      {
        "id": "grammar-pronouns-03",
        "question": "This is ___ pencil. I bought it yesterday.",
        "answer": "my",
        "options": [
          "my",
          "me",
          "I",
          "mine"
        ],
        "explanation": "名詞 pencil 前用 my。"
      },
      {
        "id": "grammar-pronouns-04",
        "question": "That bag is ___. It belongs to him.",
        "answer": "his",
        "options": [
          "his",
          "him",
          "he",
          "their"
        ],
        "explanation": "獨立的所有格 his。"
      },
      {
        "id": "grammar-pronouns-05",
        "question": "I know those boys. I often play with ___.",
        "answer": "them",
        "options": [
          "them",
          "they",
          "their",
          "theirs"
        ],
        "explanation": "with 後用受格 them。"
      },
      {
        "id": "grammar-pronouns-06",
        "question": "This is our room. That room is ___.",
        "answer": "theirs",
        "options": [
          "theirs",
          "they",
          "them",
          "their"
        ],
        "explanation": "獨立所有格 theirs。"
      }
    ]
  },
  {
    "id": "nouns",
    "title": "名詞單複數與數量",
    "rule": "可數名詞有單複數；many/few 修飾可數複數，much/little 修飾不可數。some 可用於兩者。",
    "example": "There are three apples and some milk.｜有三顆蘋果和一些牛奶。",
    "questions": [
      {
        "id": "grammar-nouns-01",
        "question": "There are two ___ on the desk.",
        "answer": "books",
        "options": [
          "books",
          "book",
          "bookes",
          "booking"
        ],
        "explanation": "two 後接複數 books。"
      },
      {
        "id": "grammar-nouns-02",
        "question": "How ___ water do you need?",
        "answer": "much",
        "options": [
          "much",
          "many",
          "few",
          "several"
        ],
        "explanation": "water 不可數，使用 much。"
      },
      {
        "id": "grammar-nouns-03",
        "question": "How ___ students are in your class?",
        "answer": "many",
        "options": [
          "many",
          "much",
          "little",
          "any"
        ],
        "explanation": "students 為可數複數。"
      },
      {
        "id": "grammar-nouns-04",
        "question": "I have three ___.",
        "answer": "children",
        "options": [
          "children",
          "child",
          "childs",
          "childrens"
        ],
        "explanation": "child 不規則複數 children。"
      },
      {
        "id": "grammar-nouns-05",
        "question": "There is some ___ in the glass.",
        "answer": "juice",
        "options": [
          "juice",
          "oranges",
          "apples",
          "cups"
        ],
        "explanation": "juice 不可數，搭配 is。"
      },
      {
        "id": "grammar-nouns-06",
        "question": "We need a ___ of bread.",
        "answer": "piece",
        "options": [
          "piece",
          "many",
          "few",
          "little"
        ],
        "explanation": "a piece of bread 是一片麵包。"
      }
    ]
  },
  {
    "id": "articles",
    "title": "冠詞 a/an/the",
    "rule": "a/an 用於首次提到的單數可數名詞；an 接母音開頭的發音；the 表特定或已知對象。",
    "example": "I saw a dog. The dog was black.｜我看到一隻狗。那隻狗是黑色的。",
    "questions": [
      {
        "id": "grammar-articles-01",
        "question": "I have ___ umbrella.",
        "answer": "an",
        "options": [
          "an",
          "a",
          "many",
          "am"
        ],
        "explanation": "umbrella 以母音發音開頭。"
      },
      {
        "id": "grammar-articles-02",
        "question": "She is ___ doctor.",
        "answer": "a",
        "options": [
          "a",
          "an",
          "are",
          "some"
        ],
        "explanation": "doctor 為單數且子音發音開頭。"
      },
      {
        "id": "grammar-articles-03",
        "question": "I saw a cat. ___ cat was white.",
        "answer": "The",
        "options": [
          "The",
          "An",
          "Some",
          "Many"
        ],
        "explanation": "第二次提到同一隻貓用 the。"
      },
      {
        "id": "grammar-articles-04",
        "question": "He waited for ___ hour.",
        "answer": "an",
        "options": [
          "an",
          "a",
          "many",
          "some"
        ],
        "explanation": "hour 的 h 不發音。"
      },
      {
        "id": "grammar-articles-05",
        "question": "There is ___ university near here.",
        "answer": "a",
        "options": [
          "a",
          "an",
          "many",
          "some"
        ],
        "explanation": "university 開頭發音為 /j/ 子音。"
      },
      {
        "id": "grammar-articles-06",
        "question": "___ moon looks bright tonight.",
        "answer": "The",
        "options": [
          "The",
          "An",
          "Some",
          "Many"
        ],
        "explanation": "月亮為共同認知的特定對象。"
      }
    ]
  },
  {
    "id": "prepositions",
    "title": "時間與地點介系詞",
    "rule": "at 接時間點或地點；on 接日期、星期或表面；in 接月份、年份、範圍。under 表下方，between 表兩者之間。",
    "example": "Meet me at the station on Monday.｜星期一在車站見我。",
    "questions": [
      {
        "id": "grammar-prepositions-01",
        "question": "The class starts ___ eight.",
        "answer": "at",
        "options": [
          "at",
          "on",
          "in",
          "under"
        ],
        "explanation": "鐘點用 at。"
      },
      {
        "id": "grammar-prepositions-02",
        "question": "My birthday is ___ May.",
        "answer": "in",
        "options": [
          "in",
          "at",
          "on",
          "between"
        ],
        "explanation": "月份用 in。"
      },
      {
        "id": "grammar-prepositions-03",
        "question": "We have a test ___ Friday.",
        "answer": "on",
        "options": [
          "on",
          "in",
          "at",
          "under"
        ],
        "explanation": "星期用 on。"
      },
      {
        "id": "grammar-prepositions-04",
        "question": "The keys are ___ the table; look below it.",
        "answer": "under",
        "options": [
          "under",
          "on",
          "in front of",
          "above"
        ],
        "explanation": "below 提示在下方。"
      },
      {
        "id": "grammar-prepositions-05",
        "question": "The bank is ___ the library and the cafe.",
        "answer": "between",
        "options": [
          "between",
          "under",
          "inside",
          "above"
        ],
        "explanation": "兩者之間用 between。"
      },
      {
        "id": "grammar-prepositions-06",
        "question": "The picture hangs ___ the wall.",
        "answer": "on",
        "options": [
          "on",
          "in",
          "under",
          "between"
        ],
        "explanation": "掛在牆面上用 on。"
      }
    ]
  },
  {
    "id": "questions",
    "title": "疑問詞與問句",
    "rule": "who 問人、what 問事物、where 問地點、when 問時間、why 問原因、how 問方式或程度。",
    "example": "Where do you live?｜你住在哪裡？",
    "questions": [
      {
        "id": "grammar-questions-01",
        "question": "___ is your birthday? — In April.",
        "answer": "When",
        "options": [
          "When",
          "Where",
          "Who",
          "Why"
        ],
        "explanation": "In April 回答時間。"
      },
      {
        "id": "grammar-questions-02",
        "question": "___ is that man? — My uncle.",
        "answer": "Who",
        "options": [
          "Who",
          "When",
          "Why",
          "How"
        ],
        "explanation": "問人使用 who。"
      },
      {
        "id": "grammar-questions-03",
        "question": "___ do you go to school? — By bus.",
        "answer": "How",
        "options": [
          "How",
          "When",
          "Who",
          "Why"
        ],
        "explanation": "交通方式問 how。"
      },
      {
        "id": "grammar-questions-04",
        "question": "___ are you late? — Because I missed the bus.",
        "answer": "Why",
        "options": [
          "Why",
          "What",
          "Who",
          "Where"
        ],
        "explanation": "原因問 why。"
      },
      {
        "id": "grammar-questions-05",
        "question": "___ is your bag? — Under the chair.",
        "answer": "Where",
        "options": [
          "Where",
          "When",
          "Who",
          "Why"
        ],
        "explanation": "地點問 where。"
      },
      {
        "id": "grammar-questions-06",
        "question": "___ do you want to eat? — Noodles.",
        "answer": "What",
        "options": [
          "What",
          "Where",
          "When",
          "Who"
        ],
        "explanation": "想吃什麼用 what。"
      }
    ]
  },
  {
    "id": "modals",
    "title": "情態助動詞",
    "rule": "can 表能力或許可；should 表建議；must 表必要；may 表可能或許可。助動詞之後接原形動詞。",
    "example": "You should drink some water.｜你應該喝些水。",
    "questions": [
      {
        "id": "grammar-modals-01",
        "question": "She can ___ very well.",
        "answer": "swim",
        "options": [
          "swim",
          "swims",
          "swam",
          "swimming"
        ],
        "explanation": "can 後接原形。"
      },
      {
        "id": "grammar-modals-02",
        "question": "You ___ wear a seat belt in a car. It is required.",
        "answer": "must",
        "options": [
          "must",
          "might",
          "could",
          "may"
        ],
        "explanation": "required 表示必須。"
      },
      {
        "id": "grammar-modals-03",
        "question": "You look tired. You ___ take a rest.",
        "answer": "should",
        "options": [
          "should",
          "did",
          "are",
          "were"
        ],
        "explanation": "should 表示建議。"
      },
      {
        "id": "grammar-modals-04",
        "question": "___ I use your phone, please?",
        "answer": "May",
        "options": [
          "May",
          "Did",
          "Am",
          "Was"
        ],
        "explanation": "請求許可使用 May。"
      },
      {
        "id": "grammar-modals-05",
        "question": "You must not ___ in this room.",
        "answer": "smoke",
        "options": [
          "smoke",
          "smokes",
          "smoked",
          "smoking"
        ],
        "explanation": "must not 後接原形。"
      },
      {
        "id": "grammar-modals-06",
        "question": "He can't ___ the answer.",
        "answer": "remember",
        "options": [
          "remember",
          "remembers",
          "remembered",
          "remembering"
        ],
        "explanation": "can't 後接原形。"
      }
    ]
  },
  {
    "id": "comparison",
    "title": "比較級與最高級",
    "rule": "兩者比較：形容詞 -er 或 more + 形容詞 + than。最高級常用 the -est/the most。good→better→best。",
    "example": "This book is cheaper than that one.｜這本書比那本便宜。",
    "questions": [
      {
        "id": "grammar-comparison-01",
        "question": "Tom is ___ than Ben.",
        "answer": "taller",
        "options": [
          "taller",
          "tall",
          "tallest",
          "the tall"
        ],
        "explanation": "than 提示比較級 taller。"
      },
      {
        "id": "grammar-comparison-02",
        "question": "This test is ___ than the last one.",
        "answer": "easier",
        "options": [
          "easier",
          "easy",
          "easiest",
          "more easy"
        ],
        "explanation": "easy 比較級為 easier。"
      },
      {
        "id": "grammar-comparison-03",
        "question": "Today is the ___ day of the week.",
        "answer": "hottest",
        "options": [
          "hottest",
          "hotter",
          "hot",
          "more hot"
        ],
        "explanation": "the + 最高級 hottest。"
      },
      {
        "id": "grammar-comparison-04",
        "question": "My English is ___ than before.",
        "answer": "better",
        "options": [
          "better",
          "good",
          "best",
          "gooder"
        ],
        "explanation": "good 不規則比較級 better。"
      },
      {
        "id": "grammar-comparison-05",
        "question": "This bag is ___ expensive than that one.",
        "answer": "more",
        "options": [
          "more",
          "most",
          "much",
          "many"
        ],
        "explanation": "較長形容詞用 more。"
      },
      {
        "id": "grammar-comparison-06",
        "question": "Of the three, Mia is the ___ runner.",
        "answer": "fastest",
        "options": [
          "fastest",
          "faster",
          "fast",
          "more fast"
        ],
        "explanation": "三者中最快用最高級。"
      }
    ]
  },
  {
    "id": "conjunction",
    "title": "連接詞",
    "rule": "and 表並列；but 表轉折；or 表選擇；because 表原因；so 表結果；when 表時間。",
    "example": "It was raining, so we stayed home.｜下雨了，所以我們待在家。",
    "questions": [
      {
        "id": "grammar-conjunction-01",
        "question": "I was hungry, ___ I ate a sandwich.",
        "answer": "so",
        "options": [
          "so",
          "but",
          "or",
          "because"
        ],
        "explanation": "因果結果用 so。"
      },
      {
        "id": "grammar-conjunction-02",
        "question": "I like tea, ___ I don't like coffee.",
        "answer": "but",
        "options": [
          "but",
          "so",
          "because",
          "when"
        ],
        "explanation": "前後轉折用 but。"
      },
      {
        "id": "grammar-conjunction-03",
        "question": "Do you want milk ___ juice?",
        "answer": "or",
        "options": [
          "or",
          "because",
          "so",
          "when"
        ],
        "explanation": "選擇用 or。"
      },
      {
        "id": "grammar-conjunction-04",
        "question": "She stayed home ___ she was sick.",
        "answer": "because",
        "options": [
          "because",
          "or",
          "but",
          "so"
        ],
        "explanation": "後面說明原因用 because。"
      },
      {
        "id": "grammar-conjunction-05",
        "question": "I will call you ___ I arrive.",
        "answer": "when",
        "options": [
          "when",
          "but",
          "or",
          "so"
        ],
        "explanation": "抵達時用 when。"
      },
      {
        "id": "grammar-conjunction-06",
        "question": "I bought apples ___ oranges.",
        "answer": "and",
        "options": [
          "and",
          "because",
          "so",
          "when"
        ],
        "explanation": "並列兩種水果用 and。"
      }
    ]
  },
  {
    "id": "frequency",
    "title": "頻率副詞",
    "rule": "always、usually、often、sometimes、never 表頻率，通常放一般動詞前、be 動詞後。",
    "example": "She usually walks to school.｜她通常走路上學。",
    "questions": [
      {
        "id": "grammar-frequency-01",
        "question": "I ___ brush my teeth before bed. I do it every night.",
        "answer": "always",
        "options": [
          "always",
          "never",
          "rarely",
          "seldom"
        ],
        "explanation": "每晚都做用 always。"
      },
      {
        "id": "grammar-frequency-02",
        "question": "He is ___ late. He arrives on time every day.",
        "answer": "never",
        "options": [
          "never",
          "always",
          "usually",
          "often"
        ],
        "explanation": "每天準時表示從不遲到。"
      },
      {
        "id": "grammar-frequency-03",
        "question": "Which sentence is correct?",
        "answer": "She often reads books.",
        "options": [
          "She often reads books.",
          "She reads often books.",
          "Often she is reads books.",
          "She often reading books."
        ],
        "explanation": "一般動詞前放 often。"
      },
      {
        "id": "grammar-frequency-04",
        "question": "Which sentence is correct?",
        "answer": "He is usually at home.",
        "options": [
          "He is usually at home.",
          "He usually at home is.",
          "He usually be at home.",
          "He is home usually at."
        ],
        "explanation": "be 動詞後放通常副詞。"
      },
      {
        "id": "grammar-frequency-05",
        "question": "We go swimming twice a week. We go ___.",
        "answer": "often",
        "options": [
          "often",
          "never",
          "once a year",
          "every day"
        ],
        "explanation": "每週兩次表示經常。"
      },
      {
        "id": "grammar-frequency-06",
        "question": "I eat cake only on my birthday. I ___ eat it.",
        "answer": "rarely",
        "options": [
          "rarely",
          "always",
          "often",
          "usually"
        ],
        "explanation": "一年一次表示很少。"
      }
    ]
  },
  {
    "id": "imperative",
    "title": "祈使句與 There is/are",
    "rule": "祈使句用原形動詞，否定用 Don't + 原形。There is 接單數或不可數；There are 接複數。",
    "example": "Please sit down. There are two chairs.｜請坐下。有兩張椅子。",
    "questions": [
      {
        "id": "grammar-imperative-01",
        "question": "Please ___ your name here.",
        "answer": "write",
        "options": [
          "write",
          "writes",
          "wrote",
          "writing"
        ],
        "explanation": "祈使句以原形開始。"
      },
      {
        "id": "grammar-imperative-02",
        "question": "Don't ___ in the classroom.",
        "answer": "run",
        "options": [
          "run",
          "runs",
          "ran",
          "running"
        ],
        "explanation": "Don't 後接原形。"
      },
      {
        "id": "grammar-imperative-03",
        "question": "There ___ a cat under the bed.",
        "answer": "is",
        "options": [
          "is",
          "are",
          "am",
          "be"
        ],
        "explanation": "a cat 為單數。"
      },
      {
        "id": "grammar-imperative-04",
        "question": "There ___ four chairs in the room.",
        "answer": "are",
        "options": [
          "are",
          "is",
          "am",
          "be"
        ],
        "explanation": "four chairs 為複數。"
      },
      {
        "id": "grammar-imperative-05",
        "question": "___ there any milk in the fridge?",
        "answer": "Is",
        "options": [
          "Is",
          "Are",
          "Am",
          "Be"
        ],
        "explanation": "milk 不可數用 Is。"
      },
      {
        "id": "grammar-imperative-06",
        "question": "Please ___ the window. It's cold.",
        "answer": "close",
        "options": [
          "close",
          "closes",
          "closed",
          "closing"
        ],
        "explanation": "祈使句接原形 close。"
      }
    ]
  }
];
