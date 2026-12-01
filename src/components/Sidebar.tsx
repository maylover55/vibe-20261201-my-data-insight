import { Calendar, CheckSquare, Hash, Type } from 'lucide-react';
import { useDataStore } from '../store/dataStore';
import type { ColumnType } from '../types';

interface SidebarProps {
  selectedStatsColumn: string | null;
  onSelectStatsColumn: (columnName: string) => void;
}

const TYPE_META: Record<
  ColumnType,
  { label: string; badgeClass: string; icon: typeof Hash }
> = {
  number: {
    label: '숫자',
    badgeClass: 'bg-blue-50 text-blue-700 border-blue-200',
    icon: Hash,
  },
  date: {
    label: '날짜',
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
    icon: Calendar,
  },
  string: {
    label: '텍스트',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    icon: Type,
  },
};

/**
 * 테이블에서 표시할 컬럼을 선택하고 각 컬럼의 타입/결측치 정보를 확인하는 사이드바입니다.
 */
export function Sidebar({
  selectedStatsColumn,
  onSelectStatsColumn,
}: SidebarProps) {
  const columns = useDataStore((state) => state.columns);
  const visibleColumns = useDataStore((state) => state.visibleColumns);
  const toggleColumnVisibility = useDataStore(
    (state) => state.toggleColumnVisibility
  );
  const setVisibleColumns = useDataStore((state) => state.setVisibleColumns);

  const allSelected = visibleColumns.length === columns.length;

  const handleToggleAll = () => {
    if (allSelected) {
      // 최소 1개 컬럼 유지
      if (columns[0]) {
        setVisibleColumns([columns[0].name]);
      }
      return;
    }
    setVisibleColumns(columns.map((c) => c.name));
  };

  return (
    <aside className="w-full lg:w-64 shrink-0 bg-white border border-slate-200 rounded-xl p-4 shadow-sm h-fit">
      <div className="flex items-center justify-between pb-3 border-b border-slate-100">
        <div className="flex items-center gap-2">
          <CheckSquare className="w-4 h-4 text-primary" />
          <h3 className="text-sm font-semibold text-slate-800">
            컬럼 선택 ({visibleColumns.length}/{columns.length})
          </h3>
        </div>
        <button
          type="button"
          onClick={handleToggleAll}
          className="text-xs font-medium text-primary hover:underline"
        >
          {allSelected ? '최소 선택' : '전체 선택'}
        </button>
      </div>

      <p className="mt-2.5 text-[11px] text-slate-400">
        체크박스로 열을 표시/숨김하고, 열 이름을 눌러 통계를 확인하세요.
      </p>

      <ul className="mt-3 space-y-1.5 max-h-[380px] overflow-y-auto pr-1">
        {columns.map((col) => {
          const isChecked = visibleColumns.includes(col.name);
          const isSelected = selectedStatsColumn === col.name;
          const meta = TYPE_META[col.type];
          const IconComponent = meta.icon;

          return (
            <li
              key={col.name}
              className={`flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg border transition-colors ${
                isSelected
                  ? 'border-primary/50 bg-blue-50/50'
                  : 'border-transparent hover:bg-slate-50'
              }`}
            >
              <label className="flex items-center gap-2 min-w-0 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isChecked}
                  onChange={() => toggleColumnVisibility(col.name)}
                  className="w-4 h-4 rounded border-slate-300 text-primary focus:ring-primary cursor-pointer shrink-0"
                />
              </label>

              <button
                type="button"
                onClick={() => onSelectStatsColumn(col.name)}
                className="flex-1 min-w-0 text-left flex items-center justify-between gap-2"
                title={`${col.name} (${meta.label})`}
              >
                <span className="text-xs font-medium text-slate-700 truncate">
                  {col.name}
                </span>
                <span
                  className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded border text-[10px] font-medium shrink-0 ${meta.badgeClass}`}
                >
                  <IconComponent className="w-2.5 h-2.5" />
                  {meta.label}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </aside>
  );
}
