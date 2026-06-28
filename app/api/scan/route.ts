import { ScanCommand, PutItemCommand } from "@aws-sdk/client-dynamodb";
import { unmarshall, marshall } from "@aws-sdk/util-dynamodb";
import { v4 as uuidv4 } from "uuid";
import { NextRequest, NextResponse } from "next/server";
import { dynamoClient, TABLE_NAME, SCAN_RESULTS_TABLE } from "@/lib/dynamodb";

// ── Types ─────────────────────────────────────────────────────────────────────
interface SecurityRule {
  rule_id: string;
  keyword: string;
  category: string;
  weight: number;
}

// ── Default ruleset (used when DynamoDB table is empty or unreachable) ────────
const DEFAULT_RULES: SecurityRule[] = [
  { rule_id: "r01", keyword: "encryption",      category: "Data Security",   weight: 15 },
  { rule_id: "r02", keyword: "authentication",  category: "Access Control",  weight: 12 },
  { rule_id: "r03", keyword: "SOC2",            category: "Compliance",      weight: 14 },
  { rule_id: "r04", keyword: "ISO",             category: "Compliance",      weight: 10 },
  { rule_id: "r05", keyword: "firewall",        category: "Network Security",weight: 10 },
  { rule_id: "r06", keyword: "audit",           category: "Governance",      weight: 8  },
  { rule_id: "r07", keyword: "vulnerability",   category: "Risk Management", weight: 12 },
  { rule_id: "r08", keyword: "penetration",     category: "Testing",         weight: 12 },
  { rule_id: "r09", keyword: "compliance",      category: "Governance",      weight: 10 },
  { rule_id: "r10", keyword: "security",        category: "General",         weight: 8  },
  { rule_id: "r11", keyword: "GDPR",            category: "Privacy",         weight: 10 },
  { rule_id: "r12", keyword: "HIPAA",           category: "Privacy",         weight: 10 },
  { rule_id: "r13", keyword: "MFA",             category: "Access Control",  weight: 12 },
  { rule_id: "r14", keyword: "backup",          category: "Resilience",      weight: 8  },
  { rule_id: "r15", keyword: "incident",        category: "Response",        weight: 10 },
];

// ── POST /api/scan ─────────────────────────────────────────────────────────────
export async function POST(req: NextRequest) {
  try {
    // 1. Parse & validate input ────────────────────────────────────────────────
    const body = await req.json().catch(() => ({}));
    const { vendorName, profileText } = body as {
      vendorName?: string;
      profileText?: string;
    };

    if (!profileText?.trim()) {
      return NextResponse.json(
        { error: "profileText is required." },
        { status: 400 }
      );
    }

    // 2. Fetch rules from DynamoDB SecurityRules table ─────────────────────────
    let rules: SecurityRule[] = [];
    let usingFallback = false;

    try {
      console.log("[scan] Fetching rules from DynamoDB table:", TABLE_NAME);
      const { Items = [] } = await dynamoClient.send(
        new ScanCommand({ TableName: TABLE_NAME })
      );
      console.log("[scan] Retrieved", Items.length, "items from DynamoDB");

      rules = Items.map((item) => {
        const r = unmarshall(item);
        return {
          rule_id:  String(r.rule_id  ?? r.id ?? uuidv4()),
          keyword:  String(r.keyword  ?? ""),
          category: String(r.category ?? "General"),
          weight:   Number(r.weight   ?? 0),
        };
      }).filter((r) => r.keyword.length > 0);
    } catch (dbErr) {
      console.warn(
        "[scan] DynamoDB fetch failed, using default ruleset:",
        dbErr instanceof Error ? dbErr.message : dbErr
      );
      usingFallback = true;
    }

    if (rules.length === 0) {
      console.log("[scan] No rules found, using built-in default ruleset");
      rules = DEFAULT_RULES;
      usingFallback = true;
    }

    // 3. Keyword matching with word-boundary regex ─────────────────────────────
    let totalWeight = 0;
    let matchedWeight = 0;
    const matchedRules: SecurityRule[] = [];
    const missedRules: SecurityRule[] = [];

    for (const rule of rules) {
      const weight = Number(rule.weight) || 0;
      totalWeight += weight;

      // Escape special regex chars in the keyword before using it
      const escapedKeyword = rule.keyword.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const regex = new RegExp(`\\b${escapedKeyword}\\b`, "i");

      if (regex.test(profileText)) {
        matchedWeight += weight;
        matchedRules.push(rule);
      } else {
        missedRules.push(rule);
      }
    }

    console.log(
      `[scan] Matched ${matchedRules.length} / ${rules.length} rules | weight ${matchedWeight} / ${totalWeight}`
    );

    // 4. Scoring — blended count + weight so partial matches score fairly ──────
    const countCoverage  = rules.length > 0 ? matchedRules.length / rules.length : 0;
    const weightCoverage = totalWeight > 0  ? matchedWeight / totalWeight        : 0;
    // Average of both so matching 5/15 keywords ≈ 33% coverage → risk ~67
    const coverage  = (countCoverage + weightCoverage) / 2;
    const riskScore = Math.round((1 - coverage) * 100);

    // 5. Status allocation ─────────────────────────────────────────────────────
    // Green  : ≥60% coverage  (score 0-40)
    // Yellow : 30-60% coverage (score 40-70)
    // Red    : <30% coverage  (score 70-100)
    const status: string =
      riskScore <= 40
        ? "Green (Safe)"
        : riskScore <= 70
        ? "Yellow (Medium Risk)"
        : "Red (High Risk)";

    // 6. Log result to ScanResults table ──────────────────────────────────────
    const scanId    = uuidv4();
    const timestamp = new Date().toISOString();

    const logItem = {
      PK:             `SCAN#${scanId}`,   // partition key required by table schema
      SK:             "RESULT",            // sort key required by table schema
      scan_id:        scanId,
      vendor_name:    vendorName?.trim() || "Unknown",
      timestamp,
      risk_score:     riskScore,
      status,
      matched_rules:  matchedRules.map((r) => r.keyword),
      matched_count:  matchedRules.length,
      total_rules:    rules.length,
      coverage_percent: Math.round(coverage * 100),
      used_fallback:  usingFallback,
    };

    try {
      await dynamoClient.send(
        new PutItemCommand({
          TableName: SCAN_RESULTS_TABLE,
          Item: marshall(logItem, { removeUndefinedValues: true }),
        })
      );
      console.log("[scan] Result logged to", SCAN_RESULTS_TABLE, "scan_id:", scanId);
    } catch (putErr) {
      // Non-fatal — we still return results even if logging fails
      console.warn(
        "[scan] Failed to log to ScanResults:",
        putErr instanceof Error ? putErr.message : putErr
      );
    }

    // 7. Return response ───────────────────────────────────────────────────────
    return NextResponse.json({
      scan_id:          scanId,
      vendor_name:      vendorName?.trim() || "Unknown",
      timestamp,
      risk_score:       riskScore,
      status,
      matched_rules:    matchedRules,
      missed_rules:     missedRules,
      total_rules:      rules.length,
      matched_count:    matchedRules.length,
      coverage_percent: Math.round(coverage * 100),
      used_fallback:    usingFallback,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    console.error("[scan] Unhandled error:", message);
    return NextResponse.json(
      { error: `Scan failed: ${message}` },
      { status: 500 }
    );
  }
}
