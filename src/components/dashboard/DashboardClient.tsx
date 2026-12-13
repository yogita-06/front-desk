"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Bell,
  BookOpen,
  Calendar,
  Check,
  Code2,
  Copy,
  Download,
  LayoutDashboard,
  Loader2,
  MessageSquare,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Plug,
  Plus,
  RefreshCw,
  Search,
  Settings,
  Sparkles,
  Sun,
  Trash2,
  Users,
  Building2,
  ChevronDown,
  LogIn,
  LogOut,
  UserCheck,
} from "lucide-react";
import { OverviewCharts } from "@/components/dashboard/OverviewCharts";
import { useTheme } from "@/components/theme-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn, formatCurrency, formatDateTimeInTz } from "@/lib/utils";
import type {
  Appointment,
  Business,
  ChatMessage,
  Conversation,
  DashboardMetrics,
  IntegrationItem,
  KnowledgeBaseItem,
  Lead,
  LeadStatus,
  NotificationItem,
  Service,
} from "@/types/domain";

type TabId =
  | "overview"
  | "leads"
  | "appointments"
  | "conversations"
  | "knowledge"
  | "integrations"
  | "settings";

interface DashboardData {
  user?: { userId: string; email: string; fullName: string } | null;
  availableBusinesses?: Array<{
    id: string;
    name: string;
    slug: string;
    is_demo: boolean;
    role: string;
  }>;
  business: Business;
  metrics: DashboardMetrics;
  leads: Lead[];
  appointments: Appointment[];
  conversations: Array<Conversation & { messages: ChatMessage[] }>;
  knowledgeBase: KnowledgeBaseItem[];
  notifications: NotificationItem[];
  integrations: IntegrationItem[];
  services: Service[];
}

const LEAD_STAGES: LeadStatus[] = [
  "new",
  "contacted",
  "qualified",
  "booked",
  "converted",
  "lost",
];

export function DashboardClient() {
  const { theme, toggleTheme } = useTheme();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [activeTab, setActiveTab] = useState<TabId>("overview");
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [showNotifs, setShowNotifs] = useState(false);
  const [showAccountMenu, setShowAccountMenu] = useState(false);
  const [selectedBusinessId, setSelectedBusinessId] = useState<string | null>(() => {
    if (typeof window !== "undefined") {
      return new URLSearchParams(window.location.search).get("businessId");
    }
    return null;
  });

  // Filters & view states
  const [leadView, setLeadView] = useState<"list" | "kanban">("list");
  const [leadSearch, setLeadSearch] = useState("");
  const [apptView, setApptView] = useState<"all" | "confirmed" | "completed" | "cancelled">("all");
  const [selectedConvId, setSelectedConvId] = useState<string | null>(null);
  const [copiedEmbed, setCopiedEmbed] = useState(false);
  const [calendarList, setCalendarList] = useState<
    Array<{ id: string; summary: string; primary: boolean; accessRole: string }>
  >([]);
  const [selectedCalendarId, setSelectedCalendarId] = useState<string>("primary");
  const [calendarActionMsg, setCalendarActionMsg] = useState<string | null>(null);

  // Manual Appointment form
  const [newAppt, setNewAppt] = useState({
    customerName: "",
    customerPhone: "",
    customerEmail: "",
    serviceName: "AC Repair & Diagnostics",
    address: "",
    date: "",
    time: "10:00",
  });
  const [apptActionMsg, setApptActionMsg] = useState<string | null>(null);

  // Knowledge Base form
  const [newKb, setNewKb] = useState({
    category: "faq" as KnowledgeBaseItem["category"],
    title: "",
    content: "",
  });

  // Settings form
  const [settingsForm, setSettingsForm] = useState({
    name: "",
    aiReceptionistName: "",
    aiTone: "friendly_professional",
    brandColor: "#3B82F6",
    widgetGreeting: "",
    customInstructions: "",
    cancellationPolicy: "",
    bookingBufferMinutes: 15,
  });
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsSaved, setSettingsSaved] = useState(false);

  const loadDashboard = useCallback(
    async (overrideBizId?: string | null) => {
      setLoading(true);
      try {
        const targetId = overrideBizId !== undefined ? overrideBizId : selectedBusinessId;
        const url = targetId
          ? `/api/dashboard?businessId=${encodeURIComponent(targetId)}`
          : "/api/dashboard";
        const res = await fetch(url);
        const json = (await res.json()) as DashboardData;
        setData(json);
        if (json.business) {
          setSettingsForm({
            name: json.business.name,
            aiReceptionistName: json.business.ai_receptionist_name,
            aiTone: json.business.ai_tone,
            brandColor: json.business.brand_color,
            widgetGreeting: json.business.widget_greeting,
            customInstructions: json.business.custom_instructions ?? "",
            cancellationPolicy: json.business.cancellation_policy ?? "",
            bookingBufferMinutes: json.business.booking_buffer_minutes,
          });
        }
        if (json.conversations?.length > 0 && !selectedConvId) {
          setSelectedConvId(json.conversations[0].id);
        }
      } finally {
        setLoading(false);
      }
    },
    [selectedConvId, selectedBusinessId]
  );

  useEffect(() => {
    let active = true;
    const tomorrow = new Date(Date.now() + 86_400_000).toISOString().split("T")[0];
    const url = selectedBusinessId
      ? `/api/dashboard?businessId=${encodeURIComponent(selectedBusinessId)}`
      : "/api/dashboard";
    fetch(url)
      .then((res) => res.json() as Promise<DashboardData>)
      .then((json) => {
        if (!active) return;
        setNewAppt((p) => (p.date ? p : { ...p, date: tomorrow }));
        setData(json);
        if (json.business) {
          setSettingsForm({
            name: json.business.name,
            aiReceptionistName: json.business.ai_receptionist_name,
            aiTone: json.business.ai_tone,
            brandColor: json.business.brand_color,
            widgetGreeting: json.business.widget_greeting,
            customInstructions: json.business.custom_instructions ?? "",
            cancellationPolicy: json.business.cancellation_policy ?? "",
            bookingBufferMinutes: json.business.booking_buffer_minutes,
          });
        }
        if (json.conversations?.length > 0) {
          setSelectedConvId((prev) => prev ?? json.conversations[0].id);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [selectedBusinessId]);

  const filteredLeads = useMemo(() => {
    if (!data) return [];
    const q = leadSearch.trim().toLowerCase();
    if (!q) return data.leads;
    return data.leads.filter(
      (l) =>
        l.customer_name.toLowerCase().includes(q) ||
        (l.service_requested ?? "").toLowerCase().includes(q) ||
        (l.postal_code ?? "").includes(q)
    );
  }, [data, leadSearch]);

  const filteredAppointments = useMemo(() => {
    if (!data) return [];
    if (apptView === "all") return data.appointments;
    return data.appointments.filter((a) => a.status === apptView);
  }, [data, apptView]);

  const handleLeadStatusChange = async (leadId: string, status: LeadStatus) => {
    await fetch("/api/leads", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ businessId: data?.business?.id, leadId, status }),
    });
    await loadDashboard();
  };

  const handleCreateManualAppointment = async (e: React.FormEvent) => {
    e.preventDefault();
    setApptActionMsg(null);
    const startIso = new Date(`${newAppt.date}T${newAppt.time}:00Z`).toISOString();
    const res = await fetch("/api/appointments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        businessId: data?.business?.id,
        customerName: newAppt.customerName,
        customerPhone: newAppt.customerPhone,
        customerEmail: newAppt.customerEmail,
        serviceName: newAppt.serviceName,
        address: newAppt.address,
        startTime: startIso,
        confirmedByCustomer: true,
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      setApptActionMsg(json.error || "Could not create appointment.");
      return;
    }
    setApptActionMsg(`Confirmed ${json.appointment.confirmation_code}`);
    setNewAppt((p) => ({ ...p, customerName: "", customerPhone: "", customerEmail: "", address: "" }));
    await loadDashboard();
  };

  const handleCancelAppointment = async (appointmentId: string) => {
    await fetch("/api/appointments", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        businessId: data?.business?.id,
        action: "cancel",
        appointmentId,
        reason: "Cancelled by business admin",
        confirmedByCustomer: true,
      }),
    });
    await loadDashboard();
  };

  const handleAddKb = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newKb.title.trim() || !newKb.content.trim()) return;
    await fetch("/api/knowledge-base", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ businessId: data?.business?.id, ...newKb, isActive: true }),
    });
    setNewKb({ category: "faq", title: "", content: "" });
    await loadDashboard();
  };

  const handleDeleteKb = async (id: string) => {
    const bizQuery = data?.business?.id
      ? `&businessId=${encodeURIComponent(data.business.id)}`
      : "";
    await fetch(`/api/knowledge-base?id=${encodeURIComponent(id)}${bizQuery}`, {
      method: "DELETE",
    });
    await loadDashboard();
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    setSettingsSaved(false);
    try {
      await fetch("/api/dashboard", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ businessId: data?.business?.id, ...settingsForm }),
      });
      setSettingsSaved(true);
      await loadDashboard();
    } finally {
      setSavingSettings(false);
    }
  };

  const origin =
    typeof window !== "undefined"
      ? window.location.origin
      : "https://your-homeserve-domain.com";

  const embedSnippet = `<script src="${origin}/embed.js" data-business="${data?.business?.slug ?? "comfortpro-home-services"}" data-color="${settingsForm.brandColor}" defer></script>`;

  const unreadCount =
    data?.notifications.filter((n) => !n.is_read).length ?? 0;

  const navItems: Array<{ id: TabId; label: string; icon: React.ElementType }> = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "leads", label: "Leads CRM", icon: Users },
    { id: "appointments", label: "Appointments", icon: Calendar },
    { id: "conversations", label: "AI Conversations", icon: MessageSquare },
    { id: "knowledge", label: "Knowledge Base", icon: BookOpen },
    { id: "integrations", label: "Integrations & Embed", icon: Plug },
    { id: "settings", label: "Settings", icon: Settings },
  ];

  return (
    <div className="min-h-screen flex bg-background text-foreground">
      {/* Sidebar */}
      <aside
        className={cn(
          "border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-[#070B19] transition-all duration-200 flex flex-col shrink-0",
          sidebarOpen ? "w-64" : "w-16"
        )}
      >
        <div className="flex h-16 items-center justify-between px-4 border-b border-slate-200 dark:border-slate-800">
          {sidebarOpen && (
            <Link href="/" className="flex items-center gap-2 font-semibold text-sm">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-tr from-blue-600 to-violet-600 text-white">
                <Sparkles className="h-3.5 w-3.5" />
              </span>
              <span>HomeServe AI</span>
            </Link>
          )}
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setSidebarOpen((o) => !o)}
            aria-label="Toggle sidebar"
          >
            {sidebarOpen ? (
              <PanelLeftClose className="h-4 w-4" />
            ) : (
              <PanelLeftOpen className="h-4 w-4" />
            )}
          </Button>
        </div>

        <nav className="flex-1 p-2.5 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={cn(
                  "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors cursor-pointer",
                  active
                    ? "bg-blue-600/10 text-blue-600 dark:text-blue-400"
                    : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/60"
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {sidebarOpen && <span>{item.label}</span>}
              </button>
            );
          })}
        </nav>

        {sidebarOpen && data?.business && (
          data.business.is_demo ? (
            <div className="p-3 m-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 text-xs space-y-1">
              <div className="font-semibold text-amber-600 dark:text-amber-400">
                Demo Mode Active
              </div>
              <p className="text-[11px] text-slate-600 dark:text-slate-400">
                Viewing seeded data for {data.business.name}.
              </p>
            </div>
          ) : (
            <div className="p-3 m-2.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-xs space-y-1">
              <div className="font-semibold text-emerald-600 dark:text-emerald-400">
                Authenticated Business Session
              </div>
              <p className="text-[11px] text-slate-600 dark:text-slate-400">
                Managing {data.business.name}.
              </p>
            </div>
          )
        )}
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Topbar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-[#050816]/85 backdrop-blur-md px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <h1 className="text-base sm:text-lg font-semibold capitalize">
              {navItems.find((n) => n.id === activeTab)?.label}
            </h1>
            {data?.business?.is_demo ? (
              <Badge variant="violet" className="hidden sm:inline-flex">
                ComfortPro Demo
              </Badge>
            ) : data?.business ? (
              <Badge variant="success" className="hidden sm:inline-flex">
                {data.business.name}
              </Badge>
            ) : null}
          </div>

          <div className="flex items-center gap-2 relative">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => loadDashboard()}
              title="Refresh data"
            >
              <RefreshCw className={cn("h-4 w-4", loading && "animate-spin")} />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleTheme}
              aria-label="Toggle theme"
            >
              {theme === "dark" ? (
                <Sun className="h-4 w-4 text-amber-400" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setShowNotifs((s) => !s)}
              className="relative"
              aria-label="Notifications"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-rose-500" />
              )}
            </Button>

            {showNotifs && (
              <div className="absolute right-0 top-12 w-80 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1021] p-3 shadow-2xl space-y-2 z-50">
                <div className="flex items-center justify-between px-1">
                  <span className="text-xs font-semibold">Notifications</span>
                  <span className="text-[11px] text-slate-500">{unreadCount} unread</span>
                </div>
                <div className="max-h-64 overflow-y-auto space-y-1.5">
                  {(data?.notifications ?? []).map((n) => (
                    <div
                      key={n.id}
                      className="rounded-xl border border-slate-200/70 dark:border-slate-800 p-2.5 text-xs space-y-0.5"
                    >
                      <div className="font-semibold">{n.title}</div>
                      <div className="text-slate-500 dark:text-slate-400">{n.message}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Account Menu */}
            {data?.user ? (
              <div className="relative">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowAccountMenu((m) => !m)}
                  className="gap-1.5 text-xs"
                  aria-label="Account menu"
                >
                  <UserCheck className="h-3.5 w-3.5 text-emerald-500" />
                  <span className="hidden sm:inline max-w-[140px] truncate">
                    {data.user.fullName || data.user.email}
                  </span>
                  <ChevronDown className="h-3.5 w-3.5 opacity-60" />
                </Button>

                {showAccountMenu && (
                  <div className="absolute right-0 top-11 w-64 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1021] p-3 shadow-2xl space-y-3 z-50">
                    <div className="border-b border-slate-200 dark:border-slate-800 pb-2">
                      <div className="text-xs font-semibold truncate">
                        {data.user.fullName || "Business Owner"}
                      </div>
                      <div className="text-[11px] text-slate-500 truncate">
                        {data.user.email}
                      </div>
                    </div>

                    {(data.availableBusinesses?.length ?? 0) > 0 && (
                      <div className="space-y-1">
                        <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 px-1">
                          Switch Business
                        </div>
                        {data.availableBusinesses!.map((b) => (
                          <button
                            key={b.id}
                            type="button"
                            onClick={async () => {
                              setShowAccountMenu(false);
                              setSelectedBusinessId(b.id);
                              window.history.replaceState(null, "", `/dashboard?businessId=${encodeURIComponent(b.id)}`);
                              await loadDashboard(b.id);
                            }}
                            className={cn(
                              "flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-xs text-left hover:bg-slate-100 dark:hover:bg-slate-800/60",
                              data.business?.id === b.id && "bg-blue-600/10 text-blue-600 dark:text-blue-400 font-medium"
                            )}
                          >
                            <span className="flex items-center gap-1.5 truncate">
                              <Building2 className="h-3.5 w-3.5 shrink-0" />
                              <span className="truncate">{b.name}</span>
                            </span>
                            <span className="text-[10px] opacity-70">{b.role}</span>
                          </button>
                        ))}
                      </div>
                    )}

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="w-full justify-start gap-2 text-rose-600"
                      onClick={async () => {
                        await fetch("/api/auth/logout", { method: "POST" });
                        window.location.href = "/login";
                      }}
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      Sign Out
                    </Button>
                  </div>
                )}
              </div>
            ) : (
              <Link href="/login">
                <Button variant="outline" size="sm" className="gap-1.5 text-xs">
                  <LogIn className="h-3.5 w-3.5" />
                  Sign In
                </Button>
              </Link>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 space-y-6 overflow-x-hidden">
          {loading && !data ? (
            <div className="flex items-center justify-center py-24 text-sm text-slate-500 gap-2">
              <Loader2 className="h-5 w-5 animate-spin text-blue-500" />
              Loading dashboard...
            </div>
          ) : data ? (
            <>
              {/* OVERVIEW TAB */}
              {activeTab === "overview" && (
                <div className="space-y-6">
                  <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                    {[
                      { label: "Total Leads", value: data.metrics.totalLeads },
                      { label: "New Leads", value: data.metrics.newLeads },
                      { label: "Total Appointments", value: data.metrics.totalAppointments },
                      { label: "Confirmed Appts", value: data.metrics.confirmedAppointments },
                      { label: "Completed Appts", value: data.metrics.completedAppointments },
                      { label: "Cancelled Appts", value: data.metrics.cancelledAppointments },
                      { label: "AI Conversations", value: data.metrics.aiConversations },
                      { label: "Conversion Rate", value: `${data.metrics.conversionRate}%` },
                    ].map((kpi) => (
                      <div
                        key={kpi.label}
                        className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1021] p-4 space-y-1"
                      >
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                          {kpi.label}
                        </div>
                        <div className="text-2xl font-bold">{kpi.value}</div>
                      </div>
                    ))}
                  </div>

                  <OverviewCharts leads={data.leads} appointments={data.appointments} />
                </div>
              )}

              {/* LEADS CRM TAB */}
              {activeTab === "leads" && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="relative w-full sm:w-72">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                      <Input
                        placeholder="Search leads by name, service, ZIP..."
                        value={leadSearch}
                        onChange={(e) => setLeadSearch(e.target.value)}
                        className="pl-9"
                      />
                    </div>

                    <div className="flex items-center gap-2">
                      <Button
                        variant={leadView === "list" ? "default" : "outline"}
                        size="sm"
                        onClick={() => setLeadView("list")}
                      >
                        List
                      </Button>
                      <Button
                        variant={leadView === "kanban" ? "default" : "outline"}
                        size="sm"
                        onClick={() => setLeadView("kanban")}
                      >
                        Kanban Pipeline
                      </Button>
                      <a href="/api/leads?format=csv">
                        <Button variant="outline" size="sm">
                          <Download className="h-3.5 w-3.5" />
                          Export CSV
                        </Button>
                      </a>
                    </div>
                  </div>

                  {leadView === "list" ? (
                    <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1021]">
                      <table className="w-full text-left text-sm">
                        <thead className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500">
                          <tr>
                            <th className="px-4 py-3">Customer</th>
                            <th className="px-4 py-3">Service</th>
                            <th className="px-4 py-3">ZIP</th>
                            <th className="px-4 py-3">Urgency</th>
                            <th className="px-4 py-3">Est. Value</th>
                            <th className="px-4 py-3">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800/70">
                          {filteredLeads.map((lead) => (
                            <tr key={lead.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                              <td className="px-4 py-3">
                                <div className="font-medium">{lead.customer_name}</div>
                                <div className="text-xs text-slate-500">
                                  {lead.customer_phone || lead.customer_email || "No contact"}
                                </div>
                              </td>
                              <td className="px-4 py-3 text-xs">
                                {lead.service_requested ?? "General"}
                              </td>
                              <td className="px-4 py-3 text-xs">{lead.postal_code ?? "—"}</td>
                              <td className="px-4 py-3">
                                <Badge
                                  variant={
                                    lead.urgency === "emergency"
                                      ? "danger"
                                      : lead.urgency === "high"
                                      ? "warning"
                                      : "neutral"
                                  }
                                >
                                  {lead.urgency}
                                </Badge>
                              </td>
                              <td className="px-4 py-3 text-xs">
                                {formatCurrency(lead.estimated_value)}
                              </td>
                              <td className="px-4 py-3">
                                <select
                                  value={lead.status}
                                  onChange={(e) =>
                                    handleLeadStatusChange(
                                      lead.id,
                                      e.target.value as LeadStatus
                                    )
                                  }
                                  className="rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-2 py-1 text-xs capitalize"
                                >
                                  {LEAD_STAGES.map((st) => (
                                    <option key={st} value={st} className="bg-[#0B1021]">
                                      {st}
                                    </option>
                                  ))}
                                </select>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-3 md:grid-cols-3 xl:grid-cols-6">
                      {LEAD_STAGES.map((stage) => (
                        <div
                          key={stage}
                          className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-[#070B19] p-3 space-y-2.5"
                        >
                          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider">
                            <span>{stage}</span>
                            <Badge variant="neutral">
                              {filteredLeads.filter((l) => l.status === stage).length}
                            </Badge>
                          </div>
                          <div className="space-y-2">
                            {filteredLeads
                              .filter((l) => l.status === stage)
                              .map((lead) => (
                                <div
                                  key={lead.id}
                                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1021] p-3 text-xs space-y-1.5"
                                >
                                  <div className="font-semibold">{lead.customer_name}</div>
                                  <div className="text-slate-500">
                                    {lead.service_requested ?? "Inquiry"}
                                  </div>
                                  <select
                                    value={lead.status}
                                    onChange={(e) =>
                                      handleLeadStatusChange(
                                        lead.id,
                                        e.target.value as LeadStatus
                                      )
                                    }
                                    className="w-full rounded border border-slate-300 dark:border-slate-700 bg-transparent px-1.5 py-1 text-[11px]"
                                  >
                                    {LEAD_STAGES.map((s) => (
                                      <option key={s} value={s} className="bg-[#0B1021]">
                                        Move to {s}
                                      </option>
                                    ))}
                                  </select>
                                </div>
                              ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* APPOINTMENTS TAB */}
              {activeTab === "appointments" && (
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                  <div className="lg:col-span-8 space-y-4">
                    <div className="flex flex-wrap gap-2">
                      {(["all", "confirmed", "completed", "cancelled"] as const).map(
                        (st) => (
                          <Button
                            key={st}
                            variant={apptView === st ? "default" : "outline"}
                            size="sm"
                            onClick={() => setApptView(st)}
                            className="capitalize"
                          >
                            {st}
                          </Button>
                        )
                      )}
                    </div>

                    <div className="space-y-3">
                      {filteredAppointments.map((appt) => (
                        <div
                          key={appt.id}
                          className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1021] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                        >
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <span className="font-semibold text-sm">
                                {appt.service_name}
                              </span>
                              <Badge variant="neutral">{appt.confirmation_code}</Badge>
                              <Badge
                                variant={
                                  appt.status === "confirmed"
                                    ? "success"
                                    : appt.status === "cancelled"
                                    ? "danger"
                                    : "default"
                                }
                              >
                                {appt.status}
                              </Badge>
                            </div>
                            <div className="text-xs text-slate-500">
                              {appt.customer_name} • {appt.customer_phone ?? "No phone"} •{" "}
                              {formatDateTimeInTz(appt.start_time, data.business.timezone)}
                            </div>
                            {appt.address && (
                              <div className="text-xs text-slate-400">{appt.address}</div>
                            )}
                          </div>

                          {appt.status === "confirmed" && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleCancelAppointment(appt.id)}
                            >
                              Cancel
                            </Button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Manual Booking Form */}
                  <form
                    onSubmit={handleCreateManualAppointment}
                    className="lg:col-span-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1021] p-5 space-y-3 h-fit"
                  >
                    <h3 className="text-sm font-semibold">Manual Appointment</h3>
                    <Input
                      required
                      placeholder="Customer Name *"
                      value={newAppt.customerName}
                      onChange={(e) =>
                        setNewAppt((p) => ({ ...p, customerName: e.target.value }))
                      }
                    />
                    <Input
                      required
                      placeholder="Phone *"
                      value={newAppt.customerPhone}
                      onChange={(e) =>
                        setNewAppt((p) => ({ ...p, customerPhone: e.target.value }))
                      }
                    />
                    <Input
                      type="email"
                      placeholder="Email"
                      value={newAppt.customerEmail}
                      onChange={(e) =>
                        setNewAppt((p) => ({ ...p, customerEmail: e.target.value }))
                      }
                    />
                    <select
                      value={newAppt.serviceName}
                      onChange={(e) =>
                        setNewAppt((p) => ({ ...p, serviceName: e.target.value }))
                      }
                      className="w-full h-10 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 text-sm"
                    >
                      {data.services.map((s) => (
                        <option key={s.id} value={s.name} className="bg-[#0B1021]">
                          {s.name}
                        </option>
                      ))}
                    </select>
                    <div className="grid grid-cols-2 gap-2">
                      <Input
                        type="date"
                        value={newAppt.date}
                        onChange={(e) =>
                          setNewAppt((p) => ({ ...p, date: e.target.value }))
                        }
                      />
                      <Input
                        type="time"
                        value={newAppt.time}
                        onChange={(e) =>
                          setNewAppt((p) => ({ ...p, time: e.target.value }))
                        }
                      />
                    </div>
                    <Input
                      placeholder="Service Address"
                      value={newAppt.address}
                      onChange={(e) =>
                        setNewAppt((p) => ({ ...p, address: e.target.value }))
                      }
                    />
                    {apptActionMsg && (
                      <p className="text-xs text-blue-500">{apptActionMsg}</p>
                    )}
                    <Button type="submit" variant="gradient" className="w-full">
                      <Plus className="h-4 w-4" /> Create Appointment
                    </Button>
                  </form>
                </div>
              )}

              {/* CONVERSATIONS TAB */}
              {activeTab === "conversations" && (
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                  <div className="lg:col-span-5 space-y-2.5">
                    {data.conversations.map((conv) => (
                      <button
                        key={conv.id}
                        type="button"
                        onClick={() => setSelectedConvId(conv.id)}
                        className={cn(
                          "w-full text-left rounded-2xl border p-4 space-y-1.5 transition-colors cursor-pointer",
                          selectedConvId === conv.id
                            ? "border-blue-500 bg-blue-500/10"
                            : "border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1021]"
                        )}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-sm">
                            {conv.customer_name ?? `Session ${conv.session_token.slice(-6)}`}
                          </span>
                          <Badge
                            variant={conv.handoff_requested ? "danger" : "neutral"}
                          >
                            {conv.handoff_requested ? "Escalated" : conv.status}
                          </Badge>
                        </div>
                        <div className="text-xs text-slate-500">
                          Channel: {conv.channel} • Intent: {conv.intent ?? "general"}
                        </div>
                      </button>
                    ))}
                  </div>

                  <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1021] p-5 space-y-4">
                    {(() => {
                      const activeConv = data.conversations.find(
                        (c) => c.id === selectedConvId
                      );
                      if (!activeConv) {
                        return (
                          <p className="text-sm text-slate-500">
                            Select a conversation to view its transcript.
                          </p>
                        );
                      }
                      return (
                        <>
                          <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
                            <div>
                              <h3 className="font-semibold text-sm">
                                {activeConv.customer_name ?? "Visitor Transcript"}
                              </h3>
                              <p className="text-xs text-slate-500">
                                {activeConv.customer_email ?? activeConv.session_token}
                              </p>
                            </div>
                            {activeConv.handoff_requested && (
                              <Badge variant="danger">
                                <AlertTriangle className="h-3 w-3" /> Human Handoff
                              </Badge>
                            )}
                          </div>
                          <div className="space-y-3 max-h-96 overflow-y-auto">
                            {activeConv.messages.map((m) => (
                              <div
                                key={m.id}
                                className={cn(
                                  "rounded-xl p-3 text-xs leading-relaxed",
                                  m.role === "user"
                                    ? "bg-blue-600/15 ml-8"
                                    : "bg-slate-100 dark:bg-[#131B36] mr-8"
                                )}
                              >
                                <div className="font-semibold uppercase text-[10px] text-slate-400 mb-1">
                                  {m.role}
                                </div>
                                {m.content}
                              </div>
                            ))}
                          </div>
                        </>
                      );
                    })()}
                  </div>
                </div>
              )}

              {/* KNOWLEDGE BASE TAB */}
              {activeTab === "knowledge" && (
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                  <div className="lg:col-span-7 space-y-3">
                    {data.knowledgeBase.map((item) => (
                      <div
                        key={item.id}
                        className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1021] p-4 flex items-start justify-between gap-4"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <Badge variant="default">{item.category}</Badge>
                            <span className="font-semibold text-sm">{item.title}</span>
                          </div>
                          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                            {item.content}
                          </p>
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleDeleteKb(item.id)}
                          title="Delete entry"
                        >
                          <Trash2 className="h-4 w-4 text-rose-500" />
                        </Button>
                      </div>
                    ))}
                  </div>

                  <form
                    onSubmit={handleAddKb}
                    className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1021] p-5 space-y-3 h-fit"
                  >
                    <h3 className="text-sm font-semibold">Add Knowledge Base Rule</h3>
                    <p className="text-xs text-slate-500">
                      Updates take effect immediately in subsequent AI conversations.
                    </p>
                    <select
                      value={newKb.category}
                      onChange={(e) =>
                        setNewKb((k) => ({
                          ...k,
                          category: e.target.value as KnowledgeBaseItem["category"],
                        }))
                      }
                      className="w-full h-10 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 text-sm"
                    >
                      <option value="faq" className="bg-[#0B1021]">FAQ</option>
                      <option value="policy" className="bg-[#0B1021]">Policy</option>
                      <option value="pricing" className="bg-[#0B1021]">Pricing</option>
                      <option value="location" className="bg-[#0B1021]">Service Area</option>
                      <option value="service_info" className="bg-[#0B1021]">Service Info</option>
                    </select>
                    <Input
                      required
                      placeholder="Title (e.g., Weekend Dispatch Policy)"
                      value={newKb.title}
                      onChange={(e) => setNewKb((k) => ({ ...k, title: e.target.value }))}
                    />
                    <textarea
                      required
                      rows={4}
                      placeholder="Policy or FAQ content..."
                      value={newKb.content}
                      onChange={(e) => setNewKb((k) => ({ ...k, content: e.target.value }))}
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent p-3 text-sm"
                    />
                    <Button type="submit" variant="gradient" className="w-full">
                      Add to AI Knowledge Base
                    </Button>
                  </form>
                </div>
              )}

              {/* INTEGRATIONS & EMBED TAB */}
              {activeTab === "integrations" && (
                <div className="space-y-6">
                  <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1021] p-6 space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Code2 className="h-5 w-5 text-blue-500" />
                        <h3 className="font-semibold">Embeddable Website Chatbot Snippet</h3>
                      </div>
                      <Link href={`/embed/${data.business.slug}`} target="_blank">
                        <Button variant="outline" size="sm">
                          Preview Standalone Widget
                        </Button>
                      </Link>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Paste this snippet before the closing &lt;/body&gt; tag on any client
                      website. Uses your configured brand color and approved domains.
                    </p>
                    <div className="flex items-center gap-2 rounded-xl bg-slate-950 p-3 font-mono text-xs text-slate-200 overflow-x-auto">
                      <code className="flex-1">{embedSnippet}</code>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          navigator.clipboard?.writeText(embedSnippet);
                          setCopiedEmbed(true);
                          setTimeout(() => setCopiedEmbed(false), 2000);
                        }}
                      >
                        {copiedEmbed ? (
                          <Check className="h-4 w-4 text-emerald-400" />
                        ) : (
                          <Copy className="h-4 w-4" />
                        )}
                      </Button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {data.integrations.map((intg) => {
                      const isGoogle = intg.provider === "google_calendar";
                      const isDemoBiz = Boolean(data.business.is_demo);
                      return (
                        <div
                          key={intg.id}
                          className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1021] p-5 space-y-3"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-sm capitalize">
                              {intg.provider.replace("_", " ")}
                            </span>
                            <Badge
                              variant={
                                isGoogle && isDemoBiz
                                  ? "neutral"
                                  : intg.status === "connected"
                                    ? "success"
                                    : "neutral"
                              }
                            >
                              {isGoogle && isDemoBiz
                                ? "Disabled on Demo"
                                : intg.status === "connected"
                                  ? "Connected"
                                  : "Not Connected"}
                            </Badge>
                          </div>
                          <p className="text-xs text-slate-500">
                            {isGoogle && isDemoBiz
                              ? "External calendar OAuth is disabled on the public demo business for security."
                              : String(intg.config?.note ?? "Optional integration")}
                          </p>

                          {isGoogle && !isDemoBiz && (
                            <div className="pt-2 space-y-2 border-t border-slate-100 dark:border-slate-800">
                              {intg.status !== "connected" ? (
                                <a
                                  href={`/api/integrations/google-calendar/connect?businessId=${encodeURIComponent(
                                    data.business.id
                                  )}`}
                                  className="inline-flex w-full items-center justify-center rounded-lg bg-blue-600 px-3 py-2 text-xs font-medium text-white hover:bg-blue-700"
                                >
                                  Connect Google Calendar
                                </a>
                              ) : (
                                <>
                                  <div className="space-y-1">
                                    <label className="text-[11px] font-medium text-slate-500">
                                      Target Calendar
                                    </label>
                                    <div className="flex gap-2">
                                      <select
                                        value={
                                          String(intg.config?.calendarId ?? selectedCalendarId)
                                        }
                                        onChange={async (e) => {
                                          const calId = e.target.value;
                                          const summary =
                                            calendarList.find((c) => c.id === calId)?.summary;
                                          setSelectedCalendarId(calId);
                                          await fetch("/api/integrations/google-calendar", {
                                            method: "PATCH",
                                            headers: { "Content-Type": "application/json" },
                                            body: JSON.stringify({
                                              businessId: data.business.id,
                                              calendarId: calId,
                                              calendarSummary: summary,
                                            }),
                                          });
                                          setCalendarActionMsg("Target calendar updated.");
                                          await loadDashboard();
                                        }}
                                        className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-2 py-1.5 text-xs"
                                      >
                                        <option value="primary">Primary Calendar</option>
                                        {calendarList.map((cal) => (
                                          <option key={cal.id} value={cal.id}>
                                            {cal.summary} {cal.primary ? "(Primary)" : ""}
                                          </option>
                                        ))}
                                      </select>
                                      <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        onClick={async () => {
                                          const res = await fetch(
                                            `/api/integrations/google-calendar?businessId=${encodeURIComponent(
                                              data.business.id
                                            )}`
                                          );
                                          const json = await res.json();
                                          if (Array.isArray(json.calendars)) {
                                            setCalendarList(json.calendars);
                                            if (json.selectedCalendarId) {
                                              setSelectedCalendarId(json.selectedCalendarId);
                                            }
                                            setCalendarActionMsg(
                                              `Loaded ${json.calendars.length} writable calendars.`
                                            );
                                          }
                                        }}
                                      >
                                        Load
                                      </Button>
                                    </div>
                                  </div>
                                  <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    className="w-full text-rose-600"
                                    onClick={async () => {
                                      await fetch(
                                        `/api/integrations/google-calendar?businessId=${encodeURIComponent(
                                          data.business.id
                                        )}`,
                                        { method: "DELETE" }
                                      );
                                      setCalendarList([]);
                                      setCalendarActionMsg("Calendar disconnected.");
                                      await loadDashboard();
                                    }}
                                  >
                                    Disconnect Calendar
                                  </Button>
                                </>
                              )}
                              {calendarActionMsg && (
                                <p className="text-[11px] text-emerald-600">
                                  {calendarActionMsg}
                                </p>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* SETTINGS TAB */}
              {activeTab === "settings" && (
                <form
                  onSubmit={handleSaveSettings}
                  className="max-w-2xl rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1021] p-6 space-y-4"
                >
                  <h3 className="font-semibold">Business &amp; AI Receptionist Settings</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="text-xs font-medium">Business Name</label>
                      <Input
                        value={settingsForm.name}
                        onChange={(e) =>
                          setSettingsForm((s) => ({ ...s, name: e.target.value }))
                        }
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-medium">AI Receptionist Name</label>
                      <Input
                        value={settingsForm.aiReceptionistName}
                        onChange={(e) =>
                          setSettingsForm((s) => ({
                            ...s,
                            aiReceptionistName: e.target.value,
                          }))
                        }
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-medium">AI Communication Tone</label>
                      <select
                        value={settingsForm.aiTone}
                        onChange={(e) =>
                          setSettingsForm((s) => ({ ...s, aiTone: e.target.value }))
                        }
                        className="w-full h-10 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 text-sm"
                      >
                        <option value="friendly_professional" className="bg-[#0B1021]">
                          Friendly &amp; Professional
                        </option>
                        <option value="warm_concise" className="bg-[#0B1021]">
                          Warm &amp; Concise
                        </option>
                        <option value="formal_executive" className="bg-[#0B1021]">
                          Formal &amp; Executive
                        </option>
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-medium">Brand Color</label>
                      <Input
                        type="color"
                        value={settingsForm.brandColor}
                        onChange={(e) =>
                          setSettingsForm((s) => ({ ...s, brandColor: e.target.value }))
                        }
                        className="h-10 p-1"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-medium">Widget Greeting</label>
                    <Input
                      value={settingsForm.widgetGreeting}
                      onChange={(e) =>
                        setSettingsForm((s) => ({ ...s, widgetGreeting: e.target.value }))
                      }
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-medium">Custom AI Instructions</label>
                    <textarea
                      rows={3}
                      value={settingsForm.customInstructions}
                      onChange={(e) =>
                        setSettingsForm((s) => ({
                          ...s,
                          customInstructions: e.target.value,
                        }))
                      }
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent p-3 text-sm"
                    />
                  </div>

                  <div className="flex items-center gap-3">
                    <Button type="submit" variant="gradient" disabled={savingSettings}>
                      {savingSettings ? "Saving..." : "Save Settings"}
                    </Button>
                    {settingsSaved && (
                      <span className="text-xs text-emerald-500">Settings saved!</span>
                    )}
                  </div>
                </form>
              )}
            </>
          ) : null}
        </main>
      </div>
    </div>
  );
}
