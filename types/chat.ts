export type MessageRole = 'user' | 'model';

/**
 * 함수 호출 정보
 */
export interface FunctionCall {
  name: string;
  args: Record<string, unknown>;
}

/**
 * 함수 호출 결과
 */
export interface FunctionResult {
  name: string;
  result: string;
  isError?: boolean;
}

export interface Message {
  role: MessageRole;
  text: string;
  timestamp: number;
  /** 함수 호출 정보 (AI가 도구를 사용할 때) */
  functionCalls?: FunctionCall[];
  /** 함수 호출 결과 (도구 실행 후) */
  functionResults?: FunctionResult[];
}

export interface ChatSession {
  messages: Message[];
  createdAt: number;
  updatedAt: number;
}

export interface ChatThread {
  id: string;
  title: string;
  messages: Message[];
  createdAt: number;
  updatedAt: number;
}

export interface ChatHistory {
  threads: ChatThread[];
  activeThreadId: string | null;
}

