import * as React from 'react';
import { Popover as BasePopover } from '@base-ui/react/popover';
import { cn } from '@/utils/cn';

type PopoverPositionerProps = React.ComponentPropsWithoutRef<typeof BasePopover.Positioner>;
type PopoverPopupProps = Omit<React.ComponentPropsWithoutRef<typeof BasePopover.Popup>, 'className'>;

interface PopoverContentProps extends PopoverPopupProps {
  className?: string;
  positionerClassName?: string;
  side?: PopoverPositionerProps['side'];
  align?: PopoverPositionerProps['align'];
  sideOffset?: PopoverPositionerProps['sideOffset'];
  alignOffset?: PopoverPositionerProps['alignOffset'];
}

export const Popover = BasePopover.Root;
export const PopoverTrigger = BasePopover.Trigger;
export const PopoverClose = BasePopover.Close;

/** Conteúdo de popover baseado em Base UI com posicionamento em portal e tokens Tailwind. */
export const PopoverContent = React.forwardRef<
  React.ComponentRef<typeof BasePopover.Popup>,
  PopoverContentProps
>(
  (
    {
      className,
      positionerClassName,
      side = 'bottom',
      align = 'center',
      sideOffset = 6,
      alignOffset = 0,
      children,
      ...props
    },
    ref,
  ) => (
    <BasePopover.Portal>
      <BasePopover.Positioner
        side={side}
        align={align}
        sideOffset={sideOffset}
        alignOffset={alignOffset}
        className={cn('z-[90] outline-none', positionerClassName)}
      >
        <BasePopover.Popup
          ref={ref}
          className={cn(
            'origin-[var(--transform-origin)] rounded-lg border border-border-default bg-surface-card p-3 text-xs text-foreground-primary shadow-md outline-none transition-[opacity,transform] duration-[150ms] ease-[var(--ease-out)] data-[starting-style]:scale-95 data-[starting-style]:opacity-0 data-[ending-style]:scale-95 data-[ending-style]:opacity-0 data-[ending-style]:duration-[100ms] data-[instant]:duration-0 motion-reduce:transition-opacity motion-reduce:duration-150 motion-reduce:data-[starting-style]:scale-100 motion-reduce:data-[ending-style]:scale-100',
            className,
          )}
          {...props}
        >
          {children}
        </BasePopover.Popup>
      </BasePopover.Positioner>
    </BasePopover.Portal>
  ),
);
PopoverContent.displayName = 'PopoverContent';

type PopoverTitleProps = Omit<React.ComponentPropsWithoutRef<typeof BasePopover.Title>, 'className'> & {
  className?: string;
};

/** Título acessível do Popover Base UI. */
export const PopoverTitle = React.forwardRef<
  React.ComponentRef<typeof BasePopover.Title>,
  PopoverTitleProps
>(({ className, ...props }, ref) => (
  <BasePopover.Title
    ref={ref}
    className={cn('text-sm font-semibold text-foreground-primary', className)}
    {...props}
  />
));
PopoverTitle.displayName = 'PopoverTitle';

type PopoverDescriptionProps = Omit<
  React.ComponentPropsWithoutRef<typeof BasePopover.Description>,
  'className'
> & {
  className?: string;
};

/** Descrição acessível do Popover Base UI. */
export const PopoverDescription = React.forwardRef<
  React.ComponentRef<typeof BasePopover.Description>,
  PopoverDescriptionProps
>(({ className, ...props }, ref) => (
  <BasePopover.Description
    ref={ref}
    className={cn('mt-1 text-xs leading-relaxed text-foreground-secondary', className)}
    {...props}
  />
));
PopoverDescription.displayName = 'PopoverDescription';
