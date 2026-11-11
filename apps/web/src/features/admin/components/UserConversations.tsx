'use client';
import Link from 'next/link';
import { useState } from 'react';
import { CalendarCheck, CalendarDays, Clock3, MessageSquare } from '@/components/ui/icons';
import { AppointmentStatus, UserRole } from '@dwell/types';
import { useAdmin } from './AdminProvider';
import {
  AdminDialog,
  Badge,
  DataTable,
  DetailRows,
  Panel,
  Pagination,
  StatCard,
  usePage,
  type AdminColumn,
} from './AdminUI';
import { adminDate } from '../config';
import type { AdminAppointment, AdminConversation, AdminUser } from '../types';
const responseLabels = {
  none: 'Không có yêu cầu phản hồi',
  user: 'Chờ người dùng phản hồi',
  other: 'Chờ đối phương phản hồi',
};
export function AppointmentBadge({ appointment }: { appointment: AdminAppointment }) {
  return (
    <Badge
      tone={
        appointment.status === AppointmentStatus.CONFIRMED
          ? 'success'
          : appointment.status === AppointmentStatus.PENDING
            ? 'warning'
            : 'neutral'
      }
    >
      {appointment.proposedTime
        ? 'Chờ người thuê xác nhận giờ mới'
        : {
            PENDING: 'Chờ xác nhận',
            RESCHEDULE_PROPOSED: 'Đề xuất đổi lịch',
            CONFIRMED: 'Đã xác nhận',
            COMPLETED: 'Đã hoàn thành',
            DECLINED: 'Đã từ chối',
            CANCELLED: 'Đã hủy',
          }[appointment.status]}
    </Badge>
  );
}
export function AppointmentTable({ appointments }: { appointments: AdminAppointment[] }) {
  const { conversations, listings, users } = useAdmin();
  const [filter, setFilter] = useState('all');
  const [selected, setSelected] = useState<AdminAppointment | null>(null);
  const filtered = appointments.filter((a) => filter === 'all' || a.status === filter);
  const paging = usePage(filtered, 5);
  const conversation = (a: AdminAppointment) =>
    conversations.find((c) => c.id === a.conversationId);
  const listing = (a: AdminAppointment) =>
    listings.find((l) => l.id === conversation(a)?.listingId);
  const participants = (a: AdminAppointment) => {
    const c = conversation(a);
    return c
      ? [
          users.find((u) => u.id === c.userId)?.fullName,
          users.find((u) => u.id === c.otherUserId)?.fullName,
        ]
          .filter(Boolean)
          .join(' · ')
      : 'Chưa có';
  };
  const columns: AdminColumn<AdminAppointment>[] = [
    {
      key: 'id',
      label: 'Lịch hẹn',
      render: (a) => (
        <div>
          {a.id}
          <p className="text-xs text-muted">{a.conversationId}</p>
        </div>
      ),
    },
    {
      key: 'listing',
      label: 'Tin đăng',
      className: 'w-[26%]',
      render: (a) => (
        <div>
          {listing(a)?.title}
          <p className="mt-1 text-xs text-muted">{listing(a)?.id}</p>
        </div>
      ),
    },
    {
      key: 'time',
      label: 'Thời gian xem',
      render: (a) => (
        <div>
          {adminDate(a.scheduledAt, true)}
          <p className={`mt-1 text-xs ${a.proposedTime ? 'text-warning' : 'text-muted'}`}>
            {a.proposedTime ? 'Giờ đề xuất · chưa xác nhận' : 'Giờ đã xác nhận'}
          </p>
        </div>
      ),
    },
    { key: 'participants', label: 'Người tham gia', render: (a) => participants(a) },
    { key: 'status', label: 'Trạng thái', render: (a) => <AppointmentBadge appointment={a} /> },
    {
      key: 'action',
      label: 'Thao tác',
      render: (a) => (
        <button
          type="button"
          className="admin-link whitespace-nowrap"
          onClick={() => setSelected(a)}
        >
          Xem lịch hẹn
        </button>
      ),
    },
  ];
  return (
    <>
      <Panel
        id="appointments"
        title="Danh sách lịch xem phòng"
        description="Các lịch xem phòng phát sinh từ hội thoại giữa người thuê và chủ nhà."
        action={
          <select
            aria-label="Lọc trạng thái lịch hẹn"
            className="admin-input !w-48"
            value={filter}
            onChange={(e) => {
              setFilter(e.target.value);
              paging.setPage(1);
            }}
          >
            <option value="all">Tất cả trạng thái</option>
            <option value={AppointmentStatus.PENDING}>Chờ xác nhận</option>
            <option value={AppointmentStatus.CONFIRMED}>Đã xác nhận</option>
            <option value={AppointmentStatus.COMPLETED}>Đã hoàn thành</option>
            <option value={AppointmentStatus.CANCELLED}>Đã hủy</option>
          </select>
        }
        footer="Lịch xem phòng chỉ do người thuê và chủ nhà xác nhận hoặc thay đổi."
      >
        <DataTable rows={paging.rows} columns={columns} rowKey={(a) => a.id} />
        <Pagination {...paging} onChange={paging.setPage} noun="lịch hẹn" />
      </Panel>
      {selected && (
        <AdminDialog open onClose={() => setSelected(null)} title={`Lịch hẹn ${selected.id}`}>
          <DetailRows
            rows={[
              ['Tin đăng', listing(selected)?.title],
              ['Hội thoại', selected.conversationId],
              ['Người tham gia', participants(selected)],
              ['Thời gian (giờ Việt Nam)', adminDate(selected.scheduledAt, true)],
              ['Trạng thái', <AppointmentBadge key="status" appointment={selected} />],
            ]}
          />
          <p className="mt-4 text-sm text-muted">
            Quản trị viên theo dõi thông tin; việc xác nhận thời gian thuộc về người thuê và chủ
            nhà.
          </p>
        </AdminDialog>
      )}
    </>
  );
}
export function UserConversations({ user }: { user: AdminUser }) {
  const { conversations, appointments, users, listings } = useAdmin();
  const [role, setRole] = useState('all');
  const [response, setResponse] = useState('all');
  const [detail, setDetail] = useState<AdminConversation | null>(null);
  const threads = conversations.filter((c) => c.userId === user.id || c.otherUserId === user.id);
  const userRole = (c: AdminConversation) =>
    c.userId === user.id
      ? c.role
      : c.role === UserRole.TENANT
        ? UserRole.LANDLORD
        : UserRole.TENANT;
  const responseFor = (c: AdminConversation) =>
    c.userId === user.id
      ? c.response
      : c.response === 'user'
        ? 'other'
        : c.response === 'other'
          ? 'user'
          : 'none';
  const filtered = threads.filter(
    (c) =>
      (role === 'all' || userRole(c) === role) &&
      (response === 'all' || responseFor(c) === response),
  );
  const paging = usePage(filtered, 5);
  const viewing = appointments.filter((a) => threads.some((c) => c.id === a.conversationId));
  const other = (c: AdminConversation) =>
    users.find((u) => u.id === (c.userId === user.id ? c.otherUserId : c.userId));
  const columns: AdminColumn<AdminConversation>[] = [
    {
      key: 'id',
      label: 'Hội thoại',
      render: (c) => (
        <div>
          {c.id}
          <p className="mt-1 text-xs text-muted">Bắt đầu {adminDate(c.createdAt)}</p>
        </div>
      ),
    },
    {
      key: 'listing',
      label: 'Tin đăng',
      className: 'w-[25%]',
      render: (c) => (
        <div>
          {listings.find((l) => l.id === c.listingId)?.title}
          <p className="mt-1 text-xs text-muted">{c.listingId}</p>
        </div>
      ),
    },
    {
      key: 'other',
      label: 'Đối phương',
      render: (c) => (
        <div>
          <Link href={`/admin/users/${other(c)?.id}`} className="hover:underline">
            {other(c)?.fullName}
          </Link>
          <p className="mt-1 text-xs text-muted">{other(c)?.id}</p>
        </div>
      ),
    },
    {
      key: 'role',
      label: 'Vai trò',
      render: (c) => (userRole(c) === UserRole.TENANT ? 'Bên đi thuê' : 'Bên cho thuê'),
    },
    {
      key: 'response',
      label: 'Trạng thái phản hồi',
      render: (c) => (
        <Badge
          tone={
            responseFor(c) === 'user' ? 'warning' : responseFor(c) === 'other' ? 'info' : 'neutral'
          }
        >
          {responseLabels[responseFor(c)]}
        </Badge>
      ),
    },
    { key: 'date', label: 'Hoạt động gần nhất', render: (c) => adminDate(c.updatedAt, true) },
    {
      key: 'action',
      label: 'Thao tác',
      render: (c) => (
        <button type="button" className="admin-link whitespace-nowrap" onClick={() => setDetail(c)}>
          Xem thông tin
        </button>
      ),
    },
  ];
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard label="Tổng hội thoại" value={threads.length} icon={MessageSquare} />
        <StatCard
          label="Chờ phản hồi"
          value={threads.filter((t) => responseFor(t) === 'user').length}
          note="Người dùng cần trả lời"
          icon={Clock3}
        />
        <StatCard label="Tổng lịch hẹn" value={viewing.length} icon={CalendarDays} />
        <StatCard
          label="Đã xác nhận"
          value={viewing.filter((a) => a.status === AppointmentStatus.CONFIRMED).length}
          note="Chưa gồm lịch đã hoàn thành"
          icon={CalendarCheck}
        />
      </div>
      <Panel
        title="Danh sách hội thoại"
        description="Các hội thoại phát sinh từ tin đăng và các tin người dùng đã liên hệ."
        action={
          <div className="flex flex-wrap gap-2">
            <select
              aria-label="Lọc vai trò hội thoại"
              value={role}
              onChange={(e) => {
                setRole(e.target.value);
                paging.setPage(1);
              }}
              className="admin-input !w-36"
            >
              <option value="all">Tất cả vai trò</option>
              <option value={UserRole.TENANT}>Bên đi thuê</option>
              <option value={UserRole.LANDLORD}>Bên cho thuê</option>
            </select>
            <select
              aria-label="Lọc phản hồi hội thoại"
              value={response}
              onChange={(e) => {
                setResponse(e.target.value);
                paging.setPage(1);
              }}
              className="admin-input !w-52"
            >
              <option value="all">Tất cả trạng thái</option>
              {Object.entries(responseLabels).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>
        }
        footer="Nội dung tin nhắn riêng tư không hiển thị trong khu vực quản trị."
      >
        <DataTable
          rows={paging.rows}
          columns={columns}
          rowKey={(c) => c.id}
          minWidth="min-w-[1000px]"
        />
        <Pagination {...paging} onChange={paging.setPage} noun="hội thoại" />
      </Panel>
      <AppointmentTable appointments={viewing} />
      {detail && (
        <AdminDialog
          open
          onClose={() => setDetail(null)}
          title={`Thông tin hội thoại ${detail.id}`}
        >
          <DetailRows
            rows={[
              ['Người dùng', user.fullName],
              ['Đối phương', other(detail)?.fullName],
              ['Tin đăng', detail.listingId],
              ['Bắt đầu', adminDate(detail.createdAt, true)],
              ['Hoạt động gần nhất', adminDate(detail.updatedAt, true)],
              ['Phản hồi', responseLabels[responseFor(detail)]],
            ]}
          />
          <p className="mt-5 text-sm text-muted">
            Chỉ hiển thị thông tin hoạt động. Nội dung tin nhắn riêng tư không có trong trang này.
          </p>
        </AdminDialog>
      )}
    </div>
  );
}
