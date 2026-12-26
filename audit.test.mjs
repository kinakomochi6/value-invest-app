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

import {calculatePyo} from './lib/valueLogic.ts';

test('security gains cannot push stable net assets below the 5% floor', () => {
  const map = Object.fromEntries(Object.keys(ASSET_MULTIPLIERS).map(k => [k, 0]));
  const data = {
    'B/S_分析分類': {...map, '投資_投資有価証券':100, '純資_非支配株主持分':0},
    'B/S_分析分類バージョン':'1.0', 'B/S_検証状態':'verified',
    '★資産合計':100, '★負債合計':95, '時価総額_億':10
  };
  const base = calculatePyo(data);
  assert.equal(base.P_與, 2);
  for (const gain of [-10,0,10]) {
    const result = calculatePyo({...data,'有価証券_含み益_億':gain});
    assert.equal(result.有価証券_税金控除額,0);
    assert.equal(result.実質純資産,5);
    assert.equal(result.P_與,base.P_與);
  }
  const re = calculatePyo({...data,'不動産_時価_億':20,'不動産_簿価_億':10});
  assert.equal(re.調整済み不動産額,15.5);
});
