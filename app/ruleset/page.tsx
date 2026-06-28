import { ScanCommand } from '@aws-sdk/client-dynamodb';
import { unmarshall } from '@aws-sdk/util-dynamodb';
import { SidebarInset, SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar';
import { AppSidebar } from '@/components/app-sidebar';
import { Separator } from '@/components/ui/separator';
import { Shield, ChevronRight, Grid3x3, Tag, Database, AlertTriangle } from 'lucide-react';
import { dynamoClient, MAIN_TABLE } from '@/lib/dynamodb';

const CATEGORY_COLORS: Record<string, string> = {
  'Data Security':    'bg-blue-500/10 text-blue-400 border-blue-500/25',
  'Access Control':   'bg-violet-500/10 text-violet-400 border-violet-500/25',
  'Compliance':       'bg-emerald-500/10 text-emerald-400 border-emerald-500/25',
  'Network Security': 'bg-cyan-500/10 text-cyan-400 border-cyan-500/25',
  'Governance':       'bg-amber-500/10 text-amber-400 border-amber-500/25',
  'Risk Management':  'bg-rose-500/10 text-rose-400 border-rose-500/25',
  'Testing':          'bg-orange-500/10 text-orange-400 border-orange-500/25',
  'General':          'bg-slate-500/10 text-slate-400 border-slate-500/25',
  'Privacy':          'bg-pink-500/10 text-pink-400 border-pink-500/25',
  'Resilience':       'bg-teal-500/10 text-teal-400 border-teal-500/25',
  'Response':         'bg-indigo-500/10 text-indigo-400 border-indigo-500/25',
};

const DEFAULT_RULES = [
  { rule_id: 'r01', keyword: 'encryption',     category: 'Data Security',    weight: 15 },
  { rule_id: 'r02', keyword: 'authentication', category: 'Access Control',   weight: 12 },
  { rule_id: 'r03', keyword: 'SOC2',           category: 'Compliance',       weight: 14 },
  { rule_id: 'r04', keyword: 'ISO',            category: 'Compliance',       weight: 10 },
  { rule_id: 'r05', keyword: 'firewall',       category: 'Network Security', weight: 10 },
  { rule_id: 'r06', keyword: 'audit',          category: 'Governance',       weight: 8  },
  { rule_id: 'r07', keyword: 'vulnerability',  category: 'Risk Management',  weight: 12 },
  { rule_id: 'r08', keyword: 'penetration',    category: 'Testing',          weight: 12 },
  { rule_id: 'r09', keyword: 'compliance',     category: 'Governance',       weight: 10 },
  { rule_id: 'r10', keyword: 'security',       category: 'General',          weight: 8  },
  { rule_id: 'r11', keyword: 'GDPR',           category: 'Privacy',          weight: 10 },
  { rule_id: 'r12', keyword: 'HIPAA',          category: 'Privacy',          weight: 10 },
  { rule_id: 'r13', keyword: 'MFA',            category: 'Access Control',   weight: 12 },
  { rule_id: 'r14', keyword: 'backup',         category: 'Resilience',       weight: 8  },
  { rule_id: 'r15', keyword: 'incident',       category: 'Response',         weight: 10 },
];

async function fetchRules() {
  try {
    const { Items = [] } = await dynamoClient.send(
      new ScanCommand({
        TableName: MAIN_TABLE,
        FilterExpression: 'begins_with(PK, :prefix)',
        ExpressionAttributeValues: { ':prefix': { S: 'RULE#' } },
      })
    );
    const rules = Items.map((item) => {
      const r = unmarshall(item);
      return {
        rule_id:  String(r.rule_id  ?? r.PK ?? '—').replace('RULE#', ''),
        keyword:  String(r.keyword  ?? ''),
        category: String(r.category ?? 'General'),
        weight:   Number(r.weight   ?? 0),
      };
    }).filter((r) => r.keyword.length > 0);

    if (rules.length > 0) return { rules, source: 'dynamodb' as const };
    return { rules: DEFAULT_RULES, source: 'fallback' as const };
  } catch {
    return { rules: DEFAULT_RULES, source: 'fallback' as const };
  }
}

export default async function RulesetPage() {
  const { rules, source } = await fetchRules();
  const totalWeight = rules.reduce((s, r) => s + r.weight, 0);
  const categories  = [...new Set(rules.map((r) => r.category))];

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset className="flex flex-col min-h-svh bg-background">

        <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center gap-3 border-b border-border/50 bg-background/80 backdrop-blur-sm px-4">
          <SidebarTrigger className="text-muted-foreground hover:text-foreground" />
          <Separator orientation="vertical" className="h-5 opacity-30" />
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Shield className="h-3.5 w-3.5 text-emerald-500" />
            <span>Platform</span>
            <ChevronRight className="h-3 w-3 opacity-40" />
            <span className="text-foreground font-medium">Global Ruleset Manager</span>
          </div>
          <div className="ml-auto">
            <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-medium ${
              source === 'dynamodb'
                ? 'border-emerald-500/25 bg-emerald-500/10 text-emerald-400'
                : 'border-amber-500/25 bg-amber-500/10 text-amber-400'
            }`}>
              <span className={`h-1.5 w-1.5 rounded-full ${source === 'dynamodb' ? 'bg-emerald-500' : 'bg-amber-500'}`} />
              {source === 'dynamodb' ? `Live · DynamoDB (${rules.length} rules)` : 'Built-in Fallback Ruleset'}
            </span>
          </div>
        </header>

        <div className="flex-1 overflow-auto">
          <div className="mx-auto max-w-6xl px-4 py-8 md:px-8">

            <div className="mb-8">
              <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/25 bg-emerald-500/5 px-3 py-1 mb-3">
                <Database className="h-3 w-3 text-emerald-500" />
                <span className="text-xs font-medium text-emerald-400 tracking-wide">
                  {MAIN_TABLE} · RULE# prefix
                </span>
              </div>
              <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-foreground mb-2">Global Ruleset Manager</h1>
              <p className="text-sm text-muted-foreground max-w-lg">
                Security keyword rules queried live from DynamoDB. Each rule carries a weight used to compute the vendor risk score.
              </p>
            </div>

            {source === 'fallback' && (
              <div className="mb-6 flex items-start gap-3 rounded-xl border border-amber-500/30 bg-amber-500/5 px-4 py-3.5">
                <AlertTriangle className="h-4 w-4 text-amber-400 flex-shrink-0 mt-0.5" />
                <p className="text-sm text-amber-300/80">
                  No <code className="bg-amber-500/10 px-1 rounded text-xs">RULE#</code> items found in <code className="bg-amber-500/10 px-1 rounded text-xs">{MAIN_TABLE}</code>.
                  Showing built-in fallback ruleset. To manage rules dynamically, add items with <code className="bg-amber-500/10 px-1 rounded text-xs">PK=&quot;RULE#r01&quot;</code> to your DynamoDB table.
                </p>
              </div>
            )}

            {/* Stats */}
            <div className="grid grid-cols-3 gap-4 mb-8">
              {[
                { icon: Grid3x3, label: 'Total Rules',  value: rules.length        },
                { icon: Tag,     label: 'Categories',   value: categories.length   },
                { icon: Database,label: 'Total Weight', value: totalWeight         },
              ].map((s) => (
                <div key={s.label} className="rounded-xl border border-border/60 bg-card/50 p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <s.icon className="h-3.5 w-3.5 text-emerald-500" />
                    <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">{s.label}</span>
                  </div>
                  <p className="text-2xl font-bold text-foreground">{s.value}</p>
                </div>
              ))}
            </div>

            {/* Table */}
            <div className="rounded-2xl border border-border/60 bg-card/40 overflow-hidden">
              <div className="border-b border-border/40 bg-muted/10 px-6 py-3 grid grid-cols-[80px_1fr_1fr_120px] gap-4">
                {['Rule ID', 'Keyword', 'Category', 'Weight'].map((h) => (
                  <span key={h} className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">{h}</span>
                ))}
              </div>
              {rules.map((rule, i) => (
                <div
                  key={rule.rule_id}
                  className={`px-6 py-3.5 grid grid-cols-[80px_1fr_1fr_120px] gap-4 items-center hover:bg-muted/10 transition-colors ${i !== rules.length - 1 ? 'border-b border-border/30' : ''}`}
                >
                  <span className="text-xs font-mono text-muted-foreground/50">{rule.rule_id}</span>
                  <span className="text-sm font-mono font-semibold text-foreground">{rule.keyword}</span>
                  <span className={`inline-flex w-fit items-center rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${CATEGORY_COLORS[rule.category] ?? 'bg-slate-500/10 text-slate-400 border-slate-500/25'}`}>
                    {rule.category}
                  </span>
                  <div className="flex items-center gap-2">
                    <div className="h-1.5 flex-1 rounded-full bg-border/40 overflow-hidden">
                      <div className="h-full rounded-full bg-emerald-500/60" style={{ width: `${(rule.weight / 15) * 100}%` }} />
                    </div>
                    <span className="text-xs font-bold text-muted-foreground w-5 text-right">{rule.weight}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
