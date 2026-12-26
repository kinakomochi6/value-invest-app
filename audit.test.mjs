import {ASSET_MULTIPLIERS} from './lib/valueLogic.ts';
import test from 'node:test';
import assert from 'node:assert/strict';
import {stats} from './audit.mjs';
test('hold and multiple reasons',()=>{
  const s=stats([{code:'a',data:{'B/S_検証状態':'partial'}}]);
  assert.equal(s.primary.bs_partial,1);
  assert.equal(s.multiple.no_map,1);
  assert.equal(s.held,1);
});
test('duplicate',()=>assert.throws(()=>stats([1,1].map(code=>({code,data:{}})))));
test('published',()=>{
  const data={'B/S_検証状態':'verified','B/S_分析分類':{...Object.fromEntries(Object.keys(ASSET_MULTIPLIERS).map(k=>[k,0])),'純資_非支配株主持分':0,'流動_現金及び預金':100},
    'B/S_分析分類バージョン':'1.0','★資産合計':100,'★負債合計':10,'時価総額_億':100};
  assert.equal(stats([{code:'x',data}]).published,1);
});
test('incomplete',()=>{
  const s=stats([{code:'a',data:{'B/S_検証状態':'verified','B/S_分析分類':{}}}]);
  assert.equal(s.primary.incomplete_map,1);
});
