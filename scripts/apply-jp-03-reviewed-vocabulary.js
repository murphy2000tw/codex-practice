#!/usr/bin/env node
'use strict';
// Run on JP-02 baseline: node scripts/apply-jp-03-reviewed-vocabulary.js [--check-only]
// Safe replay: exact reviewed manifest only, append stable IDs, no replacement of existing data.
const fs=require('node:fs'),assert=require('node:assert/strict');
const manifest=JSON.parse(fs.readFileSync('docs/jp-03-reviewed-import.json','utf8'));
const file='vocabulary.json', original=JSON.parse(fs.readFileSync(file,'utf8'));
const normalize=s=>s.normalize('NFKC');
const pos=new Set(original.map(v=>v.partOfSpeech));
const expectedCount=manifest.baselineCount+manifest.newWords.length;
assert([manifest.baselineCount,expectedCount].includes(original.length),'unexpected dataset size; audit first');
assert.equal(new Set(original.map(v=>v.id)).size,original.length,'duplicate IDs');
assert.equal(new Set(original.map(v=>normalize(v.word))).size,original.length,'duplicate canonical spelling');
const baseline=original.slice(0,manifest.baselineCount);
assert.equal(Math.max(...baseline.map(v=>v.id)),manifest.baselineCount);
const next=structuredClone(baseline);
const byId=new Map(next.map(v=>[v.id,v]));
const existingWords=new Set(baseline.map(v=>normalize(v.word)));
const aliasOwner=new Map();
for(const v of baseline)for(const a of v.aliases||[]){let owners=aliasOwner.get(normalize(a))||new Set();owners.add(v.id);aliasOwner.set(normalize(a),owners);}
for(const p of manifest.aliasUpdates){
  const target=byId.get(p.id);assert(target,'alias target missing');
  for(const a of p.aliases){
    assert(!existingWords.has(normalize(a))||normalize(a)===normalize(target.word),'alias collides with another word: '+a);
    assert(!aliasOwner.has(normalize(a))||[...aliasOwner.get(normalize(a))].every(id=>id===p.id),'alias collides with existing alias: '+a);
  }
  target.aliases=[...new Set([...(target.aliases||[]),...p.aliases])];
}
for(const [i,r] of manifest.newWords.entries()){
  for(const k of ['word','kana','partOfSpeech','meaning','example','exampleKana','exampleMeaning'])assert(typeof r[k]==='string'&&r[k].trim(),'missing '+k+' in '+r.word);
  assert(pos.has(r.partOfSpeech),'unsupported POS '+r.partOfSpeech);
  assert(/^[ぁ-ゖァ-ヺー\s]+$/u.test(r.kana),'invalid kana '+r.word);
  assert(/^[ぁ-ゖァ-ヺー\s、。！？・「」]+$/u.test(r.exampleKana),'invalid example kana '+r.word);
  assert(r.evidence.length>0&&r.evidence.every(e=>e.surface&&e.source),'missing provenance '+r.word);
  const k=normalize(r.word);assert(!existingWords.has(k),'duplicate word '+r.word);
  assert(!aliasOwner.has(k),'new word is existing alias '+r.word);
  for(const a of r.aliases){
    const ak=normalize(a);assert(!existingWords.has(ak)&&!aliasOwner.has(ak),'new alias collides: '+a);
    aliasOwner.set(ak,new Set([manifest.baselineCount+i+1]));
  }
  existingWords.add(k);
  const {word,kana,partOfSpeech,meaning,example,exampleKana,exampleMeaning}=r;
  const item={id:manifest.baselineCount+i+1,level:manifest.level,word,kana,meaning,partOfSpeech,example,exampleKana,exampleMeaning};
  if(r.aliases.length)item.aliases=r.aliases;
  next.push(item);
}
assert.equal(next.length,expectedCount);
assert.equal(new Set(next.map(v=>v.id)).size,expectedCount);
assert.equal(new Set(next.map(v=>normalize(v.word))).size,expectedCount);
if(original.length===expectedCount)assert.deepEqual(original,next,'post-import dataset differs from manifest');
else if(!process.argv.includes('--check-only'))fs.writeFileSync(file,JSON.stringify(next,null,2)+'\n');
console.log(JSON.stringify({base:baseline.length,newWords:manifest.newWords.length,aliases:manifest.aliasUpdates.length,total:next.length,verbRelated:next.filter(v=>v.partOfSpeech.includes('動詞')).length,levels:Object.fromEntries([...new Set(next.map(v=>v.level))].map(l=>[l,next.filter(v=>v.level===l).length]))}));
