import { z } from "zod";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";

const server = new McpServer({
  name: "is219-calculator-mcp",
  version: "1.0.0",
});

server.registerTool(
  "add",
  {
    title: "Add",
    description: "Add two numbers.",
    inputSchema: { a: z.number(), b: z.number() },
  },
  async ({ a, b }) => ({
    content: [{ type: "text", text: String(a + b) }],
  })
);

server.registerTool(
  "subtract",
  {
    title: "Subtract",
    description: "Subtract second number from first number.",
    inputSchema: { a: z.number(), b: z.number() },
  },
  async ({ a, b }) => ({
    content: [{ type: "text", text: String(a - b) }],
  })
);

server.registerTool(
  "multiply",
  {
    title: "Multiply",
    description: "Multiply two numbers.",
    inputSchema: { a: z.number(), b: z.number() },
  },
  async ({ a, b }) => ({
    content: [{ type: "text", text: String(a * b) }],
  })
);

server.registerTool(
  "divide",
  {
    title: "Divide",
    description: "Divide first number by second number.",
    inputSchema: { a: z.number(), b: z.number() },
  },
  async ({ a, b }) => {
    if (b === 0) throw new Error("Cannot divide by zero");
    return { content: [{ type: "text", text: String(a / b) }] };
  }
);

server.registerTool(
  "power",
  {
    title: "Power",
    description: "Raise first number to the power of second number.",
    inputSchema: { a: z.number(), b: z.number() },
  },
  async ({ a, b }) => ({
    content: [{ type: "text", text: String(Math.pow(a, b)) }],
  })
);

server.registerTool(
  "sqrt",
  {
    title: "Square Root",
    description: "Calculate the square root of a number.",
    inputSchema: { a: z.number() },
  },
  async ({ a }) => {
    if (a < 0) throw new Error("Cannot calculate square root of a negative number");
    return { content: [{ type: "text", text: String(Math.sqrt(a)) }] };
  }
);

server.registerTool(
  "modulo",
  {
    title: "Modulo",
    description: "Calculate the remainder when dividing first number by second number.",
    inputSchema: { a: z.number(), b: z.number() },
  },
  async ({ a, b }) => {
    if (b === 0) throw new Error("Cannot perform modulo by zero");
    return { content: [{ type: "text", text: String(a % b) }] };
  }
);

server.registerTool(
  "percentage",
  {
    title: "Percentage",
    description: "Calculate what percent a is of b. For example percentage(15, 200) returns 30 (15% of 200).",
    inputSchema: { a: z.number(), b: z.number() },
  },
  async ({ a, b }) => ({
    content: [{ type: "text", text: String((a / 100) * b) }],
  })
);

server.registerTool(
  "factorial",
  {
    title: "Factorial",
    description: "Calculate the factorial of a non-negative integer.",
    inputSchema: { a: z.number() },
  },
  async ({ a }) => {
    if (a < 0) throw new Error("Cannot calculate factorial of a negative number");
    if (!Number.isInteger(a)) throw new Error("Factorial requires an integer");
    if (a > 170) throw new Error("Number too large for factorial calculation");
    let result = 1;
    for (let i = 2; i <= a; i++) result *= i;
    return { content: [{ type: "text", text: String(result) }] };
  }
);

const transport = new StdioServerTransport();
await server.connect(transport);