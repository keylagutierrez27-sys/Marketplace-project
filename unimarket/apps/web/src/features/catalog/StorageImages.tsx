import { useEffect, useState } from 'react';
import { useSession } from '../../app/session.js';
import { PublicationArt } from './PublicationArt.js';
export function StorageImages({ id, title, category, cover = false }: { id: string; title: string; category: string; cover?: boolean }) {
  const { storage } = useSession();
  const [urls, setUrls] = useState<string[]>([]), [error, setError] = useState('');
  useEffect(() => {
    let current = true; const allocated: string[] = []; setUrls([]); setError('');
    if (storage) void storage.read(id).then(blobs => {
      if (!current) return;
      for (const blob of blobs) allocated.push(URL.createObjectURL(blob));
      setUrls([...allocated]);
    }).catch(() => { if (current) setError('Imágenes no disponibles.'); });
    return () => { current = false; allocated.forEach(url => URL.revokeObjectURL(url)); };
  }, [storage, id]);
  return <>{urls.length ? <div className={cover ? 'local-images image-cover' : 'local-images'}>{(cover ? urls.slice(0,1) : urls).map((url, index) => <img key={url} src={url} alt={`${title}, foto ${index+1}`} />)}</div> : <PublicationArt title={title} category={category} />}{error && <p className="muted">{error}</p>}</>;
}
