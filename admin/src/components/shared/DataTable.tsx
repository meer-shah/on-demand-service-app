import type { ReactNode } from 'react';

export interface Column<T> {
  header: string;
  render: (row: T) => ReactNode;
  className?: string;
}

// One reusable table for every admin list page (users, categories, services, bookings).
export function DataTable<T>({
  columns,
  data,
  rowKey,
}: {
  columns: Column<T>[];
  data: T[];
  rowKey: (row: T) => string | number;
}) {
  return (
    <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b bg-gray-50 text-left text-xs uppercase tracking-wide text-gray-500">
            {columns.map((c, i) => (
              <th key={i} className={`px-4 py-3 font-medium ${c.className ?? ''}`}>
                {c.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((row) => (
            <tr key={rowKey(row)} className="border-b last:border-0 hover:bg-gray-50">
              {columns.map((c, i) => (
                <td key={i} className={`px-4 py-3 ${c.className ?? ''}`}>
                  {c.render(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
