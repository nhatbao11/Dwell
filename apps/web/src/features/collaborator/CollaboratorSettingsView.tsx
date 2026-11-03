'use client';
import { useEffect, useState } from 'react';
import { Plus, Trash2 } from '@/components/ui/icons';
import { Alert } from '@/components/ui/Alert';
import { useToast } from '@/components/providers/ToastProvider';
import { Badge, DetailRows, Panel } from '@/components/ui/WorkspaceUI';
import { useCollaboration } from './components/CollaborationProvider';
import { PageHeading, PreviewGate } from './components/CollaborationUI';
import { AREAS, CURRENT_COLLABORATOR_ID, DAYS, formatDate } from './config';
export function CollaboratorSettingsView() {
  const { profiles, assignments, run } = useCollaboration();
  const p = profiles.find((p) => p.id === CURRENT_COLLABORATOR_ID)!;
  const { notify } = useToast();
  const [days, setDays] = useState(() => structuredClone(p.availability)),
    [areas, setAreas] = useState([...p.areas]),
    [ready, setReady] = useState(p.ready),
    [error, setError] = useState('');
  const dirty =
    JSON.stringify(days) !== JSON.stringify(p.availability) ||
    JSON.stringify(areas) !== JSON.stringify(p.areas);
  const readyDirty = ready !== p.ready;
  useEffect(() => {
    const handle = (e: BeforeUnloadEvent) => {
      if (dirty || readyDirty) e.preventDefault();
    };
    window.addEventListener('beforeunload', handle);
    return () => window.removeEventListener('beforeunload', handle);
  }, [dirty, readyDirty]);
  const locked = p.approval !== 'approved';
  return (
    <>
      <PageHeading
        title="Cài đặt tài khoản"
        description="Hồ sơ cộng tác viên, lịch sẵn sàng và trạng thái nhận việc."
      />
      <PreviewGate>
        <div className="space-y-5">
          <Panel
            title="Hồ sơ cộng tác viên"
            action={
              <Badge tone={locked ? 'warning' : 'success'}>
                {locked ? 'Tạm ngừng quyền' : 'Đã phê duyệt'}
              </Badge>
            }
            footer="Thông tin hồ sơ và quyền cộng tác viên do Admin cập nhật."
          >
            <DetailRows
              rows={[
                ['Collaborator ID', p.id],
                ['User ID', p.userId],
                ['Họ tên', p.name],
                ['Số điện thoại liên hệ', p.phone],
                ['Ngày kích hoạt', formatDate(p.activatedAt)],
                ['Khu vực hoạt động', p.areas.join(', ')],
              ]}
            />
          </Panel>
          {locked && (
            <Alert tone="warning">
              Quyền cộng tác viên đang tạm ngừng. Liên hệ Admin để được xem xét khôi phục.
            </Alert>
          )}
          <Panel
            title="Lịch sẵn sàng"
            description="Đăng ký khung giờ bạn có thể hỗ trợ dẫn khách."
            action={
              <span className="text-xs text-muted">Cập nhật {formatDate(p.updatedAt, true)}</span>
            }
          >
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const error = run({ type: 'availability', days, areas });
                if (error) {
                  setError(error);
                  return;
                }
                setError('');
                notify({ message: 'Đã lưu lịch sẵn sàng và khu vực trong bản mẫu.' });
              }}
            >
              <fieldset disabled={locked} className="min-w-0 divide-y divide-border px-5">
                {days.map((d, i) => (
                  <div key={d.day} className="space-y-3 py-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <label className="flex items-center gap-3 text-sm font-medium">
                        <input
                          type="checkbox"
                          checked={d.enabled}
                          onChange={(e) =>
                            setDays((old) =>
                              old.map((v, j) =>
                                j === i ? { ...v, enabled: e.target.checked } : v,
                              ),
                            )
                          }
                        />
                        {DAYS[d.day]}
                      </label>
                      <button
                        type="button"
                        className="ws-link text-xs"
                        disabled={!d.enabled}
                        onClick={() =>
                          setDays((old) =>
                            old.map((v, j) =>
                              j === i
                                ? { ...v, ranges: [...v.ranges, { from: '18:00', to: '21:00' }] }
                                : v,
                            ),
                          )
                        }
                      >
                        <Plus size={13} />
                        Thêm khung giờ
                      </button>
                    </div>
                    {d.enabled ? (
                      <div className="space-y-2">
                        {d.ranges.length ? (
                          d.ranges.map((r, j) => (
                            <div key={j} className="flex flex-wrap items-center gap-2">
                              <input
                                aria-label={`Giờ bắt đầu ${DAYS[d.day]} ${j + 1}`}
                                className="ws-input !w-32"
                                type="time"
                                value={r.from}
                                onChange={(e) =>
                                  setDays((old) =>
                                    old.map((v, k) =>
                                      k === i
                                        ? {
                                            ...v,
                                            ranges: v.ranges.map((q, l) =>
                                              l === j ? { ...q, from: e.target.value } : q,
                                            ),
                                          }
                                        : v,
                                    ),
                                  )
                                }
                              />
                              <span className="text-xs text-muted">đến</span>
                              <input
                                aria-label={`Giờ kết thúc ${DAYS[d.day]} ${j + 1}`}
                                className="ws-input !w-32"
                                type="time"
                                value={r.to}
                                onChange={(e) =>
                                  setDays((old) =>
                                    old.map((v, k) =>
                                      k === i
                                        ? {
                                            ...v,
                                            ranges: v.ranges.map((q, l) =>
                                              l === j ? { ...q, to: e.target.value } : q,
                                            ),
                                          }
                                        : v,
                                    ),
                                  )
                                }
                              />
                              <button
                                type="button"
                                className="ws-link !text-error"
                                aria-label={`Xóa khung giờ ${DAYS[d.day]} ${j + 1}`}
                                onClick={() =>
                                  setDays((old) =>
                                    old.map((v, k) =>
                                      k === i
                                        ? { ...v, ranges: v.ranges.filter((_, l) => l !== j) }
                                        : v,
                                    ),
                                  )
                                }
                              >
                                <Trash2 size={15} />
                              </button>
                            </div>
                          ))
                        ) : (
                          <p className="text-xs text-muted">
                            Chưa có khung giờ. Thêm khung giờ để lưu.
                          </p>
                        )}
                      </div>
                    ) : (
                      <p className="text-xs text-muted">Không nhận việc</p>
                    )}
                  </div>
                ))}
              </fieldset>
              <fieldset disabled={locked} className="min-w-0 border-t border-border p-5">
                <legend className="px-1 text-sm font-medium">Khu vực có thể hỗ trợ</legend>
                <div className="flex flex-wrap gap-2">
                  {AREAS.map((a) => (
                    <button
                      type="button"
                      key={a}
                      className={`ws-button ${areas.includes(a) ? 'ws-button-primary' : ''}`}
                      aria-pressed={areas.includes(a)}
                      onClick={() =>
                        setAreas((old) =>
                          old.includes(a) ? old.filter((v) => v !== a) : [...old, a],
                        )
                      }
                    >
                      {a}
                    </button>
                  ))}
                </div>
                <p className="mt-2 text-xs text-muted">Chọn ít nhất một khu vực.</p>
              </fieldset>
              {error && (
                <div className="px-5">
                  <Alert tone="error">{error}</Alert>
                </div>
              )}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border p-5">
                <span className="text-xs text-muted">
                  {dirty ? 'Có thay đổi chưa lưu' : 'Chưa có thay đổi'}
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    className="ws-button"
                    disabled={!dirty || locked}
                    onClick={() => {
                      setDays(structuredClone(p.availability));
                      setAreas([...p.areas]);
                      setError('');
                    }}
                  >
                    Hoàn tác
                  </button>
                  <button className="ws-button ws-button-primary" disabled={!dirty || locked}>
                    Lưu lịch sẵn sàng
                  </button>
                </div>
              </div>
            </form>
          </Panel>
          <Panel title="Trạng thái nhận việc">
            <div className="space-y-4 p-5">
              <fieldset disabled={locked} className="space-y-3">
                {[
                  [true, 'Sẵn sàng nhận việc'],
                  [false, 'Tạm không nhận việc mới'],
                ].map(([value, label]) => (
                  <label
                    key={String(value)}
                    className="flex cursor-pointer items-center gap-3 rounded-lg border border-border p-3 text-sm"
                  >
                    <input
                      name="readiness"
                      type="radio"
                      checked={ready === value}
                      onChange={() => setReady(Boolean(value))}
                    />
                    {String(label)}
                  </label>
                ))}
              </fieldset>
              <p className="text-xs text-muted">
                {
                  assignments.filter((a) => a.collaboratorId === p.id && a.status === 'active')
                    .length
                }{' '}
                công việc đang thực hiện vẫn tiếp tục khi tạm không nhận việc mới.
              </p>
              <button
                className="ws-button ws-button-primary"
                disabled={!readyDirty || locked}
                onClick={() => {
                  const error = run({ type: 'readiness', ready });
                  if (error) setError(error);
                  else notify({ message: 'Đã lưu trạng thái nhận việc trong bản mẫu.' });
                }}
              >
                Lưu trạng thái
              </button>
            </div>
          </Panel>
        </div>
      </PreviewGate>
    </>
  );
}
