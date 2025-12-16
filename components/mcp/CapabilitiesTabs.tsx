'use client';

import { useState, useEffect } from 'react';
import { Wrench, MessageSquare, FileText, RefreshCw } from 'lucide-react';
import { ToolsTab } from './ToolsTab';
import { PromptsTab } from './PromptsTab';
import { ResourcesTab } from './ResourcesTab';
import type {
  MCPTool,
  MCPPrompt,
  MCPResource,
  MCPToolResult,
  MCPPromptResult,
  MCPResourceResult,
} from '@/lib/mcp/types';

type TabType = 'tools' | 'prompts' | 'resources';

interface CapabilitiesTabsProps {
  serverId: string;
  isConnected: boolean;
  tools: MCPTool[];
  prompts: MCPPrompt[];
  resources: MCPResource[];
  onFetchTools: (serverId: string) => Promise<void>;
  onFetchPrompts: (serverId: string) => Promise<void>;
  onFetchResources: (serverId: string) => Promise<void>;
  onExecuteTool: (serverId: string, toolName: string, args?: Record<string, unknown>) => Promise<MCPToolResult>;
  onGetPrompt: (serverId: string, promptName: string, args?: Record<string, string>) => Promise<MCPPromptResult>;
  onReadResource: (serverId: string, uri: string) => Promise<MCPResourceResult>;
  isLoading?: boolean;
}

export function CapabilitiesTabs({
  serverId,
  isConnected,
  tools,
  prompts,
  resources,
  onFetchTools,
  onFetchPrompts,
  onFetchResources,
  onExecuteTool,
  onGetPrompt,
  onReadResource,
  isLoading,
}: CapabilitiesTabsProps) {
  const [activeTab, setActiveTab] = useState<TabType>('tools');
  const [initialLoaded, setInitialLoaded] = useState(false);

  // 연결 시 자동으로 기능 목록 로드
  useEffect(() => {
    if (isConnected && !initialLoaded) {
      const loadAll = async () => {
        await Promise.all([
          onFetchTools(serverId),
          onFetchPrompts(serverId),
          onFetchResources(serverId),
        ]);
        setInitialLoaded(true);
      };
      loadAll();
    }
  }, [isConnected, serverId, initialLoaded, onFetchTools, onFetchPrompts, onFetchResources]);

  // 서버가 변경되면 initialLoaded 리셋
  useEffect(() => {
    setInitialLoaded(false);
  }, [serverId]);

  const handleRefresh = async () => {
    switch (activeTab) {
      case 'tools':
        await onFetchTools(serverId);
        break;
      case 'prompts':
        await onFetchPrompts(serverId);
        break;
      case 'resources':
        await onFetchResources(serverId);
        break;
    }
  };

  if (!isConnected) {
    return (
      <div className="border border-lime-700 bg-black p-8 text-center">
        <p className="text-zinc-500 font-mono text-sm">
          서버에 연결한 후 기능을 확인할 수 있습니다.
        </p>
      </div>
    );
  }

  const tabs = [
    { id: 'tools' as TabType, label: 'Tools', icon: Wrench, count: tools.length },
    { id: 'prompts' as TabType, label: 'Prompts', icon: MessageSquare, count: prompts.length },
    { id: 'resources' as TabType, label: 'Resources', icon: FileText, count: resources.length },
  ];

  return (
    <div className="border border-lime-700 bg-black">
      {/* 탭 헤더 */}
      <div className="flex border-b border-lime-700">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex-1 px-4 py-2 font-mono text-sm flex items-center justify-center gap-2 transition-colors ${
              activeTab === tab.id
                ? 'bg-lime-900/30 text-lime-400 border-b-2 border-lime-400'
                : 'text-zinc-500 hover:text-lime-400 hover:bg-lime-900/10'
            }`}
          >
            <tab.icon size={14} />
            <span className="hidden sm:inline">{tab.label}</span>
            <span className="text-xs">({tab.count})</span>
          </button>
        ))}
        
        {/* 새로고침 버튼 */}
        <button
          onClick={handleRefresh}
          disabled={isLoading}
          className="px-3 py-2 text-zinc-500 hover:text-lime-400 hover:bg-lime-900/10 transition-colors disabled:opacity-50"
          title="새로고침"
        >
          <RefreshCw size={14} className={isLoading ? 'animate-spin' : ''} />
        </button>
      </div>

      {/* 탭 콘텐츠 */}
      <div className="p-4">
        {activeTab === 'tools' && (
          <ToolsTab
            tools={tools}
            onExecute={(toolName, args) => onExecuteTool(serverId, toolName, args)}
            isLoading={isLoading}
          />
        )}
        {activeTab === 'prompts' && (
          <PromptsTab
            prompts={prompts}
            onGetPrompt={(promptName, args) => onGetPrompt(serverId, promptName, args)}
            isLoading={isLoading}
          />
        )}
        {activeTab === 'resources' && (
          <ResourcesTab
            resources={resources}
            onReadResource={(uri) => onReadResource(serverId, uri)}
            isLoading={isLoading}
          />
        )}
      </div>
    </div>
  );
}
