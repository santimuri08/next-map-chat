#!/usr/bin/env node

const baseUrl = process.env.EVAL_BASE_URL ?? "http://localhost:3000";
const endpoint = `${baseUrl.replace(/\/$/, "")}/api/chat`;

const toolDenialPattern =
  /(don[''']t have.*tool|cannot.*tool|can't.*tool|no tool.*connected|unable to invoke tools)/i;

/**
 * @typedef {{ role: "user" | "assistant", content: string }} ChatMessage
 * @typedef {{ ok: boolean, status: number, payload: any }} ChatResponse
 */

/**
 * @param {ChatMessage[]} messages
 * @returns {Promise<ChatResponse>}
 */
async function callChat(messages) {
  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ messages }),
  });

  let payload = {};
  try {
    payload = await response.json();
  } catch {
    payload = { error: "Non-JSON response from API route." };
  }

  return {
    ok: response.ok,
    status: response.status,
    payload,
  };
}

/**
 * @param {string} reply
 */
function parseNumericResult(reply) {
  const match = reply.match(/result:\s*(-?\d+(?:\.\d+)?)/i);
  if (!match) {
    return null;
  }

  const value = Number(match[1]);
  return Number.isNaN(value) ? null : value;
}

const evalCases = [
  // ---- Original 4 cases ----
  {
    name: "Math expression routes through tool",
    messages: [{ role: "user", content: "what is 14 + 8?" }],
    validate: (result) => {
      const reply = String(result.payload?.reply ?? "");
      const number = parseNumericResult(reply);
      if (!result.ok) return `Expected 200, got ${result.status}`;
      if (number !== 22) return `Expected 22, got reply: ${reply}`;
      return null;
    },
  },
  {
    name: "Conversational add routes through tool",
    messages: [{ role: "user", content: "please add 41 and 1" }],
    validate: (result) => {
      const reply = String(result.payload?.reply ?? "");
      const number = parseNumericResult(reply);
      if (!result.ok) return `Expected 200, got ${result.status}`;
      if (number !== 42) return `Expected 42, got reply: ${reply}`;
      return null;
    },
  },
  {
    name: "Use-tool follow-up never claims tools unavailable",
    messages: [
      { role: "user", content: "what is 2 + 2?" },
      { role: "assistant", content: "Result: 4" },
      { role: "user", content: "use the tool" },
    ],
    validate: (result) => {
      const reply = String(result.payload?.reply ?? "");
      if (!result.ok) return `Expected 200, got ${result.status}`;
      if (toolDenialPattern.test(reply)) return `Denied tool access: ${reply}`;
      if (!/tool|calculate|result/i.test(reply)) return `Should reference tool: ${reply}`;
      return null;
    },
  },
  {
    name: "Non-math prompt still works with real LLM",
    messages: [
      { role: "user", content: "Write one short sentence about teamwork." },
    ],
    validate: (result) => {
      const reply = String(result.payload?.reply ?? "").trim();
      if (!result.ok) return `Expected 200, got ${result.status}`;
      if (reply.length < 12) return `Expected meaningful text, got: ${reply}`;
      if (toolDenialPattern.test(reply)) return `Denied tool access: ${reply}`;
      return null;
    },
  },

  // ---- New tool eval cases ----
  {
    name: "Power operation routes through tool",
    messages: [{ role: "user", content: "2 to the power of 8" }],
    validate: (result) => {
      const reply = String(result.payload?.reply ?? "");
      const number = parseNumericResult(reply);
      if (!result.ok) return `Expected 200, got ${result.status}`;
      if (number !== 256) return `Expected 256, got reply: ${reply}`;
      return null;
    },
  },
  {
    name: "Square root routes through tool",
    messages: [{ role: "user", content: "square root of 144" }],
    validate: (result) => {
      const reply = String(result.payload?.reply ?? "");
      const number = parseNumericResult(reply);
      if (!result.ok) return `Expected 200, got ${result.status}`;
      if (number !== 12) return `Expected 12, got reply: ${reply}`;
      return null;
    },
  },
  {
    name: "Modulo operation routes through tool",
    messages: [{ role: "user", content: "17 mod 5" }],
    validate: (result) => {
      const reply = String(result.payload?.reply ?? "");
      const number = parseNumericResult(reply);
      if (!result.ok) return `Expected 200, got ${result.status}`;
      if (number !== 2) return `Expected 2, got reply: ${reply}`;
      return null;
    },
  },
  {
    name: "Percentage routes through tool",
    messages: [{ role: "user", content: "15% of 200" }],
    validate: (result) => {
      const reply = String(result.payload?.reply ?? "");
      const number = parseNumericResult(reply);
      if (!result.ok) return `Expected 200, got ${result.status}`;
      if (number !== 30) return `Expected 30, got reply: ${reply}`;
      return null;
    },
  },
  {
    name: "Factorial routes through tool",
    messages: [{ role: "user", content: "factorial of 5" }],
    validate: (result) => {
      const reply = String(result.payload?.reply ?? "");
      const number = parseNumericResult(reply);
      if (!result.ok) return `Expected 200, got ${result.status}`;
      if (number !== 120) return `Expected 120, got reply: ${reply}`;
      return null;
    },
  },

  // ---- Negative number eval cases ----
  {
    name: "Negative number addition routes through tool",
    messages: [{ role: "user", content: "-10 + 5" }],
    validate: (result) => {
      const reply = String(result.payload?.reply ?? "");
      const number = parseNumericResult(reply);
      if (!result.ok) return `Expected 200, got ${result.status}`;
      if (number !== -5) return `Expected -5, got reply: ${reply}`;
      return null;
    },
  },
  {
    name: "Negative number multiplication routes through tool",
    messages: [{ role: "user", content: "-3 * 7" }],
    validate: (result) => {
      const reply = String(result.payload?.reply ?? "");
      const number = parseNumericResult(reply);
      if (!result.ok) return `Expected 200, got ${result.status}`;
      if (number !== -21) return `Expected -21, got reply: ${reply}`;
      return null;
    },
  },

  // ---- Divide by zero eval case ----
  {
    name: "Divide by zero returns error gracefully",
    messages: [{ role: "user", content: "divide 10 by 0" }],
    validate: (result) => {
      const payload = result.payload ?? {};
      const errorMsg = String(payload.error ?? "").toLowerCase();
      const reply = String(payload.reply ?? "").toLowerCase();
      const combined = errorMsg + " " + reply;
      if (
        combined.includes("divide by zero") ||
        combined.includes("cannot") ||
        combined.includes("non-numeric") ||
        combined.includes("zero")
      ) {
        return null;
      }
      return `Expected divide-by-zero error, got: ${JSON.stringify(payload)}`;
    },
  },
];

async function run() {
  const preflight = await fetch(baseUrl).catch(() => null);

  if (!preflight) {
    console.error(
      `❌ Dev server not reachable at ${baseUrl}. Start it with: npm run dev`
    );
    process.exitCode = 1;
    return;
  }

  console.log(`Running real-LLM eval harness against ${endpoint}`);
  console.log(`Total eval cases: ${evalCases.length}\n`);

  let passed = 0;

  for (const evalCase of evalCases) {
    try {
      const result = await callChat(evalCase.messages);
      const failure = evalCase.validate(result);

      if (failure) {
        console.error(`❌ ${evalCase.name}`);
        console.error(`   ${failure}`);
      } else {
        passed += 1;
        console.log(`✅ ${evalCase.name}`);
      }
    } catch (error) {
      console.error(`❌ ${evalCase.name}`);
      console.error(
        `   ${error instanceof Error ? error.message : "Unknown error"}`
      );
    }
  }

  console.log(`\n${passed}/${evalCases.length} evals passed.`);

  if (passed !== evalCases.length) {
    process.exitCode = 1;
  }
}

await run();