'use client';

import { useState } from 'react';
import { getUser, saveAuth } from '@/lib/auth';
import { useUpdateProfile } from '@/hooks/useCustomerData';
import { Card, Button, Input, Field } from '@/components/ui';

export default function ProfilePage() {
  const user = getUser();
  const [name, setName] = useState(user?.name ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [msg, setMsg] = useState('');
  const update = useUpdateProfile();

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setMsg('');
    if (!name.trim()) return setMsg('Name is required.');
    if (phone.trim().length < 5) return setMsg('Phone must be at least 5 characters.');
    try {
      const { user: u } = await update.mutateAsync({ name: name.trim(), phone: phone.trim() });
      const token = localStorage.getItem('token');
      if (token) saveAuth(token, u);
      setMsg('Profile saved');
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Failed to save');
    }
  }

  return (
    <div className="mx-auto max-w-md">
      <h1 className="mb-4 text-2xl font-semibold">Profile</h1>
      <Card className="p-5">
        <p className="mb-4 text-sm text-gray-500">{user?.email} · {user?.role}</p>
        <form onSubmit={save}>
          <Field label="Name"><Input value={name} onChange={(e) => setName(e.target.value)} /></Field>
          <Field label="Phone"><Input value={phone} onChange={(e) => setPhone(e.target.value)} /></Field>
          {msg && <p className="mb-3 text-sm text-green-600">{msg}</p>}
          <Button type="submit" disabled={update.isPending}>{update.isPending ? 'Saving…' : 'Save'}</Button>
        </form>
      </Card>
    </div>
  );
}
