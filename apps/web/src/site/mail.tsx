import type { ReactNode } from 'react';

type MailProps = { address: string; className?: string; children: ReactNode };
/**
 * An address the owner filled in is a link to write to; a mark that still waits for the owner stays plain text. It takes no
 * hyphen where the words around it do: at the end of a line that would read as part of the address.
 */
export function Mail({ address, className = '', children }: MailProps) {
  if (!address.includes('@') || address.includes('[Owner:')) return children;
  return (
    <a href={`mailto:${address.trim()}`} className={`hyphens-none ${className}`.trim()}>
      {children}
    </a>
  );
}
