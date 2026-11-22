export type RecruitmentTemplateKind = 'so-yeu-ly-lich' | 'don-xin-viec' | 'bo-ho-so';

export interface FamilyMemberItem {
  id: string;
  relation: string;
  fullName: string;
  birthYear: string;
  occupationAndAddress: string;
}

export interface WorkHistoryItem {
  id: string;
  period: string;
  organization: string;
  roleAndDuties: string;
}

export interface RecruitmentProfileData {
  // I. Thông tin bản thân (dùng chung cho cả Sơ yếu lý lịch & Đơn xin việc)
  fullName: string;
  gender: 'Nam' | 'Nữ';
  birthDate: string;
  birthPlace: string;
  hometown: string;
  permanentAddress: string;
  currentAddress: string;
  phone: string;
  ethnicity: string;
  religion: string;
  nationality: string;
  idNumber: string;
  idIssueDate: string;
  idIssuedBy: string;
  educationLevel: string;
  professionalSkill: string;
  healthStatus: string;
  heightCm: string;
  weightKg: string;
  youthUnionDate: string;
  youthUnionPlace: string;
  partyJoinDate: string;
  portraitDataUrl: string | null;

  // II. Quan hệ gia đình
  familyMembers: FamilyMemberItem[];

  // III. Quá trình học tập và làm việc
  workHistory: WorkHistoryItem[];

  // IV. Khen thưởng và kỷ luật
  rewards: string;
  discipline: string;

  // V. Thông tin riêng Đơn xin việc
  targetCompany: string;
  targetDepartment: string;
  appliedPosition: string;
  expectedIndustrialZone: string;
  availableStartDate: string;
  shiftReadiness: string;
  selfIntroduction: string;

  // VI. Địa điểm & ngày ký hồ sơ
  signingLocation: string;
  signingDay: string;
  signingMonth: string;
  signingYear: string;
}

export const EDUCATION_OPTIONS = ['12/12', '9/12', 'Trung cấp', 'Cao đẳng', 'Đại học'] as const;

export const SKILL_OPTIONS = [
  'Lao động phổ thông',
  'Công nhân sản xuất / Lắp ráp điện tử',
  'Công nhân may công nghiệp',
  'Kiểm tra chất lượng (QC / QA)',
  'Vận hành máy / Cơ khí / CNC',
  'Công nhân đóng gói / Kho vận',
  'Thợ hàn / Điện công nghiệp',
] as const;

export const ID_ISSUED_BY_OPTIONS = ['Cục Cảnh sát QLHC về TTXH', 'Bộ Công an'] as const;

export const HEALTH_OPTIONS = [
  'Tốt, đủ sức khỏe làm việc theo ca',
  'Tốt',
  'Bình thường, không mắc bệnh truyền nhiễm',
] as const;

export const FAMILY_RELATION_OPTIONS = [
  'Bố đẻ',
  'Mẹ đẻ',
  'Vợ',
  'Chồng',
  'Con',
  'Anh ruột',
  'Chị ruột',
  'Em ruột',
] as const;

export const APPLIED_POSITION_OPTIONS = [
  'Công nhân sản xuất',
  'Công nhân lắp ráp điện tử',
  'Công nhân kiểm hàng (QC/QA)',
  'Công nhân may',
  'Công nhân đóng gói & kho',
  'Công nhân vận hành máy',
  'Nhân viên kỹ thuật / Bảo trì',
] as const;

export const SHIFT_READINESS_OPTIONS = [
  'Sẵn sàng làm xoay ca (ca ngày / ca đêm) và tăng ca theo kế hoạch sản xuất',
  'Làm giờ hành chính và sẵn sàng tăng ca khi công ty yêu cầu',
  'Làm chuyên ca ngày hoặc xoay ca linh hoạt',
] as const;

export const SELF_INTRO_TEMPLATES: { label: string; content: string }[] = [
  {
    label: 'Lao động mới / Chưa có kinh nghiệm',
    content:
      'Mặc dù chưa có nhiều kinh nghiệm làm việc tại nhà máy, nhưng bản thân tôi có sức khỏe tốt, tay chân nhanh nhẹn, tính tình trung thực, chịu khó và tiếp thu công việc nhanh. Tôi sẵn sàng làm việc theo ca kíp, tăng ca theo yêu cầu sản xuất và mong muốn gắn bó lâu dài với Quý Công ty.',
  },
  {
    label: 'Đã từng làm công nhân KCN',
    content:
      'Tôi đã có kinh nghiệm làm việc trực tiếp trong môi trường sản xuất dây chuyền tại khu công nghiệp. Trong quá trình làm việc, tôi đã quen với kỷ luật nhà xưởng, tác phong công nghiệp 5S, làm việc xoay ca (ca ngày / ca đêm), luôn tuân thủ nghiêm ngặt quy định an toàn lao động và hoàn thành tốt chỉ tiêu sản lượng được giao.',
  },
  {
    label: 'Công nhân có tay nghề / Kỹ thuật / QC',
    content:
      'Tôi có kinh nghiệm thực tế và thao tác tay nghề cẩn thận, tỉ mỉ, có khả năng đọc hiểu quy trình công việc và kiểm soát chất lượng sản phẩm trên chuyền. Tôi có tinh thần trách nhiệm cao, phối hợp tốt với tổ sản xuất và luôn nỗ lực đảm bảo tiến độ cũng như tiêu chuẩn chất lượng của nhà máy.',
  },
];

export function createInitialRecruitmentProfile(now?: Date): RecruitmentProfileData {
  const day = now ? String(now.getDate()).padStart(2, '0') : '';
  const month = now ? String(now.getMonth() + 1).padStart(2, '0') : '';
  const year = now ? String(now.getFullYear()) : '2026';

  return {
    fullName: '',
    gender: 'Nam',
    birthDate: '',
    birthPlace: '',
    hometown: '',
    permanentAddress: '',
    currentAddress: '',
    phone: '',
    ethnicity: 'Kinh',
    religion: 'Không',
    nationality: 'Việt Nam',
    idNumber: '',
    idIssueDate: '',
    idIssuedBy: 'Cục Cảnh sát QLHC về TTXH',
    educationLevel: '12/12',
    professionalSkill: 'Lao động phổ thông',
    healthStatus: 'Tốt, đủ sức khỏe làm việc theo ca',
    heightCm: '',
    weightKg: '',
    youthUnionDate: '',
    youthUnionPlace: '',
    partyJoinDate: '',
    portraitDataUrl: null,
    familyMembers: [
      {
        id: 'fam-father',
        relation: 'Bố đẻ',
        fullName: '',
        birthYear: '',
        occupationAndAddress: '',
      },
      {
        id: 'fam-mother',
        relation: 'Mẹ đẻ',
        fullName: '',
        birthYear: '',
        occupationAndAddress: '',
      },
    ],
    workHistory: [
      {
        id: 'work-1',
        period: '',
        organization: '',
        roleAndDuties: '',
      },
    ],
    rewards: 'Không',
    discipline: 'Không',
    targetCompany: '',
    targetDepartment: 'Ban Giám đốc và Phòng Nhân sự',
    appliedPosition: 'Công nhân sản xuất',
    expectedIndustrialZone: '',
    availableStartDate: 'Có thể đi làm ngay khi trúng tuyển',
    shiftReadiness: 'Sẵn sàng làm xoay ca (ca ngày / ca đêm) và tăng ca theo kế hoạch sản xuất',
    selfIntroduction: SELF_INTRO_TEMPLATES[1].content,
    signingLocation: '',
    signingDay: day,
    signingMonth: month,
    signingYear: year,
  };
}

export function createSampleRecruitmentProfile(now?: Date): RecruitmentProfileData {
  const base = createInitialRecruitmentProfile(now);
  return {
    ...base,
    fullName: 'Nguyễn Văn An',
    gender: 'Nam',
    birthDate: '15/08/2001',
    birthPlace: 'Xã Đông Phong, Huyện Yên Phong, Tỉnh Bắc Ninh',
    hometown: 'Xã Đông Phong, Huyện Yên Phong, Tỉnh Bắc Ninh',
    permanentAddress: 'Thôn Đông Yên, Xã Đông Phong, Huyện Yên Phong, Tỉnh Bắc Ninh',
    currentAddress: 'Khu nhà trọ Minh Tâm, Xã Yên Trung, Huyện Yên Phong, Tỉnh Bắc Ninh',
    phone: '0987 654 321',
    ethnicity: 'Kinh',
    religion: 'Không',
    nationality: 'Việt Nam',
    idNumber: '027201004568',
    idIssueDate: '12/05/2022',
    idIssuedBy: 'Cục Cảnh sát QLHC về TTXH',
    educationLevel: '12/12',
    professionalSkill: 'Công nhân sản xuất / Lắp ráp điện tử',
    healthStatus: 'Tốt, đủ sức khỏe làm việc theo ca',
    heightCm: '168',
    weightKg: '62',
    youthUnionDate: '26/03/2017',
    youthUnionPlace: 'Trường THPT Yên Phong số 1',
    partyJoinDate: 'Không',
    familyMembers: [
      {
        id: 'fam-father',
        relation: 'Bố đẻ',
        fullName: 'Nguyễn Văn Bình',
        birthYear: '1975',
        occupationAndAddress: 'Làm ruộng — Xã Đông Phong, Yên Phong, Bắc Ninh',
      },
      {
        id: 'fam-mother',
        relation: 'Mẹ đẻ',
        fullName: 'Trần Thị Hoa',
        birthYear: '1977',
        occupationAndAddress: 'Làm ruộng — Xã Đông Phong, Yên Phong, Bắc Ninh',
      },
      {
        id: 'fam-sibling',
        relation: 'Em ruột',
        fullName: 'Nguyễn Thị Mai',
        birthYear: '2005',
        occupationAndAddress: 'Sinh viên — Yên Phong, Bắc Ninh',
      },
    ],
    workHistory: [
      {
        id: 'work-1',
        period: '09/2016 - 06/2019',
        organization: 'Trường THPT Yên Phong số 1, Bắc Ninh',
        roleAndDuties: 'Học sinh trung học phổ thông (Tốt nghiệp 12/12)',
      },
      {
        id: 'work-2',
        period: '08/2019 - 10/2026',
        organization: 'Công ty TNHH Điện tử tại KCN Yên Phong, Bắc Ninh',
        roleAndDuties: 'Công nhân lắp ráp linh kiện điện tử, kiểm tra ngoại quan sản phẩm',
      },
    ],
    rewards: 'Công nhân hoàn thành tốt nhiệm vụ',
    discipline: 'Không',
    targetCompany: 'Công ty TNHH Sản xuất Linh kiện Điện tử KCN Yên Phong',
    targetDepartment: 'Ban Giám đốc và Phòng Nhân sự',
    appliedPosition: 'Công nhân sản xuất',
    expectedIndustrialZone: 'KCN Yên Phong, Bắc Ninh',
    availableStartDate: 'Có thể nhận việc ngay',
    shiftReadiness: 'Sẵn sàng làm xoay ca (ca ngày / ca đêm) và tăng ca theo kế hoạch sản xuất',
    selfIntroduction: SELF_INTRO_TEMPLATES[1].content,
    signingLocation: 'Bắc Ninh',
  };
}
