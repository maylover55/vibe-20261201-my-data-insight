import {
  BarChart3,
  Download,
  Loader2,
  PlusCircle,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useState } from 'react';
import { useChartGenerator } from '../hooks/useChartGenerator';
import { useGPTAnalysis, useOpenAIKeyStatus } from '../hooks/useGPTAnalysis';
import { useDataStore } from '../store/dataStore';
import type { AggregationType, ChartType } from '../types';
import { downloadChartAsPNG } from '../utils/chartMapper';
import { ChartRenderer } from './ChartRenderer';

const CHART_TYPE_OPTIONS: Array<{ value: ChartType; label: string }> = [
  { value: 'bar', label: '막대 그래프' },
  { value: 'line', label: '선 그래프' },
  { value: 'pie', label: '파이 차트' },
  { value: 'scatter', label: '산점도' },
];

const AGGREGATION_OPTIONS: Array<{ value: AggregationType; label: string }> = [
  { value: 'sum', label: '합계 (Sum)' },
  { value: 'avg', label: '평균 (Average)' },
  { value: 'count', label: '빈도 (Count)' },
];

/**
 * 축과 차트 유형을 선택해 Recharts 차트를 생성하고 PNG 저장 및 AI 해석을 제공하는 뷰입니다.
 */
export function ChartView() {
  const rawData = useDataStore((state) => state.rawData);
  const {
    columns,
    numericColumns,
    charts,
    xAxis,
    yAxis,
    chartType,
    aggregation,
    recommendedType,
    previewData,
    setAggregation,
    handleChartTypeChange,
    handleXAxisChange,
    handleYAxisChange,
    createChart,
    removeChart,
  } = useChartGenerator();

  const { interpretChart, isInterpreting } = useGPTAnalysis();
  const { isConfigured } = useOpenAIKeyStatus();

  const [interpretations, setInterpretations] = useState<
    Record<string, string>
  >({});
  const [interpretingId, setInterpretingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const yAxisChoices = numericColumns.length > 0 ? numericColumns : columns;

  const handleDownload = async (elementId: string, title: string) => {
    setActionError(null);
    try {
      const safeName = title.replace(/[^a-zA-Z0-9가-힣_-]/g, '_');
      await downloadChartAsPNG(elementId, `${safeName}.png`);
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : '차트를 이미지로 저장하지 못했습니다.'
      );
    }
  };

  const handleInterpret = async (chartId: string) => {
    const target = charts.find((c) => c.id === chartId);
    if (!target) return;

    setActionError(null);
    setInterpretingId(chartId);
    try {
      const result = await interpretChart(target, rawData.length);
      if (result) {
        setInterpretations((prev) => ({ ...prev, [chartId]: result }));
      }
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : 'AI 차트 해석 생성 중 오류가 발생했습니다.'
      );
    } finally {
      setInterpretingId(null);
    }
  };

  const recommendedLabel =
    CHART_TYPE_OPTIONS.find((opt) => opt.value === recommendedType)?.label ??
    '막대 그래프';

  return (
    <div className="flex flex-col lg:flex-row gap-6">
      {/* 좌측 차트 설정 사이드바 */}
      <aside className="w-full lg:w-72 shrink-0 bg-white border border-slate-200 rounded-2xl p-5 shadow-sm h-fit space-y-4">
        <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
          <BarChart3 className="w-4 h-4 text-primary" />
          <h3 className="text-sm font-bold text-slate-900">차트 설정</h3>
        </div>

        <div className="space-y-3">
          <div>
            <div className="flex items-center justify-between mb-1">
              <label
                htmlFor="chart-type-select"
                className="text-xs font-semibold text-slate-700"
              >
                차트 유형
              </label>
              <span className="text-[11px] font-medium text-primary bg-blue-50 px-2 py-0.5 rounded-full">
                추천: {recommendedLabel}
              </span>
            </div>
            <select
              id="chart-type-select"
              value={chartType}
              onChange={(e) =>
                handleChartTypeChange(e.target.value as ChartType)
              }
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
            >
              {CHART_TYPE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="x-axis-select"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              X축 (기준 컬럼)
            </label>
            <select
              id="x-axis-select"
              value={xAxis}
              onChange={(e) => handleXAxisChange(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
            >
              {columns.map((col) => (
                <option key={col.name} value={col.name}>
                  {col.name} ({col.type})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="y-axis-select"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Y축 (숫자 컬럼)
            </label>
            <select
              id="y-axis-select"
              value={yAxis}
              onChange={(e) => handleYAxisChange(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
            >
              {yAxisChoices.map((col) => (
                <option key={col.name} value={col.name}>
                  {col.name} ({col.type})
                </option>
              ))}
            </select>
          </div>

          {chartType !== 'scatter' && (
            <div>
              <label
                htmlFor="agg-select"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                집계 방식
              </label>
              <select
                id="agg-select"
                value={aggregation}
                onChange={(e) =>
                  setAggregation(e.target.value as AggregationType)
                }
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
              >
                {AGGREGATION_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => createChart()}
          disabled={!xAxis || !yAxis || previewData.length === 0}
          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-white text-sm font-semibold hover:bg-blue-600 transition-colors shadow-sm disabled:opacity-50"
        >
          <PlusCircle className="w-4 h-4" />
          차트 생성 및 저장
        </button>
      </aside>

      {/* 우측 실시간 미리보기 + 저장된 차트 목록 */}
      <div className="flex-1 min-w-0 space-y-6">
        {actionError && (
          <div
            role="alert"
            className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm"
          >
            {actionError}
          </div>
        )}

        {/* 실시간 미리보기 카드 */}
        <section className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <span className="inline-block text-[11px] font-semibold text-primary bg-blue-50 px-2 py-0.5 rounded-full mb-1">
                실시간 미리보기
              </span>
              <h3 className="text-base font-bold text-slate-900">
                {xAxis}별 {yAxis}
              </h3>
            </div>

            <button
              type="button"
              onClick={() =>
                void handleDownload('chart-preview-box', `${xAxis}-${yAxis}`)
              }
              disabled={previewData.length === 0}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors disabled:opacity-40"
            >
              <Download className="w-3.5 h-3.5" />
              PNG 저장
            </button>
          </div>

          <div id="chart-preview-box" className="bg-white p-2 rounded-xl">
            <ChartRenderer
              type={chartType}
              xAxis={xAxis}
              yAxis={yAxis}
              data={previewData}
            />
          </div>
        </section>

        {/* 저장된 차트 갤러리 */}
        {charts.length > 0 && (
          <section className="space-y-4">
            <h3 className="text-sm font-bold text-slate-700">
              생성된 차트 ({charts.length})
            </h3>

            <div className="grid grid-cols-1 gap-5">
              {charts.map((chart) => {
                const elementId = `saved-chart-${chart.id}`;
                const interpretation = interpretations[chart.id];
                const isLoadingThis =
                  isInterpreting && interpretingId === chart.id;

                return (
                  <div
                    key={chart.id}
                    className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                      <div>
                        <h4 className="text-base font-bold text-slate-900">
                          {chart.title}
                        </h4>
                        <p className="text-xs text-slate-500">
                          X: {chart.xAxis} · Y: {chart.yAxis} (
                          {chart.aggregation})
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => void handleInterpret(chart.id)}
                          disabled={!isConfigured || isLoadingThis}
                          title={
                            isConfigured
                              ? 'GPT로 차트 패턴 해석'
                              : 'OpenAI API 키 설정 필요'
                          }
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50 text-amber-800 border border-amber-200 text-xs font-medium hover:bg-amber-100 transition-colors disabled:opacity-40"
                        >
                          {isLoadingThis ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Sparkles className="w-3.5 h-3.5 text-accent" />
                          )}
                          AI 해석
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            void handleDownload(elementId, chart.title)
                          }
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors"
                        >
                          <Download className="w-3.5 h-3.5" />
                          PNG
                        </button>

                        <button
                          type="button"
                          onClick={() => removeChart(chart.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-red-200 text-xs font-medium text-red-600 hover:bg-red-50 transition-colors"
                          aria-label="차트 삭제"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div id={elementId} className="bg-white p-2 rounded-xl">
                      <ChartRenderer
                        type={chart.type}
                        xAxis={chart.xAxis}
                        yAxis={chart.yAxis}
                        data={chart.data}
                        height={320}
                      />
                    </div>

                    {interpretation && (
                      <div className="mt-4 p-3.5 rounded-xl bg-blue-50/70 border border-blue-100 text-xs sm:text-sm text-slate-700 leading-relaxed">
                        <span className="font-semibold text-primary mr-1.5">
                          AI 차트 해석:
                        </span>
                        {interpretation}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
