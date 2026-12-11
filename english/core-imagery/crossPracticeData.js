(function(root){
  "use strict";
  // Newly authored contrast questions. All required lesson numbers must be in scope.
  const rows=[
    [[1,2],"Please turn ___ the light. It is too dark.","燈目前關著，請開啟。","on",["off","out"],"turn on 開啟；turn off 關閉。"],
    [[1,2],"The label peeled ___ the bottle.","標籤從瓶身剝落。","off",["on","in"],"off 表示離開接觸的表面。"],
    [[1,3,4],"The keys are ___ the drawer, not on top of it.","鑰匙在抽屜內部。","in",["on","at"],"in 內部；on 表面；at 位置點。"],
    [[1,3,4],"The meeting starts ___ 9:15.","會議九點十五分開始。","at",["in","on"],"at + 精確時間點。"],
    [[1,3,4],"The meeting is ___ December 12.","會議在十二月十二日。","on",["in","at"],"on + 特定日期。"],
    [[3,5],"The cat jumped ___ of the basket.","貓從籃子裡跳出來。","out",["in","on"],"out of 表示離開範圍。"],
    [[6,7],"The elevator is going from the first floor to the fifth.","電梯往較高樓層移動。","going up",["going down","going out"],"up 向上，down 向下。"],
    [[6,7],"The music is too loud. Please turn it ___.","請把音量調小。","down",["up","on"],"turn down 調低；turn up 調高。"],
    [[8,9],"The boat passed beneath the bridge.","船從橋下通過。","under the bridge",["over the bridge","on the bridge"],"under 在下方；over 在上方或越過。"],
    [[8,10],"The train entered one end of the tunnel and exited the other.","火車穿過隧道內部。","through the tunnel",["over the tunnel","under the tunnel"],"through 強調穿過內部。"],
    [[1,11],"She travels to school ___ bus.","她搭公車上學。","by",["on","at"],"by bus 表示交通方式。"],
    [[11,12],"The package must arrive no later than Friday.","包裹最晚星期五抵達。","by Friday",["for Friday","since Friday"],"by 表示截止；for 可表示目的或時間長度。"],
    [[11,12],"We waited ___ two hours.","我們等了兩小時。","for",["by","since"],"for + 一段時間。"],
    [[13,14,18],"I received a letter from my friend.","我收到朋友寄來的信。","got a letter",["gave a letter","took a letter away"],"get 取得；give 給予；take 帶走。"],
    [[14,22],"You are leaving here. Please ___ the umbrella with you.","離開此地，把傘帶走。","take",["bring back","put down"],"take 帶離這裡；bring 朝指定地點帶來。"],
    [[15,16],"I am at home. Please ___ here.","我在家，請你來我這裡。","come",["go away","run away"],"come 朝說話者所在處移動。"],
    [[15,16],"I am staying here. Please ___ to the station without me.","我留在這裡，你去車站。","go",["come here","stay"],"go 強調離開此處前往另一地。"],
    [[14,17],"The book is in your hand. ___ it on the desk.","把書放到桌面。","Put",["Take","Break"],"put 強調放置；take 強調拿走。"],
    [[17,25],"You want the alarm to ring at seven.","希望鬧鐘在七點響。","set the alarm for seven",["put the alarm away","take the alarm off the desk"],"set 可表示設定時間或狀態。"],
    [[18,21],"You may have this book permanently; you need not return it.","這本書送你，可以留下。","keep the book",["give the book back","put the book down"],"keep 保留；give back 歸還。"],
    [[19,26],"The child uses ingredients to create a cake.","孩子用材料做出蛋糕。","make a cake",["break a plate","take a cake away"],"make 做出結果；break 使物件破損或中斷。"],
    [[20,25],"The wheel moves around its own center.","輪子繞著中心旋轉。","turn the wheel",["set the table","keep the wheel still"],"turn 表示轉動；set 表示放定、設定。"],
    [[21,24],"Please continue working, without stopping.","請繼續工作，不要停止。","carry on working",["carry out the box","give up working"],"carry on 或 keep + V-ing 都可表示持續，這裡選 carry on。"],
    [[22,24],"The waiter is supporting a tray while walking.","服務生端著托盤走動，強調搬運過程。","carrying a tray",["bringing up a question","taking a break"],"carry 強調承載與移動。"],
    [[23,26],"The machine suddenly stopped functioning.","機器突然故障。","broke down",["ran smoothly","kept running"],"run 可表示運轉；break down 表示故障。"],
    [[18,22],"Please ___ this note to Mia; it is for her to keep.","請把紙條交給 Mia，讓她收下。","give",["take away","put away"],"give 強調交付給接收者。"]
  ];
  const data=rows.map(([requires,prompt,hint,answer,wrong,explanation],i)=>({id:"ci-cross-compare-"+String(i+1).padStart(2,"0"),requires,prompt,hint,answer,options:[answer,...wrong],explanation}));
  if(typeof module!=="undefined"&&module.exports)module.exports=data;else root.CoreImageryCrossData=data;
})(typeof window!=="undefined"?window:globalThis);
