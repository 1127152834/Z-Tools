'use client';

import { NuqsAdapter } from 'nuqs/adapters/next/app';
import { type ReactNode, Suspense } from 'react';

interface NuqsProviderProps {
  children: ReactNode;
}

export function NuqsProvider({ children }: NuqsProviderProps) {
  return (
    <Suspense fallback={<div>{children}</div>}>
      <NuqsAdapter>
        {children}
      </NuqsAdapter>
    </Suspense>
  );
}
