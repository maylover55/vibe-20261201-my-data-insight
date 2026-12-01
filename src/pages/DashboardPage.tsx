import {
  BarChart3,
  FileSpreadsheet,
  Lightbulb,
  MessageSquare,
  RefreshCw,
  Table2,
  Upload,
} from 'lucide-react';
import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChartView } from '../components/ChartView';
import { ChatInterface } from '../components/ChatInterface';
import { DataSummary } from '../components/DataSummary';
import { DataTable } from '../components/DataTable';
import { useDataStore } from '../store/dataStore';
import type { DashboardTab } from '../types';
import { formatFileSize } from '../utils/csvHelper';

const TABS: Array<{
  id: DashboardTab;
  label: string;
  icon: typeof Table2;
}> = [
  { id: 'table', label: '테이블', icon: Table2 },
  { id: 'summary', label: '요약', icon: Lightbulb },
  { id: 'chart', label: '차트', icon: BarChart3 },
  { id: 'chat', label: '질문하기', icon: MessageSquare },
];

/**
 * CSV 데이터 탐색, AI 요약, 차트 생성, 질문 답변 탭을 제공하는 메인 대시보드 페이지입니다.
 */
export function DashboardPage() {
  const navigate = useNavigate();
  const fileName = useDataStore((state) => state.fileName);
  const fileSize = useDataStore((state) => state.fileSize);
  const rawData = useDataStore((state) => state.rawData);
  const columns = useDataStore((state) => state.columns);
  const activeTab = useDataStore((state) => state.activeTab);
  const setActiveTab = useDataStore((state) => state.setActiveTab);
  const reset = useDataStore((state) => state.reset);

  // 업로드된 데이터가 없으면 홈 화면으로 안내
  useEffect(() => {
    if (rawData.length === 0) {
      navigate('/', { replace: true });
    }
  }, [rawData.length, navigate]);

  const handleNewFile = () => {
    reset();
    navigate('/');
  };

  if (rawData.length === 0) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 text-center bg-slate-50">
        <p className="text-sm text-slate-500 mb-4">
          불러온 CSV 데이터가 없습니다. 파일을 먼저 업로드해주세요.
        </p>
        <button
          type="button"
          onClick={() => navigate('/')}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-primary text-white text-sm font-medium"
        >
          <Upload className="w-4 h-4" />
          업로드 화면으로 이동
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      {/* 상단 고정 헤더 */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="w-9 h-9 rounded-xl bg-primary text-white flex items-center justify-center shrink-0 hover:bg-blue-600 transition-colors"
              title="홈으로"
            >
              <FileSpreadsheet className="w-5 h-5" />
            </button>

            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-base sm:text-lg font-bold text-slate-900 truncate">
                  {fileName || '데이터셋'}
                </h1>
                {fileSize > 0 && (
                  <span className="hidden sm:inline-block text-[11px] font-medium text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full shrink-0">
                    {formatFileSize(fileSize)}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500">
                {rawData.length.toLocaleString('ko-KR')}행 · {columns.length}열
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleNewFile}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs sm:text-sm font-medium hover:bg-slate-100 transition-colors shrink-0"
          >
            <RefreshCw className="w-4 h-4" />
            새 파일
          </button>
        </div>

        {/* 탭 네비게이션 */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex items-center gap-1 overflow-x-auto">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 px-4 py-3 text-sm font-semibold border-b-2 transition-colors whitespace-nowrap ${
                  isActive
                    ? 'border-primary text-primary'
                    : 'border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300'
                }`}
              >
                <Icon className="w-4 h-4" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </header>

      {/* 탭 콘텐츠 */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6">
        {activeTab === 'table' && <DataTable key={fileName} />}
        {activeTab === 'summary' && <DataSummary />}
        {activeTab === 'chart' && <ChartView key={fileName} />}
        {activeTab === 'chat' && <ChatInterface />}
      </main>
    </div>
  );
}
