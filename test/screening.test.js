import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateRule, screenStay } from '../src/index.js';
const rule=Object.freeze({id:'synthetic',version:'1',jurisdiction:'DEMO',kind:'synthetic',sourceReference:'fictional',effectiveFrom:'2026-01-01',effectiveTo:'2026-12-31',windowDays:30,thresholdDays:10});
const input=Object.freeze({jurisdiction:'DEMO',asOf:'2026-03-31',historyComplete:true,stays:[{start:'2026-03-22',end:'2026-03-31'}]});
function review(result,reason){assert.equal(result.status,'review_required');assert.equal(result.reason,reason);assert.equal(result.days,null);assert.equal(result.window,null);assert.deepEqual(result.intervals,[]);}
test('valid metadata',()=>assert.deepEqual(validateRule(rule),[]));
test('threshold equality',()=>{const r=screenStay(input,rule);assert.equal(r.status,'threshold_reached');assert.equal(r.days,10);assert.equal(r.rule.sourceReference,'fictional');assert.deepEqual(r.window,{start:'2026-03-02',end:'2026-03-31'});});
test('above threshold',()=>assert.equal(screenStay(input,{...rule,thresholdDays:9}).status,'threshold_reached'));
test('below threshold never compliance clearance',()=>{const r=screenStay(input,{...rule,thresholdDays:11});assert.equal(r.status,'below_threshold');assert.match(r.disclaimer,/not a legal/);});
test('known empty history',()=>assert.equal(screenStay({...input,stays:[]},rule).days,0));
test('missing input',()=>review(screenStay(null,rule),'invalid_input'));
test('unknown rule',()=>review(screenStay(input,null),'invalid_rule'));
for(const [field,value] of [['jurisdiction',''],['asOf','2026-02-30'],['historyComplete',false],['historyComplete','true'],['historyComplete',undefined],['stays',undefined],['stays',{}]]){
 test('review invalid input '+field+String(value),()=>review(screenStay({...input,[field]:value},rule),'incomplete_or_invalid_input'));
}
for(const [field,value] of [['id',null],['version',' '],['jurisdiction',42],['sourceReference',''],['sourceReference','x'.repeat(2049)],['kind','unreviewed'],['effectiveFrom','bad'],['effectiveTo','2025-01-01'],['effectiveTo','bad'],['windowDays',0],['windowDays',3661],['thresholdDays',0],['thresholdDays',31],['thresholdDays',1.2]]){
 test('invalid rule '+field+String(value).slice(0,8),()=>review(screenStay(input,{...rule,[field]:value}),'invalid_rule'));
}
test('jurisdiction mismatch',()=>review(screenStay({...input,jurisdiction:'OTHER'},rule),'jurisdiction_mismatch'));
test('before effective date',()=>review(screenStay({...input,asOf:'2025-12-31'},rule),'rule_not_effective'));
test('after effective date',()=>review(screenStay({...input,asOf:'2027-01-01'},rule),'rule_not_effective'));
test('effective endpoints inclusive',()=>{for(const asOf of [rule.effectiveFrom,rule.effectiveTo]) assert.notEqual(screenStay({...input,asOf,stays:[]},rule).status,'review_required');});
test('missing stay end',()=>review(screenStay({...input,stays:[{start:'2026-03-01'}]},rule),'invalid_stay_intervals_or_window'));
test('window underflow',()=>review(screenStay({...input,asOf:'0001-01-01'},{...rule,effectiveFrom:'0001-01-01'}),'invalid_stay_intervals_or_window'));
test('future days clipped',()=>assert.equal(screenStay({...input,stays:[{start:'2026-03-31',end:'2026-04-05'}]},rule).days,1));
test('open effective date and caller provenance',()=>{const result=screenStay(input,{...rule,effectiveTo:null,kind:'caller-supplied'});assert.equal(result.rule.effectiveTo,null);assert.equal(result.rule.kind,'caller-supplied');});
test('input and rule unchanged',()=>{const a=JSON.stringify(input),b=JSON.stringify(rule);screenStay(input,rule);assert.equal(JSON.stringify(input),a);assert.equal(JSON.stringify(rule),b);});
