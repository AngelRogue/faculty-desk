'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  BookOpen,
  CheckCircle2,
  Clock,
  DollarSign,
  Lock,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { useAuth } from '@/components/providers/auth-provider';
import {
  subscribeAllCoursesAdmin,
  subscribeAllUsersAdmin,
  updateCourseStatusAdmin,
  updateUserRoleAdmin,
} from '@/lib/firestore-service';
import { Badge, Button } from '@/components/ui/primitives';
import { formatCurrency, formatShortDate } from '@/lib/utils';
import type { Course, CourseStatus, UserProfile, UserRole } from '@/types/lms';

export function AdminConsoleClient() {
  const { user, profile, loading, signIn } = useAuth();
  const [courses, setCourses] = useState<Course[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);

  const isAdmin = profile?.role === 'admin';

  useEffect(() => {
    if (!user || !isAdmin) {
      setCourses([]);
      setUsers([]);
      return;
    }

    const unsubCourses = subscribeAllCoursesAdmin(setCourses);
    const unsubUsers = subscribeAllUsersAdmin(setUsers);

    return () => {
      unsubCourses();
      unsubUsers();
    };
  }, [user, isAdmin]);

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12">
        <div className="h-48 animate-pulse rounded-2xl bg-[var(--surface-subtle)]" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-16">
        <div className="surface-card rounded-2xl p-8 sm:p-12 text-center space-y-5">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]">
            <ShieldCheck className="h-7 w-7" aria-hidden="true" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[var(--ink-primary)]">
            Platform Administration Console
          </h1>
          <p className="text-sm text-[var(--ink-secondary)] max-w-lg mx-auto">
            Sign in with a verified Administrator account to approve courses, manage RBAC user roles,
            and monitor platform-wide enrollment and subscription metrics.
          </p>
          <Button variant="primary" size="lg" onClick={() => void signIn()}>
            Sign in with Google
          </Button>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 py-16">
        <div className="surface-card rounded-2xl p-8 sm:p-10 text-center space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--accent-amber-soft)] text-[var(--accent-amber)]">
            <Lock className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="text-2xl font-extrabold text-[var(--ink-primary)]">
            Administrator Access Required
          </h1>
          <p className="text-sm text-[var(--ink-secondary)] max-w-md mx-auto">
            Your current role is <strong className="uppercase">{profile?.role || 'student'}</strong>.
            Role-based access control restricts user management and course publishing approvals to verified platform administrators.
          </p>
          <div className="flex justify-center gap-3 pt-2">
            <Link href="/dashboard">
              <Button variant="primary">Return to Student Dashboard</Button>
            </Link>
            <Link href="/instructor">
              <Button variant="secondary">Open Instructor Studio</Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const publishedCourses = courses.filter((c) => c.status === 'published');
  const pendingCourses = courses.filter((c) => c.status === 'pending_review');
  const grossRevenue = courses.reduce(
    (sum, c) => sum + c.price * c.enrollmentCount,
    0
  );

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="border-b border-[var(--border-subtle)] pb-6">
        <p className="text-xs font-semibold uppercase tracking-widest text-[var(--accent-primary)]">
          Admin Console · Role-Based Governance
        </p>
        <h1 className="text-3xl font-extrabold text-[var(--ink-primary)] mt-1">
          Platform Operations &amp; Course Approvals
        </h1>
        <p className="text-sm text-[var(--ink-secondary)] mt-1">
          Approve instructor curricula, assign user roles, and monitor platform-wide enrollment and revenue health.
        </p>
      </div>

      {/* Platform-Wide Metrics */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="surface-card rounded-2xl p-5 space-y-1">
          <div className="flex items-center justify-between text-xs font-semibold text-[var(--ink-muted)]">
            <span>Registered Users</span>
            <Users className="h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />
          </div>
          <p className="text-3xl font-extrabold text-[var(--ink-primary)]">
            {users.length}
          </p>
          <p className="text-xs text-[var(--ink-secondary)]">
            Active verified accounts
          </p>
        </div>

        <div className="surface-card rounded-2xl p-5 space-y-1">
          <div className="flex items-center justify-between text-xs font-semibold text-[var(--ink-muted)]">
            <span>Published Courses</span>
            <BookOpen className="h-4 w-4 text-[var(--accent-success)]" aria-hidden="true" />
          </div>
          <p className="text-3xl font-extrabold text-[var(--ink-primary)]">
            {publishedCourses.length}
          </p>
          <p className="text-xs text-[var(--ink-secondary)]">
            Of {courses.length} total courses
          </p>
        </div>

        <div className="surface-card rounded-2xl p-5 space-y-1">
          <div className="flex items-center justify-between text-xs font-semibold text-[var(--ink-muted)]">
            <span>Pending Approval</span>
            <Clock className="h-4 w-4 text-[var(--accent-amber)]" aria-hidden="true" />
          </div>
          <p className="text-3xl font-extrabold text-[var(--ink-primary)]">
            {pendingCourses.length}
          </p>
          <p className="text-xs text-[var(--ink-secondary)]">
            Awaiting publication review
          </p>
        </div>

        <div className="surface-card rounded-2xl p-5 space-y-1">
          <div className="flex items-center justify-between text-xs font-semibold text-[var(--ink-muted)]">
            <span>Platform Tuition Volume</span>
            <DollarSign className="h-4 w-4 text-[var(--accent-success)]" aria-hidden="true" />
          </div>
          <p className="text-3xl font-extrabold text-[var(--ink-primary)]">
            ${grossRevenue.toLocaleString()}
          </p>
          <p className="text-xs text-[var(--ink-secondary)]">
            Billing &amp; subscription summary
          </p>
        </div>
      </section>

      {/* Course Moderation Queue */}
      <section className="surface-card rounded-2xl p-6 space-y-4">
        <h2 className="text-lg font-bold text-[var(--ink-primary)]">
          Course Publishing &amp; Approval Queue
        </h2>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] text-xs uppercase text-[var(--ink-muted)]">
                <th className="py-3 pr-4">Course</th>
                <th className="py-3 px-4">Instructor</th>
                <th className="py-3 px-4">Price</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 pl-4 text-right">Workflow Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {courses.map((course) => (
                <tr key={course.id}>
                  <td className="py-3.5 pr-4">
                    <Link
                      href={`/courses/${course.id}`}
                      className="font-semibold text-[var(--ink-primary)] hover:text-[var(--accent-primary)]"
                    >
                      {course.title}
                    </Link>
                    <p className="text-xs text-[var(--ink-muted)]">
                      {course.category} · {course.level}
                    </p>
                  </td>
                  <td className="py-3.5 px-4 text-xs text-[var(--ink-secondary)]">
                    {course.instructorName}
                  </td>
                  <td className="py-3.5 px-4 font-mono text-xs text-[var(--ink-primary)]">
                    {formatCurrency(course.price)}
                  </td>
                  <td className="py-3.5 px-4">
                    <Badge
                      tone={
                        course.status === 'published'
                          ? 'success'
                          : course.status === 'pending_review'
                            ? 'amber'
                            : 'neutral'
                      }
                    >
                      {course.status.replace('_', ' ')}
                    </Badge>
                  </td>
                  <td className="py-3.5 pl-4 text-right">
                    <div className="inline-flex items-center gap-2">
                      {course.status !== 'published' && (
                        <Button
                          variant="primary"
                          size="sm"
                          onClick={() =>
                            void updateCourseStatusAdmin(course.id, 'published')
                          }
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Approve &amp; Publish
                        </Button>
                      )}
                      {course.status === 'published' && (
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() =>
                            void updateCourseStatusAdmin(
                              course.id,
                              'draft' as CourseStatus
                            )
                          }
                        >
                          Unpublish
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* User Directory & RBAC Role Assignment */}
      <section className="surface-card rounded-2xl p-6 space-y-4">
        <h2 className="text-lg font-bold text-[var(--ink-primary)]">
          User Directory &amp; Role-Based Access Control
        </h2>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] text-xs uppercase text-[var(--ink-muted)]">
                <th className="py-3 pr-4">User</th>
                <th className="py-3 px-4">Email</th>
                <th className="py-3 px-4">Streak</th>
                <th className="py-3 px-4">Joined</th>
                <th className="py-3 pl-4 text-right">Assigned Role</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {users.map((u) => (
                <tr key={u.uid}>
                  <td className="py-3 pr-4 font-semibold text-[var(--ink-primary)]">
                    {u.displayName}
                  </td>
                  <td className="py-3 px-4 text-xs text-[var(--ink-secondary)]">
                    {u.email}
                  </td>
                  <td className="py-3 px-4 text-xs text-[var(--ink-secondary)]">
                    {u.streakDays}d
                  </td>
                  <td className="py-3 px-4 text-xs text-[var(--ink-muted)]">
                    {formatShortDate(u.createdAt)}
                  </td>
                  <td className="py-3 pl-4 text-right">
                    {u.uid === user.uid || u.role === 'admin' ? (
                      <Badge tone="primary">Admin (Owner)</Badge>
                    ) : (
                      <select
                        aria-label={`Role for ${u.displayName}`}
                        value={u.role}
                        onChange={(e) =>
                          void updateUserRoleAdmin(u.uid, e.target.value as UserRole)
                        }
                        className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-2.5 py-1.5 text-xs font-semibold text-[var(--ink-primary)]"
                      >
                        <option value="student">Student</option>
                        <option value="instructor">Instructor</option>
                      </select>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
