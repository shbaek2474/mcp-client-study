'use client';

import { useState } from 'react';
import { MessageSquare, Play, ChevronDown, ChevronRight } from 'lucide-react';
import type { MCPPrompt, MCPPromptResult } from '@/lib/mcp/types';

interface PromptsTabProps {
  prompts: MCPPrompt[];
  onGetPrompt: (promptName: string, args?: Record<string, string>) => Promise<MCPPromptResult>;
  isLoading?: boolean;
}

export function PromptsTab({ prompts, onGetPrompt, isLoading }: PromptsTabProps) {
  const [expandedPrompt, setExpandedPrompt] = useState<string | null>(null);
  const [argValues, setArgValues] = useState<Record<string, string>>({});
  const [result, setResult] = useState<MCPPromptResult | null>(null);
  const [executing, setExecuting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGetPrompt = async (promptName: string) => {
    setExecuting(true);
    setError(null);
    setResult(null);

    try {
      const response = await onGetPrompt(promptName, argValues);
      setResult(response);
    } catch (err) {
      setError(err instanceof Error ? err.message : '프롬프트 가져오기에 실패했습니다.');
    } finally {
      setExecuting(false);
    }
  };

  if (prompts.length === 0) {
    return (
      <div className="p-4 text-center">
        <p className="text-zinc-500 font-mono text-sm">
          사용 가능한 프롬프트가 없습니다.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {prompts.map((prompt) => (
        <div key={prompt.name} className="border border-lime-700">
          {/* 프롬프트 헤더 */}
          <button
            onClick={() => {
              setExpandedPrompt(expandedPrompt === prompt.name ? null : prompt.name);
              setResult(null);
              setError(null);
              setArgValues({});
            }}
            className="w-full px-4 py-3 flex items-center gap-3 hover:bg-lime-900/10 transition-colors"
          >
            <MessageSquare size={14} className="text-lime-400 flex-shrink-0" />
            <div className="flex-1 text-left min-w-0">
              <div className="text-lime-400 font-mono text-sm">{prompt.name}</div>
              {prompt.description && (
                <div className="text-zinc-500 font-mono text-xs truncate">
                  {prompt.description}
                </div>
              )}
            </div>
            {expandedPrompt === prompt.name ? (
              <ChevronDown size={14} className="text-lime-400" />
            ) : (
              <ChevronRight size={14} className="text-lime-400" />
            )}
          </button>

          {/* 프롬프트 상세 및 실행 */}
          {expandedPrompt === prompt.name && (
            <div className="px-4 py-3 border-t border-lime-700 space-y-3">
              {/* Arguments */}
              {prompt.arguments && prompt.arguments.length > 0 && (
                <div className="space-y-2">
                  <label className="block text-zinc-500 text-xs font-mono">
                    Arguments:
                  </label>
                  {prompt.arguments.map((arg) => (
                    <div key={arg.name}>
                      <label className="block text-lime-400 text-xs font-mono mb-1">
                        {arg.name}
                        {arg.required && <span className="text-red-400">*</span>}
                        {arg.description && (
                          <span className="text-zinc-500 ml-2">({arg.description})</span>
                        )}
                      </label>
                      <input
                        type="text"
                        value={argValues[arg.name] || ''}
                        onChange={(e) =>
                          setArgValues((prev) => ({ ...prev, [arg.name]: e.target.value }))
                        }
                        className="w-full px-3 py-2 bg-black border border-lime-700 text-lime-400 font-mono text-sm focus:outline-none focus:border-lime-500"
                      />
                    </div>
                  ))}
                </div>
              )}

              {/* 실행 버튼 */}
              <button
                onClick={() => handleGetPrompt(prompt.name)}
                disabled={executing || isLoading}
                className="w-full px-4 py-2 border border-lime-700 text-lime-400 font-mono text-sm hover:bg-lime-900/30 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
              >
                <Play size={14} />
                {executing ? '가져오는 중...' : '프롬프트 가져오기'}
              </button>

              {/* 에러 */}
              {error && (
                <div className="p-2 border border-red-700 bg-red-950/20">
                  <p className="text-red-400 text-xs font-mono">{error}</p>
                </div>
              )}

              {/* 결과 */}
              {result && (
                <div>
                  <label className="block text-lime-400 text-xs font-mono mb-1">
                    Messages:
                  </label>
                  <div className="space-y-2 max-h-64 overflow-y-auto">
                    {result.messages.map((msg, i) => (
                      <div
                        key={i}
                        className={`p-2 border ${
                          msg.role === 'user'
                            ? 'border-blue-700 bg-blue-950/20'
                            : 'border-lime-700 bg-lime-950/20'
                        }`}
                      >
                        <div className="text-xs font-mono text-zinc-500 mb-1">
                          [{msg.role}]
                        </div>
                        <pre className="text-sm font-mono text-zinc-300 whitespace-pre-wrap">
                          {msg.content.text || JSON.stringify(msg.content)}
                        </pre>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
