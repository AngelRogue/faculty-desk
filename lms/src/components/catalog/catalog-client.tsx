'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  Filter,
  Search,
  SlidersHorizontal,
  Star,
  Users,
} from 'lucide-react';
import { useAuth } from '@/components/providers/auth-provider';
import {
  enrollInCourse,
  subscribePublishedCourses,
  subscribeUserEnrollments,
} from '@/lib/firestore-service';
import { Badge, Button, ProgressBar } from '@/components/ui/primitives';
import { cn, formatCurrency, getAllCourseLessons } from '@/lib/utils';
import type { Course, CourseLevel, Enrollment } from '@/types/lms';

const CATEGORIES = [
  'All Categories',
  'Systems Engineering',
  'Design',
  'AI & Data',
  'Web Development',
  'Security',
];

const LEVELS: ('All Levels' | CourseLevel)[] = [
  'All Levels',
  'Beginner',
  'Intermediate',
  'Advanced',
];

export function CatalogClient({ initialCourses }: { initialCourses: Course[] }) {
  const router = useRouter();
  const { user, requireSignIn } = useAuth();
  const [courses, setCourses] = useState<Course[]>(initialCourses);
  const [enrollments, setEnrollments] = useState<Record<string, Enrollment>>({});
  const [enrollingId, setEnrollingId] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All Categories');
  const [selectedLevel, setSelectedLevel] = useState<'All Levels' | CourseLevel>('All Levels');
  const [priceFilter, setPriceFilter] = useState<'all' | 'free' | 'paid'>('all');
  const [minRating, setMinRating] = useState<number>(0);
  const [sortBy, setSortBy] = useState<'popular' | 'rating' | 'price_asc' | 'duration'>('popular');

  useEffect(() => {
    if (!user) {
      setEnrollments({});
      return;
    }

    const unsubCourses = subscribePublishedCourses(
      (live) => {
        if (live.length > 0) setCourses(live);
      },
      () => {
        // Keep SSR-loaded courses if listener encounters transient error
      }
    );

    const unsubEnrollments = subscribeUserEnrollments(user.uid, (list) => {
      const map: Record<string, Enrollment> = {};
      list.forEach((e) => {
        map[e.courseId] = e;
      });
      setEnrollments(map);
    });

    return () => {
      unsubCourses();
      unsubEnrollments();
    };
  }, [user]);

  const filteredCourses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = courses.filter((course) => {
      if (selectedCategory !== 'All Categories' && course.category !== selectedCategory) {
        return false;
      }
      if (selectedLevel !== 'All Levels' && course.level !== selectedLevel) {
        return false;
      }
      if (priceFilter === 'free' && course.price > 0) return false;
      if (priceFilter === 'paid' && course.price === 0) return false;
      if (course.rating < minRating) return false;
      if (q) {
        const hay = `${course.title} ${course.subtitle} ${course.category} ${course.instructorName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'rating') return b.rating - a.rating;
      if (sortBy === 'price_asc') return a.price - b.price;
      if (sortBy === 'duration') return a.durationHours - b.durationHours;
      return b.enrollmentCount - a.enrollmentCount;
    });
  }, [courses, searchQuery, selectedCategory, selectedLevel, priceFilter, minRating, sortBy]);

  const handleEnroll = async (course: Course) => {
    setEnrollingId(course.id);
    try {
      const activeUser = await requireSignIn();
      if (!activeUser) return;
      await enrollInCourse(activeUser, course);
      router.push(`/courses/${course.id}`);
    } catch (err) {
      console.error('Enrollment failed:', err);
    } finally {
      setEnrollingId(null);
    }
  };

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedCategory('All Categories');
    setSelectedLevel('All Levels');
    setPriceFilter('all');
    setMinRating(0);
    setSortBy('popular');
  };

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    selectedCategory !== 'All Categories' ||
    selectedLevel !== 'All Levels' ||
    priceFilter !== 'all' ||
    minRating > 0;

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      {/* Editorial Hero Section */}
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b border-[var(--border-subtle)] pb-8">
        <div className="max-w-2xl space-y-3">
          <p className="text-xs font-semibold uppercase tracking-widest text-[var(--accent-primary)]">
            Course Catalog &amp; Learning Studio
          </p>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[var(--ink-primary)]">
            Structured courses built for deep technical mastery.
          </h1>
          <p className="text-base text-[var(--ink-secondary)] leading-relaxed">
            Explore peer-reviewed curricula with video lectures, downloadable reference guides,
            automated mastery quizzes, and verifiable completion certificates.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <Link href="/dashboard">
            <Button variant="secondary" size="md">
              Student Dashboard
            </Button>
          </Link>
          <Link href="/instructor">
            <Button variant="primary" size="md">
              Teach on Faculty Desk
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </Link>
        </div>
      </section>

      {/* Search & Filter Bar */}
      <section
        aria-label="Course search and filters"
        className="surface-card rounded-2xl p-4 sm:p-5 space-y-4"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
          <div className="lg:col-span-5 relative">
            <label htmlFor="catalog-search" className="sr-only">
              Search courses
            </label>
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--ink-muted)]"
              aria-hidden="true"
            />
            <input
              id="catalog-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search courses, instructors, or topics..."
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] py-2.5 pl-10 pr-4 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
            />
          </div>

          <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div>
              <label htmlFor="filter-level" className="sr-only">
                Difficulty level
              </label>
              <select
                id="filter-level"
                value={selectedLevel}
                onChange={(e) =>
                  setSelectedLevel(e.target.value as 'All Levels' | CourseLevel)
                }
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-3 py-2.5 text-sm text-[var(--ink-primary)]"
              >
                {LEVELS.map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {lvl}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="filter-price" className="sr-only">
                Price filter
              </label>
              <select
                id="filter-price"
                value={priceFilter}
                onChange={(e) =>
                  setPriceFilter(e.target.value as 'all' | 'free' | 'paid')
                }
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-3 py-2.5 text-sm text-[var(--ink-primary)]"
              >
                <option value="all">All Prices</option>
                <option value="free">Free Only</option>
                <option value="paid">Paid Courses</option>
              </select>
            </div>

            <div>
              <label htmlFor="filter-rating" className="sr-only">
                Minimum rating
              </label>
              <select
                id="filter-rating"
                value={minRating}
                onChange={(e) => setMinRating(Number(e.target.value))}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-3 py-2.5 text-sm text-[var(--ink-primary)]"
              >
                <option value={0}>Any Rating</option>
                <option value={4.5}>4.5★ &amp; up</option>
                <option value={4.8}>4.8★ &amp; up</option>
              </select>
            </div>

            <div>
              <label htmlFor="sort-courses" className="sr-only">
                Sort courses
              </label>
              <select
                id="sort-courses"
                value={sortBy}
                onChange={(e) =>
                  setSortBy(
                    e.target.value as 'popular' | 'rating' | 'price_asc' | 'duration'
                  )
                }
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-3 py-2.5 text-sm text-[var(--ink-primary)]"
              >
                <option value="popular">Most Popular</option>
                <option value="rating">Highest Rated</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="duration">Shortest First</option>
              </select>
            </div>
          </div>
        </div>

        {/* Category Pills */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Course categories">
            {CATEGORIES.map((category) => {
              const active = selectedCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  onClick={() => setSelectedCategory(category)}
                  className={cn(
                    'rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer',
                    active
                      ? 'bg-[var(--ink-primary)] text-[var(--surface-elevated)]'
                      : 'bg-[var(--surface-subtle)] text-[var(--ink-secondary)] hover:bg-[var(--surface-muted)] hover:text-[var(--ink-primary)]'
                  )}
                >
                  {category}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-3 text-xs text-[var(--ink-muted)]">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
              Showing {filteredCourses.length} of {courses.length} courses
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="font-semibold text-[var(--accent-primary)] hover:underline cursor-pointer"
              >
                Clear filters
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Course Grid */}
      {filteredCourses.length === 0 ? (
        <div className="surface-card rounded-2xl p-12 text-center space-y-3">
          <Filter className="mx-auto h-8 w-8 text-[var(--ink-muted)]" aria-hidden="true" />
          <h2 className="text-lg font-bold text-[var(--ink-primary)]">
            No courses match your active filters
          </h2>
          <p className="text-sm text-[var(--ink-secondary)] max-w-md mx-auto">
            Try clearing one or more filters or broadening your search query.
          </p>
          <Button variant="secondary" onClick={resetFilters}>
            Reset all filters
          </Button>
        </div>
      ) : (
        <section
          aria-label="Available courses"
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
        >
          {filteredCourses.map((course) => {
            const enrollment = enrollments[course.id];
            const totalLessons = getAllCourseLessons(course).length;

            return (
              <article
                key={course.id}
                className="surface-card rounded-2xl overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--border-strong)]"
              >
                <Link
                  href={`/courses/${course.id}`}
                  className="block relative aspect-[16/9] overflow-hidden bg-[var(--surface-subtle)]"
                >
                  <img
                    src={course.thumbnailUrl}
                    alt={course.title}
                    className="h-full w-full object-cover transition-transform duration-300 hover:scale-[1.03]"
                  />
                  <div className="absolute top-3 left-3 flex items-center gap-1.5">
                    <span className="rounded-md bg-[var(--surface-elevated)]/95 px-2.5 py-1 text-[11px] font-semibold text-[var(--ink-primary)] shadow-xs backdrop-blur-xs">
                      {course.category}
                    </span>
                  </div>
                  <div className="absolute top-3 right-3">
                    <span
                      className={cn(
                        'rounded-md px-2.5 py-1 text-xs font-bold shadow-xs',
                        course.price === 0
                          ? 'bg-[var(--accent-success)] text-white'
                          : 'bg-[var(--ink-primary)] text-[var(--surface-elevated)]'
                      )}
                    >
                      {formatCurrency(course.price)}
                    </span>
                  </div>
                </Link>

                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <Badge
                        tone={
                          course.level === 'Beginner'
                            ? 'success'
                            : course.level === 'Intermediate'
                              ? 'primary'
                              : 'amber'
                        }
                      >
                        {course.level}
                      </Badge>
                      <div className="flex items-center gap-1 text-xs font-semibold text-[var(--ink-primary)]">
                        <Star
                          className="h-3.5 w-3.5 fill-amber-500 text-amber-500"
                          aria-hidden="true"
                        />
                        <span>{course.rating.toFixed(1)}</span>
                        <span className="text-[var(--ink-muted)] font-normal">
                          ({course.reviewCount})
                        </span>
                      </div>
                    </div>

                    <Link href={`/courses/${course.id}`} className="block group">
                      <h2 className="text-lg font-bold text-[var(--ink-primary)] leading-snug group-hover:text-[var(--accent-primary)] transition-colors">
                        {course.title}
                      </h2>
                    </Link>

                    <p className="text-sm text-[var(--ink-secondary)] line-clamp-2 leading-relaxed">
                      {course.subtitle}
                    </p>

                    <p className="text-xs font-medium text-[var(--ink-muted)]">
                      By <span className="text-[var(--ink-primary)]">{course.instructorName}</span>
                    </p>
                  </div>

                  <div className="space-y-4 pt-2 border-t border-[var(--border-subtle)]">
                    <div className="flex items-center justify-between text-xs text-[var(--ink-muted)]">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                        {course.durationHours}h
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                        {totalLessons} lessons
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Users className="h-3.5 w-3.5" aria-hidden="true" />
                        {course.enrollmentCount.toLocaleString()}
                      </span>
                    </div>

                    {enrollment ? (
                      <div className="space-y-2.5">
                        <ProgressBar
                          value={enrollment.progressPercent}
                          label={
                            enrollment.status === 'completed'
                              ? 'Completed'
                              : `${enrollment.completedLessonsCount}/${enrollment.totalLessonsCount} lessons`
                          }
                        />
                        <Link href={`/courses/${course.id}`} className="block">
                          <Button variant="primary" className="w-full">
                            {enrollment.status === 'completed' ? (
                              <>
                                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                                Review Course
                              </>
                            ) : (
                              <>
                                Continue Learning
                                <ArrowRight className="h-4 w-4" aria-hidden="true" />
                              </>
                            )}
                          </Button>
                        </Link>
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 gap-2">
                        <Link href={`/courses/${course.id}`}>
                          <Button variant="secondary" className="w-full">
                            Preview
                          </Button>
                        </Link>
                        <Button
                          variant="primary"
                          className="w-full"
                          disabled={enrollingId === course.id}
                          onClick={() => void handleEnroll(course)}
                        >
                          {enrollingId === course.id ? 'Enrolling...' : 'Enroll Now'}
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      )}
    </div>
  );
}
