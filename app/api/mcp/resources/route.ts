import { NextRequest, NextResponse } from 'next/server';
import { MCPClientManager } from '@/lib/mcp/client-manager';
import type { MCPApiResponse, MCPResource } from '@/lib/mcp/types';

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

    const resources = await MCPClientManager.listResources(serverId);

    return NextResponse.json<MCPApiResponse<MCPResource[]>>({
      success: true,
      data: resources,
    });
  } catch (error) {
    console.error('MCP 리소스 목록 조회 오류:', error);
    const errorMessage = error instanceof Error ? error.message : '리소스 목록 조회에 실패했습니다.';

    return NextResponse.json<MCPApiResponse>(
      { success: false, error: errorMessage },
      { status: 500 }
    );
  }
}
