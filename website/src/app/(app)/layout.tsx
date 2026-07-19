'use client';

import { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useQueryClient } from '@tanstack/react-query';
import { clearAuth, getUser } from '@/lib/auth';

const nav = [
  { href: '/services', label: 'Services' },
  { href: '/bookings', label: 'My Bookings' },
  { href: '/profile', label: 'Profile' },
];

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const queryClient = useQueryClient();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const u = getUser();
    // Customer-only site: no session, or a non-customer session → back to login.
    if (!u || u.role !== 'CUSTOMER') router.replace('/login');
    else setReady(true);
  }, [router]);

  if (!ready) return null;

  return (
    <div className="min-h-screen">
      <header className="border-b bg-white">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-3">
          <div className="flex items-center gap-5">
            <span className="font-semibold">Service App</span>
            <nav className="flex gap-4">
              {nav.map((n) => (
                <Link
                  key={n.href}
                  href={n.href}
                  className={`text-sm ${pathname.startsWith(n.href) ? 'font-medium text-brand' : 'text-gray-600'}`}
                >
                  {n.label}
                </Link>
              ))}
            </nav>
          </div>
          <button
            onClick={() => {
              clearAuth();
              queryClient.clear();
              router.replace('/login');
            }}
            className="text-sm text-gray-600 hover:underline"
          >
            Log out
          </button>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-4 py-6">{children}</main>
    </div>
  );
}
