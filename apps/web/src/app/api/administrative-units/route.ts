import { NextResponse } from 'next/server';
import fs from 'node:fs';
import path from 'node:path';
import {
  findProvince,
  VIETNAM_PROVINCES,
  type WardOption,
} from '@/features/rentals/data/administrative-units';

interface RawCatalog {
  version: string;
  provinces: { code: string; name: string; latitude?: number; longitude?: number }[];
  wards: {
    code: string;
    name: string;
    provinceCode: string;
    latitude?: number;
    longitude?: number;
  }[];
}

let cachedCatalog: RawCatalog | null = null;

function loadCatalog(): RawCatalog {
  if (cachedCatalog) return cachedCatalog;
  try {
    const filePath = path.join(process.cwd(), 'src/assets/vietnam-administrative-units.json');
    if (fs.existsSync(filePath)) {
      const data = JSON.parse(fs.readFileSync(filePath, 'utf8')) as RawCatalog;
      cachedCatalog = data;
      return data;
    }
  } catch {
    // fallback below
  }
  return { version: '1.0', provinces: VIETNAM_PROVINCES, wards: [] };
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const provinceCode = searchParams.get('provinceCode');
  const provinceName = searchParams.get('province');

  const catalog = loadCatalog();

  let targetCode = provinceCode;
  if (!targetCode && provinceName) {
    const prov = findProvince(provinceName);
    if (prov) targetCode = prov.code;
  }

  if (!targetCode) {
    return NextResponse.json({
      success: true,
      data: catalog.provinces.slice().sort((a, b) => a.name.localeCompare(b.name, 'vi')),
    });
  }

  const wards: WardOption[] = catalog.wards
    .filter((w) => w.provinceCode === targetCode)
    .map((w) => ({
      code: w.code,
      name: w.name,
      provinceCode: w.provinceCode,
      latitude: w.latitude,
      longitude: w.longitude,
    }))
    .sort((a, b) => a.name.localeCompare(b.name, 'vi'));

  return NextResponse.json(
    { success: true, data: wards },
    {
      headers: {
        'Cache-Control': 'public, max-age=86400, stale-while-revalidate=604800',
      },
    },
  );
}
