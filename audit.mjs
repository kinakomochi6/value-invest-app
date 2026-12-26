import {readFileSync} from 'node:fs';
import {calculatePyo} from './lib/valueLogic.ts';
import {pathToFileURL} from 'node:url';

// Accept private full snapshots only. The public list omits classification data.
export function adapt(input) {
  const record = x => x && typeof x === 'object' && !Array.isArray(x);
  if (!record(input) && !Array.isArray(input)) throw Error('invalid snapshot');
  const rows = Array.isArray(input) ? input : Object.entries(input).map(([code,data])=>({code,data}));
  if (!rows.length) throw Error('empty snapshot');
  return rows.map(row => {
    if (!record(row)) throw Error('invalid row');
    const {code, id, data, ...rest} = row;
    const raw = 'data' in row ? data : rest;
    if (!record(raw) || 'fields' in raw || 'bsReliability' in raw || 'pyo' in raw)
      throw Error('use complete untyped company data, not list API or Firestore REST fields');
    if (code != null && id != null && String(code)!==String(id))
      throw Error('ambiguous code');
    const key = String(code ?? id ?? '').trim().toUpperCase();
    if (!/^[0-9][0-9A-Z]{3}$/.test(key)) throw Error('invalid code');
    return {code:key, data:raw};
  });
}

export function stats(rows) {
  const primary={}, multiple={}, seen=new Set();
  let published=0;
  for(const {code,data} of rows){
    if(!code || !data || seen.has(String(code))) throw Error("invalid company");
    seen.add(String(code));
    const r=calculatePyo(data);
    if(r.P_與_計算可能){published++;continue}
    const rules=[
      ['bs_partial','partial判定'],['bs_quarantine','隔離され'],['bs_unknown','検証状態を確認'],
      ['no_map','大分類データが未反映'],['version','現在の計算方式に未対応'],
      ['assets','総資産が取得'],['liabilities','負債合計がマイナス'],['gap','大分類の資産合計'],
      ['market_cap','時価総額が取得'],['nonpositive','実質純資産が0以下'],['floor','わずかな分類差']
    ];
    const list=rules.filter(([,s])=>r.P_與_注意事項.some(w=>w.includes(s))).map(([k])=>k);
    if(list.includes('no_map') && data['B/S_分析分類']!=null)
      list[list.indexOf('no_map')]='incomplete_map';
    if(!list.length) list.push('unknown');
    primary[list[0]]=(primary[list[0]]??0)+1;
    for(const k of list)multiple[k]=(multiple[k]??0)+1;
  }
  return {total:seen.size,published,held:seen.size-published,primary,multiple};
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  console.log(JSON.stringify(stats(adapt(JSON.parse(readFileSync(0,'utf8')))),null,2));
}
