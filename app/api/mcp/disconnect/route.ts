import { NextRequest, NextResponse } from 'next/server';
import { MCPClientManager } from '@/lib/mcp/client-manager';
import type { MCPApiResponse } from '@/lib/mcp/types';

interface DisconnectRequest {
  serverId: string;
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as DisconnectRequest;

    if (!body.serverId) {
      return NextResponse.json<MCPApiResponse>(
        { success: false, error: '서버 ID가 필요합니다.' },
        { status: 400 }
      );
    }

    await MCPClientManager.disconnect(body.serverId);

    return NextResponse.json<MCPApiResponse>({
      success: true,
      data: { serverId: body.serverId, status: 'disconnected' },
    });
  } catch (error) {
    console.error('MCP 연결 해제 오류:', error);
    const errorMessage = error instanceof Error ? error.message : '연결 해제에 실패했습니다.';

    return NextResponse.json<MCPApiResponse>(
      { success: false, error: errorMessage },
      { status: 500 }
    );
  }
}
