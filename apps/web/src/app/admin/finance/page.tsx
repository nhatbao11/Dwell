import { AdminFinanceView } from '@/features/admin/AdminFinanceView';
import { getFinancePreviewData } from '@/features/admin/data/finance.server';
// RequireSession withholds this page until the client session is ready.
export const instant = false;
export const metadata = { title: 'Dwell' };
export default function Page() {
  return <AdminFinanceView data={getFinancePreviewData()} />;
}
