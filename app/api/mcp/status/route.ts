import { NextRequest, NextResponse } from 'next/server';
import { MCPClientManager } from '@/lib/mcp/client-manager';
import type { MCPApiResponse, MCPStatusResponse } from '@/lib/mcp/types';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const serverId = searchParams.get('serverId');

    if (serverId) {
      // 특정 서버 상태 조회
      const status = MCPClientManager.getStatus(serverId);
      return NextResponse.json<MCPApiResponse<MCPStatusResponse>>({
        success: true,
        data: { serverId, ...status },
      });
    }

    // 모든 서버 상태 조회
    const allStatuses = MCPClientManager.getAllStatuses();
    const statusList: MCPStatusResponse[] = [];

    for (const [id, status] of allStatuses) {
      statusList.push({ serverId: id, ...status });
    }

    return NextResponse.json<MCPApiResponse<MCPStatusResponse[]>>({
      success: true,
      data: statusList,
    });
  } catch (error) {
    console.error('MCP 상태 조회 오류:', error);
    const errorMessage = error instanceof Error ? error.message : '상태 조회에 실패했습니다.';

    return NextResponse.json<MCPApiResponse>(
      { success: false, error: errorMessage },
      { status: 500 }
    );
  }
}
