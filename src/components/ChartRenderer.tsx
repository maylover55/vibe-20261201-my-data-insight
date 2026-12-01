import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { ChartType } from '../types';
import { CHART_COLORS } from '../utils/chartMapper';

interface ChartRendererProps {
  type: ChartType;
  xAxis: string;
  yAxis: string;
  data: Record<string, string | number>[];
  height?: number;
}

/**
 * Recharts 숫자를 한국어 천 단위 표기 또는 축약 형태로 포맷팅합니다.
 */
function formatAxisNumber(value: number | string): string {
  const num = typeof value === 'number' ? value : Number(value);
  if (Number.isNaN(num)) return String(value);
  if (Math.abs(num) >= 1_000_000) {
    return `${(num / 1_000_000).toFixed(1)}M`;
  }
  if (Math.abs(num) >= 10_000) {
    return `${(num / 1_000).toFixed(0)}k`;
  }
  return num.toLocaleString('ko-KR');
}

/**
 * 차트 유형(bar, line, pie, scatter)에 맞춰 반응형 Recharts 그래프를 렌더링합니다.
 */
export function ChartRenderer({
  type,
  xAxis,
  yAxis,
  data,
  height = 360,
}: ChartRendererProps) {
  if (data.length === 0) {
    return (
      <div
        style={{ height }}
        className="flex items-center justify-center text-sm text-slate-400 bg-slate-50 rounded-xl border border-dashed border-slate-200"
      >
        선택한 축으로 시각화할 수 있는 데이터가 없습니다.
      </div>
    );
  }

  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        {type === 'bar' ? (
          <BarChart
            data={data}
            margin={{ top: 12, right: 20, left: 8, bottom: 24 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
            <XAxis
              dataKey={xAxis}
              tick={{ fontSize: 12, fill: '#475569' }}
              interval="preserveStartEnd"
            />
            <YAxis
              tick={{ fontSize: 12, fill: '#475569' }}
              tickFormatter={formatAxisNumber}
            />
            <Tooltip
              formatter={(value) =>
                Number(value).toLocaleString('ko-KR')
              }
            />
            <Legend />
            <Bar
              dataKey={yAxis}
              fill="#3B82F6"
              radius={[6, 6, 0, 0]}
              maxBarSize={56}
            />
          </BarChart>
        ) : type === 'line' ? (
          <LineChart
            data={data}
            margin={{ top: 12, right: 20, left: 8, bottom: 24 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
            <XAxis
              dataKey={xAxis}
              tick={{ fontSize: 12, fill: '#475569' }}
              interval="preserveStartEnd"
            />
            <YAxis
              tick={{ fontSize: 12, fill: '#475569' }}
              tickFormatter={formatAxisNumber}
            />
            <Tooltip
              formatter={(value) =>
                Number(value).toLocaleString('ko-KR')
              }
            />
            <Legend />
            <Line
              type="monotone"
              dataKey={yAxis}
              stroke="#3B82F6"
              strokeWidth={2.5}
              dot={{ r: 4, fill: '#3B82F6' }}
              activeDot={{ r: 6 }}
            />
          </LineChart>
        ) : type === 'pie' ? (
          <PieChart>
            <Tooltip
              formatter={(value) =>
                Number(value).toLocaleString('ko-KR')
              }
            />
            <Legend />
            <Pie
              data={data}
              dataKey={yAxis}
              nameKey={xAxis}
              cx="50%"
              cy="50%"
              outerRadius={Math.min(125, height * 0.35)}
              label={({ name, percent }) =>
                `${name ?? ''} (${((percent ?? 0) * 100).toFixed(0)}%)`
              }
            >
              {data.map((_, index) => (
                <Cell
                  key={`cell-${index}`}
                  fill={CHART_COLORS[index % CHART_COLORS.length]}
                />
              ))}
            </Pie>
          </PieChart>
        ) : (
          <ScatterChart margin={{ top: 12, right: 20, left: 8, bottom: 24 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
            <XAxis
              type="number"
              dataKey={xAxis}
              name={xAxis}
              tick={{ fontSize: 12, fill: '#475569' }}
              tickFormatter={formatAxisNumber}
            />
            <YAxis
              type="number"
              dataKey={yAxis}
              name={yAxis}
              tick={{ fontSize: 12, fill: '#475569' }}
              tickFormatter={formatAxisNumber}
            />
            <Tooltip cursor={{ strokeDasharray: '3 3' }} />
            <Legend />
            <Scatter
              name={`${xAxis} vs ${yAxis}`}
              data={data}
              fill="#10B981"
            />
          </ScatterChart>
        )}
      </ResponsiveContainer>
    </div>
  );
}
