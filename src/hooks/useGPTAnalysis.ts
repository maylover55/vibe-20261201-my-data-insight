import { useCallback, useState } from 'react';
import { useDataStore } from '../store/dataStore';
import type {
  ChartConfig,
  ChartSuggestion,
  ChatMessage,
  Column,
  CSVRow,
} from '../types';
import { calculateStats } from '../utils/statsCalculator';

interface OpenAIErrorResponse {
  error?: {
    message?: string;
    type?: string;
    code?: string;
  };
}

interface OpenAIChatResponse {
  choices?: Array<{
    message?: {
      content?: string;
    };
  }>;
}

const OPENAI_API_URL = 'https://api.openai.com/v1/chat/completions';
const PLACEHOLDER_KEY = 'your_openai_api_key_here';

/**
 * 환경 변수 또는 세션 입력에서 유효한 OpenAI API 키를 조회합니다.
 */
export function useOpenAIKeyStatus() {
  const apiKeyOverride = useDataStore((state) => state.apiKeyOverride);
  const envKey = (import.meta.env.VITE_OPENAI_API_KEY as string | undefined)?.trim() ?? '';
  const activeKey = apiKeyOverride || envKey;
  const isConfigured = Boolean(activeKey && activeKey !== PLACEHOLDER_KEY);

  return {
    activeKey,
    isConfigured,
    hasEnvKey: Boolean(envKey && envKey !== PLACEHOLDER_KEY),
    hasOverrideKey: Boolean(apiKeyOverride),
  };
}

/**
 * OpenAI API 응답에서 사용자 친화적인 한국어 오류 메시지를 추출합니다.
 */
async function parseOpenAIError(response: Response): Promise<string> {
  let detail = '';
  try {
    const errorJson = (await response.json()) as OpenAIErrorResponse;
    detail = errorJson.error?.message ?? '';
  } catch {
    detail = '';
  }

  if (response.status === 401) {
    return 'OpenAI API 키가 올바르지 않습니다. .env.local의 VITE_OPENAI_API_KEY 또는 입력한 키를 확인해주세요.';
  }
  if (response.status === 429) {
    return 'OpenAI API 호출 한도(Rate Limit) 또는 크레딧이 부족합니다. 잠시 후 다시 시도하거나 계정 상태를 확인해주세요.';
  }
  if (response.status >= 500) {
    return 'OpenAI 서버에 일시적인 오류가 발생했습니다. 잠시 후 다시 시도해주세요.';
  }

  return detail
    ? `OpenAI API 오류 (${response.status}): ${detail}`
    : `OpenAI API 요청이 실패했습니다. (HTTP ${response.status})`;
}

/**
 * GPT 답변 텍스트에서 차트 추천 JSON 블록을 분리해 추출합니다.
 */
function extractChartSuggestion(
  rawText: string,
  columns: Column[]
): { cleanText: string; chartSuggestion?: ChartSuggestion } {
  const blockRegex = /```chart-suggestion\s*([\s\S]*?)```/i;
  const match = rawText.match(blockRegex);

  if (!match) {
    return { cleanText: rawText.trim() };
  }

  const cleanText = rawText.replace(blockRegex, '').trim();

  try {
    const parsed = JSON.parse(match[1].trim()) as Partial<ChartSuggestion>;
    const validTypes = ['bar', 'line', 'pie', 'scatter'];
    const columnNames = new Set(columns.map((c) => c.name));

    if (
      parsed.type &&
      validTypes.includes(parsed.type) &&
      parsed.xAxis &&
      columnNames.has(parsed.xAxis) &&
      parsed.yAxis &&
      columnNames.has(parsed.yAxis)
    ) {
      return {
        cleanText,
        chartSuggestion: {
          type: parsed.type,
          xAxis: parsed.xAxis,
          yAxis: parsed.yAxis,
          reason: parsed.reason,
        },
      };
    }
  } catch {
    // JSON 파싱 실패 시 차트 제안만 생략하고 본문 응답은 정상 반환
  }

  return { cleanText };
}

/**
 * OpenAI GPT API를 호출하여 데이터 요약, Q&A, 차트 해석을 수행하는 커스텀 훅입니다.
 */
export function useGPTAnalysis() {
  const setSummary = useDataStore((state) => state.setSummary);
  const setSummaryError = useDataStore((state) => state.setSummaryError);
  const setIsAnalyzing = useDataStore((state) => state.setIsAnalyzing);
  const { activeKey, isConfigured } = useOpenAIKeyStatus();

  const [isAsking, setIsAsking] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const [isInterpreting, setIsInterpreting] = useState(false);

  // 공통 OpenAI Chat Completions 호출 함수
  const callOpenAI = useCallback(
    async (
      messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }>,
      maxTokens = 1000
    ): Promise<string> => {
      if (!isConfigured) {
        throw new Error(
          'OpenAI API 키가 설정되지 않았습니다. 프로젝트 루트의 .env.local 파일에 VITE_OPENAI_API_KEY를 설정하거나 화면 상단에 임시 API 키를 입력해주세요.'
        );
      }

      let response: Response;
      try {
        response = await fetch(OPENAI_API_URL, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${activeKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            model: 'gpt-4o',
            messages,
            max_tokens: maxTokens,
            temperature: 0.3,
          }),
        });
      } catch {
        throw new Error(
          '네트워크 연결에 실패했습니다. 인터넷 연결 상태를 확인해주세요.'
        );
      }

      if (!response.ok) {
        const message = await parseOpenAIError(response);
        throw new Error(message);
      }

      const result = (await response.json()) as OpenAIChatResponse;
      const content = result.choices?.[0]?.message?.content?.trim();

      if (!content) {
        throw new Error('GPT로부터 유효한 응답을 받지 못했습니다.');
      }

      return content;
    },
    [activeKey, isConfigured]
  );

  // 함수 1: CSV 데이터 자동 요약 생성
  const generateSummary = useCallback(
    async (data: CSVRow[], columns: Column[]): Promise<string | null> => {
      if (data.length === 0 || columns.length === 0) {
        setSummaryError('분석할 데이터가 없습니다.');
        return null;
      }

      setIsAnalyzing(true);
      setSummaryError(null);

      try {
        const numericColumns = columns
          .filter((c) => c.type === 'number')
          .map((c) => c.name);

        // 토큰 절약을 위해 처음 5행 샘플과 컬럼별 통계 요약만 전송
        const statsSummary = columns.slice(0, 12).map((col) => {
          const stats = calculateStats(data, col.name, col.type);
          if (stats.kind === 'number') {
            return `- ${col.name} (숫자): 평균=${stats.mean.toFixed(2)}, 중앙값=${stats.median.toFixed(2)}, 최소=${stats.min}, 최대=${stats.max}, 결측=${stats.missing}`;
          }
          return `- ${col.name} (${col.type}): 고유값=${stats.unique}개, 최빈값="${stats.mode}" (${stats.modeCount}회), 결측=${stats.missing}`;
        });

        const prompt = `다음 CSV 데이터를 분석하고 한국어로 명확하게 요약해주세요.

컬럼: ${columns.map((c) => `${c.name}(${c.type})`).join(', ')}

샘플 데이터 (처음 5행):
${JSON.stringify(data.slice(0, 5), null, 2)}

기본 통계:
- 전체 행 수: ${data.length}
- 숫자형 컬럼: ${numericColumns.join(', ') || '없음'}
${statsSummary.join('\n')}

다음 구조의 마크다운 형식으로 작성해주세요:
### 1. 데이터 개요
### 2. 주요 인사이트 및 패턴 (3~5가지)
### 3. 데이터 품질 및 이상치 참고사항
### 4. 추천 시각화 및 후속 분석 방향`;

        const content = await callOpenAI(
          [
            {
              role: 'system',
              content:
                '당신은 데이터 분석 전문가입니다. 주어진 통계와 샘플만을 근거로 사실적이고 이해하기 쉬운 한국어 인사이트를 제공합니다.',
            },
            { role: 'user', content: prompt },
          ],
          1200
        );

        setSummary(content);
        return content;
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : 'AI 요약 생성 중 알 수 없는 오류가 발생했습니다.';
        setSummaryError(message);
        return null;
      } finally {
        setIsAnalyzing(false);
      }
    },
    [callOpenAI, setIsAnalyzing, setSummary, setSummaryError]
  );

  // 함수 2: 데이터 기반 질문 답변 (관련 컬럼 필터링 + 차트 제안 포함)
  const askQuestion = useCallback(
    async (
      question: string,
      data: CSVRow[],
      columns: Column[],
      history: ChatMessage[]
    ): Promise<{ answer: string; chartSuggestion?: ChartSuggestion } | null> => {
      setIsAsking(true);
      setChatError(null);

      try {
        // 질문에 언급된 컬럼을 우선 추출하여 토큰 최적화
        const lowerQ = question.toLowerCase();
        const mentionedCols = columns
          .filter((col) => lowerQ.includes(col.name.toLowerCase()))
          .map((col) => col.name);

        const targetCols =
          mentionedCols.length > 0
            ? mentionedCols
            : columns.slice(0, 8).map((c) => c.name);

        const filteredSample = data.slice(0, 15).map((row) => {
          const picked: Record<string, unknown> = {};
          targetCols.forEach((colName) => {
            picked[colName] = row[colName];
          });
          return picked;
        });

        const statsOverview = columns
          .map((col) => {
            const stats = calculateStats(data, col.name, col.type);
            if (stats.kind === 'number') {
              return `${col.name}(number): sum=${stats.sum.toFixed(2)}, mean=${stats.mean.toFixed(2)}, min=${stats.min}, max=${stats.max}`;
            }
            return `${col.name}(${col.type}): unique=${stats.unique}, top="${stats.mode}"(${stats.modeCount})`;
          })
          .join('\n');

        const recentHistory = history.slice(-6).map((msg) => ({
          role: msg.role,
          content: msg.content,
        }));

        const systemPrompt = `당신은 CSV 데이터 분석 어시스턴트입니다.
전체 행 수: ${data.length}
컬럼 목록: ${columns.map((c) => `${c.name}(${c.type})`).join(', ')}

전체 컬럼 통계 요약:
${statsOverview}

관련 샘플 데이터 (최대 15행):
${JSON.stringify(filteredSample, null, 2)}

답변 규칙:
1. 한국어로 간결하고 정확하게 답변하세요.
2. 제공된 통계 및 샘플 데이터를 기반으로 답하고, 전체 데이터 계산이 불확실할 경우 그 한계를 솔직히 알리세요.
3. 만약 사용자의 질문이 특정 두 컬럼의 비교/추세/분포 시각화로 잘 설명된다면, 답변 맨 마지막에 아래 형식의 블록을 1개만 추가하세요 (yAxis는 반드시 숫자형 컬럼이어야 합니다):
\`\`\`chart-suggestion
{"type":"bar","xAxis":"컬럼명","yAxis":"숫자컬럼명","reason":"추천 이유 한 줄"}
\`\`\``;

        const rawResponse = await callOpenAI(
          [
            { role: 'system', content: systemPrompt },
            ...recentHistory,
            { role: 'user', content: question },
          ],
          900
        );

        const { cleanText, chartSuggestion } = extractChartSuggestion(
          rawResponse,
          columns
        );
        return { answer: cleanText, chartSuggestion };
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : '질문에 답변하는 중 오류가 발생했습니다.';
        setChatError(message);
        return null;
      } finally {
        setIsAsking(false);
      }
    },
    [callOpenAI]
  );

  // 함수 3: 생성된 차트에 대한 AI 해석 생성
  const interpretChart = useCallback(
    async (chart: ChartConfig, totalRows: number): Promise<string | null> => {
      setIsInterpreting(true);
      try {
        const prompt = `다음 차트 설정과 집계 데이터를 보고 핵심 패턴을 한국어 3~4문장으로 해석해주세요:
- 차트 유형: ${chart.type}
- X축: ${chart.xAxis}
- Y축: ${chart.yAxis} (${chart.aggregation})
- 원본 데이터 전체 행 수: ${totalRows}
- 차트 데이터(최대 20개):
${JSON.stringify(chart.data.slice(0, 20), null, 2)}`;

        return await callOpenAI(
          [
            {
              role: 'system',
              content:
                '당신은 데이터 시각화 분석가입니다. 차트 수치를 바탕으로 핵심 추세와 이상치를 명확히 설명합니다.',
            },
            { role: 'user', content: prompt },
          ],
          400
        );
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : '차트 해석 중 오류가 발생했습니다.';
        throw new Error(message);
      } finally {
        setIsInterpreting(false);
      }
    },
    [callOpenAI]
  );

  return {
    generateSummary,
    askQuestion,
    interpretChart,
    isAsking,
    chatError,
    setChatError,
    isInterpreting,
  };
}
