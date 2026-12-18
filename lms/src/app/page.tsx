import React from 'react';
import { getAdminFirestore } from '@/lib/firebase-admin';
import { SEED_COURSES } from '@/lib/seed-courses';
import { CatalogClient } from '@/components/catalog/catalog-client';
import type { Course } from '@/types/lms';

export const dynamic = 'force-dynamic';

async function loadInitialCourses(): Promise<Course[]> {
  try {
    const db = getAdminFirestore();
    const coursesCol = db.collection('courses');
    const check = await coursesCol.limit(1).get();
    if (check.empty) {
      const batch = db.batch();
      for (const course of SEED_COURSES) {
        const { id, ...data } = course;
        batch.set(coursesCol.doc(id), data);
      }
      await batch.commit();
    }
    const snap = await coursesCol.where('status', '==', 'published').get();
    return snap.docs
      .map((doc) => ({ ...(doc.data() as Omit<Course, 'id'>), id: doc.id }))
      .sort((a, b) => b.enrollmentCount - a.enrollmentCount);
  } catch (err) {
    console.warn('Catalog SSR fallback (will sync client-side when signed in):', err);
    return SEED_COURSES;
  }
}

export default async function HomePage() {
  const initialCourses = await loadInitialCourses();
  return <CatalogClient initialCourses={initialCourses} />;
}
