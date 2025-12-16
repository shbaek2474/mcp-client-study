import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * 스레드 제목 자동 생성
 * @param firstMessage - 첫 번째 메시지 텍스트
 * @returns 생성된 제목 (최대 30자)
 */
export function generateThreadTitle(firstMessage: string): string {
  const maxLength = 30;
  const cleaned = firstMessage.trim();
  if (cleaned.length <= maxLength) return cleaned;
  return cleaned.slice(0, maxLength) + '...';
}

/**
 * 날짜를 상대적인 시간 문자열로 변환
 * @param timestamp - 타임스탬프 (밀리초)
 * @returns 상대 시간 문자열
 */
export function formatRelativeTime(timestamp: number): string {
  const now = Date.now();
  const diff = now - timestamp;
  
  const seconds = Math.floor(diff / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);
  
  if (seconds < 60) return '방금 전';
  if (minutes < 60) return `${minutes}분 전`;
  if (hours < 24) return `${hours}시간 전`;
  if (days < 7) return `${days}일 전`;
  
  return new Date(timestamp).toLocaleDateString('ko-KR');
}
