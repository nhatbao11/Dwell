export interface FinancePackage {
  id: string;
  name: string;
  price: number;
  credits: number;
  term: number;
  group: string;
  status: string;
}

export interface FinanceSession {
  sid: string;
  at: string;
  userId: string;
  userName?: string;
  pkg: FinancePackage;
  order: string;
  stoppedAt: number;
  payStatus: string;
  verified: number | null;
  refund: number;
  recon: string;
  activation: string;
  invoice: string;
  expired: boolean;
  used: number;
  expected: number | null;
}

export interface UserSearchLogItem {
  id: string;
  userId: string | null;
  visitorId?: string;
  userName: string;
  userRole?: 'GUEST' | 'TENANT' | 'LANDLORD' | 'ADMIN';
  searchMode:
    'filter' | 'workplace' | 'view_room' | 'save_room' | 'contact_landlord' | 'landlord_action';
  keyword: string;
  province: string;
  district: string;
  propertyType: string;
  minPrice: number | null;
  maxPrice: number | null;
  radiusKm: number | null;
  amenities: string[];
  resultsCount: number;
  createdAt: string;
}

export interface FinanceUserSummary {
  id: string;
  fullName: string;
  email: string;
  phone: string;
}

export interface FinancePreviewData {
  packages: FinancePackage[];
  sessions: FinanceSession[];
  searchLogs?: UserSearchLogItem[];
  users?: FinanceUserSummary[];
  snapshot: string;
}
