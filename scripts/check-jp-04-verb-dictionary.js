#!/usr/bin/env node
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const crypto=require('node:crypto');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const v=require('../vocabulary.json');
const review=require('../docs/jp-04-verb-review.json');
const d=require('../japaneseVerbDictionary.json');
const {build,serialize,isVerb}=require('./build-jp-04-verb-dictionary.js');
assert.equal(fs.readFileSync(path.join(root,'japaneseVerbDictionary.json'),'utf8'),serialize(build(v)));
const source=v.filter(isVerb);
assert.equal(source.length,635);
const allIds=[...d.entries.flatMap(e=>e.sourceIds),...d.derivedForms.map(e=>e.id)];
assert.equal(new Set(allIds).size,source.length);
assert.deepEqual(allIds.sort((a,b)=>a-b),source.map(w=>w.id).sort((a,b)=>a-b));
assert.equal(new Set(d.entries.map(e=>JSON.stringify([e.word,e.kana]))).size,d.entries.length);
assert.equal(new Set(d.entries.map(e=>e.id)).size,d.entries.length);
const get=word=>{const e=d.entries.find(e=>e.word===word);assert(e,word);return e;};
const sourceById=new Map(v.map(w=>[w.id,w]));
for(const e of d.entries){
  assert(e.sourceIds.includes(e.id));
  assert(['godan','ichidan','suru','kuru'].includes(e.group));
  assert(['base','expression','review'].includes(e.kind));
  for(const id of e.sourceIds){
    const w=sourceById.get(id);
    assert(e.meanings.includes(w.meaning));
    assert(e.levels.includes(w.level));
    if(w.partOfSpeech!=='動詞') assert.equal(e.group,'suru');
  }
}
for(const word of ['帰る','入る','走る','知る','切る','滑る','減る','参る','送る','湿る','照る','散る','振り返る','読み切る','擦る','くださる','ある','なる','登る','上る']) assert.equal(get(word).group,'godan',word);
for(const word of ['食べる','着る','見る','寝る','いる','借りる','足りる','見える','聞こえる','感じる','できる','過ぎる','伸びる','延びる','くれる','片付ける']) assert.equal(get(word).group,'ichidan',word);
for(const word of ['する','勉強する','整理する','変更する','入力する','合格する','出張する','出発する','チェックインする']) assert.equal(get(word).group,'suru',word);
for(const word of ['来る','連れて来る']) assert.equal(get(word).group,'kuru',word);
for(const [word,ids] of [['上げる',[996,998]],['片付ける',[1012,2225]],['片付く',[2224,2600]],['買い換える',[2947,3239]],['整理する',[2518,3194]],['変更する',[2300,3196]],['入力する',[2523,3218]],['合格する',[2244,3224]],['出張する',[2327,3235]],['出発する',[2318,3236]]]) assert.deepEqual(get(word).sourceIds,ids);
for(const [a,b] of [['帰る','変える'],['する','擦る'],['着る','切る'],['閉める','湿る'],['伸びる','延びる'],['登る','上る'],['亡くなる','無くなる'],['止まる','泊まる'],['開ける','明ける'],['聞く','聞こえる'],['直す','治す']]) assert.notEqual(get(a).id,get(b).id);
assert(get('込む').aliases.includes('混む'));
assert(get('つける').aliases.includes('付ける'));
for(const r of d.derivedForms){
  assert(!d.entries.some(e=>e.sourceIds.includes(r.id)));
  assert(d.entries.some(e=>e.id===r.baseId));
}
for(const [form,base] of [['急げる','急ぐ'],['頼まれる','頼む'],['褒められる','褒める'],['待たせる','待つ'],['続けられる','続ける']]) assert.equal(d.derivedForms.find(e=>e.word===form).baseId,get(base).id);
assert.equal(get('熱が出る').kind,'expression');
assert.equal(get('申し込みする').kind,'review');
assert(get('行く').specialRules.includes('ikuTeTa'));
assert(get('ある').specialRules.includes('aruNegative'));
assert(get('くださる').specialRules.includes('honorificI'));
assert(get('くれる').specialRules.includes('kureruImperative'));
assert.deepEqual(d.stats,{sourceCount:635,derivedCount:18,mergedCount:10,totalEntries:607,groups:{godan:315,irregular:142,ichidan:150},kinds:{base:596,expression:10,review:1},baseGroups:{godan:310,irregular:137,ichidan:149}});
// The JP-04 baseline is deliberately immutable in this PR.
const raw=fs.readFileSync(path.join(root,'vocabulary.json'));
assert.equal(crypto.createHash('sha1').update('blob '+raw.length+'\0').update(raw).digest('hex'),'5c75467e99cb616d2acf124d49a0d53b98ccdff7');
assert.throws(()=>build([...v,{id:99999,word:'試みる',kana:'こころみる',level:'補充',meaning:'嘗試',partOfSpeech:'動詞'}]),/Unreviewed る verb/);
console.log('JP-04 PASS: coverage, duplicates, morphology groups, source IDs, special rules, baseline, deterministic regeneration');
