import { ImageResponse } from 'next/og';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

const font = readFile(join(process.cwd(), 'src/app/fonts/be-vietnam-pro-semibold.ttf'));

export async function GET() {
  return new ImageResponse(
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        width: '100%',
        height: '100%',
        padding: '64px 76px',
        background: '#14243c',
        color: '#ffffff',
        fontFamily: 'Be Vietnam Pro',
      }}
    >
      <div style={{ display: 'flex', fontSize: 38, color: '#edcf92' }}>Dwell</div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
        <div style={{ fontSize: 62, lineHeight: 1.2 }}>Tìm nơi thuộc về bạn.</div>
        <div style={{ fontSize: 29, color: '#d4deed' }}>Phòng trọ · Studio · Căn hộ cho thuê</div>
      </div>
      <div style={{ fontSize: 25, color: '#edcf92' }}>Thông tin rõ ràng. Chi phí minh bạch.</div>
    </div>,
    {
      width: 1200,
      height: 630,
      fonts: [{ name: 'Be Vietnam Pro', data: await font, weight: 600, style: 'normal' }],
      headers: { 'Cache-Control': 'public, max-age=86400' },
    },
  );
}
