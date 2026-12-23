import { test } from 'node:test';
import assert from 'node:assert/strict';
import {dateToDay, dayToDate, daysInclusive, rollingWindow, countStayDays} from '../src/index.js';
const i=(start,end)=>({start,end});
const window=i('2026-01-01','2026-01-31');
for(const value of ['2026-02-29','2024-02-30','2026-04-31','2026-13-01','2026-01-00','2026-01-32','0000-01-01','2026-1-01','2026-01-01T00:00:00Z','2026-01-01\n','',null,123,new Date()]){
  test('rejects invalid date '+String(value),()=>assert.throws(()=>dateToDay(value)));
}
for(const value of ['0001-01-01','1900-03-01','1970-01-01','2000-02-29','2024-02-29','9999-12-31']){
  test('round trip '+value,()=>assert.equal(dayToDate(dateToDay(value)),value));
}
test('epoch day',()=>assert.equal(dateToDay('1970-01-01'),0));
test('invalid day',()=>{for(const x of [NaN,Infinity,0.1,1e10,-1e10,'1']) assert.throws(()=>dayToDate(x));});
test('one day',()=>assert.equal(daysInclusive('2026-01-01','2026-01-01'),1));
test('leap day',()=>assert.equal(daysInclusive('2024-02-28','2024-03-01'),3));
test('century nonleap',()=>assert.equal(daysInclusive('1900-02-28','1900-03-01'),2));
test('DST unaffected',()=>assert.equal(daysInclusive('2026-03-07','2026-03-09'),3));
test('reverse days throws',()=>assert.throws(()=>daysInclusive('2026-01-02','2026-01-01')));
test('rolling one day',()=>assert.deepEqual(rollingWindow('2026-01-01',1),i('2026-01-01','2026-01-01')));
test('rolling across year',()=>assert.deepEqual(rollingWindow('2026-01-02',4),i('2025-12-30','2026-01-02')));
test('rolling underflow',()=>assert.throws(()=>rollingWindow('0001-01-01',2)));
test('rolling invalid integer',()=>{for(const v of [0,-1,2.5,NaN,'3',Infinity,1e10]) assert.throws(()=>rollingWindow('2026-01-01',v));});
test('empty stays',()=>assert.deepEqual(countStayDays([],window),{days:0,intervals:[],window}));
test('exact bounds',()=>assert.equal(countStayDays([window],window).days,31));
test('outside window',()=>assert.equal(countStayDays([i('2025-01-01','2025-12-31'),i('2026-02-01','2026-02-05')],window).days,0));
test('clips both sides',()=>assert.deepEqual(countStayDays([i('2025-12-01','2026-02-01')],window),{days:31,intervals:[window],window}));
test('overlap, duplicates, nested and adjacent',()=>assert.deepEqual(countStayDays([
 i('2026-01-06','2026-01-07'),i('2026-01-01','2026-01-05'),i('2026-01-03','2026-01-04'),i('2026-01-01','2026-01-05'),i('2026-01-04','2026-01-06')],window),{days:7,intervals:[i('2026-01-01','2026-01-07')],window}));
test('gaps remain',()=>assert.equal(countStayDays([i('2026-01-01','2026-01-03'),i('2026-01-05','2026-01-05')],window).days,4));
test('no mutation',()=>{const input=Object.freeze([Object.freeze(i('2026-01-04','2026-01-06')),Object.freeze(i('2026-01-01','2026-01-03'))]); const snap=JSON.stringify(input); countStayDays(input,Object.freeze(window)); assert.equal(JSON.stringify(input),snap);});
test('invalid array',()=>assert.throws(()=>countStayDays({},window)));
test('oversize array',()=>assert.throws(()=>countStayDays(new Array(10001),window)));
test('malformed interval',()=>{for(const v of [null,[],{start:'2026-01-01'},i('2026-01-04','2026-01-01')]) assert.throws(()=>countStayDays([v],window));});
test('malformed window',()=>assert.throws(()=>countStayDays([],i('2026-01-02','2026-01-01'))));
test('invalid outside-window record is not silently dropped',()=>assert.throws(()=>countStayDays([i('2025-02-30','2025-03-01')],window)));
test('deterministic generated interval cases match independent set enumeration',()=>{
 let seed=42; const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed;};
 const epoch=dateToDay('2026-01-01');
 for(let c=0;c<300;c++){
   const set=new Set(), stays=[];
   for(let j=0;j<20;j++){const a=(rnd()%61)-15,b=a+(rnd()%15); stays.push(i(dayToDate(epoch+a),dayToDate(epoch+b)));for(let d=Math.max(a,0);d<=Math.min(b,30);d++)set.add(d);}
   const result=countStayDays(stays,window);
   assert.equal(result.days,set.size);
   const actual=new Set(); for(const r of result.intervals)for(let d=dateToDay(r.start);d<=dateToDay(r.end);d++)actual.add(d-epoch);
   assert.deepEqual([...actual].sort((a,b)=>a-b),[...set].sort((a,b)=>a-b));
 }
});
