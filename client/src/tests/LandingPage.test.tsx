import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AxiosError, type AxiosAdapter } from 'axios';
import apiClient from '@/lib/apiClient';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { LandingPage } from '@/pages/landing/LandingPage';
import { AuthPage } from '@/pages/auth/AuthPage';
import { useAuthStore } from '@/stores/authStore';
import type { User } from '@/types';

const pg = (n: number, extra = {}) => ({
  _id: `pg${n}`,
  propertyType: 'pg',
  title: `Test PG ${n}`,
  location: { address: `Area ${n}`, city: 'jorhat', state: 'Assam', pincode: '785001' },
  rent: 7500,
  genderPreference: 'female',
  roomType: 'double',
  images: [{ url: `https://img.test/${n}.jpg`, publicId: `${n}` }],
  ...extra,
});

// Stands in for the server underneath the real API client
let listingsResponse: () => { listings: unknown[]; pagination: { total: number } };
const fakeServer: AxiosAdapter = async (config) => {
  const reply = (data: unknown) => ({ data, status: 200, statusText: 'OK', headers: {}, config });
  if (config.url?.startsWith('/pg')) return reply(listingsResponse());
  if (config.url === '/platform') return reply({ data: { mode: 'public', announcement: '' } });
  throw new Error(`Unexpected request: ${config.url}`);
};

const realAdapter = apiClient.defaults.adapter;
const student = { _id: 'u1', name: 'Riya', role: 'student', isOnboarded: true, createdAt: '' } as User;

function Here({ name }: { name: string }) {
  const { pathname, search } = useLocation();
  return (
    <p data-testid="here">
      {name} {pathname + search}
    </p>
  );
}

function renderLanding() {
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter initialEntries={['/welcome']}>
        <Routes>
          <Route path="/welcome" element={<LandingPage />} />
          <Route path="/login" element={<AuthPage mode="login" />} />
          <Route path="/register" element={<AuthPage mode="register" />} />
          <Route element={<ProtectedRoute />}>
            <Route path="/" element={<Here name="Explore" />} />
            <Route path="/pg/:id" element={<Here name="Details" />} />
          </Route>
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  );
  return userEvent.setup();
}

const signIn = () => useAuthStore.getState().setAuth(student, 'token');
const search = async (user: ReturnType<typeof userEvent.setup>, text: string) =>
  user.type(screen.getByLabelText('Search your college or area'), `${text}{Enter}`);

beforeEach(() => {
  apiClient.defaults.adapter = fakeServer;
  listingsResponse = () => ({ listings: [pg(1, { isVerified: true }), pg(2), pg(3), pg(4)], pagination: { total: 43 } });
});
afterEach(() => {
  apiClient.defaults.adapter = realAdapter;
  useAuthStore.getState().logout();
});

describe('LandingPage', () => {
  it('shows one main heading', () => {
    renderLanding();
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Find a verified PG near your college');
  });

  it('opens Explore with the search applied', async () => {
    signIn();
    await search(renderLanding(), 'Garali & more');
    expect(screen.getByTestId('here')).toHaveTextContent('Explore /?q=Garali+%26+more');
  });

  it('turns a typed college name into the college filter', async () => {
    signIn();
    await search(renderLanding(), 'kaziranga university');
    expect(screen.getByTestId('here')).toHaveTextContent('Explore /?near=ku');
  });

  it('opens plain Explore for an empty search', async () => {
    signIn();
    await search(renderLanding(), ' ');
    expect(screen.getByTestId('here').textContent).toBe('Explore /');
  });

  it('opens Explore with the college chip selected', async () => {
    signIn();
    const user = renderLanding();
    await user.click(screen.getByRole('link', { name: 'JMCH' }));
    expect(screen.getByTestId('here')).toHaveTextContent('Explore /?near=jmch');
  });

  it('takes a signed-out visitor through login and on to what they picked', async () => {
    const user = renderLanding();
    await user.click(screen.getByRole('link', { name: 'JMCH' }));
    expect(await screen.findByRole('heading', { name: 'Welcome back' })).toBeInTheDocument();
    signIn();
    expect(await screen.findByTestId('here')).toHaveTextContent('Explore /?near=jmch');
  });

  it('sends a signed-out owner to sign-up with Broker picked', async () => {
    const user = renderLanding();
    await user.click(screen.getByRole('link', { name: 'List your PG →' }));
    expect(await screen.findByRole('heading', { name: 'Create account' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: /broker/i })).toBeChecked();
  });

  it('shows featured PGs from the API, with the badge only on verified ones', async () => {
    renderLanding();
    expect(screen.getAllByTestId('featured-skeleton')).toHaveLength(4);
    const card = await screen.findByRole('link', { name: /Test PG 1/ });
    expect(card).toHaveAttribute('href', '/pg/pg1');
    expect(card).toHaveTextContent('₹7,500/mo');
    expect(card).toHaveTextContent('2 sharing · Girls');
    expect(within(card).getByAltText('Room at Test PG 1')).toBeInTheDocument();
    expect(screen.getAllByText('✓ Verified')).toHaveLength(1);
    expect(screen.getByText('43')).toBeInTheDocument();
  });

  it.each([
    ['fails', () => { throw new AxiosError('Server down'); }],
    ['returns nothing', () => ({ listings: [], pagination: { total: 0 } })],
  ])('hides the cards when the API %s', async (_, response) => {
    listingsResponse = response;
    renderLanding();
    await waitFor(() => expect(screen.queryByRole('heading', { name: 'PGs in Jorhat' })).not.toBeInTheDocument());
    expect(screen.getByText('50+')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
  });

  it('shows the account menu instead of Log in when signed in', () => {
    signIn();
    renderLanding();
    expect(screen.queryByRole('link', { name: 'Log in' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Riya/ })).toBeInTheDocument();
  });
});
