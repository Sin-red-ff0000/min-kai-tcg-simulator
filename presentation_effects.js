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

/* E05: procedural effects shared by cut-ins, board and UI. */
(function(root){'use strict';
const fx=root.PresentationEffects;
const svg=(host,color,draw)=>{
 const ns='http://www.w3.org/2000/svg',s=document.createElementNS(ns,'svg');
 s.setAttribute('viewBox','0 0 100 100');s.setAttribute('preserveAspectRatio','xMidYMid meet');
 Object.assign(s.style,{width:'100%',height:'100%',overflow:'visible',color});
 const node=(tag,attrs)=>{const n=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));s.append(n);return n;};
 draw(node);host.append(s);
};
const line=(n,d,w=2,o=1)=>n('path',{d,fill:'none',stroke:'currentColor','stroke-width':w,'stroke-linecap':'round','stroke-linejoin':'round',opacity:o});
const ring=(n,r,w=1,o=1)=>n('circle',{cx:50,cy:50,r,fill:'none',stroke:'currentColor','stroke-width':w,opacity:o});
Object.assign(fx.effects,{
 blade:(e,c)=>svg(e,c,n=>{n('path',{d:'M3 83 Q47 14 97 12 Q52 35 3 83Z',fill:'currentColor',opacity:.8});line(n,'M3 83 Q47 14 97 12',2);line(n,'M14 89 Q48 48 91 28',1,.5);}),
 shockwave:(e,c)=>svg(e,c,n=>{ring(n,46,2,.35);ring(n,38,4,.8);ring(n,30,1,.5);}),
 particles:(e,c)=>svg(e,c,n=>{for(let i=0;i<24;i++){const a=i*2.39996,r=8+(i*17%39);n('circle',{cx:50+Math.cos(a)*r,cy:50+Math.sin(a)*r,r:1+i%3*.6,fill:'currentColor',opacity:.35+i%5*.13});}}),
 magic_circle:(e,c)=>svg(e,c,n=>{ring(n,46,1.5);ring(n,40);ring(n,27,1,.65);for(let i=0;i<6;i++){const a=i*Math.PI/3;line(n,'M'+(50+Math.cos(a)*40)+' '+(50+Math.sin(a)*40)+' L'+(50+Math.cos(a+2*Math.PI/3)*40)+' '+(50+Math.sin(a+2*Math.PI/3)*40),1,.75);}for(let i=0;i<12;i++){const a=i*Math.PI/6;n('circle',{cx:50+Math.cos(a)*43,cy:50+Math.sin(a)*43,r:1.2,fill:'currentColor'});}}),
 lightning:(e,c)=>svg(e,c,n=>{const d='M58 2 L32 28 L53 35 L24 63 L47 66 L36 98 L79 51 L57 48 L76 20 L53 23 Z';n('path',{d,fill:'currentColor',opacity:.85});line(n,'M35 29 L15 42 L24 48 L4 67',1.5,.6);line(n,'M67 52 L89 64 L80 73 L98 84',1.5,.6);}),
 flame:(e,c)=>svg(e,c,n=>{n('path',{d:'M50 4 Q76 29 68 48 Q85 39 89 65 Q94 94 50 98 Q8 95 12 65 Q15 45 33 32 Q29 58 43 55 Q56 35 50 4Z',fill:'currentColor',opacity:.8});n('path',{d:'M49 50 Q69 72 59 94 Q34 100 32 82 Q32 69 49 50Z',fill:'white',opacity:.55});}),
 smoke:(e,c)=>svg(e,c,n=>{for(let i=0;i<9;i++)n('circle',{cx:22+i*7,cy:55+Math.sin(i*2)*13,r:12+i%3*5,fill:'currentColor',opacity:.09+i%3*.04});}),
 afterimage:(e,c)=>{for(let i=0;i<4;i++){const d=document.createElement('div');Object.assign(d.style,{position:'absolute',inset:'15% '+(8+i*12)+'% 15% '+(i*12)+'%',border:'2px solid '+c,transform:'skewX(-18deg)',opacity:String(.12+i*.12)});e.append(d);}},
 burst:(e,c)=>svg(e,c,n=>{for(let i=0;i<16;i++){const a=i*Math.PI/8;line(n,'M'+(50+Math.cos(a)*12)+' '+(50+Math.sin(a)*12)+' L'+(50+Math.cos(a)*48)+' '+(50+Math.sin(a)*48),i%2?1:3,.65);}}),
 glow:(e,c)=>{e.style.background='radial-gradient(ellipse at center,'+c+',transparent 70%)';}
});
Object.assign(fx.frames,{
 expand_fade:[{offset:0,transform:'scale(.25)',opacity:0},{offset:.18,opacity:1},{offset:1,transform:'scale(1.5)',opacity:0}],
 spin_reveal:[{offset:0,transform:'rotate(-90deg) scale(.65)',opacity:0},{offset:.25,opacity:1},{offset:.75,opacity:1},{offset:1,transform:'rotate(90deg) scale(1.1)',opacity:0}],
 strike:[{offset:0,transform:'translate(-35%,25%) scale(.7)',opacity:0},{offset:.25,transform:'translate(0,0) scale(1)',opacity:1},{offset:1,transform:'translate(35%,-25%) scale(1.15)',opacity:0}],
 rise_fade:[{offset:0,transform:'translateY(20%) scale(.8)',opacity:0},{offset:.2,opacity:1},{offset:1,transform:'translateY(-35%) scale(1.2)',opacity:0}],
 pulse_glow:[{offset:0,opacity:0},{offset:.3,opacity:1},{offset:.65,opacity:.65},{offset:1,opacity:0}]
});
})(globalThis);

/* 32A: lightweight procedural finishes, independent of card iframe. */
Object.assign(globalThis.PresentationEffects.effects,{
  metal32:(e,c)=>{e.style.background='repeating-linear-gradient(103deg,#ffffff12 0 1px,transparent 1px 4px),linear-gradient(0deg,#080910 0%, '+c+' 25%,#ffffffb0 48%,'+c+' 53%,#10121a 100%)';e.style.borderBlock='2px solid '+c;},
  damascus32:(e,c)=>{e.style.background='repeating-radial-gradient(ellipse at 15% 150%,transparent 0 5px,'+c+'66 6px 7px,transparent 8px 13px)';},
  prism32:(e,c)=>{e.style.background='linear-gradient(115deg,transparent 20%,#86eaff55 38%,#fff9 48%,#e79aff77 57%,transparent 75%)';},
  gunmetal32:(e,c)=>{e.style.background='repeating-linear-gradient(135deg,#ffffff15 0 1px,transparent 1px 5px),linear-gradient(90deg,#111521,'+c+',#111521)';e.style.clipPath='polygon(0 0,100% 50%,0 100%)';},
  rail32:(e,c)=>{e.style.background='linear-gradient(0deg,#101323,'+c+',#ffffff88,'+c+',#101323)';e.style.clipPath='polygon(0 0,100% 0,90% 100%,10% 100%)';e.style.borderBlock='2px solid #ffffffaa';},
  blade32:(e,c)=>{e.style.background='linear-gradient(0deg,transparent 0%,#10121a 18%,'+c+' 42%,#fff 52%,'+c+' 60%,transparent 100%)';e.style.clipPath='polygon(0 50%,12% 18%,100% 45%,88% 75%)';},
  gloss32:(e,c)=>{e.style.background='linear-gradient(110deg,transparent 35%,#ffffffbb 49%,transparent 58%)';}
});

Object.assign(globalThis.PresentationEffects.effects,{
  fan32:(e,c)=>{e.style.background='conic-gradient(from 215deg at 84% 50%,transparent 0deg,'+c+'99 18deg,transparent 21deg,'+c+'55 36deg,transparent 38deg,'+c+'aa 53deg,transparent 57deg,'+c+'44 90deg,transparent 130deg),radial-gradient(ellipse at 84% 50%,#fff9,transparent 38%)';},
  focus32:(e,c)=>{e.style.background='linear-gradient(0deg,#08141c,'+c+'88,#eaffff,'+c+'88,#08141c)';e.style.clipPath='polygon(0 0,100% 48%,100% 52%,0 100%,0 72%,85% 50%,0 28%)';},
  ripple32:(e,c)=>{e.style.border='3px solid '+c;e.style.borderRadius='50%';e.style.boxShadow='0 3px 0 #000,inset 0 1px 0 #fff';},
  crack32:(e,c)=>{const s=document.createElementNS('http://www.w3.org/2000/svg','svg');s.setAttribute('viewBox','0 0 340 140');s.setAttribute('preserveAspectRatio','none');s.style.width=s.style.height='100%';const p=document.createElementNS(s.namespaceURI,'path');p.setAttribute('d','M0 68L83 41L116 64L163 36L211 80L254 35L340 42M83 41L70 0M211 80L240 140');p.setAttribute('fill','none');p.setAttribute('stroke',c);p.setAttribute('stroke-width','1.8');s.append(p);e.append(s);},
  shard32:(e,c)=>{e.style.background='linear-gradient(135deg,#fff9 0%, '+c+' 24%,#192e40 49%,#d9faff 51%,#243b50 100%)';e.style.clipPath='polygon(0 18%,75% 0,100% 65%,35% 100%)';}
});

globalThis.PresentationEffects.effects.swiftBand58=(e,c)=>{e.style.background='linear-gradient(180deg,#f5c58c 0%,#a64a38 4%,#38191c 9%,#17121a 45%,#21141b 80%,#71332d 94%,#f5c58c 100%)';e.style.clipPath='polygon(0 12%,100% 0,100% 88%,0 100%)';const trim=document.createElement('div');Object.assign(trim.style,{position:'absolute',inset:'12% 0',borderBlock:'1px solid #eabf8588',transform:'skewY(-1deg)',background:'linear-gradient(120deg,#e5a26c22 0 13%,transparent 13% 87%,#e5a26c22 87%)'});e.append(trim);};
