import { NextRequest, NextResponse } from 'next/server';
import { MCPClientManager } from '@/lib/mcp/client-manager';
import type { MCPApiResponse, MCPResourceResult } from '@/lib/mcp/types';

interface ReadResourceRequest {
  serverId: string;
  uri: string;
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as ReadResourceRequest;

    if (!body.serverId) {
      return NextResponse.json<MCPApiResponse>(
        { success: false, error: '서버 ID가 필요합니다.' },
        { status: 400 }
      );
    }

    if (!body.uri) {
      return NextResponse.json<MCPApiResponse>(
        { success: false, error: '리소스 URI가 필요합니다.' },
        { status: 400 }
      );
    }

    const result = await MCPClientManager.readResource(body.serverId, body.uri);

    return NextResponse.json<MCPApiResponse<MCPResourceResult>>({
      success: true,
      data: result,
    });
  } catch (error) {
    console.error('MCP 리소스 읽기 오류:', error);
    const errorMessage = error instanceof Error ? error.message : '리소스 읽기에 실패했습니다.';

    return NextResponse.json<MCPApiResponse>(
      { success: false, error: errorMessage },
      { status: 500 }
    );
  }
}
