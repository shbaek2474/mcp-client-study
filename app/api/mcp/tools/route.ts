import { NextRequest, NextResponse } from 'next/server';
import { MCPClientManager } from '@/lib/mcp/client-manager';
import type { MCPApiResponse, MCPTool } from '@/lib/mcp/types';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const serverId = searchParams.get('serverId');

    if (!serverId) {
      return NextResponse.json<MCPApiResponse>(
        { success: false, error: '서버 ID가 필요합니다.' },
        { status: 400 }
      );
    }

    const tools = await MCPClientManager.listTools(serverId);

    return NextResponse.json<MCPApiResponse<MCPTool[]>>({
      success: true,
      data: tools,
    });
  } catch (error) {
    console.error('MCP 도구 목록 조회 오류:', error);
    const errorMessage = error instanceof Error ? error.message : '도구 목록 조회에 실패했습니다.';

    return NextResponse.json<MCPApiResponse>(
      { success: false, error: errorMessage },
      { status: 500 }
    );
  }
}
