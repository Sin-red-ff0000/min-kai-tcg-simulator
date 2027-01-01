
(function(root){'use strict';
const LIMIT=2048, VERSION=1;
function validate(p,catalog){
 if(!p||typeof p!=='object'||Array.isArray(p)||p.v!==VERSION||p.type!=='cutin' ||typeof p.id!=='string'||p.id.length>100)throw Error('演出信号が不正');
 const d=catalog.get(p.id);if(!d)throw Error('未対応の演出ID');
 if(p.rev!==d.revision)throw Error('演出バージョン不一致');
 const fixed=root.CutinVariable.fixed.has(d.id);
 if(fixed)return {v:VERSION,type:'cutin',id:d.id,rev:d.revision};
 const c=p.custom;if(!c||typeof c!=='object'||Array.isArray(c))throw Error('編集設定が不正');
 for(const [k,n] of [['ja',40],['en',64]])if(typeof c[k]!=='string'||[...c[k]].length>n)throw Error('文字設定が不正');
 if(!['both','ja','en'].includes(c.mode)||!/^#[0-9a-f]{6}$/i.test(c.color)||!/^#[0-9a-f]{6}$/i.test(c.primary)||typeof c.recolor!=='boolean'||!Number.isFinite(c.opacity)||c.opacity<10||c.opacity>100||!Number.isFinite(c.size)||c.size<8||c.size>30)throw Error('表示設定が不正');
 return {v:VERSION,type:'cutin',id:d.id,rev:d.revision,custom:root.CutinVariable.settings({...d,custom:c})};
}
function encode(d,catalog){const base=catalog.get(d.id);if(!base)throw Error('未対応の演出ID');const p={v:VERSION,type:'cutin',id:base.id,rev:base.revision};if(!root.CutinVariable.fixed.has(base.id))p.custom=root.CutinVariable.settings({...base,custom:d.custom});const s=JSON.stringify(validate(p,catalog));if(new TextEncoder().encode(s).length>LIMIT)throw Error('信号サイズ超過');return s}
function decode(s,catalog){if(typeof s!=='string'||new TextEncoder().encode(s).length>LIMIT)throw Error('信号サイズ超過');const p=validate(JSON.parse(s),catalog),d=catalog.get(p.id);return p.custom?{...d,custom:p.custom}:d}
root.CutinSync={encode,decode,limit:LIMIT,version:VERSION};
})(globalThis);
