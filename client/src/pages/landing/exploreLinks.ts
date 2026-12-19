import { COLLEGES } from '@/components/listing/meta';

/**
 * Put on every landing page link into the app. Those pages need an account, and without this
 * ProtectedRoute would send a signed-out visitor straight back to the landing page.
 */
export const FROM_LANDING = { fromLanding: true } as const;

type CollegeId = (typeof COLLEGES)[number]['id'];

/** Other ways people type each college, besides its name, short name and id */
const ALIASES: Record<CollegeId, string[]> = {
  ku: ['kaziranga', 'kaziranga univ'],
  jbu: ['jb', 'jb college', 'jagannath barooah', 'jagannath barooah college'],
  jmch: ['jmc', 'medical college', 'jorhat medical', 'jorhat medical college and hospital'],
  aau: ['agricultural university', 'assam agricultural'],
};

const normalize = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

export const collegeLink = (id: CollegeId) => `/?near=${id}`;

/**
 * Where a search goes on the Explore page. Its `q` only looks at a listing's name, address and city,
 * so a college name becomes the college filter (`near`) instead.
 */
export function searchLink(text: string) {
  const query = text.trim();
  if (!query) return '/';
  const wanted = normalize(query);
  const college = COLLEGES.find((c) => [c.id, c.name, c.short, ...ALIASES[c.id]].some((name) => normalize(name) === wanted));
  return college ? collegeLink(college.id) : `/?${new URLSearchParams({ q: query })}`;
}
