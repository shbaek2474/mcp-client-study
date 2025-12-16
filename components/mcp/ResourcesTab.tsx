'use client';

import { useState } from 'react';
import { FileText, Eye, ChevronDown, ChevronRight } from 'lucide-react';
import type { MCPResource, MCPResourceResult } from '@/lib/mcp/types';

interface ResourcesTabProps {
  resources: MCPResource[];
  onReadResource: (uri: string) => Promise<MCPResourceResult>;
  isLoading?: boolean;
}

export function ResourcesTab({ resources, onReadResource, isLoading }: ResourcesTabProps) {
  const [expandedResource, setExpandedResource] = useState<string | null>(null);
  const [result, setResult] = useState<MCPResourceResult | null>(null);
  const [reading, setReading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleReadResource = async (uri: string) => {
    setReading(true);
    setError(null);
    setResult(null);

    try {
      const response = await onReadResource(uri);
      setResult(response);
    } catch (err) {
      setError(err instanceof Error ? err.message : '리소스 읽기에 실패했습니다.');
    } finally {
      setReading(false);
    }
  };

  if (resources.length === 0) {
    return (
      <div className="p-4 text-center">
        <p className="text-zinc-500 font-mono text-sm">
          사용 가능한 리소스가 없습니다.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {resources.map((resource) => (
        <div key={resource.uri} className="border border-lime-700">
          {/* 리소스 헤더 */}
          <button
            onClick={() => {
              setExpandedResource(expandedResource === resource.uri ? null : resource.uri);
              setResult(null);
              setError(null);
            }}
            className="w-full px-4 py-3 flex items-center gap-3 hover:bg-lime-900/10 transition-colors"
          >
            <FileText size={14} className="text-lime-400 flex-shrink-0" />
            <div className="flex-1 text-left min-w-0">
              <div className="text-lime-400 font-mono text-sm">{resource.name}</div>
              <div className="text-zinc-600 font-mono text-xs truncate">
                {resource.uri}
              </div>
              {resource.description && (
                <div className="text-zinc-500 font-mono text-xs truncate">
                  {resource.description}
                </div>
              )}
            </div>
            {resource.mimeType && (
              <span className="text-zinc-500 text-xs font-mono">
                [{resource.mimeType}]
              </span>
            )}
            {expandedResource === resource.uri ? (
              <ChevronDown size={14} className="text-lime-400" />
            ) : (
              <ChevronRight size={14} className="text-lime-400" />
            )}
          </button>

          {/* 리소스 상세 및 읽기 */}
          {expandedResource === resource.uri && (
            <div className="px-4 py-3 border-t border-lime-700 space-y-3">
              {/* 읽기 버튼 */}
              <button
                onClick={() => handleReadResource(resource.uri)}
                disabled={reading || isLoading}
                className="w-full px-4 py-2 border border-lime-700 text-lime-400 font-mono text-sm hover:bg-lime-900/30 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
              >
                <Eye size={14} />
                {reading ? '읽는 중...' : '리소스 읽기'}
              </button>

              {/* 에러 */}
              {error && (
                <div className="p-2 border border-red-700 bg-red-950/20">
                  <p className="text-red-400 text-xs font-mono">{error}</p>
                </div>
              )}

              {/* 결과 */}
              {result && result.contents.length > 0 && (
                <div>
                  <label className="block text-lime-400 text-xs font-mono mb-1">
                    Content:
                  </label>
                  {result.contents.map((content, i) => (
                    <div key={i} className="mb-2">
                      {content.mimeType && (
                        <div className="text-zinc-500 text-xs font-mono mb-1">
                          Type: {content.mimeType}
                        </div>
                      )}
                      {content.text ? (
                        <pre className="bg-zinc-900 p-2 text-xs font-mono text-zinc-400 overflow-x-auto max-h-64 whitespace-pre-wrap">
                          {content.text}
                        </pre>
                      ) : content.blob ? (
                        <div className="bg-zinc-900 p-2 text-xs font-mono text-zinc-500">
                          [Binary data: {content.blob.length} bytes]
                        </div>
                      ) : (
                        <div className="bg-zinc-900 p-2 text-xs font-mono text-zinc-500">
                          [Empty content]
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
