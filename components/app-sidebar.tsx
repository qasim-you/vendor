'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Shield,
  BarChart3,
  Grid3x3,
  History,
  Settings,
  Zap,
  ChevronRight,
} from 'lucide-react';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  SidebarSeparator,
} from '@/components/ui/sidebar';

const NAV_ITEMS = [
  { icon: BarChart3, label: 'Security Dashboard',     href: '/'         },
  { icon: Grid3x3,  label: 'Global Ruleset Manager',  href: '/ruleset'  },
  { icon: History,  label: 'Historical Scan Logs',    href: '/history'  },
  { icon: Settings, label: 'Infrastructure Settings', href: '/settings' },
];

export function AppSidebar() {
  const pathname = usePathname();

  return (
    <Sidebar collapsible="icon">
      {/* ── Logo ── */}
      <SidebarHeader className="px-4 py-5">
        <Link href="/" className="flex items-center gap-2.5 group/logo">
          <div className="relative flex-shrink-0">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/10 border border-emerald-500/30 group-hover/logo:bg-emerald-500/20 transition-colors">
              <Shield className="h-4 w-4 text-emerald-500" />
            </div>
            <span className="absolute -bottom-0.5 -right-0.5 h-2 w-2 rounded-full bg-emerald-500 ring-2 ring-sidebar" />
          </div>
          <div className="flex flex-col leading-none group-data-[collapsible=icon]:hidden">
            <span className="text-sm font-bold tracking-tight text-sidebar-foreground">RISK.AI</span>
            <span className="text-[10px] text-sidebar-foreground/40 uppercase tracking-widest">Vendor Scanner</span>
          </div>
        </Link>
      </SidebarHeader>

      <SidebarSeparator />

      {/* ── Navigation ── */}
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel className="text-[10px] tracking-widest text-sidebar-foreground/30 uppercase">
            Platform
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {NAV_ITEMS.map((item) => {
                const isActive = pathname === item.href;
                return (
                  <SidebarMenuItem key={item.href}>
                    <SidebarMenuButton
                      asChild
                      isActive={isActive}
                      tooltip={item.label}
                      className="h-9"
                    >
                      <Link href={item.href} className="flex items-center gap-2 w-full">
                        <item.icon className="h-4 w-4 flex-shrink-0" />
                        <span className="flex-1 truncate">{item.label}</span>
                        {isActive && (
                          <ChevronRight className="h-3 w-3 opacity-50 group-data-[collapsible=icon]:hidden flex-shrink-0" />
                        )}
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarSeparator />

      {/* ── Footer: AWS status ── */}
      <SidebarFooter className="p-3">
        <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-3 group-data-[collapsible=icon]:hidden">
          <div className="flex items-center gap-2 mb-1.5">
            <Zap className="h-3 w-3 text-emerald-500" />
            <span className="text-[10px] font-semibold text-emerald-500/80 uppercase tracking-wider">AWS Live</span>
          </div>
          <p className="text-[11px] text-sidebar-foreground/60 leading-relaxed">
            DynamoDB connected<br />
            <span className="text-emerald-500/60">us-east-1 · SecurityRules</span>
          </p>
        </div>
        {/* Collapsed icon version */}
        <div className="hidden group-data-[collapsible=icon]:flex items-center justify-center">
          <div className="h-2 w-2 rounded-full bg-emerald-500 ring-2 ring-emerald-500/20" />
        </div>
      </SidebarFooter>

      <SidebarRail />
    </Sidebar>
  );
}
