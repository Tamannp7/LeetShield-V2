import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeCode } from '../src/utils/codeNormalizer';
import { compareNormalized } from '../src/services/similarityService';
import { compareCodePair } from '../../frontend/src/services/demoSimilarity';
const cases=[
 ['cpp','int f(){return 1;}','int f() { return 1; }'],
 ['cpp','int f(int x){return x+1;}','int g(int y){return y+1;}'],
 ['cpp','int f(){return 1;}','int f(){ int x=2; return x;}'],
 ['python','def f(x):\n    if x:\n        return 1\n    return 0','def f(x):\n    if x:\n        return 1\n        return 0'],
 ['javascript','function f(){ return\n1; }','function f(){ return 1; }'],
 ['java','class A { int f() { return 2; } }','class A { int f() { return 3; } }'],
];
test('browser demo uses same normalizer and lexical similarity thresholds as backend',()=>{
 for(const [lang,a,b] of cases){
  const expected=compareNormalized(normalizeCode(a,lang),normalizeCode(b,lang));
  const result=compareCodePair(a,b,lang);
  assert.equal(result.score,expected,lang);
  assert.equal(result.classification,expected===100?'EXACT_DUPLICATE':expected>=85?'HIGHLY_SIMILAR':expected>=55?'MODIFIED_SOLUTION':'NEW_SOLUTION');
 }
 assert.throws(()=>compareCodePair('','x','cpp'));
 assert.throws(()=>compareCodePair('x','y','Unknown'));
});
