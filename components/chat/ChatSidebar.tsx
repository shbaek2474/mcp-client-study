'use client';

import { ChatThread } from '@/types/chat';
import { formatRelativeTime } from '@/lib/utils';
import { Plus, Trash2, ChevronLeft, ChevronRight } from 'lucide-react';
import { useState } from 'react';

interface ChatSidebarProps {
  threads: ChatThread[];
  activeThreadId: string | null;
  onSelectThread: (threadId: string) => void;
  onNewThread: () => void;
  onDeleteThread: (threadId: string) => void;
  isOpen: boolean;
  onToggle: () => void;
}

export function ChatSidebar({
  threads,
  activeThreadId,
  onSelectThread,
  onNewThread,
  onDeleteThread,
  isOpen,
  onToggle,
}: ChatSidebarProps) {
  const [hoveredThreadId, setHoveredThreadId] = useState<string | null>(null);

  // 최신순 정렬
  const sortedThreads = [...threads].sort((a, b) => b.updatedAt - a.updatedAt);

  return (
    <>
      {/* 배경 dim - 모바일 전용 */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-30 md:hidden"
          onClick={onToggle}
          aria-label="사이드바 닫기"
        />
      )}

      {/* 사이드바 */}
      <div
        className={`
          bg-black border-r border-lime-700 transition-all duration-300 flex flex-col
          fixed md:relative inset-y-0 left-0 z-40
          w-[280px]
          ${isOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
          ${isOpen ? 'md:w-[280px]' : 'md:w-0 md:overflow-hidden'}
        `}
      >
        {/* 헤더 - 새 채팅 버튼 */}
            <div className="border-b border-lime-700 p-3">
              <button
                onClick={onNewThread}
                className="w-full px-3 py-2 border border-lime-700 text-lime-400 hover:bg-lime-900/30 transition-colors font-mono text-sm flex items-center justify-center gap-2"
              >
                <Plus size={16} />
                <span>[NEW] 새 채팅</span>
              </button>
            </div>

            {/* 스레드 목록 */}
            <div className="flex-1 overflow-y-auto">
              {sortedThreads.length === 0 ? (
                <div className="p-4 text-zinc-600 font-mono text-xs text-center">
                  <p>저장된 채팅이 없습니다.</p>
                  <p className="mt-2">새 채팅을 시작해보세요.</p>
                </div>
              ) : (
                <div className="py-2">
                  {sortedThreads.map((thread) => (
                    <div
                      key={thread.id}
                      className={`
                        relative px-3 py-2 mx-2 my-1 cursor-pointer transition-colors font-mono text-sm
                        ${
                          thread.id === activeThreadId
                            ? 'bg-lime-900/50 border border-lime-700'
                            : 'border border-transparent hover:bg-lime-900/20'
                        }
                      `}
                      onMouseEnter={() => setHoveredThreadId(thread.id)}
                      onMouseLeave={() => setHoveredThreadId(null)}
                      onClick={() => onSelectThread(thread.id)}
                    >
                      {/* 제목 */}
                      <div className="text-lime-400 truncate pr-8">
                        {thread.title}
                      </div>
                      
                      {/* 시간 */}
                      <div className="text-zinc-600 text-xs mt-1">
                        {formatRelativeTime(thread.updatedAt)}
                      </div>

                      {/* 메시지 개수 */}
                      <div className="text-zinc-600 text-xs">
                        {thread.messages.length}개 메시지
                      </div>

                      {/* 삭제 버튼 - hover 시 표시 */}
                      {hoveredThreadId === thread.id && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            if (confirm('이 채팅을 삭제하시겠습니까?')) {
                              onDeleteThread(thread.id);
                            }
                          }}
                          className="absolute top-2 right-2 p-1 text-red-500 hover:text-red-400 transition-colors"
                          aria-label="채팅 삭제"
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

        {/* 푸터 - 저장 경고 */}
        <div className="border-t border-lime-700 p-3">
          <div className="text-zinc-600 font-mono text-xs">
            <p className="text-yellow-600">⚠ 주의</p>
            <p className="mt-1">
              공용/공유 PC에서는 민감 정보 저장에 주의하세요.
            </p>
          </div>
        </div>
      </div>

      {/* 토글 버튼 - 데스크톱 전용 */}
      <button
        onClick={onToggle}
        className="hidden md:block absolute top-16 left-0 z-50 bg-black border border-lime-700 text-lime-400 hover:bg-lime-900/30 transition-all p-2"
        style={{
          left: isOpen ? '280px' : '0px',
          transition: 'left 0.3s',
        }}
        aria-label={isOpen ? '사이드바 숨기기' : '사이드바 표시'}
      >
        {isOpen ? <ChevronLeft size={16} /> : <ChevronRight size={16} />}
      </button>
    </>
  );
}
