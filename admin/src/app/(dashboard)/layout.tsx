'use client';

import { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useQueryClient } from '@tanstack/react-query';
import { clearAuth, getUser, isAdmin } from '@/lib/auth';

const nav = [
  { href: '/dashboard', label: 'Dashboard' },
  { href: '/users', label: 'Users' },
  { href: '/categories', label: 'Categories' },
  { href: '/services', label: 'Services' },
  { href: '/bookings', label: 'Bookings' },
];

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const queryClient = useQueryClient();
  const [ready, setReady] = useState(false);

  // Client-side guard: only an ADMIN session may see these pages.
  useEffect(() => {
    if (!isAdmin()) router.replace('/login');
    else setReady(true);
  }, [router]);

  if (!ready) return null;
  const user = getUser();

  return (
    <div className="flex min-h-screen">
      <aside className="w-56 shrink-0 border-r bg-white p-4">
        <div className="mb-6 text-lg font-semibold">Service Admin</div>
        <nav className="space-y-1">
          {nav.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              className={`block rounded-md px-3 py-2 text-sm ${
                pathname === n.href ? 'bg-brand text-white' : 'text-gray-700 hover:bg-gray-100'
              }`}
            >
              {n.label}
            </Link>
          ))}
        </nav>
      </aside>
      <div className="flex-1">
        <header className="flex items-center justify-between border-b bg-white px-6 py-3">
          <div className="text-sm text-gray-500">{user?.name}</div>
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
        </header>
        <main className="p-6">{children}</main>
      </div>
    </div>
  );
}
