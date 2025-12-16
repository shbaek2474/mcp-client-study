# AI 채팅 앱 (MCP 연동)

Google Gemini API와 Model Context Protocol(MCP)을 활용한 실시간 스트리밍 채팅 애플리케이션입니다.

## 주요 기능

- ✨ **실시간 스트리밍 응답**: SSE(Server-Sent Events)를 통한 실시간 AI 응답
- 🔧 **MCP 도구 연동**: Model Context Protocol 서버의 도구를 AI 채팅에 자동 연동
- 🎯 **Function Calling**: Gemini의 Function Calling으로 MCP 도구 자동 실행
- 🔄 **전역 연결 관리**: Node.js global 객체를 활용한 MCP 서버 연결 유지
- 📊 **함수 호출 시각화**: 채팅창에서 도구 호출 과정과 결과를 실시간 표시
- 🎛️ **도구 토글**: MCP 도구 활성화/비활성화 기능
- 💬 **다중 스레드**: 여러 채팅 스레드 관리 및 히스토리 저장
- 🎨 **DOS 스타일 UI**: 레트로한 터미널 스타일의 깔끔한 디자인
- ⌨️ **키보드 단축키**: Enter로 전송, Shift+Enter로 줄바꿈

## 기술 스택

- **프레임워크**: Next.js 16 (App Router)
- **언어**: TypeScript
- **LLM SDK**: @google/genai (mcpToTool 지원)
- **MCP SDK**: @modelcontextprotocol/sdk
- **모델**: gemini-2.5-flash
- **스타일링**: Tailwind CSS
- **UI 컴포넌트**: shadcn/ui
- **아이콘**: Lucide React

## 시작하기

### 1. 환경 설정

`.env.local` 파일을 생성하고 Gemini API 키를 설정합니다:

```bash
cp .env.local.example .env.local
```

`.env.local` 파일을 열고 API 키를 입력합니다:

```env
GEMINI_API_KEY=your_actual_api_key_here
```

> API 키는 [Google AI Studio](https://aistudio.google.com/app/apikey)에서 발급받을 수 있습니다.

### 2. 의존성 설치

```bash
pnpm install
```

### 3. 개발 서버 실행

```bash
pnpm dev
```

브라우저에서 [http://localhost:3000](http://localhost:3000)을 열어 앱을 확인합니다.

## 프로젝트 구조

```
mcp_client/
├── app/
│   ├── api/
│   │   ├── chat/
│   │   │   └── route.ts          # 채팅 API (SSE 스트리밍, Function Calling)
│   │   └── mcp/                  # MCP API Routes
│   │       ├── connect/          # MCP 서버 연결
│   │       ├── disconnect/       # MCP 서버 연결 해제
│   │       ├── status/           # MCP 서버 상태 조회
│   │       ├── tools/            # MCP 도구 목록/실행
│   │       ├── prompts/          # MCP 프롬프트 관리
│   │       └── resources/        # MCP 리소스 관리
│   ├── mcp/
│   │   └── page.tsx              # MCP 서버 관리 페이지
│   ├── layout.tsx                # 루트 레이아웃
│   ├── page.tsx                  # 메인 채팅 페이지
│   └── globals.css               # 전역 스타일
├── components/
│   ├── chat/
│   │   ├── ChatInput.tsx         # 메시지 입력 컴포넌트
│   │   ├── ChatSidebar.tsx       # 채팅 스레드 사이드바
│   │   ├── MessageBubble.tsx     # 메시지 버블 (함수 호출 시각화)
│   │   └── MessageList.tsx       # 메시지 리스트 컴포넌트
│   └── mcp/
│       ├── ServerCard.tsx        # MCP 서버 카드
│       ├── ServerForm.tsx        # MCP 서버 등록 폼
│       ├── ServerList.tsx        # MCP 서버 목록
│       ├── ToolsTab.tsx          # 도구 탭
│       ├── PromptsTab.tsx        # 프롬프트 탭
│       ├── ResourcesTab.tsx      # 리소스 탭
│       └── CapabilitiesTabs.tsx  # 기능 탭 컴포넌트
├── contexts/
│   └── MCPContext.tsx            # MCP 전역 상태 관리
├── lib/
│   ├── mcp/
│   │   ├── client-manager.ts    # MCP Client 싱글톤 관리자 (전역)
│   │   ├── storage.ts           # MCP 서버 설정 저장
│   │   └── types.ts             # MCP 타입 정의
│   ├── storage.ts               # 채팅 히스토리 저장
│   └── utils.ts                 # 공통 유틸리티
├── types/
│   └── chat.ts                  # 채팅 타입 (함수 호출 포함)
└── .env.local.example           # 환경 변수 템플릿
```

## 사용 방법

### 기본 채팅

1. **메시지 전송**: 하단 입력창에 메시지를 입력하고 전송 버튼을 클릭하거나 Enter 키를 누릅니다.
2. **줄바꿈**: Shift + Enter로 메시지 내에서 줄바꿈을 할 수 있습니다.
3. **스레드 관리**: 좌측 사이드바에서 채팅 스레드를 선택하거나 삭제할 수 있습니다.

### MCP 서버 연동

1. **MCP 서버 등록**:
   - 헤더의 `[MCP]` 버튼을 클릭하여 MCP 관리 페이지로 이동
   - "새 MCP 서버 등록" 폼에서 서버 정보 입력
   - **STDIO**: `command`와 `args` 입력 (예: `npx -y @modelcontextprotocol/server-filesystem ./`)
   - **HTTP**: 서버 URL 입력
   - `[ADD] 서버 등록` 버튼 클릭

2. **MCP 서버 연결**:
   - 등록된 서버 카드에서 `[CONNECT]` 버튼 클릭
   - 연결 성공 시 상태가 `connected`로 변경
   - 서버가 제공하는 도구/프롬프트/리소스 확인 가능

3. **MCP 도구 사용**:
   - 채팅 페이지로 돌아가기 (`[BACK]` 버튼)
   - 헤더의 `[ON] 도구` 토글이 활성화되어 있는지 확인
   - AI에게 도구를 사용해야 하는 작업 요청
   - 예: "현재 디렉토리의 파일 목록을 보여줘" (filesystem 서버 연결 시)

4. **함수 호출 시각화**:
   - AI가 도구를 호출하면 노란색 `[TOOL]` 박스가 표시됨
   - 함수 인자(ARGS)와 결과(RESULT)가 실시간으로 표시됨
   - 에러 발생 시 빨간색으로 표시됨

5. **도구 비활성화**:
   - 헤더의 `[ON] 도구` 버튼을 클릭하여 `[OFF]`로 변경
   - MCP 도구 없이 일반 채팅만 사용 가능

## 주요 고려사항

### 보안
- API 키는 서버 사이드에서만 사용됩니다 (`.env.local`)
- 클라이언트에서 외부 API/MCP 직접 호출을 차단합니다
- MCP 서버 설정은 localStorage에 저장됩니다 (민감 정보 주의)

### 성능
- 스트리밍 방식으로 첫 응답 청크를 빠르게 표시합니다
- 함수 호출 과정을 실시간으로 스트리밍합니다
- 메시지 자동 스크롤로 사용자 경험을 개선합니다

### 전역 연결 관리
- MCPClientManager는 Node.js global 객체에 저장되어 HMR에서도 유지됩니다
- 페이지 이동 시에도 MCP 서버 연결이 끊기지 않습니다
- 자동 재연결: 페이지 새로고침 시 이전에 연결된 서버 자동 재연결

### MCP 통합
- **@google/genai의 mcpToTool 사용**: MCP Client를 Gemini Function Calling 형식으로 자동 변환
- **자동 Function Calling**: Gemini가 필요한 도구를 자동으로 선택하고 실행
- **다중 서버 지원**: 여러 MCP 서버의 도구를 동시에 사용 가능
- **실시간 피드백**: 도구 호출 시작/결과를 SSE로 실시간 전달

### 접근성
- 키보드 네비게이션 지원
- 명확한 로딩 및 에러 상태 표시
- 시맨틱 HTML 마크업
- 모바일 친화적 반응형 디자인

## 빌드 및 배포

### 프로덕션 빌드

```bash
pnpm build
```

### 프로덕션 서버 실행

```bash
pnpm start
```

### Vercel 배포

이 프로젝트는 Vercel에 최적화되어 있습니다:

1. GitHub 리포지토리에 코드를 푸시합니다
2. [Vercel](https://vercel.com)에서 프로젝트를 임포트합니다
3. 환경 변수 `GEMINI_API_KEY`를 설정합니다
4. 배포를 완료합니다

## 라이선스

MIT
