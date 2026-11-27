import {
  UserRole,
  RoomStatus,
  PropertyType,
  AppointmentStatus,
  ContractStatus,
  InvoiceStatus,
  WorkforceRequestStatus,
} from './enums';

export interface GeoLocation {
  latitude: number;
  longitude: number;
}

export interface User {
  id: string;
  phone: string;
  email?: string;
  fullName: string;
  avatarUrl?: string;
  identityCardNumber?: string;
  role: UserRole;
  isVerified: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface EnterpriseProfile {
  id: string;
  userId: string;
  companyName: string;
  taxCode: string;
  industrialZoneId?: string;
  address: string;
  contactPerson: string;
  contactPhone: string;
  createdAt: string;
}

export interface Property {
  id: string;
  landlordId: string;
  title: string;
  propertyType: PropertyType;
  addressLine: string;
  ward: string;
  district: string;
  province: string;
  location: GeoLocation;
  description: string;
  amenities: string[]; // ['wifi', 'parking', 'camera', 'air_conditioner', 'water_heater', 'kitchen']
  rules: string[];     // ['no_curfew', 'no_pets', 'quiet_hours']
  coverImage: string;
  images: string[];
  totalRooms: number;
  availableRoomsCount: number;
  lowestPriceMonthly: number;
  createdAt: string;
  updatedAt: string;
}

export interface Room {
  id: string;
  propertyId: string;
  roomNumber: string;
  floor: number;
  areaSqm: number;
  basePriceMonthly: number | null;
  priceLabel?: string | null;
  depositAmount: number;
  maxTenants: number | null;
  electricityRate: number; // VNĐ / kWh
  waterRate: number;       // VNĐ / m3 hoặc VNĐ / người
  serviceFeeMonthly?: number; // Phí rác, bảo vệ, wifi
  status: RoomStatus;
  images: string[];
  amenities: string[];
  createdAt: string;
  updatedAt: string;
}

export interface RoomViewingAppointment {
  id: string;
  tenantId: string;
  roomId: string;
  propertyId: string;
  scheduledAt: string;
  tenantNote?: string;
  landlordNote?: string;
  status: AppointmentStatus;
  createdAt: string;
}

export interface RentalContract {
  id: string;
  contractNumber: string;
  roomId: string;
  propertyId: string;
  landlordId: string;
  tenantId: string;
  startDate: string;
  endDate: string;
  monthlyRent: number;
  depositPaid: number;
  paymentCycleMonths: number; // Chu kỳ đóng tiền (1 tháng/lần, 3 tháng/lần)
  contractDocumentUrl?: string;
  status: ContractStatus;
  createdAt: string;
  updatedAt: string;
}

export interface MonthlyInvoice {
  id: string;
  invoiceNumber: string;
  contractId: string;
  roomId: string;
  month: number;
  year: number;
  roomFee: number;
  oldElectricityNum: number;
  newElectricityNum: number;
  electricityCost: number;
  oldWaterNum: number;
  newWaterNum: number;
  waterCost: number;
  serviceFees: { name: string; amount: number }[];
  totalAmount: number;
  paymentQrCodeUrl?: string;
  status: InvoiceStatus;
  dueDate: string;
  paidAt?: string;
  createdAt: string;
}

export interface IndustrialZone {
  id: string;
  name: string;
  code: string;
  province: string;
  district: string;
  location: GeoLocation;
  radiusKm: number;
  activeFactoriesCount?: number;
  estimatedWorkers?: number;
}

export interface WorkforceHousingRequest {
  id: string;
  enterpriseId: string;
  industrialZoneId: string;
  requiredBeds: number;
  budgetPerPersonMonthly: number;
  targetMoveInDate: string;
  genderPreference?: 'MALE' | 'FEMALE' | 'ANY';
  status: WorkforceRequestStatus;
  allocatedBedsCount: number;
  note?: string;
  createdAt: string;
}

export interface JobHousingPackage {
  id: string;
  enterpriseId: string;
  industrialZoneId: string;
  jobTitle: string;
  salaryMin: number;
  salaryMax: number;
  vacanciesCount: number;
  housingSupportPolicy: string; // "Bao ở 100% tại KTX", "Hỗ trợ 1tr tiền trọ/tháng"
  status: 'OPEN' | 'CLOSED';
  createdAt: string;
}
