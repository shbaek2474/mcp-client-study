'use client';

import { ServerCard } from './ServerCard';
import type { MCPServerState } from '@/lib/mcp/types';

interface ServerListProps {
  servers: MCPServerState[];
  selectedServerId: string | null;
  onSelect: (id: string | null) => void;
  onConnect: (id: string) => void;
  onDisconnect: (id: string) => void;
  onDelete: (id: string) => void;
  isLoading?: boolean;
}

export function ServerList({
  servers,
  selectedServerId,
  onSelect,
  onConnect,
  onDisconnect,
  onDelete,
  isLoading,
}: ServerListProps) {
  if (servers.length === 0) {
    return (
      <div className="border border-lime-700 bg-black p-8 text-center">
        <p className="text-zinc-500 font-mono text-sm">
          등록된 MCP 서버가 없습니다.
        </p>
        <p className="text-zinc-600 font-mono text-xs mt-2">
          위 폼에서 새 서버를 등록하세요.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {servers.map((server) => (
        <ServerCard
          key={server.config.id}
          server={server}
          isSelected={selectedServerId === server.config.id}
          onSelect={() =>
            onSelect(selectedServerId === server.config.id ? null : server.config.id)
          }
          onConnect={() => onConnect(server.config.id)}
          onDisconnect={() => onDisconnect(server.config.id)}
          onDelete={() => onDelete(server.config.id)}
          isLoading={isLoading}
        />
      ))}
    </div>
  );
}
