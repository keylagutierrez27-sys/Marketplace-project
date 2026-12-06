"""Deterministic local resizing/format conversion of the supplied logo. No network."""
from pathlib import Path
import argparse,json,hashlib,shutil
from PIL import Image
ROOT=Path(__file__).resolve().parents[1]
def generate(source:Path):
    out=ROOT/'apps/web/public/brand';out.mkdir(parents=True,exist_ok=True)
    target=out/'unimarket-logo.png'
    if source.resolve()!=target.resolve():shutil.copy2(source,target)
    image=Image.open(target).convert('RGBA')
    if image.width!=image.height:raise ValueError('Logo must be square; no crop or redesign is performed.')
    for size,name in [(16,'favicon-16x16.png'),(32,'favicon-32x32.png'),(48,'favicon-48x48.png'),(180,'apple-touch-icon.png'),(192,'icon-192.png'),(512,'icon-512.png')]:image.resize((size,size),Image.Resampling.LANCZOS).save(out/name)
    image.save(out/'favicon.ico',format='ICO',sizes=[(16,16),(32,32),(48,48)])
    manifest={'name':'UniMarket','short_name':'UniMarket','lang':'es','start_url':'/','display':'browser','theme_color':'#6B1222','background_color':'#F9F6F1','icons':[{'src':'/brand/icon-192.png','sizes':'192x192','type':'image/png','purpose':'any'},{'src':'/brand/icon-512.png','sizes':'512x512','type':'image/png','purpose':'any'}]}
    (out/'site.webmanifest').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    return {'source_sha256':hashlib.sha256(target.read_bytes()).hexdigest(),'source_dimensions':list(image.size),'png_sizes':[16,32,48,180,192,512],'ico_sizes':[16,32,48]}
if __name__=='__main__':
    parser=argparse.ArgumentParser();parser.add_argument('--source',type=Path,default=ROOT/'apps/web/public/brand/unimarket-logo.png');args=parser.parse_args();print(json.dumps(generate(args.source)))
