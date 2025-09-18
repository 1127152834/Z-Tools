import { cn } from '@/lib/utils';
import Image from 'next/image';

export function ZToolsLogo({ className }: { className?: string }) {
  return (
    <Image
      src="/z-tools.png"
      alt="Logo of Z-Tools"
      title="Logo of Z-Tools"
      width={96}
      height={96}
      className={cn('size-8 rounded-md', className)}
    />
  );
}
