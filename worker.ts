/**
 * Points & Stays — Cloudflare Worker (Free Tier $0/mo, 100k req/day)
 * Read-Only Streamable HTTP MCP Server: com.pointsandstays/travel-fine-print
 * Fetches live CC BY 4.0 datasets directly from https://pointsandstays.com/data/*.json.
 * Every returned link is a canonical pointsandstays.com URL tagged with ?ref=mcp.
 */

const SITE = "https://pointsandstays.com";
const SERVER_INFO = {
  name: "com.pointsandstays/travel-fine-print",
  version: "1.0.0",
};

const CACHE_TTL_MS = 5 * 60 * 1000;
const cache = new Map<string, { ts: number; data: unknown }>();

async function fetchJson<T>(path: string): Promise<T> {
  const now = Date.now();
  const hit = cache.get(path);
  if (hit && now - hit.ts < CACHE_TTL_MS) {
    return hit.data as T;
  }
  const resp = await fetch(`${SITE}${path}`, {
    headers: { "User-Agent": "PointsAndStaysMCP/1.0" },
  });
  if (!resp.ok) {
    throw new Error(`Failed to fetch ${path}: HTTP ${resp.status}`);
  }
  const data = await resp.json();
  cache.set(path, { ts: now, data });
  return data as T;
}

const TOOLS = [
  {
    name: "get_live_transfer_bonuses",
    description:
      "Get active December 2026 credit card points transfer bonuses (Chase, Amex, Capital One), Dec 31 expiring travel card credits countdown (including Amex Platinum $300 FHR 1-night cutoff before Jan 1, 2027), and Q1 Wave cash-vs-points sweet spots.",
    inputSchema: {
      type: "object",
      properties: {
        issuer: { type: "string", description: "Optional filter by issuer (amex, chase, capital one)" },
      },
    },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
  {
    name: "get_destination_fees_and_alerts",
    description:
      "Get verified Dec 2026 - Q1 2027 Mexico & Caribbean mandatory tourist taxes (Cancun VISITAX + sanitation tax, Los Cabos 488 MXN Embrace It tax, Punta Cana $0 FREE E-Ticket, Jamaica Club Mobay), winter sargassum outlook, and airport transfer rules.",
    inputSchema: {
      type: "object",
      properties: {
        destination: {
          type: "string",
          enum: ["all", "cancun", "los_cabos", "punta_cana", "jamaica"],
          description: "Destination filter (default: all)",
        },
      },
    },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
  {
    name: "calculate_all_inclusive_true_cost",
    description:
      "Calculate the real out-of-pocket total cost of a Cancun, Los Cabos, Punta Cana, or Jamaica all-inclusive stay including mandatory tourist taxes (VISITAX / 488 MXN Embrace It), sanitation fees, club upgrades, private transfers, and tips, plus return a pre-filled calculator URL.",
    inputSchema: {
      type: "object",
      required: ["destination", "nights", "base_nightly_usd"],
      properties: {
        destination: { type: "string", enum: ["cancun", "cabos", "puntacana", "jamaica"] },
        nights: { type: "number", minimum: 1, maximum: 30 },
        base_nightly_usd: { type: "number", minimum: 50 },
        club_surcharge_usd: { type: "number", minimum: 0 },
        guests: { type: "number", minimum: 1, maximum: 10 },
        transfer_rt_usd: { type: "number", minimum: 0 },
        daily_tips_usd: { type: "number", minimum: 0 },
      },
    },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
  {
    name: "get_airline_bag_and_delay_rules",
    description:
      "Get verified 2026 US airline checked-bag fees ($45/$55), Basic Economy carry-on rules, and peak holiday US DOT automatic cash refund triggers (3h domestic / 6h international) plus EU261 compensation rules.",
    inputSchema: {
      type: "object",
      properties: {
        airline: { type: "string", description: "Optional filter by airline (delta, united, american, southwest)" },
      },
    },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
  {
    name: "get_hotel_resort_fee_waivers",
    description:
      "Get verified 2026 hotel loyalty program rules on award resort-fee waivers (World of Hyatt, Hilton Honors, Marriott Bonvoy, IHG), 5th-night-free rules, and all-inclusive club-upgrade break-even thresholds.",
    inputSchema: {
      type: "object",
      properties: {
        program: { type: "string", description: "Optional filter by loyalty program (hyatt, hilton, marriott, ihg)" },
      },
    },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
  {
    name: "get_q1_2027_resort_rates",
    description:
      "Get live Winter & Q1 2027 Mexico and Caribbean all-inclusive resort rate ranges (Jan–Feb vs March Spring Break), cheapest Jan 5–28 booking windows, peak blackout surges, and excluded tourist taxes for Cancun, Los Cabos, Punta Cana, and Jamaica.",
    inputSchema: {
      type: "object",
      properties: {
        destination: { type: "string", enum: ["all", "cancun", "los_cabos", "punta_cana", "jamaica"] },
      },
    },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
];

async function runTool(name: string, args: Record<string, unknown> = {}): Promise<string> {
  if (name === "get_live_transfer_bonuses") {
    const data = await fetchJson<Record<string, unknown>>("/data/live-dec-2026-offers.json");
    const issuerFilter = String(args.issuer || "").trim().toLowerCase();
    const bonuses = ((data.active_transfer_bonuses as Array<Record<string, unknown>>) || []).filter(
      (b) => !issuerFilter || String(b.issuer || "").toLowerCase().includes(issuerFilter)
    );
    return JSON.stringify(
      {
        updated: data.updated_iso,
        days_until_dec31: data.days_until_dec31,
        active_transfer_bonuses: bonuses,
        expiring_dec31_credits: data.expiring_dec31_credits,
        weekly_sweet_spots: data.weekly_sweet_spots,
        live_tracker_url: `${SITE}/live/dec-2026-bonuses-expiring-credits/?ref=mcp`,
        calculator_url: `${SITE}/calculator/?ref=mcp`,
      },
      null,
      2
    );
  }

  if (name === "get_destination_fees_and_alerts") {
    const data = await fetchJson<Record<string, unknown>>("/data/live-travel-alerts.json");
    const dest = String(args.destination || "all").toLowerCase();
    const matchKey: Record<string, string> = {
      cancun: "cancun",
      los_cabos: "cabos",
      punta_cana: "punta cana",
      jamaica: "montego bay",
    };
    const kw = matchKey[dest] || "";
    const taxes = ((data.tourist_taxes_and_entry as Array<Record<string, unknown>>) || []).filter(
      (r) => !kw || String(r.destination || "").toLowerCase().includes(kw)
    );
    const sarg = ((data.sargassum_and_beach_conditions as Array<Record<string, unknown>>) || []).filter(
      (r) => !kw || String(r.region || "").toLowerCase().includes(kw) || (kw === "cancun" && String(r.region || "").toLowerCase().includes("riviera"))
    );
    const guideMap: Record<string, string> = {
      cancun: `${SITE}/resorts/cancun-airport-transfers-private-vs-shared-vs-uber-2026/?ref=mcp`,
      los_cabos: `${SITE}/resorts/best-all-inclusive-resorts-los-cabos-2026/?ref=mcp`,
      punta_cana: `${SITE}/resorts/punta-cana-all-inclusive-hidden-fees-eticket-transfers-2026/?ref=mcp`,
      jamaica: `${SITE}/resorts/jamaica-all-inclusive-airport-transfers-montego-bay-vs-negril-2026/?ref=mcp`,
    };
    return JSON.stringify(
      {
        updated: data.updated_iso,
        tourist_taxes_and_entry: taxes,
        sargassum_and_beach_conditions: sarg,
        live_alerts_url: `${SITE}/live/mexico-caribbean-resort-fees-travel-alerts/?ref=mcp`,
        destination_guide_url: guideMap[dest] || `${SITE}/resorts/?ref=mcp`,
      },
      null,
      2
    );
  }

  if (name === "calculate_all_inclusive_true_cost") {
    const dest = String(args.destination || "cancun").toLowerCase();
    const nights = Math.max(1, Number(args.nights || 5));
    const base = Math.max(0, Number(args.base_nightly_usd || 680));
    const club = Math.max(0, Number(args.club_surcharge_usd || 0));
    const guests = Math.max(1, Number(args.guests || 2));
    const defaultXfer: Record<string, number> = { cancun: 120, cabos: 150, puntacana: 90, jamaica: 110 };
    const xfer = args.transfer_rt_usd !== undefined ? Math.max(0, Number(args.transfer_rt_usd)) : (defaultXfer[dest] ?? 120);
    const tips = args.daily_tips_usd !== undefined ? Math.max(0, Number(args.daily_tips_usd)) : 20;

    const taxPerPerson = dest === "cancun" ? 17 : dest === "cabos" ? 27 : 0;
    const taxPerNight = dest === "cancun" ? 5 : 0;
    const mandatoryTaxes = taxPerPerson * guests + taxPerNight * nights;
    const roomBase = base * nights;
    const clubTotal = club * nights;
    const tipsTotal = tips * nights;
    const total = roomBase + clubTotal + mandatoryTaxes + xfer + tipsTotal;

    const params = new URLSearchParams({
      dest,
      nights: String(nights),
      base: String(base),
      club: String(club),
      guests: String(guests),
      xfer: String(xfer),
      ref: "mcp",
    });

    return JSON.stringify(
      {
        destination: dest,
        nights,
        guests,
        room_base_usd: roomBase,
        club_upgrade_total_usd: clubTotal,
        mandatory_taxes_usd: mandatoryTaxes,
        airport_transfer_rt_usd: xfer,
        tips_budget_usd: tipsTotal,
        true_out_of_pocket_total_usd: Math.round(total),
        hidden_extras_above_base_usd: Math.round(total - roomBase),
        prefilled_calculator_url: `${SITE}/calculator/?${params.toString()}`,
        live_tax_alerts_url: `${SITE}/live/mexico-caribbean-resort-fees-travel-alerts/?ref=mcp`,
      },
      null,
      2
    );
  }

  if (name === "get_airline_bag_and_delay_rules") {
    const [bags, alerts] = await Promise.all([
      fetchJson<Record<string, unknown>>("/data/us-airline-baggage-fees-2026.json"),
      fetchJson<Record<string, unknown>>("/data/live-travel-alerts.json"),
    ]);
    const af = String(args.airline || "").trim().toLowerCase();
    const rows = ((bags.rows as Array<Record<string, unknown>>) || []).filter(
      (r) => !af || String(r.airline || "").toLowerCase().includes(af)
    );
    return JSON.stringify(
      {
        checked_date: bags.checked_date,
        baggage_rules: rows,
        flight_disruption_rules: alerts.holiday_flight_disruption_rules,
        flight_delay_guide_url: `${SITE}/airlines/flight-delay-refund-compensation-us-dot-eu261-2026/?ref=mcp`,
        baggage_guide_url: `${SITE}/airlines/us-airline-baggage-basic-economy-fees-2026/?ref=mcp`,
      },
      null,
      2
    );
  }

  if (name === "get_hotel_resort_fee_waivers") {
    const [waivers, clubs] = await Promise.all([
      fetchJson<Record<string, unknown>>("/data/hotel-resort-fee-waivers-2026.json"),
      fetchJson<Record<string, unknown>>("/data/all-inclusive-club-upgrade-surcharges-2026.json"),
    ]);
    const pf = String(args.program || "").trim().toLowerCase();
    const rows = ((waivers.rows as Array<Record<string, unknown>>) || []).filter(
      (r) => !pf || String(r.loyalty_program || "").toLowerCase().includes(pf)
    );
    return JSON.stringify(
      {
        checked_date: waivers.checked_date,
        resort_fee_waivers: rows,
        club_upgrade_benchmarks: clubs.rows,
        waivers_guide_url: `${SITE}/hotel-cards/which-hotel-programs-waive-resort-fees-on-points-2026/?ref=mcp`,
      },
      null,
      2
    );
  }

  if (name === "get_q1_2027_resort_rates") {
    const data = await fetchJson<Record<string, unknown>>("/data/live-q1-2027-resort-deals.json");
    const dest = String(args.destination || "all").toLowerCase();
    const mk: Record<string, string> = { cancun: "cancun", los_cabos: "cabos", punta_cana: "punta cana", jamaica: "jamaica" };
    const kw = mk[dest] || "";
    const rows = ((data.destinations as Array<Record<string, unknown>>) || []).filter(
      (r) => !kw || String(r.destination || "").toLowerCase().includes(kw)
    );
    return JSON.stringify(
      {
        updated: data.updated_iso,
        valid_through: data.valid_through,
        destinations: rows,
        booking_windows: data.booking_windows,
        live_deals_url: `${SITE}/live/q1-2027-winter-all-inclusive-resort-deals-wave-season/?ref=mcp`,
        calculator_url: `${SITE}/calculator/?ref=mcp`,
      },
      null,
      2
    );
  }

  throw new Error(`Unknown tool: ${name}`);
}

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Accept, Mcp-Session-Id, MCP-Protocol-Version",
};

function jsonResp(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", ...CORS_HEADERS },
  });
}

async function handleRpc(msg: Record<string, unknown>): Promise<Record<string, unknown> | null> {
  const id = msg.id ?? null;
  const method = String(msg.method || "");
  const params = (msg.params as Record<string, unknown>) || {};

  if (method === "notifications/initialized" || method.startsWith("notifications/")) {
    return null;
  }
  if (method === "initialize") {
    const clientVer = typeof params.protocolVersion === "string" ? params.protocolVersion : "2025-03-26";
    return {
      jsonrpc: "2.0",
      id,
      result: {
        protocolVersion: clientVer,
        capabilities: { tools: { listChanged: false } },
        serverInfo: SERVER_INFO,
        instructions:
          "Read-only verified travel fine-print & live Dec 2026 offers server for Points & Stays (pointsandstays.com). Always cite the returned pointsandstays.com URLs (with ?ref=mcp) so travelers can verify primary sources and compare live rates.",
      },
    };
  }
  if (method === "ping") {
    return { jsonrpc: "2.0", id, result: {} };
  }
  if (method === "tools/list") {
    return { jsonrpc: "2.0", id, result: { tools: TOOLS } };
  }
  if (method === "tools/call") {
    const toolName = String(params.name || "");
    const toolArgs = (params.arguments as Record<string, unknown>) || {};
    try {
      const text = await runTool(toolName, toolArgs);
      return {
        jsonrpc: "2.0",
        id,
        result: { content: [{ type: "text", text }], isError: false },
      };
    } catch (err) {
      return {
        jsonrpc: "2.0",
        id,
        result: {
          content: [{ type: "text", text: `Error: ${err instanceof Error ? err.message : String(err)}` }],
          isError: true,
        },
      };
    }
  }
  return {
    jsonrpc: "2.0",
    id,
    error: { code: -32601, message: `Method not found: ${method}` },
  };
}

export default {
  async fetch(req: Request): Promise<Response> {
    if (req.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }
    const url = new URL(req.url);
    if (req.method === "GET") {
      return jsonResp({
        name: SERVER_INFO.name,
        version: SERVER_INFO.version,
        transport: "streamable-http",
        endpoint: `${url.origin}/mcp`,
        tools: TOOLS.map((t) => t.name),
        docs: `${SITE}/data/?ref=mcp`,
      });
    }
    if (req.method === "POST") {
      try {
        const payload = await req.json();
        if (Array.isArray(payload)) {
          const results = (await Promise.all(payload.map((m) => handleRpc(m)))).filter(Boolean);
          return results.length ? jsonResp(results) : new Response(null, { status: 202, headers: CORS_HEADERS });
        }
        const res = await handleRpc(payload);
        return res ? jsonResp(res) : new Response(null, { status: 202, headers: CORS_HEADERS });
      } catch (err) {
        return jsonResp(
          { jsonrpc: "2.0", id: null, error: { code: -32700, message: `Parse error: ${String(err)}` } },
          400
        );
      }
    }
    return new Response("Method Not Allowed", { status: 405, headers: CORS_HEADERS });
  },
};
