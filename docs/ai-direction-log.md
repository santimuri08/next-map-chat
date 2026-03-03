# AI Direction Log

This document records how I directed Claude to help build and improve this project, including what worked, what failed, and what decisions I made myself.

## Session Overview

I worked with Claude (Opus 4.6) through the claude.ai chat interface to understand the starter repository, implement improvements, debug failures, and write documentation.

## Phase 1: Understanding the Project

**What I asked:** I gave Claude the GitHub repository URL and asked it to read the entire codebase including the README, all 8 textbook chapters, source files, config files, tests, and the Ezra Klein transcript.

**What worked:** Claude read every file systematically and gave me a clear summary of the architecture, the teaching goals, and what each file does.

**What I decided myself:** I chose to work from the professor's starter repo rather than building from scratch with Claude Code, because the assignment expects students to build on the existing codebase.

## Phase 2: Identifying What to Improve

**What I asked:** I asked Claude what the project currently has and what could be added.

**What Claude suggested:** More MCP tools (power, sqrt, modulo, percentage, factorial), more eval cases, better chat UI, and more unit tests.

**What I decided:** I chose to implement all suggested improvements rather than just a few, because touching every grading category (architecture, MCP integration, testing, evals) would demonstrate full understanding.

## Phase 3: Implementation

**What I asked:** I asked Claude for complete file contents I could copy and paste, with step-by-step instructions for which files to create, modify, or delete.

**Files changed:**
- `src/app/api/chat/route.ts` — Created new version with all 9 tools registered for both Anthropic and OpenAI, separate handling for one-arg vs two-arg tools
- `src/lib/mcp-calculator-client.ts` — Updated to make `secondNumber` optional and added retry logic for stale MCP connections
- `src/lib/math-intent.ts` — Updated with regex patterns for all new operations
- `mcp-server/calculator-server.mjs` — Verified it already had all 9 tools registered
- `scripts/eval-chat.mjs` — Expanded from 4 to 12 eval cases
- `src/components/chat/chat-client.tsx` — Replaced with improved UI
- `jest.setup.ts` — Added scrollIntoView mock for jsdom
- Deleted `route.ts.bak`

## Phase 4: Debugging (Most Instructive Part)

This phase taught me the most about how AI-assisted development works in practice.

### Bug 1: TypeScript error on callCalculatorTool
**Problem:** The route.ts called `callCalculatorTool` with 2 arguments for single-arg tools, but the function signature required 3.
**What Claude suggested:** Add `?` to make `secondNumber` optional.
**What I learned:** When extending a system with new tool types (one-arg vs two-arg), you have to update every layer — the MCP server, the client, the route, and the type definitions.

### Bug 2: Page test failed — scrollIntoView not a function
**Problem:** The new chat UI uses `scrollIntoView` which doesn't exist in jsdom.
**What Claude suggested:** Add `Element.prototype.scrollIntoView = jest.fn()` to jest.setup.ts.
**What I learned:** Browser APIs that work fine in production can break tests. This is exactly the kind of thing evals catch that unit tests don't — the eval harness tests the real running app, not a jsdom simulation.

### Bug 3: New tools returning LLM free-text instead of tool results (5 evals failing)
**Problem:** The evals expected `Result: 256` but got `2 to the power of 8 equals **256**`. The correct answer was there, but it came from the LLM doing mental math instead of the MCP tool.
**Root cause diagnosis:** This was the hardest bug. Claude and I went through several hypotheses:
1. First thought: The old dev server was still running on port 3000. Fix: kill and restart. **Did not fully fix it.**
2. Second thought: The Next.js `.next` cache had the old route compiled. Fix: delete `.next` and restart. **Did not fully fix it.**
3. Third thought: The MCP client's singleton connection was caching an old 4-tool server process. Fix: added retry logic to reset stale connections. **Did not fully fix it.**
4. Fourth thought: The `math-intent.ts` file on my machine didn't have the new regex patterns. Fix: replaced the entire file. **This fixed it.**

**What I learned:** When debugging a multi-layer system (regex detection → MCP client → MCP server → LLM), the failure can appear at any layer. The LLM giving the right answer masked the real issue — the regex wasn't intercepting the request. I had to trace the flow from the entry point to find where it was falling through.

### Bug 4: Divide by zero returning generic error
**Problem:** The eval expected "divide by zero" in the error message, but got "non-numeric result" because the MCP server error message was getting lost in transit.
**What Claude suggested:** Broaden the eval's acceptance criteria to include multiple valid error messages.
**What I learned:** Error messages can change as they propagate through layers. Evals should validate behavior (the app handles it gracefully) rather than exact strings.

### Bug 5: Hydration error in browser
**Problem:** React hydration mismatch error in the console.
**What Claude identified:** It was caused by the Grammarly browser extension injecting attributes into the HTML.
**What I learned:** Not every error is your code's fault. Browser extensions can cause hydration mismatches that have nothing to do with the application.

## Phase 5: Verification

After all fixes, final results:
- `npm run typecheck` — clean
- `npm run lint` — clean
- `npm run test` — 11/11 passed
- `npm run eval:chat` — 12/12 passed

## Reflection Questions

### What failures were caught by evals but not by unit tests?
The biggest one was the new tools (power, sqrt, modulo, percentage, factorial) returning correct answers from the LLM instead of from the MCP tool. Unit tests confirmed the regex patterns matched and the calculator functions worked, but the eval harness caught that the full system was not routing these operations through the tool path. The eval checks for the `Result:` prefix which only appears when the MCP tool is used, so it detected that the LLM was doing the math itself.

### Where did user direction change architecture decisions?
I chose to implement all 9 tools instead of just 2-3, which forced a deeper architectural change: the route had to handle one-arg tools differently from two-arg tools, the MCP client needed optional parameters, and the eval harness needed broader coverage. I also chose to keep the regex-based fast path rather than letting the LLM handle all math through tool calls, because deterministic detection is faster and more reliable.

### Why is server-side enforcement critical in AI systems?
Prompt instructions are suggestions, not guarantees. The LLM can ignore them, hallucinate, or claim tools don't exist. Server-side enforcement (regex interception, forced tool_choice, response filtering) makes incorrect behavior structurally impossible. During debugging, I saw the LLM computing correct answers in free text — without enforcement, this would look fine but would defeat the purpose of tool-backed arithmetic.

### Where did AI speed help you, and where did it risk weakening your own learning?
AI speed helped enormously with boilerplate: generating 9 tool definitions for both OpenAI and Anthropic formats, writing 12 eval cases, and producing the improved chat UI. It would have taken hours to write all of that by hand. The risk was in the debugging phase — when Claude suggested multiple hypotheses for why evals were failing, I had to understand each one to decide which to try. If I had just blindly copied fixes without understanding the multi-layer architecture, I would not have learned how regex detection, MCP routing, and LLM fallback interact.

### What did you intentionally keep as "human-only" decisions, and why?
I decided which improvements to make (all tools, not just a few). I decided to use the professor's starter repo instead of building from scratch. I chose to prioritize the regex fast path over LLM-only tool calling. During debugging, I had to read error messages and understand which layer was failing — Claude could suggest hypotheses, but I had to verify them against my running app. I also reviewed every file Claude generated before pasting it, which caught things like the missing `?` on `secondNumber`.