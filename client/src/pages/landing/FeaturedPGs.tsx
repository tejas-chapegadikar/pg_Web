import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ImageOff } from 'lucide-react';
import { cn } from '@/lib/utils';
import { formatRent, genderLabel, roomLabel } from '@/components/listing/meta';
import type { PGListing } from '@/types';
import { FROM_LANDING } from './exploreLinks';
import { focusRing } from './styles';

export const FEATURED_COUNT = 4;

/** 2×2 beside the hero text on desktop; two stacked cards under it on phones */
export function FeaturedPGs({ listings, loading, countLabel }: { listings: PGListing[]; loading: boolean; countLabel: string }) {
  return (
    <section aria-labelledby="featured-heading" aria-busy={loading}>
      <div className="mb-4 flex items-center justify-between gap-4 lg:sr-only">
        <h2 id="featured-heading" className="text-xl font-bold tracking-tight">
          PGs in Jorhat
        </h2>
        <Link to="/" state={FROM_LANDING} className={cn('flex min-h-11 items-center rounded-lg text-sm font-semibold text-brand hover:underline lg:hidden', focusRing)}>
          See all {countLabel} →
        </Link>
      </div>
      <ul className="grid gap-4 sm:grid-cols-2 lg:gap-5 lg:pb-8">
        {loading
          ? Array.from({ length: FEATURED_COUNT }, (_, i) => (
              <li key={i} className={slot(i)}>
                <FeaturedCardSkeleton />
              </li>
            ))
          : listings.map((pg, i) => (
              <li key={pg._id} className={slot(i)}>
                <FeaturedCard pg={pg} />
              </li>
            ))}
      </ul>
    </section>
  );
}

// Phones get the first two; on desktop the right-hand column sits a little lower
const slot = (i: number) => cn('min-w-0', i >= 2 && 'hidden sm:block', i % 2 === 1 && 'lg:translate-y-8');

function FeaturedCard({ pg }: { pg: PGListing }) {
  const cover = pg.images?.[0]?.url;
  const [broken, setBroken] = useState(false);
  return (
    <Link
      to={`/pg/${pg._id}`}
      state={FROM_LANDING}
      className={cn(
        'group block h-full overflow-hidden rounded-2xl border border-black/[0.08] bg-white transition-shadow duration-300 hover:shadow-[0_20px_40px_-24px_rgba(17,24,39,0.45)]',
        focusRing
      )}
    >
      <div className="relative aspect-[16/10] overflow-hidden bg-panel">
        {cover && !broken ? (
          <img
            src={cover}
            alt={`Room at ${pg.title}`}
            onError={() => setBroken(true)}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-body">
            <ImageOff aria-hidden className="h-7 w-7" />
          </div>
        )}
        {pg.isVerified && (
          <span className="absolute left-3 top-3 rounded-full bg-white px-2.5 py-1 text-xs font-semibold text-brand">✓ Verified</span>
        )}
      </div>
      <div className="p-4">
        <h3 className="truncate font-semibold">{pg.title}</h3>
        <p className="mt-0.5 truncate text-sm text-body">{pg.location.locality || pg.location.address}</p>
        <p className="mt-0.5 text-sm text-body">
          {roomLabel(pg, true)} · {genderLabel(pg, true)}
        </p>
        <p className="mt-2 font-bold">
          {formatRent(pg.rent)}
          <span className="text-sm font-normal text-body">/mo</span>
        </p>
      </div>
    </Link>
  );
}

function FeaturedCardSkeleton() {
  return (
    <div data-testid="featured-skeleton" className="overflow-hidden rounded-2xl border border-black/[0.08]">
      <div className="aspect-[16/10] animate-pulse bg-panel" />
      <div className="space-y-3 p-4">
        <div className="h-4 w-3/4 animate-pulse rounded-full bg-panel" />
        <div className="h-3 w-1/2 animate-pulse rounded-full bg-panel" />
        <div className="h-3 w-2/3 animate-pulse rounded-full bg-panel" />
        <div className="h-4 w-1/3 animate-pulse rounded-full bg-panel" />
      </div>
    </div>
  );
}
