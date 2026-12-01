import {
  AlertCircle,
  Download,
  Lightbulb,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import { useEffect, useRef } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  useGPTAnalysis,
  useOpenAIKeyStatus,
} from '../hooks/useGPTAnalysis';
import { useDataStore } from '../store/dataStore';
import { downloadMarkdownReport } from '../utils/csvHelper';
import { ApiKeyBanner } from './ApiKeyBanner';

/**
 * 업로드된 CSV 데이터를 GPT API로 자동 요약하고 마크다운 리포트로 표시/다운로드하는 컴포넌트입니다.
 */
export function DataSummary() {
  const fileName = useDataStore((state) => state.fileName);
  const rawData = useDataStore((state) => state.rawData);
  const columns = useDataStore((state) => state.columns);
  const summary = useDataStore((state) => state.summary);
  const summaryError = useDataStore((state) => state.summaryError);
  const isAnalyzing = useDataStore((state) => state.isAnalyzing);

  const { generateSummary } = useGPTAnalysis();
  const { isConfigured } = useOpenAIKeyStatus();

  // 마운트 시 자동 분석 중복 호출 방지용 Ref
  const hasAttemptedAutoRunRef = useRef(false);

  useEffect(() => {
    if (
      !summary &&
      !summaryError &&
      !isAnalyzing &&
      isConfigured &&
      rawData.length > 0 &&
      !hasAttemptedAutoRunRef.current
    ) {
      hasAttemptedAutoRunRef.current = true;
      void generateSummary(rawData, columns);
    }
  }, [
    summary,
    summaryError,
    isAnalyzing,
    isConfigured,
    rawData,
    columns,
    generateSummary,
  ]);

  // 파일이 변경되면 자동 실행 플래그 초기화
  useEffect(() => {
    hasAttemptedAutoRunRef.current = false;
  }, [fileName, rawData]);

  const handleRegenerate = () => {
    void generateSummary(rawData, columns);
  };

  const handleDownloadReport = () => {
    downloadMarkdownReport(fileName, summary, columns, rawData.length);
  };

  return (
    <div className="space-y-4">
      <ApiKeyBanner />

      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-blue-50 text-primary flex items-center justify-center">
              <Lightbulb className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                AI 데이터 분석 결과
              </h2>
              <p className="text-xs text-slate-500">
                상위 샘플과 기초 통계를 기반으로 GPT-4o가 핵심 인사이트를
                도출합니다
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleRegenerate}
              disabled={isAnalyzing || rawData.length === 0}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs sm:text-sm font-medium hover:bg-slate-50 transition-colors disabled:opacity-50"
            >
              <RefreshCw
                className={`w-4 h-4 ${isAnalyzing ? 'animate-spin' : ''}`}
              />
              {summary ? '다시 분석' : 'AI 분석 시작'}
            </button>

            <button
              type="button"
              onClick={handleDownloadReport}
              disabled={!summary || isAnalyzing}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-primary text-white text-xs sm:text-sm font-medium hover:bg-blue-600 transition-colors disabled:opacity-40"
            >
              <Download className="w-4 h-4" />
              리포트 다운로드 (.md)
            </button>
          </div>
        </div>

        {/* 로딩 상태 */}
        {isAnalyzing && (
          <div className="py-16 flex flex-col items-center justify-center gap-3 text-slate-500">
            <Loader2 className="w-9 h-9 text-primary animate-spin" />
            <p className="text-sm font-medium text-slate-700">
              AI가 데이터를 분석하고 있습니다...
            </p>
            <p className="text-xs text-slate-400">
              컬럼 구조와 통계를 바탕으로 인사이트를 작성 중입니다
            </p>
          </div>
        )}

        {/* 오류 상태 */}
        {!isAnalyzing && summaryError && (
          <div
            role="alert"
            className="mt-5 p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 flex items-start gap-3"
          >
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <div className="flex-1 text-sm">
              <p className="font-semibold">AI 분석을 완료하지 못했습니다</p>
              <p className="mt-1 text-red-600">{summaryError}</p>
            </div>
          </div>
        )}

        {/* 요약 결과 */}
        {!isAnalyzing && summary && (
          <article className="mt-6 prose prose-slate prose-sm sm:prose-base max-w-none prose-headings:text-slate-900 prose-a:text-primary">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{summary}</ReactMarkdown>
          </article>
        )}

        {/* 대기 상태 (API 키 미설정 등) */}
        {!isAnalyzing && !summary && !summaryError && (
          <div className="py-14 text-center text-sm text-slate-400">
            API 키를 설정한 뒤{' '}
            <strong className="text-slate-600">AI 분석 시작</strong> 버튼을
            누르면 자동 요약 리포트가 생성됩니다.
          </div>
        )}
      </div>
    </div>
  );
}
