'use client';

import { useRef, type ChangeEvent } from 'react';
import { Plus, Trash2 } from '@/components/ui/icons';
import { applyInputFormat, formatPhoneInput } from '@/lib/input-format';
import {
  FAMILY_RELATION_OPTIONS,
  type FamilyMemberItem,
  type RecruitmentProfileData,
  type RecruitmentTemplateKind,
  type WorkHistoryItem,
} from '../types';

export function formatSlashDateInput(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 8);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4, 8)}`;
}

const LINE_INPUT =
  'min-w-0 flex-1 rounded-none border-0 border-b border-dotted border-neutral-400 bg-transparent px-1 py-0.5 text-base leading-normal text-neutral-950 placeholder:text-neutral-300 focus:border-solid focus:border-neutral-900 focus:bg-neutral-50/70 focus:outline-none';

const CELL_INPUT =
  'w-full rounded-none border-0 bg-transparent px-2 py-1.5 text-base leading-snug text-neutral-950 placeholder:text-neutral-300 focus:bg-neutral-50 focus:outline-none';

interface EditableDocumentProps {
  profile: RecruitmentProfileData;
  onUpdateField: <K extends keyof RecruitmentProfileData>(
    key: K,
    value: RecruitmentProfileData[K],
  ) => void;
  onUpdateFamilyMember: (id: string, patch: Partial<FamilyMemberItem>) => void;
  onAddFamilyMember: (defaultRelation?: string) => void;
  onRemoveFamilyMember: (id: string) => void;
  onUpdateWorkHistory: (id: string, patch: Partial<WorkHistoryItem>) => void;
  onAddWorkHistory: () => void;
  onRemoveWorkHistory: (id: string) => void;
  onPhotoUpload: (file: File) => void;
}

function SoYeuLyLichEditableSheet({
  profile,
  onUpdateField,
  onUpdateFamilyMember,
  onAddFamilyMember,
  onRemoveFamilyMember,
  onUpdateWorkHistory,
  onAddWorkHistory,
  onRemoveWorkHistory,
  onPhotoUpload,
}: EditableDocumentProps) {
  const photoInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) onPhotoUpload(file);
  };

  return (
    <article
      aria-label="Sơ yếu lý lịch tự thuật"
      className="w-full border border-neutral-300 bg-white p-3.5 text-[15px] leading-relaxed text-neutral-900 sm:p-8 sm:text-base lg:p-10 print:border-0 print:p-0"
      style={{ fontFamily: '"Times New Roman", Times, Georgia, serif' }}
    >
      {/* Phần đầu: Khung ảnh 4x6 & Quốc hiệu Tiêu ngữ */}
      <div className="flex items-start gap-3 sm:gap-6">
        <div className="shrink-0">
          <input
            ref={photoInputRef}
            id="inline-portrait-upload"
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="sr-only"
          />
          <label
            htmlFor="inline-portrait-upload"
            className="flex h-[114px] w-[78px] cursor-pointer flex-col items-center justify-center overflow-hidden border border-neutral-700 bg-white px-1 text-center text-[11px] leading-tight text-neutral-600 hover:bg-neutral-50 sm:h-[144px] sm:w-[100px] sm:text-xs"
          >
            {profile.portraitDataUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={profile.portraitDataUrl} alt="Ảnh 4x6" className="size-full object-cover" />
            ) : (
              <>
                <span className="font-bold text-neutral-800">Ảnh 4x6</span>
                <span className="mt-1 italic">(Đóng dấu giáp lai)</span>
              </>
            )}
          </label>
        </div>

        <div className="min-w-0 flex-1 text-center">
          <p className="text-[12.5px] font-bold tracking-tight uppercase sm:text-base">
            CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM
          </p>
          <p className="text-xs font-bold sm:text-[15px]">Độc lập – Tự do – Hạnh phúc</p>
          <div className="mx-auto mt-1 h-[1px] w-28 bg-neutral-800 sm:w-36" />
          <h2 className="mt-3 text-lg font-bold tracking-wide text-neutral-950 uppercase sm:mt-5 sm:text-2xl">
            SƠ YẾU LÝ LỊCH TỰ THUẬT
          </h2>
        </div>
      </div>

      {/* I. THÔNG TIN BẢN THÂN (Đầy đủ 16 mục chuẩn thị trường) */}
      <section className="mt-5 sm:mt-6">
        <h3 className="text-sm font-bold text-neutral-950 uppercase sm:text-base">
          I. THÔNG TIN BẢN THÂN
        </h3>

        <div className="mt-2 space-y-2">
          {/* 1. Họ và tên + 2. Giới tính */}
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-12 sm:gap-4">
            <label className="flex items-baseline gap-1.5 sm:col-span-8">
              <span className="shrink-0">1. Họ và tên (IN HOA):</span>
              <input
                type="text"
                autoComplete="name"
                value={profile.fullName}
                onChange={(e) => onUpdateField('fullName', e.target.value)}
                className={`${LINE_INPUT} font-bold uppercase`}
              />
            </label>
            <label className="flex items-baseline gap-1.5 sm:col-span-4">
              <span className="shrink-0">2. Giới tính:</span>
              <select
                value={profile.gender}
                onChange={(e) => onUpdateField('gender', e.target.value as 'Nam' | 'Nữ')}
                className={`${LINE_INPUT} font-semibold`}
              >
                <option value="Nam">Nam</option>
                <option value="Nữ">Nữ</option>
              </select>
            </label>
          </div>

          {/* 3. Sinh ngày + 4. Nơi sinh */}
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-12 sm:gap-4">
            <label className="flex items-baseline gap-1.5 sm:col-span-5">
              <span className="shrink-0">3. Sinh ngày:</span>
              <input
                type="text"
                inputMode="numeric"
                placeholder="dd/mm/yyyy"
                value={profile.birthDate}
                onChange={(e) => onUpdateField('birthDate', formatSlashDateInput(e.target.value))}
                className={`${LINE_INPUT} tabular-nums`}
              />
            </label>
            <label className="flex items-baseline gap-1.5 sm:col-span-7">
              <span className="shrink-0">4. Nơi sinh:</span>
              <input
                type="text"
                value={profile.birthPlace}
                onChange={(e) => onUpdateField('birthPlace', e.target.value)}
                className={LINE_INPUT}
              />
            </label>
          </div>

          {/* 5. Nguyên quán */}
          <label className="flex items-baseline gap-1.5">
            <span className="shrink-0">5. Nguyên quán:</span>
            <input
              type="text"
              value={profile.hometown}
              onChange={(e) => onUpdateField('hometown', e.target.value)}
              className={LINE_INPUT}
            />
          </label>

          {/* 6. Nơi đăng ký thường trú */}
          <label className="flex items-baseline gap-1.5">
            <span className="shrink-0">6. Nơi đăng ký thường trú:</span>
            <input
              type="text"
              value={profile.permanentAddress}
              onChange={(e) => onUpdateField('permanentAddress', e.target.value)}
              className={LINE_INPUT}
            />
          </label>

          {/* 7. Chỗ ở hiện nay */}
          <label className="flex items-baseline gap-1.5">
            <span className="shrink-0">7. Chỗ ở hiện nay:</span>
            <input
              type="text"
              value={profile.currentAddress}
              onChange={(e) => onUpdateField('currentAddress', e.target.value)}
              className={LINE_INPUT}
            />
          </label>

          {/* 8. Điện thoại + 9. Dân tộc + 10. Tôn giáo + 11. Quốc tịch */}
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-12 sm:gap-3">
            <label className="col-span-2 flex items-baseline gap-1.5 sm:col-span-4">
              <span className="shrink-0">8. Điện thoại:</span>
              <input
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                value={profile.phone}
                onChange={(e) => {
                  const formatted = applyInputFormat(
                    e.currentTarget,
                    formatPhoneInput,
                    (e.nativeEvent as InputEvent).inputType,
                  );
                  onUpdateField('phone', formatted);
                }}
                className={`${LINE_INPUT} font-semibold tabular-nums`}
              />
            </label>
            <label className="flex items-baseline gap-1.5 sm:col-span-2">
              <span className="shrink-0">9. Dân tộc:</span>
              <input
                type="text"
                value={profile.ethnicity}
                onChange={(e) => onUpdateField('ethnicity', e.target.value)}
                className={LINE_INPUT}
              />
            </label>
            <label className="flex items-baseline gap-1.5 sm:col-span-3">
              <span className="shrink-0">10. Tôn giáo:</span>
              <input
                type="text"
                value={profile.religion}
                onChange={(e) => onUpdateField('religion', e.target.value)}
                className={LINE_INPUT}
              />
            </label>
            <label className="col-span-2 flex items-baseline gap-1.5 sm:col-span-3">
              <span className="shrink-0">11. Quốc tịch:</span>
              <input
                type="text"
                value={profile.nationality}
                onChange={(e) => onUpdateField('nationality', e.target.value)}
                className={LINE_INPUT}
              />
            </label>
          </div>

          {/* 12. Số CCCD + Ngày cấp + Nơi cấp */}
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-12 sm:gap-3">
            <label className="flex items-baseline gap-1.5 sm:col-span-4">
              <span className="shrink-0">12. Số CCCD:</span>
              <input
                type="text"
                inputMode="numeric"
                maxLength={12}
                value={profile.idNumber}
                onChange={(e) =>
                  onUpdateField('idNumber', e.target.value.replace(/\D/g, '').slice(0, 12))
                }
                className={`${LINE_INPUT} font-semibold tabular-nums`}
              />
            </label>
            <label className="flex items-baseline gap-1.5 sm:col-span-3">
              <span className="shrink-0">Ngày cấp:</span>
              <input
                type="text"
                inputMode="numeric"
                placeholder="dd/mm/yyyy"
                value={profile.idIssueDate}
                onChange={(e) => onUpdateField('idIssueDate', formatSlashDateInput(e.target.value))}
                className={`${LINE_INPUT} tabular-nums`}
              />
            </label>
            <label className="col-span-2 flex items-baseline gap-1.5 sm:col-span-5">
              <span className="shrink-0">Nơi cấp:</span>
              <input
                type="text"
                value={profile.idIssuedBy}
                onChange={(e) => onUpdateField('idIssuedBy', e.target.value)}
                className={LINE_INPUT}
              />
            </label>
          </div>

          {/* 13. Trình độ văn hóa + 14. Chuyên môn + 15. Sức khỏe */}
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-12 sm:gap-3">
            <label className="flex items-baseline gap-1.5 sm:col-span-4">
              <span className="shrink-0">13. Trình độ văn hóa:</span>
              <input
                type="text"
                value={profile.educationLevel}
                onChange={(e) => onUpdateField('educationLevel', e.target.value)}
                className={LINE_INPUT}
              />
            </label>
            <label className="flex items-baseline gap-1.5 sm:col-span-4">
              <span className="shrink-0">14. Chuyên môn:</span>
              <input
                type="text"
                value={profile.professionalSkill}
                onChange={(e) => onUpdateField('professionalSkill', e.target.value)}
                className={LINE_INPUT}
              />
            </label>
            <label className="flex items-baseline gap-1.5 sm:col-span-4">
              <span className="shrink-0">15. Sức khỏe:</span>
              <input
                type="text"
                value={profile.healthStatus}
                onChange={(e) => onUpdateField('healthStatus', e.target.value)}
                className={LINE_INPUT}
              />
            </label>
          </div>

          {/* 16. Ngày vào Đoàn + Ngày vào Đảng */}
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-12 sm:gap-4">
            <label className="flex items-baseline gap-1.5 sm:col-span-6">
              <span className="shrink-0">16. Ngày vào Đoàn TNCS HCM:</span>
              <input
                type="text"
                placeholder="dd/mm/yyyy"
                value={profile.youthUnionDate}
                onChange={(e) => onUpdateField('youthUnionDate', e.target.value)}
                className={LINE_INPUT}
              />
            </label>
            <label className="flex items-baseline gap-1.5 sm:col-span-6">
              <span className="shrink-0">Ngày vào Đảng CSVN (nếu có):</span>
              <input
                type="text"
                value={profile.partyJoinDate}
                onChange={(e) => onUpdateField('partyJoinDate', e.target.value)}
                className={LINE_INPUT}
              />
            </label>
          </div>
        </div>
      </section>

      {/* II. HOÀN CẢNH GIA ĐÌNH */}
      <section className="mt-5 sm:mt-6">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-neutral-950 uppercase sm:text-base">
            II. HOÀN CẢNH GIA ĐÌNH (Cha, Mẹ, Vợ/Chồng, Con, Anh chị em ruột)
          </h3>
          <button
            type="button"
            onClick={() => onAddFamilyMember('Anh ruột')}
            className="inline-flex shrink-0 items-center gap-1 font-sans text-xs font-medium text-neutral-700 hover:text-neutral-950 print:hidden"
          >
            <Plus size={13} />
            <span>Thêm dòng</span>
          </button>
        </div>

        {/* Giao diện Mobile (<640px): Xếp dòng gọn trong khung, không phải cuộn ngang */}
        <div className="mt-2 space-y-2.5 sm:hidden print:hidden">
          {profile.familyMembers.map((member, index) => (
            <div key={member.id} className="border border-neutral-400 p-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex flex-1 items-baseline gap-1.5">
                  <span className="shrink-0 text-sm font-bold">Quan hệ:</span>
                  <select
                    aria-label={`Quan hệ người thân ${index + 1}`}
                    value={member.relation}
                    onChange={(e) => onUpdateFamilyMember(member.id, { relation: e.target.value })}
                    className={`${LINE_INPUT} font-semibold`}
                  >
                    {FAMILY_RELATION_OPTIONS.map((rel) => (
                      <option key={rel} value={rel}>
                        {rel}
                      </option>
                    ))}
                  </select>
                </div>
                <label className="flex w-28 items-baseline gap-1">
                  <span className="shrink-0 text-sm">Năm sinh:</span>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={4}
                    value={member.birthYear}
                    onChange={(e) =>
                      onUpdateFamilyMember(member.id, {
                        birthYear: e.target.value.replace(/\D/g, '').slice(0, 4),
                      })
                    }
                    className={`${LINE_INPUT} text-center tabular-nums`}
                  />
                </label>
                {profile.familyMembers.length > 1 && (
                  <button
                    type="button"
                    onClick={() => onRemoveFamilyMember(member.id)}
                    aria-label={`Xóa người thân ${index + 1}`}
                    className="inline-flex size-7 shrink-0 items-center justify-center text-neutral-400 hover:text-neutral-900"
                  >
                    <Trash2 size={14} />
                  </button>
                )}
              </div>

              <label className="mt-1.5 flex items-baseline gap-1.5">
                <span className="shrink-0 text-sm">Họ và tên:</span>
                <input
                  type="text"
                  value={member.fullName}
                  onChange={(e) => onUpdateFamilyMember(member.id, { fullName: e.target.value })}
                  className={`${LINE_INPUT} font-semibold`}
                />
              </label>

              <label className="mt-1.5 flex items-baseline gap-1.5">
                <span className="shrink-0 text-sm">Nghề nghiệp, nơi ở:</span>
                <input
                  type="text"
                  value={member.occupationAndAddress}
                  onChange={(e) =>
                    onUpdateFamilyMember(member.id, { occupationAndAddress: e.target.value })
                  }
                  className={LINE_INPUT}
                />
              </label>
            </div>
          ))}
        </div>

        {/* Giao diện Tablet/Desktop & Bản in: Bảng 4 cột chuẩn */}
        <div className="mt-1.5 hidden sm:block print:block">
          <table className="w-full border-collapse border border-neutral-700 text-base">
            <thead>
              <tr className="bg-neutral-50 text-left font-bold">
                <th className="w-[16%] border border-neutral-700 px-2 py-1">Quan hệ</th>
                <th className="w-[26%] border border-neutral-700 px-2 py-1">Họ và tên</th>
                <th className="w-[13%] border border-neutral-700 px-2 py-1">Năm sinh</th>
                <th className="border border-neutral-700 px-2 py-1">
                  Nghề nghiệp, nơi công tác / chỗ ở hiện nay
                </th>
                <th className="w-8 border border-neutral-700 print:hidden" />
              </tr>
            </thead>
            <tbody>
              {profile.familyMembers.map((member, index) => (
                <tr key={member.id}>
                  <td className="border border-neutral-700 p-0">
                    <select
                      aria-label={`Quan hệ ${index + 1}`}
                      value={member.relation}
                      onChange={(e) =>
                        onUpdateFamilyMember(member.id, { relation: e.target.value })
                      }
                      className={CELL_INPUT}
                    >
                      {FAMILY_RELATION_OPTIONS.map((rel) => (
                        <option key={rel} value={rel}>
                          {rel}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="border border-neutral-700 p-0">
                    <input
                      type="text"
                      value={member.fullName}
                      onChange={(e) =>
                        onUpdateFamilyMember(member.id, { fullName: e.target.value })
                      }
                      className={`${CELL_INPUT} font-semibold`}
                    />
                  </td>
                  <td className="border border-neutral-700 p-0">
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={4}
                      value={member.birthYear}
                      onChange={(e) =>
                        onUpdateFamilyMember(member.id, {
                          birthYear: e.target.value.replace(/\D/g, '').slice(0, 4),
                        })
                      }
                      className={`${CELL_INPUT} tabular-nums`}
                    />
                  </td>
                  <td className="border border-neutral-700 p-0">
                    <input
                      type="text"
                      value={member.occupationAndAddress}
                      onChange={(e) =>
                        onUpdateFamilyMember(member.id, { occupationAndAddress: e.target.value })
                      }
                      className={CELL_INPUT}
                    />
                  </td>
                  <td className="border border-neutral-700 text-center print:hidden">
                    {profile.familyMembers.length > 1 && (
                      <button
                        type="button"
                        onClick={() => onRemoveFamilyMember(member.id)}
                        aria-label={`Xóa dòng ${index + 1}`}
                        className="inline-flex size-7 items-center justify-center text-neutral-400 hover:text-neutral-900"
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* III. QUÁ TRÌNH HỌC TẬP VÀ LÀM VIỆC */}
      <section className="mt-5 sm:mt-6">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-neutral-950 uppercase sm:text-base">
            III. QUÁ TRÌNH HỌC TẬP VÀ LÀM VIỆC
          </h3>
          <button
            type="button"
            onClick={onAddWorkHistory}
            className="inline-flex shrink-0 items-center gap-1 font-sans text-xs font-medium text-neutral-700 hover:text-neutral-950 print:hidden"
          >
            <Plus size={13} />
            <span>Thêm dòng</span>
          </button>
        </div>

        {/* Giao diện Mobile (<640px): Xếp dòng gọn trong khung, không phải cuộn ngang */}
        <div className="mt-2 space-y-2.5 sm:hidden print:hidden">
          {profile.workHistory.map((item, index) => (
            <div key={item.id} className="border border-neutral-400 p-2.5">
              <div className="flex items-center justify-between gap-2">
                <label className="flex flex-1 items-baseline gap-1.5">
                  <span className="shrink-0 text-sm font-bold">Từ - đến:</span>
                  <input
                    type="text"
                    placeholder="08/2021 - 10/2026"
                    value={item.period}
                    onChange={(e) => onUpdateWorkHistory(item.id, { period: e.target.value })}
                    className={LINE_INPUT}
                  />
                </label>
                {profile.workHistory.length > 1 && (
                  <button
                    type="button"
                    onClick={() => onRemoveWorkHistory(item.id)}
                    aria-label={`Xóa quá trình ${index + 1}`}
                    className="inline-flex size-7 shrink-0 items-center justify-center text-neutral-400 hover:text-neutral-900"
                  >
                    <Trash2 size={14} />
                  </button>
                )}
              </div>

              <label className="mt-1.5 flex items-baseline gap-1.5">
                <span className="shrink-0 text-sm">Công ty / Trường:</span>
                <input
                  type="text"
                  value={item.organization}
                  onChange={(e) => onUpdateWorkHistory(item.id, { organization: e.target.value })}
                  className={LINE_INPUT}
                />
              </label>

              <label className="mt-1.5 flex items-baseline gap-1.5">
                <span className="shrink-0 text-sm">Công việc:</span>
                <input
                  type="text"
                  value={item.roleAndDuties}
                  onChange={(e) => onUpdateWorkHistory(item.id, { roleAndDuties: e.target.value })}
                  className={LINE_INPUT}
                />
              </label>
            </div>
          ))}
        </div>

        {/* Giao diện Tablet/Desktop & Bản in: Bảng 3 cột chuẩn */}
        <div className="mt-1.5 hidden sm:block print:block">
          <table className="w-full border-collapse border border-neutral-700 text-base">
            <thead>
              <tr className="bg-neutral-50 text-left font-bold">
                <th className="w-[24%] border border-neutral-700 px-2 py-1">
                  Từ tháng/năm đến tháng/năm
                </th>
                <th className="w-[42%] border border-neutral-700 px-2 py-1">
                  Nơi học tập / Công ty, đơn vị làm việc
                </th>
                <th className="border border-neutral-700 px-2 py-1">
                  Công việc / Chức vụ đảm nhận
                </th>
                <th className="w-8 border border-neutral-700 print:hidden" />
              </tr>
            </thead>
            <tbody>
              {profile.workHistory.map((item, index) => (
                <tr key={item.id}>
                  <td className="border border-neutral-700 p-0">
                    <input
                      type="text"
                      value={item.period}
                      onChange={(e) => onUpdateWorkHistory(item.id, { period: e.target.value })}
                      className={CELL_INPUT}
                    />
                  </td>
                  <td className="border border-neutral-700 p-0">
                    <input
                      type="text"
                      value={item.organization}
                      onChange={(e) =>
                        onUpdateWorkHistory(item.id, { organization: e.target.value })
                      }
                      className={CELL_INPUT}
                    />
                  </td>
                  <td className="border border-neutral-700 p-0">
                    <input
                      type="text"
                      value={item.roleAndDuties}
                      onChange={(e) =>
                        onUpdateWorkHistory(item.id, { roleAndDuties: e.target.value })
                      }
                      className={CELL_INPUT}
                    />
                  </td>
                  <td className="border border-neutral-700 text-center print:hidden">
                    {profile.workHistory.length > 1 && (
                      <button
                        type="button"
                        onClick={() => onRemoveWorkHistory(item.id)}
                        aria-label={`Xóa dòng ${index + 1}`}
                        className="inline-flex size-7 items-center justify-center text-neutral-400 hover:text-neutral-900"
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* IV. KHEN THƯỞNG VÀ KỶ LUẬT */}
      <section className="mt-5 sm:mt-6">
        <h3 className="text-sm font-bold text-neutral-950 uppercase sm:text-base">
          IV. KHEN THƯỞNG VÀ KỶ LUẬT
        </h3>
        <div className="mt-1.5 grid grid-cols-1 gap-2 sm:grid-cols-2 sm:gap-6">
          <label className="flex items-baseline gap-1.5">
            <span className="shrink-0">- Khen thưởng:</span>
            <input
              type="text"
              value={profile.rewards}
              onChange={(e) => onUpdateField('rewards', e.target.value)}
              className={LINE_INPUT}
            />
          </label>
          <label className="flex items-baseline gap-1.5">
            <span className="shrink-0">- Kỷ luật:</span>
            <input
              type="text"
              value={profile.discipline}
              onChange={(e) => onUpdateField('discipline', e.target.value)}
              className={LINE_INPUT}
            />
          </label>
        </div>
      </section>

      {/* V. LỜI CAM ĐOAN & XÁC NHẬN */}
      <section className="mt-5 sm:mt-6">
        <h3 className="text-sm font-bold text-neutral-950 uppercase sm:text-base">
          V. LỜI CAM ĐOAN
        </h3>
        <p className="mt-1">
          Tôi xin cam đoan bản khai Sơ yếu lý lịch trên đây là đúng sự thật. Nếu có điều gì không
          đúng, tôi xin chịu hoàn toàn trách nhiệm trước pháp luật và quy định của đơn vị.
        </p>

        <div className="mt-5 grid grid-cols-1 gap-6 text-center sm:grid-cols-2">
          <div className="order-2 pt-2 sm:order-1 sm:pt-7">
            <p className="text-sm font-bold uppercase sm:text-base">XÁC NHẬN CỦA UBND XÃ, PHƯỜNG</p>
            <p className="text-xs italic text-neutral-600">(Ký, ghi rõ họ tên và đóng dấu)</p>
            <div className="h-16 sm:h-24" />
          </div>

          <div className="order-1 sm:order-2">
            <div className="flex flex-wrap items-baseline justify-center gap-1 italic">
              <input
                type="text"
                placeholder=".........."
                value={profile.signingLocation}
                onChange={(e) => onUpdateField('signingLocation', e.target.value)}
                className="w-24 rounded-none border-0 border-b border-dotted border-neutral-400 bg-transparent text-center text-base italic focus:border-solid focus:border-neutral-900 focus:outline-none"
              />
              <span>, ngày</span>
              <input
                type="text"
                inputMode="numeric"
                maxLength={2}
                value={profile.signingDay}
                onChange={(e) =>
                  onUpdateField('signingDay', e.target.value.replace(/\D/g, '').slice(0, 2))
                }
                className="w-8 rounded-none border-0 border-b border-dotted border-neutral-400 bg-transparent text-center text-base italic tabular-nums focus:border-solid focus:border-neutral-900 focus:outline-none"
              />
              <span>tháng</span>
              <input
                type="text"
                inputMode="numeric"
                maxLength={2}
                value={profile.signingMonth}
                onChange={(e) =>
                  onUpdateField('signingMonth', e.target.value.replace(/\D/g, '').slice(0, 2))
                }
                className="w-8 rounded-none border-0 border-b border-dotted border-neutral-400 bg-transparent text-center text-base italic tabular-nums focus:border-solid focus:border-neutral-900 focus:outline-none"
              />
              <span>năm</span>
              <input
                type="text"
                inputMode="numeric"
                maxLength={4}
                value={profile.signingYear}
                onChange={(e) =>
                  onUpdateField('signingYear', e.target.value.replace(/\D/g, '').slice(0, 4))
                }
                className="w-14 rounded-none border-0 border-b border-dotted border-neutral-400 bg-transparent text-center text-base italic tabular-nums focus:border-solid focus:border-neutral-900 focus:outline-none"
              />
            </div>
            <p className="mt-1 text-sm font-bold uppercase sm:text-base">NGƯỜI KHAI LÝ LỊCH</p>
            <p className="text-xs italic text-neutral-600">(Ký và ghi rõ họ tên)</p>
            <div className="h-14 sm:h-20" />
            <p className="font-bold">{profile.fullName.trim()}</p>
          </div>
        </div>
      </section>
    </article>
  );
}

function DonXinViecEditableSheet({ profile, onUpdateField }: EditableDocumentProps) {
  return (
    <article
      aria-label="Đơn xin việc"
      className="w-full border border-neutral-300 bg-white p-3.5 text-[15px] leading-relaxed text-neutral-900 sm:p-8 sm:text-base lg:p-10 print:border-0 print:p-0"
      style={{ fontFamily: '"Times New Roman", Times, Georgia, serif' }}
    >
      <div className="text-center">
        <p className="text-[12.5px] font-bold tracking-tight uppercase sm:text-base">
          CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM
        </p>
        <p className="text-xs font-bold sm:text-[15px]">Độc lập – Tự do – Hạnh phúc</p>
        <div className="mx-auto mt-1 h-[1px] w-28 bg-neutral-800 sm:w-36" />
        <h2 className="mt-4 text-lg font-bold tracking-wide text-neutral-950 uppercase sm:mt-5 sm:text-2xl">
          ĐƠN XIN VIỆC
        </h2>
      </div>

      {/* Kính gửi */}
      <div className="mt-5 space-y-1.5 sm:pl-4">
        <p className="font-bold">Kính gửi:</p>
        <label className="flex flex-wrap items-baseline gap-1.5 pl-2">
          <span className="shrink-0">- Ban Giám đốc Công ty:</span>
          <input
            type="text"
            value={profile.targetCompany}
            onChange={(e) => onUpdateField('targetCompany', e.target.value)}
            className={`${LINE_INPUT} font-bold`}
          />
        </label>
        <label className="flex flex-wrap items-baseline gap-1.5 pl-2">
          <span className="shrink-0">- Bộ phận nhận hồ sơ:</span>
          <input
            type="text"
            value={profile.targetDepartment}
            onChange={(e) => onUpdateField('targetDepartment', e.target.value)}
            className={LINE_INPUT}
          />
        </label>
      </div>

      {/* Thông tin người làm đơn */}
      <div className="mt-4 space-y-2">
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-12 sm:gap-4">
          <label className="flex items-baseline gap-1.5 sm:col-span-8">
            <span className="shrink-0">Tên tôi là (IN HOA):</span>
            <input
              type="text"
              autoComplete="name"
              value={profile.fullName}
              onChange={(e) => onUpdateField('fullName', e.target.value)}
              className={`${LINE_INPUT} font-bold uppercase`}
            />
          </label>
          <label className="flex items-baseline gap-1.5 sm:col-span-4">
            <span className="shrink-0">Giới tính:</span>
            <select
              value={profile.gender}
              onChange={(e) => onUpdateField('gender', e.target.value as 'Nam' | 'Nữ')}
              className={`${LINE_INPUT} font-semibold`}
            >
              <option value="Nam">Nam</option>
              <option value="Nữ">Nữ</option>
            </select>
          </label>
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-12 sm:gap-4">
          <label className="flex items-baseline gap-1.5 sm:col-span-5">
            <span className="shrink-0">Sinh ngày:</span>
            <input
              type="text"
              inputMode="numeric"
              placeholder="dd/mm/yyyy"
              value={profile.birthDate}
              onChange={(e) => onUpdateField('birthDate', formatSlashDateInput(e.target.value))}
              className={`${LINE_INPUT} tabular-nums`}
            />
          </label>
          <label className="flex items-baseline gap-1.5 sm:col-span-7">
            <span className="shrink-0">Nơi sinh:</span>
            <input
              type="text"
              value={profile.birthPlace}
              onChange={(e) => onUpdateField('birthPlace', e.target.value)}
              className={LINE_INPUT}
            />
          </label>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-12 sm:gap-3">
          <label className="flex items-baseline gap-1.5 sm:col-span-4">
            <span className="shrink-0">Số CCCD:</span>
            <input
              type="text"
              inputMode="numeric"
              maxLength={12}
              value={profile.idNumber}
              onChange={(e) =>
                onUpdateField('idNumber', e.target.value.replace(/\D/g, '').slice(0, 12))
              }
              className={`${LINE_INPUT} font-semibold tabular-nums`}
            />
          </label>
          <label className="flex items-baseline gap-1.5 sm:col-span-3">
            <span className="shrink-0">Ngày cấp:</span>
            <input
              type="text"
              inputMode="numeric"
              placeholder="dd/mm/yyyy"
              value={profile.idIssueDate}
              onChange={(e) => onUpdateField('idIssueDate', formatSlashDateInput(e.target.value))}
              className={`${LINE_INPUT} tabular-nums`}
            />
          </label>
          <label className="col-span-2 flex items-baseline gap-1.5 sm:col-span-5">
            <span className="shrink-0">Nơi cấp:</span>
            <input
              type="text"
              value={profile.idIssuedBy}
              onChange={(e) => onUpdateField('idIssuedBy', e.target.value)}
              className={LINE_INPUT}
            />
          </label>
        </div>

        <label className="flex items-baseline gap-1.5">
          <span className="shrink-0">Nơi đăng ký thường trú:</span>
          <input
            type="text"
            value={profile.permanentAddress}
            onChange={(e) => onUpdateField('permanentAddress', e.target.value)}
            className={LINE_INPUT}
          />
        </label>

        <label className="flex items-baseline gap-1.5">
          <span className="shrink-0">Chỗ ở hiện nay:</span>
          <input
            type="text"
            value={profile.currentAddress}
            onChange={(e) => onUpdateField('currentAddress', e.target.value)}
            className={LINE_INPUT}
          />
        </label>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-12 sm:gap-3">
          <label className="flex items-baseline gap-1.5 sm:col-span-4">
            <span className="shrink-0">Điện thoại:</span>
            <input
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              value={profile.phone}
              onChange={(e) => {
                const formatted = applyInputFormat(
                  e.currentTarget,
                  formatPhoneInput,
                  (e.nativeEvent as InputEvent).inputType,
                );
                onUpdateField('phone', formatted);
              }}
              className={`${LINE_INPUT} font-semibold tabular-nums`}
            />
          </label>
          <label className="flex items-baseline gap-1.5 sm:col-span-4">
            <span className="shrink-0">Trình độ văn hóa:</span>
            <input
              type="text"
              value={profile.educationLevel}
              onChange={(e) => onUpdateField('educationLevel', e.target.value)}
              className={LINE_INPUT}
            />
          </label>
          <label className="flex items-baseline gap-1.5 sm:col-span-4">
            <span className="shrink-0">Chuyên môn:</span>
            <input
              type="text"
              value={profile.professionalSkill}
              onChange={(e) => onUpdateField('professionalSkill', e.target.value)}
              className={LINE_INPUT}
            />
          </label>
        </div>

        <label className="flex items-baseline gap-1.5">
          <span className="shrink-0">Tình trạng sức khỏe:</span>
          <input
            type="text"
            value={profile.healthStatus}
            onChange={(e) => onUpdateField('healthStatus', e.target.value)}
            className={LINE_INPUT}
          />
        </label>
      </div>

      {/* Nội dung đơn */}
      <div className="mt-4 space-y-3">
        <div className="space-y-1.5">
          <label className="flex flex-wrap items-baseline gap-1.5">
            <span>
              Thông qua thông tin tuyển dụng của Quý Công ty, tôi được biết Công ty đang có nhu cầu
              tuyển dụng vị trí:
            </span>
            <input
              type="text"
              value={profile.appliedPosition}
              onChange={(e) => onUpdateField('appliedPosition', e.target.value)}
              className={`${LINE_INPUT} font-bold`}
            />
          </label>
          <p>
            Nhận thấy bản thân có đủ sức khỏe, sự cẩn thận, chịu khó và phù hợp với các tiêu chí của
            Quý Công ty, tôi viết đơn này kính mong Ban Giám đốc và Phòng Nhân sự xem xét nhận tôi
            vào làm việc.
          </p>
        </div>

        <div>
          <p className="font-bold">Tóm tắt kinh nghiệm làm việc và phẩm chất cá nhân:</p>
          <textarea
            rows={4}
            value={profile.selfIntroduction}
            onChange={(e) => onUpdateField('selfIntroduction', e.target.value)}
            className="mt-1 w-full rounded-none border-0 border-b border-dotted border-neutral-400 bg-transparent p-1 text-base leading-relaxed text-neutral-950 focus:border-solid focus:border-neutral-900 focus:bg-neutral-50/70 focus:outline-none"
          />
        </div>

        <div>
          <p className="font-bold">
            Nếu được tuyển dụng vào làm việc tại Quý Công ty, tôi xin cam kết:
          </p>
          <ol className="mt-1 list-decimal space-y-1 pl-5">
            <li>
              Chấp hành nghiêm chỉnh nội quy, quy chế lao động, quy định an toàn vệ sinh lao động và
              sự phân công ca kíp của Công ty.
            </li>
            <li>
              Chăm chỉ, cẩn thận, có tinh thần trách nhiệm cao và hoàn thành tốt định mức công việc
              được giao.
            </li>
            <li>Gắn bó lâu dài và đồng hành cùng sự phát triển của Quý Công ty.</li>
          </ol>
        </div>

        <p>
          Tôi xin chân thành cảm ơn Ban Giám đốc cùng Phòng Nhân sự Công ty đã xem xét và tạo điều
          kiện giúp đỡ!
        </p>
      </div>

      {/* Ngày ký & Người làm đơn */}
      <div className="mt-6 flex justify-end text-center">
        <div className="w-full max-w-xs">
          <div className="flex flex-wrap items-baseline justify-center gap-1 italic">
            <input
              type="text"
              placeholder=".........."
              value={profile.signingLocation}
              onChange={(e) => onUpdateField('signingLocation', e.target.value)}
              className="w-24 rounded-none border-0 border-b border-dotted border-neutral-400 bg-transparent text-center text-base italic focus:border-solid focus:border-neutral-900 focus:outline-none"
            />
            <span>, ngày</span>
            <input
              type="text"
              inputMode="numeric"
              maxLength={2}
              value={profile.signingDay}
              onChange={(e) =>
                onUpdateField('signingDay', e.target.value.replace(/\D/g, '').slice(0, 2))
              }
              className="w-8 rounded-none border-0 border-b border-dotted border-neutral-400 bg-transparent text-center text-base italic tabular-nums focus:border-solid focus:border-neutral-900 focus:outline-none"
            />
            <span>tháng</span>
            <input
              type="text"
              inputMode="numeric"
              maxLength={2}
              value={profile.signingMonth}
              onChange={(e) =>
                onUpdateField('signingMonth', e.target.value.replace(/\D/g, '').slice(0, 2))
              }
              className="w-8 rounded-none border-0 border-b border-dotted border-neutral-400 bg-transparent text-center text-base italic tabular-nums focus:border-solid focus:border-neutral-900 focus:outline-none"
            />
            <span>năm</span>
            <input
              type="text"
              inputMode="numeric"
              maxLength={4}
              value={profile.signingYear}
              onChange={(e) =>
                onUpdateField('signingYear', e.target.value.replace(/\D/g, '').slice(0, 4))
              }
              className="w-14 rounded-none border-0 border-b border-dotted border-neutral-400 bg-transparent text-center text-base italic tabular-nums focus:border-solid focus:border-neutral-900 focus:outline-none"
            />
          </div>
          <p className="mt-1 text-sm font-bold uppercase sm:text-base">NGƯỜI LÀM ĐƠN</p>
          <p className="text-xs italic text-neutral-600">(Ký và ghi rõ họ tên)</p>
          <div className="h-14 sm:h-20" />
          <p className="font-bold">{profile.fullName.trim()}</p>
        </div>
      </div>
    </article>
  );
}

export function DocumentPreviewA4(
  props: EditableDocumentProps & { template: RecruitmentTemplateKind },
) {
  const { template, ...editableProps } = props;

  return (
    <div className="w-full space-y-6">
      {(template === 'so-yeu-ly-lich' || template === 'bo-ho-so') && (
        <SoYeuLyLichEditableSheet {...editableProps} />
      )}
      {(template === 'don-xin-viec' || template === 'bo-ho-so') && (
        <DonXinViecEditableSheet {...editableProps} />
      )}
    </div>
  );
}
