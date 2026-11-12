'use client';
import Link from 'next/link';
import { useState } from 'react';
import { Inbox, Clock3, MessageSquare, CheckCircle2 } from '@/components/ui/icons';
import { useSession } from '@/lib/auth-session';
import { EmptyState } from '@/components/ui/EmptyState';
import { DataTable, Panel, Pagination, StatCard, usePage } from '@/components/ui/WorkspaceUI';
import { useFeedback } from './FeedbackProvider';
import { FeedbackStatus } from './FeedbackStatus';
import {
  FEEDBACK_CATEGORIES,
  USER_FEEDBACK_STATES,
  feedbackIdentity,
  feedbackDate,
} from '../config';
export function MyFeedbackList({ basePath }: { basePath: string }) {
  const { records, snapshot } = useFeedback();
  const { session } = useSession();
  const user = feedbackIdentity(session);
  const [query, setQuery] = useState(''),
    [category, setCategory] = useState(''),
    [status, setStatus] = useState(''),
    [role, setRole] = useState(''),
    [period, setPeriod] = useState('30');
  const mine = records.filter((f) => f.userId === user?.id);
  const filtered = mine
    .filter(
      (f) =>
        (!category || f.category === category) &&
        (!status || f.status === status) &&
        (!role || f.role === role) &&
        (!Number(period) ||
          Date.parse(f.createdAt) >= Date.parse(snapshot) - Number(period) * 86400000) &&
        `${f.id} ${f.subject}`
          .toLocaleLowerCase('vi-VN')
          .includes(query.trim().toLocaleLowerCase('vi-VN')),
    )
    .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));
  const page = usePage(filtered, 10);
  function reset() {
    setQuery('');
    setCategory('');
    setStatus('');
    setRole('');
    setPeriod('0');
    page.setPage(1);
  }
  return (
    <div className="space-y-5">
      <p className="text-xs text-muted sm:text-sm">
        Phản hồi do {user?.name ?? 'bạn'} gửi, gồm cả vai trò Bên đi thuê và Bên cho thuê.
      </p>
      <div className="grid grid-cols-2 gap-2.5 sm:gap-3 xl:grid-cols-4">
        <StatCard label="Tổng phản hồi" value={mine.length} icon={Inbox} />
        <StatCard
          label="Đang xử lý"
          value={mine.filter((f) => ['new', 'in_progress'].includes(f.status)).length}
          icon={Clock3}
        />
        <StatCard
          label="Cần bổ sung"
          value={mine.filter((f) => f.status === 'waiting_for_user').length}
          icon={MessageSquare}
        />
        <StatCard
          label="Đã giải quyết / đóng"
          value={mine.filter((f) => ['resolved', 'closed'].includes(f.status)).length}
          icon={CheckCircle2}
        />
      </div>
      <Panel>
        <div className="grid grid-cols-2 gap-2 border-b border-border p-4 sm:flex sm:flex-wrap">
          <input
            className="ws-input col-span-2 sm:!w-auto sm:flex-1"
            aria-label="Tìm Feedback ID hoặc tiêu đề"
            placeholder="Tìm Feedback ID hoặc tiêu đề..."
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              page.setPage(1);
            }}
          />
          {[
            ['Nhóm phản hồi', category, setCategory, FEEDBACK_CATEGORIES, 'Mọi nhóm'],
            ['Trạng thái phản hồi', status, setStatus, USER_FEEDBACK_STATES, 'Mọi trạng thái'],
            [
              'Vai trò gửi',
              role,
              setRole,
              { tenant: 'Bên đi thuê', landlord: 'Bên cho thuê' },
              'Mọi vai trò',
            ],
          ].map(([label, value, setter, options, all]) => (
            <select
              key={String(label)}
              className="ws-input min-w-0 sm:!w-auto"
              aria-label={String(label)}
              value={String(value)}
              onChange={(e) => {
                (setter as (v: string) => void)(e.target.value);
                page.setPage(1);
              }}
            >
              <option value="">{String(all)}</option>
              {Object.entries(options as Record<string, string>).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          ))}
          <select
            aria-label="Thời gian phản hồi"
            className="ws-input min-w-0 sm:!w-auto"
            value={period}
            onChange={(e) => {
              setPeriod(e.target.value);
              page.setPage(1);
            }}
          >
            {[7, 30, 90, 0].map((d) => (
              <option key={d} value={d}>
                {d ? `${d} ngày` : 'Mọi thời gian'}
              </option>
            ))}
          </select>
          <button
            className="ws-link col-span-2 justify-self-start text-sm sm:self-center"
            onClick={reset}
          >
            Xóa bộ lọc
          </button>
        </div>
        {!mine.length ? (
          <EmptyState
            title="Bạn chưa gửi phản hồi nào"
            description="Nếu gặp vấn đề hoặc có góp ý, bạn có thể gửi phản hồi mới."
            actions={
              <Link href={basePath} className="ws-button ws-button-primary">
                Gửi phản hồi mới
              </Link>
            }
          />
        ) : !filtered.length ? (
          <EmptyState
            title="Không tìm thấy phản hồi phù hợp"
            description="Thử xóa bộ lọc hoặc tìm bằng Feedback ID."
            actions={
              <button className="ws-button" onClick={reset}>
                Xóa bộ lọc
              </button>
            }
          />
        ) : (
          <>
            <div className="divide-y divide-border md:hidden">
              {page.rows.map((f) => (
                <article key={f.id} className="space-y-2 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs text-muted">
                      {f.id} · {f.role === 'tenant' ? 'Bên đi thuê' : 'Bên cho thuê'}
                    </p>
                    <FeedbackStatus value={f.status} />
                  </div>
                  <h3 className="text-sm font-semibold text-navy">{f.subject}</h3>
                  <p className="text-xs text-muted">
                    {FEEDBACK_CATEGORIES[f.category as keyof typeof FEEDBACK_CATEGORIES] ??
                      f.category}{' '}
                    · Cập nhật {feedbackDate(f.updatedAt)}
                  </p>
                  <div className="pt-1">
                    <Link href={`${basePath}/${f.id}`} className="ws-link text-sm">
                      Xem chi tiết →
                    </Link>
                  </div>
                </article>
              ))}
            </div>
            <div className="hidden md:block">
              <DataTable
                rows={page.rows}
                rowKey={(f) => f.id}
                minWidth="min-w-[820px]"
                columns={[
                  {
                    key: 'subject',
                    label: 'Phản hồi',
                    render: (f) => (
                      <>
                        <p className="text-xs text-muted">
                          {f.id} · {f.role === 'tenant' ? 'Bên đi thuê' : 'Bên cho thuê'}
                        </p>
                        <p className="mt-1 max-w-72 text-sm font-medium">{f.subject}</p>
                      </>
                    ),
                  },
                  {
                    key: 'category',
                    label: 'Nhóm',
                    render: (f) =>
                      FEEDBACK_CATEGORIES[f.category as keyof typeof FEEDBACK_CATEGORIES] ??
                      f.category,
                  },
                  {
                    key: 'date',
                    label: 'Ngày gửi',
                    render: (f) => feedbackDate(f.createdAt, false),
                  },
                  {
                    key: 'updated',
                    label: 'Cập nhật gần nhất',
                    render: (f) => feedbackDate(f.updatedAt),
                  },
                  {
                    key: 'status',
                    label: 'Trạng thái',
                    render: (f) => <FeedbackStatus value={f.status} />,
                  },
                  {
                    key: 'action',
                    label: 'Thao tác',
                    render: (f) => (
                      <Link href={`${basePath}/${f.id}`} className="ws-link whitespace-nowrap">
                        Xem chi tiết
                      </Link>
                    ),
                  },
                ]}
              />
            </div>
          </>
        )}
        <Pagination {...page} onChange={page.setPage} noun="phản hồi" />
      </Panel>
    </div>
  );
}
