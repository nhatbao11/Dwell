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
export interface FinancePreviewData {
  packages: FinancePackage[];
  sessions: FinanceSession[];
  snapshot: string;
}
