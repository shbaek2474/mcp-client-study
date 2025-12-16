'use client';

import { useState, useEffect, useRef } from 'react';

/**
 * 텍스트를 한 글자씩 타이핑하는 효과를 제공하는 커스텀 훅
 * @param text - 표시할 전체 텍스트
 * @param speed - 글자당 지연 시간 (밀리초), 기본값 30ms
 * @param enabled - 타이핑 효과 활성화 여부, 기본값 true
 * @returns 표시할 텍스트와 타이핑 완료 여부
 */
export function useTypingEffect(
  text: string,
  speed: number = 30,
  enabled: boolean = true
): { displayedText: string; isTyping: boolean } {
  const [displayedText, setDisplayedText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const indexRef = useRef(0);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    // 타이핑 효과가 비활성화되었거나 텍스트가 비어있으면 즉시 표시
    if (!enabled || !text) {
      setDisplayedText(text);
      setIsTyping(false);
      return;
    }

    // 텍스트가 변경되면 타이핑 효과 재시작
    setDisplayedText('');
    setIsTyping(true);
    indexRef.current = 0;

    const typeNextChar = () => {
      if (indexRef.current < text.length) {
        setDisplayedText(text.slice(0, indexRef.current + 1));
        indexRef.current += 1;
        timeoutRef.current = setTimeout(typeNextChar, speed);
      } else {
        setIsTyping(false);
      }
    };

    // 첫 글자 표시를 위한 초기 지연
    timeoutRef.current = setTimeout(typeNextChar, speed);

    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, [text, speed, enabled]);

  return { displayedText, isTyping };
}
