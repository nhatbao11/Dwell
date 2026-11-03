import { AdminFinanceView } from '@/features/admin/AdminFinanceView';
import { getFinancePreviewData } from '@/features/admin/data/finance.server';
export const metadata = { title: 'Tài chính' };
export default function Page() {
  return <AdminFinanceView data={getFinancePreviewData()} />;
}
