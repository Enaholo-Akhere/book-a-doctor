import { forwardRef, type ComponentPropsWithoutRef, type CSSProperties } from 'react';
import { cx } from './cx';

/**
 * Adapted from Magic UI "Shimmer Button" (magicui.design/r/shimmer-button):
 * a spark of light travels around the edge of the button.
 *
 * Changes: defaults to the CareConnect teal, keeps the shimmer off when
 * the button is disabled or the user prefers reduced motion, and shows a
 * visible keyboard focus ring.
 */
export const ShimmerButton = forwardRef<
  HTMLButtonElement,
  ComponentPropsWithoutRef<'button'> & { shimmerColor?: string; background?: string; borderRadius?: string; shimmerDuration?: string }
>(({ shimmerColor = '#c9fff6', background = 'linear-gradient(135deg,#0c8075,#0b6f67)', borderRadius = '999px', shimmerDuration = '3s', className, children, disabled, ...props }, ref) => (
  <button
    ref={ref}
    disabled={disabled}
    style={
      {
        '--spread': '90deg',
        '--shimmer-color': shimmerColor,
        '--radius': borderRadius,
        '--speed': shimmerDuration,
        '--cut': '0.07em',
        '--bg': background,
      } as CSSProperties
    }
    className={cx(
      'group relative z-0 inline-flex cursor-pointer items-center justify-center gap-2 overflow-hidden whitespace-nowrap border border-white/10 px-5 py-2.5 text-sm font-semibold text-white [border-radius:var(--radius)] [background:var(--bg)]',
      'transform-gpu transition-transform duration-300 ease-in-out active:translate-y-px',
      'focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primaryColor/30',
      'disabled:cursor-not-allowed disabled:opacity-60',
      className
    )}
    {...props}
  >
    {!disabled && (
      <div className='absolute inset-0 -z-30 overflow-visible blur-[2px] @container-[size] motion-reduce:hidden'>
        <div className='absolute inset-0 aspect-[1] h-[100cqh] animate-shimmer-slide rounded-none [mask:none]'>
          <div className='absolute -inset-full w-auto rotate-0 animate-spin-around [background:conic-gradient(from_calc(270deg-(var(--spread)*0.5)),transparent_0,var(--shimmer-color)_var(--spread),transparent_var(--spread))] [translate:0_0]' />
        </div>
      </div>
    )}
    {children}
    <div className='absolute inset-0 size-full rounded-[inherit] shadow-[inset_0_-8px_10px_#ffffff1f] transition-all duration-300 group-hover:shadow-[inset_0_-6px_10px_#ffffff3f] group-active:shadow-[inset_0_-10px_10px_#ffffff3f]' />
    <div className='absolute inset-(--cut) -z-20 [border-radius:var(--radius)] [background:var(--bg)]' />
  </button>
));
ShimmerButton.displayName = 'ShimmerButton';
