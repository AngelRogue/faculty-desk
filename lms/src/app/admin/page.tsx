import type { Metadata } from 'next';
import { AdminConsoleClient } from '@/components/admin/admin-console-client';

export const metadata: Metadata = {
  title: 'Admin Console — Faculty Desk',
  description:
    'Manage platform users and RBAC roles, approve and publish instructor courses, and monitor platform-wide LMS metrics.',
};

export default function AdminPage() {
  return <AdminConsoleClient />;
}
