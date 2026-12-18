import type { Metadata } from 'next';
import { StudentDashboardClient } from '@/components/dashboard/student-dashboard-client';

export const metadata: Metadata = {
  title: 'Student Dashboard — Faculty Desk',
  description:
    'Track enrolled courses, upcoming deadlines, quiz performance, learning streaks, badges, and earned certificates.',
};

export default function StudentDashboardPage() {
  return <StudentDashboardClient />;
}
