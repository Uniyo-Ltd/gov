'use client';

import { ScrollController } from '@/components/ScrollController';
import { ReactNode } from 'react';

interface ClientRootLayoutProps {
  children: ReactNode;
}

export default function ClientRootLayout({ children }: ClientRootLayoutProps) {
  return (
    <ScrollController>
      {children}
    </ScrollController>
  );
} 