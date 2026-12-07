import test from 'node:test';
import assert from 'node:assert/strict';
import { validateStudentBinding, PRODUCTION_ORIGIN } from './production-browser-checks.mjs';
const valid = () => ({
  binding:{origin:PRODUCTION_ORIGIN,username:'synthetic@example.invalid',syntheticOnly:true,historyDownloadAuthorized:true},
  fixtures:{baseline:{tdfId:'tdf_'+ '1'.repeat(24)},math:{tdfId:'tdf_'+ '2'.repeat(24),mathElements:10},video:{tdfId:'tdf_'+ '3'.repeat(24)}},
  input:{username:'synthetic@example.invalid',password:'synthetic-test-only'},
});
test('binds the browser check to the explicitly authorized synthetic production account',()=>{
  const {binding,fixtures,input}=valid();
  assert.doesNotThrow(()=>validateStudentBinding(binding,fixtures,input));
  for(const change of [{origin:'https://staging.optimallearning.org'},{username:'another@example.invalid'},
    {syntheticOnly:false},{historyDownloadAuthorized:false}]) {
    assert.throws(()=>validateStudentBinding({...binding,...change},fixtures,input));
  }
});
test('rejects ambiguous or injectable fixture identities before browser startup',()=>{
  const {binding,fixtures,input}=valid();
  assert.throws(()=>validateStudentBinding(binding,{...fixtures,video:fixtures.baseline},input));
  assert.throws(()=>validateStudentBinding(binding,{...fixtures,baseline:{tdfId:'"] button'}},input));
  assert.throws(()=>validateStudentBinding(binding,{...fixtures,math:{...fixtures.math,mathElements:0}},input));
});
test('requires only fixtures selected by the frozen release policy',()=>{
  const {binding,fixtures,input}=valid();
  assert.doesNotThrow(()=>validateStudentBinding(binding,{baseline:fixtures.baseline},input,[]));
  assert.throws(()=>validateStudentBinding(binding,{baseline:fixtures.baseline},input,['media']));
  assert.doesNotThrow(()=>validateStudentBinding(binding,{baseline:fixtures.baseline,video:fixtures.video},input,['media']));
});
