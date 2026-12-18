import React from 'react';
import { notFound } from 'next/navigation';
import { getAdminFirestore } from '@/lib/firebase-admin';
import { SEED_COURSES } from '@/lib/seed-courses';
import { CoursePlayerClient } from '@/components/player/course-player-client';
import type { Course } from '@/types/lms';

export const dynamic = 'force-dynamic';

async function loadCourse(id: string): Promise<Course | null> {
  try {
    const db = getAdminFirestore();
    const docSnap = await db.collection('courses').doc(id).get();
    if (docSnap.exists) {
      return { ...(docSnap.data() as Omit<Course, 'id'>), id: docSnap.id };
    }
    const seedMatch = SEED_COURSES.find((c) => c.id === id || c.slug === id);
    if (seedMatch) {
      const { id: cid, ...rest } = seedMatch;
      await db.collection('courses').doc(cid).set(rest);
      return seedMatch;
    }
    return null;
  } catch {
    return SEED_COURSES.find((c) => c.id === id || c.slug === id) || null;
  }
}

export default async function CoursePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const course = await loadCourse(id);
  if (!course) {
    notFound();
  }
  return <CoursePlayerClient initialCourse={course} />;
}
