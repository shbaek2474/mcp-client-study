import { NextRequest, NextResponse } from 'next/server';
import { MCPClientManager } from '@/lib/mcp/client-manager';
import type { MCPApiResponse, MCPPromptResult } from '@/lib/mcp/types';

interface GetPromptRequest {
  serverId: string;
  promptName: string;
  arguments?: Record<string, string>;
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as GetPromptRequest;

    if (!body.serverId) {
      return NextResponse.json<MCPApiResponse>(
        { success: false, error: '서버 ID가 필요합니다.' },
        { status: 400 }
      );
    }

    if (!body.promptName) {
      return NextResponse.json<MCPApiResponse>(
        { success: false, error: '프롬프트 이름이 필요합니다.' },
        { status: 400 }
      );
    }

    const result = await MCPClientManager.getPrompt(
      body.serverId,
      body.promptName,
      body.arguments
    );

    return NextResponse.json<MCPApiResponse<MCPPromptResult>>({
      success: true,
      data: result,
    });
  } catch (error) {
    console.error('MCP 프롬프트 가져오기 오류:', error);
    const errorMessage = error instanceof Error ? error.message : '프롬프트 가져오기에 실패했습니다.';

    return NextResponse.json<MCPApiResponse>(
      { success: false, error: errorMessage },
      { status: 500 }
    );
  }
}
