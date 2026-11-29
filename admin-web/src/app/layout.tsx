import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import './globals.css';

export const metadata: Metadata = {
  title: 'SAIC Campus | Learn by doing. Lead by making.',
  description:
    'Discover practical diploma engineering programs, campus life, and admissions at SAIC Institute of Management and Technology in Dhaka.',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
