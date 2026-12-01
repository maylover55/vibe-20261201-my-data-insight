// CSV 한 행의 셀 값 타입
export type CSVCellValue = string | number | null;

// 파싱된 CSV 데이터 행 타입
export type CSVRow = Record<string, CSVCellValue>;

// 자동 감지되는 컬럼 데이터 타입
export type ColumnType = 'number' | 'string' | 'date';

// 컬럼 메타데이터 타입
export interface Column {
  name: string;
  type: ColumnType;
  missingCount: number;
}

// 지원하는 차트 유형
export type ChartType = 'bar' | 'line' | 'pie' | 'scatter';

// 차트 집계 방식
export type AggregationType = 'sum' | 'avg' | 'count';

// 생성된 차트 설정 타입
export interface ChartConfig {
  id: string;
  title: string;
  type: ChartType;
  xAxis: string;
  yAxis: string;
  aggregation: AggregationType;
  data: Record<string, string | number>[];
}

// Q&A 응답에 포함될 수 있는 차트 추천 정보
export interface ChartSuggestion {
  type: ChartType;
  xAxis: string;
  yAxis: string;
  reason?: string;
}

// 채팅 메시지 타입
export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  chartSuggestion?: ChartSuggestion;
}

// 숫자형 컬럼 통계 타입
export interface NumericStats {
  kind: 'number';
  count: number;
  missing: number;
  mean: number;
  median: number;
  min: number;
  max: number;
  std: number;
  sum: number;
}

// 텍스트/날짜형 컬럼 통계 타입
export interface CategoricalStats {
  kind: 'categorical';
  count: number;
  missing: number;
  unique: number;
  mode: string;
  modeCount: number;
}

// 통합 컬럼 통계 타입
export type ColumnStats = NumericStats | CategoricalStats;

// 대시보드 탭 타입
export type DashboardTab = 'table' | 'summary' | 'chart' | 'chat';

// Zustand 전역 상태 타입
export interface DataState {
  file: File | null;
  fileName: string;
  fileSize: number;
  rawData: CSVRow[];
  columns: Column[];
  columnTypes: Record<string, ColumnType>;
  visibleColumns: string[];
  summary: string;
  summaryError: string | null;
  chatHistory: ChatMessage[];
  charts: ChartConfig[];
  isAnalyzing: boolean;
  activeTab: DashboardTab;
  apiKeyOverride: string;

  // 상태 변경 액션
  setFileData: (
    file: File | null,
    fileName: string,
    data: CSVRow[],
    columns: Column[],
    fileSize?: number
  ) => void;
  setSummary: (text: string) => void;
  setSummaryError: (error: string | null) => void;
  setIsAnalyzing: (isAnalyzing: boolean) => void;
  addChatMessage: (
    role: 'user' | 'assistant',
    content: string,
    chartSuggestion?: ChartSuggestion
  ) => void;
  clearChatHistory: () => void;
  addChart: (chartConfig: ChartConfig) => void;
  removeChart: (id: string) => void;
  toggleColumnVisibility: (columnName: string) => void;
  setVisibleColumns: (columns: string[]) => void;
  setActiveTab: (tab: DashboardTab) => void;
  setApiKeyOverride: (apiKey: string) => void;
  reset: () => void;
}
