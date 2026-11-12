import 'server-only';
import type { FinancePreviewData } from '../finance-types';

export function getFinancePreviewData(): FinancePreviewData {
  return {
    packages: [],
    sessions: [],
    searchLogs: [],
    users: [],
    // Empty bootstrap data; the authorized client replaces this with the API snapshot.
    snapshot: '1970-01-01T00:00:00.000Z',
  };
}
