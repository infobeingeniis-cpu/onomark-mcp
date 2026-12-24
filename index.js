#!/usr/bin/env node
// ONOMARK MCP server — a thin Model Context Protocol wrapper over the ONOMARK API.
// Zero dependencies: Node.js >= 18 standard library only.
// Transport: stdio (newline-delimited JSON-RPC 2.0), as MCP stdio servers use.
//
// Tools wrap these POST endpoints of the production gateway:
//   /v1/trademarks/search, /v1/validate/vat, /v1/validate/iban,
//   /v1/validate/email, /v1/bundle/sme, /v1/trademarks/logo-check
// Auth: the ONOMARK_API_KEY environment variable (format onmk_...).

import readline from "node:readline";

const GATEWAY = "https://nqnqpbusjrsartwjfznu.supabase.co/functions/v1/onomark-gateway";
const API_KEY = process.env.ONOMARK_API_KEY || "";
const SERVER = { name: "onomark-mcp", version: "1.0.0" };

const TOOLS = [
  {
    name: "trademark_search",
    description:
      "Check a brand name against nine trademark registers: the United States and the European Union are queried live; Canada, Singapore, Brazil, Chile, Colombia, Peru and Ecuador are answered from ONOMARK's own register databases, each with its own coverage note (complete, partial or degraded). Returns a verdict (conflict, high_risk, review or clear), up to 10 matching trademarks per register sorted by similarity, and a plain-language explanation of the risk. Costs credits by monthly volume: 100 for the first 500 trademark calls in a month, 75 up to 2,000, then 50.",
    inputSchema: {
      type: "object",
      properties: {
        name: { type: "string", minLength: 2, description: "The name to examine." },
        countries: {
          type: "array",
          items: { type: "string", enum: ["US", "EU", "CA", "SG", "BR", "CL", "CO", "PE", "EC"] },
          description: "Registers to search (US and EU live; CA, SG, BR, CL, CO, PE and EC from ONOMARK's own databases). Defaults to US and CA.",
        },
        limit: { type: "integer", minimum: 1, maximum: 10, description: "Max matches to return (default 10)." },
      },
      required: ["name"],
    },
    path: "/v1/trademarks/search",
  },
  {
    name: "trademark_logo_check",
    description:
      "Compare a logo against the official logos of conflicting registered trademarks in the US or the EU: returns each conflicting mark's official logo image reference, an estimated visual similarity and the text read by OCR in both logos. Costs 200 credits. The similarity is an automatic estimate, not a legal determination. Requires the logo as base64-encoded PNG/JPEG.",
    inputSchema: {
      type: "object",
      properties: {
        name: { type: "string", minLength: 2, description: "The brand name to examine." },
        market: { type: "string", enum: ["US", "EU"], description: "Register whose official logos are compared." },
        logo_base64: { type: "string", description: "The user's logo image, base64-encoded (PNG or JPEG)." },
      },
      required: ["name", "market", "logo_base64"],
    },
    path: "/v1/trademarks/logo-check",
  },
  {
    name: "validate_vat",
    description:
      "Validate an EU VAT number against the official consultation service. Returns validity, the registered company name and address. Provide requester_country_code and requester_vat_number (your own real VAT number) to also receive the official consultation number. Costs 1 credit.",
    inputSchema: {
      type: "object",
      properties: {
        country_code: { type: "string", description: "EU member state code, e.g. IE, DE, ES." },
        vat_number: { type: "string", description: "The VAT number without the country prefix." },
        requester_country_code: { type: "string", description: "Optional. Your own country code." },
        requester_vat_number: { type: "string", description: "Optional. Your own real VAT number." },
      },
      required: ["country_code", "vat_number"],
    },
    path: "/v1/validate/vat",
  },
  {
    name: "validate_iban",
    description:
      "Validate an IBAN's structure (ISO 13616, mod-97 check digits, country, SEPA zone). Costs 1 credit.",
    inputSchema: {
      type: "object",
      properties: {
        iban: { type: "string", description: "IBAN, with or without spaces." },
      },
      required: ["iban"],
    },
    path: "/v1/validate/iban",
  },
  {
    name: "validate_email",
    description:
      "Check an email address's format and the domain's mail servers (MX). Mailbox existence is never claimed. Costs 1 credit.",
    inputSchema: {
      type: "object",
      properties: {
        email: { type: "string", format: "email", description: "The email address to check." },
      },
      required: ["email"],
    },
    path: "/v1/validate/email",
  },
  {
    name: "sme_bundle",
    description:
      "SME combined check in one call: VAT validation with consultation number, IBAN structure, email checks and the company data attached to the VAT registration. For onboarding and invoicing flows. Costs 20 credits.",
    inputSchema: {
      type: "object",
      properties: {
        vat: {
          type: "object",
          properties: {
            country_code: { type: "string" },
            vat_number: { type: "string" },
            requester_country_code: { type: "string" },
            requester_vat_number: { type: "string" },
          },
          required: ["country_code", "vat_number"],
        },
        iban: { type: "string" },
        email: { type: "string", format: "email" },
      },
      required: ["vat", "iban", "email"],
    },
    path: "/v1/bundle/sme",
  },
];

function gatewayArgs(tool, args) {
  // La pasarela espera {name, country, logo}; el MCP público habla de
  // {name, market, logo_base64}. Aquí se traduce (igual que en el MCP remoto).
  if (tool.name === "trademark_logo_check") {
    return {
      name: args.name,
      country: String(args.market ?? "US").toUpperCase(),
      logo: args.logo_base64,
    };
  }
  return args;
}

async function callApi(path, args) {
  if (!API_KEY) {
    return {
      isError: true,
      text: "ONOMARK_API_KEY is not set. Get a free key (25 trial credits, no card) in the developer panel at https://onomark.com/developers/panel/ and set it in the ONOMARK_API_KEY environment variable.",
    };
  }
  let resp;
  try {
    resp = await fetch(GATEWAY + path, {
      method: "POST",
      headers: { "content-type": "application/json", "x-api-key": API_KEY },
      body: JSON.stringify(args || {}),
    });
  } catch (e) {
    return { isError: true, text: "Could not reach the ONOMARK API: " + (e && e.message ? e.message : String(e)) };
  }
  const bodyText = await resp.text();
  let parsed;
  try {
    parsed = JSON.parse(bodyText);
  } catch {
    parsed = { raw: bodyText };
  }
  return {
    isError: resp.status >= 400,
    text: JSON.stringify({ http_status: resp.status, ...parsed }, null, 2),
  };
}

function send(obj) {
  process.stdout.write(JSON.stringify(obj) + "\n");
}

function reply(id, result) {
  send({ jsonrpc: "2.0", id, result });
}

function replyError(id, code, message) {
  send({ jsonrpc: "2.0", id, error: { code, message } });
}

async function handle(msg) {
  const { id, method, params } = msg;
  if (id === undefined || id === null) return; // notification: nothing to answer
  switch (method) {
    case "initialize": {
      const requested = params && params.protocolVersion ? params.protocolVersion : "2024-11-05";
      reply(id, {
        protocolVersion: requested,
        capabilities: { tools: {} },
        serverInfo: SERVER,
        instructions:
          "ONOMARK tools: trademark_search checks a name against nine trademark registers (US and EU live; Canada, Singapore, Brazil, Chile, Colombia, Peru and Ecuador from ONOMARK's own register databases, each with its coverage note); trademark_logo_check compares a logo with official logos of conflicting marks (US/EU); validate_vat, validate_iban and validate_email validate European business identifiers (1 credit each); sme_bundle runs VAT + IBAN + email + company in one call (20 credits).",
      });
      return;
    }
    case "ping":
      reply(id, {});
      return;
    case "tools/list":
      reply(id, {
        tools: TOOLS.map((t) => ({ name: t.name, description: t.description, inputSchema: t.inputSchema })),
      });
      return;
    case "tools/call": {
      const name = params && params.name;
      const tool = TOOLS.find((t) => t.name === name);
      if (!tool) {
        replyError(id, -32602, "Unknown tool: " + String(name));
        return;
      }
      const res = await callApi(tool.path, gatewayArgs(tool, params.arguments || {}));
      reply(id, { content: [{ type: "text", text: res.text }], isError: res.isError });
      return;
    }
    default:
      replyError(id, -32601, "Method not found: " + String(method));
  }
}

const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
rl.on("line", (line) => {
  const trimmed = line.trim();
  if (!trimmed) return;
  let msg;
  try {
    msg = JSON.parse(trimmed);
  } catch {
    return;
  }
  handle(msg).catch((e) => {
    if (msg && msg.id !== undefined && msg.id !== null) {
      replyError(msg.id, -32603, "Internal error: " + (e && e.message ? e.message : String(e)));
    }
  });
});
