#!/usr/bin/env node
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const review = require('../docs/jp-04-verb-review.json');
const isVerb = w => ['動詞','名詞/する動詞','名詞／する動詞'].includes(w.partOfSpeech);
const normalize = w => ({word: w.word + (w.partOfSpeech !== '動詞' ? 'する' : ''), kana: w.kana + (w.partOfSpeech !== '動詞' ? 'する' : '')});
function build(vocabulary) {
  const source = vocabulary.filter(isVerb);
  const byId = new Map(source.map(w=>[w.id,w]));
  assert.equal(byId.size, source.length);
  const derived = new Map(review.derivedForms.map(r=>[r.id,r]));
  const aliases = new Map(review.spellingMerges.map(r=>[r.otherId,r.canonicalId]));
  const expressions = new Set(review.expressionIds);
  for (const [id, r] of Object.entries(review.ruReview)) {
    const w=byId.get(Number(id));
    assert(w && w.word===r.word && w.kana===r.kana, 'Stale る review: '+id);
  }
  for (const r of derived.values()) {
    assert.equal(byId.get(r.id)?.word,r.word);
    assert.equal(byId.get(r.baseId)?.word,r.baseWord);
    assert(!derived.has(r.baseId));
  }
  for (const [other, canonical] of aliases) {
    assert(byId.has(other) && byId.has(canonical));
    assert.equal(byId.get(other).kana,byId.get(canonical).kana);
    assert(!derived.has(other) && !derived.has(canonical) && !aliases.has(canonical));
  }
  function group(w) {
    if (w.partOfSpeech !== '動詞' || w.word.endsWith('する')) return 'suru';
    if (w.word.endsWith('る')) {
      assert(review.ruReview[w.id], 'Unreviewed る verb: '+w.word);
      return review.ruReview[w.id].group;
    }
    assert(/[うくぐすつぬぶむ]$/.test(w.word) && /[うくぐすつぬぶむ]$/.test(w.kana), 'Unexpected ending: '+w.word);
    return 'godan';
  }
  const entries = new Map();
  const baseIds = new Map();
  for (const w of source) {
    if (derived.has(w.id)) continue;
    const c = byId.get(aliases.get(w.id) || w.id);
    const n = normalize(c);
    const key = JSON.stringify([n.word,n.kana]);
    const g = group(w);
    assert.equal(g,group(c));
    if (!entries.has(key)) entries.set(key,{id:c.id,...n,group:g,kind:review.reviewOnly[c.id]?'review':expressions.has(c.id)?'expression':'base',sourceIds:[],levels:[],meanings:[],aliases:[],specialRules:review.specialRules[c.id]||[]});
    const entry = entries.get(key);
    assert.equal(entry.group,g);
    entry.sourceIds.push(w.id);
    entry.levels.push(w.level);
    entry.meanings.push(w.meaning);
    if (normalize(w).word!==n.word) entry.aliases.push(normalize(w).word);
    for (const a of w.aliases||[]) entry.aliases.push(a+(w.partOfSpeech!=='動詞'?'する':''));
    baseIds.set(w.id,entry.id);
  }
  const unique = values=>[...new Set(values)];
  const list=[...entries.values()].map(e=>({...e,levels:unique(e.levels),meanings:unique(e.meanings),aliases:unique(e.aliases).filter(a=>a!==e.word)})).sort((a,b)=>a.id-b.id);
  const derivedForms = [...derived.values()].map(r=>({...r,baseId:baseIds.get(r.baseId)}));
  for (const r of derivedForms) assert(r.baseId!==undefined);
  const stats={sourceCount:source.length,derivedCount:derivedForms.length,mergedCount:source.length-derivedForms.length-list.length,totalEntries:list.length,groups:{},kinds:{},baseGroups:{}};
  for (const e of list) {
    const g = ['suru','kuru'].includes(e.group)?'irregular':e.group;
    stats.groups[g]=(stats.groups[g]||0)+1;
    stats.kinds[e.kind]=(stats.kinds[e.kind]||0)+1;
    if(e.kind==='base') stats.baseGroups[g]=(stats.baseGroups[g]||0)+1;
  }
  return {schemaVersion:1,stats,entries:list,derivedForms};
}
function serialize(data) {
  // One entry per line keeps changes reviewable and the artifact compact.
  return '{\n  "schemaVersion": 1,\n  "stats": '+JSON.stringify(data.stats)+',\n  "entries": [\n'+data.entries.map(e=>'    '+JSON.stringify(e)).join(',\n')+'\n  ],\n  "derivedForms": [\n'+data.derivedForms.map(e=>'    '+JSON.stringify(e)).join(',\n')+'\n  ]\n}\n';
}
if(require.main===module){
  const result=build(require('../vocabulary.json'));
  const output=path.join(root,'japaneseVerbDictionary.json');
  const serialized=serialize(result);
  if(process.argv.includes('--check')) assert.equal(fs.readFileSync(output,'utf8'),serialized,'Generated dictionary is stale');
  else fs.writeFileSync(output,serialized);
  console.log(JSON.stringify(result.stats,null,2));
}
module.exports={build,serialize,isVerb};
