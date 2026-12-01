import type { Column, ColumnType, CSVCellValue, CSVRow } from '../types';

// 업로드 가능한 최대 CSV 파일 크기 (10MB)
export const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024;

// 날짜 형식 문자열 판별용 정규식 (YYYY-MM-DD, YYYY/MM/DD, MM/DD/YYYY 등)
const DATE_PATTERN =
  /^(\d{4}[-/.]\d{1,2}[-/.]\d{1,2}(?:[ T]\d{1,2}:\d{2}(?::\d{2})?)?|\d{1,2}[-/.]\d{1,2}[-/.]\d{2,4})$/;

/**
 * 쉼표가 포함된 숫자 문자열 등을 안전하게 숫자로 변환합니다.
 */
export function parseNumericValue(value: unknown): number | null {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : null;
  }
  if (typeof value !== 'string') {
    return null;
  }
  const cleaned = value.trim().replace(/,/g, '');
  if (cleaned === '') {
    return null;
  }
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? parsed : null;
}

/**
 * 값이 유효한 날짜 문자열인지 판별합니다.
 */
function isValidDateString(value: unknown): boolean {
  if (typeof value !== 'string') {
    return false;
  }
  const trimmed = value.trim();
  if (!DATE_PATTERN.test(trimmed)) {
    return false;
  }
  return !Number.isNaN(Date.parse(trimmed));
}

/**
 * 컬럼 샘플 값을 기반으로 데이터 타입(number | date | string)을 자동 감지합니다.
 */
export function detectColumnType(values: unknown[]): ColumnType {
  const sample = values
    .slice(0, 100)
    .filter((v) => v !== null && v !== undefined && String(v).trim() !== '');

  if (sample.length === 0) {
    return 'string';
  }

  if (sample.every((v) => parseNumericValue(v) !== null)) {
    return 'number';
  }

  if (sample.every((v) => isValidDateString(v))) {
    return 'date';
  }

  return 'string';
}

/**
 * 원시 파싱 결과에서 컬럼 메타데이터(타입, 결측치 수)를 생성합니다.
 */
export function buildColumnsMetadata(
  rows: Record<string, unknown>[],
  fieldNames: string[]
): Column[] {
  return fieldNames
    .filter((name) => name.trim() !== '')
    .map((name) => {
      const columnValues = rows.map((row) => row[name]);
      const missingCount = columnValues.filter(
        (v) => v === null || v === undefined || String(v).trim() === ''
      ).length;

      return {
        name,
        type: detectColumnType(columnValues),
        missingCount,
      };
    });
}

/**
 * 감지된 컬럼 타입에 맞게 각 행의 값을 정규화합니다.
 */
export function normalizeCSVRows(
  rows: Record<string, unknown>[],
  columns: Column[]
): CSVRow[] {
  return rows.map((row) => {
    const normalized: CSVRow = {};

    columns.forEach((col) => {
      const rawValue = row[col.name];
      if (
        rawValue === null ||
        rawValue === undefined ||
        String(rawValue).trim() === ''
      ) {
        normalized[col.name] = null;
        return;
      }

      if (col.type === 'number') {
        const num = parseNumericValue(rawValue);
        normalized[col.name] = num !== null ? num : String(rawValue).trim();
        return;
      }

      normalized[col.name] = String(rawValue).trim();
    });

    return normalized;
  });
}

/**
 * 업로드할 CSV 파일의 확장자와 크기를 검증합니다.
 */
export function validateCSVFile(file: File): string | null {
  const isCsvExtension = file.name.toLowerCase().endsWith('.csv');
  const isCsvMime =
    file.type === '' ||
    file.type === 'text/csv' ||
    file.type === 'application/vnd.ms-excel' ||
    file.type === 'text/plain';

  if (!isCsvExtension && !isCsvMime) {
    return 'CSV(.csv) 형식의 파일만 업로드할 수 있습니다.';
  }

  if (file.size === 0) {
    return '비어 있는 파일입니다. 데이터가 포함된 CSV 파일을 선택해주세요.';
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    return '파일 크기가 10MB를 초과합니다. 10MB 이하의 파일을 업로드해주세요.';
  }

  return null;
}

/**
 * 바이트 크기를 읽기 쉬운 문자열(KB, MB)로 변환합니다.
 */
export function formatFileSize(bytes: number): string {
  if (bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

/**
 * 셀 값을 화면 표시용 문자열로 포맷팅합니다.
 */
export function formatCellValue(value: CSVCellValue): string {
  if (value === null || value === undefined) {
    return '-';
  }
  if (typeof value === 'number') {
    return Number.isInteger(value)
      ? value.toLocaleString('ko-KR')
      : value.toLocaleString('ko-KR', { maximumFractionDigits: 2 });
  }
  return value;
}

/**
 * AI 분석 요약과 데이터셋 정보를 마크다운 리포트(.md) 파일로 다운로드합니다.
 */
export function downloadMarkdownReport(
  fileName: string,
  summary: string,
  columns: Column[],
  rowCount: number
): void {
  const timestamp = new Date().toLocaleString('ko-KR');
  const columnLines = columns
    .map(
      (col) =>
        `- **${col.name}** (${col.type}) — 결측치: ${col.missingCount}개`
    )
    .join('\n');

  const content = `# MyDataInsight 데이터 분석 리포트

- **분석 파일**: ${fileName}
- **생성 일시**: ${timestamp}
- **전체 행 수**: ${rowCount.toLocaleString('ko-KR')}행
- **전체 열 수**: ${columns.length}열

## 컬럼 구성
${columnLines}

---

## AI 분석 요약
${summary || '생성된 요약 내용이 없습니다.'}
`;

  const blob = new Blob([content], { type: 'text/markdown;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const baseName = fileName.replace(/\.csv$/i, '') || 'mydatainsight';
  link.href = url;
  link.download = `${baseName}-report.md`;
  link.click();
  URL.revokeObjectURL(url);
}
