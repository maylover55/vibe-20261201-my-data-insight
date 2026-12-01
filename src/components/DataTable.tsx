import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  BarChart2,
  ChevronLeft,
  ChevronRight,
  Columns,
  Database,
  Hash,
  Search,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useDataStore } from '../store/dataStore';
import { formatCellValue } from '../utils/csvHelper';
import {
  calculateDatasetOverview,
  calculateStats,
} from '../utils/statsCalculator';
import { Sidebar } from './Sidebar';
import { StatsCard } from './StatsCard';

const ROWS_PER_PAGE = 50;

type SortDirection = 'asc' | 'desc' | null;

interface SortConfig {
  column: string | null;
  direction: SortDirection;
}

/**
 * 파싱된 CSV 데이터를 검색, 정렬, 페이지네이션(50행) 및 컬럼 필터링으로 탐색하는 테이블 컴포넌트입니다.
 */
export function DataTable() {
  const rawData = useDataStore((state) => state.rawData);
  const columns = useDataStore((state) => state.columns);
  const visibleColumns = useDataStore((state) => state.visibleColumns);

  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [sortConfig, setSortConfig] = useState<SortConfig>({
    column: null,
    direction: null,
  });
  const [userStatsColumn, setSelectedStatsColumn] = useState<string | null>(
    null
  );

  // 현재 컬럼 목록에 유효한 통계 대상 컬럼 파생
  const selectedStatsColumn = useMemo(() => {
    if (userStatsColumn && columns.some((c) => c.name === userStatsColumn)) {
      return userStatsColumn;
    }
    return columns[0]?.name ?? null;
  }, [columns, userStatsColumn]);

  // 표시 대상으로 선택된 컬럼 객체 목록
  const displayedColumns = useMemo(
    () => columns.filter((col) => visibleColumns.includes(col.name)),
    [columns, visibleColumns]
  );

  // 데이터셋 전체 요약 통계
  const overview = useMemo(
    () => calculateDatasetOverview(rawData, columns),
    [rawData, columns]
  );

  // 선택된 컬럼의 상세 통계
  const selectedColumnMeta = useMemo(
    () => columns.find((c) => c.name === selectedStatsColumn) ?? null,
    [columns, selectedStatsColumn]
  );

  const columnStats = useMemo(() => {
    if (!selectedColumnMeta || rawData.length === 0) return null;
    return calculateStats(
      rawData,
      selectedColumnMeta.name,
      selectedColumnMeta.type
    );
  }, [rawData, selectedColumnMeta]);

  // 전체 텍스트 검색 필터링
  const filteredData = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return rawData;

    return rawData.filter((row) =>
      displayedColumns.some((col) => {
        const val = row[col.name];
        if (val === null || val === undefined) return false;
        return String(val).toLowerCase().includes(query);
      })
    );
  }, [rawData, searchQuery, displayedColumns]);

  // 컬럼 기준 정렬 (오름차순/내림차순 토글)
  const sortedData = useMemo(() => {
    if (!sortConfig.column || !sortConfig.direction) {
      return filteredData;
    }

    const colName = sortConfig.column;
    const dir = sortConfig.direction === 'asc' ? 1 : -1;

    return [...filteredData].sort((a, b) => {
      const valA = a[colName];
      const valB = b[colName];

      if (valA === null || valA === undefined) return 1;
      if (valB === null || valB === undefined) return -1;

      if (typeof valA === 'number' && typeof valB === 'number') {
        return (valA - valB) * dir;
      }

      return String(valA).localeCompare(String(valB), 'ko-KR') * dir;
    });
  }, [filteredData, sortConfig]);

  // 페이지네이션 계산
  const totalPages = Math.max(1, Math.ceil(sortedData.length / ROWS_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);

  const paginatedRows = useMemo(() => {
    const start = (safePage - 1) * ROWS_PER_PAGE;
    return sortedData.slice(start, start + ROWS_PER_PAGE);
  }, [sortedData, safePage]);

  // 검색어 변경 시 첫 페이지로 이동
  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    setCurrentPage(1);
  };

  // 컬럼 헤더 클릭 시 정렬 토글 (오름차순 -> 내림차순 -> 해제)
  const handleSort = (columnName: string) => {
    setSortConfig((prev) => {
      if (prev.column !== columnName) {
        return { column: columnName, direction: 'asc' };
      }
      if (prev.direction === 'asc') {
        return { column: columnName, direction: 'desc' };
      }
      return { column: null, direction: null };
    });
    setCurrentPage(1);
  };

  return (
    <div className="space-y-6">
      {/* 상단 기본 통계 카드 */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard
          title="전체 행"
          value={overview.totalRows}
          subtitle="로드된 총 레코드"
          icon={<Database className="w-5 h-5" />}
          accentColor="blue"
        />
        <StatsCard
          title="전체 열"
          value={overview.totalColumns}
          subtitle={`표시 중 ${displayedColumns.length}개`}
          icon={<Columns className="w-5 h-5" />}
          accentColor="emerald"
        />
        <StatsCard
          title="숫자형 컬럼"
          value={overview.numericColumnsCount}
          subtitle="차트/통계 분석 가능"
          icon={<Hash className="w-5 h-5" />}
          accentColor="amber"
        />
        <StatsCard
          title="결측 셀"
          value={overview.totalMissing}
          subtitle="빈 값 또는 누락 셀"
          icon={<AlertTriangle className="w-5 h-5" />}
          accentColor="slate"
        />
      </div>

      {/* 본문: 좌측 컬럼 사이드바 + 우측 테이블 */}
      <div className="flex flex-col lg:flex-row gap-5">
        <Sidebar
          selectedStatsColumn={selectedStatsColumn}
          onSelectStatsColumn={setSelectedStatsColumn}
        />

        <div className="flex-1 min-w-0 space-y-4">
          {/* 선택된 컬럼의 상세 통계 배너 */}
          {selectedColumnMeta && columnStats && (
            <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-2">
                  <BarChart2 className="w-4 h-4 text-primary" />
                  <h4 className="text-sm font-semibold text-slate-800">
                    컬럼 상세 통계:{' '}
                    <span className="text-primary">{selectedColumnMeta.name}</span>
                  </h4>
                </div>
                <span className="text-xs text-slate-500">
                  유효 {columnStats.count.toLocaleString('ko-KR')}건 · 결측{' '}
                  {columnStats.missing.toLocaleString('ko-KR')}건
                </span>
              </div>

              {columnStats.kind === 'number' ? (
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
                  <div className="bg-slate-50 rounded-lg p-2.5">
                    <p className="text-slate-500">평균</p>
                    <p className="mt-0.5 font-semibold text-slate-900">
                      {columnStats.mean.toLocaleString('ko-KR', {
                        maximumFractionDigits: 2,
                      })}
                    </p>
                  </div>
                  <div className="bg-slate-50 rounded-lg p-2.5">
                    <p className="text-slate-500">중앙값</p>
                    <p className="mt-0.5 font-semibold text-slate-900">
                      {columnStats.median.toLocaleString('ko-KR', {
                        maximumFractionDigits: 2,
                      })}
                    </p>
                  </div>
                  <div className="bg-slate-50 rounded-lg p-2.5">
                    <p className="text-slate-500">최솟값</p>
                    <p className="mt-0.5 font-semibold text-slate-900">
                      {columnStats.min.toLocaleString('ko-KR')}
                    </p>
                  </div>
                  <div className="bg-slate-50 rounded-lg p-2.5">
                    <p className="text-slate-500">최댓값</p>
                    <p className="mt-0.5 font-semibold text-slate-900">
                      {columnStats.max.toLocaleString('ko-KR')}
                    </p>
                  </div>
                  <div className="bg-slate-50 rounded-lg p-2.5">
                    <p className="text-slate-500">표준편차</p>
                    <p className="mt-0.5 font-semibold text-slate-900">
                      {columnStats.std.toLocaleString('ko-KR', {
                        maximumFractionDigits: 2,
                      })}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                  <div className="bg-slate-50 rounded-lg p-2.5">
                    <p className="text-slate-500">고유값 수</p>
                    <p className="mt-0.5 font-semibold text-slate-900">
                      {columnStats.unique.toLocaleString('ko-KR')}개
                    </p>
                  </div>
                  <div className="bg-slate-50 rounded-lg p-2.5">
                    <p className="text-slate-500">최빈값</p>
                    <p className="mt-0.5 font-semibold text-slate-900 truncate">
                      {columnStats.mode}
                    </p>
                  </div>
                  <div className="bg-slate-50 rounded-lg p-2.5">
                    <p className="text-slate-500">최빈값 빈도</p>
                    <p className="mt-0.5 font-semibold text-slate-900">
                      {columnStats.modeCount.toLocaleString('ko-KR')}회
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 검색 바 + 결과 요약 */}
          <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => handleSearchChange(e.target.value)}
                  placeholder="전체 테이블 텍스트 검색..."
                  className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
                />
              </div>

              <div className="text-xs text-slate-500">
                검색 결과{' '}
                <span className="font-semibold text-slate-800">
                  {sortedData.length.toLocaleString('ko-KR')}
                </span>
                건 / 전체 {rawData.length.toLocaleString('ko-KR')}건
              </div>
            </div>

            {/* 데이터 테이블 */}
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-sm">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="px-3 py-3 text-left text-xs font-semibold text-slate-400 w-12">
                      #
                    </th>
                    {displayedColumns.map((col) => {
                      const isSorted = sortConfig.column === col.name;
                      return (
                        <th
                          key={col.name}
                          onClick={() => handleSort(col.name)}
                          className="px-4 py-3 text-left text-xs font-semibold text-slate-700 cursor-pointer select-none hover:bg-slate-100 transition-colors whitespace-nowrap"
                        >
                          <div className="inline-flex items-center gap-1.5">
                            <span>{col.name}</span>
                            {isSorted && sortConfig.direction === 'asc' ? (
                              <ArrowUp className="w-3.5 h-3.5 text-primary" />
                            ) : isSorted && sortConfig.direction === 'desc' ? (
                              <ArrowDown className="w-3.5 h-3.5 text-primary" />
                            ) : (
                              <ArrowUpDown className="w-3.5 h-3.5 text-slate-300" />
                            )}
                          </div>
                        </th>
                      );
                    })}
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100 bg-white">
                  {paginatedRows.length === 0 ? (
                    <tr>
                      <td
                        colSpan={displayedColumns.length + 1}
                        className="px-4 py-12 text-center text-sm text-slate-400"
                      >
                        조건에 일치하는 데이터가 없습니다.
                      </td>
                    </tr>
                  ) : (
                    paginatedRows.map((row, index) => {
                      const rowNumber = (safePage - 1) * ROWS_PER_PAGE + index + 1;
                      return (
                        <tr
                          key={rowNumber}
                          className="hover:bg-blue-50/30 transition-colors"
                        >
                          <td className="px-3 py-2.5 text-xs text-slate-400 font-mono whitespace-nowrap">
                            {rowNumber}
                          </td>
                          {displayedColumns.map((col) => {
                            const val = row[col.name];
                            const isMissing = val === null || val === undefined;
                            return (
                              <td
                                key={col.name}
                                className={`px-4 py-2.5 whitespace-nowrap ${
                                  col.type === 'number'
                                    ? 'font-mono text-right text-slate-800'
                                    : 'text-slate-700'
                                } ${isMissing ? 'text-slate-300 italic' : ''}`}
                              >
                                {formatCellValue(val)}
                              </td>
                            );
                          })}
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* 페이지네이션 */}
            <div className="px-4 py-3 border-t border-slate-100 bg-slate-50/50 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-600">
              <span>
                페이지 <strong className="text-slate-900">{safePage}</strong> /{' '}
                {totalPages} (페이지당 {ROWS_PER_PAGE}행)
              </span>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40 disabled:pointer-events-none transition-colors"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  이전
                </button>
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() =>
                    setCurrentPage((p) => Math.min(totalPages, p + 1))
                  }
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40 disabled:pointer-events-none transition-colors"
                >
                  다음
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
