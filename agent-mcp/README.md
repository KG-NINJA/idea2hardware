# Idea2Hardware Parts MCP v0.3

Working review build. Contains a local MCP server (stdio and loopback Streamable HTTP), a separately configurable Cloudflare Worker, part-review and proposed-service-scope tools. Does not take orders, accept payment, operate hardware, or change the existing website.

## Try locally
Node.js 20 or later; no install, secrets, external account, or paid API. Use Node.js 24 to reproduce QA.

```sh
node --test *.test.mjs
node local.mjs
```

For a local AI client supporting stdio, use this server definition with your actual local path:
```json
{"mcpServers":{"idea2hardware":{"command":"node","args":["/absolute/path/to/stdio.mjs"]}}}
```

For a Streamable HTTP client on the same computer, connect to `http://127.0.0.1:8792/mcp`. This is not a public URL. The pre-release Worker serves only `/mcp` and is off unless explicitly enabled. No live Cloudflare route or public remote client has been tested.

| Tool | Input | Result |
| --- | --- | --- |
| `prepare_parts_review` | `{"use_case":"wired-epaper-keyboard","ship_to":"JP"}` | quantities, public source links, unresolved checks |
| `get_selection_report_scope` | `{}` | proposed deliverables and an illustrative 9 USD service price, not an offer or payment request |

## Evidence boundaries
- For the reference build, one controller model, one driver and one panel appear as candidate items with official source links. Seeed's driver documentation lists the RP2040 and supports the specific 2.13-inch family; the exact pre-soldered controller variant, panel revision and this end-to-end combination were not independently bench-tested. A USB data cable and enclosure still require selection. No battery, Wi-Fi board or ESP32 is selected. Links contain no affiliate code or user data. Do not wire or power parts from a review draft.
- Retail inventory, prices, landed cost and part compatibility remain unknown. No live lookup, device operation or vendor cart is exposed. The proposed service has no approved sales price, SLA or refund terms and cannot charge money.
- Input stays limited to named fields; no free text, credentials, address or card data is needed. The application writes no event logs or storage. Cloud hosting log coverage and retention are not established by this test. Cross-origin browser calls are not accepted in this build; external server-to-server MCP compatibility requires staging validation.

## Tests and remaining launch gates
14 tests on Node (including separate stdio and HTTP server processes); not an official third-party client or physical validation. Before a public Cloudflare connection: confirm account cost/headroom and rate/abuse limits, run a permitted staged test with a real client, and obtain independent review of the exact artifact. Release the read-only service separately from the website. To roll back, turn off the flag and remove only the MCP route. The provided Worker config has no public route, previews, or enabled feature flag by default.

If the operator later approves the fixed fee, define deliverables, refund terms and turnaround first. Use a hosted payment screen for the buyer's own confirmation, never automatic agent payment. Keep retailer purchases, any affiliate commission and Idea2Hardware's fee separate. Accept evidence of settled service payment and independently verify its match to the same delivered order before recording revenue. Provider integration, fees, and fulfillment are not activated by this code.

Public preview status: https://github.com/KG-NINJA/idea2hardware/issues/9
Transport spec: https://modelcontextprotocol.io/specification/2025-11-25/basic/transports
