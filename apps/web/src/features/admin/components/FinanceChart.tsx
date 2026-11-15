'use client';
import { useEffect, useRef } from 'react';
import type { Chart, ChartConfiguration } from 'chart.js';

const DEFAULT_BEHAVIOR_COLORS = [
  '#0E2140',
  '#1D4ED8',
  '#0284C7',
  '#0D9488',
  '#D97706',
  '#7C3AED',
  '#E11D48',
  '#64748B',
];

export function FinanceChart({
  kind,
  labels,
  values,
  previous,
  valueFormat = 'money',
  unitLabel = 'người',
  secondaryValues,
  secondaryUnitLabel = 'lượt lọc',
  customColors,
  ariaLabel,
}: {
  kind: 'line' | 'doughnut' | 'bar';
  labels: string[];
  values: number[];
  previous?: number[];
  valueFormat?: 'money' | 'count';
  unitLabel?: string;
  secondaryValues?: number[];
  secondaryUnitLabel?: string;
  customColors?: string[];
  ariaLabel?: string;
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
      const baseColors = ['navy', 'info', 'chart-muted', 'gold'].map((name) =>
        palette.getPropertyValue(`--color-${name}`).trim(),
      );
      const colors =
        customColors ?? (valueFormat === 'count' ? DEFAULT_BEHAVIOR_COLORS : baseColors);
      const money = (value: number) => `${Math.round(value).toLocaleString('vi-VN')} đ`;
      const total = values.reduce((sum, v) => sum + v, 0);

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
                    borderColor: baseColors[0],
                    backgroundColor: 'rgba(25,49,88,0.08)',
                    fill: true,
                    tension: 0.32,
                    borderWidth: 2,
                    pointRadius: 0,
                    pointHoverRadius: 4,
                    pointHoverBackgroundColor: baseColors[0],
                  },
                  {
                    label: 'Kỳ trước',
                    data: previous ?? [],
                    borderColor: baseColors[3],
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
                    borderWidth: kind === 'doughnut' ? 2 : 0,
                    borderColor: kind === 'doughnut' ? '#ffffff' : undefined,
                    ...(kind === 'bar' ? { borderRadius: 6, maxBarThickness: 54 } : {}),
                  },
                ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          animation: false,
          ...(kind === 'doughnut'
            ? { cutout: '60%' }
            : {
                scales: {
                  x: {
                    grid: { display: false },
                    border: { color: '#E5E7EB' },
                    ticks: { color: '#667085', font, maxRotation: 0, autoSkip: true },
                  },
                  y: {
                    beginAtZero: true,
                    grid: { color: '#EDF0F4' },
                    border: { display: false },
                    ticks: {
                      color: '#98A2B3',
                      font,
                      precision: 0,
                      callback: (v) => {
                        if (valueFormat === 'count') {
                          return `${Math.round(Number(v))}`;
                        }
                        return Number(v) >= 1000000
                          ? `${(Number(v) / 1000000).toFixed(1).replace('.', ',')} tr`
                          : `${Math.round(Number(v) / 1000)}k`;
                      },
                    },
                  },
                },
              }),
          plugins: {
            legend: {
              display: kind !== 'bar',
              position: 'bottom',
              labels: {
                boxWidth: 9,
                boxHeight: 9,
                usePointStyle: true,
                color: '#475467',
                font: { ...font, size: 11 },
              },
            },
            tooltip: {
              backgroundColor: '#0E2140',
              padding: 10,
              titleFont: { ...font, size: 11 },
              bodyFont: { ...font, size: 12 },
              callbacks: {
                label: (c) => {
                  const val = kind === 'doughnut' ? Number(c.parsed) : (c.parsed.y ?? 0);
                  if (valueFormat === 'count') {
                    const pct =
                      total > 0 ? ((val / total) * 100).toFixed(1).replace('.', ',') : '0,0';
                    const sec = secondaryValues?.[c.dataIndex];
                    const secPart = sec !== undefined ? ` · ${sec} ${secondaryUnitLabel}` : '';
                    return `${c.label}: ${val} ${unitLabel} (${pct}%)${secPart}`;
                  }
                  return `${kind === 'line' ? c.dataset.label : c.label}: ${money(val)}`;
                },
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
  }, [
    kind,
    labels,
    values,
    previous,
    valueFormat,
    unitLabel,
    secondaryValues,
    secondaryUnitLabel,
    customColors,
  ]);
  return (
    <div className="finance-chart">
      <canvas
        ref={ref}
        role="img"
        aria-label={
          ariaLabel ??
          (kind === 'line'
            ? 'Xu hướng doanh số kỳ này và kỳ trước'
            : kind === 'doughnut'
              ? 'Tỷ trọng doanh số các gói dịch vụ'
              : 'Doanh số theo gói')
        }
      >
        {labels.map((label, i) => `${label}: ${values[i]}`).join('; ')}
      </canvas>
    </div>
  );
}
