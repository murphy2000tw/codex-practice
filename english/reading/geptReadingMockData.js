// Original practice material; not copied from official examinations.
const GEPT_MOCK_VOCAB = [
  ["Please ___ the door before you leave.", "close", "draw", "wash", "carry", "離開前請關門。"],
  ["I need an ___ because it is raining.", "umbrella", "orange", "eraser", "album", "下雨需要雨傘。"],
  ["My sister is ___ today because she passed her test.", "happy", "empty", "round", "heavy", "通過測驗感到高興。"],
  ["We buy bread at the ___.", "bakery", "library", "station", "hospital", "麵包在麵包店購買。"],
  ["The bus is late. Let's ___ for it here.", "wait", "cook", "swim", "paint", "等公車用 wait。"],
  ["The soup is too ___. I need some cold water.", "hot", "short", "young", "quiet", "需要冷水表示湯太熱。"],
  ["Dad uses a ___ to cut the paper.", "pair of scissors", "spoon", "pencil", "plate", "剪紙用剪刀。"],
  ["The students are ___ to the teacher.", "listening", "drinking", "sleeping", "running", "listen to 表示聽。"],
  ["It's very dark here. Please turn on the ___.", "light", "radio", "fan", "oven", "光線不足時開燈。"],
  ["The movie begins at seven. Don't be ___.", "late", "clean", "bright", "strong", "不要遲到。"],
  ["Could you ___ me your phone number?", "tell", "wear", "break", "drink", "tell someone something 表示告知。"],
  ["My shoes are wet. I need a ___ pair.", "dry", "sweet", "loud", "slow", "wet 的相反是 dry。"],
  ["We visited the ___ to see old paintings.", "museum", "bank", "pool", "market", "博物館可以看到畫作。"],
  ["The cat is hiding ___ the table.", "under", "during", "until", "since", "under 表示在下方。"],
  ["Please speak more ___. I cannot hear you.", "loudly", "early", "sadly", "never", "聽不見時請說大聲些。"],
  ["My cup is empty. May I have ___ water?", "some", "many", "several", "few", "water 是不可數名詞，可用 some。"],
  ["I forgot my key, so I can't ___ the door.", "open", "fold", "climb", "borrow", "鑰匙用來開門。"],
  ["There are seven days in a ___.", "week", "year", "month", "season", "一週有七天。"],
  ["Mom will ___ dinner at six.", "prepare", "visit", "borrow", "catch", "prepare dinner 表示準備晚餐。"],
  ["The shop is ___ on Mondays, so we can't buy anything.", "closed", "busy", "large", "new", "店家休息所以無法買東西。"]
];
const GEPT_MOCK_CLOZE = [
  { title:"A Weekend Picnic", passage:"On Saturday, Lily and her brother went to the park. They brought sandwiches and fruit because they were going to have a (1) ___. The sun was shining, but it was not too (2) ___. After lunch, they played a game together. Before they left, they put their trash in a (3) ___. Lily was tired but (4) ___ to have spent the day with her brother.", rows:[
    ["picnic","lesson","test","meeting","帶食物去公園野餐。"],["hot","empty","late","short","描述天氣。"],["bin","desk","bed","cup","垃圾應放進垃圾桶。"],["glad","afraid","angry","sorry","享受與家人度過的一天。"]
  ]},
  { title:"At the Library", passage:"Ben wanted to read a book about animals. He went to the library (1) ___ school. A librarian showed him where the books were. Ben chose one and sat down to read. He had to be (2) ___ because other people were reading too. When the library closed, he borrowed the book and (3) ___ it home. He plans to return it (4) ___ Friday.", rows:[
    ["after","across","under","between","放學後用 after school。"],["quiet","hungry","wet","late","圖書館應安靜。"],["took","made","sold","lost","take it home 表示帶回家。"],["on","in","at","from","星期五使用 on。"]
  ]},
  { title:"A New Friend", passage:"Mia was new at school. At first she did not (1) ___ anyone in her class. A girl named Anna sat next to her and said hello. They found that they both liked basketball. At lunch, Anna asked Mia to (2) ___ with her. The two girls talked about their hobbies. Mia felt much (3) ___ after that. Now they often play basketball (4) ___ school ends.", rows:[
    ["know","draw","carry","wash","不認識班上的人。"],["eat","drive","sleep","sing","午餐時邀請一起吃飯。"],["better","colder","older","slower","交到朋友後心情更好。"],["after","inside","under","between","放學之後用 after。"]
  ]},
  { title:"The Train Trip", passage:"Jack and his mother planned to visit his aunt. They went to the train station early because they did not want to (1) ___ the train. Jack bought two tickets at the counter. While they waited, he checked the (2) ___ to find their train time. When the train arrived, they got (3) ___ and found their seats. An hour later, his aunt was waiting for (4) ___ at the station.", rows:[
    ["miss","make","wash","draw","miss the train 表示錯過火車。"],["timetable","menu","dictionary","calendar","時刻表有班次時間。"],["on","under","behind","between","get on 表示搭乘。"],["them","us","himself","herself","指 Jack 與母親兩人。"]
  ]}
];
