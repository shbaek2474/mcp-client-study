import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import type {
  MCPServerConfig,
  MCPConnectionStatus,
  MCPTool,
  MCPPrompt,
  MCPResource,
  MCPToolResult,
  MCPPromptResult,
  MCPResourceResult,
} from './types';

/**
 * 클라이언트 인스턴스와 상태를 저장하는 구조
 */
interface ClientInstance {
  client: Client;
  status: MCPConnectionStatus;
  error?: string;
}

/**
 * 싱글톤 MCP Client 관리자
 * 서버별로 Client 인스턴스를 관리합니다.
 */
class MCPClientManagerClass {
  private clients: Map<string, ClientInstance> = new Map();

  /**
   * MCP 서버에 연결
   */
  async connect(config: MCPServerConfig): Promise<void> {
    // 이미 연결된 경우 먼저 해제
    if (this.clients.has(config.id)) {
      await this.disconnect(config.id);
    }

    const client = new Client({
      name: 'mcp-client-app',
      version: '1.0.0',
    });

    // 상태를 connecting으로 설정
    this.clients.set(config.id, {
      client,
      status: 'connecting',
    });

    try {
      let transport;

      if (config.type === 'stdio') {
        if (!config.command) {
          throw new Error('STDIO 타입에는 command가 필요합니다.');
        }

        transport = new StdioClientTransport({
          command: config.command,
          args: config.args || [],
          env: config.env,
        });
      } else if (config.type === 'streamable-http') {
        if (!config.url) {
          throw new Error('HTTP 타입에는 url이 필요합니다.');
        }

        transport = new StreamableHTTPClientTransport(new URL(config.url));
      } else {
        throw new Error(`지원하지 않는 전송 타입: ${config.type}`);
      }

      await client.connect(transport);

      // 연결 성공
      this.clients.set(config.id, {
        client,
        status: 'connected',
      });
    } catch (error) {
      // 연결 실패
      const errorMessage = error instanceof Error ? error.message : '알 수 없는 오류';
      this.clients.set(config.id, {
        client,
        status: 'error',
        error: errorMessage,
      });
      throw error;
    }
  }

  /**
   * MCP 서버 연결 해제
   */
  async disconnect(serverId: string): Promise<void> {
    const instance = this.clients.get(serverId);
    if (!instance) return;

    try {
      await instance.client.close();
    } catch (error) {
      console.error(`서버 ${serverId} 연결 해제 중 오류:`, error);
    } finally {
      this.clients.delete(serverId);
    }
  }

  /**
   * 서버 연결 상태 조회
   */
  getStatus(serverId: string): { status: MCPConnectionStatus; error?: string } {
    const instance = this.clients.get(serverId);
    if (!instance) {
      return { status: 'disconnected' };
    }
    return { status: instance.status, error: instance.error };
  }

  /**
   * 모든 서버 상태 조회
   */
  getAllStatuses(): Map<string, { status: MCPConnectionStatus; error?: string }> {
    const statuses = new Map<string, { status: MCPConnectionStatus; error?: string }>();
    for (const [serverId, instance] of this.clients) {
      statuses.set(serverId, { status: instance.status, error: instance.error });
    }
    return statuses;
  }

  /**
   * 연결된 클라이언트 가져오기
   */
  private getConnectedClient(serverId: string): Client {
    const instance = this.clients.get(serverId);
    if (!instance) {
      throw new Error(`서버 ${serverId}가 연결되어 있지 않습니다.`);
    }
    if (instance.status !== 'connected') {
      throw new Error(`서버 ${serverId}가 연결 상태가 아닙니다. 현재 상태: ${instance.status}`);
    }
    return instance.client;
  }

  /**
   * Method not found 에러인지 확인
   * MCP 프로토콜에서 -32601은 "Method not found" 에러 코드
   */
  private isMethodNotFoundError(error: unknown): boolean {
    if (error && typeof error === 'object' && 'code' in error) {
      return (error as { code: number }).code === -32601;
    }
    return false;
  }

  /**
   * 도구 목록 조회
   * 서버가 tools를 지원하지 않으면 빈 배열 반환
   */
  async listTools(serverId: string): Promise<MCPTool[]> {
    const client = this.getConnectedClient(serverId);
    try {
      const result = await client.listTools();
      return result.tools.map((tool) => ({
        name: tool.name,
        description: tool.description,
        inputSchema: tool.inputSchema as Record<string, unknown> | undefined,
      }));
    } catch (error) {
      // Method not found (-32601) 에러는 서버가 해당 기능을 지원하지 않음
      if (this.isMethodNotFoundError(error)) {
        return [];
      }
      throw error;
    }
  }

  /**
   * 도구 실행
   */
  async callTool(
    serverId: string,
    toolName: string,
    args: Record<string, unknown>
  ): Promise<MCPToolResult> {
    const client = this.getConnectedClient(serverId);
    
    try {
      const result = await client.callTool({
        name: toolName,
        arguments: args,
      });

      return {
        content: (result.content as Array<{ type: string; text?: string; data?: string; mimeType?: string }>).map((c) => ({
          type: c.type as 'text' | 'image' | 'resource',
          text: c.text,
          data: c.data,
          mimeType: c.mimeType,
        })),
        isError: result.isError as boolean | undefined,
      };
    } catch (error) {
      // MCP 서버에서 발생한 에러를 사용자 친화적인 메시지로 변환
      let errorMessage = '도구 실행 중 오류가 발생했습니다.';
      
      if (error && typeof error === 'object') {
        // MCP SDK의 McpError 객체 처리
        if ('code' in error && 'message' in error) {
          errorMessage = String(error.message);
        } else if ('message' in error) {
          errorMessage = String(error.message);
        } else if ('toString' in error) {
          errorMessage = error.toString();
        }
      } else if (typeof error === 'string') {
        errorMessage = error;
      } else if (error instanceof Error) {
        errorMessage = error.message;
      }
      
      // 에러를 결과로 반환 (예외를 던지지 않고)
      return {
        content: [
          {
            type: 'text' as const,
            text: `오류: ${errorMessage}`,
          },
        ],
        isError: true,
      };
    }
  }

  /**
   * 프롬프트 목록 조회
   * 서버가 prompts를 지원하지 않으면 빈 배열 반환
   */
  async listPrompts(serverId: string): Promise<MCPPrompt[]> {
    const client = this.getConnectedClient(serverId);
    try {
      const result = await client.listPrompts();
      return result.prompts.map((prompt) => ({
        name: prompt.name,
        description: prompt.description,
        arguments: prompt.arguments?.map((arg) => ({
          name: arg.name,
          description: arg.description,
          required: arg.required,
        })),
      }));
    } catch (error) {
      // Method not found (-32601) 에러는 서버가 해당 기능을 지원하지 않음
      if (this.isMethodNotFoundError(error)) {
        return [];
      }
      throw error;
    }
  }

  /**
   * 프롬프트 가져오기
   */
  async getPrompt(
    serverId: string,
    promptName: string,
    args?: Record<string, string>
  ): Promise<MCPPromptResult> {
    const client = this.getConnectedClient(serverId);
    
    try {
      const result = await client.getPrompt({
        name: promptName,
        arguments: args,
      });

      return {
        description: result.description,
        messages: result.messages.map((msg) => ({
          role: msg.role,
          content: {
            type: (msg.content as { type: string }).type as 'text' | 'image' | 'resource',
            text: (msg.content as { text?: string }).text,
          },
        })),
      };
    } catch (error) {
      // 에러 메시지 추출
      let errorMessage = '프롬프트 가져오기 중 오류가 발생했습니다.';
      
      if (error && typeof error === 'object') {
        if ('code' in error && 'message' in error) {
          errorMessage = String(error.message);
        } else if ('message' in error) {
          errorMessage = String(error.message);
        } else if ('toString' in error) {
          errorMessage = error.toString();
        }
      } else if (typeof error === 'string') {
        errorMessage = error;
      } else if (error instanceof Error) {
        errorMessage = error.message;
      }
      
      throw new Error(errorMessage);
    }
  }

  /**
   * 리소스 목록 조회
   * 서버가 resources를 지원하지 않으면 빈 배열 반환
   */
  async listResources(serverId: string): Promise<MCPResource[]> {
    const client = this.getConnectedClient(serverId);
    try {
      const result = await client.listResources();
      return result.resources.map((resource) => ({
        uri: resource.uri,
        name: resource.name,
        description: resource.description,
        mimeType: resource.mimeType,
      }));
    } catch (error) {
      // Method not found (-32601) 에러는 서버가 해당 기능을 지원하지 않음
      if (this.isMethodNotFoundError(error)) {
        return [];
      }
      throw error;
    }
  }

  /**
   * 리소스 읽기
   */
  async readResource(serverId: string, uri: string): Promise<MCPResourceResult> {
    const client = this.getConnectedClient(serverId);
    
    try {
      const result = await client.readResource({ uri });

      return {
        contents: result.contents.map((content) => ({
          uri: content.uri,
          mimeType: content.mimeType,
          text: (content as { text?: string }).text,
          blob: (content as { blob?: string }).blob,
        })),
      };
    } catch (error) {
      // 에러 메시지 추출
      let errorMessage = '리소스 읽기 중 오류가 발생했습니다.';
      
      if (error && typeof error === 'object') {
        if ('code' in error && 'message' in error) {
          errorMessage = String(error.message);
        } else if ('message' in error) {
          errorMessage = String(error.message);
        } else if ('toString' in error) {
          errorMessage = error.toString();
        }
      } else if (typeof error === 'string') {
        errorMessage = error;
      } else if (error instanceof Error) {
        errorMessage = error.message;
      }
      
      throw new Error(errorMessage);
    }
  }

  /**
   * 모든 연결 해제
   */
  async disconnectAll(): Promise<void> {
    const serverIds = Array.from(this.clients.keys());
    await Promise.all(serverIds.map((id) => this.disconnect(id)));
  }

  /**
   * 연결된 서버 ID 목록
   */
  getConnectedServerIds(): string[] {
    return Array.from(this.clients.entries())
      .filter(([, instance]) => instance.status === 'connected')
      .map(([id]) => id);
  }
}

// 싱글톤 인스턴스 - 전역 객체에 저장하여 HMR에서도 유지
const globalForMCP = globalThis as unknown as {
  mcpClientManager: MCPClientManagerClass | undefined;
};

export const MCPClientManager =
  globalForMCP.mcpClientManager ?? new MCPClientManagerClass();

if (process.env.NODE_ENV !== 'production') {
  globalForMCP.mcpClientManager = MCPClientManager;
}
