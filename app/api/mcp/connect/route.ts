import { NextRequest, NextResponse } from 'next/server';
import { MCPClientManager } from '@/lib/mcp/client-manager';
import type { MCPServerConfig, MCPApiResponse } from '@/lib/mcp/types';

interface ConnectRequest {
  config: MCPServerConfig;
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as ConnectRequest;

    if (!body.config) {
      return NextResponse.json<MCPApiResponse>(
        { success: false, error: '서버 설정이 필요합니다.' },
        { status: 400 }
      );
    }

    const { config } = body;

    // 유효성 검사
    if (!config.id || !config.name || !config.type) {
      return NextResponse.json<MCPApiResponse>(
        { success: false, error: '필수 설정 값이 누락되었습니다.' },
        { status: 400 }
      );
    }

    if (config.type === 'stdio' && !config.command) {
      return NextResponse.json<MCPApiResponse>(
        { success: false, error: 'STDIO 타입에는 command가 필요합니다.' },
        { status: 400 }
      );
    }

    if (config.type === 'streamable-http' && !config.url) {
      return NextResponse.json<MCPApiResponse>(
        { success: false, error: 'HTTP 타입에는 URL이 필요합니다.' },
        { status: 400 }
      );
    }

    await MCPClientManager.connect(config);

    return NextResponse.json<MCPApiResponse>({
      success: true,
      data: { serverId: config.id, status: 'connected' },
    });
  } catch (error) {
    console.error('MCP 연결 오류:', error);
    const errorMessage = error instanceof Error ? error.message : '연결에 실패했습니다.';

    return NextResponse.json<MCPApiResponse>(
      { success: false, error: errorMessage },
      { status: 500 }
    );
  }
}
