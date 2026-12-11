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
  ["The shop is ___ on Mondays, so we can't buy anything.", "closed", "busy", "large", "new", "店家休息所以無法買東西。"],
  ["The train will ___ at six, so we must hurry.","leave","sleep","taste","paint","火車六點出發。"],
  ["The box is too heavy. Could you help me ___ it?","carry","spell","sing","hear","幫忙搬重箱子。"],
  ["The road is wet. Please drive ___.","slowly","loudly","happily","early","路面濕滑，請慢慢開車。"],
  ["You can ___ money at the bank.","save","bake","cook","brush","銀行可以存錢。"],
  ["Put on your ___ before you ride your bike.","helmet","slippers","tie","apron","騎車前戴安全帽。"],
  ["We need a ___ to find the way to the museum.","map","plate","brush","pillow","地圖可協助找路。"],
  ["Please ___ your homework before watching TV.","finish","lose","break","lend","看電視前完成作業。"],
  ["I don't understand this word. Let me check the ___.","dictionary","calendar","menu","ticket","字典可查單字。"],
  ["After the long walk, we were very ___. We drank two bottles of water.","thirsty","angry","busy","quiet","喝水表示口渴。"],
  ["The ___ will bring your food to the table.","waiter","pilot","farmer","driver","服務生端餐點。"],
  ["We have no more bread. Could you buy ___ on your way home?","some","many","every","few","bread 是不可數名詞，用 some。"],
  ["Please be ___ in the library. People are studying.","quiet","noisy","hungry","wet","圖書館要安靜。"],
  ["I will ___ you at the station when your train arrives.","meet","sell","wash","cut","到車站接人。"],
  ["There is a big ___ between these two pictures.","difference","lesson","weather","breakfast","兩張圖有差異。"],
  ["The museum is ___ today because it is a holiday.","closed","fresh","warm","fast","假日休館。"],
  ["My sister is good at math. She often ___ me with my homework.","helps","closes","wears","opens","help someone with homework。"],
  ["The children are ___ for the bus at the stop.","waiting","cooking","painting","swimming","在站牌等車。"],
  ["I can't see the board clearly. I need my ___.","glasses","tickets","socks","keys","眼鏡幫助看清楚。"],
  ["We should ___ the lights when we leave the room.","turn off","put on","look for","get up","離開時關燈。"],
  ["The ___ of this bag is too high. I will look for a cheaper one.","price","color","size","shape","價格高所以找便宜的。"]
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
  ]},
  {"title":"A School Concert","passage":"Our class will sing at the school concert next month. We practice (1) ___ Tuesday after school. Our teacher helps us with the difficult parts. Yesterday I forgot the words, so I asked a friend to (2) ___ me. We practiced together until I could remember (3) ___. I hope our parents will enjoy the (4) ___.","rows":[["every","under","between","among","每週二用 every Tuesday。"],["help","carry","leave","sell","請朋友幫忙。"],["them","itself","he","we","them 指歌詞。"],["show","ticket","weather","lunch","家長欣賞演出。"]]},
  {"title":"The New Bus Stop","passage":"A new bus stop opened near our house last week. Now I can get to school (1) ___ easily than before. I no longer need to walk fifteen minutes to the old stop. The first bus comes at seven, so I must (2) ___ home before then. I usually sit near the window and (3) ___ outside. When the bus arrives at school, I get (4) ___.","rows":[["more","most","much","many","more easily than 為比較級。"],["leave","keep","bring","stay","七點前離家。"],["look","cook","sleep","wash","look outside 是向外看。"],["off","under","in","along","get off 表示下車。"]]},
  {"title":"Making a Birthday Card","passage":"Today is my mother's birthday. I wanted to make something special (1) ___ her. First, I found some colored paper. Then I drew flowers and wrote a message (2) ___ the card. My brother helped me put it in an envelope. When Mom opened it, she smiled and said it was (3) ___. We were happy because she (4) ___ our gift.","rows":[["for","from","under","until","為媽媽做禮物用 for。"],["inside","above","between the","against","在卡片內寫訊息。"],["beautiful","empty","broken","late","媽媽微笑表示喜歡作品。"],["liked","forgot","lost","sold","她喜歡禮物。"]]},
  {"title":"A Visit to the Zoo","passage":"Last Sunday we went to the zoo. We arrived early because we wanted to see (1) ___ animals before lunch. First we watched the monkeys eating fruit. Next we visited the birds, (2) ___ the elephant area was still closed. We ate sandwiches at noon. After lunch, we went back to see the elephants. We took many photos and (3) ___ a small gift for our cousin. We left the zoo (4) ___ four o'clock.","rows":[["many","much","little","less","animals 為可數複數，用 many。"],["because","unless","during","until","大象區尚未開放是先去看鳥的原因。"],["bought","swam","read","slept","買小禮物。"],["at","in","on","from","明確時間點用 at。"]]}
];
