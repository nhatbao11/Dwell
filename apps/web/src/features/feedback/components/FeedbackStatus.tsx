import { Badge } from '@/components/ui/WorkspaceUI';
import { USER_FEEDBACK_STATES } from '../config';
export function FeedbackStatus({ value }: { value: keyof typeof USER_FEEDBACK_STATES }) {
  return (
    <Badge
      tone={
        value === 'resolved'
          ? 'success'
          : value === 'waiting_for_user'
            ? 'warning'
            : value === 'in_progress'
              ? 'info'
              : 'neutral'
      }
    >
      {USER_FEEDBACK_STATES[value]}
    </Badge>
  );
}
