import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Search } from 'lucide-react';
import { platformApi } from '@/api/platform';
import { UserMenu } from '@/components/layout/MainLayout';
import { COLLEGES } from '@/components/listing/meta';
import { LANDING_STATS } from '@/config/landingStats';
import { usePGListings } from '@/hooks/usePG';
import { cn } from '@/lib/utils';
import { ADMIN } from '@/pages/admin/adminPath';
import { useAuthStore } from '@/stores/authStore';
import logo from '@/assets/logo-mark.svg';
import { collegeLink, FROM_LANDING, searchLink } from './exploreLinks';
import { FEATURED_COUNT, FeaturedPGs } from './FeaturedPGs';
import { focusRing } from './styles';

const GUTTER = 'mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-10';

const STEPS = [
  { title: 'Search your college', text: 'See every PG and flat near your campus on one page.' },
  { title: 'Compare verified PGs', text: 'Real photos, rent, deposit, rooms free and facilities.' },
  { title: 'Request a visit', text: 'Message the owner directly and move in. No broker fees.' },
];

/** The site's front door: says what anieghar does and leads into Explore */
export function LandingPage() {
  // Same rules as Explore: only places with a free room, most viewed first
  const { data, isPending, isError } = usePGListings({ propertyType: 'pg', availableOnly: true, sort: 'popular', limit: FEATURED_COUNT });
  const listings = data?.listings ?? [];
  const total = data?.pagination?.total;
  const pgCount = total ? total.toLocaleString('en-IN') : LANDING_STATS.pgs;
  const showCards = isPending || (!isError && listings.length > 0);

  return (
    <div className="flex min-h-dvh flex-col bg-white text-heading">
      <LandingHeader />
      <main className="flex-1">
        <div className={cn(GUTTER, 'grid gap-12 pb-16 pt-8 sm:pt-12 lg:items-center lg:gap-14 lg:pb-24', showCards && 'lg:grid-cols-2')}>
          <Hero pgCount={pgCount} />
          {showCards && <FeaturedPGs listings={listings} loading={isPending} countLabel={pgCount} />}
        </div>
        <HowItWorks />
        <OwnerBanner />
      </main>
      <footer className="border-t border-black/[0.08]">
        <div className={cn(GUTTER, 'flex flex-wrap items-center justify-between gap-x-6 py-4 text-sm text-body')}>
          <p>© 2026 Anei Ghar</p>
          <p className="flex items-center gap-4">
            anieghar.com · Jorhat, Assam
            {/* For the team only; the server decides who actually gets in */}
            <Link to={ADMIN} className={cn('flex min-h-11 min-w-11 items-center justify-center rounded-lg text-xs hover:text-heading', focusRing)}>
              Admin
            </Link>
          </p>
        </div>
      </footer>
    </div>
  );
}

/** Brokers go straight to adding a listing; everyone else signs up as a broker first */
function useListYourPG() {
  const { user } = useAuthStore();
  return user
    ? { to: '/dashboard/listings/new', state: undefined }
    : { to: '/register', state: { role: 'owner' } };
}

function LandingHeader() {
  const { isAuthenticated } = useAuthStore();
  // Holds the page they were opening (e.g. a shared PG link), so login can send them back to it
  const { state } = useLocation();
  const list = useListYourPG();
  const link = cn('flex min-h-11 items-center rounded-lg px-3 text-[15px] font-medium text-body transition-colors hover:text-heading', focusRing);
  return (
    <header className="sticky top-0 z-40 border-b border-black/[0.06] bg-white">
      <div className={cn(GUTTER, 'flex h-16 items-center justify-between gap-4')}>
        <Link to="/welcome" className={cn('flex min-h-11 items-center gap-2.5 rounded-lg', focusRing)}>
          <img src={logo} alt="" className="h-8 w-auto" style={{ viewTransitionName: 'brand-logo' }} />
          <span className="text-xl font-bold tracking-tight">anieghar</span>
        </Link>
        <div className="flex items-center gap-2">
          <nav aria-label="Main" className="hidden items-center gap-1 lg:flex">
            <Link to="/" state={FROM_LANDING} className={link}>
              Browse PGs
            </Link>
            <a href="#how-it-works" className={link}>
              How it works
            </a>
            <Link {...list} className={link}>
              List your PG
            </Link>
          </nav>
          {isAuthenticated ? (
            <UserMenu />
          ) : (
            <Link
              to="/login"
              state={state}
              viewTransition
              className={cn('flex min-h-11 items-center rounded-xl bg-brand px-5 text-[15px] font-semibold text-white transition-colors hover:bg-brand-dark lg:ml-2', focusRing)}
            >
              Log in
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}

function Hero({ pgCount }: { pgCount: string }) {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  // The team can replace the badge text in Admin → Settings → Announcement
  const { data: platform } = useQuery({ queryKey: ['platform'], queryFn: platformApi.get, staleTime: 30_000 });

  const stats = [
    { value: pgCount, label: 'Verified PGs' },
    { value: LANDING_STATS.activeStudents, label: 'Active students' },
    { value: LANDING_STATS.brokerFees, label: 'Broker fees' },
  ];

  return (
    <section aria-labelledby="hero-heading" className="min-w-0">
      <p className="inline-flex items-center gap-2 rounded-2xl bg-brand-tint px-3.5 py-1.5 text-sm font-medium text-brand">
        <span aria-hidden className="h-2 w-2 shrink-0 rounded-full bg-brand" />
        {platform?.announcement || 'Now live in Jorhat, Assam'}
      </p>
      <h1 id="hero-heading" className="mt-5 text-balance text-[34px] font-extrabold leading-[1.1] tracking-tight sm:text-5xl xl:text-[56px]">
        Find a verified PG near your college
      </h1>
      <p className="mt-4 max-w-xl text-base leading-relaxed text-body sm:text-lg">
        Compare rent, photos and facilities, then contact the owner directly. No broker fees.
      </p>

      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          navigate(searchLink(query), { state: FROM_LANDING });
        }}
        className="mt-7 flex max-w-xl flex-col gap-3 sm:flex-row"
      >
        <div className="relative flex-1">
          <label htmlFor="landing-search" className="sr-only">
            Search your college or area
          </label>
          <Search aria-hidden className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-body" />
          <input
            id="landing-search"
            type="search"
            enterKeyHint="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search your college or area"
            className="h-13 w-full rounded-xl border border-[#8b93a1] bg-white pl-12 pr-4 text-base outline-none placeholder:text-body focus:border-brand focus:ring-2 focus:ring-brand/30"
          />
        </div>
        <button type="submit" className={cn('h-13 shrink-0 rounded-xl bg-brand px-6 text-base font-semibold text-white transition-colors hover:bg-brand-dark', focusRing)}>
          Find PGs<span className="sm:hidden"> in Jorhat</span>
        </button>
      </form>

      <div className="mt-5">
        <p id="popular-near" className="text-sm font-medium text-body">
          Popular near:
        </p>
        <ul aria-labelledby="popular-near" className="mt-2 flex flex-wrap gap-2">
          {COLLEGES.map((c) => (
            <li key={c.id}>
              <Link
                to={collegeLink(c.id)}
                state={FROM_LANDING}
                title={`Places near ${c.name}`}
                className={cn('flex min-h-11 items-center rounded-full border border-black/10 px-4 text-sm font-medium transition-colors hover:border-brand hover:bg-brand-tint hover:text-brand', focusRing)}
              >
                {c.short}
              </Link>
            </li>
          ))}
        </ul>
      </div>

      <dl className="mt-8 grid max-w-xl grid-cols-3 gap-4 border-t border-black/[0.08] pt-6">
        {stats.map((s) => (
          <div key={s.label} className="flex flex-col-reverse justify-end">
            <dt className="text-[13px] leading-snug text-body sm:text-sm">{s.label}</dt>
            <dd className="text-2xl font-bold tracking-tight sm:text-[28px]">{s.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function HowItWorks() {
  return (
    // scroll-mt clears the sticky header
    <section id="how-it-works" aria-labelledby="how-heading" className="scroll-mt-16 bg-panel py-14 lg:py-20">
      <div className={GUTTER}>
        <h2 id="how-heading" className="text-2xl font-bold tracking-tight sm:text-3xl">
          How it works
        </h2>
        <ol className="mt-7 grid gap-4 md:grid-cols-3 lg:gap-6">
          {STEPS.map((step, i) => (
            <li key={step.title} className="rounded-2xl bg-white p-6">
              <span aria-hidden className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-tint font-bold text-brand">
                {i + 1}
              </span>
              <h3 className="mt-4 text-lg font-semibold">{step.title}</h3>
              <p className="mt-1.5 leading-relaxed text-body">{step.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function OwnerBanner() {
  const list = useListYourPG();
  return (
    <section aria-labelledby="owner-heading" className={cn(GUTTER, 'py-14 lg:py-20')}>
      <div className="flex flex-col gap-6 rounded-2xl bg-navy p-6 text-white sm:p-10 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 id="owner-heading" className="text-2xl font-bold tracking-tight">
            Own a PG or flat in Jorhat?
          </h2>
          <p className="mt-2 max-w-lg leading-relaxed text-white/80">List it for free and get enquiries from students studying nearby.</p>
        </div>
        <Link
          {...list}
          className="flex min-h-12 shrink-0 items-center justify-center rounded-xl bg-white px-6 font-semibold text-heading outline-none transition-colors hover:bg-brand-tint focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-navy"
        >
          List your PG →
        </Link>
      </div>
    </section>
  );
}
