# Points & Stays MCP Server (`com.pointsandstays/travel-fine-print`)
[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-dpwonder-pointsandstays-mcp-dc43b5f1/badge.svg)](https://www.tensorblock.co/mcp/servers/github-dpwonder-pointsandstays-mcp-dc43b5f1)


Official read-only **Model Context Protocol (`streamable-http`)** server backed by daily-verified, keyless **2027 Q1 Reset & Travel Fine-Print Datasets** on **[Points & Stays](https://pointsandstays.com/)** (`CC BY 4.0`).

- **Official MCP Registry:** [`com.pointsandstays/travel-fine-print@1.0.0`](https://registry.modelcontextprotocol.io/v0.1/servers?search=pointsandstays) (`status: active`)
- **Glama MCP Connector:** [![Points & Stays MCP connector](https://glama.ai/mcp/connectors/com.pointsandstays/travel-fine-print/badges/score.svg)](https://glama.ai/mcp/connectors/com.pointsandstays/travel-fine-print)
- **Live Remote Endpoint (No API Key / No Sign-In):** `https://pointsandstays-mcp.team-f86.workers.dev/mcp`
- **Archival Open-Data DOI:** [`10.5281/zenodo.25025260`](https://doi.org/10.5281/zenodo.25025260)

## Q1 2027 Resort Comparisons & Card-Credit Reset Guides (Human-Verified Benchmarks)

- **Amex Platinum $600 Lodging Credit (2027 2-Night Rule):** [Amex FHR 2-Night Minimum & Portal Markup Audit](https://pointsandstays.com/hotel-cards/amex-platinum-hotel-collection-fhr-credit-2026/)
- **Hilton Aspire $200 H1 Resort Credit:** [Participating Resorts Directory & Pay-at-Property Trap](https://pointsandstays.com/hotel-cards/hilton-aspire-200-resort-credit-eligible-list-december-2026/)
- **Chase Sapphire Jan 7, 2027 Referral Change:** [Existing Sapphire Holder Referral Cutoff Guide](https://pointsandstays.com/hotel-cards/chase-sapphire-january-2027-referral-rule-change/)
- **Cancun / Playa Mujeres Resort Head-to-Head:** [Secrets Maroma vs Excellence Playa Mujeres (2027 Q1 Cost)](https://pointsandstays.com/resorts/secrets-maroma-vs-excellence-playa-mujeres-2026/) · [Hilton Cancun vs Hilton Cancun Mar Caribe](https://pointsandstays.com/resorts/hilton-cancun-all-inclusive-vs-hilton-cancun-mar-caribe-2026/)
- **Interactive All-Inclusive True-Cost Calculator:** [Calculate Total Stay Cost + Tourist Taxes (`/calculator/`)](https://pointsandstays.com/calculator/)

## Quick Connect (Claude, Cursor, VS Code, Windsurf)

Add the remote Streamable HTTP server directly to your MCP client config (zero API keys, zero local install):

```json
{
  "mcpServers": {
    "points-and-stays": {
      "type": "streamable-http",
      "url": "https://pointsandstays-mcp.team-f86.workers.dev/mcp"
    }
  }
}
```

Or test directly with `curl`:

```bash
curl -s https://pointsandstays-mcp.team-f86.workers.dev/
```

## Available Read-Only Tools (6)

| Tool | Description | Backing Source |
|---|---|---|
| `get_live_transfer_bonuses` | Live points transfer bonuses (Chase, Amex, Capital One), 2027 H1 credit resets (Amex FHR 2-night minimum, Hilton Aspire $200 H1, Chase Jan 7 rule), and Q1 Wave sweet spots. | [`/data/live-dec-2026-offers.json`](https://pointsandstays.com/data/live-dec-2026-offers.json) |
| `get_destination_fees_and_alerts` | Verified 2027 Mexico & Caribbean mandatory tourist taxes (Cancun VISITAX + sanitation tax, Los Cabos `488 MXN` Embrace It tax, Punta Cana `$0` E-Ticket, Jamaica Club Mobay), winter sargassum outlook, and airport transfer rules. | [`/data/live-travel-alerts.json`](https://pointsandstays.com/data/live-travel-alerts.json) |
| `calculate_all_inclusive_true_cost` | Computes real out-of-pocket total stay cost (mandatory tourist taxes, club upgrades, private transfers, tips) and returns a pre-filled interactive [True-Cost Calculator](https://pointsandstays.com/calculator/) link. | [`/calculator/`](https://pointsandstays.com/calculator/) |
| `get_airline_bag_and_delay_rules` | Verified US airline checked-bag fees (`$45`/`$55`), Basic Economy carry-on rules, and US DOT automatic cash refund triggers (`3h` domestic / `6h` international) + EU261 compensation rules. | [`/data/us-airline-baggage-fees-2026.json`](https://pointsandstays.com/data/us-airline-baggage-fees-2026.json) |
| `get_hotel_resort_fee_waivers` | Verified award resort-fee waivers (World of Hyatt, Hilton Honors, Marriott Bonvoy, IHG), 5th-night-free rules, and all-inclusive club-upgrade break-even thresholds. | [`/data/hotel-resort-fee-waivers-2026.json`](https://pointsandstays.com/data/hotel-resort-fee-waivers-2026.json) |
| `get_q1_2027_resort_rates` | Live Winter & Q1 2027 Mexico and Caribbean all-inclusive resort rate ranges (Jan–Feb vs March Spring Break), cheapest Jan 5–28 booking windows, peak blackout surges, and excluded tourist taxes for Cancun, Los Cabos, Punta Cana, and Jamaica. | [`/data/live-q1-2027-resort-deals.json`](https://pointsandstays.com/data/live-q1-2027-resort-deals.json) |

## Open Data & Standards
- **AI Reading List:** https://pointsandstays.com/llms.txt
- **OpenAPI 3.1 Spec:** https://pointsandstays.com/openapi.json
- **Live Credit Resets & Bonuses Tracker:** https://pointsandstays.com/live/dec-2026-bonuses-expiring-credits/
- **Live Mexico & Caribbean Resort Fees & Travel Alerts:** https://pointsandstays.com/live/mexico-caribbean-resort-fees-travel-alerts/
- **Live Q1 2027 Winter All-Inclusive Resort Deals & Wave Season Rates:** https://pointsandstays.com/live/q1-2027-winter-all-inclusive-resort-deals-wave-season/

## License & Contact
- **Server Source Code:** `MIT` ([LICENSE](./LICENSE))
- **Underlying Travel Datasets (`/data/*.json`, CSV):** `CC BY 4.0` (https://creativecommons.org/licenses/by/4.0/)
- **Maintainer:** **Points & Stays Team** (`team@pointsandstays.com`)
