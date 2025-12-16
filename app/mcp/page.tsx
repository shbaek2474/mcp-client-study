'use client';

import { useCallback } from 'react';
import Link from 'next/link';
import { ArrowLeft, Server } from 'lucide-react';
import { useMCP } from '@/contexts/MCPContext';
import { ServerForm } from '@/components/mcp/ServerForm';
import { ServerList } from '@/components/mcp/ServerList';
import { CapabilitiesTabs } from '@/components/mcp/CapabilitiesTabs';
import { ImportExport } from '@/components/mcp/ImportExport';

export default function MCPPage() {
  const {
    servers,
    selectedServerId,
    addServer,
    deleteServer,
    selectServer,
    connect,
    disconnect,
    tools,
    prompts,
    resources,
    fetchTools,
    fetchPrompts,
    fetchResources,
    executeTool,
    getPrompt,
    readResource,
    exportConfig,
    importConfig,
    isLoading,
    error,
    clearError,
  } = useMCP();

  const selectedServer = servers.find((s) => s.config.id === selectedServerId);
  const isConnected = selectedServer?.status === 'connected';

  // 에러 자동 해제 타이머
  const handleClearError = useCallback(() => {
    clearError();
  }, [clearError]);

  return (
    <div className="min-h-screen bg-black text-lime-400 font-mono">
      {/* 헤더 */}
      <header className="border-b border-lime-700 bg-black sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link
              href="/"
              className="text-lime-400 hover:text-lime-300 transition-colors flex items-center gap-1"
            >
              <ArrowLeft size={16} />
              <span className="hidden sm:inline text-sm">채팅으로</span>
            </Link>
            
            <div className="flex items-center gap-2">
              <Server size={18} />
              <h1 className="text-sm sm:text-base font-bold">MCP 서버 관리</h1>
            </div>
          </div>

          <ImportExport onExport={exportConfig} onImport={importConfig} />
        </div>
      </header>

      {/* 에러 배너 */}
      {error && (
        <div className="bg-red-950/50 border-b border-red-700 px-4 py-2">
          <div className="max-w-6xl mx-auto flex items-center justify-between">
            <p className="text-red-400 text-sm">{error}</p>
            <button
              onClick={handleClearError}
              className="text-red-400 hover:text-red-300 text-sm"
            >
              [닫기]
            </button>
          </div>
        </div>
      )}

      {/* 보안 경고 */}
      <div className="bg-yellow-950/30 border-b border-yellow-700/50 px-4 py-2">
        <div className="max-w-6xl mx-auto">
          <p className="text-yellow-500/80 text-xs">
            ⚠️ 공용/공유PC에서 민감한 정보(API 키 등)를 저장하지 마세요. 설정은 브라우저 localStorage에 저장됩니다.
          </p>
        </div>
      </div>

      {/* 메인 콘텐츠 */}
      <main className="max-w-6xl mx-auto p-4">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* 왼쪽: 서버 등록 및 목록 */}
          <div className="space-y-4">
            <h2 className="text-lime-400 text-sm font-bold border-b border-lime-700 pb-2">
              서버 목록
            </h2>
            
            {/* 서버 등록 폼 */}
            <ServerForm onSubmit={addServer} />

            {/* 서버 목록 */}
            <ServerList
              servers={servers}
              selectedServerId={selectedServerId}
              onSelect={selectServer}
              onConnect={connect}
              onDisconnect={disconnect}
              onDelete={deleteServer}
              isLoading={isLoading}
            />
          </div>

          {/* 오른쪽: 기능 탭 */}
          <div className="space-y-4">
            <h2 className="text-lime-400 text-sm font-bold border-b border-lime-700 pb-2">
              서버 기능
              {selectedServer && (
                <span className="text-zinc-500 font-normal ml-2">
                  - {selectedServer.config.name}
                </span>
              )}
            </h2>

            {selectedServerId ? (
              <CapabilitiesTabs
                serverId={selectedServerId}
                isConnected={isConnected}
                tools={tools}
                prompts={prompts}
                resources={resources}
                onFetchTools={fetchTools}
                onFetchPrompts={fetchPrompts}
                onFetchResources={fetchResources}
                onExecuteTool={executeTool}
                onGetPrompt={getPrompt}
                onReadResource={readResource}
                isLoading={isLoading}
              />
            ) : (
              <div className="border border-lime-700 bg-black p-8 text-center">
                <p className="text-zinc-500 text-sm">
                  서버를 선택하여 기능을 확인하세요.
                </p>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
