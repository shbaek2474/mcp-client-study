import { NextRequest, NextResponse } from 'next/server';
import { MCPClientManager } from '@/lib/mcp/client-manager';
import type { MCPApiResponse, MCPToolResult } from '@/lib/mcp/types';

interface ExecuteToolRequest {
  serverId: string;
  toolName: string;
  arguments?: Record<string, unknown>;
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as ExecuteToolRequest;

    if (!body.serverId) {
      return NextResponse.json<MCPApiResponse>(
        { success: false, error: '서버 ID가 필요합니다.' },
        { status: 400 }
      );
    }

    if (!body.toolName) {
      return NextResponse.json<MCPApiResponse>(
        { success: false, error: '도구 이름이 필요합니다.' },
        { status: 400 }
      );
    }

    const result = await MCPClientManager.callTool(
      body.serverId,
      body.toolName,
      body.arguments || {}
    );

    // 도구 실행 결과에 에러가 포함되어 있으면 200으로 반환하되 isError 플래그 확인
    // (MCP 서버가 에러를 결과로 반환하는 경우)
    return NextResponse.json<MCPApiResponse<MCPToolResult>>({
      success: true,
      data: result,
    });
  } catch (error) {
    console.error('MCP 도구 실행 오류:', error);
    
    // 에러 메시지 추출 (다양한 에러 형식 지원)
    let errorMessage = '도구 실행에 실패했습니다.';
    if (error && typeof error === 'object') {
      if ('message' in error) {
        errorMessage = String(error.message);
      } else if ('toString' in error) {
        errorMessage = error.toString();
      }
    } else if (typeof error === 'string') {
      errorMessage = error;
    } else if (error instanceof Error) {
      errorMessage = error.message;
    }

    return NextResponse.json<MCPApiResponse>(
      { success: false, error: errorMessage },
      { status: 500 }
    );
  }
}
