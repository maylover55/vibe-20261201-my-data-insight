import html2canvas from 'html2canvas';
import _ from 'lodash';
import type {
  AggregationType,
  ChartType,
  ColumnType,
  CSVRow,
} from '../types';
import { parseNumericValue } from './csvHelper';

// 차트 시리즈에 사용할 일관된 컬러 팔레트
export const CHART_COLORS = [
  '#3B82F6',
  '#10B981',
  '#F59E0B',
  '#8B5CF6',
  '#EC4899',
  '#06B6D4',
  '#F97316',
  '#6366F1',
];

/**
 * X축과 Y축 컬럼 타입 조합에 따라 최적의 차트 유형을 추천합니다.
 */
export function suggestChartType(
  xType: ColumnType,
  yType: ColumnType
): ChartType {
  if (xType === 'date' && yType === 'number') return 'line';
  if (xType === 'string' && yType === 'number') return 'bar';
  if (xType === 'number' && yType === 'number') return 'scatter';
  return 'bar';
}

/**
 * 선택한 X축, Y축, 차트 유형 및 집계 방식에 맞게 Recharts용 데이터를 가공합니다.
 */
export function prepareChartData(
  rawData: CSVRow[],
  xAxis: string,
  yAxis: string,
  chartType: ChartType,
  aggregation: AggregationType = 'sum'
): Record<string, string | number>[] {
  if (!xAxis || !yAxis || rawData.length === 0) {
    return [];
  }

  // 산점도는 집계 없이 개별 데이터 포인트를 매핑
  if (chartType === 'scatter') {
    return rawData
      .map((row) => {
        const xVal = parseNumericValue(row[xAxis]);
        const yVal = parseNumericValue(row[yAxis]);
        if (xVal === null || yVal === null) return null;
        return {
          [xAxis]: xVal,
          [yAxis]: yVal,
        };
      })
      .filter((item): item is Record<string, number> => item !== null)
      .slice(0, 300);
  }

  // 막대/선/파이 차트는 동일한 X축 레이블을 그룹화해 집계
  const grouped = _.groupBy(rawData, (row) => {
    const val = row[xAxis];
    return val === null || val === undefined || val === '' ? '미분류' : String(val);
  });

  const aggregated = Object.entries(grouped).map(([label, rows]) => {
    const numericYValues = rows
      .map((r) => parseNumericValue(r[yAxis]))
      .filter((n): n is number => n !== null);

    let yValue = 0;
    if (aggregation === 'count') {
      yValue = rows.length;
    } else if (numericYValues.length > 0) {
      yValue =
        aggregation === 'avg'
          ? Number(_.mean(numericYValues).toFixed(2))
          : Number(_.sum(numericYValues).toFixed(2));
    }

    return {
      [xAxis]: label,
      [yAxis]: yValue,
    };
  });

  // 파이 차트는 가독성을 위해 상위 8개 항목만 표시하고 나머지는 '기타'로 병합
  if (chartType === 'pie' && aggregated.length > 8) {
    const sorted = _.sortBy(aggregated, (item) => Number(item[yAxis])).reverse();
    const topItems = sorted.slice(0, 8);
    const othersSum = _.sumBy(sorted.slice(8), (item) => Number(item[yAxis]));
    return [
      ...topItems,
      {
        [xAxis]: '기타',
        [yAxis]: Number(othersSum.toFixed(2)),
      },
    ];
  }

  // 항목이 너무 많은 경우 최대 40개까지 제한하여 UI 성능 유지
  return aggregated.slice(0, 40);
}

/**
 * 지정된 DOM 영역의 차트를 PNG 이미지로 캡처하여 다운로드합니다.
 */
export async function downloadChartAsPNG(
  elementId: string,
  fileName = 'chart.png'
): Promise<void> {
  const element = document.getElementById(elementId);
  if (!element) {
    throw new Error('다운로드할 차트 요소를 찾을 수 없습니다.');
  }

  const canvas = await html2canvas(element, {
    backgroundColor: '#ffffff',
    scale: 2,
    logging: false,
  });

  const link = document.createElement('a');
  link.download = fileName;
  link.href = canvas.toDataURL('image/png');
  link.click();
}
