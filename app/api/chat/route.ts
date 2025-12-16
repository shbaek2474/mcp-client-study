import { GoogleGenAI, FunctionCallingConfigMode, mcpToTool } from '@google/genai';
import { NextRequest } from 'next/server';
import { MCPClientManager } from '@/lib/mcp/client-manager';

interface RequestBody {
  messages: Array<{
    role: 'user' | 'model';
    text: string;
  }>;
  /** MCP 도구 사용 여부 (기본값: true) */
  useMCPTools?: boolean;
}

/**
 * SSE 이벤트 타입
 */
interface SSEEvent {
  type: 'text' | 'function_call_start' | 'function_call_result' | 'done' | 'error';
  data?: unknown;
}

/**
 * SSE 형식으로 메시지 전송
 */
function sendSSE(controller: ReadableStreamDefaultController, event: SSEEvent): void {
  const encoder = new TextEncoder();
  controller.enqueue(encoder.encode(`data: ${JSON.stringify(event)}\n\n`));
}

export async function POST(request: NextRequest) {
  console.log('[CHAT API] 요청 시작');
  try {
    // 환경 변수 체크
    const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
    
    if (!GEMINI_API_KEY) {
      console.error('[CHAT API] GEMINI_API_KEY 없음');
      return new Response(
        JSON.stringify({ 
          error: 'API 키가 설정되지 않았습니다. .env.local 파일을 확인해주세요.',
          details: 'GEMINI_API_KEY environment variable is not set'
        }),
        { status: 500, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const ai = new GoogleGenAI({ apiKey: GEMINI_API_KEY });
    const body = (await request.json()) as RequestBody;
    console.log('[CHAT API] 요청 본문 파싱 완료', { 
      messageCount: body.messages?.length, 
      useMCPTools: body.useMCPTools 
    });

    if (!body.messages || !Array.isArray(body.messages)) {
      return new Response(
        JSON.stringify({ error: 'Invalid request: messages array required' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // MCP 도구 사용 여부 (기본값: true)
    const useMCPTools = body.useMCPTools !== false;

    // Gemini API 형식으로 변환
    const contents = body.messages.map((msg) => ({
      role: msg.role,
      parts: [{ text: msg.text }],
    }));

    // 연결된 MCP 서버 확인 및 Client 인스턴스 가져오기
    // 서버 사이드에서는 MCPClientManager에서 직접 가져와야 함 (localStorage는 클라이언트 전용)
    const connectedServerIds = MCPClientManager.getConnectedServerIds();
    console.log('[CHAT API] 연결된 MCP 서버:', connectedServerIds);
    const mcpClients: Array<{ serverId: string; client: any }> = [];

    if (useMCPTools && connectedServerIds.length > 0) {
      console.log('[CHAT API] MCP 도구 사용 활성화, 서버 확인 시작');
      // 각 서버의 Client 인스턴스를 직접 가져오기
      for (const serverId of connectedServerIds) {
        try {
          // MCPClientManager에서 내부 Client 인스턴스에 접근하는 헬퍼 추가 필요
          // 임시로 도구 목록을 가져와서 도구가 있는지 확인
          const tools = await MCPClientManager.listTools(serverId);
          if (tools.length > 0) {
            // Client 인스턴스를 직접 가져올 수 없으므로, 기존 방식 유지
            // 나중에 MCPClientManager에 getClient 메서드 추가
            mcpClients.push({ serverId, client: null });
          }
        } catch (error) {
          console.error(`서버 ${serverId}의 도구 목록 조회 실패:`, error);
        }
      }
    }

    // MCP 도구가 있으면 Function Calling 사용, 없으면 일반 스트리밍
    console.log('[CHAT API] MCP 클라이언트 상태:', { 
      useMCPTools, 
      mcpClientsCount: mcpClients.length,
      connectedServerIdsCount: connectedServerIds.length 
    });
    
    if (useMCPTools && mcpClients.length > 0) {
      console.log('[CHAT API] Function Calling 모드로 전환');
      // ===== Function Calling with MCP Tools =====
      // 현재는 mcpToTool이 Client 인스턴스를 직접 필요로 하는데,
      // MCPClientManager가 내부 Client를 노출하지 않음
      // 해결책: MCPClientManager에 getClient 메서드 추가 또는 수동 변환 유지
      
      // 임시로 기존 수동 변환 방식 사용
      const allFunctions: any[] = [];
      const toolMap = new Map<string, { serverId: string; toolName: string }>();
      
      for (const { serverId } of mcpClients) {
        try {
          const tools = await MCPClientManager.listTools(serverId);
          console.log(`[MCP] 서버 ${serverId}에서 ${tools.length}개의 도구 발견:`, tools.map(t => t.name));
          for (const tool of tools) {
            // 함수 이름을 단순화: serverId를 포함하되 더 읽기 쉽게
            const functionName = `mcp_${serverId}_${tool.name}`;
            const schema = tool.inputSchema as { type?: string; properties?: Record<string, unknown>; required?: string[] } | undefined;
            
            // 도구 설명을 개선: 시간 관련 질문에 대해 명확히 안내
            let description = tool.description || `MCP tool: ${tool.name}`;
            // 시간 관련 도구인 경우 설명 개선
            if (tool.name.toLowerCase().includes('time') || tool.name.toLowerCase().includes('시간')) {
              description = `${description} Use this tool when the user asks about the current time, date, or timezone.`;
            }
            
            allFunctions.push({
              name: functionName,
              description: description,
              parameters: {
                type: 'object',
                properties: schema?.properties || {},
                required: schema?.required || [],
              },
            });
            
            toolMap.set(functionName, { serverId, toolName: tool.name });
            console.log(`[MCP] 도구 등록: ${functionName} -> ${serverId}:${tool.name}`, { description });
          }
        } catch (error) {
          console.error(`서버 ${serverId}의 도구 목록 조회 실패:`, error);
        }
      }
      
      console.log(`[MCP] 총 ${allFunctions.length}개의 함수가 Gemini에 등록됨:`, allFunctions.map(f => f.name));

      // ReadableStream 생성 - 함수 호출 과정 스트리밍
      const stream = new ReadableStream({
        async start(controller) {
          try {
            let currentContents = [...contents];
            let maxIterations = 5;
            let finalText = '';

            while (maxIterations > 0) {
              maxIterations--;

              console.log(`[Gemini] API 호출 (반복 ${5 - maxIterations}/5), 등록된 함수: ${allFunctions.length}개`);
              if (allFunctions.length > 0) {
                console.log(`[Gemini] 등록된 함수 목록:`, allFunctions.map(f => ({ name: f.name, description: f.description })));
              }

              const response = await ai.models.generateContent({
                model: 'gemini-2.5-flash',
                contents: currentContents,
                config: {
                  tools: allFunctions.length > 0 ? [{ functionDeclarations: allFunctions }] : undefined,
                  toolConfig: allFunctions.length > 0 ? {
                    functionCallingConfig: {
                      mode: FunctionCallingConfigMode.AUTO,
                    },
                  } : undefined,
                },
              });

              const responseText = response.text || '';
              const functionCalls = response.functionCalls || [];
              
              console.log(`[Gemini] 응답 - 텍스트: "${responseText.substring(0, 100)}...", 함수 호출: ${functionCalls.length}개`);
              if (functionCalls.length > 0) {
                console.log(`[Gemini] 함수 호출 목록:`, functionCalls.map(fc => ({ name: fc.name, args: fc.args })));
              }

              // 텍스트가 있으면 스트리밍
              if (responseText) {
                finalText += responseText;
                sendSSE(controller, {
                  type: 'text',
                  data: { text: responseText },
                });
              }

              // Function call이 없으면 종료
              if (functionCalls.length === 0) {
                console.log(`[Gemini] 함수 호출 없음 - 종료`);
                sendSSE(controller, { type: 'done' });
                controller.close();
                return;
              }
              
              console.log(`[Gemini] ${functionCalls.length}개의 함수 호출 처리 시작`);

              // 모델의 함수 호출을 대화 히스토리에 추가
              // 함수 호출이 있으면 모델 응답으로 추가 (텍스트가 있든 없든)
              const modelParts: any[] = [];
              if (responseText) {
                modelParts.push({ text: responseText });
              }
              // 함수 호출 추가
              for (const funcCall of functionCalls) {
                if (funcCall.name) {
                  modelParts.push({
                    functionCall: {
                      name: funcCall.name,
                      args: funcCall.args || {},
                    },
                  });
                }
              }
              
              if (modelParts.length > 0) {
                currentContents.push({
                  role: 'model',
                  parts: modelParts,
                });
              }

              // Function call 처리 - 모든 함수 호출을 병렬로 실행
              const functionResponses: Array<{ name: string; response: any }> = [];
              
              await Promise.all(
                functionCalls.map(async (funcCall) => {
                  if (!funcCall.name) return;

                  // 함수 호출 시작 알림
                  sendSSE(controller, {
                    type: 'function_call_start',
                    data: {
                      name: funcCall.name,
                      args: funcCall.args,
                    },
                  });

                  const toolInfo = toolMap.get(funcCall.name);
                  if (!toolInfo) {
                    console.error(`[MCP] 함수 ${funcCall.name}를 toolMap에서 찾을 수 없음. 등록된 함수:`, Array.from(toolMap.keys()));
                    sendSSE(controller, {
                      type: 'function_call_result',
                      data: {
                        name: funcCall.name,
                        result: 'Unknown function',
                        isError: true,
                      },
                    });
                    functionResponses.push({
                      name: funcCall.name,
                      response: { error: 'Unknown function' },
                    });
                    return;
                  }
                  
                  console.log(`[MCP] 도구 실행: ${toolInfo.serverId}:${toolInfo.toolName}`, funcCall.args);

                  try {
                    // MCP 도구 실행
                    const result = await MCPClientManager.callTool(
                      toolInfo.serverId,
                      toolInfo.toolName,
                      funcCall.args as Record<string, unknown>
                    );

                    const resultText = result.content
                      .map((c) => c.text || JSON.stringify(c))
                      .join('\n');

                    console.log(`[MCP] 도구 실행 결과: ${toolInfo.serverId}:${toolInfo.toolName}`, {
                      success: !result.isError,
                      resultLength: resultText.length,
                      preview: resultText.substring(0, 200)
                    });

                    // 함수 호출 결과 전송
                    sendSSE(controller, {
                      type: 'function_call_result',
                      data: {
                        name: funcCall.name,
                        result: resultText,
                        isError: result.isError,
                      },
                    });

                    // 함수 응답 수집
                    functionResponses.push({
                      name: funcCall.name,
                      response: result.isError ? { error: resultText } : { result: resultText },
                    });
                  } catch (error) {
                    const errorMessage = error instanceof Error ? error.message : 'Tool execution failed';
                    
                    sendSSE(controller, {
                      type: 'function_call_result',
                      data: {
                        name: funcCall.name,
                        result: errorMessage,
                        isError: true,
                      },
                    });

                    functionResponses.push({
                      name: funcCall.name,
                      response: { error: errorMessage },
                    });
                  }
                })
              );

              // 모든 함수 응답을 대화 히스토리에 추가 (role: 'function')
              // Note: Gemini API에서는 function response의 role을 'function'으로 설정해야 하지만,
              // TypeScript SDK의 타입 정의에는 포함되어 있지 않아 타입 단언 사용
              for (const funcResponse of functionResponses) {
                currentContents.push({
                  role: 'function' as any,
                  parts: [{
                    functionResponse: {
                      name: funcResponse.name,
                      response: funcResponse.response,
                    },
                  } as any],
                });
              }
            }

            // 최대 반복 초과
            sendSSE(controller, {
              type: 'text',
              data: { text: '\n\n최대 반복 횟수에 도달했습니다.' },
            });
            sendSSE(controller, { type: 'done' });
            controller.close();
          } catch (error) {
            console.error('Streaming error:', error);
            sendSSE(controller, {
              type: 'error',
              data: { message: error instanceof Error ? error.message : 'Unknown error' },
            });
            controller.close();
          }
        },
      });

      return new Response(stream, {
        headers: {
          'Content-Type': 'text/event-stream',
          'Cache-Control': 'no-cache',
          'Connection': 'keep-alive',
        },
      });
    } else {
      // ===== 기존 스트리밍 방식 (MCP 도구 없음) =====
      console.log('[CHAT API] 일반 스트리밍 모드 (MCP 도구 없음)');
      const response = await ai.models.generateContentStream({
        model: 'gemini-2.5-flash',
        contents: contents,
      });

      const encoder = new TextEncoder();
      const stream = new ReadableStream({
        async start(controller) {
          try {
            for await (const chunk of response) {
              const text = chunk.text;
              if (text) {
                controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'text', data: { text } })}\n\n`));
              }
            }
            controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'done' })}\n\n`));
            controller.close();
          } catch (error) {
            console.error('Streaming error:', error);
            controller.error(error);
          }
        },
      });

      return new Response(stream, {
        headers: {
          'Content-Type': 'text/event-stream',
          'Cache-Control': 'no-cache',
          'Connection': 'keep-alive',
        },
      });
    }
  } catch (error: unknown) {
    console.error('[CHAT API] 에러 발생:', error);

    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    let status = 500;
    let userMessage = '서버 오류가 발생했습니다. 잠시 후 다시 시도해주세요.';

    if (errorMessage.includes('401') || errorMessage.includes('unauthorized')) {
      status = 401;
      userMessage = 'API 키가 유효하지 않습니다.';
    } else if (errorMessage.includes('429')) {
      status = 429;
      userMessage = '요청이 너무 많습니다. 잠시 후 다시 시도해주세요.';
    } else if (errorMessage.includes('403')) {
      status = 403;
      userMessage = 'API 접근 권한이 없습니다.';
    }

    return new Response(
      JSON.stringify({ error: userMessage, details: errorMessage }),
      { status, headers: { 'Content-Type': 'application/json' } }
    );
  }
}
