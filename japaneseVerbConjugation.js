/* JP-05: dependency-free standard Japanese verb morphology.
 * Browser: window.JapaneseVerbConjugation; Node: require().
 * No UI, network, storage or question-generation side effects.
 */
(function(root, factory) {
  'use strict';
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.JapaneseVerbConjugation = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function() {
  'use strict';

  // context=true means morphology is not sufficient to approve an exercise.
  const FORMS = Object.freeze([
    ['dictionary','辭書形',false], ['masu','ます形',false],
    ['masen','ません形',false], ['mashita','ました形',false],
    ['masenDeshita','ませんでした形',false], ['nai','ない形',false],
    ['nakatta','なかった形',false], ['te','て形',false], ['ta','た形',false],
    ['conditionalBa','ば形',false], ['conditionalTara','たら形',false],
    ['potential','可能形',true], ['passive','被動形',true],
    ['causative','使役形',true], ['causativePassive','使役被動形',true],
    ['volitional','意向形',true], ['imperative','命令形',true],
    ['prohibition','禁止形',true], ['tai','たい形',true]
  ].map(([id,label,context])=>Object.freeze({id,label,context})));
  const formById = new Map(FORMS.map(f=>[f.id,f]));
  // a/i/e/o rows and 音便 ending. う uses わ before ない／れる.
  const ROWS = Object.freeze({
    'う':['わ','い','え','お','って','った'],
    'く':['か','き','け','こ','いて','いた'],
    'ぐ':['が','ぎ','げ','ご','いで','いだ'],
    'す':['さ','し','せ','そ','して','した'],
    'つ':['た','ち','て','と','って','った'],
    'ぬ':['な','に','ね','の','んで','んだ'],
    'ぶ':['ば','び','べ','ぼ','んで','んだ'],
    'む':['ま','み','め','も','んで','んだ'],
    'る':['ら','り','れ','ろ','って','った']
  });
  const RULES = new Set(['ikuTeTa','aruNegative','honorificI','kureruImperative']);
  const GROUPS = new Set(['godan','ichidan','suru','kuru']);
  const KINDS = new Set(['base','expression','review']);

  function validate(entry) {
    if(!entry || !Number.isInteger(entry.id) || !GROUPS.has(entry.group) ||
       !KINDS.has(entry.kind) || typeof entry.word!=='string' ||
       typeof entry.kana!=='string' || !entry.word || !entry.kana ||
       !Array.isArray(entry.aliases) || !Array.isArray(entry.specialRules))
      throw new TypeError('Invalid JP-04 dictionary entry');
    for(const r of entry.specialRules) if(!RULES.has(r)) throw new RangeError('Unknown special rule: '+r);
    for(const spelling of [entry.word,entry.kana,...entry.aliases]) {
      if(typeof spelling!=='string' || !spelling || /\s/.test(spelling)) throw new TypeError('Invalid verb spelling');
      const valid = entry.group==='godan' ? Object.prototype.hasOwnProperty.call(ROWS,spelling.slice(-1)) && spelling.slice(-1)===entry.kana.slice(-1)
        : entry.group==='ichidan' ? spelling.endsWith('る')
        : entry.group==='suru' ? spelling.endsWith('する')
        : /(?:来る|くる)$/.test(spelling);
      if(!valid) throw new RangeError('Spelling/group mismatch: '+spelling);
    }
    for(const r of entry.specialRules) {
      const valid = r==='ikuTeTa' ? entry.group==='godan' && entry.kana.endsWith('いく')
        : r==='aruNegative' ? entry.group==='godan' && entry.kana==='ある'
        : r==='honorificI' ? entry.group==='godan' && entry.kana==='くださる'
        : entry.group==='ichidan' && entry.kana==='くれる';
      if(!valid) throw new RangeError('Special rule mismatch: '+r);
    }
  }

  // Explicitly withhold commonly misleading forms. Other semantic ambiguities
  // are deliberately context-review, never automatic questions.
  function unsupportedReason(entry,form) {
    if (entry.kind==='review') return '原詞條用法尚待確認';
    if (entry.specialRules.includes('aruNegative') &&
       ['potential','passive','causative','causativePassive','imperative','prohibition'].includes(form))
      return '存在動詞「ある」不套用這項一般初級練習規則';
    if (form==='tai' && entry.specialRules.includes('honorificI'))
      return '尊敬表現「くださる」不做一般第一人稱願望形練習';
    if (form==='potential' &&
       ['できる','見える','聞こえる','分かる','くれる','くださる'].includes(entry.word))
      return '此詞的通常義項不使用一般可能形規則';
    return null;
  }

  function makeGodan(s, form, rules) {
    const stem=s.slice(0,-1), last=s.slice(-1);
    let [a,i,e,o,te,ta]=ROWS[last];
    if(rules.includes('ikuTeTa')) {te='って';ta='った';}
    if(rules.includes('honorificI')) i='い';
    const nai=rules.includes('aruNegative')?'ない':stem+a+'ない';
    const map={
      dictionary:s, masu:stem+i+'ます', masen:stem+i+'ません',
      mashita:stem+i+'ました', masenDeshita:stem+i+'ませんでした',
      nai, nakatta:nai.slice(0,-1)+'かった', te:stem+te, ta:stem+ta,
      conditionalBa:stem+e+'ば', conditionalTara:stem+ta+'ら',
      potential:stem+e+'る', passive:stem+a+'れる', causative:stem+a+'せる',
      causativePassive:stem+a+'せられる', volitional:stem+o+'う',
      imperative:rules.includes('honorificI')?stem+'い':stem+e,
      prohibition:s+'な', tai:stem+i+'たい'
    };
    const out=[map[form]];
    // 五段短縮使役被動：す ending excluded (話させられる, not 話さされる).
    if(form==='causativePassive' && last!=='す') out.push(stem+a+'される');
    return out;
  }

  function makeIchidan(s,form,rules) {
    const stem=s.slice(0,-1);
    return [{
      dictionary:s, masu:stem+'ます', masen:stem+'ません',
      mashita:stem+'ました', masenDeshita:stem+'ませんでした',
      nai:stem+'ない', nakatta:stem+'なかった', te:stem+'て', ta:stem+'た',
      conditionalBa:stem+'れば', conditionalTara:stem+'たら',
      potential:stem+'られる', passive:stem+'られる', causative:stem+'させる',
      causativePassive:stem+'させられる', volitional:stem+'よう',
      imperative:rules.includes('kureruImperative')?stem:stem+'ろ',
      prohibition:s+'な',tai:stem+'たい'
    }[form]];
  }

  function makeSuru(s,form) {
    const p=s.slice(0,-2);
    const map={
      dictionary:'する',masu:'します',masen:'しません',mashita:'しました',
      masenDeshita:'しませんでした',nai:'しない',nakatta:'しなかった',
      te:'して',ta:'した',conditionalBa:'すれば',conditionalTara:'したら',
      potential:'できる',passive:'される',causative:'させる',
      causativePassive:'させられる',volitional:'しよう',
      imperative:'しろ',prohibition:'するな',tai:'したい'
    };
    return [p+map[form],...(form==='imperative'?[p+'せよ']:[])];
  }

  function makeKuru(s,form) {
    const p=s.slice(0,-2), kanji=s.endsWith('来る');
    const map={
      dictionary:['来る','くる'],masu:['来ます','きます'],masen:['来ません','きません'],
      mashita:['来ました','きました'],masenDeshita:['来ませんでした','きませんでした'],
      nai:['来ない','こない'],nakatta:['来なかった','こなかった'],
      te:['来て','きて'],ta:['来た','きた'],conditionalBa:['来れば','くれば'],
      conditionalTara:['来たら','きたら'],potential:['来られる','こられる'],
      passive:['来られる','こられる'],causative:['来させる','こさせる'],
      causativePassive:['来させられる','こさせられる'],volitional:['来よう','こよう'],
      imperative:['来い','こい'],prohibition:['来るな','くるな'],tai:['来たい','きたい']
    };
    return [p+map[form][kanji?0:1]];
  }

  function generate(spelling,entry,form) {
    switch(entry.group) {
      case 'godan': return makeGodan(spelling,form,entry.specialRules);
      case 'ichidan': return makeIchidan(spelling,form,entry.specialRules);
      case 'suru': return makeSuru(spelling,form);
      case 'kuru': return makeKuru(spelling,form);
      default: throw new RangeError('Unknown verb group');
    }
  }

  function conjugate(entry,form) {
    validate(entry);
    const f=formById.get(form);
    if(!f) throw new RangeError('Unknown conjugation form: '+form);
    const blocked=unsupportedReason(entry,form);
    const result={entryId:entry.id,form,label:f.label,status:'unsupported',
      eligible:false,word:null,kana:null,variants:[],reason:null};
    if(blocked) {result.reason=blocked;return result;}
    const words=generate(entry.word,entry,form), kana=generate(entry.kana,entry,form);
    const variants=[...new Set([...words,...kana,...entry.aliases.flatMap(s=>generate(s,entry,form))])];
    const context=f.context || entry.kind!=='base';
    return {...result,status:context?'context-review':'ready',eligible:!context,
      word:words[0],kana:kana[0],variants,
      reason:entry.kind==='expression'?'固定或組合表達，須先確認題目語境':
        f.context?'形式可供規則驗證；詞義、語境及教學適用性須另外審查':null};
  }

  function getForms(entry) {return FORMS.map(f=>conjugate(entry,f.id));}

  // No ら抜き, arbitrary kanji conversion, partial matches or punctuation
  // removal. Accept only known spellings/kana and listed standard variants.
  function normalizeAnswer(value) {
    return typeof value==='string'?value.normalize('NFKC').trim()
      .replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-0x60)):'';
  }

  function checkAnswer(entry,form,answer,{reviewedContext=false}={}) {
    const result=conjugate(entry,form);
    if(result.status==='unsupported' || (!result.eligible && reviewedContext!==true))
      return {correct:null,status:result.status,reason:result.reason};
    const normalized=normalizeAnswer(answer);
    return {correct:normalized!==''&&result.variants.some(v=>normalizeAnswer(v)===normalized),
      status:result.status,reason:result.reason};
  }

  return Object.freeze({FORMS,conjugate,getForms,checkAnswer,normalizeAnswer});
});
