# Architecture Write-Up

## Overview

This is a Next.js chat application that integrates an LLM (Claude or GPT) with MCP-powered calculator tools. The core principle is that arithmetic is never left to the LLM's free-text reasoning — it is always routed through deterministic calculator tools via the Model Context Protocol.

## End-to-End Message Flow

When a user sends a message, it flows through three layers of processing:

1. The browser sends the message to the Next.js API route at `/api/chat`.
2. The API route first tries to detect math intent using regex patterns in `math-intent.ts`. If a clear math operation is found (like "add 4 and 5" or "square root of 144"), it calls the MCP calculator tool directly and returns `Result: <number>` without ever touching the LLM. This is the fast path.
3. If no direct math intent is detected but the message is math-related (contains words like "calculate" or "arithmetic"), the route returns a prompt asking the user to provide the exact calculation. This prevents the LLM from attempting math on its own.
4. If the message is not math-related at all, it gets sent to the LLM (Anthropic or OpenAI) with all 9 calculator tools registered. The LLM can choose to call tools if needed, and the route orchestrates the tool call loop — sending tool results back to the LLM until it produces a final text response.
5. As a final safety net, the route checks the LLM's response for phrases like "don't have tools" or "cannot use tools" and replaces them with a correct message.

## Key Files

**`src/app/api/chat/route.ts`** is the backend orchestration layer. It handles input validation with Zod, math intent detection, MCP tool calls, LLM provider selection (Anthropic or OpenAI), and response sanitization. It registers all 9 tools with the LLM and handles both one-argument tools (sqrt, factorial) and two-argument tools (add, subtract, etc.) differently.

**`mcp-server/calculator-server.mjs`** is the MCP server. It runs as a standalone Node.js process that communicates over stdio using the MCP SDK. It registers 9 tools: add, subtract, multiply, divide, power, sqrt, modulo, percentage, and factorial. Each tool validates its inputs and returns results as text content.

**`src/lib/mcp-calculator-client.ts`** is the MCP client wrapper. It creates a singleton connection to the MCP server, with retry logic that resets the connection if a tool call fails. This handles cases where the server process becomes stale during development.

**`src/lib/math-intent.ts`** contains the regex-based math detection. It has two functions: `detectMathIntent` parses specific operations from natural language (like "15% of 200" or "factorial of 5") and returns the operation and numbers, while `detectMathRelated` is a broader check for any math-related keywords.

**`src/components/chat/chat-client.tsx`** is the React chat UI. It shows message bubbles, a clickable MCP tools panel, green "MCP Tool" badges on tool-backed results, and a bouncing-dots loading animation.

## Server-Side Enforcement

The app enforces tool usage at multiple levels, not just through prompt instructions:

The first level is regex-based detection in the API route that intercepts math requests before they reach the LLM. The second level is the `tool_choice` parameter — when prior math context exists, the route sets `tool_choice: "required"` (OpenAI) or `tool_choice: { type: "any" }` (Anthropic), forcing the LLM to use a tool. The third level is post-response filtering that catches and replaces any LLM response claiming tools are unavailable.

This layered approach is critical because prompt instructions alone are not reliable. An LLM might ignore instructions, hallucinate answers, or claim tools don't exist. Server-side enforcement makes these failures structurally impossible.

## MCP Integration

The Model Context Protocol provides a standardized way to connect the LLM to tools. Instead of custom glue code, the MCP server declares tools with typed schemas (using Zod), and the MCP client discovers and calls them through a transport layer (stdio). This separation means the server can be tested independently, tools can be added without changing the client, and the protocol handles serialization and error propagation.

The app supports 9 MCP tools: add, subtract, multiply, divide, power, sqrt, modulo, percentage, and factorial. Five of these are two-argument operations and two (sqrt, factorial) are single-argument, which required handling both schemas in the route's tool definitions and execution logic.

## Testing Strategy

Unit tests in Jest verify deterministic logic: calculator functions return correct values, edge cases like divide-by-zero throw proper errors, and math-intent regex patterns match expected inputs. These tests run without any network or LLM calls.

The real-LLM eval harness in `scripts/eval-chat.mjs` tests the full system by sending HTTP requests to the live `/api/chat` endpoint. It validates that math operations return tool-backed results (with the "Result:" prefix), that the LLM never denies tool access, that non-math prompts still work, and that error cases like divide-by-zero are handled gracefully. The eval harness has 12 test cases covering all 9 tools, negative numbers, and error handling.

Unit tests catch logic bugs. Evals catch behavioral drift. Both are necessary because passing unit tests does not guarantee that the full system — regex detection, MCP server, LLM orchestration, and response filtering — works correctly end-to-end.

## CI Pipeline

GitHub Actions runs lint, typecheck, unit tests, and build on every push and pull request to main. The pre-commit hook runs lint-staged locally to catch formatting issues before they reach CI.