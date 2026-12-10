// @ts-nocheck -- generated from the approved design under its JS runtime contract; not hand-written TypeScript.

import React from "react";

import * as UI from "@/lib/ui";
import { Icons } from "@/lib/icons";
import { brand } from "@/lib/brand";
import { useCountdown } from "@/hooks/useCountdown";
import { useBrowserNotification } from "@/hooks/useBrowserNotification";
import { useStopwatch } from "@/lib/useStopwatch";
import {
  deletePreset as deletePresetFromStorage,
  listPresets,
  savePreset as savePresetToStorage,
} from "@/lib/timerPresets";
import { loadLastUsedSettings, saveLastUsedSettings } from "@/lib/localSettings";

const {
  Button,
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  Input,
  Label,
  Switch,
  Badge,
  Table,
  THead,
  TBody,
  TR,
  TH,
  TD,
  Separator,
  Empty,
} = UI;

const { Plus, Check, Bell, Clock, Trash, AlertCircle } = Icons;

// Timer Workspace: countdowns, stopwatch with laps, local presets. All state is in-page.
const INITIAL_TIMERS = [
  {
    id: "t1",
    label: "Dough proof",
    total: 5400000,
    remaining: 4127000,
    status: "running",
    notify: true,
  },
  {
    id: "t2",
    label: "Pomodoro focus",
    total: 1500000,
    remaining: 742000,
    status: "paused",
    notify: true,
  },
  { id: "t3", label: "Sencha steep", total: 80000, remaining: 0, status: "done", notify: false },
  { id: "t4", label: "", total: 600000, remaining: 600000, status: "ready", notify: false },
];

// AC-028: seeded in the order they were recorded (lap 1 first).
const INITIAL_LAPS = [
  { n: 1, split: 73300, total: 73300 },
  { n: 2, split: 71200, total: 144500 },
  { n: 3, split: 68400, total: 212900 },
];

const pad = (n, w = 2) => String(Math.floor(n)).padStart(w, "0");
const fmtClock = (ms) => {
  const t = Math.max(0, Math.ceil(ms / 1000));
  return `${pad(t / 3600)}:${pad((t % 3600) / 60)}:${pad(t % 60)}`;
};
const fmtWatch = (ms) => {
  const v = Math.max(0, ms);
  return `${pad(v / 60000)}:${pad((v % 60000) / 1000)}.${pad((v % 1000) / 10)}`;
};

// AC-017: a short in-page beep, played once a countdown reaches zero. Built
// from the Web Audio API rather than an <audio> file so nothing needs to be
// fetched; wrapped in try/catch because some test environments (and some
// browsers, before a user gesture) have no AudioContext at all -- the
// visible completed state still shows even when the sound cannot play.
//
// AC-022: returns a stop function so the sound can be cut short the moment
// the alert is dismissed or acknowledged, rather than only ever fading out
// on its own timer.
function playCompletionSound() {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return () => {};
    const ctx = new Ctx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.value = 880;
    osc.connect(gain);
    gain.connect(ctx.destination);
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.2, ctx.currentTime + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.4);
    osc.start();
    osc.stop(ctx.currentTime + 0.4);
    return () => {
      try {
        osc.stop();
        ctx.close();
      } catch {
        // Already stopped or closed; nothing left to silence.
      }
    };
  } catch {
    // No audio available here; the visible completed state is enough.
    return () => {};
  }
}

export default function Screen() {
  const ink = brand.primaryColor;
  const accent = brand.accentColor;
  const muted = brand.neutralColor;
  const paper = brand.backgroundColor;
  const line = "rgba(16, 41, 45, 0.14)";
  const surface = "rgba(255, 255, 255, 0.70)";
  const cardStyle = {
    background: surface,
    border: `1px solid ${line}`,
    borderRadius: 3,
    boxShadow: "none",
  };

  const nameOf = (t, i) => (t.label.trim() ? t.label.trim() : `Countdown ${i + 1}`);

  // AC-022: handles to the still-playing completion sounds, so dismissing
  // or acknowledging the alert can cut them off immediately rather than
  // just hiding the banner while the sound finishes on its own.
  const activeSounds = React.useRef([]);
  // AC-019, AC-020, AC-021, NFR-004: a browser notification is shown on
  // completion only for a countdown that asked for one and only once
  // permission has actually been granted; the in-page sound and visual
  // alert below fire unconditionally, so permission being refused, not yet
  // decided, or unsupported never stops the countdown from alerting.
  const browserNotification = useBrowserNotification();
  const {
    timers,
    setTimers,
    toggle: toggleTimer,
    reset: resetTimer,
    acknowledge: acknowledgeTimer,
  } = useCountdown(INITIAL_TIMERS, {
    // AC-017: a running countdown reaching zero plays an in-page sound and
    // is shown completed. AC-018: with several countdowns running, the
    // alert names the one that finished, by its label or (unlabelled) by
    // its position, rather than announcing completion anonymously.
    onFinish: (timer) => {
      activeSounds.current.push(playCompletionSound());
      if (timer.notify) {
        const i = timers.findIndex((t) => t.id === timer.id);
        browserNotification.notify(`${nameOf(timer, i)} finished`, {
          body: "Your countdown reached 00:00:00.",
        });
      }
    },
  });

  // AC-022: a countdown is "alerting" once it has finished and its alert has
  // not yet been dismissed or acknowledged; dismissing it stops the sound
  // while the countdown itself keeps showing as completed.
  const alertingTimers = timers.filter((t) => t.status === "done" && !t.acknowledged);
  const dismissAlerts = () => {
    activeSounds.current.forEach((stop) => stop());
    activeSounds.current = [];
    alertingTimers.forEach((t) => acknowledgeTimer(t.id));
  };
  const watch = useStopwatch(212900, 100, INITIAL_LAPS);
  // AC-031, AC-033, NFR-005: presets are read from, and written straight
  // back to, this browser's own storage -- never sent anywhere else.
  const [presets, setPresets] = React.useState(() => listPresets());
  // AC-034, AC-035, AC-036, NFR-005, NFR-006: the duration entry starts from
  // whatever was last used in this browser, if anything was saved here, and
  // otherwise falls back to the same default a first-time visitor sees.
  const [form, setForm] = React.useState(
    () => loadLastUsedSettings() ?? { label: "", h: "0", m: "10", s: "0" },
  );
  React.useEffect(() => {
    saveLastUsedSettings(form);
  }, [form]);
  const [formError, setFormError] = React.useState("");
  const [notice, setNotice] = React.useState("");
  const [confirm, setConfirm] = React.useState(null);
  const perm =
    browserNotification.permission === "unsupported" ? "default" : browserNotification.permission;
  const seq = React.useRef(5);

  const running = timers.filter((t) => t.status === "running");
  const nextUp = running.slice().sort((a, b) => a.remaining - b.remaining)[0];
  const nextIndex = nextUp ? timers.findIndex((t) => t.id === nextUp.id) : -1;

  const parseForm = () => {
    const h = Number(form.h || 0),
      m = Number(form.m || 0),
      s = Number(form.s || 0);
    if ([h, m, s].some((v) => Number.isNaN(v)))
      return { error: "Use whole numbers for hours, minutes and seconds." };
    if (h < 0 || m < 0 || s < 0)
      return { error: "Time cannot be negative. Use zero or more in each box." };
    const total = Math.floor(h) * 3600 + Math.floor(m) * 60 + Math.floor(s);
    if (total <= 0)
      return { error: "Set a duration above zero before starting. Even 30 seconds will do." };
    return { total };
  };

  const normaliseInto = (total) =>
    setForm((f) => ({
      ...f,
      h: String(Math.floor(total / 3600)),
      m: String(Math.floor((total % 3600) / 60)),
      s: String(total % 60),
    }));

  // Live preview of the duration the three fields add up to: negative or
  // non-numeric parts count as zero here (normalised for display), while
  // values of 60+ in a single field simply roll into the total, which is
  // what "the timer shows the total configured duration" means before the
  // entry is ever confirmed with Add countdown.
  const previewSeconds = (() => {
    const h = Number(form.h || 0),
      m = Number(form.m || 0),
      s = Number(form.s || 0);
    if ([h, m, s].some((v) => Number.isNaN(v))) return 0;
    const clamp = (v) => Math.max(0, Math.floor(v));
    return clamp(h) * 3600 + clamp(m) * 60 + clamp(s);
  })();

  const addCountdown = (e) => {
    e.preventDefault();
    const { total, error } = parseForm();
    if (error) {
      setFormError(error);
      setNotice("");
      return;
    }
    const rolled = Number(form.m) >= 60 || Number(form.s) >= 60;
    const id = "t" + ++seq.current;
    setTimers((ts) => [
      ...ts,
      {
        id,
        label: form.label.trim(),
        total: total * 1000,
        remaining: total * 1000,
        status: "ready",
        notify: perm === "granted",
      },
    ]);
    normaliseInto(total);
    setFormError("");
    setNotice(
      `${form.label.trim() || "Countdown"} added at ${fmtClock(total * 1000)}${rolled ? ", rolled up from your entry" : ""}.`,
    );
  };

  // AC-031, NFR-005: saves the currently configured duration as a preset
  // in this browser's own storage, and shows it in the preset list.
  const addPreset = () => {
    const { total, error } = parseForm();
    if (error) {
      setFormError(error);
      setNotice("");
      return;
    }
    const saved = savePresetToStorage(form.label.trim() || fmtClock(total * 1000), total);
    setPresets((p) => [saved, ...p]);
    normaliseInto(total);
    setFormError("");
    setNotice("Preset saved in this browser.");
  };

  // AC-032: selecting a saved preset sets up a ready-to-start countdown
  // with that preset's duration, and fills the duration fields with it too.
  const applyPreset = (p) => {
    setForm({
      label: p.name,
      h: String(Math.floor(p.seconds / 3600)),
      m: String(Math.floor((p.seconds % 3600) / 60)),
      s: String(p.seconds % 60),
    });
    setTimers((ts) => [
      ...ts,
      {
        id: "t" + ++seq.current,
        label: p.name,
        total: p.seconds * 1000,
        remaining: p.seconds * 1000,
        status: "ready",
        notify: perm === "granted",
      },
    ]);
    setFormError("");
    setNotice(`${p.name} is set up and ready to start.`);
  };

  const btn =
    "tw-f inline-flex items-center justify-center gap-[6px] min-h-[44px] px-[12px] text-[13px] font-medium transition-colors duration-200";
  const primaryBtn = { background: ink, color: paper, borderRadius: 3, border: `1px solid ${ink}` };
  const quietBtn = {
    background: "transparent",
    color: ink,
    borderRadius: 3,
    border: `1px solid ${line}`,
  };
  const statusTint = {
    running: { bg: "rgba(12, 47, 53, 0.10)", fg: accent },
    paused: { bg: "rgba(102, 114, 111, 0.16)", fg: ink },
    ready: { bg: "transparent", fg: muted },
    done: { bg: "rgba(16, 41, 45, 0.92)", fg: paper },
  };
  const statusWord = { running: "Running", paused: "Paused", ready: "Ready", done: "Finished" };

  return (
    <div
      className="min-h-screen w-full"
      style={{ background: paper, color: ink, fontFamily: brand.fontBody }}
    >
      <style>{`
        @keyframes tw-in { from { opacity: 0; transform: translateY(6px) } to { opacity: 1; transform: none } }
        @keyframes tw-pulse { 0%,100% { opacity: 1 } 50% { opacity: .3 } }
        .tw-in { animation: tw-in 250ms cubic-bezier(0.2,0.8,0.2,1) }
        .tw-pulse { animation: tw-pulse 1.2s ease-in-out infinite }
        .tw-f:focus-visible { outline: 2px solid ${accent}; outline-offset: 2px }
        .tw-num { font-variant-numeric: tabular-nums; letter-spacing: -0.01em }
        @media (prefers-reduced-motion: reduce) { .tw-in, .tw-pulse { animation: none } * { transition-duration: 1ms !important } }
      `}</style>

      <div className="mx-auto w-full max-w-[1200px] px-[16px] py-[24px] sm:px-[24px] xl:max-w-[1440px]">
        <header className="flex flex-wrap items-end justify-between gap-[16px]">
          <div>
            <h1 className="text-[28px] font-semibold leading-tight sm:text-[32px]">
              Timer workspace
            </h1>
            <p className="mt-[6px] max-w-[62ch] text-[15px]" style={{ color: muted }}>
              Run as many labelled countdowns as you need, with the stopwatch going alongside. No
              account, no sign-in.
            </p>
          </div>
          <div
            className="flex w-full items-center gap-[10px] px-[12px] py-[10px] sm:w-auto"
            style={{ border: `1px solid ${line}`, borderRadius: 3 }}
          >
            <div className="min-w-0 flex-1 sm:flex-initial">
              <Label htmlFor="notif" className="text-[13px] font-medium">
                Browser notifications
              </Label>
              <p className="text-[11px]" style={{ color: muted }}>
                {perm === "granted"
                  ? "On. Alerts show even in a background tab."
                  : perm === "denied"
                    ? "Blocked by your browser. Sound still plays."
                    : "Ask this browser for permission."}
              </p>
            </div>
            <span className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center">
              <Switch
                checked={perm === "granted"}
                onChange={(v) => {
                  const turningOn = typeof v === "boolean" ? v : !(perm === "granted");
                  // AC-021: enabling notifications for a countdown asks the
                  // browser for permission when it has not yet been decided;
                  // it otherwise just reports the existing decision.
                  if (turningOn) browserNotification.requestPermission();
                }}
              />
            </span>
          </div>
        </header>

        {alertingTimers.length > 0 && (
          <div
            role="alert"
            className="tw-in mt-[16px] flex flex-wrap items-center justify-between gap-[12px] px-[16px] py-[12px]"
            style={{ background: accent, color: paper, borderRadius: 3 }}
          >
            <div className="flex items-start gap-[10px]">
              <Bell className="tw-pulse mt-[2px] h-4 w-4 shrink-0" aria-hidden="true" />
              <p className="text-[15px]">
                {alertingTimers
                  .map((t) =>
                    nameOf(
                      t,
                      timers.findIndex((x) => x.id === t.id),
                    ),
                  )
                  .join(", ")}{" "}
                reached 00:00:00. Sound is playing.
              </p>
            </div>
            <Button
              className={btn}
              style={{ background: paper, color: accent, borderRadius: 3, border: "none" }}
              onClick={dismissAlerts}
            >
              <Check className="h-4 w-4" aria-hidden="true" /> Stop sound and dismiss
            </Button>
          </div>
        )}

        <section
          aria-label="Finishing next"
          className="mt-[16px] grid gap-[24px] px-[24px] py-[24px] md:grid-cols-[1.4fr_1fr]"
          style={{
            background: ink,
            color: paper,
            borderRadius: 3,
            boxShadow: "rgba(255, 255, 255, 0.08) 0px 1px 0px 0px inset",
          }}
        >
          <div>
            <p
              className="text-[11px] uppercase tracking-[0.12em]"
              style={{ color: "rgba(245, 244, 238, 0.65)" }}
            >
              Finishing next
            </p>
            {nextUp ? (
              <>
                <p className="mt-[6px] text-[17px]">{nameOf(nextUp, nextIndex)}</p>
                <p className="tw-num mt-[6px] text-[32px] font-semibold">
                  {fmtClock(nextUp.remaining)}
                </p>
                <div
                  className="mt-[12px] h-[2px] w-full"
                  style={{ background: "rgba(245, 244, 238, 0.22)" }}
                >
                  <div
                    className="h-full transition-[width] duration-200 ease-linear"
                    style={{
                      width: `${(nextUp.remaining / nextUp.total) * 100}%`,
                      background: paper,
                    }}
                  />
                </div>
              </>
            ) : (
              <>
                <p className="mt-[6px] text-[17px]">Nothing counting down right now</p>
                <p className="mt-[6px] text-[15px]" style={{ color: "rgba(245, 244, 238, 0.7)" }}>
                  Start a countdown below and it will show here.
                </p>
              </>
            )}
          </div>
          <dl className="grid grid-cols-2 gap-[12px] self-end sm:grid-cols-3">
            {[
              ["Running", String(running.length)],
              ["Stopwatch", fmtWatch(watch.ms)],
              ["Presets", String(presets.length)],
            ].map(([k, v]) => (
              <div key={k}>
                <dt
                  className="text-[11px] uppercase tracking-[0.12em]"
                  style={{ color: "rgba(245, 244, 238, 0.65)" }}
                >
                  {k}
                </dt>
                <dd className="tw-num mt-[6px] text-[17px] font-medium">{v}</dd>
              </div>
            ))}
          </dl>
        </section>

        <div className="mt-[24px] grid gap-[24px] md:grid-cols-2 lg:grid-cols-3">
          <div className="md:col-span-2 lg:col-span-2">
            <Card style={cardStyle}>
              <CardHeader className="p-[16px] pb-[10px]">
                <CardTitle className="text-[17px] font-semibold">New countdown</CardTitle>
                <CardDescription className="text-[13px]" style={{ color: muted }}>
                  Values of 60 or more roll up: 90 seconds becomes 1 minute 30 seconds.
                </CardDescription>
              </CardHeader>
              <CardContent className="p-[16px] pt-0">
                <form onSubmit={addCountdown} noValidate>
                  <div className="grid gap-[12px] sm:grid-cols-[1.6fr_repeat(3,80px)]">
                    <div>
                      <Label htmlFor="cd-label" className="text-[12px]">
                        Label (optional)
                      </Label>
                      <Input
                        id="cd-label"
                        value={form.label}
                        onChange={(e) => setForm({ ...form, label: e.target.value })}
                        className="mt-[6px] h-[44px] text-[15px]"
                        style={{ borderRadius: 3, borderColor: line, background: paper }}
                      />
                    </div>
                    {[
                      ["h", "Hours"],
                      ["m", "Minutes"],
                      ["s", "Seconds"],
                    ].map(([k, l]) => (
                      <div key={k}>
                        <Label htmlFor={"cd-" + k} className="text-[12px]">
                          {l}
                        </Label>
                        <Input
                          id={"cd-" + k}
                          type="number"
                          min="0"
                          inputMode="numeric"
                          value={form[k]}
                          onChange={(e) => setForm({ ...form, [k]: e.target.value })}
                          className="tw-num mt-[6px] h-[44px] text-[15px]"
                          style={{ borderRadius: 3, borderColor: line, background: paper }}
                        />
                      </div>
                    ))}
                  </div>
                  <p
                    data-testid="duration-preview"
                    className="tw-num mt-[10px] text-[13px] font-medium"
                    style={{ color: previewSeconds > 0 ? ink : muted }}
                  >
                    {previewSeconds > 0
                      ? `Total duration ${fmtClock(previewSeconds * 1000)} is ready to start.`
                      : "Set hours, minutes or seconds above zero to start a countdown."}
                  </p>
                  {formError && (
                    <p
                      className="tw-in mt-[10px] flex items-center gap-[6px] text-[13px] font-medium"
                      style={{ color: accent }}
                    >
                      <AlertCircle className="h-4 w-4" aria-hidden="true" />
                      {formError}
                    </p>
                  )}
                  {!formError && notice && (
                    <p className="tw-in mt-[10px] text-[13px]" style={{ color: muted }}>
                      {notice}
                    </p>
                  )}
                  <div className="mt-[16px] flex flex-wrap gap-[8px]">
                    <Button
                      type="submit"
                      className={btn}
                      style={primaryBtn}
                      disabled={previewSeconds <= 0}
                    >
                      <Plus className="h-4 w-4" aria-hidden="true" /> Add countdown
                    </Button>
                    <Button type="button" className={btn} style={quietBtn} onClick={addPreset}>
                      Save as preset
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>

            <h2 className="mt-[24px] text-[17px] font-semibold">
              Your countdowns{" "}
              <span className="tw-num text-[13px] font-normal" style={{ color: muted }}>
                ({timers.length})
              </span>
            </h2>

            {timers.length === 0 ? (
              <div className="mt-[12px]" style={cardStyle}>
                <Empty
                  title="No countdowns yet"
                  description="Set hours, minutes and seconds above, give it a label like Sencha steep, then add it to the workspace."
                />
              </div>
            ) : (
              <ul className="mt-[12px] grid gap-[12px] sm:grid-cols-2">
                {timers.map((t, i) => {
                  const tint = statusTint[t.status];
                  const pct = t.total ? (t.remaining / t.total) * 100 : 0;
                  return (
                    <li
                      key={t.id}
                      className="tw-in p-[16px]"
                      style={{
                        ...cardStyle,
                        borderLeft: `3px solid ${t.status === "running" ? accent : t.status === "done" ? ink : line}`,
                      }}
                    >
                      <div className="flex items-start justify-between gap-[8px]">
                        <div className="min-w-0">
                          <p className="truncate text-[15px] font-medium">{nameOf(t, i)}</p>
                          <p className="tw-num text-[11px]" style={{ color: muted }}>
                            set for {fmtClock(t.total)}
                          </p>
                        </div>
                        <Badge
                          className="shrink-0 text-[11px]"
                          style={{
                            background: tint.bg,
                            color: tint.fg,
                            borderRadius: 50,
                            border: `1px solid ${t.status === "done" ? ink : line}`,
                            padding: "2px 10px",
                          }}
                        >
                          {statusWord[t.status]}
                        </Badge>
                      </div>
                      <p className="tw-num mt-[10px] text-[32px] font-semibold leading-none">
                        {fmtClock(t.remaining)}
                      </p>
                      <div className="mt-[10px] h-[2px] w-full" style={{ background: line }}>
                        <div
                          className="h-full transition-[width] duration-200 ease-linear"
                          style={{
                            width: `${pct}%`,
                            background: t.status === "running" ? accent : muted,
                          }}
                        />
                      </div>
                      {confirm === t.id ? (
                        <div className="mt-[12px] flex flex-wrap items-center gap-[8px]">
                          <span className="text-[13px]">Remove this countdown?</span>
                          <Button
                            className={btn}
                            style={primaryBtn}
                            onClick={() => {
                              setTimers((ts) => ts.filter((x) => x.id !== t.id));
                              setConfirm(null);
                            }}
                          >
                            Yes, remove
                          </Button>
                          <Button className={btn} style={quietBtn} onClick={() => setConfirm(null)}>
                            Keep it
                          </Button>
                        </div>
                      ) : (
                        <div className="mt-[12px] flex flex-wrap items-center gap-[8px]">
                          <Button
                            className={btn}
                            style={t.status === "running" ? quietBtn : primaryBtn}
                            disabled={t.status === "done"}
                            onClick={() => toggleTimer(t.id)}
                          >
                            {t.status === "running"
                              ? "Pause"
                              : t.status === "paused"
                                ? "Resume"
                                : "Start"}
                          </Button>
                          <Button className={btn} style={quietBtn} onClick={() => resetTimer(t.id)}>
                            Reset
                          </Button>
                          <Button
                            className={btn + " ml-auto px-[10px]"}
                            style={quietBtn}
                            aria-label={`Remove ${nameOf(t, i)}`}
                            onClick={() => setConfirm(t.id)}
                          >
                            <Trash className="h-4 w-4" aria-hidden="true" />
                          </Button>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <div className="space-y-[24px]">
            <Card style={cardStyle}>
              <CardHeader className="p-[16px] pb-[10px]">
                <CardTitle className="flex items-center gap-[6px] text-[17px] font-semibold">
                  <Clock className="h-4 w-4" aria-hidden="true" /> Stopwatch
                </CardTitle>
              </CardHeader>
              <CardContent className="p-[16px] pt-0">
                <p className="tw-num text-[32px] font-semibold leading-none">
                  {fmtWatch(watch.ms)}
                </p>
                <div className="mt-[12px] flex flex-wrap gap-[8px]">
                  <Button
                    className={btn}
                    style={watch.running ? quietBtn : primaryBtn}
                    onClick={() => watch.toggle()}
                  >
                    {watch.running ? "Pause" : watch.ms > 0 ? "Resume" : "Start"}
                  </Button>
                  <Button
                    className={btn}
                    style={watch.running ? primaryBtn : quietBtn}
                    disabled={!watch.running}
                    onClick={() => watch.lap()}
                  >
                    Lap
                  </Button>
                  <Button
                    className={btn}
                    style={quietBtn}
                    disabled={watch.ms === 0 && watch.laps.length === 0}
                    onClick={() => watch.reset()}
                  >
                    Reset
                  </Button>
                </div>
                <div className="my-[16px]">
                  <Separator />
                </div>
                {watch.laps.length === 0 ? (
                  <p className="text-[13px]" style={{ color: muted }}>
                    No laps yet. Press Lap while the stopwatch runs and each split lands here.
                  </p>
                ) : (
                  <Table className="w-full text-[13px]">
                    <THead>
                      <TR>
                        <TH className="text-left">Lap</TH>
                        <TH className="text-right">Split</TH>
                        <TH className="text-right">Total</TH>
                      </TR>
                    </THead>
                    <TBody>
                      {watch.laps.map((l) => (
                        <TR key={l.n} className="tw-in">
                          <TD className="tw-num">{pad(l.n)}</TD>
                          <TD className="tw-num text-right">{fmtWatch(l.split)}</TD>
                          <TD className="tw-num text-right" style={{ color: muted }}>
                            {fmtWatch(l.total)}
                          </TD>
                        </TR>
                      ))}
                    </TBody>
                  </Table>
                )}
              </CardContent>
            </Card>

            <Card style={cardStyle}>
              <CardHeader className="p-[16px] pb-[10px]">
                <CardTitle className="text-[17px] font-semibold">Presets</CardTitle>
                <CardDescription className="text-[13px]" style={{ color: muted }}>
                  Saved in this browser only. Clearing site data removes them, and they will not
                  appear on another device.
                </CardDescription>
              </CardHeader>
              <CardContent className="p-[16px] pt-0">
                {presets.length === 0 ? (
                  <Empty
                    title="No presets saved"
                    description="Set a duration, then choose Save as preset to keep it here for next time."
                  />
                ) : (
                  <ul>
                    {presets.slice(0, 6).map((p, i) => (
                      <li
                        key={p.id}
                        className="tw-in flex items-center gap-[8px] py-[10px]"
                        style={{ borderTop: i === 0 ? "none" : `1px solid ${line}` }}
                      >
                        {confirm === p.id ? (
                          <>
                            <span className="flex-1 text-[13px]">Delete {p.name}?</span>
                            <Button
                              className={btn}
                              style={primaryBtn}
                              onClick={() => {
                                deletePresetFromStorage(p.id);
                                setPresets((ps) => ps.filter((x) => x.id !== p.id));
                                setConfirm(null);
                              }}
                            >
                              Delete
                            </Button>
                            <Button
                              className={btn}
                              style={quietBtn}
                              onClick={() => setConfirm(null)}
                            >
                              Keep
                            </Button>
                          </>
                        ) : (
                          <>
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-[15px]">{p.name}</p>
                              <p className="tw-num text-[11px]" style={{ color: muted }}>
                                {fmtClock(p.seconds * 1000)}
                              </p>
                            </div>
                            <Button className={btn} style={quietBtn} onClick={() => applyPreset(p)}>
                              Use
                            </Button>
                            <Button
                              className={btn + " px-[10px]"}
                              style={quietBtn}
                              aria-label={`Delete preset ${p.name}`}
                              onClick={() => setConfirm(p.id)}
                            >
                              <Trash className="h-4 w-4" aria-hidden="true" />
                            </Button>
                          </>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
