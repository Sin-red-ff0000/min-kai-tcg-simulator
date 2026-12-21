"""E06: validate, package and install data-only presentations. Python 3 + Pillow."""
import argparse, json, re, zipfile, tempfile, shutil, os, math
from pathlib import Path, PurePosixPath
from PIL import Image
ROOT=Path(__file__).resolve().parent.parent
PRESETS=set('slide_right_to_left pop static sweep blink ghost swift heavy regal calm phase stamp_shake'.split())
EFFECTS=set('frame streaks shine flash ornament rings circuit slash fracture radiance chevron horizon'.split())
LIMIT=5*1024*1024

def require(ok,msg):
 if not ok: raise ValueError(msg)
def load(p):
 def pairs(items):
  d={}
  for k,v in items:
   require(k not in d,'duplicate JSON key: '+k);d[k]=v
  return d
 return json.loads(p.read_text(encoding='utf-8'),object_pairs_hook=pairs,parse_constant=lambda x: (_ for _ in ()).throw(ValueError(x)))
def dump(p,d): p.write_text(json.dumps(d,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
def asset(s,base):
 require(isinstance(s,str) and re.fullmatch(r'assets/[A-Za-z0-9_-]+\.(png|webp|jpg|jpeg)',s),'invalid asset path')
 p=base/s;require(p.is_file() and p.resolve().is_relative_to(base.resolve()),'missing or unsafe asset: '+s)
 require(p.stat().st_size<=LIMIT,'asset too large')
 with Image.open(p) as im:
  require(im.format=={'png':'PNG','webp':'WEBP','jpg':'JPEG','jpeg':'JPEG'}[p.suffix[1:]],'image format mismatch')
  require(max(im.size)<=2048 and getattr(im,'n_frames',1)==1,'image must be static and <=2048px');im.verify()
 return s

def validate(d,base):
 require(isinstance(d,dict),'object required');t=d.get('type');require(t in ('cutin','stamp'),'invalid type')
 require(type(d.get('formatVersion')) is int and d['formatVersion']==1,'unsupported formatVersion')
 require(isinstance(d.get('id'),str) and re.fullmatch(t+r'_[a-z0-9_]{1,64}',d['id']),'invalid id')
 require(isinstance(d.get('name'),str) and 0<len(d['name'].strip())<=80,'invalid name')
 dur=d.get('durationMs');require(type(dur) is int and 1000<=dur<=2000,'duration must be 1000–2000ms')
 require(type(d.get('revision',1)) is int and d.get('revision',1)>=1,'invalid revision')
 require(set(d)<=set('formatVersion id revision type name durationMs preset layers image color'.split()),'unknown top-level field')
 require(d.get('preset','pop' if t=='stamp' else 'slide_right_to_left') in PRESETS,'unknown preset')
 assets=set()
 if 'image' in d: assets.add(asset(d['image'],base))
 if 'color' in d: require(isinstance(d['color'],str) and re.fullmatch(r'#[0-9a-fA-F]{6}',d['color']),'invalid color')
 layers=d.get('layers',[]);require(isinstance(layers,list) and len(layers)<=32 and ('layers' not in d or len(layers)>0),'invalid layers')
 for l in layers:
  require(isinstance(l,dict) and l.get('type') in ('band','text','image','effect'),'invalid layer type')
  require(set(l)<=set('type color light height opacity preset effect delay text font fontSize spacing outline src y'.split()),'unknown layer field')
  require(l.get('preset',d.get('preset','pop' if t=='stamp' else 'slide_right_to_left')) in PRESETS,'unknown layer preset')
  for k,lo,hi in [('height',1,100),('y',0,100),('opacity',0,1),('fontSize',1,30),('delay',0,dur-1)]:
   if k in l: require(type(l[k]) in (int,float) and math.isfinite(l[k]) and lo<=l[k]<=hi,'invalid '+k)
  for k in ('color','light'):
   if k in l: require(isinstance(l[k],str) and re.fullmatch(r'#[0-9a-fA-F]{6}',l[k]),'invalid '+k)
  if l['type']=='effect': require(l.get('effect') in EFFECTS,'unknown effect')
  if l['type']=='text': require(isinstance(l.get('text'),str) and 0<len(l['text'])<=120,'invalid text')
  if l['type']=='image': assets.add(asset(l.get('src'),base))
  if 'font' in l: require(l['font'] in ('sans','serif'),'invalid font')
  if 'spacing' in l: require(l['spacing'] in ('wide','normal'),'invalid spacing')
  if 'outline' in l: require(type(l['outline']) is bool,'invalid outline')
 require(len(assets)<=24 and sum((base/s).stat().st_size for s in assets)<=LIMIT,'asset budget exceeded')
 return assets

def scan(root):
 ids=set();count=0
 for folder,t in [('cutins','cutin'),('stamps','stamp')]:
  base=root/folder;r=load(base/'registry.json');require(r.get('formatVersion')==1 and isinstance(r.get('items'),list),'invalid registry')
  for e in r['items']:
   require(re.fullmatch(r'[a-zA-Z0-9_-]+\.json',e['path']),'invalid registry path');d=load(base/e['path']);validate(d,base)
   require(d['type']==t and d['id']==e['id'] and d['id'] not in ids,'registry mismatch or duplicate id');require(e.get('name',d['name'])==d['name'],'registry name mismatch');ids.add(d['id']);count+=1
 return count

def pack(source,out):
 d=load(source);assets=validate(d,source.parent);require(not out.exists(),'output already exists')
 with zipfile.ZipFile(out,'x',zipfile.ZIP_DEFLATED) as z:
  z.write(source,'presentation.json')
  for s in sorted(assets):z.write(source.parent/s,s)

def install(package,root,dry=False):
 scan(root)
 with tempfile.TemporaryDirectory() as td:
  base=Path(td)
  with zipfile.ZipFile(package) as z:
   infos=z.infolist();require(len(infos)<=25 and sum(i.file_size for i in infos)<=LIMIT+65536,'package limit exceeded');seen=set()
   for i in infos:
    n=i.filename;require(n not in seen and (n=='presentation.json' or re.fullmatch(r'assets/[A-Za-z0-9_-]+\.(png|webp|jpg|jpeg)',n)),'unsafe or duplicate ZIP entry');seen.add(n)
    p=base/n;p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes(z.read(i))
  d=load(base/'presentation.json');assets=validate(d,base);require(seen==assets|{'presentation.json'},'unexpected package files')
  target=root/('cutins' if d['type']=='cutin' else 'stamps');reg=target/'registry.json';r=load(reg);require(all(e['id']!=d['id'] for e in r['items']),'duplicate id; updates not supported')
  filename=d['id']+'.json';dest=target/filename;require(not dest.exists(),'destination exists')
  mapping={s:'assets/'+d['id']+'_'+Path(s).name for s in assets}
  for s in mapping.values():require(not (target/s).exists(),'asset collision')
  if 'image' in d:d['image']=mapping[d['image']]
  for l in d.get('layers',[]):
   if l['type']=='image':l['src']=mapping[l['src']]
  r['items'].append({'id':d['id'],'name':d['name'],'path':filename})
  if dry:return d['id']
  created=[];old=reg.read_bytes();tmp=target/'.registry.e06.tmp';require(not tmp.exists(),'temporary registry exists')
  try:
   for s,n in mapping.items():
    p=target/n;p.parent.mkdir(exist_ok=True);created.append(p);shutil.copyfile(base/s,p)
   created.append(dest);dump(dest,d);dump(tmp,r);os.replace(tmp,reg);scan(root)
  except BaseException:
   reg.write_bytes(old);tmp.unlink(missing_ok=True)
   for p in created:p.unlink(missing_ok=True)
   raise
  return d['id']

def main():
 p=argparse.ArgumentParser();p.add_argument('--root',type=Path,default=ROOT);sub=p.add_subparsers(dest='cmd',required=True);sub.add_parser('validate');a=sub.add_parser('pack');a.add_argument('source',type=Path);a.add_argument('output',type=Path);a=sub.add_parser('install');a.add_argument('package',type=Path);a.add_argument('--dry-run',action='store_true');a=sub.add_parser('check');a.add_argument('source',type=Path)
 a=p.parse_args()
 try:
  if a.cmd=='validate': print('PASS:',scan(a.root),'registered presentations')
  elif a.cmd=='pack':pack(a.source,a.output);print('PASS: package created')
  elif a.cmd=='check':validate(load(a.source),a.source.parent);print('PASS: valid data')
  else:print('PASS:',install(a.package,a.root,a.dry_run),'dry-run' if a.dry_run else 'installed')
 except Exception as e:p.exit(1,'ERROR: '+str(e)+'\n')
if __name__=='__main__':main()
