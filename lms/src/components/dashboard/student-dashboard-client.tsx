'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Award,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  Flame,
  GraduationCap,
  Medal,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';
import { useAuth } from '@/components/providers/auth-provider';
import {
  subscribeUserCertificates,
  subscribeUserEnrollments,
  subscribeUserQuizSubmissions,
} from '@/lib/firestore-service';
import { Badge, Button, ProgressBar } from '@/components/ui/primitives';
import { formatShortDate } from '@/lib/utils';
import type { Certificate, Enrollment, QuizSubmission } from '@/types/lms';

const BADGE_CATALOG: Record<string, { label: string; desc: string }> = {
  'first-login': {
    label: 'Founding Scholar',
    desc: 'Activated your verified learner workspace',
  },
  'enrolled-scholar': {
    label: 'Course Explorer',
    desc: 'Enrolled in your first Faculty Desk curriculum',
  },
  'momentum-builder': {
    label: 'Momentum Builder',
    desc: 'Completed your first tracked lesson milestone',
  },
  'quiz-ace': {
    label: 'Assessment Ace',
    desc: 'Passed a graded multiple-choice mastery quiz',
  },
  'course-finisher': {
    label: 'Honors Graduate',
    desc: 'Completed 100% of a course and earned a certificate',
  },
};

export function StudentDashboardClient() {
  const { user, profile, loading, signIn } = useAuth();
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [submissions, setSubmissions] = useState<QuizSubmission[]>([]);
  const [certificates, setCertificates] = useState<Certificate[]>([]);
  const [selectedCert, setSelectedCert] = useState<Certificate | null>(null);

  useEffect(() => {
    if (!user) {
      setEnrollments([]);
      setSubmissions([]);
      setCertificates([]);
      return;
    }

    const unsubEnroll = subscribeUserEnrollments(user.uid, setEnrollments);
    const unsubQuiz = subscribeUserQuizSubmissions(user.uid, setSubmissions);
    const unsubCert = subscribeUserCertificates(user.uid, setCertificates);

    return () => {
      unsubEnroll();
      unsubQuiz();
      unsubCert();
    };
  }, [user]);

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
            <GraduationCap className="h-7 w-7" aria-hidden="true" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[var(--ink-primary)]">
            Your Personalized Student Dashboard
          </h1>
          <p className="text-sm sm:text-base text-[var(--ink-secondary)] max-w-xl mx-auto leading-relaxed">
            Sign in with Google to sync enrolled courses, resume video lectures across sessions,
            track your daily learning streak, review graded quizzes, and unlock verifiable completion certificates.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Button variant="primary" size="lg" onClick={() => void signIn()}>
              Sign in with Google
            </Button>
            <Link href="/">
              <Button variant="secondary" size="lg">
                Browse Course Catalog
              </Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const avgProgress =
    enrollments.length > 0
      ? Math.round(
          enrollments.reduce((sum, e) => sum + e.progressPercent, 0) /
            enrollments.length
        )
      : 0;

  const earnedBadges = profile?.badges || ['first-login'];

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[var(--border-subtle)] pb-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[var(--accent-primary)]">
            Student Workspace
          </p>
          <h1 className="text-3xl font-extrabold text-[var(--ink-primary)] mt-1">
            Welcome back, {profile?.displayName || user.displayName || 'Scholar'}
          </h1>
          <p className="text-sm text-[var(--ink-secondary)] mt-1">
            Pick up where you left off, stay ahead of upcoming milestones, and track earned credentials.
          </p>
        </div>
        <Link href="/">
          <Button variant="primary">
            Explore More Courses
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Button>
        </Link>
      </div>

      {/* Summary KPI Strip */}
      <section
        aria-label="Learning metrics"
        className="grid grid-cols-2 lg:grid-cols-4 gap-4"
      >
        <div className="surface-card rounded-2xl p-5 space-y-1">
          <div className="flex items-center justify-between text-xs font-semibold text-[var(--ink-muted)]">
            <span>Enrolled Courses</span>
            <BookOpen className="h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />
          </div>
          <p className="text-3xl font-extrabold text-[var(--ink-primary)]">
            {enrollments.length}
          </p>
          <p className="text-xs text-[var(--ink-secondary)]">
            {enrollments.filter((e) => e.status === 'completed').length} completed
          </p>
        </div>

        <div className="surface-card rounded-2xl p-5 space-y-1">
          <div className="flex items-center justify-between text-xs font-semibold text-[var(--ink-muted)]">
            <span>Average Mastery</span>
            <CheckCircle2 className="h-4 w-4 text-[var(--accent-success)]" aria-hidden="true" />
          </div>
          <p className="text-3xl font-extrabold text-[var(--ink-primary)]">
            {avgProgress}%
          </p>
          <p className="text-xs text-[var(--ink-secondary)]">
            Across active curricula
          </p>
        </div>

        <div className="surface-card rounded-2xl p-5 space-y-1">
          <div className="flex items-center justify-between text-xs font-semibold text-[var(--ink-muted)]">
            <span>Learning Streak</span>
            <Flame className="h-4 w-4 text-[var(--accent-amber)]" aria-hidden="true" />
          </div>
          <p className="text-3xl font-extrabold text-[var(--ink-primary)]">
            {profile?.streakDays || 1} day{(profile?.streakDays || 1) === 1 ? '' : 's'}
          </p>
          <p className="text-xs text-[var(--ink-secondary)]">
            Active on {profile?.lastActiveDate || 'today'}
          </p>
        </div>

        <div className="surface-card rounded-2xl p-5 space-y-1">
          <div className="flex items-center justify-between text-xs font-semibold text-[var(--ink-muted)]">
            <span>Certificates &amp; Badges</span>
            <Trophy className="h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />
          </div>
          <p className="text-3xl font-extrabold text-[var(--ink-primary)]">
            {certificates.length} / {earnedBadges.length}
          </p>
          <p className="text-xs text-[var(--ink-secondary)]">
            Verified credentials &amp; honors
          </p>
        </div>
      </section>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 8 cols: Enrolled Courses & Earned Certificates */}
        <div className="lg:col-span-8 space-y-6">
          <section className="space-y-4">
            <h2 className="text-lg font-bold text-[var(--ink-primary)]">
              Enrolled Courses
            </h2>

            {enrollments.length === 0 ? (
              <div className="surface-card rounded-2xl p-8 text-center space-y-3">
                <p className="text-sm text-[var(--ink-secondary)]">
                  You have not enrolled in any courses yet. Visit the catalog to start learning.
                </p>
                <Link href="/">
                  <Button variant="primary" size="sm">
                    Browse Catalog
                  </Button>
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {enrollments.map((enrollment) => (
                  <article
                    key={enrollment.id}
                    className="surface-card rounded-2xl overflow-hidden flex flex-col"
                  >
                    <div className="aspect-[16/9] bg-[var(--surface-subtle)] relative">
                      <img
                        src={enrollment.courseThumbnail || '/images/course-systems-arch.jpg'}
                        alt={enrollment.courseTitle}
                        className="h-full w-full object-cover"
                      />
                      <div className="absolute top-3 right-3">
                        <Badge
                          tone={
                            enrollment.status === 'completed' ? 'success' : 'primary'
                          }
                        >
                          {enrollment.status === 'completed'
                            ? 'Completed'
                            : 'In Progress'}
                        </Badge>
                      </div>
                    </div>
                    <div className="p-4 flex-1 flex flex-col justify-between gap-4">
                      <div className="space-y-1">
                        <h3 className="font-bold text-base text-[var(--ink-primary)] leading-snug">
                          {enrollment.courseTitle}
                        </h3>
                        <p className="text-xs text-[var(--ink-muted)]">
                          {enrollment.instructorName}
                        </p>
                      </div>

                      <div className="space-y-3">
                        <ProgressBar
                          value={enrollment.progressPercent}
                          label={`${enrollment.completedLessonsCount}/${enrollment.totalLessonsCount} lessons`}
                        />
                        <Link
                          href={`/courses/${enrollment.courseId}`}
                          className="block"
                        >
                          <Button variant="primary" size="sm" className="w-full">
                            {enrollment.status === 'completed'
                              ? 'Review Materials'
                              : 'Resume Course'}
                            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                          </Button>
                        </Link>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          {/* Earned Certificates */}
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-[var(--ink-primary)]">
                Earned Certificates
              </h2>
              <span className="text-xs text-[var(--ink-muted)]">
                Auto-issued at 100% syllabus completion
              </span>
            </div>

            {certificates.length === 0 ? (
              <div className="surface-subtle rounded-2xl p-6 flex items-center gap-4">
                <Award className="h-8 w-8 text-[var(--ink-muted)] shrink-0" aria-hidden="true" />
                <div>
                  <p className="text-sm font-semibold text-[var(--ink-primary)]">
                    No certificates earned yet
                  </p>
                  <p className="text-xs text-[var(--ink-secondary)]">
                    Complete all lessons and quizzes in any enrolled course to unlock your verified completion certificate.
                  </p>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {certificates.map((cert) => (
                  <div
                    key={cert.id}
                    className="surface-card rounded-2xl p-5 flex flex-col justify-between gap-4 border-l-4 border-l-[var(--accent-success)]"
                  >
                    <div className="space-y-1.5">
                      <Badge tone="success">Verified Credential</Badge>
                      <h3 className="font-bold text-base text-[var(--ink-primary)]">
                        {cert.courseTitle}
                      </h3>
                      <p className="text-xs text-[var(--ink-secondary)]">
                        Issued {formatShortDate(cert.issuedAt)} · Instructor: {cert.instructorName}
                      </p>
                      <p className="font-mono text-[11px] text-[var(--ink-muted)]">
                        ID: {cert.verificationCode}
                      </p>
                    </div>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => setSelectedCert(cert)}
                    >
                      <Award className="h-4 w-4" aria-hidden="true" />
                      Inspect Certificate
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Right 4 cols: Deadlines, Recent Quizzes, Badges */}
        <div className="lg:col-span-4 space-y-6">
          {/* Upcoming Deadlines */}
          <section className="surface-card rounded-2xl p-5 space-y-4">
            <div className="flex items-center gap-2">
              <CalendarClock className="h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />
              <h2 className="text-sm font-bold text-[var(--ink-primary)]">
                Upcoming Target Deadlines
              </h2>
            </div>

            {enrollments.filter((e) => e.status === 'active').length === 0 ? (
              <p className="text-xs text-[var(--ink-muted)]">
                No pending course deadlines right now.
              </p>
            ) : (
              <ul className="space-y-3">
                {enrollments
                  .filter((e) => e.status === 'active')
                  .map((e) => (
                    <li
                      key={e.id}
                      className="rounded-xl bg-[var(--surface-subtle)] p-3 flex items-start justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <Link
                          href={`/courses/${e.courseId}`}
                          className="text-xs font-bold text-[var(--ink-primary)] hover:text-[var(--accent-primary)] block truncate"
                        >
                          {e.courseTitle}
                        </Link>
                        <p className="text-[11px] text-[var(--ink-muted)] mt-0.5">
                          Target finish: {formatShortDate(e.nextDeadline)}
                        </p>
                      </div>
                      <Badge tone="amber">{e.progressPercent}%</Badge>
                    </li>
                  ))}
              </ul>
            )}
          </section>

          {/* Recent Quiz Activity */}
          <section className="surface-card rounded-2xl p-5 space-y-4">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />
              <h2 className="text-sm font-bold text-[var(--ink-primary)]">
                Recent Assessment Activity
              </h2>
            </div>

            {submissions.length === 0 ? (
              <p className="text-xs text-[var(--ink-muted)]">
                Completed quizzes will appear here with scores and instructor feedback.
              </p>
            ) : (
              <ul className="space-y-3">
                {submissions.slice(0, 5).map((sub) => (
                  <li
                    key={sub.id}
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] p-3 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[var(--ink-primary)] truncate">
                        {sub.quizTitle}
                      </span>
                      <Badge tone={sub.passed ? 'success' : 'danger'}>
                        {sub.scorePercent}%
                      </Badge>
                    </div>
                    <p className="text-[11px] text-[var(--ink-muted)]">
                      {sub.courseTitle} · {formatShortDate(sub.submittedAt)}
                    </p>
                    {sub.instructorFeedback && (
                      <p className="text-xs rounded-md bg-[var(--accent-primary-soft)] px-2.5 py-1.5 text-[var(--ink-primary)]">
                        <span className="font-semibold">Instructor note:</span>{' '}
                        {sub.instructorFeedback}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Badges */}
          <section className="surface-card rounded-2xl p-5 space-y-4">
            <div className="flex items-center gap-2">
              <Medal className="h-4 w-4 text-[var(--accent-amber)]" aria-hidden="true" />
              <h2 className="text-sm font-bold text-[var(--ink-primary)]">
                Earned Badges ({earnedBadges.length})
              </h2>
            </div>
            <div className="space-y-2.5">
              {earnedBadges.map((code) => {
                const info = BADGE_CATALOG[code] || {
                  label: code,
                  desc: 'Milestone achievement',
                };
                return (
                  <div
                    key={code}
                    className="flex items-center gap-3 rounded-xl bg-[var(--surface-subtle)] px-3 py-2.5"
                  >
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent-amber-soft)] text-[var(--accent-amber)] shrink-0">
                      <Trophy className="h-4 w-4" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[var(--ink-primary)]">
                        {info.label}
                      </p>
                      <p className="text-[11px] text-[var(--ink-muted)]">
                        {info.desc}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </div>

      {/* Printable Certificate Modal */}
      {selectedCert && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="certificate-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
        >
          <div className="surface-card relative w-full max-w-2xl rounded-2xl p-8 sm:p-10 space-y-6 border-2 border-[var(--border-strong)]">
            <button
              type="button"
              onClick={() => setSelectedCert(null)}
              aria-label="Close certificate preview"
              className="absolute top-4 right-4 rounded-lg p-2 text-[var(--ink-muted)] hover:bg-[var(--surface-subtle)] cursor-pointer"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>

            <div className="text-center space-y-4 py-4 border-y border-[var(--border-subtle)]">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[var(--accent-success-soft)] text-[var(--accent-success)]">
                <Award className="h-6 w-6" aria-hidden="true" />
              </div>
              <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[var(--ink-muted)]">
                Faculty Desk · Certificate of Completion
              </p>
              <h3
                id="certificate-modal-title"
                className="text-2xl sm:text-3xl font-extrabold text-[var(--ink-primary)]"
              >
                {selectedCert.studentName}
              </h3>
              <p className="text-sm text-[var(--ink-secondary)]">
                has successfully completed all syllabus lessons and graded assessments for
              </p>
              <p className="text-xl font-bold text-[var(--accent-primary)]">
                {selectedCert.courseTitle}
              </p>
              <div className="pt-4 flex flex-wrap items-center justify-center gap-6 text-xs text-[var(--ink-muted)]">
                <span>Instructor: {selectedCert.instructorName}</span>
                <span>Issued: {formatShortDate(selectedCert.issuedAt)}</span>
                <span className="font-mono font-semibold text-[var(--ink-primary)]">
                  Verify ID: {selectedCert.verificationCode}
                </span>
              </div>
            </div>

            <div className="flex justify-end gap-3">
              <Button variant="secondary" onClick={() => setSelectedCert(null)}>
                Close
              </Button>
              <Button variant="primary" onClick={() => window.print()}>
                Print / Save PDF
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
