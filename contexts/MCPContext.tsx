'use client';

import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
  ReactNode,
} from 'react';
import type {
  MCPServerConfig,
  MCPConnectionStatus,
  MCPServerState,
  MCPTool,
  MCPPrompt,
  MCPResource,
  MCPApiResponse,
  MCPStatusResponse,
  MCPToolResult,
  MCPPromptResult,
  MCPResourceResult,
} from '@/lib/mcp/types';
import {
  loadMCPServers,
  saveMCPServers,
  addMCPServer as addMCPServerToStorage,
  deleteMCPServer as deleteMCPServerFromStorage,
  updateMCPServer as updateMCPServerInStorage,
  downloadMCPServersAsFile,
  importFromJSON,
  loadConnectedServers,
  saveConnectedServers,
  addConnectedServer,
  removeConnectedServer,
} from '@/lib/mcp/storage';

interface MCPContextValue {
  // 서버 목록 및 상태
  servers: MCPServerState[];
  selectedServerId: string | null;
  
  // 서버 관리
  addServer: (server: Omit<MCPServerConfig, 'id' | 'createdAt' | 'updatedAt'>) => void;
  updateServer: (id: string, updates: Partial<Omit<MCPServerConfig, 'id' | 'createdAt'>>) => void;
  deleteServer: (id: string) => Promise<void>;
  selectServer: (id: string | null) => void;
  
  // 연결 관리
  connect: (serverId: string) => Promise<void>;
  disconnect: (serverId: string) => Promise<void>;
  refreshStatus: () => Promise<void>;
  
  // 기능 목록
  tools: MCPTool[];
  prompts: MCPPrompt[];
  resources: MCPResource[];
  
  // 기능 조회
  fetchTools: (serverId: string) => Promise<void>;
  fetchPrompts: (serverId: string) => Promise<void>;
  fetchResources: (serverId: string) => Promise<void>;
  
  // 기능 실행
  executeTool: (serverId: string, toolName: string, args?: Record<string, unknown>) => Promise<MCPToolResult>;
  getPrompt: (serverId: string, promptName: string, args?: Record<string, string>) => Promise<MCPPromptResult>;
  readResource: (serverId: string, uri: string) => Promise<MCPResourceResult>;
  
  // 설정 내보내기/가져오기
  exportConfig: () => void;
  importConfig: (jsonString: string, mode?: 'merge' | 'replace') => void;
  
  // 로딩 상태
  isLoading: boolean;
  error: string | null;
  clearError: () => void;
}

const MCPContext = createContext<MCPContextValue | null>(null);

export function MCPProvider({ children }: { children: ReactNode }) {
  const [servers, setServers] = useState<MCPServerState[]>([]);
  const [selectedServerId, setSelectedServerId] = useState<string | null>(null);
  const [tools, setTools] = useState<MCPTool[]>([]);
  const [prompts, setPrompts] = useState<MCPPrompt[]>([]);
  const [resources, setResources] = useState<MCPResource[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // 초기화: localStorage에서 서버 목록 로드
  useEffect(() => {
    const configs = loadMCPServers();
    setServers(configs.map((config) => ({ 
      config, 
      status: 'disconnected' as MCPConnectionStatus 
    })));
  }, []);

  // 자동 재연결: 서버 목록이 로드된 후 실행
  useEffect(() => {
    if (servers.length === 0) return;

    const connectedServerIds = loadConnectedServers();
    if (connectedServerIds.length === 0) return;

    // 각 서버를 순차적으로 재연결 (동시에 너무 많이 연결하지 않도록)
    connectedServerIds.forEach((serverId, index) => {
      const server = servers.find((s) => s.config.id === serverId);
      if (server && server.status === 'disconnected') {
        // 약간의 지연을 두고 재연결 (서버 부하 방지)
        setTimeout(() => {
          connect(serverId).catch((err) => {
            console.error(`서버 ${serverId} 자동 재연결 실패:`, err);
            // 재연결 실패 시 localStorage에서 제거
            removeConnectedServer(serverId);
          });
        }, index * 200); // 200ms 간격으로 재연결
      } else if (!server) {
        // 서버가 더 이상 존재하지 않으면 localStorage에서 제거
        removeConnectedServer(serverId);
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [servers.length]); // servers.length가 변경될 때만 실행 (초기 로드 후 한 번만)

  // 서버 상태 새로고침
  const refreshStatus = useCallback(async () => {
    try {
      const response = await fetch('/api/mcp/status');
      const data = (await response.json()) as MCPApiResponse<MCPStatusResponse[]>;
      
      if (data.success && data.data) {
        setServers((prev) =>
          prev.map((server) => {
            const status = data.data?.find((s) => s.serverId === server.config.id);
            if (status) {
              return { ...server, status: status.status, error: status.error };
            }
            return { ...server, status: 'disconnected' };
          })
        );
      }
    } catch (err) {
      console.error('상태 새로고침 실패:', err);
    }
  }, []);

  // 서버 추가
  const addServer = useCallback(
    (server: Omit<MCPServerConfig, 'id' | 'createdAt' | 'updatedAt'>) => {
      const newServer = addMCPServerToStorage(server);
      setServers((prev) => [...prev, { config: newServer, status: 'disconnected' }]);
    },
    []
  );

  // 서버 수정
  const updateServer = useCallback(
    (id: string, updates: Partial<Omit<MCPServerConfig, 'id' | 'createdAt'>>) => {
      const updated = updateMCPServerInStorage(id, updates);
      if (updated) {
        setServers((prev) =>
          prev.map((s) => (s.config.id === id ? { ...s, config: updated } : s))
        );
      }
    },
    []
  );

  // 서버 삭제
  const deleteServer = useCallback(async (id: string) => {
    // 연결되어 있으면 먼저 해제
    const server = servers.find((s) => s.config.id === id);
    if (server?.status === 'connected') {
      await fetch('/api/mcp/disconnect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ serverId: id }),
      });
      // localStorage에서도 제거
      removeConnectedServer(id);
    }
    
    deleteMCPServerFromStorage(id);
    setServers((prev) => prev.filter((s) => s.config.id !== id));
    
    if (selectedServerId === id) {
      setSelectedServerId(null);
      setTools([]);
      setPrompts([]);
      setResources([]);
    }
  }, [servers, selectedServerId]);

  // 서버 선택
  const selectServer = useCallback((id: string | null) => {
    setSelectedServerId(id);
    setTools([]);
    setPrompts([]);
    setResources([]);
  }, []);

  // 서버 연결
  const connect = useCallback(async (serverId: string) => {
    const server = servers.find((s) => s.config.id === serverId);
    if (!server) {
      setError('서버를 찾을 수 없습니다.');
      return;
    }

    setIsLoading(true);
    setError(null);

    // 상태를 connecting으로 업데이트
    setServers((prev) =>
      prev.map((s) =>
        s.config.id === serverId ? { ...s, status: 'connecting', error: undefined } : s
      )
    );

    try {
      const response = await fetch('/api/mcp/connect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ config: server.config }),
      });

      const data = (await response.json()) as MCPApiResponse;

      if (data.success) {
        setServers((prev) =>
          prev.map((s) =>
            s.config.id === serverId ? { ...s, status: 'connected', error: undefined } : s
          )
        );
        // 연결 성공 시 localStorage에 저장
        addConnectedServer(serverId);
      } else {
        setServers((prev) =>
          prev.map((s) =>
            s.config.id === serverId ? { ...s, status: 'error', error: data.error } : s
          )
        );
        setError(data.error || '연결에 실패했습니다.');
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : '연결에 실패했습니다.';
      setServers((prev) =>
        prev.map((s) =>
          s.config.id === serverId ? { ...s, status: 'error', error: errorMessage } : s
        )
      );
      setError(errorMessage);
    } finally {
      setIsLoading(false);
    }
  }, [servers]);

  // 서버 연결 해제
  const disconnect = useCallback(async (serverId: string) => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/mcp/disconnect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ serverId }),
      });

      const data = (await response.json()) as MCPApiResponse;

      if (data.success) {
        setServers((prev) =>
          prev.map((s) =>
            s.config.id === serverId ? { ...s, status: 'disconnected', error: undefined } : s
          )
        );
        
        // 연결 해제 시 localStorage에서 제거
        removeConnectedServer(serverId);
        
        if (selectedServerId === serverId) {
          setTools([]);
          setPrompts([]);
          setResources([]);
        }
      } else {
        setError(data.error || '연결 해제에 실패했습니다.');
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : '연결 해제에 실패했습니다.';
      setError(errorMessage);
    } finally {
      setIsLoading(false);
    }
  }, [selectedServerId]);

  // 도구 목록 조회
  const fetchTools = useCallback(async (serverId: string) => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch(`/api/mcp/tools?serverId=${serverId}`);
      const data = (await response.json()) as MCPApiResponse<MCPTool[]>;

      if (data.success && data.data) {
        setTools(data.data);
      } else {
        setError(data.error || '도구 목록 조회에 실패했습니다.');
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : '도구 목록 조회에 실패했습니다.';
      setError(errorMessage);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // 프롬프트 목록 조회
  const fetchPrompts = useCallback(async (serverId: string) => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch(`/api/mcp/prompts?serverId=${serverId}`);
      const data = (await response.json()) as MCPApiResponse<MCPPrompt[]>;

      if (data.success && data.data) {
        setPrompts(data.data);
      } else {
        setError(data.error || '프롬프트 목록 조회에 실패했습니다.');
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : '프롬프트 목록 조회에 실패했습니다.';
      setError(errorMessage);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // 리소스 목록 조회
  const fetchResources = useCallback(async (serverId: string) => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch(`/api/mcp/resources?serverId=${serverId}`);
      const data = (await response.json()) as MCPApiResponse<MCPResource[]>;

      if (data.success && data.data) {
        setResources(data.data);
      } else {
        setError(data.error || '리소스 목록 조회에 실패했습니다.');
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : '리소스 목록 조회에 실패했습니다.';
      setError(errorMessage);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // 도구 실행
  const executeTool = useCallback(
    async (serverId: string, toolName: string, args?: Record<string, unknown>) => {
      setIsLoading(true);
      setError(null);

      try {
        const response = await fetch('/api/mcp/tools/execute', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ serverId, toolName, arguments: args }),
        });

        const data = (await response.json()) as MCPApiResponse<MCPToolResult>;

        if (data.success && data.data) {
          return data.data;
        } else {
          throw new Error(data.error || '도구 실행에 실패했습니다.');
        }
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : '도구 실행에 실패했습니다.';
        setError(errorMessage);
        throw err;
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  // 프롬프트 가져오기
  const getPrompt = useCallback(
    async (serverId: string, promptName: string, args?: Record<string, string>) => {
      setIsLoading(true);
      setError(null);

      try {
        const response = await fetch('/api/mcp/prompts/get', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ serverId, promptName, arguments: args }),
        });

        const data = (await response.json()) as MCPApiResponse<MCPPromptResult>;

        if (data.success && data.data) {
          return data.data;
        } else {
          throw new Error(data.error || '프롬프트 가져오기에 실패했습니다.');
        }
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : '프롬프트 가져오기에 실패했습니다.';
        setError(errorMessage);
        throw err;
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  // 리소스 읽기
  const readResource = useCallback(async (serverId: string, uri: string) => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/mcp/resources/read', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ serverId, uri }),
      });

      const data = (await response.json()) as MCPApiResponse<MCPResourceResult>;

      if (data.success && data.data) {
        return data.data;
      } else {
        throw new Error(data.error || '리소스 읽기에 실패했습니다.');
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : '리소스 읽기에 실패했습니다.';
      setError(errorMessage);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, []);

  // 설정 내보내기
  const exportConfig = useCallback(() => {
    downloadMCPServersAsFile();
  }, []);

  // 설정 가져오기
  const importConfig = useCallback((jsonString: string, mode: 'merge' | 'replace' = 'merge') => {
    try {
      const newServers = importFromJSON(jsonString, mode);
      setServers(newServers.map((config) => ({ config, status: 'disconnected' as MCPConnectionStatus })));
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : '설정 가져오기에 실패했습니다.';
      setError(errorMessage);
    }
  }, []);

  // 에러 초기화
  const clearError = useCallback(() => {
    setError(null);
  }, []);

  const value: MCPContextValue = {
    servers,
    selectedServerId,
    addServer,
    updateServer,
    deleteServer,
    selectServer,
    connect,
    disconnect,
    refreshStatus,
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
  };

  return <MCPContext.Provider value={value}>{children}</MCPContext.Provider>;
}

export function useMCP() {
  const context = useContext(MCPContext);
  if (!context) {
    throw new Error('useMCP must be used within a MCPProvider');
  }
  return context;
}
