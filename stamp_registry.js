(function(root){'use strict';
function resolveStamp(data,base){if(data.type!=='stamp')throw Error('Not a stamp');const resolve=s=>{if(typeof s!=='string'||!/^assets\/[\w.-]+\.(png|webp|jpe?g)$/i.test(s)||s.includes('..'))throw Error('Invalid stamp asset');return new URL(s,base).href;};return {...data,...(data.image?{image:resolve(data.image)}:{}),...(data.layers?{layers:data.layers.map(l=>l.type==='image'?{...l,src:resolve(l.src)}:{...l})}:{})};}
root.resolveStamp=resolveStamp;
})(globalThis);
