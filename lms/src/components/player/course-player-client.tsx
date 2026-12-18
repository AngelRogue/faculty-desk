'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Award,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Circle,
  Download,
  FileText,
  HelpCircle,
  PanelLeftClose,
  PanelLeftOpen,
  PlayCircle,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '@/components/providers/auth-provider';
import {
  enrollInCourse,
  saveVideoPlaybackPosition,
  submitQuizAttempt,
  subscribeCourseLessonProgress,
  subscribeUserEnrollments,
  subscribeUserQuizSubmissions,
  toggleLessonCompletion,
} from '@/lib/firestore-service';
import { Badge, Button, ProgressBar } from '@/components/ui/primitives';
import { VideoPlayer } from '@/components/player/video-player';
import { QuizEngine } from '@/components/player/quiz-engine';
import { LessonDiscussions } from '@/components/player/lesson-discussions';
import {
  cn,
  getAllCourseLessons,
  triggerTextDownload,
} from '@/lib/utils';
import type {
  Course,
  Enrollment,
  Lesson,
  LessonProgress,
  QuizSubmission,
} from '@/types/lms';

function LessonTypeIcon({ type }: { type: Lesson['type'] }) {
  if (type === 'video') return <PlayCircle className="h-4 w-4 shrink-0" aria-hidden="true" />;
  if (type === 'quiz') return <HelpCircle className="h-4 w-4 shrink-0" aria-hidden="true" />;
  if (type === 'pdf') return <FileText className="h-4 w-4 shrink-0" aria-hidden="true" />;
  return <BookOpen className="h-4 w-4 shrink-0" aria-hidden="true" />;
}

function renderMarkdownBlocks(markdown: string) {
  const sections = markdown.split(/```[\w]*\n([\s\S]*?)```/g);
  return sections.map((chunk, idx) => {
    if (idx % 2 === 1) {
      return (
        <pre key={`code-${idx}`}>
          <code>{chunk.trim()}</code>
        </pre>
      );
    }
    return chunk
      .split('\n\n')
      .filter((p) => p.trim().length > 0)
      .map((para, pIdx) => {
        const trimmed = para.trim();
        if (trimmed.startsWith('### ')) {
          return <h3 key={`${idx}-${pIdx}`}>{trimmed.replace('### ', '')}</h3>;
        }
        if (trimmed.startsWith('#### ')) {
          return <h4 key={`${idx}-${pIdx}`}>{trimmed.replace('#### ', '')}</h4>;
        }
        if (trimmed.startsWith('- ') || trimmed.startsWith('1. ')) {
          const lines = trimmed.split('\n');
          return (
            <ul key={`${idx}-${pIdx}`} className="list-disc">
              {lines.map((line, lIdx) => (
                <li key={lIdx}>
                  {line.replace(/^(-|\d+\.)\s+/, '').replace(/\*\*(.*?)\*\*/g, '$1')}
                </li>
              ))}
            </ul>
          );
        }
        return (
          <p key={`${idx}-${pIdx}`}>
            {trimmed.replace(/\*\*(.*?)\*\*/g, '$1')}
          </p>
        );
      });
  });
}

export function CoursePlayerClient({ initialCourse }: { initialCourse: Course }) {
  const { user, requireSignIn } = useAuth();
  const course = initialCourse;
  const allLessons = useMemo(() => getAllCourseLessons(course), [course]);

  const [activeLessonId, setActiveLessonId] = useState<string>(
    allLessons[0]?.id || ''
  );
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [collapsedModules, setCollapsedModules] = useState<Record<string, boolean>>({});
  const [activeTab, setActiveTab] = useState<'overview' | 'qa'>('overview');

  const [enrollment, setEnrollment] = useState<Enrollment | null>(null);
  const [progressMap, setProgressMap] = useState<Record<string, LessonProgress>>({});
  const [submissions, setSubmissions] = useState<QuizSubmission[]>([]);
  const [savingCompletion, setSavingCompletion] = useState(false);
  const [certBanner, setCertBanner] = useState(false);

  useEffect(() => {
    if (!user) {
      setEnrollment(null);
      setProgressMap({});
      setSubmissions([]);
      return;
    }

    const unsubEnroll = subscribeUserEnrollments(user.uid, (list) => {
      const found = list.find((e) => e.courseId === course.id) || null;
      setEnrollment(found);
    });

    const unsubProgress = subscribeCourseLessonProgress(
      user.uid,
      course.id,
      setProgressMap
    );

    const unsubQuiz = subscribeUserQuizSubmissions(user.uid, (list) => {
      setSubmissions(list.filter((s) => s.courseId === course.id));
    });

    return () => {
      unsubEnroll();
      unsubProgress();
      unsubQuiz();
    };
  }, [user, course.id]);

  const activeLesson =
    allLessons.find((l) => l.id === activeLessonId) || allLessons[0];
  const activeIndex = allLessons.findIndex((l) => l.id === activeLesson?.id);
  const prevLesson = activeIndex > 0 ? allLessons[activeIndex - 1] : null;
  const nextLesson =
    activeIndex >= 0 && activeIndex < allLessons.length - 1
      ? allLessons[activeIndex + 1]
      : null;

  const activeProgress = activeLesson ? progressMap[activeLesson.id] : undefined;
  const isCompleted = Boolean(activeProgress?.completed);

  const completedCount = allLessons.filter(
    (l) => progressMap[l.id]?.completed
  ).length;
  const progressPercent = Math.round(
    (completedCount / Math.max(1, allLessons.length)) * 100
  );

  const latestQuizSubmission = activeLesson
    ? submissions.find((s) => s.lessonId === activeLesson.id)
    : undefined;

  const handleToggleComplete = async () => {
    if (!activeLesson) return;
    setSavingCompletion(true);
    try {
      const activeUser = await requireSignIn();
      if (!activeUser) return;
      const res = await toggleLessonCompletion(
        activeUser,
        course,
        activeLesson.id,
        !isCompleted,
        activeProgress?.playbackSeconds || 0
      );
      if (res.certificateIssued) {
        setCertBanner(true);
      }
    } finally {
      setSavingCompletion(false);
    }
  };

  const handleSavePosition = async (seconds: number) => {
    if (!user || !activeLesson) return;
    await saveVideoPlaybackPosition(user.uid, course.id, activeLesson.id, seconds);
  };

  const handleQuizSubmit = async (params: {
    selectedAnswers: number[];
    correctCount: number;
    totalQuestions: number;
  }) => {
    if (!activeLesson || !activeLesson.quiz) return null;
    const activeUser = await requireSignIn();
    if (!activeUser) return null;
    if (!enrollment) {
      await enrollInCourse(activeUser, course);
    }
    return submitQuizAttempt({
      user: activeUser,
      course,
      lessonId: activeLesson.id,
      quizTitle: activeLesson.quiz.title,
      selectedAnswers: params.selectedAnswers,
      correctCount: params.correctCount,
      totalQuestions: params.totalQuestions,
      passThreshold: activeLesson.quiz.passThreshold,
    });
  };

  const handleEnrollBanner = async () => {
    const activeUser = await requireSignIn();
    if (!activeUser) return;
    await enrollInCourse(activeUser, course);
  };

  if (!activeLesson) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center">
        <p className="text-[var(--ink-secondary)]">This course has no lessons yet.</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 py-6 space-y-5">
      {/* Top Breadcrumb & Distraction-Free Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ink-secondary)] hover:text-[var(--accent-primary)] shrink-0"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            Catalog
          </Link>
          <span className="text-[var(--border-strong)]">/</span>
          <h1 className="text-base sm:text-lg font-bold text-[var(--ink-primary)] truncate">
            {course.title}
          </h1>
        </div>

        <div className="flex items-center gap-3">
          {!enrollment && (
            <Button variant="primary" size="sm" onClick={() => void handleEnrollBanner()}>
              Enroll &amp; Track Progress
            </Button>
          )}
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setSidebarOpen((o) => !o)}
            aria-expanded={sidebarOpen}
            aria-controls="syllabus-sidebar"
          >
            {sidebarOpen ? (
              <>
                <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
                <span className="hidden sm:inline">Hide Syllabus</span>
              </>
            ) : (
              <>
                <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
                <span className="hidden sm:inline">Show Syllabus</span>
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Certificate Awarded Celebration Banner */}
      {(certBanner || progressPercent >= 100) && user && (
        <div
          role="status"
          aria-live="polite"
          className="rounded-2xl border border-emerald-300 dark:border-emerald-800 bg-[var(--accent-success-soft)] px-5 py-4 flex flex-wrap items-center justify-between gap-4"
        >
          <div className="flex items-center gap-3">
            <Award className="h-6 w-6 text-[var(--accent-success)] shrink-0" aria-hidden="true" />
            <div>
              <p className="font-bold text-sm text-[var(--ink-primary)]">
                Course Complete — Verifiable Certificate Earned!
              </p>
              <p className="text-xs text-[var(--ink-secondary)]">
                You completed 100% of {course.title}. View and download your credential in your Student Dashboard.
              </p>
            </div>
          </div>
          <Link href="/dashboard">
            <Button variant="primary" size="sm">
              View Certificate
            </Button>
          </Link>
        </div>
      )}

      {/* Main Two-Column Learning Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Collapsible Syllabus Sidebar */}
        {sidebarOpen && (
          <aside
            id="syllabus-sidebar"
            aria-label="Course syllabus"
            className="lg:col-span-4 xl:col-span-3 surface-card rounded-2xl p-4 space-y-4 lg:sticky lg:top-20 max-h-[calc(100vh-7rem)] overflow-y-auto"
          >
            <div className="space-y-2 pb-3 border-b border-[var(--border-subtle)]">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)]">
                  Syllabus Progress
                </span>
                <span className="text-xs font-medium text-[var(--ink-secondary)]">
                  {completedCount}/{allLessons.length} done
                </span>
              </div>
              <ProgressBar value={progressPercent} />
            </div>

            <div className="space-y-3">
              {course.modules.map((mod, mIdx) => {
                const collapsed = Boolean(collapsedModules[mod.id]);
                return (
                  <div
                    key={mod.id}
                    className="rounded-xl border border-[var(--border-subtle)] overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setCollapsedModules((prev) => ({
                          ...prev,
                          [mod.id]: !prev[mod.id],
                        }))
                      }
                      aria-expanded={!collapsed}
                      className="w-full flex items-center justify-between gap-2 bg-[var(--surface-subtle)] px-3.5 py-2.5 text-left cursor-pointer hover:bg-[var(--surface-muted)] transition-colors"
                    >
                      <div className="min-w-0">
                        <p className="text-[11px] font-mono uppercase text-[var(--ink-muted)]">
                          Module {mIdx + 1}
                        </p>
                        <p className="text-xs font-bold text-[var(--ink-primary)] truncate">
                          {mod.title}
                        </p>
                      </div>
                      <ChevronDown
                        className={cn(
                          'h-4 w-4 text-[var(--ink-muted)] shrink-0 transition-transform',
                          collapsed && '-rotate-90'
                        )}
                        aria-hidden="true"
                      />
                    </button>

                    {!collapsed && (
                      <ul className="divide-y divide-[var(--border-subtle)] bg-[var(--surface-elevated)]">
                        {mod.lessons.map((lesson) => {
                          const selected = lesson.id === activeLesson.id;
                          const done = Boolean(progressMap[lesson.id]?.completed);
                          return (
                            <li key={lesson.id}>
                              <button
                                type="button"
                                onClick={() => setActiveLessonId(lesson.id)}
                                className={cn(
                                  'w-full flex items-start gap-2.5 px-3.5 py-2.5 text-left transition-colors cursor-pointer',
                                  selected
                                    ? 'bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]'
                                    : 'hover:bg-[var(--surface-subtle)] text-[var(--ink-primary)]'
                                )}
                              >
                                <span className="mt-0.5 shrink-0">
                                  {done ? (
                                    <CheckCircle2
                                      className="h-4 w-4 text-[var(--accent-success)]"
                                      aria-label="Completed"
                                    />
                                  ) : (
                                    <Circle
                                      className="h-4 w-4 text-[var(--ink-muted)]"
                                      aria-hidden="true"
                                    />
                                  )}
                                </span>
                                <div className="min-w-0 flex-1">
                                  <p className="text-xs font-semibold leading-snug">
                                    {lesson.title}
                                  </p>
                                  <div className="mt-1 flex items-center gap-2 text-[11px] text-[var(--ink-muted)]">
                                    <LessonTypeIcon type={lesson.type} />
                                    <span className="capitalize">{lesson.type}</span>
                                    <span>·</span>
                                    <span>{lesson.durationMinutes}m</span>
                                  </div>
                                </div>
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>
                );
              })}
            </div>
          </aside>
        )}

        {/* Primary Lesson Canvas */}
        <div
          className={cn(
            'space-y-6',
            sidebarOpen ? 'lg:col-span-8 xl:col-span-9' : 'lg:col-span-12 max-w-5xl mx-auto w-full'
          )}
        >
          {/* Lesson Header & Completion Toggle */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Badge tone="primary" className="capitalize">
                  {activeLesson.type}
                </Badge>
                <span className="text-xs text-[var(--ink-muted)]">
                  Lesson {activeIndex + 1} of {allLessons.length} ·{' '}
                  {activeLesson.durationMinutes} min
                </span>
              </div>
              <h2 className="text-2xl font-extrabold text-[var(--ink-primary)]">
                {activeLesson.title}
              </h2>
            </div>

            <Button
              variant={isCompleted ? 'secondary' : 'primary'}
              size="md"
              disabled={savingCompletion}
              onClick={() => void handleToggleComplete()}
              className="shrink-0"
            >
              <CheckCircle2
                className={cn(
                  'h-4 w-4',
                  isCompleted && 'text-[var(--accent-success)]'
                )}
                aria-hidden="true"
              />
              {savingCompletion
                ? 'Saving...'
                : isCompleted
                  ? 'Completed (Undo)'
                  : 'Mark Lesson Complete'}
            </Button>
          </div>

          {/* Lesson Content Area by Type */}
          {activeLesson.type === 'video' && (
            <VideoPlayer
              src={activeLesson.videoUrl}
              poster={course.thumbnailUrl}
              title={activeLesson.title}
              initialSeconds={activeProgress?.playbackSeconds || 0}
              chapters={activeLesson.videoChapters}
              onSavePosition={(sec) => void handleSavePosition(sec)}
              onCompleteSuggest={() => {
                if (!isCompleted && user) void handleToggleComplete();
              }}
            />
          )}

          {activeLesson.type === 'text' && activeLesson.contentMarkdown && (
            <div className="surface-card rounded-2xl p-6 sm:p-8 prose-lesson">
              {renderMarkdownBlocks(activeLesson.contentMarkdown)}
            </div>
          )}

          {activeLesson.type === 'pdf' && (
            <div className="surface-card rounded-2xl p-6 sm:p-8 space-y-5">
              <div className="flex items-start justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
                <div className="space-y-1">
                  <Badge tone="amber">Lecture Packet &amp; Visual Reference</Badge>
                  <h3 className="text-lg font-bold text-[var(--ink-primary)]">
                    {activeLesson.title}
                  </h3>
                  <p className="text-sm text-[var(--ink-secondary)]">
                    {activeLesson.summary}
                  </p>
                </div>
                {activeLesson.resources[0] && (
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() =>
                      triggerTextDownload(
                        `${activeLesson.resources[0].title.toLowerCase().replace(/\s+/g, '-')}.md`,
                        activeLesson.resources[0].contentBody
                      )
                    }
                  >
                    <Download className="h-4 w-4" aria-hidden="true" />
                    Download Packet
                  </Button>
                )}
              </div>

              <div className="space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)]">
                  Key Highlights Covered
                </h4>
                <ul className="space-y-2.5">
                  {(activeLesson.pdfHighlights || []).map((item, i) => (
                    <li
                      key={i}
                      className="flex items-start gap-3 rounded-xl bg-[var(--surface-subtle)] p-3.5 text-sm text-[var(--ink-primary)]"
                    >
                      <Sparkles
                        className="h-4 w-4 text-[var(--accent-primary)] shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {activeLesson.type === 'quiz' && activeLesson.quiz && (
            <QuizEngine
              key={activeLesson.id}
              quiz={activeLesson.quiz}
              latestSubmission={latestQuizSubmission}
              onSubmitQuiz={handleQuizSubmit}
            />
          )}

          {/* Previous / Next Navigation Bar */}
          <div className="flex items-center justify-between gap-3 pt-1">
            {prevLesson ? (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setActiveLessonId(prevLesson.id)}
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                Previous: {prevLesson.title}
              </Button>
            ) : (
              <div />
            )}

            {nextLesson ? (
              <Button
                variant="primary"
                size="sm"
                onClick={() => setActiveLessonId(nextLesson.id)}
              >
                Next: {nextLesson.title}
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            ) : (
              <Link href="/dashboard">
                <Button variant="secondary" size="sm">
                  Back to Student Dashboard
                </Button>
              </Link>
            )}
          </div>

          {/* Lower Tabbed Section: Overview & Resources / Lesson Q&A */}
          <section className="surface-card rounded-2xl overflow-hidden">
            <div
              role="tablist"
              aria-label="Lesson details and Q&A"
              className="flex border-b border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-4"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'overview'}
                onClick={() => setActiveTab('overview')}
                className={cn(
                  'px-4 py-3 text-sm font-semibold border-b-2 transition-colors cursor-pointer',
                  activeTab === 'overview'
                    ? 'border-[var(--accent-primary)] text-[var(--accent-primary)]'
                    : 'border-transparent text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                )}
              >
                Overview &amp; Downloadable Resources ({activeLesson.resources.length})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'qa'}
                onClick={() => setActiveTab('qa')}
                className={cn(
                  'px-4 py-3 text-sm font-semibold border-b-2 transition-colors cursor-pointer',
                  activeTab === 'qa'
                    ? 'border-[var(--accent-primary)] text-[var(--accent-primary)]'
                    : 'border-transparent text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                )}
              >
                Lesson Q&amp;A Thread
              </button>
            </div>

            <div className="p-5 sm:p-6">
              {activeTab === 'overview' ? (
                <div className="space-y-6">
                  <div className="space-y-2">
                    <h3 className="text-sm font-bold text-[var(--ink-primary)]">
                      Lesson Summary
                    </h3>
                    <p className="text-sm text-[var(--ink-secondary)] leading-relaxed">
                      {activeLesson.summary}
                    </p>
                  </div>

                  <div className="space-y-3">
                    <h3 className="text-sm font-bold text-[var(--ink-primary)]">
                      Downloadable Study Materials
                    </h3>
                    {activeLesson.resources.length === 0 ? (
                      <p className="text-sm text-[var(--ink-muted)]">
                        No downloadable files attached to this lesson.
                      </p>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {activeLesson.resources.map((res) => (
                          <div
                            key={res.id}
                            className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] p-3.5"
                          >
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-[var(--ink-primary)] truncate">
                                {res.title}
                              </p>
                              <p className="text-xs text-[var(--ink-muted)]">
                                {res.fileType} · {res.sizeLabel}
                              </p>
                            </div>
                            <Button
                              variant="secondary"
                              size="sm"
                              onClick={() =>
                                triggerTextDownload(
                                  `${res.title.toLowerCase().replace(/\s+/g, '-')}.md`,
                                  res.contentBody
                                )
                              }
                            >
                              <Download className="h-3.5 w-3.5" aria-hidden="true" />
                              Save
                            </Button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <LessonDiscussions
                  courseId={course.id}
                  courseInstructorId={course.instructorId}
                  lessonId={activeLesson.id}
                  lessonTitle={activeLesson.title}
                />
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
