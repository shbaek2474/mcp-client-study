'use client';

import { useState, useEffect, useCallback } from 'react';
import { MessageList } from '@/components/chat/MessageList';
import { ChatInput } from '@/components/chat/ChatInput';
import { ChatSidebar } from '@/components/chat/ChatSidebar';
import { Message, ChatThread } from '@/types/chat';
import {
  loadChatHistory,
  saveChatHistory,
  createNewThread,
  deleteThread,
} from '@/lib/storage';
import { generateThreadTitle } from '@/lib/utils';
import { Trash2, Menu, Server } from 'lucide-react';
import Link from 'next/link';
import { useMCP } from '@/contexts/MCPContext';

export default function Home() {
  const [threads, setThreads] = useState<ChatThread[]>([]);
  const [activeThreadId, setActiveThreadId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [useMCPTools, setUseMCPTools] = useState(true); // MCP 도구 사용 여부
  
  // MCP 연결 상태
  const { servers } = useMCP();
  const connectedServersCount = servers.filter((s) => s.status === 'connected').length;

  // 화면 크기에 따른 초기 사이드바 상태 설정 및 모바일 높이 고정
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 768) {
        setSidebarOpen(true);
      } else {
        setSidebarOpen(false);
      }
      
      // 모바일에서 실제 화면 높이를 CSS 변수로 설정
      if (typeof window !== 'undefined') {
        const vh = window.innerHeight * 0.01;
        document.documentElement.style.setProperty('--vh', `${vh}px`);
      }
    };

    handleResize(); // 초기 실행
    window.addEventListener('resize', handleResize);
    window.addEventListener('orientationchange', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', handleResize);
    };
  }, []);

  // 초기 로드: 히스토리 및 활성 스레드 불러오기
  useEffect(() => {
    const history = loadChatHistory();
    setThreads(history.threads);
    setActiveThreadId(history.activeThreadId);

    if (history.activeThreadId) {
      const activeThread = history.threads.find(
        (t) => t.id === history.activeThreadId
      );
      if (activeThread) {
        setMessages(activeThread.messages);
      }
    }
  }, []);

  // 메시지 변경 시 현재 활성 스레드 저장
  useEffect(() => {
    if (!activeThreadId) return;

    const history = loadChatHistory();
    const threadIndex = history.threads.findIndex((t) => t.id === activeThreadId);

    if (threadIndex >= 0) {
      history.threads[threadIndex].messages = messages;
      history.threads[threadIndex].updatedAt = Date.now();

      // 첫 메시지 전송 시 제목 자동 생성
      if (
        messages.length === 2 &&
        messages[0].role === 'user' &&
        history.threads[threadIndex].title === '새 채팅'
      ) {
        history.threads[threadIndex].title = generateThreadTitle(
          messages[0].text
        );
      }

      saveChatHistory(history);
      setThreads([...history.threads]);
    }
  }, [messages, activeThreadId]);

  // 새 채팅 시작
  const handleNewThread = useCallback(() => {
    const newThread = createNewThread();
    const history = loadChatHistory();
    history.threads.unshift(newThread);
    history.activeThreadId = newThread.id;
    saveChatHistory(history);

    setThreads([...history.threads]);
    setActiveThreadId(newThread.id);
    setMessages([]);
    setError(null);
  }, []);

  // 스레드 선택
  const handleSelectThread = useCallback((threadId: string) => {
    const history = loadChatHistory();
    const thread = history.threads.find((t) => t.id === threadId);

    if (thread) {
      history.activeThreadId = threadId;
      saveChatHistory(history);

      setActiveThreadId(threadId);
      setMessages(thread.messages);
      setError(null);
    }
  }, []);

  // 스레드 삭제
  const handleDeleteThread = useCallback((threadId: string) => {
    deleteThread(threadId);
    const history = loadChatHistory();

    setThreads([...history.threads]);
    setActiveThreadId(history.activeThreadId);

    if (history.activeThreadId) {
      const activeThread = history.threads.find(
        (t) => t.id === history.activeThreadId
      );
      setMessages(activeThread?.messages || []);
    } else {
      setMessages([]);
    }
  }, []);

  // 현재 채팅 삭제
  const handleClearChat = useCallback(() => {
    if (!activeThreadId) return;

    if (confirm('현재 채팅을 삭제하시겠습니까?')) {
      handleDeleteThread(activeThreadId);
    }
  }, [activeThreadId, handleDeleteThread]);

  // 메시지 전송
  const handleSendMessage = useCallback(
    async (text: string) => {
      setError(null);

      // 활성 스레드가 없으면 새로 생성
      let currentThreadId = activeThreadId;
      if (!currentThreadId) {
        const newThread = createNewThread();
        const history = loadChatHistory();
        history.threads.unshift(newThread);
        history.activeThreadId = newThread.id;
        saveChatHistory(history);

        setThreads([...history.threads]);
        setActiveThreadId(newThread.id);
        currentThreadId = newThread.id;
      }

      // 사용자 메시지 추가
      const userMessage: Message = {
        role: 'user',
        text,
        timestamp: Date.now(),
      };

      setMessages((prev) => [...prev, userMessage]);
      setIsLoading(true);

      try {
        // API 호출 - 현재 메시지 히스토리 포함
        const response = await fetch('/api/chat', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            messages: [...messages, userMessage].map((m) => ({
              role: m.role,
              text: m.text,
            })),
            useMCPTools,
          }),
        });

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.error || '응답을 받을 수 없습니다.');
        }

        // SSE 스트림 처리
        const reader = response.body?.getReader();
        const decoder = new TextDecoder();
        let aiMessageText = '';
        let functionCalls: Array<{ name: string; args: Record<string, unknown> }> = [];
        let functionResults: Array<{ name: string; result: string; isError?: boolean }> = [];

        if (reader) {
          const aiMessage: Message = {
            role: 'model',
            text: '',
            timestamp: Date.now(),
            functionCalls: [],
            functionResults: [],
          };

          setMessages((prev) => [...prev, aiMessage]);

          while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            const chunk = decoder.decode(value);
            const lines = chunk.split('\n');

            for (const line of lines) {
              if (line.startsWith('data: ')) {
                const data = line.slice(6).trim();
                if (!data) continue;

                try {
                  const parsed = JSON.parse(data);

                  if (parsed.type === 'text' && parsed.data?.text) {
                    aiMessageText += parsed.data.text;
                    setMessages((prev) => {
                      const newMessages = [...prev];
                      newMessages[newMessages.length - 1] = {
                        ...aiMessage,
                        text: aiMessageText,
                        functionCalls,
                        functionResults,
                      };
                      return newMessages;
                    });
                  } else if (parsed.type === 'function_call_start' && parsed.data) {
                    functionCalls.push({
                      name: parsed.data.name,
                      args: parsed.data.args,
                    });
                    setMessages((prev) => {
                      const newMessages = [...prev];
                      newMessages[newMessages.length - 1] = {
                        ...aiMessage,
                        text: aiMessageText,
                        functionCalls,
                        functionResults,
                      };
                      return newMessages;
                    });
                  } else if (parsed.type === 'function_call_result' && parsed.data) {
                    functionResults.push({
                      name: parsed.data.name,
                      result: parsed.data.result,
                      isError: parsed.data.isError,
                    });
                    setMessages((prev) => {
                      const newMessages = [...prev];
                      newMessages[newMessages.length - 1] = {
                        ...aiMessage,
                        text: aiMessageText,
                        functionCalls,
                        functionResults,
                      };
                      return newMessages;
                    });
                  } else if (parsed.type === 'done') {
                    break;
                  } else if (parsed.type === 'error') {
                    throw new Error(parsed.data?.message || '스트림 처리 중 오류');
                  }
                } catch (e) {
                  console.error('Failed to parse SSE data:', e);
                }
              }
            }
          }
        }
      } catch (err) {
        console.error('Error sending message:', err);
        setError(
          err instanceof Error ? err.message : '알 수 없는 오류가 발생했습니다.'
        );
      } finally {
        setIsLoading(false);
      }
    },
    [messages, activeThreadId]
  );

  return (
    <div 
      className="flex bg-black text-lime-400 relative overflow-hidden touch-pan-y" 
      style={{ 
        touchAction: 'pan-y', 
        overscrollBehavior: 'none',
        height: 'calc(var(--vh, 1vh) * 100)' // JavaScript로 계산된 높이 사용
      }}
    >
      {/* 사이드바 */}
      <ChatSidebar
        threads={threads}
        activeThreadId={activeThreadId}
        onSelectThread={handleSelectThread}
        onNewThread={handleNewThread}
        onDeleteThread={handleDeleteThread}
        isOpen={sidebarOpen}
        onToggle={() => setSidebarOpen(!sidebarOpen)}
      />

      {/* 메인 컨텐츠 */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* 헤더 */}
        <header className="border-b border-lime-700 bg-black py-2">
          <div className="flex items-center justify-between px-2 sm:px-4 font-mono">
            {/* 왼쪽: 햄버거 메뉴 (모바일) + 제목 */}
            <div className="flex items-center gap-2">
              {/* 햄버거 메뉴 - 모바일 전용 */}
              <button
                onClick={() => setSidebarOpen(!sidebarOpen)}
                className="md:hidden p-1 text-lime-400 hover:bg-lime-900/30 transition-colors"
                aria-label="메뉴 열기"
              >
                <Menu size={20} />
              </button>
              
              <span className="text-lime-400 font-bold text-xs sm:text-sm">
                <span className="hidden sm:inline">MS-DOS AI CHAT v2.0</span>
                <span className="sm:hidden">AI CHAT</span>
              </span>
              
              <span className="text-zinc-600 text-[10px] hidden sm:inline">
                [GEMINI-2.5-FLASH]
              </span>
              
              {/* 활성 스레드 제목 - 데스크톱 전용 */}
              {activeThreadId && (
                <span className="text-zinc-600 text-xs hidden lg:inline truncate max-w-[200px]">
                  | {threads.find((t) => t.id === activeThreadId)?.title || ''}
                </span>
              )}
            </div>
            
            {/* 오른쪽: MCP 도구 토글 + MCP 관리 + 삭제 버튼 */}
            <div className="flex items-center gap-2">
              {/* MCP 도구 토글 */}
              {connectedServersCount > 0 && (
                <button
                  onClick={() => setUseMCPTools(!useMCPTools)}
                  className={`px-2 sm:px-3 py-1 text-xs border transition-colors flex items-center gap-1 ${
                    useMCPTools
                      ? 'border-lime-700 text-lime-400 bg-lime-900/30'
                      : 'border-zinc-700 text-zinc-500 hover:border-zinc-600'
                  }`}
                  aria-label="MCP 도구 토글"
                  title={useMCPTools ? 'MCP 도구 활성화됨' : 'MCP 도구 비활성화됨'}
                >
                  <span className="text-[10px] sm:text-xs">
                    {useMCPTools ? '[ON]' : '[OFF]'} <span className="hidden sm:inline">도구</span>
                  </span>
                </button>
              )}
              
              <Link
                href="/mcp"
                className="px-2 sm:px-3 py-1 text-xs border border-lime-700 text-lime-400 hover:bg-lime-900/30 transition-colors flex items-center gap-1"
                aria-label="MCP 서버 관리"
              >
                <Server size={12} className="sm:hidden" />
                <Server size={14} className="hidden sm:inline" />
                <span className="hidden sm:inline">[MCP]</span>
                {connectedServersCount > 0 && (
                  <span className="text-[10px] bg-lime-700 text-black px-1 rounded">
                    {connectedServersCount}
                  </span>
                )}
              </Link>
              
              <button
                onClick={handleClearChat}
                disabled={!activeThreadId}
                className="px-2 sm:px-3 py-1 text-xs border border-lime-700 text-lime-400 hover:bg-lime-900/30 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1"
                aria-label="현재 채팅 삭제"
              >
                <Trash2 size={12} className="sm:hidden" />
                <Trash2 size={14} className="hidden sm:inline" />
                <span className="hidden sm:inline">[DEL] 삭제</span>
              </button>
            </div>
          </div>
        </header>

        {/* 에러 메시지 */}
        {error && (
          <div className="bg-red-950/50 border border-red-700 text-red-400 px-4 py-2 font-mono text-xs">
            <p className="font-bold">ERROR: SYSTEM FAILURE</p>
            <p className="mt-1">&gt;&gt; {error}</p>
          </div>
        )}

        {/* 메시지 리스트 */}
        <div className="flex-1 overflow-hidden bg-black">
          {!activeThreadId && messages.length === 0 ? (
            <div className="flex items-center justify-center h-full px-4">
              <div className="text-center font-mono">
                <p className="text-lime-400 text-base sm:text-lg mb-2">
                  MS-DOS AI CHAT v2.0
                </p>
                <p className="text-zinc-600 text-xs sm:text-sm">
                  새 채팅을 시작하거나 기존 채팅을 선택하세요.
                </p>
                <button
                  onClick={handleNewThread}
                  className="mt-4 px-3 sm:px-4 py-2 border border-lime-700 text-lime-400 hover:bg-lime-900/30 transition-colors text-sm"
                >
                  [NEW] 새 채팅 시작
                </button>
              </div>
            </div>
          ) : (
            <MessageList messages={messages} isStreaming={isLoading} />
          )}
        </div>

        {/* 입력창 */}
        <ChatInput onSend={handleSendMessage} disabled={isLoading} />
      </div>
    </div>
  );
}
