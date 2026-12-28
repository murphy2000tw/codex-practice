#!/usr/bin/env node
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const m=require('../docs/jp-03-reviewed-import.json'),v=require('../vocabulary.json');
const a=fs.readFileSync('script.js','utf8');
function fn(start,end){const i=a.indexOf('function '+start+'('),j=a.indexOf('function '+end+'(',i);assert(i>=0&&j>i);return a.slice(i,j);}
const ctx={vocabulary:v};vm.createContext(ctx);
vm.runInContext(fn('normalizeSearchText','grammarMatchesSearch')+fn('getPartOfSpeechValues','getWordsForCategory')+fn('findVocabularyExactMatch','getReadingInflectionLookup'),ctx);
const get=(word)=>v.find(x=>x.word===word);
assert.equal(v.length,3580);
assert.equal(new Set(v.map(x=>x.id)).size,v.length);
assert.equal(new Set(v.map(x=>x.word)).size,v.length);
for(const [i,x] of m.newWords.entries()){
 const w=get(x.word);assert(w);assert.equal(w.id,3397+i);assert.equal(w.level,'補充');
 assert(ctx.wordMatchesSearch(w,x.word.toLocaleLowerCase()));assert(ctx.wordMatchesSearch(w,x.kana));
 assert.equal(ctx.findVocabularyExactMatch(w.word,w.kana).id,w.id);
 assert(ctx.wordMatchesPartOfSpeech(w,[x.partOfSpeech.split(/[／/]/)[0]]));
}
for(const x of m.aliasUpdates){const w=v.find(x2=>x2.id===x.id);assert(w);for(const alias of x.aliases)assert(ctx.wordMatchesSearch(w,alias));}
for(const [a,b] of [['風','風邪'],['鳴る','なる'],['瓶','便'],['咳','席'],['伸びる','延びる'],['登る','上る']]){
 assert(get(a)&&get(b));assert.equal(get(a).kana,get(b).kana);assert.notEqual(get(a).meaning,get(b).meaning);assert.notEqual(get(a).id,get(b).id);
}
assert.equal(v.filter(x=>x.level==='補充').length,339);
assert.equal(v.filter(x=>x.partOfSpeech.includes('動詞')).length,635);
const source=fs.readFileSync('japanese/index.html','utf8');assert(source.includes('window.JAPANESE_VOCABULARY_URL = "../vocabulary.json?v=3";'),'cache token stale');
const lines=fs.readFileSync('docs/jp-03-review-dispositions.tsv','utf8').trimEnd().split('\n');assert.equal(lines.length,1310);assert(!lines.some(l=>l.split('\t')[2]==='defer-context'&&l.split('\t')[1]==='unmatched'));
console.log('JP-03 vocabulary, search/alias, reading exact lookup, POS, counters, review and cache checks passed.');
