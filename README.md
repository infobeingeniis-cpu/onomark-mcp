# ONOMARK MCP Server

A thin [Model Context Protocol](https://modelcontextprotocol.io) server that wraps the **ONOMARK API** as tools for AI agents:

[![onomark MCP server](https://glama.ai/mcp/servers/@infobeingeniis-cpu/onomark-mcp/badge)](https://glama.ai/mcp/servers/@infobeingeniis-cpu/onomark-mcp)


| Tool | What it does | Cost |
|---|---|---|
| `trademark_search` | Check a brand name against nine trademark registers — the US & EU queried live, and Canada, Singapore, Brazil, Chile, Colombia, Peru and Ecuador from ONOMARK's own register databases, each with its coverage note — verdict (`conflict` / `high_risk` / `review` / `clear`), matching marks and a plain-language risk explanation | 100 → 50 credits by monthly volume |
| `trademark_logo_check` | Compare your logo with the official logos of conflicting registered marks (US or EU): estimated similarity + OCR text of both logos | 200 credits |
| `validate_vat` | Validate an EU VAT number; registered company name and address, official consultation number when a requester VAT is provided | 1 credit |
| `validate_iban` | IBAN structure, mod-97 check digits, country and SEPA zone | 1 credit |
| `validate_email` | Email format and mail-server (MX) check — mailbox existence is never claimed | 1 credit |
| `sme_bundle` | VAT + IBAN + email + company data in one call, for onboarding and invoicing flows | 20 credits |

Answers are per query only — bulk register data is never returned. If a check cannot be completed, the API refunds the charge in full.

## Get an API key

Create a free account in the developer panel: **https://onomark.com/developers/panel/**
New accounts start with **25 free trial credits** (valid 15 days, no card). Paid credits never expire (packs: €10 = 1,000 · €50 = 6,250 · €200 = 33,000).

## Install

Zero dependencies — only Node.js ≥ 18 is required.

### Option A: run straight from GitHub

```json
{
  "mcpServers": {
    "onomark": {
      "command": "npx",
      "args": ["-y", "github:infobeingeniis-cpu/onomark-mcp"],
      "env": { "ONOMARK_API_KEY": "onmk_tu_clave" }
    }
  }
}
```

### Option B: clone

```bash
git clone https://github.com/infobeingeniis-cpu/onomark-mcp.git
cd onomark-mcp
```

```json
{
  "mcpServers": {
    "onomark": {
      "command": "node",
      "args": ["/path/to/onomark-mcp/index.js"],
      "env": { "ONOMARK_API_KEY": "onmk_tu_clave" }
    }
  }
}
```

### Option C: Docker

```bash
docker build -t onomark-mcp .
docker run -i --rm -e ONOMARK_API_KEY=onmk_tu_clave onomark-mcp
```

The same JSON block works in Claude Desktop, Cursor, VS Code and other MCP clients — only the config file location changes.

## Example prompts for your agent

- “Check the name VELORA for a US trademark conflict before I launch it.”
- “Validate the VAT number IE 6388047V and tell me which company it belongs to.”
- “Onboard this supplier: VAT DE 123456789, IBAN DE89 3704 0044 0532 0130 00, billing@example.com — run the SME bundle.”

## Links

- API docs and pricing: https://onomark.com/developers/ · https://onomark.com/developers/pricing/
- OpenAPI 3.1: https://raw.githubusercontent.com/infobeingeniis-cpu/onomark-api/main/openapi.yaml
- llms.txt: https://onomark.com/llms.txt · full reference: https://onomark.com/llms-full.txt
- Support: support@onomark.com

## License

MIT
