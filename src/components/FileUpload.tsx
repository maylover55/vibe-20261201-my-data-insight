import {
  AlertCircle,
  FileSpreadsheet,
  Loader2,
  Sparkles,
  UploadCloud,
} from 'lucide-react';
import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCSVParser } from '../hooks/useCSVParser';

/**
 * 드래그 앤 드롭, 파일 선택 및 샘플 CSV 불러오기를 지원하는 파일 업로드 컴포넌트입니다.
 */
export function FileUpload() {
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const { parseCSV, parseCSVFromUrl, isLoading, error, clearError } =
    useCSVParser();

  // 파싱 완료 시 대시보드로 이동
  const handleSuccess = () => {
    navigate('/dashboard');
  };

  // 파일 input 변경 핸들러
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (!selectedFile) return;

    clearError();
    parseCSV(selectedFile, handleSuccess);
    // 같은 파일을 다시 선택해도 onChange가 발생하도록 초기화
    e.target.value = '';
  };

  // 드래그 오버 핸들러
  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isDragging) setIsDragging(true);
  };

  // 드래그 이탈 핸들러
  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  // 파일 드롭 핸들러
  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    const droppedFile = e.dataTransfer.files?.[0];
    if (!droppedFile) return;

    clearError();
    parseCSV(droppedFile, handleSuccess);
  };

  // 기본 제공 샘플 데이터 로드
  const loadSampleData = () => {
    clearError();
    void parseCSVFromUrl('/sample-data.csv', 'sample-data.csv', handleSuccess);
  };

  return (
    <div className="w-full max-w-2xl mx-auto">
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => !isLoading && fileInputRef.current?.click()}
        className={`relative border-2 border-dashed rounded-2xl p-8 sm:p-12 text-center transition-all cursor-pointer select-none ${
          isDragging
            ? 'border-primary bg-blue-50/80 scale-[1.01] shadow-lg'
            : 'border-slate-300 bg-white hover:border-primary/70 hover:bg-slate-50/60 shadow-sm'
        } ${isLoading ? 'pointer-events-none opacity-75' : ''}`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".csv,text/csv"
          onChange={handleFileChange}
          className="hidden"
          aria-label="CSV 파일 선택"
        />

        <div className="flex flex-col items-center gap-4">
          <div
            className={`w-16 h-16 rounded-2xl flex items-center justify-center transition-colors ${
              isDragging
                ? 'bg-primary text-white'
                : 'bg-blue-50 text-primary'
            }`}
          >
            {isLoading ? (
              <Loader2 className="w-8 h-8 animate-spin" />
            ) : (
              <UploadCloud className="w-8 h-8" />
            )}
          </div>

          <div className="space-y-1.5">
            <p className="text-lg font-semibold text-slate-800">
              {isLoading
                ? 'CSV 데이터를 분석 준비 중입니다...'
                : '드래그 앤 드롭 또는 클릭하여 CSV 파일 업로드'}
            </p>
            <p className="text-sm text-slate-500">
              최대 10MB 이하의 UTF-8 CSV 파일을 지원합니다
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              disabled={isLoading}
              onClick={(e) => {
                e.stopPropagation();
                fileInputRef.current?.click();
              }}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-white text-sm font-medium hover:bg-blue-600 transition-colors shadow-sm disabled:opacity-50"
            >
              <FileSpreadsheet className="w-4 h-4" />
              CSV 파일 선택
            </button>

            <button
              type="button"
              disabled={isLoading}
              onClick={(e) => {
                e.stopPropagation();
                loadSampleData();
              }}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-700 text-sm font-medium hover:bg-slate-100 transition-colors disabled:opacity-50"
            >
              <Sparkles className="w-4 h-4 text-accent" />
              샘플 데이터 불러오기
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="mt-4 flex items-start gap-3 p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm"
        >
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
          <div className="flex-1 text-left">
            <p className="font-semibold">파일을 불러올 수 없습니다</p>
            <p className="mt-0.5 text-red-600">{error}</p>
          </div>
        </div>
      )}
    </div>
  );
}
