'use client';
import { useEffect, useRef } from 'react';
import type { Chart, ChartConfiguration } from 'chart.js';
export function FinanceChart({
  kind,
  labels,
  values,
  previous,
}: {
  kind: 'line' | 'doughnut' | 'bar';
  labels: string[];
  values: number[];
  previous?: number[];
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let instance: Chart | undefined,
      cancelled = false;
    void import('chart.js/auto').then(async ({ default: Chart }) => {
      await document.fonts.ready;
      if (cancelled || !ref.current) return;
      const font = { family: getComputedStyle(ref.current).fontFamily, size: 10 };
      const palette = getComputedStyle(document.documentElement);
      const colors = ['navy', 'info', 'chart-muted', 'gold'].map((name) =>
        palette.getPropertyValue(`--color-${name}`).trim(),
      );
      const money = (value: number) => `${Math.round(value).toLocaleString('vi-VN')} đ`;
      const config: ChartConfiguration = {
        type: kind,
        data: {
          labels,
          datasets:
            kind === 'line'
              ? [
                  {
                    label: 'Kỳ này',
                    data: values,
                    borderColor: colors[0],
                    backgroundColor: 'rgba(25,49,88,0.08)',
                    fill: true,
                    tension: 0.32,
                    borderWidth: 2,
                    pointRadius: 0,
                    pointHoverRadius: 4,
                    pointHoverBackgroundColor: colors[0],
                  },
                  {
                    label: 'Kỳ trước',
                    data: previous ?? [],
                    borderColor: colors[3],
                    backgroundColor: 'transparent',
                    borderDash: [5, 4],
                    tension: 0.32,
                    borderWidth: 1.6,
                    pointRadius: 0,
                  },
                ]
              : [
                  {
                    data: values,
                    backgroundColor: colors,
                    borderWidth: 0,
                    ...(kind === 'bar' ? { borderRadius: 6, maxBarThickness: 54 } : {}),
                  },
                ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          animation: false,
          ...(kind === 'doughnut'
            ? { cutout: '62%' }
            : {
                scales: {
                  x: {
                    grid: { display: false },
                    border: { color: '#E5E7EB' },
                    ticks: { color: '#98A2B3', font, maxRotation: 0, autoSkip: true },
                  },
                  y: {
                    grid: { color: '#EDF0F4' },
                    border: { display: false },
                    ticks: {
                      color: '#98A2B3',
                      font,
                      callback: (v) =>
                        Number(v) >= 1000000
                          ? `${(Number(v) / 1000000).toFixed(1).replace('.', ',')} tr`
                          : `${Math.round(Number(v) / 1000)}k`,
                    },
                  },
                },
              }),
          plugins: {
            legend: {
              display: kind !== 'bar',
              position: 'bottom',
              labels: {
                boxWidth: 8,
                boxHeight: 8,
                usePointStyle: true,
                color: '#667085',
                font: { ...font, size: 11 },
              },
            },
            tooltip: {
              backgroundColor: '#0E2140',
              padding: 10,
              titleFont: { ...font, size: 11 },
              bodyFont: { ...font, size: 12 },
              callbacks: {
                label: (c) =>
                  `${kind === 'line' ? c.dataset.label : c.label}: ${money(kind === 'doughnut' ? Number(c.parsed) : (c.parsed.y ?? 0))}`,
              },
            },
          },
        },
      };
      instance = new Chart(ref.current, config);
    });
    return () => {
      cancelled = true;
      instance?.destroy();
    };
  }, [kind, labels, values, previous]);
  return (
    <div className="finance-chart">
      <canvas
        ref={ref}
        role="img"
        aria-label={
          kind === 'line'
            ? 'Xu hướng doanh số kỳ này và kỳ trước'
            : kind === 'doughnut'
              ? 'Tỷ trọng doanh số các gói dịch vụ'
              : 'Doanh số theo gói'
        }
      >
        {labels.map((label, i) => `${label}: ${values[i]}`).join('; ')}
      </canvas>
    </div>
  );
}
