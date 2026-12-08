"use client";

import React from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { Appointment, Lead } from "@/types/domain";

export function OverviewCharts({
  leads,
  appointments,
}: {
  leads: Lead[];
  appointments: Appointment[];
}) {
  const leadStageData = [
    { stage: "New", count: leads.filter((l) => l.status === "new").length },
    { stage: "Contacted", count: leads.filter((l) => l.status === "contacted").length },
    { stage: "Qualified", count: leads.filter((l) => l.status === "qualified").length },
    { stage: "Booked", count: leads.filter((l) => l.status === "booked").length },
    { stage: "Converted", count: leads.filter((l) => l.status === "converted").length },
    { stage: "Lost", count: leads.filter((l) => l.status === "lost").length },
  ];

  const appointmentStatusData = [
    {
      status: "Confirmed",
      count: appointments.filter((a) => a.status === "confirmed").length,
    },
    {
      status: "Completed",
      count: appointments.filter((a) => a.status === "completed").length,
    },
    {
      status: "Cancelled",
      count: appointments.filter((a) => a.status === "cancelled").length,
    },
    {
      status: "Pending",
      count: appointments.filter((a) => a.status === "pending").length,
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1021] p-5">
        <h3 className="text-sm font-semibold mb-4">Lead Pipeline Distribution</h3>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={leadStageData}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.15)" />
              <XAxis dataKey="stage" tick={{ fontSize: 12 }} stroke="#94A3B8" />
              <YAxis allowDecimals={false} tick={{ fontSize: 12 }} stroke="#94A3B8" />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#0B1021",
                  borderColor: "#1E293B",
                  borderRadius: "10px",
                  color: "#F8FAFC",
                  fontSize: "12px",
                }}
              />
              <Bar dataKey="count" fill="#3B82F6" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1021] p-5">
        <h3 className="text-sm font-semibold mb-4">Appointments by Status</h3>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={appointmentStatusData}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.15)" />
              <XAxis dataKey="status" tick={{ fontSize: 12 }} stroke="#94A3B8" />
              <YAxis allowDecimals={false} tick={{ fontSize: 12 }} stroke="#94A3B8" />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#0B1021",
                  borderColor: "#1E293B",
                  borderRadius: "10px",
                  color: "#F8FAFC",
                  fontSize: "12px",
                }}
              />
              <Bar dataKey="count" fill="#8B5CF6" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
