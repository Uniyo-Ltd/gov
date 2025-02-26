'use client';

import { ScrollController } from '@/components/ScrollController';
import { ReactNode } from 'react';

interface ClientWrapperProps {
  children: ReactNode;
}

export default function ClientWrapper({ children }: ClientWrapperProps) {
  return (
    <ScrollController>
      {children}
    </ScrollController>
  );
} 