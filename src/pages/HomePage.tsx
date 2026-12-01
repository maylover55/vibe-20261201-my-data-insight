import {
  ArrowRight,
  BarChart3,
  FileSpreadsheet,
  MessageSquare,
  Sparkles,
  Table2,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { FileUpload } from '../components/FileUpload';
import { useDataStore } from '../store/dataStore';

const FEATURES = [
  {
    icon: Table2,
    title: '스마트 테이블 탐색',
    description: '컬럼 타입 자동 감지, 정렬, 검색, 50행 페이지네이션 및 기초 통계를 한눈에 확인하세요.',
    color: 'text-primary bg-blue-50',
  },
  {
    icon: Sparkles,
    title: 'AI 자동 요약 리포트',
    description: 'GPT-4o가 핵심 인사이트와 패턴을 분석하고 마크다운 리포트 다운로드를 지원합니다.',
    color: 'text-secondary bg-emerald-50',
  },
  {
    icon: BarChart3,
    title: '인터랙티브 차트',
    description: '데이터 타입에 맞는 막대·선·파이·산점도 차트를 추천받고 PNG 이미지로 저장하세요.',
    color: 'text-accent bg-amber-50',
  },
  {
    icon: MessageSquare,
    title: '대화형 데이터 Q&A',
    description: '자연어로 데이터에 질문하고, 답변과 함께 추천 차트를 바로 생성할 수 있습니다.',
    color: 'text-indigo-600 bg-indigo-50',
  },
];

/**
 * CSV 파일 업로드를 시작하는 랜딩(홈) 페이지입니다.
 */
export function HomePage() {
  const navigate = useNavigate();
  const rawData = useDataStore((state) => state.rawData);
  const fileName = useDataStore((state) => state.fileName);

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-b from-slate-50 via-white to-slate-50">
      {/* 상단 네비게이션 바 */}
      <header className="border-b border-slate-200/80 bg-white/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-primary text-white flex items-center justify-center shadow-sm">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <span className="text-lg font-bold text-slate-900 tracking-tight">
                MyDataInsight
              </span>
              <span className="ml-2 hidden sm:inline-block text-xs font-medium text-primary bg-blue-50 px-2 py-0.5 rounded-full">
                AI CSV Analyzer
              </span>
            </div>
          </div>

          {rawData.length > 0 && (
            <button
              type="button"
              onClick={() => navigate('/dashboard')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs sm:text-sm font-medium hover:bg-slate-800 transition-colors"
            >
              <span className="truncate max-w-[140px]">{fileName}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </header>

      {/* 메인 히어로 + 업로드 영역 */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-12 sm:py-16 flex flex-col items-center justify-center">
        <div className="text-center max-w-2xl mx-auto mb-10 space-y-4">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 text-primary text-xs font-semibold border border-blue-100">
            <Sparkles className="w-3.5 h-3.5" />
            CSV 업로드부터 AI 인사이트·차트까지 한 번에
          </div>
          <h1 className="text-3xl sm:text-5xl font-extrabold text-slate-900 tracking-tight leading-tight">
            복잡한 CSV 데이터,
            <br />
            <span className="text-primary">AI와 차트</span>로 쉽게 읽으세요
          </h1>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
            CSV 파일을 올리기만 하면 자동 통계 계산, GPT-4o 데이터 요약, 맞춤형
            시각화 차트, 대화형 Q&amp;A까지 즉시 시작할 수 있습니다.
          </p>
        </div>

        <FileUpload />

        {/* 핵심 기능 소개 카드 */}
        <section className="mt-14 w-full grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {FEATURES.map((feature) => {
            const Icon = feature.icon;
            return (
              <div
                key={feature.title}
                className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm hover:shadow-md transition-shadow"
              >
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center mb-3 ${feature.color}`}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <h2 className="text-sm font-bold text-slate-900">
                  {feature.title}
                </h2>
                <p className="mt-1.5 text-xs text-slate-500 leading-relaxed">
                  {feature.description}
                </p>
              </div>
            );
          })}
        </section>
      </main>
    </div>
  );
}
