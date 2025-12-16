/**
 * MCP 서버 설정 타입
 */
export interface MCPServerConfig {
  /** 고유 식별자 */
  id: string;
  /** 서버 이름 (표시용) */
  name: string;
  /** 전송 타입 */
  type: 'stdio' | 'streamable-http';
  /** STDIO: 실행할 명령어 */
  command?: string;
  /** STDIO: 명령어 인자 */
  args?: string[];
  /** STDIO: 환경 변수 */
  env?: Record<string, string>;
  /** HTTP: 서버 URL */
  url?: string;
  /** 생성 시간 */
  createdAt: number;
  /** 수정 시간 */
  updatedAt: number;
}

/**
 * MCP 서버 연결 상태
 */
export type MCPConnectionStatus = 'disconnected' | 'connecting' | 'connected' | 'error';

/**
 * 연결 상태를 포함한 서버 정보
 */
export interface MCPServerState {
  config: MCPServerConfig;
  status: MCPConnectionStatus;
  error?: string;
}

/**
 * MCP Tool 정보
 */
export interface MCPTool {
  name: string;
  description?: string;
  inputSchema?: Record<string, unknown>;
}

/**
 * MCP Prompt 정보
 */
export interface MCPPrompt {
  name: string;
  description?: string;
  arguments?: MCPPromptArgument[];
}

export interface MCPPromptArgument {
  name: string;
  description?: string;
  required?: boolean;
}

/**
 * MCP Resource 정보
 */
export interface MCPResource {
  uri: string;
  name: string;
  description?: string;
  mimeType?: string;
}

/**
 * Tool 실행 결과
 */
export interface MCPToolResult {
  content: MCPContent[];
  isError?: boolean;
}

/**
 * MCP Content 타입
 */
export interface MCPContent {
  type: 'text' | 'image' | 'resource';
  text?: string;
  data?: string;
  mimeType?: string;
  uri?: string;
}

/**
 * Prompt 메시지
 */
export interface MCPPromptMessage {
  role: 'user' | 'assistant';
  content: MCPContent;
}

/**
 * Prompt 가져오기 결과
 */
export interface MCPPromptResult {
  description?: string;
  messages: MCPPromptMessage[];
}

/**
 * Resource 읽기 결과
 */
export interface MCPResourceResult {
  contents: MCPResourceContent[];
}

export interface MCPResourceContent {
  uri: string;
  mimeType?: string;
  text?: string;
  blob?: string;
}

/**
 * 서버 설정 내보내기/가져오기 형식
 */
export interface MCPServerExport {
  version: string;
  exportedAt: number;
  servers: Omit<MCPServerConfig, 'id' | 'createdAt' | 'updatedAt'>[];
}

/**
 * API 응답 타입
 */
export interface MCPApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
}

/**
 * 서버 상태 응답
 */
export interface MCPStatusResponse {
  serverId: string;
  status: MCPConnectionStatus;
  error?: string;
}

/**
 * 서버 기능 목록 응답
 */
export interface MCPCapabilitiesResponse {
  tools: MCPTool[];
  prompts: MCPPrompt[];
  resources: MCPResource[];
}
