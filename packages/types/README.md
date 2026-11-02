# 📦 Dwell Shared Types Package (`@dwell/types`)

Gói thư viện TypeScript dùng chung chứa toàn bộ **Data Models**, **Enums**, **Interfaces**, và **API Contracts** của hệ thống Dwell. Gói này được chia sẻ và tái sử dụng trực tiếp bởi:
- `apps/api` (Backend NestJS)
- `apps/web` (Next.js Web Portal)
- `apps/mobile` (React Native / Expo App)

---

## 📂 Cấu Trúc Gói Thư Viện

```text
packages/types/
├── src/
│   ├── enums.ts      # Toàn bộ Enums: UserRole, RoomStatus, ContractStatus, InvoiceStatus...
│   ├── models.ts     # Interface các thực thể chính: User, Property, Room, RentalContract...
│   ├── api.ts        # Chuẩn payload API: ApiResponse, PaginatedResponse, FilterDTOs...
│   └── index.ts      # Export tập trung toàn bộ types
├── package.json      # "@dwell/types"
└── tsconfig.json
```

---

## 🛠️ Hướng Dẫn Sử Dụng

Import trực tiếp trong bất kỳ workspace nào thuộc monorepo:

```typescript
import { 
  UserRole, 
  RoomStatus, 
  Property, 
  Room, 
  ApiResponse, 
  PaginatedResponse 
} from '@dwell/types';
```

---

## 🔨 Lệnh Build Thư Viện

```bash
# Build TypeScript ra thư mục dist
npm --workspace=@dwell/types run build
```
