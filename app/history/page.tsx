import { ScanCommand } from '@aws-sdk/client-dynamodb';
import { unmarshall } from '@aws-sdk/util-dynamodb';
import { SidebarInset, SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar';
import { AppSidebar } from '@/components/app-sidebar';
import { Separator } from '@/components/ui/separator';
import { Shield, ChevronRight, History, Clock, TrendingUp, TrendingDown, Minus, AlertTriangle, Database } from 'lucide-react';
import { dynamoClient } from '@/lib/dynamodb';

interface ScanRecord {
  scan_id: string;
  vendor_name: string;
  risk_score: number;
  status: string;
  timestamp: string;
  matched_count: number;
  total_rules: number;
  coverage_percent: number;
}

function statusStyle(status: string) {
  if (status === 'Green (Safe)')         return { dot: 'bg-emerald-500', badge: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25', score: 'text-emerald-400', label: 'Safe',    Icon: TrendingDown };
  if (status === 'Yellow (Medium Risk)') return { dot: 'bg-amber-500',   badge: 'bg-amber-500/10 text-amber-400 border-amber-500/25',       score: 'text-amber-400',   label: 'Medium',  Icon: Minus       };
  return                                        { dot: 'bg-rose-500',    badge: 'bg-rose-500/10 text-rose-400 border-rose-500/25',          score: 'text-rose-400',    label: 'High Risk',Icon: TrendingUp  };
}

async function fetchHistory(): Promise<{ scans: ScanRecord[]; error: string | null }> {
  try {
    const { Items = [] } = await dynamoClient.send(
      new ScanCommand({
        TableName: 'aws-dynamodb-charcoal-lever',
        FilterExpression: 'begins_with(PK, :prefix)',
        ExpressionAttributeValues: { ':prefix': { S: 'SCAN#' } },
      })
    );
    const scans = Items.map((item) => {
      const r = unmarshall(item);
      return {
        scan_id:          String(r.scan_id        ?? '—'),
        vendor_name:      String(r.vendor_name    ?? 'Unknown'),
        risk_score:       Number(r.risk_score      ?? 0),
        status:           String(r.status          ?? 'Unknown'),
        timestamp:        String(r.timestamp       ?? ''),
        matched_count:    Number(r.matched_count   ?? 0),
        total_rules:      Number(r.total_rules     ?? 0),
        coverage_percent: Number(r.coverage_percent ?? 0),
      };
    }).sort((a, b) => b.timestamp.localeCompare(a.timestamp)); // newest first

    return { scans, error: null };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unknown error';
    return { scans: [], error: msg };
  }
}

export default async function HistoryPage() {
  const { scans, error } = await fetchHistory();

  const highRisk = scans.filter((s) => s.status === 'Red (High Risk)').length;
  const safe     = scans.filter((s) => s.status === 'Green (Safe)').length;
  const avgScore = scans.length > 0 ? Math.round(scans.reduce((s, r) => s + r.risk_score, 0) / scans.length) : 0;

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
            <span className="text-foreground font-medium">Historical Scan Logs</span>
          </div>
          <div className="ml-auto">
            <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-medium ${
              error
                ? 'border-rose-500/25 bg-rose-500/10 text-rose-400'
                : 'border-emerald-500/25 bg-emerald-500/10 text-emerald-400'
            }`}>
              <span className={`h-1.5 w-1.5 rounded-full ${error ? 'bg-rose-500' : 'bg-emerald-500'}`} />
              {error ? 'DB Unreachable' : `Live · ${scans.length} record${scans.length !== 1 ? 's' : ''}`}
            </span>
          </div>
        </header>

        <div className="flex-1 overflow-auto">
          <div className="mx-auto max-w-6xl px-4 py-8 md:px-8">

            <div className="mb-8">
              <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/25 bg-emerald-500/5 px-3 py-1 mb-3">
                <Database className="h-3 w-3 text-emerald-500" />
                <span className="text-xs font-medium text-emerald-400 tracking-wide">AWS DynamoDB · ScanResults table</span>
              </div>
              <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-foreground mb-2">Historical Scan Logs</h1>
              <p className="text-sm text-muted-foreground">Every vendor risk assessment is automatically persisted to DynamoDB after each scan.</p>
            </div>

            {/* Error banner */}
            {error && (
              <div className="mb-6 flex items-start gap-3 rounded-xl border border-rose-500/30 bg-rose-500/5 px-4 py-3.5">
                <AlertTriangle className="h-4 w-4 text-rose-400 flex-shrink-0 mt-0.5" />
                <p className="text-sm text-rose-300/80">
                  Could not reach DynamoDB ScanResults table: <code className="bg-rose-500/10 px-1 rounded text-xs">{error}</code>
                  <br />Add <code className="bg-rose-500/10 px-1 rounded text-xs">AWS_ACCESS_KEY_ID</code> &amp; <code className="bg-rose-500/10 px-1 rounded text-xs">AWS_SECRET_ACCESS_KEY</code> to .env for local access.
                </p>
              </div>
            )}

            {/* Stats */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
              {[
                { label: 'Total Scans',   value: scans.length },
                { label: 'High Risk',     value: highRisk     },
                { label: 'Safe Vendors',  value: safe         },
                { label: 'Avg Risk Score',value: scans.length ? avgScore : '—' },
              ].map((s) => (
                <div key={s.label} className="rounded-xl border border-border/60 bg-card/50 p-4">
                  <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1">{s.label}</p>
                  <p className="text-2xl font-bold text-foreground">{s.value}</p>
                </div>
              ))}
            </div>

            {/* Empty state */}
            {!error && scans.length === 0 && (
              <div className="rounded-2xl border-2 border-dashed border-border/40 bg-card/20 flex flex-col items-center justify-center py-20 text-center">
                <Clock className="h-10 w-10 text-muted-foreground/20 mb-4" />
                <p className="text-sm font-medium text-muted-foreground/50 mb-1">No scans recorded yet</p>
                <p className="text-xs text-muted-foreground/30 max-w-xs">
                  Run a vendor scan from the Security Dashboard — results are automatically stored here.
                </p>
              </div>
            )}

            {/* Scan table */}
            {scans.length > 0 && (
              <div className="rounded-2xl border border-border/60 bg-card/40 overflow-hidden">
                <div className="border-b border-border/40 bg-muted/10 px-6 py-3 grid grid-cols-[1fr_80px_130px_90px_100px] gap-4">
                  {['Vendor', 'Score', 'Status', 'Coverage', 'Date'].map((h) => (
                    <span key={h} className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">{h}</span>
                  ))}
                </div>
                {scans.map((scan, i) => {
                  const st = statusStyle(scan.status);
                  return (
                    <div
                      key={scan.scan_id}
                      className={`px-6 py-4 grid grid-cols-[1fr_80px_130px_90px_100px] gap-4 items-center hover:bg-muted/10 transition-colors ${i !== scans.length - 1 ? 'border-b border-border/30' : ''}`}
                    >
                      {/* Vendor */}
                      <div>
                        <p className="text-sm font-semibold text-foreground truncate">{scan.vendor_name}</p>
                        <p className="text-[10px] font-mono text-muted-foreground/40 mt-0.5 truncate">{scan.scan_id}</p>
                      </div>
                      {/* Score */}
                      <div className="flex items-center gap-1">
                        <st.Icon className={`h-3 w-3 ${st.score}`} />
                        <span className={`text-base font-black tabular-nums ${st.score}`}>{scan.risk_score}</span>
                      </div>
                      {/* Status */}
                      <span className={`inline-flex items-center gap-1.5 w-fit rounded-full border px-2.5 py-1 text-[10px] font-semibold ${st.badge}`}>
                        <span className={`h-1.5 w-1.5 rounded-full ${st.dot}`} />
                        {st.label}
                      </span>
                      {/* Coverage */}
                      <div className="flex items-center gap-1.5">
                        <div className="h-1 flex-1 rounded-full bg-border/40 overflow-hidden">
                          <div className="h-full rounded-full bg-emerald-500/50" style={{ width: `${scan.coverage_percent}%` }} />
                        </div>
                        <span className="text-[11px] text-muted-foreground font-mono w-7 text-right">{scan.coverage_percent}%</span>
                      </div>
                      {/* Date */}
                      <span className="text-[11px] text-muted-foreground/60 font-mono">
                        {scan.timestamp
                          ? new Date(scan.timestamp).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: '2-digit' })
                          : '—'}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
