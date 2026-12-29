#!/usr/bin/env node
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const E=require('../japaneseVerbConjugation.js');
const D=require('../japaneseVerbDictionary.json');
const V=require('../vocabulary.json');
const byWord=new Map(D.entries.map(e=>[e.word,e]));
const byId=new Map(D.entries.map(e=>[e.id,e]));
const entry=w=>{assert(byWord.has(w),w);return byWord.get(w);};
const form=(w,f)=>E.conjugate(entry(w),f);
const check=(w,f,word,kana)=>{
  const r=form(w,f);
  assert.equal(r.word,word,w+' '+f);
  if(kana!==undefined) assert.equal(r.kana,kana,w+' '+f+' kana');
  assert(r.variants.includes(word));assert(r.variants.includes(r.kana));
};

// Independently written fixtures: all nine godan endings (incl. irregular 行く),
// ichidan, standalone & compound する, and 来る.
for(const [w,masu,nai,te,ta,pot,ba,vol,imp] of [
  ['買う','買います','買わない','買って','買った','買える','買えば','買おう','買え'],
  ['書く','書きます','書かない','書いて','書いた','書ける','書けば','書こう','書け'],
  ['泳ぐ','泳ぎます','泳がない','泳いで','泳いだ','泳げる','泳げば','泳ごう','泳げ'],
  ['話す','話します','話さない','話して','話した','話せる','話せば','話そう','話せ'],
  ['待つ','待ちます','待たない','待って','待った','待てる','待てば','待とう','待て'],
  ['死ぬ','死にます','死なない','死んで','死んだ','死ねる','死ねば','死のう','死ね'],
  ['遊ぶ','遊びます','遊ばない','遊んで','遊んだ','遊べる','遊べば','遊ぼう','遊べ'],
  ['飲む','飲みます','飲まない','飲んで','飲んだ','飲める','飲めば','飲もう','飲め'],
  ['帰る','帰ります','帰らない','帰って','帰った','帰れる','帰れば','帰ろう','帰れ'],
  ['行く','行きます','行かない','行って','行った','行ける','行けば','行こう','行け'],
  ['食べる','食べます','食べない','食べて','食べた','食べられる','食べれば','食べよう','食べろ'],
  ['着る','着ます','着ない','着て','着た','着られる','着れば','着よう','着ろ'],
  ['切る','切ります','切らない','切って','切った','切れる','切れば','切ろう','切れ'],
  ['擦る','擦ります','擦らない','擦って','擦った','擦れる','擦れば','擦ろう','擦れ'],
  ['する','します','しない','して','した','できる','すれば','しよう','しろ'],
  ['勉強する','勉強します','勉強しない','勉強して','勉強した','勉強できる','勉強すれば','勉強しよう','勉強しろ'],
  ['来る','来ます','来ない','来て','来た','来られる','来れば','来よう','来い']
]){
  for(const [f,x] of Object.entries({masu,nai,te,ta,potential:pot,conditionalBa:ba,volitional:vol,imperative:imp}))check(w,f,x);
}
for(const [w,f,a,k] of [
  ['来る','masu','来ます','きます'],['来る','masen','来ません','きません'],
  ['来る','mashita','来ました','きました'],['来る','masenDeshita','来ませんでした','きませんでした'],
  ['来る','nai','来ない','こない'],['来る','nakatta','来なかった','こなかった'],
  ['来る','te','来て','きて'],['来る','ta','来た','きた'],['来る','conditionalBa','来れば','くれば'],
  ['来る','conditionalTara','来たら','きたら'],['来る','potential','来られる','こられる'],
  ['来る','passive','来られる','こられる'],['来る','causative','来させる','こさせる'],
  ['来る','causativePassive','来させられる','こさせられる'],['来る','imperative','来い','こい'],
  ['来る','volitional','来よう','こよう'],['来る','tai','来たい','きたい'],['来る','prohibition','来るな','くるな'],
  ['ある','masu','あります','あります'],['ある','nai','ない','ない'],
  ['ある','nakatta','なかった','なかった'],['ある','te','あって','あって'],
  ['ある','masen','ありません','ありません'],['ある','masenDeshita','ありませんでした','ありませんでした'],
  ['くれる','imperative','くれ','くれ'],['くれる','nai','くれない','くれない'],
  ['くださる','masu','くださいます','くださいます'],['くださる','masen','くださいません','くださいません'],
  ['くださる','mashita','くださいました','くださいました'],['くださる','masenDeshita','くださいませんでした','くださいませんでした'],
  ['くださる','imperative','ください','ください'],['くださる','te','くださって','くださって'],
  ['くださる','nai','くださらない','くださらない'],['くださる','conditionalBa','くだされば','くだされば'],
  ['書く','passive','書かれる','かかれる'],['書く','causative','書かせる','かかせる'],
  ['書く','causativePassive','書かせられる','かかせられる'],['買う','passive','買われる','かわれる'],
  ['話す','causativePassive','話させられる','はなさせられる'],['食べる','passive','食べられる','たべられる'],
  ['食べる','causative','食べさせる','たべさせる'],['食べる','causativePassive','食べさせられる','たべさせられる'],
  ['する','passive','される','される'],['する','causative','させる','させる'],['する','causativePassive','させられる','させられる'],
  ['勉強する','potential','勉強できる','べんきょうできる'],['整理する','te','整理して','せいりして'],
  ['連れて行く','ta','連れて行った','つれていった'],['連れて来る','nai','連れて来ない','つれてこない'],
  ['熱が出る','te','熱が出て','ねつがでて'],['チェックインする','masu','チェックインします','ちぇっくいんします'],
  ['食べる','tai','食べたい','たべたい'],['書く','tai','書きたい','かきたい'],
  ['買う','masenDeshita','買いませんでした','かいませんでした'],
  ['帰る','nakatta','帰らなかった','かえらなかった'],['泳ぐ','conditionalTara','泳いだら','およいだら'],
  ['飲む','prohibition','飲むな','のむな'],['食べる','prohibition','食べるな','たべるな']
]) check(w,f,a,k);

assert(form('書く','causativePassive').variants.includes('書かされる'));
assert(!form('話す','causativePassive').variants.includes('話さされる'));
assert(form('する','imperative').variants.includes('せよ'));
assert(form('片付ける','te').variants.includes('片づけて'));
assert(form('込む','ta').variants.includes('混んだ'));
assert(form('くださる','masu').variants.includes('下さいます'));
assert(form('つける','ta').variants.includes('付けた'));
assert(form('できる','nai').variants.includes('出来ない'));
assert.equal(form('食べる','potential').word,form('食べる','passive').word);
assert.equal(form('食べる','potential').eligible,false);
assert.equal(form('熱が出る','te').eligible,false);
assert.equal(form('申し込みする','dictionary').status,'unsupported');
for(const w of ['ある','できる','見える','聞こえる','分かる','くれる','くださる']) {
  assert.equal(form(w,'potential').status,'unsupported',w);
}
assert.equal(form('くださる','tai').status,'unsupported');
assert.equal(E.checkAnswer(entry('来る'),'nai','こない').correct,true);
assert.equal(E.checkAnswer(entry('来る'),'nai','きない').correct,false);
assert.equal(E.checkAnswer(entry('買う'),'nai','買あない').correct,false);
assert.equal(E.checkAnswer(entry('片付ける'),'te',' 片づけて ').correct,true);
assert.equal(E.checkAnswer(entry('チェックインする'),'masu','ﾁｪｯｸｲﾝします').correct,true);
assert.equal(E.checkAnswer(entry('帰る'),'te','かえて').correct,false);
assert.equal(E.checkAnswer(entry('帰る'),'te','帰ってください').correct,false);
assert.equal(E.checkAnswer(entry('食べる'),'potential','食べられる').correct,null);
assert.equal(E.checkAnswer(entry('食べる'),'potential','食べられる',{reviewedContext:true}).correct,true);
assert.equal(E.checkAnswer(entry('食べる'),'potential','食べれる',{reviewedContext:true}).correct,false);
assert.equal(E.checkAnswer(entry('ある'),'potential','あれる',{reviewedContext:true}).correct,null);
assert.equal(E.checkAnswer(entry('熱が出る'),'te','熱が出て').correct,null);
assert.equal(E.checkAnswer(entry('申し込みする'),'dictionary','申し込みする',{reviewedContext:true}).correct,null);

// JP-04's independent review list of previously observed active forms is
// another regression source; all 18 must match their mapped base and category.
for(const r of D.derivedForms){
  const src=V.find(w=>w.id===r.id);
  for(const f of r.form==='potentialOrPassive'?['potential','passive']:[r.form]){
    const x=E.conjugate(byId.get(r.baseId),f);
    assert(x.variants.includes(src.word),r.word+' '+f);
    assert(x.variants.includes(src.kana),r.kana+' '+f);
  }
}

// Full dictionary matrix: every candidate and all forms, no silent invalid
// strings, no review-only/expressions or context-dependent forms in ready pool.
const counts={ready:0,'context-review':0,unsupported:0};
const perForm=Object.fromEntries(E.FORMS.map(f=>[f.id,{ready:0,'context-review':0,unsupported:0}]));
const before=JSON.stringify(D);
for(const w of D.entries){
  const results=E.getForms(w);
  assert.equal(results.length,19);
  assert.equal(new Set(results.map(r=>r.form)).size,19);
  for(const r of results){
    assert(r.status in counts);counts[r.status]++;perForm[r.form][r.status]++;
    assert.equal(r.eligible,r.status==='ready');
    if(r.status==='unsupported'){
      assert.equal(r.word,null);assert.equal(r.kana,null);assert.equal(r.variants.length,0);assert(r.reason);
    }else{
      for(const s of r.variants) assert(typeof s==='string'&&s.length>0&&!/undefined|null|NaN|\s/.test(s),w.word+' '+r.form);
      assert(r.variants.includes(r.word));assert(r.variants.includes(r.kana));
      assert(/^[ぁ-ゖー]+$/.test(r.kana),w.word+' '+r.form+' '+r.kana);
      assert.equal(new Set(r.variants).size,r.variants.length);
    }
    if(r.eligible){
      assert.equal(w.kind,'base');
      assert.equal(E.FORMS.find(f=>f.id===r.form).context,false);
      assert.equal(E.checkAnswer(w,r.form,r.word).correct,true);
      assert.equal(E.checkAnswer(w,r.form,r.kana).correct,true);
      assert.equal(E.checkAnswer(w,r.form,'').correct,false);
    }
  }
}
assert.equal(JSON.stringify(D),before,'dictionary mutated');
assert.equal(D.entries.length,607);
assert.deepEqual(counts,{ready:6556,'context-review':4945,unsupported:32});
assert.throws(()=>E.conjugate(entry('食べる'),'not-a-form'),/Unknown conjugation form/);
assert.throws(()=>E.conjugate({...entry('書く'),specialRules:['unknown']},'te'),/Unknown special rule/);
assert.throws(()=>E.conjugate({...entry('書く'),aliases:['書る']},'te'),/Spelling\/group mismatch/);
assert.throws(()=>E.conjugate({...entry('書く'),specialRules:['ikuTeTa']},'te'),/Special rule mismatch/);
assert.throws(()=>E.conjugate(null,'te'),/Invalid JP-04/);

// Browser global independently loaded without CommonJS; no network/DOM assumed.
const sandbox={};vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(path.join(__dirname,'..','japaneseVerbConjugation.js'),'utf8'),sandbox);
assert.equal(sandbox.JapaneseVerbConjugation.conjugate(entry('来る'),'te').kana,'きて');
assert.equal(JSON.stringify(sandbox.JapaneseVerbConjugation.getForms(entry('行く'))),JSON.stringify(E.getForms(entry('行く'))));
console.log('JP-05 PASS — '+(D.entries.length*E.FORMS.length)+' combinations: '+JSON.stringify(counts));
console.log(JSON.stringify(perForm,null,2));
