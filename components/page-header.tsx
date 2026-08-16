'use client';

import { SidebarToggle } from '@/components/sidebar-toggle';

export function PageHeader({
  title,
  description,
}: {
  title: string;
  description?: string;
}) {
  return (
    <header className="flex sticky top-0 bg-background py-1.5 items-center px-2 md:px-2 gap-2 border-b">
      <SidebarToggle />
      <div className="flex flex-col px-1 py-1">
        <h1 className="text-lg font-semibold leading-tight">{title}</h1>
        {description && (
          <p className="text-sm text-muted-foreground">{description}</p>
        )}
      </div>
    </header>
  );
}
