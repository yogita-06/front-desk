"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Bot,
  Calendar,
  CheckCircle2,
  Clock,
  Loader2,
  RotateCcw,
  Send,
  Sparkles,
  User,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { cn, formatDateTimeInTz } from "@/lib/utils";
import type { Appointment, Service, TimeSlot } from "@/types/domain";

interface MessageBubble {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
  services?: Service[];
  availableSlots?: TimeSlot[];
  selectedDate?: string;
  bookedAppointment?: Appointment;
}

const SUGGESTED_QUESTIONS = [
  "I need someone to repair my AC",
  "What services and pricing do you offer?",
  "Do you cover ZIP code 78704?",
  "Check availability for tomorrow",
];

interface ReceptionistChatProps {
  businessSlug?: string;
  channel?: "web_chat" | "embed_widget";
  brandColor?: string;
  greeting?: string;
  compact?: boolean;
}

export function ReceptionistChat({
  businessSlug = "comfortpro-home-services",
  channel = "web_chat",
  brandColor = "#3B82F6",
  greeting = "Hi! I'm Aria, ComfortPro's 24/7 AI front desk. I can answer questions, check real-time availability, and book your service appointment.",
  compact = false,
}: ReceptionistChatProps) {
  const [sessionToken, setSessionToken] = useState("sess-initial");
  const [messages, setMessages] = useState<MessageBubble[]>([
    {
      id: "welcome",
      role: "assistant",
      content: greeting,
      timestamp: "Just now",
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  // Interactive inline booking state
  const [selectedService, setSelectedService] = useState<Service | null>(null);
  const [selectedDate, setSelectedDate] = useState<string>("");
  const [selectedSlot, setSelectedSlot] = useState<TimeSlot | null>(null);
  const [bookingForm, setBookingForm] = useState({
    customerName: "",
    customerPhone: "",
    customerEmail: "",
    address: "",
  });
  const [bookingLoading, setBookingLoading] = useState(false);
  const [bookingError, setBookingError] = useState<string | null>(null);

  const scrollRef = useRef<HTMLDivElement>(null);
  const msgCounterRef = useRef(0);
  const nextId = (prefix: string) => {
    msgCounterRef.current += 1;
    return `${prefix}-${msgCounterRef.current}`;
  };

  useEffect(() => {
    const id = requestAnimationFrame(() => {
      const tomorrow = new Date(Date.now() + 86_400_000).toISOString().split("T")[0];
      setSelectedDate((prev) => prev || tomorrow);
      setSessionToken(`sess-${Date.now()}`);
    });
    return () => cancelAnimationFrame(id);
  }, []);

  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [messages, loading, selectedSlot]);

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

    const userMsg: MessageBubble = {
      id: nextId("u"),
      role: "user",
      content: trimmed,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    const nextHistory = [...messages, userMsg].slice(-12).map((m) => ({
      role: m.role,
      content: m.content,
    }));

    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          businessSlug,
          sessionToken,
          channel,
          message: trimmed,
          history: nextHistory.slice(0, -1),
        }),
      });

      const data = await res.json();
      const assistantMsg: MessageBubble = {
        id: nextId("a"),
        role: "assistant",
        content:
          data.reply ||
          data.error ||
          "Sorry, I encountered an issue. Please try again.",
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        services: data.uiHints?.services,
        availableSlots: data.uiHints?.availableSlots,
        selectedDate: data.uiHints?.selectedDate,
        bookedAppointment: data.uiHints?.bookedAppointment,
      };

      setMessages((prev) => [...prev, assistantMsg]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: "assistant",
          content: "Network error reaching the AI receptionist. Please retry.",
          timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleLoadSlotsForDate = async (date: string, service?: Service | null) => {
    setSelectedDate(date);
    setLoading(true);
    try {
      const params = new URLSearchParams({ businessSlug, date });
      if (service?.id) params.set("serviceId", service.id);
      const res = await fetch(`/api/availability?${params.toString()}`);
      const data = await res.json();
      const openSlots = (data.slots ?? []).filter((s: TimeSlot) => s.available);

      setMessages((prev) => [
        ...prev,
        {
          id: `slots-${Date.now()}`,
          role: "assistant",
          content:
            openSlots.length > 0
              ? `Here are the open arrival windows on ${date}${service ? ` for ${service.name}` : ""}:`
              : `No open slots remain on ${date}. Please try another date.`,
          timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
          availableSlots: openSlots,
          selectedDate: date,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSlot) return;
    setBookingError(null);
    setBookingLoading(true);

    try {
      const res = await fetch("/api/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          serviceId: selectedService?.id,
          serviceName: selectedService?.name ?? "AC Repair & Diagnostics",
          customerName: bookingForm.customerName,
          customerPhone: bookingForm.customerPhone,
          customerEmail: bookingForm.customerEmail,
          address: bookingForm.address,
          startTime: selectedSlot.start_time,
          endTime: selectedSlot.end_time,
          confirmedByCustomer: true,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setBookingError(data.error || "Could not complete booking.");
        return;
      }

      setSelectedSlot(null);
      setBookingForm({ customerName: "", customerPhone: "", customerEmail: "", address: "" });
      setMessages((prev) => [
        ...prev,
        {
          id: `conf-${Date.now()}`,
          role: "assistant",
          content: `Your appointment is confirmed! Save your confirmation code ${data.appointment.confirmation_code}.`,
          timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
          bookedAppointment: data.appointment,
        },
      ]);
    } catch {
      setBookingError("Network error while booking appointment.");
    } finally {
      setBookingLoading(false);
    }
  };

  const handleReset = () => {
    setSessionToken(`sess-${Date.now()}`);
    setSelectedSlot(null);
    setSelectedService(null);
    setMessages([
      {
        id: "welcome-reset",
        role: "assistant",
        content: greeting,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      },
    ]);
  };

  return (
    <div className="flex flex-col rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1021] shadow-2xl overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-4 py-3 bg-slate-50/80 dark:bg-[#0F162E]">
        <div className="flex items-center gap-3">
          <div
            className="relative flex h-9 w-9 items-center justify-center rounded-full text-white shadow-sm"
            style={{ backgroundColor: brandColor }}
          >
            <Bot className="h-5 w-5" />
            <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-white dark:border-[#0F162E] bg-emerald-500" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold">Aria — AI Receptionist</span>
              <Badge variant="success" className="text-[10px] px-1.5 py-0">
                24/7 Live
              </Badge>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              ComfortPro Home Services
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="date"
            aria-label="Pick date to check availability"
            value={selectedDate}
            onChange={(e) => handleLoadSlotsForDate(e.target.value, selectedService)}
            className="hidden sm:block rounded-md border border-slate-300 dark:border-slate-700 bg-transparent px-2 py-1 text-xs"
          />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={handleReset}
            title="Reset conversation"
          >
            <RotateCcw className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Messages */}
      <div
        ref={scrollRef}
        className={cn(
          "flex-1 overflow-y-auto p-4 space-y-4",
          compact ? "h-[340px]" : "h-[430px]"
        )}
      >
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={cn(
              "flex gap-2.5",
              msg.role === "user" ? "justify-end" : "justify-start"
            )}
          >
            {msg.role === "assistant" && (
              <div
                className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-white"
                style={{ backgroundColor: brandColor }}
              >
                <Sparkles className="h-3.5 w-3.5" />
              </div>
            )}
            <div
              className={cn(
                "max-w-[85%] space-y-2.5 rounded-2xl px-3.5 py-2.5 text-sm",
                msg.role === "user"
                  ? "bg-blue-600 text-white rounded-br-sm"
                  : "bg-slate-100 dark:bg-[#131B36] text-slate-800 dark:text-slate-100 rounded-bl-sm border border-slate-200/70 dark:border-slate-800"
              )}
            >
              <p className="leading-relaxed whitespace-pre-wrap">{msg.content}</p>

              {/* Interactive Service Cards */}
              {msg.services && msg.services.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                  {msg.services.slice(0, 4).map((svc) => (
                    <button
                      key={svc.id}
                      type="button"
                      onClick={() => {
                        setSelectedService(svc);
                        handleLoadSlotsForDate(selectedDate, svc);
                      }}
                      className={cn(
                        "text-left rounded-xl border p-2.5 text-xs transition-all cursor-pointer",
                        selectedService?.id === svc.id
                          ? "border-blue-500 bg-blue-500/15"
                          : "border-slate-300/70 dark:border-slate-700 bg-white/70 dark:bg-[#0B1021]/70 hover:border-blue-500/60"
                      )}
                    >
                      <div className="font-semibold">{svc.name}</div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        {svc.duration_minutes} min • {svc.price_label}
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {/* Available Time Slots */}
              {msg.availableSlots && msg.availableSlots.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {msg.availableSlots.map((slot) => (
                    <button
                      key={slot.start_time}
                      type="button"
                      onClick={() => setSelectedSlot(slot)}
                      className={cn(
                        "inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                        selectedSlot?.start_time === slot.start_time
                          ? "border-blue-500 bg-blue-600 text-white"
                          : "border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1021] hover:border-blue-500"
                      )}
                    >
                      <Clock className="h-3 w-3" />
                      {slot.label}
                    </button>
                  ))}
                </div>
              )}

              {/* Appointment Confirmation Card */}
              {msg.bookedAppointment && (
                <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs space-y-1">
                  <div className="flex items-center gap-1.5 font-semibold text-emerald-600 dark:text-emerald-400">
                    <CheckCircle2 className="h-4 w-4" />
                    Appointment Confirmed ({msg.bookedAppointment.confirmation_code})
                  </div>
                  <div>{msg.bookedAppointment.service_name}</div>
                  <div className="flex items-center gap-1 text-slate-600 dark:text-slate-300">
                    <Calendar className="h-3.5 w-3.5" />
                    {formatDateTimeInTz(msg.bookedAppointment.start_time)}
                  </div>
                </div>
              )}

              <div
                className={cn(
                  "text-[10px]",
                  msg.role === "user"
                    ? "text-blue-100 text-right"
                    : "text-slate-400"
                )}
              >
                {msg.timestamp}
              </div>
            </div>
            {msg.role === "user" && (
              <div className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-200 dark:bg-slate-800">
                <User className="h-3.5 w-3.5" />
              </div>
            )}
          </div>
        ))}

        {/* Inline Confirmation Form when user clicks a time slot */}
        {selectedSlot && (
          <form
            onSubmit={handleConfirmBooking}
            className="rounded-xl border border-blue-500/40 bg-blue-500/5 p-3.5 space-y-2.5"
          >
            <div className="flex items-center justify-between text-xs font-semibold">
              <span>
                Confirm {selectedService?.name ?? "Service"} at {selectedSlot.label} (
                {selectedDate})
              </span>
              <button
                type="button"
                onClick={() => setSelectedSlot(null)}
                className="text-slate-400 hover:text-foreground cursor-pointer"
              >
                Cancel
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <Input
                required
                placeholder="Full Name *"
                value={bookingForm.customerName}
                onChange={(e) =>
                  setBookingForm((f) => ({ ...f, customerName: e.target.value }))
                }
                className="h-8 text-xs"
              />
              <Input
                required
                placeholder="Phone Number *"
                value={bookingForm.customerPhone}
                onChange={(e) =>
                  setBookingForm((f) => ({ ...f, customerPhone: e.target.value }))
                }
                className="h-8 text-xs"
              />
              <Input
                type="email"
                placeholder="Email (for confirmation)"
                value={bookingForm.customerEmail}
                onChange={(e) =>
                  setBookingForm((f) => ({ ...f, customerEmail: e.target.value }))
                }
                className="h-8 text-xs"
              />
              <Input
                placeholder="Service Street Address & ZIP"
                value={bookingForm.address}
                onChange={(e) =>
                  setBookingForm((f) => ({ ...f, address: e.target.value }))
                }
                className="h-8 text-xs"
              />
            </div>
            {bookingError && (
              <p className="text-xs text-rose-500">{bookingError}</p>
            )}
            <Button
              type="submit"
              size="sm"
              variant="gradient"
              disabled={bookingLoading}
              className="w-full"
            >
              {bookingLoading ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" /> Confirming...
                </>
              ) : (
                "Confirm & Book Appointment"
              )}
            </Button>
          </form>
        )}

        {loading && (
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <Loader2 className="h-3.5 w-3.5 animate-spin text-blue-500" />
            Aria is checking records...
          </div>
        )}
      </div>

      {/* Suggested Questions */}
      <div className="border-t border-slate-200/70 dark:border-slate-800/70 px-3 py-2 flex gap-1.5 overflow-x-auto">
        {SUGGESTED_QUESTIONS.map((q) => (
          <button
            key={q}
            type="button"
            onClick={() => sendMessage(q)}
            className="shrink-0 rounded-full border border-slate-200 dark:border-slate-700/80 bg-slate-50 dark:bg-[#131B36] px-2.5 py-1 text-[11px] text-slate-600 dark:text-slate-300 hover:border-blue-500/50 transition-colors cursor-pointer"
          >
            {q}
          </button>
        ))}
      </div>

      {/* Input */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage(input);
        }}
        className="flex items-center gap-2 border-t border-slate-200 dark:border-slate-800 p-3 bg-slate-50/50 dark:bg-[#0B1021]"
      >
        <Input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask Aria about AC repair, pricing, or book an appointment..."
          className="flex-1"
        />
        <Button type="submit" size="icon" disabled={loading || !input.trim()}>
          <Send className="h-4 w-4" />
        </Button>
      </form>
    </div>
  );
}
