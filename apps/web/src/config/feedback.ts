import { ErrorIcon, InfoIcon, SuccessIcon, WarningIcon } from '@/components/ui/icons';
export type FeedbackTone = 'success' | 'error' | 'warning' | 'info';
export const FEEDBACK_APPEARANCE = {
  success: {
    icon: SuccessIcon,
    text: 'text-success',
    badge: 'bg-success-soft text-success',
    alert: 'border-success-border bg-success-soft text-success',
  },
  error: {
    icon: ErrorIcon,
    text: 'text-error',
    badge: 'bg-error-soft text-error',
    alert: 'border-error-border bg-error-soft text-error',
  },
  warning: {
    icon: WarningIcon,
    text: 'text-warning',
    badge: 'bg-warning-soft text-warning',
    alert: 'border-warning-border bg-warning-soft text-warning',
  },
  info: {
    icon: InfoIcon,
    text: 'text-info',
    badge: 'bg-info-soft text-info',
    alert: 'border-info-border bg-info-soft text-info',
  },
  neutral: {
    icon: InfoIcon,
    text: 'text-neutral',
    badge: 'bg-neutral-soft text-neutral',
    alert: 'border-neutral-border bg-neutral-soft text-neutral',
  },
} as const;
