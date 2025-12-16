'use client';

import { useState } from 'react';
import { Wrench, Play, ChevronDown, ChevronRight } from 'lucide-react';
import type { MCPTool, MCPToolResult } from '@/lib/mcp/types';

interface ToolsTabProps {
  tools: MCPTool[];
  onExecute: (toolName: string, args: Record<string, unknown>) => Promise<MCPToolResult>;
  isLoading?: boolean;
}

export function ToolsTab({ tools, onExecute, isLoading }: ToolsTabProps) {
  const [expandedTool, setExpandedTool] = useState<string | null>(null);
  const [args, setArgs] = useState<string>('{}');
  const [result, setResult] = useState<MCPToolResult | null>(null);
  const [executing, setExecuting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleExecute = async (toolName: string) => {
    setExecuting(true);
    setError(null);
    setResult(null);

    try {
      const parsedArgs = JSON.parse(args);
      const response = await onExecute(toolName, parsedArgs);
      setResult(response);
    } catch (err) {
      if (err instanceof SyntaxError) {
        setError('잘못된 JSON 형식입니다.');
      } else {
        setError(err instanceof Error ? err.message : '실행에 실패했습니다.');
      }
    } finally {
      setExecuting(false);
    }
  };

  if (tools.length === 0) {
    return (
      <div className="p-4 text-center">
        <p className="text-zinc-500 font-mono text-sm">
          사용 가능한 도구가 없습니다.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {tools.map((tool) => (
        <div key={tool.name} className="border border-lime-700">
          {/* 도구 헤더 */}
          <button
            onClick={() => {
              setExpandedTool(expandedTool === tool.name ? null : tool.name);
              setResult(null);
              setError(null);
              setArgs('{}');
            }}
            className="w-full px-4 py-3 flex items-center gap-3 hover:bg-lime-900/10 transition-colors"
          >
            <Wrench size={14} className="text-lime-400 flex-shrink-0" />
            <div className="flex-1 text-left min-w-0">
              <div className="text-lime-400 font-mono text-sm">{tool.name}</div>
              {tool.description && (
                <div className="text-zinc-500 font-mono text-xs truncate">
                  {tool.description}
                </div>
              )}
            </div>
            {expandedTool === tool.name ? (
              <ChevronDown size={14} className="text-lime-400" />
            ) : (
              <ChevronRight size={14} className="text-lime-400" />
            )}
          </button>

          {/* 도구 상세 및 실행 */}
          {expandedTool === tool.name && (
            <div className="px-4 py-3 border-t border-lime-700 space-y-3">
              {/* Input Schema */}
              {tool.inputSchema && (
                <div>
                  <label className="block text-zinc-500 text-xs font-mono mb-1">
                    Input Schema:
                  </label>
                  <pre className="bg-zinc-900 p-2 text-xs font-mono text-zinc-400 overflow-x-auto max-h-32">
                    {JSON.stringify(tool.inputSchema, null, 2)}
                  </pre>
                </div>
              )}

              {/* 인자 입력 */}
              <div>
                <label className="block text-lime-400 text-xs font-mono mb-1">
                  Arguments (JSON):
                </label>
                <textarea
                  value={args}
                  onChange={(e) => setArgs(e.target.value)}
                  placeholder="{}"
                  rows={3}
                  className="w-full px-3 py-2 bg-black border border-lime-700 text-lime-400 font-mono text-sm focus:outline-none focus:border-lime-500 resize-none"
                />
              </div>

              {/* 실행 버튼 */}
              <button
                onClick={() => handleExecute(tool.name)}
                disabled={executing || isLoading}
                className="w-full px-4 py-2 border border-lime-700 text-lime-400 font-mono text-sm hover:bg-lime-900/30 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
              >
                <Play size={14} />
                {executing ? '실행 중...' : '실행'}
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
                  <label className={`block text-xs font-mono mb-1 ${result.isError ? 'text-red-400' : 'text-lime-400'}`}>
                    {result.isError ? 'Error:' : 'Result:'}
                  </label>
                  <pre className={`p-2 text-xs font-mono overflow-x-auto max-h-48 ${
                    result.isError 
                      ? 'bg-red-950/20 border border-red-700 text-red-400' 
                      : 'bg-zinc-900 text-zinc-400'
                  }`}>
                    {result.content.map((c, i) => (
                      <div key={i}>
                        {c.type === 'text' && c.text}
                        {c.type === 'image' && `[Image: ${c.mimeType}]`}
                      </div>
                    ))}
                  </pre>
                </div>
              )}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
