// Original JSX/classes retained; unknown ratings remain unknown.
import { useState } from 'react';
import { BookOpen, Star } from 'lucide-react';
import type { Listing } from './types';
import { formatSoles, getInitials } from './format';

interface ListingCardProps {
  listing: Listing;
  onSelect: (listing: Listing) => void;
}

export function ListingCard({ listing, onSelect }: ListingCardProps) {
  const [imgError, setImgError] = useState(false);
  const coverImage = listing.images[0];

  const ctaLabel =
    listing.type === 'tutoria'
      ? 'Ver tutoría'
      : listing.type === 'servicio'
        ? 'Ver servicio'
        : 'Ver publicación';

  const secondaryMeta =
    listing.type === 'producto'
      ? listing.condition || 'Disponible'
      : listing.modality || 'Virtual';

  return (
    <article className="product-card group bg-white rounded-xl border border-[#E8DFD3] overflow-hidden flex flex-col transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-md">
      <div className="relative aspect-[4/3] bg-[#F2ECE3] overflow-hidden">
        {coverImage && !imgError ? (
          <img
            src={coverImage}
            alt={listing.title}
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-[#F2ECE3] to-[#E8DFD3] text-[#6B1222] p-4 text-center">
            <BookOpen className="w-8 h-8 mb-2 opacity-75" />
            <span className="text-xs font-medium">{listing.category}</span>
          </div>
        )}
      </div>
      {listing.id.startsWith('demo-')&&<p className="text-[10px] text-[#6E5659] px-4">Imagen ilustrativa · demo</p>}
      <div className="p-4 flex flex-col flex-1 gap-2.5">
        <div className="flex items-center gap-1.5 text-xs font-medium text-[#6E5659]">
          <span>{listing.category}</span>
          <span aria-hidden="true">·</span>
          <span>{secondaryMeta}</span>
        </div>

        <h3 className="font-display text-base font-bold text-[#2D161A] leading-snug line-clamp-2 min-h-[2.75rem]">
          {listing.title}
        </h3>

        <div className="flex items-baseline gap-1.5">
          {listing.price_unit === 'Desde' && (
            <span className="text-xs font-semibold text-[#6E5659]">Desde</span>
          )}
          <span className="inline-block px-2 py-0.5 rounded-md bg-[#FDF3D7] text-[#2D161A] text-sm font-bold tabular-nums">
            {formatSoles(listing.price)}
          </span>
          {listing.price_unit && listing.price_unit !== 'Desde' && (
            <span className="text-xs text-[#6E5659]">{listing.price_unit}</span>
          )}
        </div>

        <div className="flex items-center justify-between gap-2 pt-2 mt-auto border-t border-[#F2ECE3]">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-7 h-7 rounded-full bg-[#6B1222] text-white text-[11px] font-bold flex items-center justify-center shrink-0">
              {getInitials(listing.seller_name)}
            </span>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#2D161A] truncate">{listing.seller_name}</p>
              <p className="text-[11px] text-[#6E5659] truncate">{listing.seller_school}</p>
            </div>
          </div>

          <div className="flex items-center gap-1 text-xs font-semibold text-[#2D161A] shrink-0 tabular-nums">
            <Star className="w-3.5 h-3.5 fill-[#E3B03B] text-[#E3B03B]" />
            <span>{listing.seller_rating===null?'Sin valoraciones':listing.seller_rating.toFixed(1)}</span>
          </div>
        </div>

        <button
          type="button"
          aria-label={`Ver ${listing.type==='tutoria'?'tutoría':listing.type==='servicio'?'servicio':'producto'}: ${listing.title}`} onClick={() => onSelect(listing)}
          className="mt-1 w-full py-2.5 px-4 rounded-lg bg-[#6B1222] hover:bg-[#520C19] text-white text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
        >
          {ctaLabel}
        </button>
      </div>
    </article>
  );
}
