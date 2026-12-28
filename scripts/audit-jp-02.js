#!/usr/bin/env node
'use strict';
// Read-only inventory. Run from repository root: node scripts/audit-jp-02.js
const fs = require('node:fs'), vm = require('node:vm'), assert = require('node:assert/strict');
const read = p => JSON.parse(fs.readFileSync(p,'utf8'));
const seg = new Intl.Segmenter('ja',{granularity:'word'});
const jp = /[ぁ-ゖァ-ヺ一-龯々ー]/u, kana = /[ぁ-ゖァ-ヺ]/u;
const norm = s => s.normalize('NFKC').trim();
const hira = s => norm(s).replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96));
const vocab = read('vocabulary.json');
assert.equal(new Set(vocab.map(v=>String(v.id))).size,vocab.length,'duplicate IDs');
const maps = {word:new Map(),alias:new Map(),reading:new Map(),form:new Map()};
function index(m,k,v){if(typeof k!=='string'||!k.trim())return;k=norm(k);if(!m.has(k))m.set(k,new Set());m.get(k).add(v.id)}
const suffixes = {う:'わいうえお',く:'かきくけこ',ぐ:'がぎぐげご',す:'さしすせそ',つ:'たちつてと',ぬ:'なにぬねの',ぶ:'ばびぶべぼ',む:'まみむめも',る:'らりるれろ'};
function forms(s){
  const a=new Set(), end=s.at(-1), stem=s.slice(0,-1);
  const add=(b, endings)=>endings.forEach(e=>a.add(b+e));
  if(s.endsWith('する')){const b=s.slice(0,-2);add(b,['し','します','しました','しません','して','した','しない','すれば','しよう','できる']);}
  else if(s==='来る'){add('来',['ます','ました','ません','て','た','ない','なかった','れば']);} else if(s==='くる'){add('き',['ます','ました','ません','て','た']);add('こ',['ない','なかった','よう']);a.add('くれば');}
  else if(suffixes[end]){
    const [a0,i,u,e,o]=suffixes[end];add(stem+i,['','ます','ました','ません','ませんでした','たい','たくて']);add(stem+a0,['ない','なかった','なくて']);add(stem+e,['ば','る']);add(stem+o,['う']);
    const te= /[うつる]/.test(end)||/^(行く|いく)$/.test(s)?'って':/[ぬぶむ]/.test(end)?'んで':end==='く'?'いて':end==='ぐ'?'いで':'して';
    a.add(stem+te);a.add(stem+te.replace(/て$/,'た').replace(/で$/,'だ'));
    if(end==='る')add(stem,['','ます','ました','ません','ませんでした','て','た','ない','なかった','なくて','れば','よう','られる','たい','たくて']);
  }
  a.delete(s);return a;
}
for(const v of vocab){
  index(maps.word,v.word,v);for(const alias of v.aliases||[])index(maps.alias,alias,v);if(v.kana)index(maps.reading,hira(v.kana),v);
  if(!v.partOfSpeech.includes('動詞')&&!v.partOfSpeech.includes('形容詞'))continue;
  for(const s of [v.word,v.kana,...(v.aliases||[])].filter(Boolean)){
    if(v.partOfSpeech.includes('動詞')){
      const base=v.partOfSpeech.includes('する')&&!s.endsWith('する')?s+'する':s;
      for(const f of forms(base))index(maps.form,f,v);
      if(base!==s)index(maps.form,base,v);
    }else if(v.partOfSpeech==='い形容詞'&&s.endsWith('い'))for(const e of ['く','くて','かった','くない','くなかった','ければ'])index(maps.form,s.slice(0,-1)+e,v);
  }
}
const byId=new Map(vocab.map(v=>[v.id,v]));
const grammar=read('grammar.json'), readingCtx={window:{}};
vm.createContext(readingCtx);vm.runInContext(fs.readFileSync('japaneseReadingQuestions.js','utf8'),readingCtx);
const reading=readingCtx.window.JAPANESE_READING_SETS;
const js=fs.readFileSync('script.js','utf8');const m=js.match(/const JAPANESE_LISTENING_QUESTIONS = (\[[\s\S]*?\n\]);/);assert(m,'listening array missing');
const listening=vm.runInNewContext(m[1]);
const sources=[], inventory=[];const seen=new Set();
function emit(bank,id,field,t,mode='text'){
 if(typeof t!=='string'||!jp.test(t))return; t=norm(t).replace(/＿+/g,' ').trim();if(!t)return;
 const key=JSON.stringify([bank,id,t]);if(seen.has(key))return;seen.add(key);sources.push({bank,id,field,t,mode});
}
function fields(b,q,ks){for(const k of ks)emit(b,q.id,k,q[k]);}
function options(b,q,force=false){for(const t of q.options||q.choices||[])if(typeof t==='string'&&(force||kana.test(t)))emit(b,q.id,'option',t);}
function ruby(b,q){for(const v of q.rubyTerms||[])emit(b,q.id,'rubyTerms.text',v.text,'explicit');}
function inventoryRow(bank,file,rows,questions=rows.length){assert(rows.length>0,bank+' empty');inventory.push({bank,file,items:rows.length,questions});}
inventoryRow('grammar','grammar.json',grammar,grammar.filter(x=>x.quiz).length);
for(const q of grammar){emit('grammar',q.id,'grammar',q.grammar?.replace(/（[^）]*）/g,'').replace(/\([^)]*\)/g,''));fields('grammar',q,['example']);for(const t of q.similar||[]){const head=t.split(/[:：]/)[0];if(/「[^」]+」/.test(head)){for(const h of head.matchAll(/「([^」]+)」/g))emit('grammar',q.id,'similar.quoted',h[1]);}else if(kana.test(head))emit('grammar',q.id,'similar',head);}for(const t of (q.structure||'').match(/[ぁ-ゖァ-ヺー〜]+/g)||[])emit('grammar',q.id,'structure.kana',t);if(q.quiz){fields('grammar',{...q.quiz,id:q.id},['clozePrompt','answer']);options('grammar',{...q.quiz,id:q.id},true);}}
inventoryRow('reading','japaneseReadingQuestions.js',reading,reading.reduce((n,r)=>n+r.questions.length,0));
for(const r of reading){fields('reading',r,['title','passage']);for(const v of r.vocabulary||[])emit('reading',r.id,'vocabulary.word',v.word,'explicit');ruby('reading',r);for(const q of r.questions){fields('reading',q,['question']);options('reading',q,true);if(kana.test(q.explanation||''))fields('reading',q,['explanation']);}}
inventoryRow('listening','script.js:JAPANESE_LISTENING_QUESTIONS',listening);
for(const q of listening){fields('listening',q,['japanese']);if(kana.test(q.question||''))fields('listening',q,['question']);options('listening',q);if(kana.test(q.explanation||''))fields('listening',q,['explanation']);}
const sentence=read('japaneseSentenceCompositionQuestions.json'), sho=read('japanese/shoSenseiSentencePractice.json');
inventoryRow('sentence','japaneseSentenceCompositionQuestions.json',sentence);for(const q of sentence)fields('sentence',q,['completeSentence']);
inventoryRow('sho-sentence','japanese/shoSenseiSentencePractice.json',sho);for(const q of sho)emit('sho-sentence',q.id,'parts.join',q.parts.join(''));
for(const [bank,file] of [['jlpt-auto','japaneseJlptVocabularyAutoQuestions.json'],['jlpt-semantic','japaneseJlptVocabularySemanticQuestions.json'],['jlpt-grammar','japaneseJlptGrammarFormSelectionQuestions.json'],['jlpt-legacy','japaneseJlptVocabularyGrammarQuestions.json']]){
 const rows=read(file).questions;inventoryRow(bank,file,rows);
 for(const q of rows){
   fields(bank,q,['originalText','sourceExample','blankedPrompt','example','testedWord','targetWord','targetExpression','equivalentExpression','correctOrthography']);
   for(const k of ['displayText','prompt']){const t=q[k];if(typeof t==='string'){if(kana.test(t))emit(bank,q.id,k,t);else for(const hit of t.matchAll(/「([^」]+)」/g))emit(bank,q.id,k+'.quoted',hit[1]);}}
   options(bank,q,q.questionType!=='meaning');ruby(bank,q);
   for(const t of q.usageSentences||[])emit(bank,q.id,'usageSentences',typeof t==='string'?t:t.sentence||t.text);
   if(typeof q.answerDisplay==='object'&&q.answerDisplay)emit(bank,q.id,'answerDisplay.word',q.answerDisplay.word,'explicit');
 }
}
for(const [bank,file] of [['jlpt-reading-n5','japaneseJlptReadingN5Questions.json'],['jlpt-reading-n4','japaneseJlptReadingQuestions.json']]){
 const rows=read(file).readingSets;inventoryRow(bank,file,rows,rows.reduce((n,r)=>n+r.questions.length,0));for(const r of rows){fields(bank,r,['originalTitle','originalPassage','displayTitle','displayPassage']);ruby(bank,r);
 for(const q of r.questions){fields(bank,q,['originalText','displayText']);options(bank,q,true);}
 if(r.material){for(const h of [...r.material.headings||[],...r.material.columns||[]])emit(bank,r.id,'material.label',h.label);for(const row of r.material.rows||[])for(const c of row.cells||[])emit(bank,r.id,'material.cell',c.text);}
 }
}
// JLPT listening and sentence-composition reuse these canonical banks; count once, not as newly authored words.
const grammarElements=new Set('は が を に で へ と の も や から まで より ね よ な か です ます ない たい た だ でしょう ましょう でした ません たり て いる ある する した して ください さん ちゃん こと もの ので ため では だけ そう なら ほど とき とか ても ように'.split(' '));
const names=new Set('田中 佐藤 山田 中村 鈴木 美香 マイク 吉田 小林 伊藤 渡辺 ジョン アンナ 林 由美 近藤 みき'.split(' '));
const counts={}, terms=new Map(), matched=new Set();
const instructional=new Set('名詞 動詞 形容詞 助詞 副詞 過去 肯定 否定 表示 用法 普通形 丁寧形 基本形 中文 例句 文法'.split(' '));
const particles=new Set('は が を に で へ と の も や から まで より ね よ な か です ます ない たい た だ でしょう ましょう でした ません たり て した して ください さん ちゃん ので では だけ なら ほど とか ても ように ま せん っ って ば けれど けど'.split(' '));
function classify(t){
  if(particles.has(t))return {status:'grammar-element-or-homophone',ids:[]};
  for(const [status,map,key] of [['exact',maps.word,t],['alias',maps.alias,t],['reading',maps.reading,hira(t)],['possible-inflection',maps.form,t]]){const ids=map.get(key);if(ids?.size)return {status:ids.size===1?status:'ambiguous-'+status,ids:[...ids]};}
  if(instructional.has(t))return {status:'instruction-or-grammar-review',ids:[]};
  if(grammarElements.has(t))return {status:'grammar-element',ids:[]};
  if(names.has(t))return {status:'name',ids:[]};
  return {status:/^[ぁ-ゖァ-ヺー]$|^[一-龯々]$/.test(t)?'fragment-or-single-word-review':'unmatched',ids:[]};
}
for(const s of sources){
 const ts=[];if(s.mode==='explicit')ts.push(s.t);else{
 const parts=[...seg.segment(s.t)];
 for(let i=0;i<parts.length;i++){
  if(!parts[i].isWordLike)continue;
  let best=parts[i].segment,last=i,span=best;
  for(let j=i+1;j<Math.min(parts.length,i+7)&&parts[j].isWordLike&&parts[j-1].index+parts[j-1].segment.length===parts[j].index;j++){
   span+=parts[j].segment;
   if(span.length>24)break;
   const c=classify(norm(span));
   if(['exact','alias'].includes(c.status)||(['reading','possible-inflection','ambiguous-reading','ambiguous-possible-inflection'].includes(c.status)&&span.length>=3&&!particles.has(span))){best=span;last=j;}
  }
  ts.push(best);i=last;
 }
}
 for(let t of ts){t=norm(t);if(!jp.test(t))continue;const c=classify(t);
   const k=JSON.stringify([t,c.status,c.ids]);if(!terms.has(k))terms.set(k,{surface:t,status:c.status,ids:c.ids,occurrences:0,banks:{},examples:[]});
   const r=terms.get(k);r.occurrences++;r.banks[s.bank]=(r.banks[s.bank]||0)+1;if(r.examples.length<3&&!r.examples.some(x=>x.bank===s.bank&&x.id===s.id))r.examples.push({bank:s.bank,id:s.id,field:s.field,text:s.t.slice(0,160)});
   const metric=counts[s.bank]||={occurrences:0,forms:new Set(),matchedIds:new Set(),status:{}};metric.occurrences++;metric.forms.add(t);metric.status[c.status]=(metric.status[c.status]||0)+1;
   if(['exact','alias'].includes(c.status)){matched.add(c.ids[0]);metric.matchedIds.add(c.ids[0]);}
 }
}
assert.equal(Object.keys(counts).length,inventory.length);
const records=[...terms.values()].sort((a,b)=>b.occurrences-a.occurrences||a.surface.localeCompare(b.surface,'ja'));const statuses={};for(const t of records)statuses[t.status]=(statuses[t.status]||0)+1;
const summary={sourceCommit:'927093f2b3c8f114c8c376720682704770cda3f8',baselineVocabulary:vocab.length,verbRelated:vocab.filter(v=>v.partOfSpeech.includes('動詞')).length,inventory,uniqueSurfaceForms:new Set(records.map(x=>x.surface)).size,confirmedExactAliasIds:matched.size,distinctStatuses:statuses,byBank:Object.fromEntries(Object.entries(counts).map(([k,v])=>[k,{...v,forms:v.forms.size,matchedIds:v.matchedIds.size}]))};
const output=process.argv[2]||'docs';
fs.mkdirSync(output,{recursive:true});
fs.writeFileSync(output+'/jp-02-vocabulary-summary.json',JSON.stringify(summary,null,2)+'\n');
const clean=x=>String(x).replace(/[\t\r\n]+/g,' ');
const candidate=records.filter(r=>!['exact','alias','grammar-element','name'].includes(r.status));
fs.writeFileSync(output+'/jp-02-vocabulary-review.tsv',['surface\tstatus\tpossible_vocabulary_ids\tpossible_words\toccurrences\tbank_counts\tsource_examples',...candidate.map(r=>[r.surface,r.status,r.ids.join(','),r.ids.map(x=>byId.get(x).word).join('/'),r.occurrences,Object.entries(r.banks).map(([k,v])=>k+':'+v).join(','),r.examples.map((e,i)=>e.bank+'/'+e.id+'/'+e.field+(i===0?': '+e.text.slice(0,80):'')).join(' | ')].map(clean).join('\t'))].join('\n')+'\n');
console.log(JSON.stringify(summary,null,2));console.log('review forms',candidate.length);
