import { NextResponse } from 'next/server';
import { getAdminFirestore } from '@/lib/firebase-admin';
import { SEED_COURSES } from '@/lib/seed-courses';
import type { Course } from '@/types/lms';

export const dynamic = 'force-dynamic';

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const db = getAdminFirestore();
    const coursesCol = db.collection('courses');
    const docSnap = await coursesCol.doc(id).get();

    if (!docSnap.exists) {
      // Seed catalog if database is completely empty
      const anySnap = await coursesCol.limit(1).get();
      if (anySnap.empty) {
        const batch = db.batch();
        for (const course of SEED_COURSES) {
          const { id: cid, ...data } = course;
          batch.set(coursesCol.doc(cid), data);
        }
        await batch.commit();
        const seededDoc = await coursesCol.doc(id).get();
        if (seededDoc.exists) {
          const course: Course = {
            ...(seededDoc.data() as Omit<Course, 'id'>),
            id: seededDoc.id,
          };
          return NextResponse.json({ course });
        }
      }
      return NextResponse.json({ error: 'Course not found.' }, { status: 404 });
    }

    const data = docSnap.data() as Omit<Course, 'id'>;
    if (data.status !== 'published') {
      return NextResponse.json({ error: 'Course is not published.' }, { status: 403 });
    }

    return NextResponse.json({ course: { ...data, id: docSnap.id } });
  } catch (error) {
    console.error('Error loading course detail:', error);
    return NextResponse.json(
      { error: 'Unable to load course.' },
      { status: 500 }
    );
  }
}
