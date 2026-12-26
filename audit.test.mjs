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
import {adapt} from './audit.mjs';

test('accept keyed, wrapped and flat snapshots; reject public projections',()=>{
  const data={'B/S_検証状態':'partial'};
  const rows=[{code:'123A',data}];
  assert.deepEqual(adapt({'123A':data}), rows);
  assert.deepEqual(adapt([{id:'123a',...data}]), rows);
  assert.deepEqual(adapt(rows), rows);
  assert.throws(()=>adapt([{code:'123A',pyo:'-'}]));
  assert.throws(()=>adapt([]));
  assert.throws(()=>stats(adapt([...rows,{id:'123a',data}])));
});

test('reason mapping matches actual calculatePyo warnings',()=>{
  const base={'B/S_検証状態':'verified','B/S_分析分類バージョン':'1.0',
    '★資産合計':100,'★負債合計':10,'時価総額_億':100,
    'B/S_分析分類':{...Object.fromEntries(Object.keys(ASSET_MULTIPLIERS).map(k=>[k,0])),
      '純資_非支配株主持分':0,'流動_現金及び預金':100}};
  for(const [reason,field,value] of [
    ['bs_quarantine','B/S_検証状態','quarantined'],['bs_unknown','B/S_検証状態',null],
    ['assets','★資産合計',0],['liabilities','★負債合計',-1],
    ['version','B/S_分析分類バージョン','0'],['gap','★資産合計',102],
    ['market_cap','時価総額_億',0],['nonpositive','★負債合計',100],['floor','★負債合計',96]
  ]) {
    const r=stats([{code:'x',data:{...base,[field]:value}}]);
    assert.equal(r.multiple[reason],1,reason);
    assert.equal(r.held,1);
  }
});
