import { useCallback, useMemo, useState } from 'react';
import { useDataStore } from '../store/dataStore';
import type { AggregationType, ChartConfig, ChartType } from '../types';
import { prepareChartData, suggestChartType } from '../utils/chartMapper';

const CHART_TYPE_LABELS: Record<ChartType, string> = {
  bar: '막대 그래프',
  line: '선 그래프',
  pie: '파이 차트',
  scatter: '산점도',
};

/**
 * 차트 축 선택, 자동 차트 타입 추천, 차트 데이터 생성 및 저장을 담당하는 커스텀 훅입니다.
 */
export function useChartGenerator() {
  const rawData = useDataStore((state) => state.rawData);
  const columns = useDataStore((state) => state.columns);
  const charts = useDataStore((state) => state.charts);
  const addChart = useDataStore((state) => state.addChart);
  const removeChart = useDataStore((state) => state.removeChart);

  const numericColumns = useMemo(
    () => columns.filter((col) => col.type === 'number'),
    [columns]
  );

  // 기본 X축(날짜/텍스트 우선)과 Y축(숫자형 첫 번째 컬럼) 계산
  const defaultXAxis = useMemo(() => {
    const nonNumeric = columns.find((col) => col.type !== 'number');
    return nonNumeric?.name ?? columns[0]?.name ?? '';
  }, [columns]);

  const defaultYAxis = useMemo(() => {
    return numericColumns[0]?.name ?? columns[0]?.name ?? '';
  }, [numericColumns, columns]);

  const [selectedXAxis, setSelectedXAxis] = useState<string | null>(null);
  const [selectedYAxis, setSelectedYAxis] = useState<string | null>(null);
  const [manualChartType, setManualChartType] = useState<ChartType | null>(
    null
  );
  const [aggregation, setAggregation] = useState<AggregationType>('sum');

  // 현재 데이터셋 컬럼에 유효한 축을 파생 상태로 계산
  const xAxis =
    selectedXAxis && columns.some((c) => c.name === selectedXAxis)
      ? selectedXAxis
      : defaultXAxis;

  const yAxis =
    selectedYAxis && columns.some((c) => c.name === selectedYAxis)
      ? selectedYAxis
      : defaultYAxis;

  // 현재 선택된 축 타입에 따른 추천 차트 유형 계산
  const recommendedType = useMemo<ChartType>(() => {
    const xCol = columns.find((c) => c.name === xAxis);
    const yCol = columns.find((c) => c.name === yAxis);
    if (!xCol || !yCol) return 'bar';
    return suggestChartType(xCol.type, yCol.type);
  }, [columns, xAxis, yAxis]);

  const chartType = manualChartType ?? recommendedType;

  // 실시간 미리보기용 차트 데이터 계산
  const previewData = useMemo(() => {
    return prepareChartData(rawData, xAxis, yAxis, chartType, aggregation);
  }, [rawData, xAxis, yAxis, chartType, aggregation]);

  const handleChartTypeChange = useCallback((nextType: ChartType) => {
    setManualChartType(nextType);
  }, []);

  const handleXAxisChange = useCallback((nextX: string) => {
    setSelectedXAxis(nextX);
    setManualChartType(null);
  }, []);

  const handleYAxisChange = useCallback((nextY: string) => {
    setSelectedYAxis(nextY);
    setManualChartType(null);
  }, []);

  // 차트 목록에 새 차트 카드 추가
  const createChart = useCallback(
    (override?: {
      type?: ChartType;
      xAxis?: string;
      yAxis?: string;
      aggregation?: AggregationType;
    }): ChartConfig | null => {
      const targetType = override?.type ?? chartType;
      const targetX = override?.xAxis ?? xAxis;
      const targetY = override?.yAxis ?? yAxis;
      const targetAgg = override?.aggregation ?? aggregation;

      if (!targetX || !targetY || rawData.length === 0) {
        return null;
      }

      const data = prepareChartData(
        rawData,
        targetX,
        targetY,
        targetType,
        targetAgg
      );

      const newChart: ChartConfig = {
        id: `chart-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        title: `${targetX}별 ${targetY} (${CHART_TYPE_LABELS[targetType]})`,
        type: targetType,
        xAxis: targetX,
        yAxis: targetY,
        aggregation: targetAgg,
        data,
      };

      addChart(newChart);
      return newChart;
    },
    [aggregation, addChart, chartType, rawData, xAxis, yAxis]
  );

  return {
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
  };
}
