import { CheckCircle2, KeyRound } from 'lucide-react';
import { useState } from 'react';
import { useOpenAIKeyStatus } from '../hooks/useGPTAnalysis';
import { useDataStore } from '../store/dataStore';

/**
 * .env.local에 OpenAI API 키가 설정되지 않았을 때 안내 및 임시 키 입력을 제공하는 배너입니다.
 */
export function ApiKeyBanner() {
  const { isConfigured, hasEnvKey, hasOverrideKey } = useOpenAIKeyStatus();
  const setApiKeyOverride = useDataStore((state) => state.setApiKeyOverride);
  const [draftKey, setDraftKey] = useState('');

  if (hasEnvKey) {
    return null;
  }

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draftKey.trim()) return;
    setApiKeyOverride(draftKey.trim());
    setDraftKey('');
  };

  if (hasOverrideKey && isConfigured) {
    return (
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs">
        <div className="flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-secondary shrink-0" />
          <span>세션 임시 OpenAI API 키가 적용되었습니다. (새로고침 시 초기화됨)</span>
        </div>
        <button
          type="button"
          onClick={() => setApiKeyOverride('')}
          className="font-medium underline hover:text-emerald-950"
        >
          키 지우기
        </button>
      </div>
    );
  }

  return (
    <div className="mb-5 p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900">
      <div className="flex items-start gap-3">
        <KeyRound className="w-5 h-5 text-accent shrink-0 mt-0.5" />
        <div className="flex-1 space-y-2 text-xs sm:text-sm">
          <p className="font-semibold">OpenAI API 키 설정이 필요합니다</p>
          <p className="text-amber-800">
            프로젝트 루트의{' '}
            <code className="px-1.5 py-0.5 rounded bg-amber-100 font-mono text-xs">
              .env.local
            </code>{' '}
            파일에{' '}
            <code className="px-1.5 py-0.5 rounded bg-amber-100 font-mono text-xs">
              VITE_OPENAI_API_KEY
            </code>
            를 설정하거나, 아래에 테스트용 임시 API 키를 입력하세요. (브라우저
            메모리에만 유지되며 저장되지 않습니다)
          </p>

          <form
            onSubmit={handleSave}
            className="flex flex-col sm:flex-row gap-2 pt-1"
          >
            <input
              type="password"
              value={draftKey}
              onChange={(e) => setDraftKey(e.target.value)}
              placeholder="sk-..."
              className="flex-1 px-3 py-1.5 text-sm bg-white border border-amber-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-400"
            />
            <button
              type="submit"
              disabled={!draftKey.trim()}
              className="px-4 py-1.5 rounded-lg bg-amber-600 text-white text-xs sm:text-sm font-medium hover:bg-amber-700 transition-colors disabled:opacity-50"
            >
              임시 키 적용
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
