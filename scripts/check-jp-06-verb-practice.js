#!/usr/bin/env node
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const D=require('../japaneseVerbDictionary.json');
const E=require('../japaneseVerbConjugation.js');
const P=require('../japaneseVerbPractice.js');
const entries=new Map(D.entries.map(e=>[e.id,e]));
const seed=(n)=>()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296;};
const ids=P.getPool(D);
const before=JSON.stringify(D);
assert.equal(P.FORMS.length,10);
assert.equal(ids.length,5960);
assert.equal(new Set(ids.map(q=>q.id)).size,5960);
assert.equal(new Set(ids.map(q=>q.entryId)).size,596);
assert.deepEqual(P.getPoolInfo(D).groups,{godan:3100,ichidan:1490,irregular:1370});
for(const q of ids){
  const e=entries.get(q.entryId);
  assert.equal(e.kind,'base');
  assert.notEqual(q.form,'dictionary');
  assert.equal(E.conjugate(e,q.form).status,'ready');
}
assert.equal(P.getPoolInfo(D,{levels:['N5']}).verbCount,101);
assert.equal(P.getPoolInfo(D,{levels:['N4']}).verbCount,445);
assert.equal(P.getPoolInfo(D,{levels:['補充']}).verbCount,51);
for(const [level,group,n] of [['N5','godan',67],['N4','ichidan',116],['補充','irregular',21]]){
  const f={levels:[level],groups:[group],forms:['te','nai']};
  const p=P.getPool(D,f);
  assert.equal(p.length,n*2);
  assert(p.every(x=>x.group===group&&x.levels.includes(level)&&f.forms.includes(x.form)));
}
assert.equal(P.getPool(D,{levels:['N5','N5'],forms:['te','te']}).length,101);
assert.equal(P.getPool(D,{levels:[]}).length,0);
assert.equal(P.getPool(D,{groups:[]}).length,0);
assert.equal(P.getPool(D,{forms:[]}).length,0);
for(const f of ['dictionary','potential','passive','causative','volitional','imperative','tai'])
  assert.throws(()=>P.getPool(D,{forms:[f]}),/Invalid form/);
assert.throws(()=>P.getPool(D,{levels:['N3']}),/Invalid level/);
assert.throws(()=>P.getPool(D,{groups:['suru']}),/Invalid group/);
assert.throws(()=>P.getPool(D,{forms:'te'}),/Invalid form/);
assert.throws(()=>P.getPool({schemaVersion:1,entries:[D.entries[0],D.entries[0]]}),/duplicate/);
assert.throws(()=>P.createSession(D,{count:0}),/positive integer/);
assert.throws(()=>P.createSession(D,{count:2.5}),/positive integer/);
assert.throws(()=>P.createSession(D,{mode:'unknown'}),/Invalid practice mode/);
assert.throws(()=>P.createSession(D,{rng:()=>1}),/rng must/);

const empty=P.createSession(D,{filters:{levels:[]},count:10});
assert.equal(empty.getState().status,'complete');
assert.equal(empty.getState().total,0);
assert.equal(empty.getState().shortfall,10);
assert.equal(empty.getState().accuracy,null);
assert.equal(empty.getState().question,null);
assert.equal(empty.submit('a').accepted,false);
assert.equal(empty.next().advanced,false);
const limited=P.createSession(D,{filters:{levels:['N5'],groups:['godan'],forms:['te']},count:100,rng:seed(321)});
assert.equal(limited.getState().total,67);
assert.equal(limited.getState().requestedCount,100);
assert.equal(limited.getState().shortfall,33);
const a=P.createSession(D,{rng:seed(123),count:4});
const b=P.createSession(D,{rng:seed(123),count:4});
const c=P.createSession(D,{rng:seed(456),count:4});
assert.deepEqual(a.getState(),b.getState());
assert.notEqual(a.getState().question.id,c.getState().question.id);
assert.equal(P.createSession(D,{rng:seed(1)}).getState().total,10);
assert.equal(a.getState().feedback,null);
assert.equal(a.getSummary().records.length,0);
assert.equal(a.next().reason,'unanswered');
assert.equal(a.submit('no-such-choice').reason,'invalid-choice');
assert.equal(a.submit('').reason,'invalid-answer');
assert.equal(a.getState().answered,0);
// Public question has no answer or correctness fields; state is defensive.
const copy=a.getState();
assert(!('answer' in copy.question));
assert(!('correctWord' in copy.question));
assert(copy.question.choices.every(x=>!('correct' in x)));
copy.question.choices[0].word='modified';
copy.question.sourceIds.splice(0);
assert.notEqual(a.getState().question.choices[0].word,'modified');
assert(a.getState().question.sourceIds.length>0);

// Exhaustive current pool in choice mode: validate all choices against the
// independent conjugation engine; exactly one accepted, randomized positions,
// all IDs unique, no answer before submit, no skip/duplicate submissions.
const choice=P.createSession(D,{count:6000,mode:'choice',rng:seed(9876)});
assert.equal(choice.getState().total,5960);
assert.equal(choice.getState().shortfall,40);
const seen=new Set(),positions=new Set();
for(let i=0;i<5960;i++){
  const state=choice.getState(),q=state.question,e=entries.get(q.entryId);
  assert.equal(state.status,'question');
  assert.equal(state.index,i+1);
  assert.equal(state.feedback,null);
  assert.equal(q.choices.length,4);
  assert.equal(new Set(q.choices.map(x=>x.id)).size,4);
  assert.equal(new Set(q.choices.map(x=>E.normalizeAnswer(x.word))).size,4);
  assert.equal(new Set(q.choices.map(x=>E.normalizeAnswer(x.kana))).size,4);
  assert(!seen.has(q.id));seen.add(q.id);
  const correct=q.choices.filter(x=>E.checkAnswer(e,q.form,x.word).correct);
  assert.equal(correct.length,1,q.id);
  assert.equal(q.choices.filter(x=>E.checkAnswer(e,q.form,x.kana).correct).length,1,q.id);
  positions.add(correct[0].id);
  const pick=i%2?correct[0]:q.choices.find(x=>x.id!==correct[0].id);
  const result=choice.submit(pick.id);
  assert.equal(result.accepted,true);
  assert.equal(result.state.feedback.correct,Boolean(i%2));
  assert.equal(result.state.answered,i+1);
  assert.equal(result.state.correct,Math.floor((i+1)/2));
  assert.equal(result.state.incorrect,Math.ceil((i+1)/2));
  assert.equal(choice.submit(pick.id).accepted,false);
  assert.equal(choice.next().advanced,true);
}
assert.equal(positions.size,4);
assert.equal(choice.getState().status,'complete');
assert.equal(choice.getState().question,null);
assert.equal(choice.getState().accuracy,0.5);
assert.equal(choice.getSummary().records.length,5960);
assert.equal(choice.getSummary().correct,2980);
assert.equal(choice.submit('option-1').reason,'complete');
assert.equal(choice.next().reason,'complete');
assert.deepEqual([...seen].sort(),ids.map(q=>q.id).sort());

// All typed questions: canonical kana accepted, no choices; verify that the
// session queue is identical for a fixed seed independently of answer mode.
const typed=P.createSession(D,{count:5960,mode:'input',rng:seed(9876)});
const seenTyped=new Set();
for(let i=0;i<5960;i++){
  const s=typed.getState(),q=s.question;
  assert.equal(q.choices.length,0);
  assert(!seenTyped.has(q.id));seenTyped.add(q.id);
  const correct=E.conjugate(entries.get(q.entryId),q.form);
  const res=typed.submit(correct.kana);
  assert.equal(res.state.feedback.correct,true);
  assert.equal(typed.next().advanced,true);
}
assert.deepEqual([...seenTyped],[...seen]);
assert.equal(typed.getState().accuracy,1);
assert.equal(typed.getSummary().correct,5960);
// Single-entry filter fixture exercises known aliases, error handling and
// score denominator without changing the actual source dictionary.
const single=w=>({schemaVersion:1,entries:[D.entries.find(e=>e.word===w)]});
const alias=P.createSession(single('片付ける'),{mode:'input',filters:{forms:['te']},count:1});
assert.equal(alias.submit('   ').reason,'invalid-answer');
assert.equal(alias.submit(' 片づけて ').state.feedback.correct,true);
assert.equal(alias.next().state.status,'complete');
const wrong=P.createSession(single('来る'),{mode:'input',filters:{forms:['nai']},count:1});
assert.equal(wrong.submit('きない').state.feedback.correct,false);
assert.equal(wrong.getSummary().accuracy,0);
assert.equal(JSON.stringify(D),before);
const sandbox={};vm.createContext(sandbox);
for(const file of ['japaneseVerbConjugation.js','japaneseVerbPractice.js'])
  vm.runInContext(fs.readFileSync(path.join(__dirname,'..',file),'utf8'),sandbox);
assert.equal(sandbox.JapaneseVerbPractice.getPoolInfo(D).questionCount,5960);
assert.equal(sandbox.JapaneseVerbPractice.createSession(single('来る'),{mode:'input',filters:{forms:['nai']}}).submit('こない').state.feedback.correct,true);
console.log('JP-06 PASS: 5,960 choice + 5,960 input questions, filters, unique pairs, four options, answer/score state, shortfall, browser global');
