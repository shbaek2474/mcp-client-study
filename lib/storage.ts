import { ChatSession, Message, ChatThread, ChatHistory } from '@/types/chat';

const OLD_STORAGE_KEY = 'chat-session';
const STORAGE_KEY = 'chat-history';

/**
 * UUID 생성 (브라우저 호환성 고려)
 */
function generateId(): string {
  // 최신 브라우저에서 crypto.randomUUID() 지원 확인
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  
  // 폴백: RFC4122 호환 UUID v4 생성
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

/**
 * 스레드 제목 자동 생성
 */
function generateThreadTitle(firstMessage: string): string {
  const maxLength = 30;
  const cleaned = firstMessage.trim();
  if (cleaned.length <= maxLength) return cleaned;
  return cleaned.slice(0, maxLength) + '...';
}

/**
 * 기존 단일 세션 마이그레이션
 */
function migrateOldSession(): ChatHistory | null {
  if (typeof window === 'undefined') return null;

  try {
    const oldSession = localStorage.getItem(OLD_STORAGE_KEY);
    if (!oldSession) return null;

    const parsed = JSON.parse(oldSession) as ChatSession;
    const thread: ChatThread = {
      id: generateId(),
      title: parsed.messages[0]?.text 
        ? generateThreadTitle(parsed.messages[0].text) 
        : '이전 채팅',
      messages: parsed.messages,
      createdAt: parsed.createdAt,
      updatedAt: parsed.updatedAt,
    };

    const history: ChatHistory = {
      threads: [thread],
      activeThreadId: thread.id,
    };

    localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
    localStorage.removeItem(OLD_STORAGE_KEY);
    
    console.log('Migrated old session to new format');
    return history;
  } catch (error) {
    console.error('Failed to migrate old session:', error);
    return null;
  }
}

/**
 * LocalStorage에서 채팅 히스토리를 로드합니다.
 */
export function loadChatHistory(): ChatHistory {
  if (typeof window === 'undefined') {
    return { threads: [], activeThreadId: null };
  }

  try {
    // 기존 세션 마이그레이션 시도
    const migrated = migrateOldSession();
    if (migrated) {
      return migrated;
    }

    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) {
      return { threads: [], activeThreadId: null };
    }

    const history = JSON.parse(stored) as ChatHistory;
    return history;
  } catch (error) {
    console.error('Failed to load chat history:', error);
    return { threads: [], activeThreadId: null };
  }
}

/**
 * 채팅 히스토리를 LocalStorage에 저장합니다.
 */
export function saveChatHistory(history: ChatHistory): void {
  if (typeof window === 'undefined') {
    return;
  }

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
  } catch (error) {
    console.error('Failed to save chat history:', error);
  }
}

/**
 * 새 채팅 스레드를 생성합니다.
 */
export function createNewThread(): ChatThread {
  const now = Date.now();
  return {
    id: generateId(),
    title: '새 채팅',
    messages: [],
    createdAt: now,
    updatedAt: now,
  };
}

/**
 * 특정 스레드를 가져옵니다.
 */
export function getThread(threadId: string): ChatThread | null {
  const history = loadChatHistory();
  return history.threads.find(t => t.id === threadId) || null;
}

/**
 * 모든 스레드를 가져옵니다.
 */
export function getAllThreads(): ChatThread[] {
  const history = loadChatHistory();
  return history.threads;
}

/**
 * 스레드를 저장합니다.
 */
export function saveThread(thread: ChatThread): void {
  const history = loadChatHistory();
  const index = history.threads.findIndex(t => t.id === thread.id);
  
  if (index >= 0) {
    history.threads[index] = thread;
  } else {
    history.threads.push(thread);
  }
  
  saveChatHistory(history);
}

/**
 * 스레드를 삭제합니다.
 */
export function deleteThread(threadId: string): void {
  const history = loadChatHistory();
  history.threads = history.threads.filter(t => t.id !== threadId);
  
  if (history.activeThreadId === threadId) {
    history.activeThreadId = history.threads.length > 0 ? history.threads[0].id : null;
  }
  
  saveChatHistory(history);
}

/**
 * 활성 스레드를 설정합니다.
 */
export function setActiveThread(threadId: string): void {
  const history = loadChatHistory();
  history.activeThreadId = threadId;
  saveChatHistory(history);
}

/**
 * 스레드 제목을 업데이트합니다.
 */
export function updateThreadTitle(threadId: string, title: string): void {
  const history = loadChatHistory();
  const thread = history.threads.find(t => t.id === threadId);
  
  if (thread) {
    thread.title = title;
    thread.updatedAt = Date.now();
    saveChatHistory(history);
  }
}

// 레거시 함수 - 하위 호환성을 위해 유지
export function loadChatSession(): ChatSession | null {
  const history = loadChatHistory();
  if (!history.activeThreadId) return null;
  
  const thread = history.threads.find(t => t.id === history.activeThreadId);
  if (!thread) return null;
  
  return {
    messages: thread.messages,
    createdAt: thread.createdAt,
    updatedAt: thread.updatedAt,
  };
}

export function saveChatSession(
  messages: Message[],
  _existingSession?: ChatSession | null
): void {
  const history = loadChatHistory();
  
  if (history.activeThreadId) {
    const thread = history.threads.find(t => t.id === history.activeThreadId);
    if (thread) {
      thread.messages = messages;
      thread.updatedAt = Date.now();
      saveChatHistory(history);
    }
  }
}

export function clearChatSession(): void {
  const history = loadChatHistory();
  if (history.activeThreadId) {
    deleteThread(history.activeThreadId);
  }
}

