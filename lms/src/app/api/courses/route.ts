import { NextResponse } from 'next/server';
import { getAdminFirestore } from '@/lib/firebase-admin';
import { SEED_COURSES } from '@/lib/seed-courses';
import type { Course } from '@/types/lms';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const db = getAdminFirestore();
    const coursesCol = db.collection('courses');
    const snapshot = await coursesCol.limit(1).get();

    if (snapshot.empty) {
      const batch = db.batch();
      for (const course of SEED_COURSES) {
        const { id, ...data } = course;
        batch.set(coursesCol.doc(id), data);
      }
      await batch.commit();
    }

    const publishedSnap = await coursesCol
      .where('status', '==', 'published')
      .get();

    const courses: Course[] = publishedSnap.docs
      .map((doc) => ({ ...(doc.data() as Omit<Course, 'id'>), id: doc.id }))
      .sort((a, b) => b.enrollmentCount - a.enrollmentCount);

    return NextResponse.json({ courses });
  } catch (error) {
    console.error('Error loading courses from Firestore:', error);
    return NextResponse.json(
      { error: 'Unable to load published courses from the database.' },
      { status: 500 }
    );
  }
}
