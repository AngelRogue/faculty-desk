'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  ClipboardCheck,
  DollarSign,
  PenTool,
  Plus,
  Send,
  TrendingUp,
  Users,
} from 'lucide-react';
import { useAuth } from '@/components/providers/auth-provider';
import {
  createInstructorCourse,
  gradeQuizSubmissionInstructor,
  subscribeCourseQuizSubmissions,
  subscribeInstructorCourses,
} from '@/lib/firestore-service';
import { Badge, Button } from '@/components/ui/primitives';
import { formatCurrency, formatShortDate } from '@/lib/utils';
import type { Course, CourseLevel, QuizSubmission } from '@/types/lms';

const COVER_OPTIONS = [
  { label: 'Systems Architecture', url: '/images/course-systems-arch.jpg' },
  { label: 'Design Systems', url: '/images/course-design-systems.jpg' },
  { label: 'AI Engineering', url: '/images/course-ai-engineering.jpg' },
  { label: 'Full-Stack Web', url: '/images/course-fullstack-ts.jpg' },
  { label: 'Data Pipelines', url: '/images/course-data-eng.jpg' },
  { label: 'Cloud Security', url: '/images/course-security-ops.jpg' },
];

export function InstructorStudioClient() {
  const { user, profile, loading, signIn } = useAuth();
  const [myCourses, setMyCourses] = useState<Course[]>([]);
  const [selectedCourseId, setSelectedCourseId] = useState<string>('');
  const [submissions, setSubmissions] = useState<QuizSubmission[]>([]);
  const [feedbackDrafts, setFeedbackDrafts] = useState<Record<string, string>>({});

  // Course & Quiz Builder Form State
  const [showBuilder, setShowBuilder] = useState(false);
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Systems Engineering');
  const [level, setLevel] = useState<CourseLevel>('Intermediate');
  const [price, setPrice] = useState(49);
  const [durationHours, setDurationHours] = useState(6);
  const [thumbnailUrl, setThumbnailUrl] = useState(COVER_OPTIONS[0].url);
  const [moduleTitle, setModuleTitle] = useState('Core Foundations');
  const [lessonTitle, setLessonTitle] = useState('Architecture Overview & Principles');
  const [lessonBody, setLessonBody] = useState(
    '### Core Concepts\n\nIn this lesson we break down the foundational design constraints, performance goals, and trade-offs you will apply throughout this course.'
  );
  const [quizPrompt, setQuizPrompt] = useState(
    'Which principle most directly improves long-term system maintainability?'
  );
  const [quizOptions, setQuizOptions] = useState([
    'Clear modular boundaries and automated regression checks',
    'Hardcoding configuration values directly in UI templates',
    'Skipping schema validation on write operations',
    'Duplicating state across uncoordinated services',
  ]);
  const [quizCorrectIdx, setQuizCorrectIdx] = useState(0);
  const [passThreshold, setPassThreshold] = useState(75);
  const [savingCourse, setSavingCourse] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!user) {
      setMyCourses([]);
      return;
    }
    const unsub = subscribeInstructorCourses(user.uid, (list) => {
      setMyCourses(list);
      if (list.length > 0 && !selectedCourseId) {
        setSelectedCourseId(list[0].id);
      }
    });
    return () => unsub();
  }, [user, selectedCourseId]);

  useEffect(() => {
    if (!user || !selectedCourseId) {
      setSubmissions([]);
      return;
    }
    const unsub = subscribeCourseQuizSubmissions(
      selectedCourseId,
      user.uid,
      setSubmissions
    );
    return () => unsub();
  }, [user, selectedCourseId]);

  const handleCreateCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !title.trim() || !subtitle.trim()) return;
    setSavingCourse(true);
    setStatusMessage(null);
    try {
      const slug = await createInstructorCourse({
        user,
        isAdmin: profile?.role === 'admin',
        title,
        subtitle,
        description: description.trim() || subtitle.trim(),
        category,
        level,
        price,
        durationHours,
        thumbnailUrl,
        modules: [
          {
            id: `mod-${Date.now()}`,
            title: moduleTitle.trim() || 'Module 1',
            summary: 'Core lessons and mastery check.',
            lessons: [
              {
                id: `les-text-${Date.now()}`,
                title: lessonTitle.trim() || 'Introduction',
                type: 'text',
                durationMinutes: 12,
                summary: subtitle.trim(),
                contentMarkdown: lessonBody,
                resources: [
                  {
                    id: `res-${Date.now()}`,
                    title: `${title.trim()} Study Guide`,
                    fileType: 'Guide',
                    sizeLabel: '280 KB',
                    contentBody: `# ${title.trim()}\n\n${lessonBody}`,
                  },
                ],
              },
              {
                id: `les-quiz-${Date.now()}`,
                title: 'Module Mastery Quiz',
                type: 'quiz',
                durationMinutes: 8,
                summary: 'Graded multiple-choice assessment with instant feedback.',
                resources: [],
                quiz: {
                  title: `${title.trim()} Assessment`,
                  passThreshold,
                  questions: [
                    {
                      id: `q-${Date.now()}`,
                      prompt: quizPrompt.trim(),
                      options: quizOptions.map((o) => o.trim()).filter(Boolean),
                      correctIndex: quizCorrectIdx,
                      explanation:
                        'Strong modular boundaries combined with automated verification keep complexity manageable as systems evolve.',
                    },
                  ],
                },
              },
            ],
          },
        ],
      });

      setStatusMessage(
        profile?.role === 'admin'
          ? `Course "${title}" created and published live (${slug}).`
          : `Course "${title}" submitted for Admin approval (${slug}).`
      );
      setTitle('');
      setSubtitle('');
      setDescription('');
      setShowBuilder(false);
    } finally {
      setSavingCourse(false);
    }
  };

  const handleGradeFeedback = async (submissionId: string) => {
    const note = (feedbackDrafts[submissionId] || '').trim();
    if (!note) return;
    await gradeQuizSubmissionInstructor(submissionId, note);
    setFeedbackDrafts((prev) => ({ ...prev, [submissionId]: '' }));
  };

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
            <PenTool className="h-7 w-7" aria-hidden="true" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[var(--ink-primary)]">
            Instructor Course Studio
          </h1>
          <p className="text-sm sm:text-base text-[var(--ink-secondary)] max-w-xl mx-auto">
            Sign in with Google to author courses, build multiple-choice quizzes with pass thresholds,
            review student submissions, and track enrollment revenue.
          </p>
          <Button variant="primary" size="lg" onClick={() => void signIn()}>
            Sign in with Google
          </Button>
        </div>
      </div>
    );
  }

  const totalEnrollments = myCourses.reduce((acc, c) => acc + c.enrollmentCount, 0);
  const estRevenue = myCourses.reduce(
    (acc, c) => acc + c.price * Math.max(1, c.enrollmentCount),
    0
  );
  const pendingGradingCount = submissions.filter((s) => !s.reviewedByInstructor).length;

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[var(--border-subtle)] pb-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[var(--accent-primary)]">
            Instructor Studio
          </p>
          <h1 className="text-3xl font-extrabold text-[var(--ink-primary)] mt-1">
            Curriculum Authoring &amp; Engagement Analytics
          </h1>
          <p className="text-sm text-[var(--ink-secondary)] mt-1">
            Create structured courses with built-in quizzes, track revenue trends, and provide grading feedback.
          </p>
        </div>
        <Button
          variant="primary"
          onClick={() => setShowBuilder((v) => !v)}
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          {showBuilder ? 'Close Course Builder' : 'New Course'}
        </Button>
      </div>

      {statusMessage && (
        <div
          role="status"
          className="rounded-xl border border-emerald-300 dark:border-emerald-800 bg-[var(--accent-success-soft)] px-4 py-3 text-sm font-medium text-[var(--ink-primary)] flex items-center gap-2"
        >
          <CheckCircle2 className="h-4 w-4 text-[var(--accent-success)]" aria-hidden="true" />
          {statusMessage}
        </div>
      )}

      {/* KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="surface-card rounded-2xl p-5 space-y-1">
          <div className="flex items-center justify-between text-xs font-semibold text-[var(--ink-muted)]">
            <span>Authored Courses</span>
            <PenTool className="h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />
          </div>
          <p className="text-3xl font-extrabold text-[var(--ink-primary)]">
            {myCourses.length}
          </p>
          <p className="text-xs text-[var(--ink-secondary)]">
            {myCourses.filter((c) => c.status === 'published').length} published live
          </p>
        </div>

        <div className="surface-card rounded-2xl p-5 space-y-1">
          <div className="flex items-center justify-between text-xs font-semibold text-[var(--ink-muted)]">
            <span>Student Enrollments</span>
            <Users className="h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />
          </div>
          <p className="text-3xl font-extrabold text-[var(--ink-primary)]">
            {totalEnrollments.toLocaleString()}
          </p>
          <p className="text-xs text-[var(--ink-secondary)]">
            Across your catalog
          </p>
        </div>

        <div className="surface-card rounded-2xl p-5 space-y-1">
          <div className="flex items-center justify-between text-xs font-semibold text-[var(--ink-muted)]">
            <span>Estimated Revenue</span>
            <DollarSign className="h-4 w-4 text-[var(--accent-success)]" aria-hidden="true" />
          </div>
          <p className="text-3xl font-extrabold text-[var(--ink-primary)]">
            ${estRevenue.toLocaleString()}
          </p>
          <p className="text-xs text-[var(--ink-secondary)]">
            Gross tuition volume
          </p>
        </div>

        <div className="surface-card rounded-2xl p-5 space-y-1">
          <div className="flex items-center justify-between text-xs font-semibold text-[var(--ink-muted)]">
            <span>Pending Grading Queue</span>
            <ClipboardCheck className="h-4 w-4 text-[var(--accent-amber)]" aria-hidden="true" />
          </div>
          <p className="text-3xl font-extrabold text-[var(--ink-primary)]">
            {pendingGradingCount}
          </p>
          <p className="text-xs text-[var(--ink-secondary)]">
            Quiz submissions awaiting feedback
          </p>
        </div>
      </section>

      {/* Course & Quiz Builder Panel */}
      {showBuilder && (
        <form
          onSubmit={handleCreateCourse}
          className="surface-card rounded-2xl p-6 sm:p-8 space-y-6"
        >
          <div className="border-b border-[var(--border-subtle)] pb-4">
            <h2 className="text-xl font-bold text-[var(--ink-primary)]">
              Create New Course &amp; Assessment
            </h2>
            <p className="text-xs text-[var(--ink-secondary)] mt-1">
              {profile?.role === 'admin'
                ? 'As a verified Admin, your new course publishes immediately to the catalog.'
                : 'New courses enter Pending Review until approved in the Admin Console.'}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="c-title" className="text-xs font-semibold text-[var(--ink-primary)]">
                Course Title *
              </label>
              <input
                id="c-title"
                required
                maxLength={140}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Production Kubernetes & Service Meshes"
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-3.5 py-2 text-sm text-[var(--ink-primary)]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="c-category" className="text-xs font-semibold text-[var(--ink-primary)]">
                Category
              </label>
              <select
                id="c-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-3.5 py-2 text-sm text-[var(--ink-primary)]"
              >
                <option>Systems Engineering</option>
                <option>Design</option>
                <option>AI &amp; Data</option>
                <option>Web Development</option>
                <option>Security</option>
              </select>
            </div>

            <div className="md:col-span-2 space-y-1.5">
              <label htmlFor="c-subtitle" className="text-xs font-semibold text-[var(--ink-primary)]">
                Subtitle *
              </label>
              <input
                id="c-subtitle"
                required
                maxLength={280}
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                placeholder="One-sentence summary of what learners will build and master."
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-3.5 py-2 text-sm text-[var(--ink-primary)]"
              />
            </div>

            <div className="grid grid-cols-3 gap-3 md:col-span-2">
              <div className="space-y-1.5">
                <label htmlFor="c-level" className="text-xs font-semibold text-[var(--ink-primary)]">
                  Difficulty
                </label>
                <select
                  id="c-level"
                  value={level}
                  onChange={(e) => setLevel(e.target.value as CourseLevel)}
                  className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-3 py-2 text-sm text-[var(--ink-primary)]"
                >
                  <option value="Beginner">Beginner</option>
                  <option value="Intermediate">Intermediate</option>
                  <option value="Advanced">Advanced</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <label htmlFor="c-price" className="text-xs font-semibold text-[var(--ink-primary)]">
                  Price (USD, 0 = Free)
                </label>
                <input
                  id="c-price"
                  type="number"
                  min={0}
                  max={999}
                  value={price}
                  onChange={(e) => setPrice(Number(e.target.value))}
                  className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-3 py-2 text-sm text-[var(--ink-primary)]"
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="c-hours" className="text-xs font-semibold text-[var(--ink-primary)]">
                  Duration (Hours)
                </label>
                <input
                  id="c-hours"
                  type="number"
                  min={1}
                  max={120}
                  value={durationHours}
                  onChange={(e) => setDurationHours(Number(e.target.value))}
                  className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-3 py-2 text-sm text-[var(--ink-primary)]"
                />
              </div>
            </div>

            <div className="md:col-span-2 space-y-1.5">
              <span className="text-xs font-semibold text-[var(--ink-primary)]">
                Cover Illustration
              </span>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                {COVER_OPTIONS.map((opt) => (
                  <button
                    key={opt.url}
                    type="button"
                    onClick={() => setThumbnailUrl(opt.url)}
                    className={`rounded-lg overflow-hidden border-2 transition-all cursor-pointer ${
                      thumbnailUrl === opt.url
                        ? 'border-[var(--accent-primary)] scale-[1.02]'
                        : 'border-transparent opacity-75 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={opt.url}
                      alt={opt.label}
                      className="aspect-video w-full object-cover"
                    />
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Initial Module + Lesson + Quiz Builder */}
          <div className="rounded-xl bg-[var(--surface-subtle)] p-5 space-y-4">
            <h3 className="text-sm font-bold text-[var(--ink-primary)]">
              Module 1 &amp; Automated Quiz Builder
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label htmlFor="m-title" className="text-xs font-semibold text-[var(--ink-secondary)]">
                  Module Title
                </label>
                <input
                  id="m-title"
                  value={moduleTitle}
                  onChange={(e) => setModuleTitle(e.target.value)}
                  className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-3 py-2 text-sm text-[var(--ink-primary)]"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="l-title" className="text-xs font-semibold text-[var(--ink-secondary)]">
                  First Lesson Title
                </label>
                <input
                  id="l-title"
                  value={lessonTitle}
                  onChange={(e) => setLessonTitle(e.target.value)}
                  className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-3 py-2 text-sm text-[var(--ink-primary)]"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label htmlFor="l-body" className="text-xs font-semibold text-[var(--ink-secondary)]">
                Lesson Reading Content (Markdown)
              </label>
              <textarea
                id="l-body"
                rows={3}
                value={lessonBody}
                onChange={(e) => setLessonBody(e.target.value)}
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-3 py-2 text-sm text-[var(--ink-primary)]"
              />
            </div>

            <div className="border-t border-[var(--border-subtle)] pt-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-[var(--ink-primary)]">
                  Multiple-Choice Quiz Question
                </span>
                <div className="flex items-center gap-2 text-xs">
                  <label htmlFor="q-threshold" className="text-[var(--ink-secondary)]">
                    Pass Threshold (%):
                  </label>
                  <input
                    id="q-threshold"
                    type="number"
                    min={50}
                    max={100}
                    value={passThreshold}
                    onChange={(e) => setPassThreshold(Number(e.target.value))}
                    className="w-16 rounded-md border border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-2 py-1 text-xs"
                  />
                </div>
              </div>

              <input
                value={quizPrompt}
                onChange={(e) => setQuizPrompt(e.target.value)}
                aria-label="Quiz question prompt"
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-3 py-2 text-sm text-[var(--ink-primary)]"
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {quizOptions.map((opt, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      type="radio"
                      name="correct-opt"
                      checked={quizCorrectIdx === idx}
                      onChange={() => setQuizCorrectIdx(idx)}
                      aria-label={`Mark option ${idx + 1} as correct`}
                    />
                    <input
                      value={opt}
                      onChange={(e) => {
                        const copy = [...quizOptions];
                        copy[idx] = e.target.value;
                        setQuizOptions(copy);
                      }}
                      className="flex-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-2.5 py-1.5 text-xs text-[var(--ink-primary)]"
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-3">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setShowBuilder(false)}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary" disabled={savingCourse}>
              {savingCourse ? 'Saving Course...' : 'Save Course to Catalog'}
            </Button>
          </div>
        </form>
      )}

      {/* Two-Column Courses & Grading Queue */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-7 surface-card rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[var(--ink-primary)]">
              Your Authored Courses
            </h2>
            <TrendingUp className="h-4 w-4 text-[var(--ink-muted)]" aria-hidden="true" />
          </div>

          {myCourses.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[var(--border-strong)] p-8 text-center space-y-2">
              <p className="text-sm text-[var(--ink-secondary)]">
                You have not authored any courses yet. Click &ldquo;New Course&rdquo; above to launch your first curriculum.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[var(--border-subtle)]">
              {myCourses.map((c) => (
                <div
                  key={c.id}
                  className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm text-[var(--ink-primary)] truncate">
                        {c.title}
                      </span>
                      <Badge
                        tone={
                          c.status === 'published'
                            ? 'success'
                            : c.status === 'pending_review'
                              ? 'amber'
                              : 'neutral'
                        }
                      >
                        {c.status.replace('_', ' ')}
                      </Badge>
                    </div>
                    <p className="text-xs text-[var(--ink-muted)]">
                      {c.category} · {c.level} · {formatCurrency(c.price)} ·{' '}
                      {c.enrollmentCount} learners
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <Button
                      variant={selectedCourseId === c.id ? 'primary' : 'secondary'}
                      size="sm"
                      onClick={() => setSelectedCourseId(c.id)}
                    >
                      Submissions
                    </Button>
                    <Link href={`/courses/${c.id}`}>
                      <Button variant="ghost" size="sm">
                        Open
                      </Button>
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="lg:col-span-5 surface-card rounded-2xl p-6 space-y-4">
          <h2 className="text-base font-bold text-[var(--ink-primary)]">
            Student Quiz Grading Queue
          </h2>

          {submissions.length === 0 ? (
            <p className="text-xs text-[var(--ink-muted)]">
              Select one of your courses to inspect student quiz attempts and send personalized feedback.
            </p>
          ) : (
            <div className="space-y-3">
              {submissions.map((sub) => (
                <div
                  key={sub.id}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] p-4 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-bold text-[var(--ink-primary)]">
                        {sub.studentName}
                      </p>
                      <p className="text-[11px] text-[var(--ink-muted)]">
                        {sub.quizTitle} · {formatShortDate(sub.submittedAt)}
                      </p>
                    </div>
                    <Badge tone={sub.passed ? 'success' : 'danger'}>
                      {sub.scorePercent}%
                    </Badge>
                  </div>

                  {sub.reviewedByInstructor && sub.instructorFeedback ? (
                    <p className="text-xs text-[var(--accent-success)] font-medium">
                      Reviewed: &ldquo;{sub.instructorFeedback}&rdquo;
                    </p>
                  ) : (
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={feedbackDrafts[sub.id] || ''}
                        onChange={(e) =>
                          setFeedbackDrafts((prev) => ({
                            ...prev,
                            [sub.id]: e.target.value,
                          }))
                        }
                        placeholder="Add grading note..."
                        aria-label="Instructor feedback"
                        className="flex-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-2.5 py-1.5 text-xs"
                      />
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => void handleGradeFeedback(sub.id)}
                      >
                        <Send className="h-3 w-3" aria-hidden="true" />
                        Save
                      </Button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
