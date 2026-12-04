// Local decorative illustration, not a publication image or an uploaded asset.
export function PublicationArt({ category, title, large = false }: { category: string; title: string; large?: boolean }) {
  const tone = [...category].reduce((n, x) => n + x.charCodeAt(0), 0) % 4;
  return <div className={`publication-art tone-${tone}${large ? ' large' : ''}`} aria-hidden="true">
    <div className="art-grid" /><div className="art-book"><span>COMUNIDAD<br />UNIVERSITARIA</span><strong>{title}</strong><div className="art-symbol">{tone === 0 ? '∑' : tone === 1 ? 'Aa' : tone === 2 ? 'π' : '⌘'}</div><small>{category}</small></div>
    <div className="art-pencil" /><span className="illustration-label">Ilustración</span>
  </div>;
}
