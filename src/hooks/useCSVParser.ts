import Papa from 'papaparse';
import { useCallback, useState } from 'react';
import { useDataStore } from '../store/dataStore';
import type { Column, CSVRow } from '../types';
import {
  buildColumnsMetadata,
  normalizeCSVRows,
  validateCSVFile,
} from '../utils/csvHelper';

interface UseCSVParserResult {
  parseCSV: (
    file: File,
    onSuccess?: (data: CSVRow[], columns: Column[]) => void
  ) => void;
  parseCSVFromUrl: (
    url: string,
    fileName: string,
    onSuccess?: (data: CSVRow[], columns: Column[]) => void
  ) => Promise<void>;
  isLoading: boolean;
  error: string | null;
  clearError: () => void;
}

/**
 * Papaparse를 이용해 CSV 파일 또는 URL 데이터를 파싱하고
 * 컬럼 타입 자동 감지 및 결측치 계산 후 전역 스토어에 저장하는 커스텀 훅입니다.
 */
export function useCSVParser(): UseCSVParserResult {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const setFileData = useDataStore((state) => state.setFileData);

  const clearError = useCallback(() => setError(null), []);

  // 공통 파싱 완료 처리 로직
  const handleParsedResult = useCallback(
    (
      results: Papa.ParseResult<Record<string, unknown>>,
      file: File | null,
      fileName: string,
      fileSize: number,
      onSuccess?: (data: CSVRow[], columns: Column[]) => void
    ) => {
      try {
        if (results.errors.length > 0 && results.data.length === 0) {
          throw new Error(
            `CSV 파싱 오류: ${results.errors[0]?.message || '파일 형식을 확인해주세요.'}`
          );
        }

        const fields = results.meta.fields ?? [];
        if (fields.length === 0) {
          throw new Error('CSV 파일에서 컬럼 헤더를 찾을 수 없습니다.');
        }

        if (results.data.length === 0) {
          throw new Error('CSV 파일에 분석할 데이터 행이 없습니다.');
        }

        const columns = buildColumnsMetadata(results.data, fields);
        if (columns.length === 0) {
          throw new Error('유효한 컬럼이 존재하지 않습니다.');
        }

        const normalizedData = normalizeCSVRows(results.data, columns);
        setFileData(file, fileName, normalizedData, columns, fileSize);
        onSuccess?.(normalizedData, columns);
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : 'CSV 데이터를 처리하는 중 오류가 발생했습니다.';
        setError(message);
      } finally {
        setIsLoading(false);
      }
    },
    [setFileData]
  );

  // 로컬 CSV 파일 파싱
  const parseCSV = useCallback(
    (
      file: File,
      onSuccess?: (data: CSVRow[], columns: Column[]) => void
    ) => {
      const validationError = validateCSVFile(file);
      if (validationError) {
        setError(validationError);
        return;
      }

      setIsLoading(true);
      setError(null);

      Papa.parse<Record<string, unknown>>(file, {
        header: true,
        skipEmptyLines: 'greedy',
        encoding: 'UTF-8',
        complete: (results) => {
          handleParsedResult(results, file, file.name, file.size, onSuccess);
        },
        error: (err) => {
          setError(`파일 읽기 실패: ${err.message}`);
          setIsLoading(false);
        },
      });
    },
    [handleParsedResult]
  );

  // 샘플 데이터 등 URL 기반 CSV 파싱
  const parseCSVFromUrl = useCallback(
    async (
      url: string,
      fileName: string,
      onSuccess?: (data: CSVRow[], columns: Column[]) => void
    ) => {
      setIsLoading(true);
      setError(null);

      try {
        const response = await fetch(url);
        if (!response.ok) {
          throw new Error(
            `샘플 파일을 불러오지 못했습니다. (HTTP ${response.status})`
          );
        }

        const csvText = await response.text();
        const byteSize = new Blob([csvText]).size;

        Papa.parse<Record<string, unknown>>(csvText, {
          header: true,
          skipEmptyLines: 'greedy',
          complete: (results) => {
            handleParsedResult(results, null, fileName, byteSize, onSuccess);
          },
          error: (err: Error) => {
            setError(`샘플 데이터 파싱 실패: ${err.message}`);
            setIsLoading(false);
          },
        });
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : '샘플 데이터를 불러오는 중 오류가 발생했습니다.';
        setError(message);
        setIsLoading(false);
      }
    },
    [handleParsedResult]
  );

  return {
    parseCSV,
    parseCSVFromUrl,
    isLoading,
    error,
    clearError,
  };
}
