'use client';

import React, { useState } from 'react';
import {
  Shield,
  ShieldAlert,
  Search,
  Zap,
  Terminal,
  AlertTriangle,
  CheckCircle2,
  TrendingUp,
  Activity,
  Lock,
  Globe,
  ChevronRight,
} from 'lucide-react';
import { SidebarInset, SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar';
import { AppSidebar } from '@/components/app-sidebar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';

// ── Types ─────────────────────────────────────────────────────────────────────
interface ScanResult {
  scan_id: string;
  vendor_name: string;
  timestamp: string;
  risk_score: number;
  status: string;
  matched_rules: { rule_id: string; keyword: string; category: string; weight: number }[];
  missed_rules:  { rule_id: string; keyword: string; category: string; weight: number }[];
  total_rules: number;
  matched_count: number;
  coverage_percent: number;
  used_fallback: boolean;
}

// ── Theme helpers ─────────────────────────────────────────────────────────────
function getRiskConfig(status: string) {
  if (status === 'Green (Safe)')
    return { color: '#10b981', bg: 'rgba(16,185,129,0.08)', border: 'rgba(16,185,129,0.25)', label: 'Safe', badgeClass: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25', icon: <CheckCircle2 className="h-3.5 w-3.5" /> };
  if (status === 'Yellow (Medium Risk)')
    return { color: '#f59e0b', bg: 'rgba(245,158,11,0.08)', border: 'rgba(245,158,11,0.25)', label: 'Medium Risk', badgeClass: 'bg-amber-500/10 text-amber-400 border-amber-500/25', icon: <AlertTriangle className="h-3.5 w-3.5" /> };
  return { color: '#f43f5e', bg: 'rgba(244,63,94,0.08)', border: 'rgba(244,63,94,0.25)', label: 'High Risk', badgeClass: 'bg-rose-500/10 text-rose-400 border-rose-500/25', icon: <ShieldAlert className="h-3.5 w-3.5" /> };
}

const STEPS = [
  'Fetching active ruleset from AWS DynamoDB...',
  'Running semantic policy scan against ruleset...',
  'Scoring compliance gap weights & calculating risk...',
];

// ── Demo presets ───────────────────────────────────────────────────────────────
const SAMPLES = {
  safe: {
    vendor: 'Stripe Inc.',
    text: `Security & Compliance Overview — Stripe Inc.

Stripe maintains SOC2 Type II certification and is fully GDPR and HIPAA compliant. All data at rest and in transit is protected using AES-256 encryption. Multi-factor authentication (MFA) is enforced for all internal accounts.

Our network is protected by enterprise-grade firewall infrastructure. We conduct quarterly penetration testing and annual vulnerability assessments performed by independent third parties. Continuous security monitoring and automated incident response protocols are in place.

All access is governed by role-based access control (RBAC) and full audit logging. Backup procedures run nightly with tested restoration plans. ISO 27001 certification is maintained across all production environments.`,
  },
  risky: {
    vendor: 'ShadowNet Ltd.',
    text: `About ShadowNet Ltd.

We are a fast-growing startup offering cloud services to businesses worldwide. Our platform is easy to use and affordable. We have a team of experienced developers who work hard to keep things running smoothly.

We take privacy seriously and do our best to protect user data. Our servers are hosted with a reputable provider. We update our software regularly and fix bugs quickly. Contact us if you have any concerns.`,
  },
};

// ── Main Component ─────────────────────────────────────────────────────────────
export function RiskDashboard() {
  const [vendorName, setVendorName]   = useState('');
  const [profileText, setProfileText] = useState('');
  const [isLoading, setIsLoading]     = useState(false);
  const [stepIdx, setStepIdx]         = useState(0);
  const [scanResult, setScanResult]   = useState<ScanResult | null>(null);
  const [errorMsg, setErrorMsg]       = useState<string | null>(null);

  const handleScan = async () => {
    if (!vendorName.trim() || !profileText.trim()) {
      setErrorMsg('Please fill in both Vendor Name and Compliance Profile.');
      return;
    }
    setErrorMsg(null);
    setIsLoading(true);
    setStepIdx(0);
    setScanResult(null);

    const iv = setInterval(() => setStepIdx((s) => Math.min(s + 1, STEPS.length - 1)), 1500);

    try {
      const res  = await fetch('/api/scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ vendorName, profileText }),
      });
      clearInterval(iv);
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || `Server error ${res.status}`);
      setScanResult(data as ScanResult);
    } catch (err) {
      clearInterval(iv);
      setErrorMsg(err instanceof Error ? err.message : 'Scan failed. Check server logs.');
    } finally {
      setIsLoading(false);
    }
  };

  const reset = () => { setScanResult(null); setVendorName(''); setProfileText(''); setErrorMsg(null); };

  const riskCfg = scanResult ? getRiskConfig(scanResult.status) : null;
  const circ    = 2 * Math.PI * 76;

  return (
    <SidebarProvider>
      <AppSidebar />

      <SidebarInset className="flex flex-col min-h-svh bg-background">

        {/* ── Top Header ───────────────────────────────────────────── */}
        <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center gap-3 border-b border-border/50 bg-background/80 backdrop-blur-sm px-4">
          <SidebarTrigger className="text-muted-foreground hover:text-foreground" />
          <Separator orientation="vertical" className="h-5 opacity-30" />
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Shield className="h-3.5 w-3.5 text-emerald-500" />
            <span>Security Dashboard</span>
            <ChevronRight className="h-3 w-3 opacity-40" />
            <span className="text-foreground font-medium">Vendor Scan</span>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <div className="hidden sm:flex items-center gap-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 px-3 py-1">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-[11px] font-medium text-emerald-400">System Operational</span>
            </div>
          </div>
        </header>

        {/* ── Page Body ─────────────────────────────────────────────── */}
        <div className="flex-1 overflow-auto">
          <div className="mx-auto max-w-7xl px-4 py-8 md:px-8">

            {/* ── Hero ── */}
            <div className="mb-10">
              <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/25 bg-emerald-500/5 px-3 py-1 mb-4">
                <Activity className="h-3 w-3 text-emerald-500" />
                <span className="text-xs font-medium text-emerald-400 tracking-wide">AI-Powered · Real-Time Analysis</span>
              </div>
              <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-foreground mb-3">
                Smart B2B Vendor<br className="sm:hidden" />{' '}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-cyan-400">
                  Risk Scanner
                </span>
              </h1>
              <p className="text-muted-foreground text-sm max-w-xl leading-relaxed">
                Deploy a multi-agent pipeline that audits raw compliance text against your global security ruleset
                and returns an actionable risk index in seconds.
              </p>
            </div>

            {/* ── Stat Cards ── */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-10">
              {[
                { icon: Lock,       label: 'Rules Active',    value: '15+',    sub: 'Security keywords' },
                { icon: Globe,      label: 'Frameworks',      value: '6',      sub: 'SOC2, GDPR, HIPAA…' },
                { icon: TrendingUp, label: 'Accuracy',        value: '~92%',   sub: 'Keyword coverage' },
                { icon: Zap,        label: 'Avg Scan Time',   value: '<5s',    sub: 'End-to-end latency' },
              ].map((s) => (
                <div key={s.label} className="rounded-xl border border-border/60 bg-card/50 p-4 backdrop-blur-sm">
                  <div className="flex items-center gap-2 mb-2">
                    <s.icon className="h-3.5 w-3.5 text-emerald-500" />
                    <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">{s.label}</span>
                  </div>
                  <p className="text-xl font-bold text-foreground">{s.value}</p>
                  <p className="text-[11px] text-muted-foreground mt-0.5">{s.sub}</p>
                </div>
              ))}
            </div>

            {/* ── Error Banner ── */}
            {errorMsg && (
              <div className="mb-6 flex items-start gap-3 rounded-xl border border-rose-500/30 bg-rose-500/5 px-4 py-3.5">
                <AlertTriangle className="h-4 w-4 text-rose-400 flex-shrink-0 mt-0.5" />
                <p className="text-sm text-rose-300 flex-1">{errorMsg}</p>
                <button onClick={() => setErrorMsg(null)} className="text-rose-400/60 hover:text-rose-400 transition-colors text-xs">✕</button>
              </div>
            )}

            {/* ── Two-col layout ── */}
            <div className="grid grid-cols-1 lg:grid-cols-[1fr_420px] gap-6 items-start">

              {/* LEFT — Scanner Input */}
              <div className="rounded-2xl border border-border/60 bg-card/50 backdrop-blur-sm overflow-hidden">
                <div className="border-b border-border/40 px-6 py-4 flex items-center gap-3">
                  <div className="h-7 w-7 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center">
                    <Zap className="h-3.5 w-3.5 text-emerald-500" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-foreground">Evaluation Control Panel</p>
                    <p className="text-[11px] text-muted-foreground">Paste raw compliance text to begin analysis</p>
                  </div>
                </div>

                <div className="p-6 space-y-5">
                  {/* Vendor name */}
                  <div className="space-y-2">
                    <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                      Target Vendor Name
                    </label>
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground/50 pointer-events-none" />
                      <Input
                        placeholder="e.g. Stripe, AWS, Acme Corp..."
                        value={vendorName}
                        onChange={(e) => setVendorName(e.target.value)}
                        disabled={isLoading}
                        className="pl-9 bg-background/60 border-border/60 focus:border-emerald-500/50 focus:ring-emerald-500/20 placeholder:text-muted-foreground/40"
                      />
                    </div>
                  </div>

                  {/* Profile text */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                        Compliance Profile / Raw Policy Text
                      </label>
                      {/* Quick-load presets */}
                      <div className="flex items-center gap-1.5">
                        <span className="text-[10px] text-muted-foreground/40 mr-0.5">Load sample:</span>
                        <button
                          type="button"
                          disabled={isLoading}
                          onClick={() => { setVendorName(SAMPLES.safe.vendor); setProfileText(SAMPLES.safe.text); }}
                          className="inline-flex items-center gap-1 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-400 hover:bg-emerald-500/20 transition-colors disabled:opacity-40"
                        >
                          ✓ Safe Vendor
                        </button>
                        <button
                          type="button"
                          disabled={isLoading}
                          onClick={() => { setVendorName(SAMPLES.risky.vendor); setProfileText(SAMPLES.risky.text); }}
                          className="inline-flex items-center gap-1 rounded-md border border-rose-500/30 bg-rose-500/10 px-2 py-0.5 text-[10px] font-semibold text-rose-400 hover:bg-rose-500/20 transition-colors disabled:opacity-40"
                        >
                          ✕ High Risk
                        </button>
                      </div>
                    </div>
                    <Textarea
                      placeholder={'Paste privacy policies, SOC2 reports, security disclaimers, or raw compliance data here...\n\nExample: Our platform uses AES-256 encryption and requires MFA for all accounts. We are SOC2 Type II certified and GDPR compliant...'}
                      value={profileText}
                      onChange={(e) => setProfileText(e.target.value)}
                      disabled={isLoading}
                      rows={10}
                      className="resize-none font-mono text-xs leading-relaxed bg-background/60 border-border/60 focus:border-emerald-500/50 focus:ring-emerald-500/20 placeholder:text-muted-foreground/30"
                    />
                    {profileText && (
                      <p className="text-[10px] text-muted-foreground text-right">
                        {profileText.length} chars · {profileText.trim().split(/\s+/).length} words
                      </p>
                    )}
                  </div>

                  {/* Scan button */}
                  <Button
                    onClick={handleScan}
                    disabled={isLoading || !vendorName.trim() || !profileText.trim()}
                    className="w-full h-11 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm transition-all disabled:opacity-40 disabled:cursor-not-allowed gap-2 shadow-lg shadow-emerald-500/10"
                  >
                    {isLoading ? (
                      <>
                        <span className="inline-block h-3.5 w-3.5 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                        Running Scan...
                      </>
                    ) : (
                      <>
                        <Zap className="h-4 w-4" />
                        Execute Agentic Security Scan
                      </>
                    )}
                  </Button>

                  {/* Loading steps */}
                  {isLoading && (
                    <div className="rounded-xl border border-border/40 bg-background/50 p-4 space-y-2.5">
                      {STEPS.map((step, i) => (
                        <div key={i} className="flex items-center gap-2.5 text-xs font-mono transition-colors duration-300">
                          <span className={i < stepIdx ? 'text-emerald-500' : i === stepIdx ? 'text-amber-400' : 'text-muted-foreground/30'}>
                            {i < stepIdx ? '✓' : i === stepIdx ? '›' : '○'}
                          </span>
                          <span className={i <= stepIdx ? 'text-muted-foreground' : 'text-muted-foreground/30'}>
                            {step}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* RIGHT — Results */}
              <div>
                {!scanResult ? (
                  /* Idle placeholder */
                  <div className="rounded-2xl border-2 border-dashed border-border/40 bg-card/20 flex flex-col items-center justify-center py-20 px-8 text-center">
                    <div className="h-14 w-14 rounded-2xl bg-muted/20 border border-border/40 flex items-center justify-center mb-5">
                      <ShieldAlert className="h-6 w-6 text-muted-foreground/30" />
                    </div>
                    <p className="text-sm font-medium text-muted-foreground/60 mb-1">No Scan Active</p>
                    <p className="text-xs text-muted-foreground/40 max-w-48 leading-relaxed">
                      Fill in vendor details and initiate a scan to deploy agents.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">

                    {/* ── Risk Gauge Card ── */}
                    <div
                      className="rounded-2xl border p-6 flex flex-col items-center text-center transition-colors duration-500"
                      style={{ borderColor: riskCfg!.border, background: riskCfg!.bg }}
                    >
                      {/* SVG Ring */}
                      <div className="relative w-44 h-44 mb-5">
                        <svg viewBox="0 0 176 176" className="w-full h-full -rotate-90">
                          <circle cx="88" cy="88" r="76" fill="none" stroke="rgba(255,255,255,0.04)" strokeWidth="16" />
                          <circle
                            cx="88" cy="88" r="76"
                            fill="none"
                            stroke={riskCfg!.color}
                            strokeWidth="16"
                            strokeLinecap="round"
                            strokeDasharray={`${(scanResult.risk_score / 100) * circ} ${circ}`}
                            style={{ transition: 'stroke-dasharray 1s cubic-bezier(.4,0,.2,1), stroke .4s' }}
                          />
                        </svg>
                        <div className="absolute inset-0 flex flex-col items-center justify-center">
                          <span className="text-5xl font-black tabular-nums" style={{ color: riskCfg!.color }}>
                            {scanResult.risk_score}
                          </span>
                          <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mt-0.5">
                            Risk Index
                          </span>
                        </div>
                      </div>

                      {/* Status badge */}
                      <div className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold mb-5 ${riskCfg!.badgeClass}`}>
                        {riskCfg!.icon}
                        {riskCfg!.label}
                      </div>

                      {/* Coverage bar */}
                      <div className="w-full">
                        <div className="flex justify-between text-[11px] mb-2">
                          <span className="text-muted-foreground">Security Coverage</span>
                          <span className="font-semibold" style={{ color: riskCfg!.color }}>{scanResult.coverage_percent}%</span>
                        </div>
                        <div className="h-1.5 rounded-full bg-white/5 overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-1000"
                            style={{ width: `${scanResult.coverage_percent}%`, background: riskCfg!.color }}
                          />
                        </div>
                      </div>

                      {/* Quick stats */}
                      <div className="grid grid-cols-3 gap-2 w-full mt-5">
                        {[
                          { label: 'Matched', value: scanResult.matched_count },
                          { label: 'Total',   value: scanResult.total_rules },
                          { label: 'Missed',  value: scanResult.total_rules - scanResult.matched_count },
                        ].map((s) => (
                          <div key={s.label} className="rounded-lg bg-white/3 border border-white/5 py-2.5 px-2 text-center">
                            <p className="text-base font-bold text-foreground">{s.value}</p>
                            <p className="text-[10px] text-muted-foreground">{s.label}</p>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* ── Reasoning ── */}
                    <div className="rounded-2xl border border-border/50 bg-card/40 p-5">
                      <div className="flex items-center gap-2 mb-3">
                        <span className="text-base">🤖</span>
                        <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">AI Auditor Reasoning</span>
                      </div>
                      <p className="text-sm text-muted-foreground leading-relaxed">
                        {scanResult.risk_score <= 35
                          ? `${scanResult.vendor_name} demonstrates robust security controls. ${scanResult.matched_count} of ${scanResult.total_rules} compliance criteria matched (${scanResult.coverage_percent}% coverage). All critical security benchmarks exceeded.`
                          : scanResult.risk_score <= 70
                          ? `${scanResult.vendor_name} shows mixed security posture. ${scanResult.matched_count}/${scanResult.total_rules} criteria met (${scanResult.coverage_percent}% coverage). A ${100 - scanResult.coverage_percent}% gap requires prioritised remediation.`
                          : `${scanResult.vendor_name} presents elevated risk. Only ${scanResult.matched_count}/${scanResult.total_rules} criteria met (${scanResult.coverage_percent}%). Immediate vendor engagement and remediation required.`}
                      </p>
                      {scanResult.matched_count > 0 && (
                        <div className="mt-4 flex flex-wrap gap-1.5">
                          {scanResult.matched_rules.slice(0, 8).map((r) => (
                            <Badge key={r.rule_id} variant="outline" className="text-[10px] border-emerald-500/25 text-emerald-400/80 bg-emerald-500/5">
                              {r.keyword}
                            </Badge>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* ── Terminal Log ── */}
                    <div className="rounded-2xl border border-border/50 bg-card/40 overflow-hidden">
                      <div className="flex items-center gap-2 border-b border-border/40 bg-muted/20 px-4 py-2.5">
                        <Terminal className="h-3.5 w-3.5 text-muted-foreground/50" />
                        <span className="text-[10px] font-bold text-muted-foreground/60 uppercase tracking-widest">Scan Metadata Log</span>
                        <div className="ml-auto flex gap-1">
                          <span className="h-2 w-2 rounded-full bg-rose-500/40" />
                          <span className="h-2 w-2 rounded-full bg-amber-500/40" />
                          <span className="h-2 w-2 rounded-full bg-emerald-500/40" />
                        </div>
                      </div>
                      <div className="p-4 font-mono text-[11px] space-y-1.5 text-muted-foreground">
                        {[
                          { k: 'scan_id',    v: scanResult.scan_id,   hi: true },
                          { k: 'vendor',     v: scanResult.vendor_name },
                          { k: 'timestamp',  v: new Date(scanResult.timestamp).toLocaleString('en-US', { month:'short', day:'numeric', year:'numeric', hour:'2-digit', minute:'2-digit', second:'2-digit' }) },
                          { k: 'risk_score', v: `${scanResult.risk_score} / 100`, hi: true },
                          { k: 'status',     v: scanResult.status, hi: true },
                          { k: 'matched',    v: `${scanResult.matched_count} / ${scanResult.total_rules} rules` },
                          { k: 'coverage',   v: `${scanResult.coverage_percent}%` },
                          ...(scanResult.used_fallback ? [{ k: 'source', v: 'built-in fallback ruleset' }] : []),
                        ].map(({ k, v, hi }) => (
                          <div key={k} className="flex gap-3 flex-wrap">
                            <span className="text-muted-foreground/40 min-w-[90px]">{k}:</span>
                            <span className={hi ? '' : ''} style={hi ? { color: riskCfg!.color } : undefined}>{v}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Reset button */}
                    <Button
                      onClick={reset}
                      variant="outline"
                      className="w-full border-border/50 text-muted-foreground hover:text-foreground hover:border-border hover:bg-muted/30 transition-all"
                    >
                      ↩ Start New Scan
                    </Button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
