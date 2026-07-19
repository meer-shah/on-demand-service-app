import type { ReactNode } from 'react';

export type BadgeColor = 'gray' | 'green' | 'red' | 'yellow' | 'blue' | 'purple';

const colors: Record<BadgeColor, string> = {
  gray: 'bg-gray-100 text-gray-700',
  green: 'bg-green-100 text-green-700',
  red: 'bg-red-100 text-red-700',
  yellow: 'bg-yellow-100 text-yellow-800',
  blue: 'bg-blue-100 text-blue-700',
  purple: 'bg-purple-100 text-purple-700',
};

export function Badge({ children, color = 'gray' }: { children: ReactNode; color?: BadgeColor }) {
  return <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${colors[color]}`}>{children}</span>;
}
