import * as React from 'react';
import { Dialog as RadixDialog } from 'radix-ui';
import { cn } from '@/utils/cn';

export const Dialog = RadixDialog.Root;
export const DialogTrigger = RadixDialog.Trigger;
export const DialogPortal = RadixDialog.Portal;
export const DialogClose = RadixDialog.Close;

/** Camada de fundo do Dialog baseado em Radix UI e estilizado com Tailwind CSS. */
export const DialogOverlay = React.forwardRef<
  React.ComponentRef<typeof RadixDialog.Overlay>,
  React.ComponentPropsWithoutRef<typeof RadixDialog.Overlay>
>(({ className, ...props }, ref) => (
  <RadixDialog.Overlay
    ref={ref}
    className={cn(
      'fixed inset-0 z-[70] bg-foreground-primary/35 backdrop-blur-[4px] transition-opacity duration-[200ms] ease-[var(--ease-out)] starting:opacity-0 data-[state=closed]:opacity-0 data-[state=closed]:duration-[150ms] motion-reduce:duration-150',
      className,
    )}
    {...props}
  />
));
DialogOverlay.displayName = 'DialogOverlay';

/** Conteúdo principal do Dialog Radix UI com tokens de superfície, borda e acessibilidade. */
export const DialogContent = React.forwardRef<
  React.ComponentRef<typeof RadixDialog.Content>,
  React.ComponentPropsWithoutRef<typeof RadixDialog.Content>
>(({ className, children, ...props }, ref) => (
  <DialogPortal>
    <DialogOverlay />
    <RadixDialog.Content
      ref={ref}
      className={cn(
        'fixed top-1/2 left-1/2 z-[80] max-h-[calc(100dvh-2rem)] w-[calc(100vw-2rem)] max-w-lg origin-center -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-xl border border-border-default bg-surface-card p-6 text-foreground-primary shadow-lg outline-none transition-[opacity,transform] duration-[220ms] ease-[var(--ease-out)] starting:scale-[0.96] starting:opacity-0 data-[state=closed]:scale-[0.97] data-[state=closed]:opacity-0 data-[state=closed]:duration-[150ms] motion-reduce:transition-opacity motion-reduce:duration-150 motion-reduce:starting:scale-100 motion-reduce:data-[state=closed]:scale-100',
        className,
      )}
      {...props}
    >
      {children}
    </RadixDialog.Content>
  </DialogPortal>
));
DialogContent.displayName = 'DialogContent';

/** Título acessível do Dialog Radix UI. */
export const DialogTitle = React.forwardRef<
  React.ComponentRef<typeof RadixDialog.Title>,
  React.ComponentPropsWithoutRef<typeof RadixDialog.Title>
>(({ className, ...props }, ref) => (
  <RadixDialog.Title
    ref={ref}
    className={cn('text-base font-semibold tracking-tight text-foreground-primary', className)}
    {...props}
  />
));
DialogTitle.displayName = 'DialogTitle';

/** Descrição acessível do Dialog Radix UI. */
export const DialogDescription = React.forwardRef<
  React.ComponentRef<typeof RadixDialog.Description>,
  React.ComponentPropsWithoutRef<typeof RadixDialog.Description>
>(({ className, ...props }, ref) => (
  <RadixDialog.Description
    ref={ref}
    className={cn('mt-1.5 text-xs leading-relaxed text-foreground-secondary', className)}
    {...props}
  />
));
DialogDescription.displayName = 'DialogDescription';
