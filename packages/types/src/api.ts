import { PropertyType, RoomStatus } from './enums';

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  error?: {
    code: string;
    message: string;
    details?: any;
  };
  meta?: PaginationMeta;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PaginationQuery {
  page?: number;
  limit?: number;
}

export interface RoomSearchParams extends PaginationQuery {
  keyword?: string;
  propertyType?: PropertyType;
  minPrice?: number;
  maxPrice?: number;
  status?: RoomStatus;
  province?: string;
  district?: string;
  
  // Tìm kiếm theo tọa độ bán kính quanh KCN hoặc vị trí hiện tại
  latitude?: number;
  longitude?: number;
  radiusKm?: number; // Ví dụ: 3km, 5km, 10km quanh KCN
  industrialZoneId?: string; // Lọc trực tiếp quanh 1 KCN cụ thể
  
  // Tiện ích
  amenities?: string[];
  sortBy?: 'price_asc' | 'price_desc' | 'distance' | 'newest';
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}
