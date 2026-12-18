import type { Metadata } from 'next';
import { InstructorStudioClient } from '@/components/instructor/instructor-studio-client';

export const metadata: Metadata = {
  title: 'Instructor Studio — Faculty Desk',
  description:
    'Create courses, organize video/text/PDF/quiz modules, monitor enrollment revenue, and grade student assessments.',
};

export default function InstructorPage() {
  return <InstructorStudioClient />;
}
