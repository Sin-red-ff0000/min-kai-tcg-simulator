/* E02: reusable decorative layers, no external dependencies. */
(function(root){'use strict';
const effects={
 frame:(e,c)=>{e.style.borderBlock=`2px solid ${c}`;e.style.boxShadow=`inset 0 0 0 5px #ffffff18,0 0 12px ${c}`;},
 streaks:(e,c)=>{e.style.background=`repeating-linear-gradient(165deg,transparent 0 24px,${c}55 25px 27px,transparent 28px 42px)`;},
 shine:(e,c)=>{e.style.background=`linear-gradient(110deg,transparent 35%,${c}99 49%,transparent 62%)`;},
 flash:(e,c)=>{e.style.background=`linear-gradient(90deg,transparent,${c},transparent)`;},
 ornament:(e,c)=>{for(const x of [12,88]){const d=document.createElement('div');Object.assign(d.style,{position:'absolute',left:x+'%',top:'50%',width:'min(24cqh,12cqw)',aspectRatio:'1',border:`2px solid ${c}`,transform:'translate(-50%,-50%) rotate(45deg)',boxShadow:`inset 0 0 0 5px #ffffff22`});e.append(d);}},
 rings:(e,c)=>{for(const s of [65,85,105]){const d=document.createElement('div');Object.assign(d.style,{position:'absolute',left:'50%',top:'50%',height:s+'%',aspectRatio:'1',border:`1px solid ${c}`,borderRadius:'50%',transform:'translate(-50%,-50%)'});e.append(d);}}
};
const frames={sweep:[{transform:'translateX(100%)',opacity:0},{offset:.2,opacity:.7},{offset:.8,opacity:.7},{transform:'translateX(-100%)',opacity:0}],blink:[{opacity:0},{offset:.12,opacity:1},{offset:.4,opacity:0},{opacity:0}],ghost:[{transform:'translateX(125%) scale(1.1)',opacity:0},{offset:.2,transform:'translateX(10%) scale(1.05)',opacity:.5},{offset:.4,transform:'translateX(0%)',opacity:0},{opacity:0}]};
root.PresentationEffects={effects,frames,make({name,color='#174687',light='#a3d4ff',durationMs=1500,ornament='rings'}){return {type:'cutin',name,durationMs,layers:[{type:'band',color,light},{type:'effect',effect:'streaks',color:light,opacity:.5},{type:'effect',effect:ornament,color:light,opacity:.45},{type:'effect',effect:'frame',color:light},{type:'text',text:name,color:light,preset:'ghost',opacity:.55},{type:'text',text:name,light},{type:'effect',effect:'shine',color:light,preset:'sweep',delay:280,opacity:.55},{type:'effect',effect:'flash',color:light,preset:'blink',delay:230,opacity:.24}]};}};
})(globalThis);

/* E03: static decorative motifs, moving with the band. */
(function(root){'use strict';
const fx=root.PresentationEffects;
const motifs={
 circuit:(e,c)=>{e.style.background=`linear-gradient(90deg,transparent 8%,${c}33 8% 9%,transparent 9% 91%,${c}33 91% 92%,transparent 92%),repeating-linear-gradient(90deg,transparent 0 12%,${c}22 12% 12.4%,transparent 12.4% 20%),linear-gradient(0deg,transparent 17%,${c}44 17% 19%,transparent 19% 81%,${c}44 81% 83%,transparent 83%)`;},
 slash:(e,c)=>{e.style.background=`linear-gradient(159deg,transparent 0 22%,${c}55 22.4% 24%,transparent 24.4% 29%,${c}22 29% 35%,transparent 35%),linear-gradient(159deg,transparent 67%,${c}99 67.4% 68%,transparent 68.5% 74%,${c}33 74% 80%,transparent 80%)`;},
 fracture:(e,c)=>{e.style.background=`repeating-linear-gradient(128deg,transparent 0 16%,${c}55 16.2% 16.5%,transparent 16.8% 30%),repeating-linear-gradient(48deg,transparent 0 15%,${c}44 15.3% 15.5%,transparent 15.8% 29%)`;},
 radiance:(e,c)=>{e.style.background=`conic-gradient(from 5deg at 50% 50%,transparent 0deg,${c}22 7deg,transparent 14deg,transparent 35deg,${c}44 41deg,transparent 48deg,transparent 95deg,${c}33 98deg,transparent 102deg,transparent 140deg,${c}33 146deg,transparent 152deg,transparent 200deg,${c}44 207deg,transparent 213deg,transparent 260deg,${c}33 267deg,transparent 274deg,transparent 360deg)`;},
 chevron:(e,c)=>{e.style.background=`linear-gradient(135deg,transparent 15%,${c}55 15% 17%,transparent 17% 20%,${c}22 20% 26%,transparent 26%),linear-gradient(315deg,transparent 15%,${c}55 15% 17%,transparent 17% 20%,${c}22 20% 26%,transparent 26%)`;},
 horizon:(e,c)=>{e.style.background=`linear-gradient(0deg,transparent 22%,${c}40 22% 24%,transparent 24% 76%,${c}40 76% 78%,transparent 78%),linear-gradient(90deg,${c}33,transparent 23% 77%,${c}33)`;}
};
Object.assign(fx.effects,motifs);
const slide=(inAt,outAt,drift=2,scale=1)=>[
 {offset:0,transform:`translateX(120%) scale(${scale})`,opacity:0,easing:'cubic-bezier(.12,.8,.2,1)'},
 {offset:inAt,transform:`translateX(${drift}%) scale(1)`,opacity:1},
 {offset:outAt,transform:`translateX(-${drift}%) scale(1)`,opacity:1,easing:'cubic-bezier(.7,0,.9,.4)'},
 {offset:1,transform:'translateX(-120%) scale(1)',opacity:0}
];
Object.assign(fx.frames,{swift:slide(.16,.73,3,1),heavy:slide(.24,.78,1,1.1),regal:slide(.24,.82,1,1.15),calm:slide(.26,.71,0,1),phase:slide(.19,.79,2,1)});
// Engine loads after this file, including the new presets.
})(globalThis);
Object.assign(globalThis.PresentationEffects.frames,{stamp_shake:[{offset:0,transform:'scale(.6)',opacity:0},{offset:.18,transform:'scale(1.1) rotate(-9deg)',opacity:1},{offset:.30,transform:'scale(1) rotate(9deg)',opacity:1},{offset:.43,transform:'rotate(-5deg)',opacity:1},{offset:.55,transform:'rotate(0deg)',opacity:1},{offset:.85,opacity:1},{offset:1,transform:'scale(.95)',opacity:0}]});
