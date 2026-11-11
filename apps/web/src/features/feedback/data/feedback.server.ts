import 'server-only';
import type { FeedbackPreview } from '../types';

export async function getFeedbackPreview(): Promise<FeedbackPreview> {
  return {
    records: [],
    events: [],
    references: [],
    snapshot: '1970-01-01T00:00:00.000Z',
  };
}
