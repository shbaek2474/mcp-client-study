'use client';

import { Server, Plug, Unplug, Trash2, ChevronRight } from 'lucide-react';
import type { MCPServerState } from '@/lib/mcp/types';

interface ServerCardProps {
  server: MCPServerState;
  isSelected: boolean;
  onSelect: () => void;
  onConnect: () => void;
  onDisconnect: () => void;
  onDelete: () => void;
  isLoading?: boolean;
}

export function ServerCard({
  server,
  isSelected,
  onSelect,
  onConnect,
  onDisconnect,
  onDelete,
  isLoading,
}: ServerCardProps) {
  const { config, status, error } = server;

  const statusColor = {
    disconnected: 'text-zinc-500',
    connecting: 'text-yellow-500',
    connected: 'text-lime-400',
    error: 'text-red-500',
  }[status];

  const statusText = {
    disconnected: '연결 안 됨',
    connecting: '연결 중...',
    connected: '연결됨',
    error: '오류',
  }[status];

  return (
    <div
      className={`border ${isSelected ? 'border-lime-400' : 'border-lime-700'} bg-black transition-colors`}
    >
      {/* 헤더 */}
      <div
        className="px-4 py-3 flex items-center justify-between cursor-pointer hover:bg-lime-900/10"
        onClick={onSelect}
      >
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <Server size={16} className="text-lime-400 flex-shrink-0" />
          <div className="min-w-0 flex-1">
            <div className="text-lime-400 font-mono text-sm truncate">
              {config.name}
            </div>
            <div className="text-zinc-600 font-mono text-xs">
              {config.type === 'stdio' ? `$ ${config.command}` : config.url}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-shrink-0">
          {/* 상태 표시 */}
          <span className={`text-xs font-mono ${statusColor}`}>
            [{statusText}]
          </span>
          
          {isSelected && (
            <ChevronRight size={16} className="text-lime-400" />
          )}
        </div>
      </div>

      {/* 에러 메시지 */}
      {status === 'error' && error && (
        <div className="px-4 py-2 border-t border-lime-700 bg-red-950/20">
          <p className="text-red-400 text-xs font-mono truncate">{error}</p>
        </div>
      )}

      {/* 선택된 경우 액션 버튼 표시 */}
      {isSelected && (
        <div className="px-4 py-2 border-t border-lime-700 flex gap-2">
          {status === 'connected' ? (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onDisconnect();
              }}
              disabled={isLoading}
              className="flex-1 px-3 py-1 border border-lime-700 text-lime-400 font-mono text-xs hover:bg-lime-900/30 transition-colors disabled:opacity-50 flex items-center justify-center gap-1"
            >
              <Unplug size={12} />
              연결 해제
            </button>
          ) : (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onConnect();
              }}
              disabled={isLoading || status === 'connecting'}
              className="flex-1 px-3 py-1 border border-lime-700 text-lime-400 font-mono text-xs hover:bg-lime-900/30 transition-colors disabled:opacity-50 flex items-center justify-center gap-1"
            >
              <Plug size={12} />
              {status === 'connecting' ? '연결 중...' : '연결'}
            </button>
          )}
          
          <button
            onClick={(e) => {
              e.stopPropagation();
              if (confirm(`'${config.name}' 서버를 삭제하시겠습니까?`)) {
                onDelete();
              }
            }}
            disabled={isLoading}
            className="px-3 py-1 border border-red-700 text-red-400 font-mono text-xs hover:bg-red-900/30 transition-colors disabled:opacity-50"
          >
            <Trash2 size={12} />
          </button>
        </div>
      )}
    </div>
  );
}
