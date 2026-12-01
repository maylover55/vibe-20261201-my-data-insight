import _ from 'lodash';
import type { Column, ColumnStats, CSVRow } from '../types';

/**
 * 숫자 배열의 중앙값(Median)을 계산합니다.
 */
function calculateMedian(sortedValues: number[]): number {
  const len = sortedValues.length;
  if (len === 0) return 0;
  const mid = Math.floor(len / 2);
  if (len % 2 !== 0) {
    return sortedValues[mid];
  }
  return (sortedValues[mid - 1] + sortedValues[mid]) / 2;
}

/**
 * 숫자 배열의 표준편차(Standard Deviation)를 계산합니다.
 */
function calculateStdDev(values: number[], mean: number): number {
  if (values.length === 0) return 0;
  const variance = _.mean(values.map((v) => Math.pow(v - mean, 2)));
  return Math.sqrt(variance);
}

/**
 * 특정 컬럼의 기초 통계량을 계산합니다.
 * - 숫자형 컬럼: 평균, 중앙값, 최솟값, 최댓값, 표준편차, 합계
 * - 텍스트/날짜형 컬럼: 고유값 개수, 최빈값
 */
export function calculateStats(
  data: CSVRow[],
  columnName: string,
  expectedType?: Column['type']
): ColumnStats {
  const allValues = data.map((row) => row[columnName]);
  const validValues = allValues.filter(
    (v): v is string | number => v !== null && v !== undefined && v !== ''
  );
  const missing = allValues.length - validValues.length;

  const numericValues = validValues
    .map((v) => (typeof v === 'number' ? v : Number(String(v).replace(/,/g, ''))))
    .filter((n) => Number.isFinite(n));

  const isNumeric =
    expectedType === 'number' ||
    (expectedType !== 'date' &&
      expectedType !== 'string' &&
      validValues.length > 0 &&
      numericValues.length === validValues.length);

  if (isNumeric && numericValues.length > 0) {
    const sorted = _.sortBy(numericValues);
    const mean = _.mean(sorted);
    const min = _.min(sorted) ?? 0;
    const max = _.max(sorted) ?? 0;
    const sum = _.sum(sorted);
    const median = calculateMedian(sorted);
    const std = calculateStdDev(sorted, mean);

    return {
      kind: 'number',
      count: numericValues.length,
      missing,
      mean,
      median,
      min,
      max,
      std,
      sum,
    };
  }

  const stringValues = validValues.map((v) => String(v));
  const counts = _.countBy(stringValues);
  const topEntry = _.head(
    _.sortBy(_.entries(counts), ([, count]) => count).reverse()
  );

  return {
    kind: 'categorical',
    count: stringValues.length,
    missing,
    unique: _.uniq(stringValues).length,
    mode: topEntry ? topEntry[0] : '-',
    modeCount: topEntry ? topEntry[1] : 0,
  };
}

/**
 * 데이터셋 전반의 요약 수치(결측치 총합, 숫자형 컬럼 수 등)를 계산합니다.
 */
export function calculateDatasetOverview(data: CSVRow[], columns: Column[]) {
  const totalRows = data.length;
  const totalColumns = columns.length;
  const totalMissing = _.sumBy(columns, (col) => col.missingCount);
  const numericColumnsCount = columns.filter((col) => col.type === 'number').length;

  return {
    totalRows,
    totalColumns,
    totalMissing,
    numericColumnsCount,
  };
}
