import { SidebarInset, SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar';
import { AppSidebar } from '@/components/app-sidebar';
import { Separator } from '@/components/ui/separator';
import { Shield, ChevronRight, Settings, Database, Key, Globe, Lock, CheckCircle2, XCircle } from 'lucide-react';

function readConfig() {
  return {
    aws: {
      region:        process.env.AWS_REGION          ?? 'us-east-1',
      accountId:     process.env.AWS_ACCOUNT_ID      ? `${process.env.AWS_ACCOUNT_ID.slice(0, 4)}●●●●${process.env.AWS_ACCOUNT_ID.slice(-4)}` : '—',
      rulesTable:    'SecurityRules',
      resultsTable:  'ScanResults',
      resourceArn:   process.env.AWS_RESOURCE_ARN    ? process.env.AWS_RESOURCE_ARN.slice(0, 40) + '…' : '—',
    },
    auth: {
      hasAccessKey:  !!(process.env.AWS_ACCESS_KEY_ID && process.env.AWS_ACCESS_KEY_ID !== 'REPLACE_WITH_YOUR_IAM_ACCESS_KEY'),
      hasSecretKey:  !!(process.env.AWS_SECRET_ACCESS_KEY && process.env.AWS_SECRET_ACCESS_KEY !== 'REPLACE_WITH_YOUR_IAM_SECRET_KEY'),
      hasOidcToken:  !!process.env.VERCEL_OIDC_TOKEN,
      roleArn:       process.env.AWS_ROLE_ARN        ? process.env.AWS_ROLE_ARN.slice(0, 50) + '…' : '—',
    },
    engine: {
      algorithm:    'Regex word-boundary (\\b…\\b)',
      sensitivity:  'Case-insensitive (flag: i)',
      formula:      '(1 − coverage) × 100',
      fallbackRules: '15 built-in keywords',
    },
    thresholds: {
      safe:   '0 – 35',
      medium: '36 – 70',
      high:   '71 – 100',
    },
  };
}

export default function SettingsPage() {
  const cfg = readConfig();

  const authStatus = cfg.auth.hasOidcToken
    ? { label: 'OIDC (Vercel)', ok: true }
    : cfg.auth.hasAccessKey && cfg.auth.hasSecretKey
    ? { label: 'IAM Key (Local)', ok: true }
    : { label: 'Not Configured', ok: false };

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
            <span className="text-foreground font-medium">Infrastructure Settings</span>
          </div>
          <div className="ml-auto">
            <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-medium ${
              authStatus.ok
                ? 'border-emerald-500/25 bg-emerald-500/10 text-emerald-400'
                : 'border-rose-500/25 bg-rose-500/10 text-rose-400'
            }`}>
              {authStatus.ok
                ? <CheckCircle2 className="h-3 w-3" />
                : <XCircle className="h-3 w-3" />}
              {authStatus.label}
            </span>
          </div>
        </header>

        <div className="flex-1 overflow-auto">
          <div className="mx-auto max-w-4xl px-4 py-8 md:px-8">

            <div className="mb-8">
              <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/25 bg-emerald-500/5 px-3 py-1 mb-3">
                <Settings className="h-3 w-3 text-emerald-500" />
                <span className="text-xs font-medium text-emerald-400">Live environment · process.env</span>
              </div>
              <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-foreground mb-2">Infrastructure Settings</h1>
              <p className="text-sm text-muted-foreground">Real-time system configuration read from the server environment at request time.</p>
            </div>

            <div className="grid gap-5">

              {/* AWS DynamoDB */}
              <ConfigCard title="AWS DynamoDB" icon={Database} color="text-emerald-400">
                <Row label="Region"           value={cfg.aws.region} />
                <Row label="Account ID"       value={cfg.aws.accountId} muted />
                <Row label="SecurityRules Table" value={cfg.aws.rulesTable} code />
                <Row label="ScanResults Table"   value={cfg.aws.resultsTable} code />
                <Row label="Resource ARN"     value={cfg.aws.resourceArn} muted />
              </ConfigCard>

              {/* Auth */}
              <ConfigCard title="Authentication" icon={Key} color="text-amber-400">
                <Row label="Active Method"     value={authStatus.label} highlight={authStatus.ok ? 'green' : 'red'} />
                <Row label="OIDC Token"        value={cfg.auth.hasOidcToken ? '✓ Present' : '✗ Not set'} highlight={cfg.auth.hasOidcToken ? 'green' : 'none'} />
                <Row label="Access Key ID"     value={cfg.auth.hasAccessKey ? '✓ Configured' : '✗ Not set (REPLACE_WITH_YOUR_IAM_ACCESS_KEY)'} highlight={cfg.auth.hasAccessKey ? 'green' : 'red'} />
                <Row label="Secret Access Key" value={cfg.auth.hasSecretKey ? '✓ Configured' : '✗ Not set'} highlight={cfg.auth.hasSecretKey ? 'green' : 'red'} />
                <Row label="IAM Role ARN"      value={cfg.auth.roleArn} muted />
              </ConfigCard>

              {/* Engine */}
              <ConfigCard title="Scanning Engine" icon={Globe} color="text-blue-400">
                <Row label="Match Algorithm"  value={cfg.engine.algorithm} />
                <Row label="Case Sensitivity" value={cfg.engine.sensitivity} />
                <Row label="Scoring Formula"  value={cfg.engine.formula} />
                <Row label="Fallback Ruleset" value={cfg.engine.fallbackRules} />
              </ConfigCard>

              {/* Thresholds */}
              <ConfigCard title="Risk Score Thresholds" icon={Lock} color="text-rose-400">
                <Row label="Green (Safe)"         value={`Score ${cfg.thresholds.safe}`}   highlight="green" />
                <Row label="Yellow (Medium Risk)" value={`Score ${cfg.thresholds.medium}`} highlight="amber" />
                <Row label="Red (High Risk)"      value={`Score ${cfg.thresholds.high}`}   highlight="red"   />
              </ConfigCard>

            </div>

            {/* Auth setup notice when not configured */}
            {!authStatus.ok && (
              <div className="mt-6 rounded-xl border border-amber-500/20 bg-amber-500/5 px-5 py-4">
                <p className="text-xs text-amber-400/80 leading-relaxed">
                  <span className="font-semibold">⚠ Action Required:</span> Add your real AWS credentials to{' '}
                  <code className="bg-amber-500/10 px-1 rounded">.env</code>:
                  <br /><code className="bg-amber-500/10 px-1 rounded mt-1 inline-block">AWS_ACCESS_KEY_ID=AKIA…</code>&nbsp;
                  <code className="bg-amber-500/10 px-1 rounded">AWS_SECRET_ACCESS_KEY=…</code>
                  <br />On Vercel, OIDC is used automatically — no keys needed.
                </p>
              </div>
            )}
          </div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}

// ── Sub-components ─────────────────────────────────────────────────────────────
function ConfigCard({ title, icon: Icon, color, children }: {
  title: string;
  icon: React.ComponentType<{ className?: string }>;
  color: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-border/60 bg-card/40 overflow-hidden">
      <div className="flex items-center gap-3 border-b border-border/40 bg-muted/10 px-6 py-4">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-muted/30 border border-border/40">
          <Icon className={`h-4 w-4 ${color}`} />
        </div>
        <span className="text-sm font-bold text-foreground">{title}</span>
      </div>
      <div className="divide-y divide-border/30">{children}</div>
    </div>
  );
}

function Row({ label, value, muted, code, highlight }: {
  label: string;
  value: string;
  muted?: boolean;
  code?: boolean;
  highlight?: 'green' | 'amber' | 'red' | 'none';
}) {
  const colorClass =
    highlight === 'green' ? 'text-emerald-400' :
    highlight === 'amber' ? 'text-amber-400'   :
    highlight === 'red'   ? 'text-rose-400'    :
    muted                 ? 'text-muted-foreground/50' :
    'text-foreground';

  return (
    <div className="flex items-center justify-between px-6 py-3.5 hover:bg-muted/5 transition-colors gap-4">
      <span className="text-sm text-muted-foreground shrink-0">{label}</span>
      <span className={`text-sm font-medium text-right break-all ${code ? 'font-mono' : ''} ${colorClass}`}>
        {value}
      </span>
    </div>
  );
}
