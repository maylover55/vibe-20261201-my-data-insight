import { create } from 'zustand';
import type {
  ChartConfig,
  ChartSuggestion,
  Column,
  ColumnType,
  CSVRow,
  DashboardTab,
  DataState,
} from '../types';

// 초기 상태 정의 (초기화 시 재사용)
const initialState = {
  file: null as File | null,
  fileName: '',
  fileSize: 0,
  rawData: [] as CSVRow[],
  columns: [] as Column[],
  columnTypes: {} as Record<string, ColumnType>,
  visibleColumns: [] as string[],
  summary: '',
  summaryError: null as string | null,
  chatHistory: [],
  charts: [] as ChartConfig[],
  isAnalyzing: false,
  activeTab: 'table' as DashboardTab,
  apiKeyOverride: '',
};

// 애플리케이션 전역 데이터 스토어
export const useDataStore = create<DataState>((set) => ({
  ...initialState,

  // 업로드된 CSV 파일과 파싱 결과 저장
  setFileData: (file, fileName, data, columns, fileSize) => {
    const columnTypes: Record<string, ColumnType> = {};
    const visibleColumns: string[] = [];

    columns.forEach((col) => {
      columnTypes[col.name] = col.type;
      visibleColumns.push(col.name);
    });

    set({
      file,
      fileName,
      fileSize: fileSize ?? file?.size ?? 0,
      rawData: data,
      columns,
      columnTypes,
      visibleColumns,
      summary: '',
      summaryError: null,
      chatHistory: [],
      charts: [],
      isAnalyzing: false,
      activeTab: 'table',
    });
  },

  // GPT 분석 요약 텍스트 저장
  setSummary: (text) => set({ summary: text, summaryError: null }),

  // GPT 분석 오류 메시지 저장
  setSummaryError: (error) => set({ summaryError: error }),

  // 로딩 상태 변경
  setIsAnalyzing: (isAnalyzing) => set({ isAnalyzing }),

  // 질문/답변 채팅 메시지 추가
  addChatMessage: (role, content, chartSuggestion?: ChartSuggestion) =>
    set((state) => ({
      chatHistory: [
        ...state.chatHistory,
        {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          role,
          content,
          timestamp: new Date(),
          chartSuggestion,
        },
      ],
    })),

  // 채팅 내역 초기화
  clearChatHistory: () => set({ chatHistory: [] }),

  // 생성된 차트 추가
  addChart: (chartConfig) =>
    set((state) => ({
      charts: [chartConfig, ...state.charts],
    })),

  // 특정 차트 삭제
  removeChart: (id) =>
    set((state) => ({
      charts: state.charts.filter((chart) => chart.id !== id),
    })),

  // 사이드바에서 컬럼 표시 여부 토글
  toggleColumnVisibility: (columnName) =>
    set((state) => {
      const exists = state.visibleColumns.includes(columnName);
      if (exists && state.visibleColumns.length === 1) {
        // 최소 1개 컬럼은 항상 보이도록 유지
        return state;
      }
      return {
        visibleColumns: exists
          ? state.visibleColumns.filter((name) => name !== columnName)
          : [...state.visibleColumns, columnName],
      };
    }),

  // 표시 컬럼 일괄 설정
  setVisibleColumns: (columns) => set({ visibleColumns: columns }),

  // 대시보드 활성 탭 변경
  setActiveTab: (tab) => set({ activeTab: tab }),

  // 세션 내 임시 API 키 설정
  setApiKeyOverride: (apiKey) => set({ apiKeyOverride: apiKey.trim() }),

  // 전체 스토어 초기화 (임시 API 키는 유지)
  reset: () =>
    set((state) => ({
      ...initialState,
      apiKeyOverride: state.apiKeyOverride,
    })),
}));
