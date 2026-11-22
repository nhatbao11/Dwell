'use client';

import { useState } from 'react';
import { Download, Loader2, RotateCcw } from '@/components/ui/icons';
import { useToast } from '@/components/providers/ToastProvider';
import { DocumentPreviewA4 } from './components/DocumentPreviewA4';
import { downloadRecruitmentPdf } from './pdf-generator';
import {
  createInitialRecruitmentProfile,
  type FamilyMemberItem,
  type RecruitmentProfileData,
  type RecruitmentTemplateKind,
  type WorkHistoryItem,
} from './types';

export function RecruitmentBuilderView() {
  const { notify } = useToast();
  const [template, setTemplate] = useState<RecruitmentTemplateKind>('so-yeu-ly-lich');
  const [profile, setProfile] = useState<RecruitmentProfileData>(() =>
    createInitialRecruitmentProfile(),
  );
  const [isExporting, setIsExporting] = useState(false);

  const updateField = <K extends keyof RecruitmentProfileData>(
    key: K,
    value: RecruitmentProfileData[K],
  ) => {
    setProfile((prev) => ({ ...prev, [key]: value }));
  };

  const handlePhotoUpload = (file: File) => {
    if (!file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        updateField('portraitDataUrl', reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const updateFamilyMember = (id: string, patch: Partial<FamilyMemberItem>) => {
    setProfile((prev) => ({
      ...prev,
      familyMembers: prev.familyMembers.map((item) =>
        item.id === id ? { ...item, ...patch } : item,
      ),
    }));
  };

  const addFamilyMember = (defaultRelation = 'Anh ruột') => {
    setProfile((prev) => ({
      ...prev,
      familyMembers: [
        ...prev.familyMembers,
        {
          id: `fam-${Date.now()}-${prev.familyMembers.length}`,
          relation: defaultRelation,
          fullName: '',
          birthYear: '',
          occupationAndAddress: '',
        },
      ],
    }));
  };

  const removeFamilyMember = (id: string) => {
    setProfile((prev) => ({
      ...prev,
      familyMembers:
        prev.familyMembers.length > 1
          ? prev.familyMembers.filter((item) => item.id !== id)
          : prev.familyMembers,
    }));
  };

  const updateWorkHistory = (id: string, patch: Partial<WorkHistoryItem>) => {
    setProfile((prev) => ({
      ...prev,
      workHistory: prev.workHistory.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    }));
  };

  const addWorkHistory = () => {
    setProfile((prev) => ({
      ...prev,
      workHistory: [
        ...prev.workHistory,
        {
          id: `work-${Date.now()}-${prev.workHistory.length}`,
          period: '',
          organization: '',
          roleAndDuties: '',
        },
      ],
    }));
  };

  const removeWorkHistory = (id: string) => {
    setProfile((prev) => ({
      ...prev,
      workHistory:
        prev.workHistory.length > 1
          ? prev.workHistory.filter((item) => item.id !== id)
          : prev.workHistory,
    }));
  };

  const handleDownloadPdf = async () => {
    if (isExporting) return;
    setIsExporting(true);
    try {
      const { filename } = await downloadRecruitmentPdf(profile, template);
      notify({ tone: 'success', message: `Đã tải ${filename}` });
    } catch {
      notify({ tone: 'error', message: 'Không thể tạo file PDF. Vui lòng thử lại.' });
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <main id="noi-dung" className="recruitment-page w-full px-2 pt-3 pb-20 sm:px-6 sm:py-5 lg:px-8">
      {/* Thanh công cụ 1 dòng duy nhất: Chọn mẫu & Xuất PDF */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 print:hidden">
        <div
          role="tablist"
          aria-label="Chọn mẫu"
          className="inline-flex rounded border border-neutral-300 bg-neutral-100 p-0.5"
        >
          <button
            type="button"
            role="tab"
            aria-selected={template === 'so-yeu-ly-lich'}
            onClick={() => setTemplate('so-yeu-ly-lich')}
            className={`rounded px-3 py-1.5 text-xs font-semibold sm:text-sm ${
              template === 'so-yeu-ly-lich'
                ? 'bg-white text-neutral-950 shadow-2xs'
                : 'text-neutral-600 hover:text-neutral-950'
            }`}
          >
            Sơ yếu lý lịch
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={template === 'don-xin-viec'}
            onClick={() => setTemplate('don-xin-viec')}
            className={`rounded px-3 py-1.5 text-xs font-semibold sm:text-sm ${
              template === 'don-xin-viec'
                ? 'bg-white text-neutral-950 shadow-2xs'
                : 'text-neutral-600 hover:text-neutral-950'
            }`}
          >
            Đơn xin việc
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setProfile(createInitialRecruitmentProfile())}
            className="inline-flex items-center gap-1 rounded border border-neutral-300 bg-white px-2.5 py-1.5 text-xs text-neutral-700 hover:bg-neutral-50 sm:text-sm"
          >
            <RotateCcw size={13} />
            <span>Xóa trắng</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadPdf}
            disabled={isExporting}
            className="inline-flex items-center gap-1.5 rounded bg-neutral-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-neutral-800 disabled:opacity-60 sm:text-sm"
          >
            {isExporting ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
            <span>Xuất PDF</span>
          </button>
        </div>
      </div>

      {/* Tờ đơn nhập trực tiếp */}
      <DocumentPreviewA4
        profile={profile}
        template={template}
        onUpdateField={updateField}
        onUpdateFamilyMember={updateFamilyMember}
        onAddFamilyMember={addFamilyMember}
        onRemoveFamilyMember={removeFamilyMember}
        onUpdateWorkHistory={updateWorkHistory}
        onAddWorkHistory={addWorkHistory}
        onRemoveWorkHistory={removeWorkHistory}
        onPhotoUpload={handlePhotoUpload}
      />

      {/* Nút Xuất PDF cố định dưới màn hình điện thoại */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-neutral-200 bg-white p-2.5 pb-[max(0.6rem,env(safe-area-inset-bottom))] sm:hidden print:hidden">
        <button
          type="button"
          onClick={handleDownloadPdf}
          disabled={isExporting}
          className="flex min-h-11 w-full items-center justify-center gap-2 rounded bg-neutral-900 px-4 text-sm font-semibold text-white disabled:opacity-60"
        >
          {isExporting ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
          <span>
            {template === 'so-yeu-ly-lich' ? 'Xuất PDF Sơ yếu lý lịch' : 'Xuất PDF Đơn xin việc'}
          </span>
        </button>
      </div>
    </main>
  );
}
