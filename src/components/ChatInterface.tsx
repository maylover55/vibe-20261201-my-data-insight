import {
  AlertCircle,
  BarChart3,
  Bot,
  Loader2,
  MessageSquare,
  Send,
  Sparkles,
  Trash2,
  User,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  useGPTAnalysis,
  useOpenAIKeyStatus,
} from '../hooks/useGPTAnalysis';
import { useDataStore } from '../store/dataStore';
import type { ChartSuggestion } from '../types';
import { prepareChartData } from '../utils/chartMapper';
import { ApiKeyBanner } from './ApiKeyBanner';

const SUGGESTED_QUESTIONS = [
  '전체 데이터에서 가장 눈에 띄는 트렌드 3가지를 알려주세요.',
  '주요 수치 컬럼 간의 관계와 이상치를 설명해주세요.',
  '가장 성과가 높은 그룹과 낮은 그룹을 비교하고 차트를 추천해주세요.',
];

const CHART_LABELS = {
  bar: '막대 그래프',
  line: '선 그래프',
  pie: '파이 차트',
  scatter: '산점도',
};

/**
 * 업로드된 CSV 데이터에 대해 GPT와 대화형으로 질문하고 차트 추천을 받는 컴포넌트입니다.
 */
export function ChatInterface() {
  const rawData = useDataStore((state) => state.rawData);
  const columns = useDataStore((state) => state.columns);
  const chatHistory = useDataStore((state) => state.chatHistory);
  const addChatMessage = useDataStore((state) => state.addChatMessage);
  const clearChatHistory = useDataStore((state) => state.clearChatHistory);
  const addChart = useDataStore((state) => state.addChart);
  const setActiveTab = useDataStore((state) => state.setActiveTab);

  const { askQuestion, isAsking, chatError, setChatError } = useGPTAnalysis();
  const { isConfigured } = useOpenAIKeyStatus();

  const [input, setInput] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // 새 메시지가 추가되면 채팅 스크롤을 맨 아래로 이동
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatHistory, isAsking]);

  const sendMessage = async (questionText: string) => {
    const trimmed = questionText.trim();
    if (!trimmed || isAsking) return;

    setChatError(null);
    addChatMessage('user', trimmed);
    setInput('');

    const result = await askQuestion(trimmed, rawData, columns, chatHistory);
    if (result) {
      addChatMessage('assistant', result.answer, result.chartSuggestion);
    }
  };

  const handleSend = () => {
    void sendMessage(input);
  };

  // GPT가 제안한 설정으로 차트를 생성하고 차트 탭으로 이동
  const handleApplyChartSuggestion = (suggestion: ChartSuggestion) => {
    const chartData = prepareChartData(
      rawData,
      suggestion.xAxis,
      suggestion.yAxis,
      suggestion.type,
      'sum'
    );

    addChart({
      id: `chart-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: `${suggestion.xAxis}별 ${suggestion.yAxis} (${CHART_LABELS[suggestion.type]})`,
      type: suggestion.type,
      xAxis: suggestion.xAxis,
      yAxis: suggestion.yAxis,
      aggregation: 'sum',
      data: chartData,
    });

    setActiveTab('chart');
  };

  return (
    <div className="space-y-4">
      <ApiKeyBanner />

      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm flex flex-col h-[600px] sm:h-[640px] overflow-hidden">
        {/* 채팅 상단 헤더 */}
        <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-primary flex items-center justify-center">
              <MessageSquare className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                AI 데이터 Q&amp;A
              </h3>
              <p className="text-xs text-slate-500">
                데이터에 대해 궁금한 점을 자유롭게 질문해보세요
              </p>
            </div>
          </div>

          {chatHistory.length > 0 && (
            <button
              type="button"
              onClick={clearChatHistory}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs text-slate-500 hover:text-red-600 hover:bg-red-50 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              대화 지우기
            </button>
          )}
        </div>

        {/* 메시지 목록 영역 */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 bg-slate-50/40">
          {chatHistory.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center px-4">
              <div className="w-12 h-12 rounded-2xl bg-blue-50 text-primary flex items-center justify-center mb-3">
                <Sparkles className="w-6 h-6" />
              </div>
              <p className="text-sm font-semibold text-slate-800">
                데이터에 대해 무엇이든 물어보세요
              </p>
              <p className="mt-1 text-xs text-slate-500 max-w-md">
                컬럼 이름이나 분석하고 싶은 주제를 입력하면, 통계를 바탕으로
                답변하고 어울리는 차트도 추천해 드립니다.
              </p>

              <div className="mt-5 flex flex-wrap justify-center gap-2 max-w-xl">
                {SUGGESTED_QUESTIONS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    disabled={!isConfigured || isAsking}
                    onClick={() => void sendMessage(q)}
                    className="px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs text-slate-700 hover:border-primary/60 hover:bg-blue-50/40 transition-colors text-left disabled:opacity-50"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            chatHistory.map((msg) => {
              const isUser = msg.role === 'user';
              return (
                <div
                  key={msg.id}
                  className={`flex items-start gap-2.5 ${
                    isUser ? 'flex-row-reverse' : 'flex-row'
                  }`}
                >
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                      isUser
                        ? 'bg-primary text-white'
                        : 'bg-white border border-slate-200 text-primary'
                    }`}
                  >
                    {isUser ? (
                      <User className="w-4 h-4" />
                    ) : (
                      <Bot className="w-4 h-4" />
                    )}
                  </div>

                  <div
                    className={`max-w-[85%] sm:max-w-[75%] space-y-2 ${
                      isUser ? 'items-end text-right' : 'items-start text-left'
                    }`}
                  >
                    <div
                      className={`inline-block rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-sm ${
                        isUser
                          ? 'bg-primary text-white rounded-tr-sm'
                          : 'bg-white border border-slate-200 text-slate-800 rounded-tl-sm'
                      }`}
                    >
                      {isUser ? (
                        <p className="whitespace-pre-wrap">{msg.content}</p>
                      ) : (
                        <div className="prose prose-sm prose-slate max-w-none">
                          <ReactMarkdown remarkPlugins={[remarkGfm]}>
                            {msg.content}
                          </ReactMarkdown>
                        </div>
                      )}
                    </div>

                    {/* 답변 기반 차트 자동 생성 제안 카드 */}
                    {!isUser && msg.chartSuggestion && (
                      <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-200 text-left space-y-2">
                        <div className="flex items-center gap-1.5 text-xs font-semibold text-primary">
                          <BarChart3 className="w-4 h-4" />
                          추천 차트:{' '}
                          {CHART_LABELS[msg.chartSuggestion.type]} (
                          {msg.chartSuggestion.xAxis} ×{' '}
                          {msg.chartSuggestion.yAxis})
                        </div>
                        {msg.chartSuggestion.reason && (
                          <p className="text-xs text-slate-600">
                            {msg.chartSuggestion.reason}
                          </p>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            handleApplyChartSuggestion(msg.chartSuggestion!)
                          }
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary text-white text-xs font-medium hover:bg-blue-600 transition-colors"
                        >
                          <BarChart3 className="w-3.5 h-3.5" />이 설정으로 차트
                          생성하기
                        </button>
                      </div>
                    )}

                    <p className="text-[11px] text-slate-400 px-1">
                      {msg.timestamp.toLocaleTimeString('ko-KR', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </p>
                  </div>
                </div>
              );
            })
          )}

          {isAsking && (
            <div className="flex items-center gap-2.5 text-slate-500 text-xs">
              <div className="w-8 h-8 rounded-full bg-white border border-slate-200 flex items-center justify-center">
                <Loader2 className="w-4 h-4 text-primary animate-spin" />
              </div>
              <span>AI가 데이터를 분석해 답변을 작성하고 있습니다...</span>
            </div>
          )}

          {chatError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs sm:text-sm"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{chatError}</span>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* 입력 영역 */}
        <div className="border-t border-slate-200 p-3 sm:p-4 bg-white">
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSend();
                }
              }}
              disabled={isAsking}
              placeholder={
                isConfigured
                  ? '데이터에 대해 질문하세요... (Enter로 전송)'
                  : '먼저 OpenAI API 키를 설정해주세요'
              }
              className="flex-1 px-4 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary disabled:bg-slate-50"
            />
            <button
              type="button"
              onClick={handleSend}
              disabled={!input.trim() || isAsking || !isConfigured}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-primary text-white text-sm font-medium hover:bg-blue-600 transition-colors disabled:opacity-40 shrink-0"
            >
              <Send className="w-4 h-4" />
              <span className="hidden sm:inline">전송</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
