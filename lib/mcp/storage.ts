import type { MCPServerConfig, MCPServerExport } from './types';

const STORAGE_KEY = 'mcp-servers';
const CONNECTED_SERVERS_KEY = 'mcp-connected-servers';
const EXPORT_VERSION = '1.0.0';

/**
 * UUID 생성
 */
function generateId(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

/**
 * MCP 서버 목록 로드
 */
export function loadMCPServers(): MCPServerConfig[] {
  if (typeof window === 'undefined') {
    return [];
  }

  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) {
      return [];
    }
    return JSON.parse(stored) as MCPServerConfig[];
  } catch (error) {
    console.error('MCP 서버 목록 로드 실패:', error);
    return [];
  }
}

/**
 * MCP 서버 목록 저장
 */
export function saveMCPServers(servers: MCPServerConfig[]): void {
  if (typeof window === 'undefined') {
    return;
  }

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(servers));
  } catch (error) {
    console.error('MCP 서버 목록 저장 실패:', error);
  }
}

/**
 * MCP 서버 추가
 */
export function addMCPServer(
  server: Omit<MCPServerConfig, 'id' | 'createdAt' | 'updatedAt'>
): MCPServerConfig {
  const servers = loadMCPServers();
  const now = Date.now();

  const newServer: MCPServerConfig = {
    ...server,
    id: generateId(),
    createdAt: now,
    updatedAt: now,
  };

  servers.push(newServer);
  saveMCPServers(servers);

  return newServer;
}

/**
 * MCP 서버 수정
 */
export function updateMCPServer(
  id: string,
  updates: Partial<Omit<MCPServerConfig, 'id' | 'createdAt'>>
): MCPServerConfig | null {
  const servers = loadMCPServers();
  const index = servers.findIndex((s) => s.id === id);

  if (index === -1) {
    return null;
  }

  servers[index] = {
    ...servers[index],
    ...updates,
    updatedAt: Date.now(),
  };

  saveMCPServers(servers);
  return servers[index];
}

/**
 * MCP 서버 삭제
 */
export function deleteMCPServer(id: string): boolean {
  const servers = loadMCPServers();
  const filtered = servers.filter((s) => s.id !== id);

  if (filtered.length === servers.length) {
    return false;
  }

  saveMCPServers(filtered);
  return true;
}

/**
 * MCP 서버 조회
 */
export function getMCPServer(id: string): MCPServerConfig | null {
  const servers = loadMCPServers();
  return servers.find((s) => s.id === id) || null;
}

/**
 * MCP 서버 설정 내보내기
 */
export function exportMCPServers(): MCPServerExport {
  const servers = loadMCPServers();

  return {
    version: EXPORT_VERSION,
    exportedAt: Date.now(),
    servers: servers.map(({ name, type, command, args, env, url }) => ({
      name,
      type,
      command,
      args,
      env,
      url,
    })),
  };
}

/**
 * MCP 서버 설정 가져오기
 * @param data 가져올 데이터
 * @param mode 'merge' | 'replace' - 기존 설정과 병합 또는 대체
 */
export function importMCPServers(
  data: MCPServerExport,
  mode: 'merge' | 'replace' = 'merge'
): MCPServerConfig[] {
  // 버전 검증 (필요시 마이그레이션 로직 추가 가능)
  if (!data.version || !data.servers || !Array.isArray(data.servers)) {
    throw new Error('잘못된 가져오기 데이터 형식입니다.');
  }

  const now = Date.now();
  const importedServers: MCPServerConfig[] = data.servers.map((server) => ({
    ...server,
    id: generateId(),
    createdAt: now,
    updatedAt: now,
  }));

  if (mode === 'replace') {
    saveMCPServers(importedServers);
    return importedServers;
  }

  // merge 모드: 기존 서버와 병합 (이름 기준 중복 체크)
  const existingServers = loadMCPServers();
  const existingNames = new Set(existingServers.map((s) => s.name));

  const newServers = importedServers.filter((s) => !existingNames.has(s.name));
  const merged = [...existingServers, ...newServers];

  saveMCPServers(merged);
  return merged;
}

/**
 * 내보내기 데이터를 JSON 문자열로 변환
 */
export function exportToJSON(): string {
  const data = exportMCPServers();
  return JSON.stringify(data, null, 2);
}

/**
 * JSON 문자열에서 가져오기
 */
export function importFromJSON(
  jsonString: string,
  mode: 'merge' | 'replace' = 'merge'
): MCPServerConfig[] {
  try {
    const data = JSON.parse(jsonString) as MCPServerExport;
    return importMCPServers(data, mode);
  } catch (error) {
    if (error instanceof SyntaxError) {
      throw new Error('잘못된 JSON 형식입니다.');
    }
    throw error;
  }
}

/**
 * 파일로 내보내기 (브라우저 다운로드)
 */
export function downloadMCPServersAsFile(): void {
  if (typeof window === 'undefined') {
    return;
  }

  const json = exportToJSON();
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);

  const a = document.createElement('a');
  a.href = url;
  a.download = `mcp-servers-${new Date().toISOString().split('T')[0]}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * 연결된 서버 ID 목록 저장
 */
export function saveConnectedServers(serverIds: string[]): void {
  if (typeof window === 'undefined') {
    return;
  }

  try {
    localStorage.setItem(CONNECTED_SERVERS_KEY, JSON.stringify(serverIds));
  } catch (error) {
    console.error('연결된 서버 목록 저장 실패:', error);
  }
}

/**
 * 연결된 서버 ID 목록 로드
 */
export function loadConnectedServers(): string[] {
  if (typeof window === 'undefined') {
    return [];
  }

  try {
    const stored = localStorage.getItem(CONNECTED_SERVERS_KEY);
    if (!stored) {
      return [];
    }
    return JSON.parse(stored) as string[];
  } catch (error) {
    console.error('연결된 서버 목록 로드 실패:', error);
    return [];
  }
}

/**
 * 연결된 서버 ID 추가
 */
export function addConnectedServer(serverId: string): void {
  const connected = loadConnectedServers();
  if (!connected.includes(serverId)) {
    connected.push(serverId);
    saveConnectedServers(connected);
  }
}

/**
 * 연결된 서버 ID 제거
 */
export function removeConnectedServer(serverId: string): void {
  const connected = loadConnectedServers();
  const filtered = connected.filter((id) => id !== serverId);
  saveConnectedServers(filtered);
}

/**
 * 연결된 서버 목록 초기화
 */
export function clearConnectedServers(): void {
  if (typeof window === 'undefined') {
    return;
  }

  try {
    localStorage.removeItem(CONNECTED_SERVERS_KEY);
  } catch (error) {
    console.error('연결된 서버 목록 초기화 실패:', error);
  }
}
