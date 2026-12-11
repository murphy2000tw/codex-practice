/* EN-07B: original, reusable vector artwork. Each scene is composed from
   explicitly placed, hand-drawn pictograms and directional annotations.
   No remote images, emoji fonts, or external graphics libraries. */
(function (root) {
  "use strict";
  const P = { ink:"#30445b", blue:"#76b5e4", navy:"#3e82ae", coral:"#ee9d77", orange:"#da793b", green:"#75bd9b", mint:"#d3eddf", yellow:"#f8d577", pale:"#edf5fa", gray:"#a6b7c6", purple:"#b2a1d8", paper:"#fffdf6", dark:"#6d8293", red:"#d95d5d" };
  const {ink,blue,navy,coral,orange,green,mint,yellow,pale,gray,purple,paper,dark,red}=P;
  const R=(x,y,w,h,f=paper,r=4)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}"/>`;
  const C=(x,y,r,f=paper)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`;
  const L=(x,y,X,Y)=>`<path d="M${x} ${y} L${X} ${Y}" fill="none"/>`;
  const A=(d,f="none")=>`<path d="${d}" fill="${f}"/>`;
  const E=(x,y,rx,ry,f)=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${f}"/>`;
  const dots=(xs,y)=>xs.map(x=>C(x,y,2,ink)).join("");
  const person=(shirt=blue,pose="stand")=>{
    const head=C(50,23,14,coral)+A("M36 22 Q37 5 51 7 Q64 8 65 21 Q52 12 42 20Z",ink)+dots([46,55],23)+A("M46 29 Q50 32 54 29");
    const top=A("M36 39 Q50 33 64 39 L69 66 L31 66Z",shirt);
    if(pose==="run")return head+top+A("M37 44 L18 57 L31 70 M62 45 L79 33 M44 66 L32 82 L14 83 M58 66 L75 77 L83 94")+L(9,84,20,84)+L(80,94,92,94);
    if(pose==="walk")return head+top+A("M37 44 L25 62 M63 44 L76 55 M44 66 L29 91 M57 66 L74 91")+L(21,92,34,92)+L(72,92,83,92);
    if(pose==="sit")return head+top+A("M35 46 L23 60 M64 44 L83 54 M42 65 L75 69 L75 87 M58 65 L88 70 L88 86")+L(72,88,83,88)+L(86,88,95,88);
    if(pose==="reach")return head+top+A("M36 45 L20 24 M64 45 L81 25 M44 66 L40 92 M57 66 L62 92")+L(34,93,43,93)+L(60,93,70,93);
    if(pose==="carry")return head+top+A("M36 47 L28 62 L41 67 M64 47 L75 62 L59 67 M44 66 L32 92 M58 66 L68 92")+L(24,93,35,93)+L(66,93,78,93);
    return head+top+A("M35 43 L25 61 M65 43 L75 61 M44 66 L40 92 M57 66 L62 92")+L(34,93,43,93)+L(60,93,70,93);
  };
  const house=(fill=blue,windows=true)=>A("M12 44 L50 10 L88 44Z",coral)+R(20,43,60,48,fill)+R(43,62,15,29,paper,2)+(windows?R(25,52,12,12,pale)+R(64,52,12,12,pale):"");
  const building=(fill,sign)=>R(9,23,82,69,fill,3)+R(5,17,90,15,paper)+R(42,68,16,24,paper)+[15,33,63,81].map(x=>R(x-6,44,12,14,pale,1)).join("")+sign;
  const vehicle=(fill,kind="car")=>kind==="bus"?R(5,26,90,49,fill,8)+R(12,32,67,22,pale)+L(32,32,32,54)+L(53,32,53,54)+R(79,40,11,29,pale)+C(24,77,10,dark)+C(77,77,10,dark):A("M7 59 L16 46 L30 26 H68 L83 47 L94 55 V73 H7Z",fill)+A("M29 32 H65 L76 48 H21Z",pale)+L(49,32,49,48)+C(26,73,10,dark)+C(76,73,10,dark);
  const book=(f=blue)=>R(23,10,55,80,f,4)+R(30,16,48,71,paper,3)+R(21,10,8,80,f)+L(39,32,66,32)+L(39,43,65,43);
  const clock=(h=12,m=0)=>{const a=(h%12)*Math.PI/6+m*Math.PI/360,b=m*Math.PI/30;return C(50,50,40,paper)+C(50,50,3,ink)+L(50,50,50+Math.sin(a)*21,50-Math.cos(a)*21)+L(50,50,50+Math.sin(b)*29,50-Math.cos(b)*29)+[0,1,2,3].map(i=>{const z=i*Math.PI/2;return L(50+Math.sin(z)*32,50-Math.cos(z)*32,50+Math.sin(z)*37,50-Math.cos(z)*37)}).join("")};
  const arrowIcon=A("M13 44 H66 V24 L91 50 L66 76 V56 H13Z",orange);
  const heart=A("M50 85 C38 70 9 53 10 32 C12 11 39 10 50 28 C61 10 88 11 90 32 C91 53 62 70 50 85Z",coral);
  const check=A("M20 52 L40 72 L81 24", "none");
  const glyphs={
    table:R(6,32,88,13,coral)+R(13,45,8,45,dark,1)+R(79,45,8,45,dark,1),
    desk:R(7,34,86,12,coral)+R(12,46,8,44,dark)+R(73,46,17,44,gray)+L(74,62,89,62),
    chair:R(21,10,15,52,blue)+R(21,55,64,11,blue)+R(24,66,7,25,dark)+R(78,66,7,25,dark),
    bed:R(8,40,84,35,blue)+R(7,33,9,58,dark)+R(86,63,7,27,dark)+R(17,43,23,18,paper)+R(42,43,48,25,mint),
    sofa:R(7,36,86,42,blue,12)+R(16,19,69,37,blue,8)+R(7,52,86,17,pale,7)+R(13,78,7,13,dark)+R(80,78,7,13,dark),
    shelf:R(9,9,82,82,pale,1)+L(9,45,91,45)+L(9,70,91,70)+R(15,20,10,25,coral)+R(26,16,10,29,green)+R(37,23,9,22,blue)+R(65,49,18,20,yellow),
    box:A("M12 18 L12 88 H88 V18 M12 18 H29 M71 18 H88", "none")+A("M12 69 H88 V88 H12Z",coral)+L(13,69,87,69),
    carton:A("M21 26 L35 9 H65 L80 26 V91 H21Z",pale)+R(21,28,59,16,blue)+A("M50 47 Q38 62 50 74 Q63 63 50 47Z",blue),
    room:A("M8 10 V88 H92 V10 M8 10 H92",pale)+R(68,35,19,53,coral)+R(18,20,28,22,blue)+L(32,20,32,42),
    door:R(22,4,56,90,dark,2)+R(27,8,48,85,coral,2)+C(67,52,3,ink),
    openDoor:R(22,6,60,88,pale,2)+A("M24 7 L62 21 L62 84 L24 94Z",coral)+C(54,52,3,ink),
    window:R(10,9,80,78,blue,2)+R(16,15,68,66,pale,1)+L(50,15,50,81)+L(16,48,84,48),
    openWindow:R(11,11,78,78,pale)+A("M13 14 L38 26 V78 L13 88Z",blue)+A("M87 14 L62 26 V78 L87 88Z",blue),
    wall:R(9,8,82,82,pale,2)+L(9,35,91,35)+L(9,62,91,62)+L(33,8,33,35)+L(67,35,67,62)+L(38,62,38,90),
    fence:R(7,38,86,9,coral)+R(7,65,86,9,coral)+[12,32,52,72,88].map(x=>A(`M${x-4} 25 L${x} 16 L${x+4} 25 V87 H${x-4}Z`,coral)).join(""),
    gate:A("M12 12 V88 M88 12 V88 M12 18 Q50 -4 88 18", "none")+R(7,7,10,84,gray)+R(83,7,10,84,gray)+A("M17 31 H34 V78 H17 M83 31 H66 V78 H83",blue),
    roof:A("M4 43 L50 10 L96 43Z",coral)+L(17,43,17,92)+L(83,43,83,92),
    house:house(), school:building(blue,R(37,25,26,16,pale)+C(50,33,7,paper)+L(50,33,50,29)+L(50,33,54,33))+A("M50 2 V18 M50 3 L75 9 L50 14Z",coral),
    library:building(mint,R(38,25,25,14,paper)+L(50,25,50,39)+L(42,28,46,28)+L(54,28,59,28)),
    store:building(coral,A("M10 23 H90 L97 42 Q90 51 83 42 Q75 51 67 42 Q59 51 51 42 Q43 51 35 42 Q27 51 19 42 Q10 51 3 42Z",paper)),
    bank: A("M6 26 L50 8 L94 26Z",gray)+R(9,29,82,9,paper)+[17,37,57,77].map(x=>R(x,38,9,42,gray,1)).join("")+R(6,80,88,10,gray),
    station:building(gray,C(50,32,10,paper)+L(50,32,50,26)+L(50,32,56,32)),
    museum: A("M6 26 L50 8 L94 26Z",coral)+[15,35,55,75].map(x=>R(x,31,8,45,paper)).join("")+R(8,77,84,10,coral),
    hospital:building(pale,R(44,22,12,28,red)+R(36,30,28,12,red)),
    office:building(purple,R(39,25,23,13,gray)),
    park:C(25,24,20,green)+R(22,38,6,37,coral)+C(71,29,23,green)+R(67,47,7,29,coral)+R(24,69,52,10,coral)+L(28,79,28,91)+L(72,79,72,91),
    tree:R(44,44,12,44,coral)+C(50,31,28,green)+C(30,42,17,green)+C(72,41,17,green),
    hill:A("M4 84 Q27 84 35 42 Q50 8 63 42 Q72 82 96 84Z",green),
    mountain:A("M0 89 L38 20 L56 53 L75 8 L100 89Z",gray)+A("M23 45 L38 20 L51 45 L37 39Z",paper)+A("M60 31 L75 8 L86 36 L74 29Z",paper),
    stairs:A("M5 88 H25 V73 H43 V55 H61 V37 H79 V18 H95 V88Z",gray),
    bridge:A("M3 35 H97 V45 H3Z",coral)+A("M12 78 Q50 20 88 78", "none")+L(12,45,12,78)+L(88,45,88,78)+L(30,45,30,56)+L(70,45,70,56),
    tunnel:A("M4 88 V46 Q4 4 50 4 Q96 4 96 46 V88 H72 V48 Q72 22 50 22 Q28 22 28 48 V88Z",gray)+A("M28 88 V48 Q28 22 50 22 Q72 22 72 48 V88Z",dark),
    road:A("M7 8 H37 V94 H7Z",gray)+A("M63 8 H93 V94 H63Z",gray)+L(50,6,50,94),
    corner:A("M15 93 V34 H93 V64 H45 V93Z",gray)+A("M29 93 V48 H93", "none"),
    river:A("M7 4 Q85 22 46 52 Q14 75 92 96 H62 Q-13 72 18 48 Q54 16 2 22Z",blue),
    water:A("M1 23 Q14 11 26 23 T51 23 T76 23 T99 23 V94 H1Z",blue)+A("M6 48 Q18 38 30 48 T54 48 T78 48 T94 48 M5 72 Q17 62 29 72 T53 72 T77 72 T95 72"),
    person:person(), girl:person(purple), adult:person(green), walker:person(blue,"walk"), runner:person(coral,"run"), sitter:person(blue,"sit"), reach:person(green,"reach"), carrier:person(blue,"carry"),
    baby:C(50,22,16,coral)+A("M30 42 Q12 54 29 87 Q50 98 71 87 Q88 54 70 42Z",pale)+A("M30 45 L70 81 M70 45 L30 81")+dots([45,55],22),
    cat:C(47,56,26,coral)+A("M20 47 L20 24 L36 36 M73 47 L73 24 L59 36",coral)+C(29,57,2,ink)+C(62,57,2,ink)+A("M43 61 L47 66 L51 61Z",ink)+A("M70 73 Q98 65 91 38"),
    dog:E(50,62,29,23,coral)+C(69,39,20,coral)+E(56,29,9,18,dark)+E(84,29,9,18,dark)+C(74,40,3,ink)+C(88,46,4,ink)+L(35,79,35,92)+L(62,79,62,92)+A("M24 64 Q5 53 12 37"),
    bird:E(44,49,27,19,blue)+C(65,34,14,blue)+A("M77 30 L94 36 L78 42Z",yellow)+A("M19 46 L2 31 L8 56Z",navy)+A("M32 48 Q50 66 59 44",navy)+C(69,31,2,ink)+L(43,67,43,79)+L(55,66,55,79),
    fish:E(47,50,31,22,blue)+A("M75 50 L96 30 V70Z",coral)+C(30,46,3,ink)+A("M45 34 L54 16 L64 34Z",navy),
    rabbit:E(48,63,29,24,paper)+C(66,41,20,paper)+E(59,12,7,21,paper)+E(75,13,7,20,paper)+C(72,39,2,ink)+C(20,62,7,paper),
    keys:C(22,28,12,yellow)+C(22,28,5,pale)+A("M29 37 L75 81 L86 70 L80 64 L75 69 L67 61 L71 57 L34 30Z",yellow),
    ball:C(50,50,36,coral)+A("M17 37 Q48 45 82 24 M21 74 Q43 40 48 15 M53 84 Q75 55 81 42"),
    book:book(), notebook:book(purple), page:R(21,9,57,82,paper,2)+L(30,30,68,30)+L(30,43,68,43)+L(30,56,68,56)+L(30,69,60,69),
    pencil:A("M13 80 L22 60 L72 10 L87 25 L37 75 L13 80Z",yellow)+A("M13 80 L18 67 L26 75Z",dark)+A("M72 10 L79 4 L94 19 L87 25Z",coral),
    pen:A("M19 87 L29 65 L78 10 L90 21 L39 76Z",blue)+A("M19 87 L26 72 L33 80Z",dark),
    bag:R(11,35,78,55,blue,9)+A("M35 35 V25 Q50 9 65 25 V35")+R(12,47,76,13,navy)+R(43,52,14,11,yellow),
    backpack:R(18,19,64,74,green,14)+A("M40 19 V10 H60 V19")+R(28,55,44,28,blue,7)+L(37,66,62,66),
    basket:A("M13 40 H87 L75 85 H25Z",coral)+A("M27 40 Q50 2 73 40")+[35,50,65].map(x=>L(x,43,x,80)).join(""),
    suitcase:R(14,26,72,62,purple,6)+R(40,12,20,14,gray,2)+L(30,28,30,87)+L(70,28,70,87)+C(27,91,4,dark)+C(74,91,4,dark),
    shoes:A("M8 55 Q26 55 32 36 H46 V72 H8Z",blue)+A("M51 55 Q69 55 76 36 H89 V72 H51Z",coral)+L(10,65,45,65)+L(53,65,88,65),
    coat:A("M35 13 L19 20 L7 67 L23 76 L34 45 V91 H66 V45 L77 76 L93 67 L81 20 L65 13 L50 31Z",blue)+L(50,31,50,90)+dots([50],44)+dots([50],58)+dots([50],74),
    shirt:A("M31 15 L7 33 L21 54 L32 47 V90 H68 V47 L79 54 L93 33 L69 15 Q50 36 31 15Z",green),
    hat:A("M20 65 L30 23 Q50 11 70 23 L80 65Z",blue)+E(50,69,45,8,blue)+L(26,54,75,54),
    umbrella:A("M5 45 Q10 9 50 7 Q90 9 95 45 Q83 34 72 45 Q61 34 50 45 Q39 34 28 45 Q17 34 5 45Z",purple)+A("M50 45 V79 Q50 94 64 86"),
    cup:A("M23 26 H70 L65 87 H29Z",pale)+A("M70 37 Q92 32 90 55 Q87 74 68 66")+E(47,26,24,5,blue),
    glass:A("M25 13 H75 L65 89 H35Z",pale)+A("M31 44 H69 L64 85 H36Z",blue)+L(29,44,70,44),
    milk:A("M23 27 L36 9 H65 L79 27 V91 H23Z",paper)+A("M23 40 H79 V76 H23Z",blue)+A("M51 46 Q38 62 51 71 Q64 62 51 46Z",paper),
    plate:E(50,52,42,31,paper)+E(50,52,30,20,pale),
    bowl:A("M9 42 H91 Q83 89 50 89 Q17 89 9 42Z",pale)+E(50,42,41,11,coral),
    cake:R(12,45,76,39,coral,3)+R(12,40,76,13,paper,5)+L(50,39,50,21)+A("M50 5 Q40 16 50 20 Q60 16 50 5Z",yellow)+R(5,84,90,6,gray),
    sandwich:A("M8 39 Q50 9 92 39 L88 49 H12Z",yellow)+A("M11 50 L26 56 L42 48 L58 56 L75 48 L89 54 V63 H11Z",green)+R(9,65,82,12,coral)+R(13,77,74,10,yellow),
    egg:E(50,50,35,42,paper)+C(58,50,17,yellow),
    apple:C(37,55,26,red)+C(63,55,26,red)+A("M49 33 Q57 13 67 19 M49 33 Q40 10 24 15 Q26 32 49 33Z",green),
    carrot:A("M32 27 Q50 14 68 27 L51 91Z",coral)+A("M50 26 Q27 -1 35 4 Q53 10 50 26 Q64 -3 75 9 Q75 24 50 26Z",green)+L(36,41,47,45)+L(48,58,58,62),
    candy:R(29,31,42,38,coral,12)+A("M29 42 L6 25 V75 L29 58 M71 42 L94 25 V75 L71 58",purple)+L(39,36,64,61),
    chocolate:R(14,18,72,67,coral,2)+L(38,18,38,85)+L(62,18,62,85)+L(14,40,86,40)+L(14,63,86,63),
    bread:A("M17 85 V40 Q4 14 34 10 H66 Q96 14 83 40 V85Z",yellow)+A("M26 75 V38 Q17 22 36 21 H64 Q83 22 74 38 V75Z",paper),
    food:R(9,70,82,8,dark)+E(40,55,25,16,paper)+E(40,55,16,10,yellow)+R(71,32,13,37,blue)+L(67,31,88,31),
    phone:R(27,7,46,86,dark,8)+R(31,15,38,65,pale)+C(50,86,3,paper),
    tv:R(8,18,84,60,dark,6)+R(14,24,72,44,blue,3)+L(34,79,24,92)+L(66,79,76,92),
    tvOff:R(8,18,84,60,dark,6)+R(14,24,72,44,ink,3)+L(34,79,24,92)+L(66,79,76,92),
    computer:R(6,14,88,62,dark,3)+R(12,20,76,49,blue)+R(44,76,12,11,gray)+R(24,87,52,6,gray),
    camera:R(8,28,84,56,blue,6)+R(22,17,25,11,dark)+C(53,56,22,dark)+C(53,56,14,pale)+C(81,39,4,yellow),
    alarm:clock(6,0)+C(17,15,10,coral)+C(83,15,10,coral)+L(24,84,13,94)+L(76,84,87,94),
    clock:clock(7,0), clock8:clock(8,0), clock12:clock(12,0), clock10:clock(10,0), clock6:clock(6,0), clock9:clock(9,0),
    calendar:R(12,15,76,77,paper)+R(12,15,76,18,coral)+L(30,7,30,23)+L(70,7,70,23)+[45,58,71,83].map(y=>[25,38,51,64,77].map(x=>R(x-3,y-3,6,6,gray,1)).join("")).join("")+R(61,55,6,6,orange,1),
    mail:R(8,23,84,57,paper)+A("M8 23 L50 56 L92 23 M8 80 L38 49 M92 80 L62 49"),
    message:A("M8 12 H92 V68 H50 L30 90 V68 H8Z",blue)+L(21,29,78,29)+L(21,44,70,44),
    gift:R(19,38,62,53,coral)+R(11,27,78,14,yellow)+R(44,26,12,65,green)+A("M50 27 Q17 24 23 10 Q31 2 50 27 Q83 3 77 19 Q72 28 50 27Z",green),
    card:R(17,16,66,72,paper)+A("M50 70 Q15 44 33 35 Q45 29 50 41 Q61 26 72 37 Q85 49 50 70Z",coral),
    ticket:A("M7 26 H93 V41 Q75 50 93 59 V74 H7 V59 Q25 50 7 41Z",yellow)+A("M64 27 V74", "none")+L(29,42,53,42)+L(29,56,53,56),
    coin:C(50,50,37,yellow)+C(50,50,28,coral)+A("M62 34 Q34 24 34 45 Q35 53 50 50 Q68 50 65 65 Q60 77 35 66 M50 22 V81"),
    money:R(7,25,86,51,green)+R(13,31,74,39,mint)+C(50,50,13,green)+L(20,40,27,40)+L(74,60,81,60),
    tag:A("M12 13 H57 L91 47 L49 90 L12 53Z",yellow)+C(28,30,5,paper)+A("M45 41 L69 65 M42 61 A7 7 0 1 0 56 61 A7 7 0 1 0 42 61 M61 43 A7 7 0 1 0 75 43 A7 7 0 1 0 61 43"),
    medal:C(50,63,25,yellow)+A("M27 7 H44 L55 48 H40Z",blue)+A("M56 7 H73 L60 48 H47Z",coral)+C(50,63,13,coral),
    trophy:A("M29 14 H71 V43 Q71 66 50 66 Q29 66 29 43Z",yellow)+A("M29 19 H9 Q9 51 31 46 M71 19 H91 Q91 51 69 46")+R(43,66,14,17,yellow)+R(28,83,44,9,yellow),
    target:C(50,50,43,pale)+C(50,50,30,coral)+C(50,50,17,paper)+C(50,50,6,red)+A("M52 48 L84 16 M70 16 L84 16 L84 30"),
    flame:A("M50 6 Q61 36 70 37 Q72 25 78 28 Q99 66 77 86 Q54 98 30 85 Q1 65 24 35 Q31 51 38 34Z",coral)+A("M50 46 Q70 65 63 80 Q53 95 39 80 Q28 67 50 46Z",yellow),
    sun:C(50,50,23,yellow)+[0,45,90,135,180,225,270,315].map(i=>{const t=i*Math.PI/180;return L(50+Math.cos(t)*29,50+Math.sin(t)*29,50+Math.cos(t)*44,50+Math.sin(t)*44)}).join(""),
    moon:A("M67 9 Q31 22 35 52 Q40 77 75 82 Q54 99 29 80 Q6 60 18 32 Q32 3 67 9Z",yellow),
    cloud:A("M15 65 Q1 50 16 37 Q18 16 41 22 Q61 3 79 28 Q102 29 97 52 Q100 68 82 72 H23Z",pale),
    rain:A("M12 51 Q0 36 17 24 Q30 6 48 22 Q72 3 89 29 Q105 45 87 54Z",gray)+[25,49,73].map(x=>A(`M${x} 61 l-7 15 M${x+9} 78 l-7 15`)).join(""),
    snow:C(50,50,38,pale)+[0,60,120].map(i=>`<g transform="rotate(${i} 50 50)">${L(50,10,50,90)+A("M40 22 L50 32 L60 22 M40 78 L50 68 L60 78")}</g>`).join(""),
    lamp:A("M26 42 L39 13 H61 L74 42Z",yellow)+L(50,42,50,84)+R(25,84,50,6,gray)+A("M22 48 L9 60 M50 48 V63 M78 48 L91 60"),
    bulb:C(50,34,24,yellow)+A("M31 50 L40 70 H60 L69 50Z",yellow)+R(40,70,20,14,gray)+L(42,88,58,88)+A("M13 34 H2 M87 34 H98 M22 8 L14 0 M78 8 L86 0"),
    bulbOff:C(50,34,24,gray)+A("M31 50 L40 70 H60 L69 50Z",gray)+R(40,70,20,14,dark)+L(42,88,58,88),
    switch:R(25,12,50,76,paper)+R(39,27,22,46,gray)+C(50,62,6,orange),
    speaker:A("M10 36 H30 L55 17 V83 L30 64 H10Z",blue)+A("M65 35 Q85 50 65 65 M74 20 Q108 50 74 80"),
    mute:A("M10 36 H30 L55 17 V83 L30 64 H10Z",gray)+A("M68 36 L91 63 M91 36 L68 63"),
    bus:vehicle(yellow,"bus"), car:vehicle(blue), taxi:vehicle(yellow)+R(39,19,22,7,gray),
    train:R(5,26,90,54,green,7)+R(11,33,71,24,pale)+L(34,33,34,57)+L(58,33,58,57)+C(21,83,9,dark)+C(76,83,9,dark)+L(5,94,95,94),
    plane:A("M5 53 L43 44 L42 10 L54 10 L65 44 L94 53 L94 62 L63 59 L59 85 L47 85 L44 59 L5 62Z",blue),
    boat:A("M7 64 H94 L76 87 H25Z",coral)+A("M49 8 V64 M49 12 L18 61 H49Z",paper)+A("M53 17 L82 61 H53Z",blue),
    bike:C(23,70,18,pale)+C(77,70,18,pale)+A("M23 70 L40 36 L54 70 H23 L46 48 L77 70 L65 24 H78 M31 36 H48"),
    traffic:R(32,5,36,72,dark,8)+C(50,20,8,red)+C(50,41,8,yellow)+C(50,62,8,green)+L(50,77,50,96),
    busStop:L(26,10,26,92)+R(13,10,26,25,blue)+R(18,15,16,13,paper)+A("M44 31 H94 V38 H44Z",coral)+L(49,38,49,92)+L(89,38,89,92)+R(52,68,33,8,gray),
    board:R(9,13,82,62,green)+L(23,75,17,91)+L(77,75,83,91)+L(28,34,70,34)+L(28,48,60,48),
    picture:R(7,12,86,76,coral)+R(14,19,72,62,pale)+C(69,34,8,yellow)+A("M14 81 L40 40 L59 62 L70 48 L86 81Z",green),
    flower:L(50,44,50,94)+A("M50 71 Q15 48 22 78 Q35 87 50 71 M50 81 Q84 56 79 88 Q63 96 50 81",green)+[0,72,144,216,288].map(i=>{let t=i*Math.PI/180;return C(50+Math.cos(t)*18,31+Math.sin(t)*18,13,coral)}).join("")+C(50,31,11,yellow),
    plant:R(26,62,48,27,coral)+L(50,63,50,19)+A("M50 30 Q20 2 16 28 Q21 49 50 30 M50 46 Q81 14 87 44 Q82 61 50 46Z",green),
    glasses:E(26,46,19,15,pale)+E(74,46,19,15,pale)+A("M45 45 Q50 39 55 45 M7 43 L2 25 M93 43 L98 25"),
    trash:R(24,30,52,62,gray,3)+R(18,22,64,11,dark)+R(42,12,16,10,gray)+L(39,40,39,81)+L(61,40,61,81),
    fridge:R(24,7,52,87,pale,6)+L(24,36,76,36)+L(66,16,66,28)+L(66,46,66,64),
    fridgeOpen:R(18,7,48,87,pale,5)+L(20,36,66,36)+L(20,63,66,63)+A("M66 7 L89 20 V82 L66 94Z",blue)+L(76,39,76,63),
    tap:A("M18 28 H44 V12 H62 V28 Q89 28 89 57 V62 H68 V56 Q68 45 56 45 H18Z",gray)+L(43,12,71,12)+A("M79 69 Q65 84 79 91 Q93 84 79 69Z",blue),
    shower:A("M20 9 V20 H66 Q80 20 80 40 H60 Q60 32 50 32 H20Z",gray)+[51,66,81].map(x=>A(`M${x} 48 l-6 12 M${x-4} 68 l-6 13`)).join(""),
    bath:A("M8 45 H92 V60 Q86 83 67 84 H33 Q14 84 8 60Z",blue)+L(19,84,16,92)+L(82,84,86,92)+C(41,34,13,coral)+C(56,43,6,pale)+C(70,38,8,pale),
    tent:A("M5 86 L50 12 L95 86Z",coral)+A("M50 12 L27 86 H73Z",yellow)+A("M50 49 L36 86 H64Z",dark),
    fishing:A("M10 85 Q31 14 68 14 Q88 14 88 33 V70")+C(88,72,5,blue)+A("M57 85 Q70 71 83 85 T100 85"),
    ballHoop:L(78,10,78,95)+R(57,11,33,23,pale)+E(65,35,15,4,coral)+A("M51 36 L57 58 H73 L79 36 M55 42 L72 55 M75 42 L58 55"),
    flag:L(20,6,20,94)+A("M20 9 H86 L72 26 L86 44 H20Z",coral),
    list:R(17,8,66,84,paper)+[25,45,65].map(y=>R(28,y,10,10,pale,1)+L(45,y+5,73,y+5)).join(""),
    checklist:R(17,8,66,84,paper)+[25,45,65].map(y=>A(`M26 ${y} l5 6 l10 -12`)+L(45,y+4,73,y+4)).join(""),
    puzzle:A("M13 17 H41 Q31 33 45 36 Q60 37 54 17 H85 V42 Q68 34 69 49 Q70 63 85 57 V83 H55 Q63 65 47 64 Q32 66 40 83 H13 V57 Q30 65 30 49 Q30 34 13 42Z",purple),
    paperPlane:A("M5 10 L95 45 L31 60 L23 91Z",pale)+A("M5 10 L31 60 L95 45 L23 91 L41 56"),
    map:A("M9 21 L35 10 L63 23 L91 11 V82 L63 93 L35 80 L9 91Z",mint)+L(35,10,35,80)+L(63,23,63,93)+A("M15 66 Q50 46 77 30", "none")+C(77,30,5,coral),
    pin:A("M50 94 Q9 49 22 23 Q34 3 50 4 Q71 4 83 24 Q96 50 50 94Z",coral)+C(50,31,12,paper),
    magnify:C(38,38,28,pale)+A("M57 60 L84 87", "none")+A("M22 32 Q20 16 39 16"),
    smile:C(50,50,40,yellow)+dots([37,63],38)+A("M29 55 Q50 78 71 55"),
    sad:C(50,50,40,yellow)+dots([37,63],38)+A("M32 67 Q50 46 68 67"),
    sleepy:C(50,50,40,yellow)+A("M31 40 Q38 46 45 40 M55 40 Q62 46 69 40")+E(50,65,9,6,paper),
    angry:C(50,50,40,coral)+A("M30 30 L43 38 M70 30 L57 38 M32 67 Q50 48 68 67")+dots([38,62],44),
    heart, check:C(50,50,40,mint)+check,
    cross:C(50,50,40,pale)+A("M31 31 L69 69 M69 31 L31 69"),
    question:C(50,50,40,pale)+A("M36 35 Q37 15 52 18 Q73 20 64 39 Q49 50 49 61")+C(49,74,3,ink),
    idea:C(50,34,24,yellow)+A("M31 50 L40 70 H60 L69 50Z",yellow)+R(40,70,20,14,gray)+L(42,88,58,88),
    lock:R(23,43,54,49,gray)+A("M34 43 V26 Q34 6 50 6 Q66 6 66 26 V43")+C(50,63,6,ink)+L(50,66,50,76),
    unlock:R(23,43,54,49,gray)+A("M34 43 V26 Q34 6 50 6 Q75 6 75 33")+C(50,63,6,ink)+L(50,66,50,76),
    medicine:R(26,25,48,65,pale)+R(21,10,58,17,gray)+R(44,40,12,34,red)+R(33,51,34,12,red),
    helmet:A("M10 54 Q10 8 50 8 Q90 8 90 54 L90 67 H62 L54 53Z",yellow)+A("M17 54 Q36 28 72 29"),
    glassesBroken:A("M7 46 H26 L35 30 L42 59 L52 43 M60 43 H91 M91 43 V65 H66 L60 57",pale),
    crack:A("M12 12 L40 34 L29 50 L64 47 L50 70 L86 91", "none"),
    brokenGlass:A("M14 17 H42 L33 45 L49 60 L36 88 H25Z",blue)+A("M62 12 H88 L78 90 H57 L66 63 L53 46Z",pale)+A("M9 83 L17 75 L21 92Z",blue)+A("M82 83 L94 75 L92 94Z",blue),
    brokenPlate:A("M8 52 Q8 10 44 9 L40 35 L53 49 L32 63 L41 92 Q8 88 8 52Z",paper)+A("M60 9 Q92 12 92 52 Q92 88 57 92 L64 70 L49 57 L64 41Z",paper),
    brokenPencil:A("M5 71 L17 51 L43 25 L51 39 L39 42 L43 53 L25 74Z",yellow)+A("M56 35 L65 16 L85 5 L96 18 L79 36 L69 35 L66 46Z",yellow),
    brokenWindow:R(11,10,78,80,pale)+A("M50 50 L15 12 M50 50 L85 13 M50 50 L85 88 M50 50 L16 87 M50 50 L50 11 M50 50 L90 49 M50 50 L11 49")+C(50,50,5,gray),
    brokenPhone:R(27,7,46,86,dark,8)+R(31,15,38,65,pale)+A("M31 20 L54 34 L43 48 L66 58 M54 34 L66 17 M43 48 L31 69 M54 34 L68 44")+C(50,86,3,paper),
    bone:A("M19 15 Q8 4 4 18 Q0 33 18 35 L42 59 L61 78 Q58 95 74 96 Q90 94 89 80 Q106 69 92 57 Q82 48 69 61 L40 32 Q48 16 36 7 Q23 0 19 15Z",paper),
    bandage:R(10,36,80,28,paper,14)+R(37,36,26,28,coral,4)+dots([20,29,71,80],50),
    stick:A("M10 77 L82 11 L93 25 L23 90Z",coral),
    brokenStick:A("M7 74 L39 43 L47 54 L38 58 L42 65 L23 90Z",coral)+A("M55 32 L83 6 L96 21 L71 46 L63 34 L57 43Z",coral),
    brokenChocolate:R(8,24,35,60,coral)+A("M55 24 H92 V84 H55 L65 66 L51 56 L63 43Z",coral)+L(9,44,43,44)+L(9,64,43,64)+L(68,44,92,44)+L(67,64,92,64),
    blanket:A("M13 19 L87 19 V80 Q71 95 50 80 Q29 95 13 80Z",purple)+L(13,36,87,36)+L(13,65,87,65),
    globe:C(50,50,42,blue)+A("M27 14 L42 23 L39 35 L61 46 L54 67 L37 79 L20 56 L8 48 M76 18 L84 38 L68 52 L80 76",green)+E(50,50,19,42,"none")+L(9,50,91,50),
    butterfly:E(30,41,22,27,purple)+E(70,41,22,27,coral)+E(33,70,17,18,blue)+E(67,70,17,18,yellow)+E(50,50,5,28,dark)+A("M48 24 L39 9 M52 24 L61 9"),
    caterpillar:[20,35,50,65,79].map((x,i)=>C(x,60-(i%2)*8,12,green)).join("")+C(84,36,15,green)+dots([80,90],34)+A("M80 23 L74 9 M90 23 L96 9"),
    ice:A("M13 30 L51 8 L87 31 V74 L50 94 L13 74Z",blue)+A("M13 30 L50 52 L87 31 M50 52 V94")+L(28,34,49,21),
    snowman:C(50,65,29,paper)+C(50,26,22,paper)+dots([43,57],22)+A("M50 27 L68 31 L50 35Z",coral)+C(50,54,3,dark)+C(50,73,3,dark)+L(21,62,6,40)+L(79,62,94,40),
    scale:R(17,28,66,61,pale,8)+C(50,47,13,paper)+L(50,47,59,40),
    thermometer:R(43,9,14,65,pale,7)+C(50,78,14,coral)+R(46,38,8,40,red,3)+L(61,27,71,27)+L(61,43,71,43)+L(61,59,71,59),
    computerSetup:R(14,12,72,51,blue)+R(43,63,14,14,gray)+R(26,79,48,8,gray)+A("M14 90 H86"),
    puzzlePiece:A("M10 10 H40 Q30 35 50 35 Q70 35 60 10 H90 V40 Q70 30 70 50 Q70 70 90 60 V90 H60 Q70 70 50 70 Q30 70 40 90 H10Z",green),
    puzzlePiece2:A("M10 10 H40 Q30 35 50 35 Q70 35 60 10 H90 V40 Q70 30 70 50 Q70 70 90 60 V90 H60 Q70 70 50 70 Q30 70 40 90 H10Z",blue),
    hand:A("M17 77 V55 L27 48 L34 63 V20 Q34 11 43 14 V50 V10 Q51 2 57 10 V50 V17 Q65 9 71 17 V52 V27 Q80 20 85 28 V65 Q85 93 60 94 H36Z",coral),
    crowd:person(blue)+`<g transform="translate(-17 13) scale(.55)">${person(purple)}</g><g transform="translate(56 9) scale(.55)">${person(green)}</g>`,
    microscope:A("M28 19 L44 13 L61 49 L44 56Z",gray)+A("M49 20 Q86 20 80 61 Q74 80 48 82")+R(12,62,52,7,blue)+R(9,84,82,9,dark),
    lightRay:A("M12 50 L89 20 L89 80Z",yellow),
    finish:R(12,15,5,78,gray)+R(83,15,5,78,gray)+R(12,20,76,23,paper)+[0,1,2,3,4,5].map(i=>R(14+i*12,20+(i%2)*11,12,11,ink,0)).join(""),
    tray:R(5,74,90,9,gray)+R(18,31,24,43,pale)+R(60,23,24,51,blue)+L(16,31,44,31)+L(58,23,86,23),
    well:E(50,51,38,13,gray)+A("M12 51 V85 Q50 101 88 85 V51Z",gray)+E(50,51,31,8,blue)+L(15,48,15,14)+L(85,48,85,14)+R(10,8,80,9,coral),
    bucket:A("M20 27 H80 L71 88 H29Z",blue)+A("M25 27 Q50 -3 75 27"),
    fireExtinguisher:R(32,27,36,66,red,9)+R(43,14,14,13,gray)+A("M42 15 L65 9 H78 M57 19 Q92 19 84 65 L92 72"),
    candle:R(44,30,12,54,pale)+A("M50 5 Q33 20 50 28 Q67 20 50 5Z",yellow)+R(29,84,42,7,gray),
    smoke:A("M30 88 Q9 72 32 52 Q53 39 39 25 Q19 7 52 5 Q90 11 63 34 Q47 51 72 59 Q96 73 65 92Z",gray),
    roadSign:R(45,49,10,47,gray)+A("M50 7 L90 49 H10Z",yellow)+A("M50 20 V36")+C(50,43,2,ink),
    showerHead:A("M7 8 H42 Q72 8 72 37 H44 Q44 19 33 19 H7Z",gray)+[43,57,71].map(x=>A(`M${x} 46 l-8 16 M${x-5} 70 l-7 15`)).join(""),
    airplaneTicket:A("M7 26 H93 V41 Q75 50 93 59 V74 H7 V59 Q25 50 7 41Z",yellow)+A("M26 48 L65 37 L71 41 L57 50 L71 59 L65 63 L26 52Z",blue),
    bug:E(50,53,18,27,coral)+C(50,25,12,coral)+A("M35 37 L18 25 M65 37 L82 25 M33 51 L13 49 M67 51 L87 49 M34 68 L18 82 M66 68 L82 82 M45 15 L36 4 M55 15 L64 4"),
    stamp:R(16,16,68,68,paper,2)+C(50,50,20,green),
    wifi:A("M10 32 Q50 -1 90 32 M23 47 Q50 23 77 47 M36 62 Q50 50 64 62")+C(50,78,5,ink),
    hourglass:R(22,8,56,8,gray)+R(22,84,56,8,gray)+A("M29 16 Q29 37 50 50 Q71 37 71 16 M29 84 Q29 63 50 50 Q71 63 71 84")+A("M35 80 L50 57 L65 80Z",yellow),
    ribbon:A("M35 8 Q17 13 26 39 L50 85 L74 39 Q83 13 65 8 Q50 30 35 8Z",coral),
    speakerPodium:R(28,50,44,40,coral)+A("M18 47 H82 V57 H18Z",gray)+L(50,47,50,22)+C(50,17,6,dark),
    ruler:R(7,38,86,24,yellow)+[20,35,50,65,80].map(x=>L(x,38,x,48)).join(""),
    chart:A("M11 12 V88 H94 M17 77 L42 51 L55 64 L87 25", "none")+A("M70 25 H87 V43", "none"),
    chartDown:A("M11 12 V88 H94 M17 25 L42 52 L55 39 L87 77", "none")+A("M70 77 H87 V60", "none"),
    scissors:C(27,77,15,pale)+C(72,77,15,pale)+A("M30 63 L80 8 M70 63 L20 8"),
    kite:A("M50 7 L88 43 L50 83 L12 43Z",purple)+L(50,7,50,83)+L(12,43,88,43)+A("M50 83 Q26 91 62 98"),
    feather:A("M15 90 Q35 10 91 8 Q96 55 62 70Z",blue)+L(15,90,71,29),
    invitation:R(12,21,76,63,paper)+A("M12 21 L50 53 L88 21")+C(50,52,7,coral),
    glassesCup:A("M24 10 H76 L67 88 H33Z",pale)+L(32,63,68,63),
    island:E(50,75,43,15,green)+R(46,36,8,39,coral)+A("M50 36 Q20 8 15 37 Q29 45 50 36 M50 36 Q78 8 91 36 Q76 47 50 36Z",green),
    keyboard:R(7,29,86,43,gray)+[40,50,60].map(y=>[20,30,40,50,60,70,80].map(x=>R(x-3,y-3,6,6,pale,1)).join("")).join(""),
    toy:R(24,34,52,47,blue)+C(35,23,12,coral)+C(65,23,12,coral)+C(38,52,3,ink)+C(62,52,3,ink)+A("M40 63 Q50 72 60 63")+L(24,67,12,85)+L(76,67,88,85),
    robot:R(18,14,64,42,gray)+C(36,33,6,blue)+C(64,33,6,blue)+R(31,59,38,25,coral)+L(31,71,16,85)+L(69,71,84,85)+L(42,84,36,96)+L(58,84,64,96),
    button:C(50,50,31,blue)+C(40,40,4,paper)+C(60,40,4,paper)+C(40,60,4,paper)+C(60,60,4,paper),
    leaf:A("M8 87 Q6 17 90 8 Q97 81 8 87Z",green)+L(8,87,72,24),
    leafRed:A("M8 87 Q6 17 90 8 Q97 81 8 87Z",red)+L(8,87,72,24),
    brokenToy:C(35,23,12,coral)+C(65,23,12,coral)+A("M13 38 H45 L37 55 L51 67 L32 84 H13Z",blue)+A("M59 38 H91 V83 H52 L68 61 L52 48Z",blue)+L(13,68,5,89)+L(91,68,98,89),
    brokenCup:A("M13 24 H45 L34 43 L49 62 L35 88 H22Z",pale)+A("M60 24 H88 L80 87 H54 L66 62 L52 44Z",pale)+A("M88 37 Q105 36 95 61 L85 66"),
    sink:R(13,43,74,19,pale)+R(42,62,16,29,gray)+A("M24 43 Q50 63 76 43 M50 43 V22 Q50 10 70 10 V23"),
    pipe:A("M8 29 H62 Q81 29 81 48 V74 H60 V53 Q60 50 56 50 H8Z",gray)+A("M68 81 Q59 94 68 98 Q77 94 68 81Z",blue),
    engine:R(14,33,65,43,gray)+R(24,19,35,14,dark)+R(79,44,14,18,gray)+R(5,43,10,22,gray)+C(43,54,12,pale),
    fork:A("M31 8 V35 Q31 46 44 48 V91 H53 V48 Q66 46 66 35 V8 M43 8 V35 M54 8 V35"),
    spoon:E(50,24,16,23,gray)+R(45,43,10,47,gray),
    salt:R(30,32,40,57,pale,6)+R(30,23,40,14,gray)+dots([40,50,60],29),
    wallClock:clock(3,0),
    dumbbell:R(5,37,18,28,gray)+R(24,44,52,14,dark)+R(77,37,18,28,gray),
    notebookOpen:A("M7 17 Q31 8 49 23 Q68 8 93 17 V83 Q68 73 49 88 Q31 73 7 83Z",paper)+L(49,23,49,88)+L(15,33,42,33)+L(15,45,42,45)+L(58,33,84,33)+L(58,45,84,45),
    dayOff:R(12,15,76,77,paper)+R(12,15,76,18,coral)+L(30,7,30,23)+L(70,7,70,23)+A("M29 54 L43 71 L74 42"),
    party:A("M15 89 L43 34 L75 89Z",purple)+A("M43 34 L51 17 M18 20 L9 9 M70 29 L91 19 M78 48 L96 53")+C(20,20,5,yellow)+C(75,10,5,coral),
    dishes:E(50,71,40,19,pale)+E(50,55,40,19,paper)+E(50,39,40,19,blue),
    arrow:arrowIcon
  };
  function parse(layout) {
    return layout.split(";").map(entry=>entry.trim()).filter(Boolean).map(entry=>{
      const [kind,...args]=entry.split(/\s+/);
      if (kind==="txt") {
        if (args.length !== 3 || !/^[0-9%+×<>=:.-]+$/.test(args[2])) throw Error("Invalid numeric annotation");
        return {kind,nums:args.slice(0,2).map(Number),text:args[2]};
      }
      if (kind==="arr" || kind==="line" || kind==="dash") {
        if(args.length!==4) throw Error("Invalid line: "+entry);
        return {kind,nums:args.map(Number)};
      }
      if (kind==="arc") {
        if(args.length!==6) throw Error("Invalid curve: "+entry);
        return {kind,nums:args.map(Number)};
      }
      if (kind==="ring" || kind==="spot") {
        if (args.length!==3) throw Error("Invalid circle: "+entry);
        return {kind,nums:args.map(Number)};
      }
      let ghost=false, name=kind;
      if(kind.startsWith("~")){ghost=true;name=kind.slice(1);}
      if(!Object.prototype.hasOwnProperty.call(glyphs,name)||args.length<2||args.length>4)throw Error("Unknown glyph or arguments: "+entry);
      return {kind:"glyph",name,nums:args.map(Number),ghost};
    }).map(item=>{
      if (!item.nums.every(Number.isFinite)) throw Error("Invalid scene coordinate");
      return item;
    });
  }
  // Draw arrowheads explicitly instead of using SVG markers, which gives consistent
  // arrows in Safari and static image renderers as well as Chromium.
  function arrowhead(fromX,fromY,x,y) {
    const length=Math.hypot(x-fromX,y-fromY);
    if(!length)return "";
    const dx=(x-fromX)/length,dy=(y-fromY)/length;
    const f=n=>Number(n.toFixed(2)), bx=x-dx*11, by=y-dy*11;
    return `<path d="M${f(x)} ${f(y)} L${f(bx-dy*5)} ${f(by+dx*5)} L${f(bx+dy*5)} ${f(by-dx*5)} Z" fill="${orange}"/>`;
  }
  function render(layout) {
    const scene = parse(layout);
    const stroke = `stroke="${ink}" stroke-width="3.1" stroke-linecap="round" stroke-linejoin="round"`;
    const out = scene.map(item=>{
      const [x,y,a,b,c,d]=item.nums;
      switch(item.kind) {
        case "glyph": return `<g transform="translate(${x} ${y}) rotate(${b||0}) scale(${a||1}) translate(-50 -50)" ${item.ghost?'opacity=".25"':""} ${stroke}>${glyphs[item.name]}</g>`;
        case "arr": return `<path d="M${x} ${y} L${a} ${b}" fill="none" stroke="${orange}" stroke-width="4.5" stroke-linecap="round"/>`+arrowhead(x,y,a,b);
        case "arc": return `<path d="M${x} ${y} Q${a} ${b} ${c} ${d}" fill="none" stroke="${orange}" stroke-width="4.5" stroke-linecap="round"/>`+arrowhead(a,b,c,d);
        case "line": return `<path d="M${x} ${y} L${a} ${b}" fill="none" stroke="${dark}" stroke-width="3" stroke-linecap="round"/>`;
        case "dash": return `<path d="M${x} ${y} L${a} ${b}" fill="none" stroke="${gray}" stroke-width="3" stroke-dasharray="5 5"/>`;
        case "ring": return `<circle cx="${x}" cy="${y}" r="${a}" fill="none" stroke="${orange}" stroke-width="3" stroke-dasharray="5 4"/>`;
        case "spot": return `<circle cx="${x}" cy="${y}" r="${a}" fill="${orange}" opacity=".18"/>`;
        case "txt": return `<text x="${x}" y="${y}" fill="${ink}" font-family="system-ui,sans-serif" font-size="21" font-weight="700" text-anchor="middle">${item.text.replace(/</g,"&lt;").replace(/>/g,"&gt;")}</text>`;
        default: throw Error("Unknown scene element");
      }
    }).join("");
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 190" aria-hidden="true" focusable="false"><rect x="0" y="0" width="320" height="190" rx="16" fill="#f2f7fb"/><ellipse cx="160" cy="167" rx="126" ry="11" fill="#e2ebf1"/>${out}</svg>`;
  }
  const api={render,parse,glyphNames:Object.freeze(Object.keys(glyphs))};
  if (typeof module!=="undefined" && module.exports) module.exports=api;
  else root.CoreImageryArt=api;
})(typeof window!=="undefined"?window:globalThis);
