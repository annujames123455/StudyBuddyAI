import type { Metadata } from 'next';
import { AuthProvider } from '@/context/AuthContext';
import { ThemeProvider } from '@/context/ThemeContext';
import LayoutBody from '@/components/LayoutBody';
import './globals.css';

export const metadata: Metadata = {
  title: 'StudyBuddy AI - AI-Powered Study Assistant',
  description: 'A modern AI-powered study dashboard. Upload PDF notes, extract summaries, generate flashcards, practice quizzes, and track goals with a Pomodoro timer.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="m-0 p-0">
        <AuthProvider>
          <ThemeProvider>
            <LayoutBody>{children}</LayoutBody>
          </ThemeProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
