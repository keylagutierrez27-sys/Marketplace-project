import { useEffect, useState } from 'react';
import { useSession } from '../../app/session.js';
import { PublicationArt } from './PublicationArt.js';
export function StorageImages({ id, title, category, cover = false,owned=false }: { id: string; title: string; category: string; cover?: boolean;owned?:boolean }) {
  const { storage } = useSession();
  const [active,setActive]=useState(0);
  const [urls, setUrls] = useState<string[]>([]), [error, setError] = useState('');
  useEffect(() => {
    let current = true; const allocated: string[] = []; setUrls([]); setError('');setActive(0);
    if (storage) void (owned?storage.entries(id,true).then(rows=>rows.map(row=>row.blob)):storage.read(id)).then(blobs => {
      if (!current) return;
      for (const blob of blobs) allocated.push(URL.createObjectURL(blob));
      setUrls([...allocated]);
    }).catch(() => { if (current) setError('Imágenes no disponibles.'); });
    return () => { current = false; allocated.forEach(url => URL.revokeObjectURL(url)); };
  }, [storage, id,owned]);
  return <>{urls.length ? cover?<div className="local-images image-cover"><img src={urls[0]} alt={`${title}, foto 1`}/></div>:<div className="storage-gallery"><div className="storage-gallery-main"><img src={urls[Math.min(active,urls.length-1)]} alt={`${title}, foto ${active+1}`} /></div>{urls.length>1&&<div className="storage-gallery-thumbs" role="group" aria-label="Galería guardada">{urls.map((url,index)=><button key={url} type="button" aria-label={`Ver foto guardada ${index+1}`} aria-pressed={index===active} onClick={()=>setActive(index)}><img src={url} alt=""/></button>)}</div>}</div> : <PublicationArt title={title} category={category} />}{error && <p className="muted">{error}</p>}</>;
}
