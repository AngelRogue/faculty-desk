import type { Metadata } from 'next';
import { Inter, JetBrains_Mono, Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';
import { ThemeProvider } from '@/components/providers/theme-provider';
import { AuthProvider } from '@/components/providers/auth-provider';
import { Navbar } from '@/components/layout/navbar';
import { getRuntimeFirebaseConfig } from '@/lib/firebase-config.server';

export const dynamic = 'force-dynamic';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-jakarta',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Faculty Desk — Modern Learning Management System',
  description:
    'Interactive university-grade learning platform with curated courses, distraction-free course player, automated quizzes, progress analytics, and verified certificates.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const firebaseConfig = getRuntimeFirebaseConfig();

  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${inter.variable} ${jakarta.variable} ${jetbrainsMono.variable}`}
    >
      <body className="min-h-screen flex flex-col bg-[var(--surface-canvas)] text-[var(--ink-primary)] antialiased">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-[var(--accent-primary)] focus:px-4 focus:py-2 focus:text-white focus:font-medium"
        >
          Skip to main content
        </a>
        <ThemeProvider>
          <AuthProvider initialConfig={firebaseConfig}>
            <Navbar />
            <main id="main-content" className="flex-1">
              {children}
            </main>
            <footer className="border-t border-[var(--border-subtle)] bg-[var(--surface-elevated)] mt-16">
              <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-[var(--ink-muted)]">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-[var(--ink-primary)]">
                    Faculty Desk
                  </span>
                  <span>·</span>
                  <span>Modern Academic Learning Platform</span>
                </div>
                <p className="text-xs">
                  Designed for focused study, interactive assessments, and verifiable mastery.
                </p>
              </div>
            </footer>
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
