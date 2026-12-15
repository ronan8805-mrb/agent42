// @ts-nocheck
// Generated from design/Dashboard.html by design/convert.mjs. Edit the design template, not this file.
import { Fragment } from "react";
import { useDC } from "@/lib/dc";
import { Logic } from "./Dashboard.logic";

const CSS = "\nbody{margin:0;background:#0A0A0B}\na{color:#D4FF3F}a:hover{color:#E6FF85}\nbutton:focus-visible,a:focus-visible{outline:2px solid #D4FF3F;outline-offset:2px}\n.tab{color:#A1A1AA;text-decoration:none}.tab:hover{color:#FAFAF9}\n.eq{width:3px;border-radius:3px;background:#D4FF3F;animation:eq 1s ease-in-out infinite}@keyframes eq{0%,100%{transform:scaleY(.3)}50%{transform:scaleY(1)}}\n.prog{width:0;animation:prog 20s linear forwards}@keyframes prog{to{width:100%}}\n.chiprow{scrollbar-width:thin;scrollbar-color:#3F3F46 transparent}.chiprow::-webkit-scrollbar{height:6px}.chiprow::-webkit-scrollbar-thumb{background:#3F3F46;border-radius:6px}.chiprow::-webkit-scrollbar-track{background:transparent}\n.dnav>*{white-space:nowrap}\n@media (max-width:760px){.dnav{gap:6px!important;width:100%}.dnav>*{font-size:13px!important;padding:7px 12px!important;border:1px solid #2A2A2F!important;border-radius:999px!important;min-height:0!important;line-height:1.2;color:#C4C4CC}.dnav>[aria-current=\"page\"]{background:#D4FF3F!important;color:#0A0A0B!important;border-color:#D4FF3F!important}}\n.ddopt:hover{background:#1C1C20!important;color:#FAFAF9!important}.ddpanel{scrollbar-width:thin;scrollbar-color:#3F3F46 transparent}\n";

export function DashboardView(props: Record<string, unknown>) {
  const V: any = useDC((props.Logic as any) || Logic, props);
  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      {" "}

{" "}
<div style={{ background: "#0A0A0B", color: "#FAFAF9", fontFamily: "Inter,system-ui,sans-serif", minHeight: "100vh" }}>{" "}
{V.showPreview ? (<><div style={{ borderBottom: "1px dashed #3F3F46", background: "#0F0F11" }}>{" "}
<div style={{ maxWidth: "1400px", margin: "0 auto", padding: "12px 28px", boxSizing: "border-box", display: "flex", flexWrap: "wrap", alignItems: "center", gap: "8px 14px" }}>{" "}
<span style={{ flex: "0 1 auto", fontSize: "12px", letterSpacing: ".08em", textTransform: "uppercase", color: "#8B8B93", fontWeight: "600" }}>{"Design preview · each customer only sees their own"}</span>
{" "}
<div role="group" aria-label="Preview plan" style={{ display: "flex", gap: "6px", flex: "none" }}>{" "}
{(V.planOpts || []).map((po: any, __i0: number) => (<Fragment key={__i0}>{" "}
{po.on ? (<><button aria-pressed="true" onClick={po.pick} style={{ minHeight: "36px", padding: "0 14px", borderRadius: "999px", border: "1px solid #FAFAF9", background: "#FAFAF9", color: "#0A0A0B", fontSize: "13px", fontWeight: "600", cursor: "pointer", fontFamily: "Inter,sans-serif" }}>{po.label}</button></>) : null}
{" "}
{po.off ? (<><button aria-pressed="false" onClick={po.pick} style={{ minHeight: "36px", padding: "0 14px", borderRadius: "999px", border: "1px solid #3F3F46", background: "transparent", color: "#A1A1AA", fontSize: "13px", cursor: "pointer", fontFamily: "Inter,sans-serif" }}>{po.label}</button></>) : null}
{" "}</Fragment>))}
{" "}</div>
{" "}
<div style={{ position: "relative", flex: "1 1 280px", maxWidth: "380px" }}>{" "}
<button aria-haspopup="listbox" aria-expanded={V.menuOpenAria} aria-label={`Trade template: ${V.tradeNow}`} onClick={V.toggleMenu} style={{ width: "100%", minHeight: "46px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px", padding: "6px 14px 6px 16px", borderRadius: "14px", border: "1px solid #3F3F46", background: "#121214", color: "#FAFAF9", cursor: "pointer", fontFamily: "Inter,sans-serif", textAlign: "left", boxSizing: "border-box" }}>{" "}
<span style={{ display: "flex", flexDirection: "column", gap: "2px", minWidth: "0" }}><span style={{ fontSize: "11px", letterSpacing: ".08em", textTransform: "uppercase", color: "#8B8B93", fontWeight: "600" }}>{"Trade template · "}{V.tradeCount}</span>
<span style={{ fontSize: "15px", fontWeight: "600", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{V.tradeNow}</span></span>
{" "}
<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#D4FF3F" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flex: "none", transform: V.chevron, transition: "transform .15s" }}><path d="M6 9l6 6 6-6" /></svg>
{" "}</button>
{" "}
{V.menuOpen ? (<>{" "}
<div onClick={V.closeMenu} style={{ position: "fixed", inset: "0", zIndex: "40", background: "rgba(0,0,0,.35)" }} />
{" "}
<div role="listbox" aria-label="Pick a trade template" className="ddpanel" style={{ position: "absolute", zIndex: "50", top: "calc(100% + 8px)", left: "0", width: "max(100%,300px)", maxWidth: "calc(100vw - 32px)", maxHeight: "min(62vh,480px)", overflowY: "auto", background: "#121214", border: "1px solid #2A2A2F", borderRadius: "18px", boxShadow: "0 24px 60px rgba(0,0,0,.6)", padding: "8px", boxSizing: "border-box" }}>{" "}
{(V.tradeGroups || []).map((g: any, __i1: number) => (<Fragment key={__i1}>{" "}
<p style={{ margin: "10px 10px 4px", fontSize: "11px", letterSpacing: ".08em", textTransform: "uppercase", color: "#8B8B93", fontWeight: "600" }}>{g.name}</p>
{" "}
{(g.items || []).map((t: any, __i2: number) => (<Fragment key={__i2}>{" "}
{t.active ? (<><button role="option" aria-selected="true" onClick={t.pick} style={{ width: "100%", minHeight: "42px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: "10px", padding: "0 12px", borderRadius: "10px", border: "none", background: "#1A1D0E", color: "#D4FF3F", fontSize: "14px", fontWeight: "600", cursor: "pointer", fontFamily: "Inter,sans-serif", textAlign: "left" }}>{t.label}
<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#D4FF3F" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12l5 5 9-10" /></svg></button></>) : null}
{" "}
{t.inactive ? (<><button role="option" aria-selected="false" onClick={t.pick} className="ddopt" style={{ width: "100%", minHeight: "42px", display: "flex", alignItems: "center", padding: "0 12px", borderRadius: "10px", border: "none", background: "transparent", color: "#D4D4D8", fontSize: "14px", cursor: "pointer", fontFamily: "Inter,sans-serif", textAlign: "left" }}>{t.label}</button></>) : null}
{" "}</Fragment>))}
{" "}</Fragment>))}
{" "}</div>
{" "}</>) : null}
{" "}</div>
{" "}</div>
{" "}</div>
{" "}</>) : null}
{" "}
{V.showPreview ? (<><header style={{ borderBottom: "1px solid #1F1F23" }}>{" "}
<div style={{ maxWidth: "1400px", margin: "0 auto", padding: "0 28px", boxSizing: "border-box", display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "16px", minHeight: "72px" }}>{" "}
<div style={{ display: "flex", alignItems: "center", gap: "14px" }}>{" "}
<img src="/brand/ansr-logo-white.png" alt="ANSR" style={{ height: "30px", width: "auto", display: "block" }} />
{" "}
<span style={{ color: "#3F3F46" }}>{"/"}</span>
{" "}
<span style={{ fontSize: "15px", color: "#A1A1AA" }}>{V.bizLabel}</span>
{" "}</div>
{" "}
<nav className="dnav" aria-label="Dashboard sections" style={{ display: "flex", flexWrap: "wrap", gap: "6px 22px", fontSize: "15px", alignItems: "center", maxWidth: "100%" }}>{" "}
{(V.views || []).map((v: any, __i3: number) => (<Fragment key={__i3}>{" "}
{v.on ? (<><button aria-current="page" onClick={v.pick} style={{ background: "none", border: "none", padding: "8px 0", color: "#FAFAF9", fontWeight: "600", fontSize: "15px", cursor: "pointer", fontFamily: "Inter,sans-serif", borderBottom: "2px solid #D4FF3F" }}>{v.label}</button></>) : null}
{" "}
{v.off ? (<><button onClick={v.pick} className="tab" style={{ background: "none", border: "none", padding: "8px 0", color: "#A1A1AA", fontSize: "15px", cursor: "pointer", fontFamily: "Inter,sans-serif", borderBottom: "2px solid transparent" }}>{v.label}</button></>) : null}
{" "}</Fragment>))}
{" "}
<a href="/app/calls" className="tab">{"Calls"}</a>
{" "}
<a href="/app/messages" className="tab">{"Messages"}</a>
{" "}
<a href="/app/calendar" className="tab">{V.diaryTab}</a>
{" "}
<a href="/app/reminders" className="tab">{"Reminders"}</a>
{" "}
<a href="/app/payments" className="tab">{"Payments"}</a>
{" "}
<a href="/app/numbers" className="tab">{"Your number"}</a>
{" "}
<a href="/app/billing" className="tab" title="Card, plan, prepaid credit and invoices">{"Billing"}</a>
{" "}
<a href="/app/setup" className="tab">{"Knowledge base"}</a>
{" "}
<a href="/app/support" className="tab">{"Support"}</a>
{" "}
<a href="/app/settings" className="tab">{"Settings"}</a>
{" "}
{V.canLogout ? (<><button onClick={V.logout} className="tab" style={{ background: "none", border: "none", padding: "8px 0", fontSize: "15px", cursor: "pointer", fontFamily: "Inter,sans-serif" }}>{"Log out"}</button></>) : null}
{" "}</nav>
{" "}</div>
{" "}</header>
{" "}</>) : null}
{" "}
<main style={{ maxWidth: "1400px", margin: "0 auto", padding: "28px 28px 64px", boxSizing: "border-box", display: "flex", flexDirection: "column", gap: "20px" }}>{" "}
{V.vHome ? (<>{" "}
<div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>{" "}
{V.isPro ? (<>{" "}
<div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>{" "}
<div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "flex-end", gap: "16px" }}>{" "}
<div>{" "}
<p style={{ fontSize: "13px", letterSpacing: ".1em", textTransform: "uppercase", color: "#D4FF3F", fontWeight: "600", margin: "0 0 8px" }}>{V.tradeLabel}{" dashboard"}</p>
{" "}
<h1 style={{ fontFamily: "'Space Grotesk',sans-serif", fontSize: "40px", lineHeight: "1.05", letterSpacing: "-.03em", fontWeight: "600", margin: "0" }}>{"Every call is covered."}</h1>
{" "}</div>
{" "}
<div style={{ display: "flex", gap: "10px", alignItems: "center", flexWrap: "wrap" }}>{" "}
<span style={{ display: "inline-flex", alignItems: "center", gap: "8px", fontSize: "13px", color: "#D4D4D8", border: "1px solid #2A2A2F", borderRadius: "999px", padding: "8px 12px" }}><span style={{ width: "8px", height: "8px", borderRadius: "50%", background: "#D4FF3F" }} />
{"ANSR is answering"}</span>
{" "}
<span style={{ display: "inline-flex", alignItems: "center", gap: "6px", fontSize: "13px", color: "#D4D4D8", border: "1px solid #2A2A2F", borderRadius: "999px", padding: "8px 12px" }}><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#D4FF3F" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2" />
<path d="M8 11V7a4 4 0 0 1 8 0v4" /></svg>
{"Private to your business"}</span>
{" "}
{V.showSample ? (<><span style={{ fontSize: "12px", color: "#8B8B93", border: "1px dashed #3F3F46", borderRadius: "999px", padding: "7px 12px" }}>{"Sample data"}</span></>) : null}
{" "}</div>
{" "}</div>
{" "}
<section className="acc" style={{ background: "#17110C", border: "1px solid #FF8A3D", borderRadius: "18px", overflow: "hidden" }}>{" "}
<button onClick={V.fUrgToggle} aria-expanded={V.fUrgAria} style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px", padding: "14px 16px", background: "transparent", border: "none", color: "#FAFAF9", cursor: "pointer", textAlign: "left", fontFamily: "Inter,sans-serif", minHeight: "56px" }}>{" "}
<span style={{ display: "flex", alignItems: "center", gap: "10px", minWidth: "0" }}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#FF8A3D" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flex: "none" }}><path d="M12 9v4M12 17h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z" /></svg>
<span style={{ display: "flex", flexDirection: "column", gap: "2px", minWidth: "0" }}><span style={{ fontSize: "17px", fontWeight: "600" }}>{"Urgent"}</span>
<span style={{ fontSize: "13px", color: "#FFB27A", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{V.fUrgSum}</span></span></span>
{" "}
<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#FF8A3D" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flex: "none", transform: V.fUrgRot, transition: "transform .15s" }}><path d="M6 9l6 6 6-6" /></svg>
{" "}</button>
{" "}
{V.fUrgOpen ? (<>{" "}
<div style={{ padding: "0 16px 16px" }}>{" "}
{V.noUrgent ? (<>{" "}
<p style={{ margin: "0", fontSize: "15px", color: "#A1A1AA" }}>{"Nothing urgent right now."}</p>
{" "}</>) : null}
{" "}
<div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>{" "}
{(V.urgent || []).map((u: any, __i4: number) => (<Fragment key={__i4}>{" "}
<div style={{ display: "flex", flexWrap: "wrap", gap: "14px", alignItems: "center", justifyContent: "space-between", background: "#0A0A0B", border: "1px solid #3A2414", borderRadius: "14px", padding: "14px 16px" }}>{" "}
<div style={{ flex: "1 1 320px", minWidth: "0" }}>{" "}
<p style={{ margin: "0", fontSize: "16px", fontWeight: "600" }}>{u.title}</p>
{" "}
<p style={{ margin: "4px 0 0", fontSize: "15px", color: "#FFB27A", fontWeight: "600" }}>{u.phone}</p>
{" "}
<p style={{ margin: "4px 0 0", fontSize: "14px", color: "#A1A1AA", lineHeight: "1.5" }}>{u.detail}{" "}
<span style={{ color: "#FFB27A" }}>{"· "}{u.ago}</span></p>
{" "}</div>
{" "}
<div style={{ display: "flex", gap: "8px" }}>{" "}
<a href={u.tel} style={{ display: "inline-flex", alignItems: "center", minHeight: "44px", padding: "0 16px", borderRadius: "999px", background: "#FF8A3D", color: "#0A0A0B", fontWeight: "600", fontSize: "14px", textDecoration: "none" }}>{"Call back"}</a>
{" "}
<button onClick={u.done} style={{ minHeight: "44px", padding: "0 16px", borderRadius: "999px", border: "1px solid #3F3F46", background: "transparent", color: "#FAFAF9", fontSize: "14px", cursor: "pointer", fontFamily: "Inter,sans-serif" }}>{"Mark done"}</button>
{" "}</div>
{" "}</div>
{" "}</Fragment>))}
{" "}</div>
{" "}</div>
{" "}</>) : null}
{" "}</section>
{" "}
<section className="acc" style={{ background: "#121214", border: "1px solid #232328", borderRadius: "18px", overflow: "hidden" }}>{" "}
<button onClick={V.fCalToggle} aria-expanded={V.fCalAria} style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px", padding: "14px 16px", background: "transparent", border: "none", color: "#FAFAF9", cursor: "pointer", textAlign: "left", fontFamily: "Inter,sans-serif", minHeight: "56px" }}>{" "}
<span style={{ display: "flex", alignItems: "center", gap: "10px", minWidth: "0" }}><span style={{ display: "flex", flexDirection: "column", gap: "2px", minWidth: "0" }}><span style={{ fontSize: "17px", fontWeight: "600" }}>{"Calendar"}</span>
<span style={{ fontSize: "13px", color: "#8B8B93", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{V.fCalSum}</span></span></span>
{" "}
<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#D4FF3F" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flex: "none", transform: V.fCalRot, transition: "transform .15s" }}><path d="M6 9l6 6 6-6" /></svg>
{" "}</button>
{" "}
{V.fCalOpen ? (<>{" "}
<div style={{ padding: "0 16px 16px" }}>{" "}
<div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: "10px", marginBottom: "12px" }}>{" "}
<a href="/app/calendar" style={{ fontSize: "14px", fontWeight: "600", textDecoration: "none", color: "#D4FF3F" }}>{"Connect your calendar →"}</a>
{" "}
<div role="group" aria-label="Calendar source" style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>{" "}
{(V.calSources || []).map((o: any, __i5: number) => (<Fragment key={__i5}>{" "}
{o.on ? (<><button aria-pressed="true" onClick={o.pick} style={{ minHeight: "40px", padding: "0 14px", borderRadius: "999px", border: "1px solid #D4FF3F", background: "#D4FF3F", color: "#0A0A0B", fontSize: "13px", fontWeight: "600", cursor: "pointer", fontFamily: "Inter,sans-serif" }}>{o.label}</button></>) : null}
{" "}
{o.off ? (<><button aria-pressed="false" onClick={o.pick} style={{ minHeight: "40px", padding: "0 14px", borderRadius: "999px", border: "1px solid #2A2A2F", background: "transparent", color: "#A1A1AA", fontSize: "13px", cursor: "pointer", fontFamily: "Inter,sans-serif" }}>{o.label}</button></>) : null}
{" "}</Fragment>))}
{" "}</div>
{" "}</div>
{" "}
<div className="chiprow" style={{ display: "grid", gridTemplateColumns: "repeat(7,minmax(64px,1fr))", gap: "8px", overflowX: "auto", marginBottom: "16px" }}>{" "}
{(V.week || []).map((w: any, __i6: number) => (<Fragment key={__i6}>{" "}
{w.on ? (<><button onClick={w.pick} style={{ minHeight: "64px", borderRadius: "14px", border: "1px solid #D4FF3F", background: "#1A1D0E", color: "#FAFAF9", cursor: "pointer", fontFamily: "Inter,sans-serif", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "2px" }}><span style={{ fontSize: "12px", color: "#D4FF3F", fontWeight: "600" }}>{w.day}</span>
<span style={{ fontSize: "18px", fontWeight: "600" }}>{w.date}</span>
<span style={{ fontSize: "11px", color: "#A1A1AA" }}>{w.count}</span></button></>) : null}
{" "}
{w.off ? (<><button onClick={w.pick} style={{ minHeight: "64px", borderRadius: "14px", border: "1px solid #232328", background: "#0A0A0B", color: "#D4D4D8", cursor: "pointer", fontFamily: "Inter,sans-serif", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "2px" }}><span style={{ fontSize: "12px", color: "#8B8B93" }}>{w.day}</span>
<span style={{ fontSize: "18px", fontWeight: "600" }}>{w.date}</span>
<span style={{ fontSize: "11px", color: "#8B8B93" }}>{w.count}</span></button></>) : null}
{" "}</Fragment>))}
{" "}</div>
{" "}
<div style={{ display: "flex", flexDirection: "column" }}>{" "}
{(V.hours || []).map((h: any, __i7: number) => (<Fragment key={__i7}>{" "}
<div style={{ display: "grid", gridTemplateColumns: "64px minmax(0,1fr)", gap: "12px", borderTop: "1px solid #1A1A1E", minHeight: "52px", alignItems: "stretch" }}>{" "}
<span style={{ fontSize: "13px", color: "#8B8B93", paddingTop: "8px" }}>{h.label}</span>
{" "}
<div style={{ display: "flex", flexWrap: "wrap", gap: "8px", padding: "6px 0", alignItems: "center" }}>{" "}
{(h.events || []).map((e: any, __i8: number) => (<Fragment key={__i8}>{" "}
<div style={{ flex: "1 1 220px", minWidth: "0", background: "#1A1D0E", borderLeft: "3px solid #D4FF3F", borderRadius: "10px", padding: "8px 12px" }}>{" "}
<p style={{ margin: "0", fontSize: "14px", fontWeight: "600" }}>{e.time}{" · "}{e.title}</p>
{" "}
<p style={{ margin: "2px 0 0", fontSize: "13px", color: "#A1A1AA" }}>{e.who}</p>
{" "}</div>
{" "}</Fragment>))}
{" "}
{h.free ? (<><button style={{ minHeight: "36px", padding: "0 12px", borderRadius: "10px", border: "1px dashed #2A2A2F", background: "transparent", color: "#6B6B73", fontSize: "13px", cursor: "pointer", fontFamily: "Inter,sans-serif" }}>{"Free · + Add"}</button></>) : null}
{" "}</div>
{" "}</div>
{" "}</Fragment>))}
{" "}</div>
{" "}</div>
{" "}</>) : null}
{" "}</section>
{" "}
<section className="acc" style={{ background: "#121214", border: "1px solid #232328", borderRadius: "18px", overflow: "hidden" }}>{" "}
<button onClick={V.fDayToggle} aria-expanded={V.fDayAria} style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px", padding: "14px 16px", background: "transparent", border: "none", color: "#FAFAF9", cursor: "pointer", textAlign: "left", fontFamily: "Inter,sans-serif", minHeight: "56px" }}>{" "}
<span style={{ display: "flex", alignItems: "center", gap: "10px", minWidth: "0" }}><span style={{ display: "flex", flexDirection: "column", gap: "2px", minWidth: "0" }}><span style={{ fontSize: "17px", fontWeight: "600" }}>{V.todayTitle}</span>
<span style={{ fontSize: "13px", color: "#8B8B93", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{V.fDaySum}</span></span></span>
{" "}
<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#D4FF3F" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flex: "none", transform: V.fDayRot, transition: "transform .15s" }}><path d="M6 9l6 6 6-6" /></svg>
{" "}</button>
{" "}
{V.fDayOpen ? (<>{" "}
<div style={{ padding: "0 16px 16px" }}>{" "}
<div style={{ display: "flex", justifyContent: "flex-end", marginBottom: "8px" }}><a href="/app/bookings" style={{ fontSize: "14px", fontWeight: "600", textDecoration: "none" }}>{"See all"}</a></div>
{" "}
{V.noToday ? (<><p style={{ margin: "4px 0 8px", fontSize: "15px", color: "#A1A1AA" }}>{"Nothing booked in for today yet. Bookings ANSR makes appear here."}</p></>) : null}
{" "}
{V.hasToday ? (<>{" "}
<div style={{ overflowX: "auto" }}>{" "}
<div style={{ minWidth: "760px" }}>{" "}
<div style={{ display: "grid", gridTemplateColumns: V.gridCols, gap: "12px", padding: "8px 12px", fontSize: "12px", letterSpacing: ".06em", textTransform: "uppercase", color: "#8B8B93", borderBottom: "1px solid #232328" }}>{" "}
{(V.todayCols || []).map((h: any, __i9: number) => (<Fragment key={__i9}><span>{h}</span></Fragment>))}
{" "}</div>
{" "}
{(V.todayRows || []).map((r: any, __i10: number) => (<Fragment key={__i10}>{" "}
<div style={{ display: "grid", gridTemplateColumns: V.gridCols, gap: "12px", padding: "14px 12px", fontSize: "14px", lineHeight: "1.45", borderBottom: "1px solid #1A1A1E", alignItems: "center" }}>{" "}
{(r.cells || []).map((cell: any, __i11: number) => (<Fragment key={__i11}><span style={{ minWidth: "0", overflowWrap: "anywhere", whiteSpace: "pre-line" }}>{cell}</span></Fragment>))}
{" "}</div>
{" "}</Fragment>))}
{" "}</div>
{" "}</div>
{" "}</>) : null}
{" "}</div>
{" "}</>) : null}
{" "}</section>
{" "}
<section className="acc" style={{ background: "#121214", border: "1px solid #232328", borderRadius: "18px", overflow: "hidden" }}>{" "}
<button onClick={V.fCallsToggle} aria-expanded={V.fCallsAria} style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px", padding: "14px 16px", background: "transparent", border: "none", color: "#FAFAF9", cursor: "pointer", textAlign: "left", fontFamily: "Inter,sans-serif", minHeight: "56px" }}>{" "}
<span style={{ display: "flex", alignItems: "center", gap: "10px", minWidth: "0" }}><span style={{ display: "flex", flexDirection: "column", gap: "2px", minWidth: "0" }}><span style={{ fontSize: "17px", fontWeight: "600" }}>{"Call recordings"}</span>
<span style={{ fontSize: "13px", color: "#8B8B93", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{V.fCallsSum}</span></span></span>
{" "}
<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#D4FF3F" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flex: "none", transform: V.fCallsRot, transition: "transform .15s" }}><path d="M6 9l6 6 6-6" /></svg>
{" "}</button>
{" "}
{V.fCallsOpen ? (<>{" "}
<div style={{ padding: "0 16px 16px" }}>{" "}
<div style={{ display: "flex", justifyContent: "flex-end", marginBottom: "8px" }}><a href="/app/calls" style={{ fontSize: "14px", fontWeight: "600", textDecoration: "none" }}>{"All calls"}</a></div>
{" "}
<p style={{ fontSize: "13px", color: "#8B8B93", margin: "0 0 10px" }}>{"Every call is recorded. ANSR always asks the caller’s name, and their number is always captured: if it’s withheld, ANSR asks for it. Callers hear: “This call is recorded for quality and booking.”"}</p>
{" "}
{V.noCalls ? (<><p style={{ margin: "4px 0 8px", fontSize: "15px", color: "#A1A1AA" }}>{"No calls yet. Every call ANSR answers shows up here with a summary and recording."}</p></>) : null}
{" "}
{(V.calls || []).map((c: any, __i12: number) => (<Fragment key={__i12}>{" "}
<div style={{ borderTop: "1px solid #1F1F23", padding: "12px 0" }}>{" "}
<div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "14px" }}>{" "}
{c.playing ? (<>{" "}
<button onClick={c.play} aria-label={`Pause recording of call with ${c.who}`} style={{ flex: "none", width: "44px", height: "44px", borderRadius: "50%", border: "none", background: "#D4FF3F", color: "#0A0A0B", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}><svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1" />
<rect x="14" y="5" width="4" height="14" rx="1" /></svg></button>
{" "}</>) : null}
{" "}
{c.paused ? (<>{" "}
<button onClick={c.play} aria-label={`Play recording of call with ${c.who}`} style={{ flex: "none", width: "44px", height: "44px", borderRadius: "50%", border: "1px solid #3F3F46", background: "#1C1C20", color: "#D4FF3F", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}><svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z" /></svg></button>
{" "}</>) : null}
{" "}
<div style={{ flex: "1 1 220px", minWidth: "0" }}>{" "}
<p style={{ margin: "0", fontSize: "15px", fontWeight: "600" }}>{c.who}{" "}
<a href={c.tel} style={{ fontWeight: "500", fontSize: "14px", textDecoration: "none", marginLeft: "6px" }}>{c.phone}</a></p>
{" "}
<p style={{ margin: "3px 0 0", fontSize: "14px", color: "#A1A1AA" }}>{c.what}{" "}
<span style={{ color: "#6B6B73" }}>{"· "}{c.time}{" · "}{c.len}</span></p>
{" "}</div>
{" "}
{c.good ? (<><span style={{ flex: "none", fontSize: "12px", fontWeight: "600", borderRadius: "999px", padding: "5px 10px", background: "#D4FF3F", color: "#0A0A0B" }}>{c.pill}</span></>) : null}
{" "}
{c.hot ? (<><span style={{ flex: "none", fontSize: "12px", fontWeight: "600", borderRadius: "999px", padding: "5px 10px", background: "#FF8A3D", color: "#0A0A0B" }}>{c.pill}</span></>) : null}
{" "}
{c.plain ? (<><span style={{ flex: "none", fontSize: "12px", fontWeight: "600", borderRadius: "999px", padding: "4px 10px", border: "1px solid #3F3F46", color: "#D4D4D8" }}>{c.pill}</span></>) : null}
{" "}
<button onClick={c.toggle} aria-expanded={c.expanded} style={{ flex: "none", minHeight: "40px", padding: "0 14px", borderRadius: "999px", border: "1px solid #3F3F46", background: "transparent", color: "#FAFAF9", fontSize: "13px", fontWeight: "600", cursor: "pointer", fontFamily: "Inter,sans-serif" }}>{c.sumLabel}</button>
{" "}</div>
{" "}
{c.playing ? (<>{" "}
<div style={{ display: "flex", alignItems: "center", gap: "12px", margin: "12px 0 0 58px" }}>{" "}
<div style={{ display: "flex", alignItems: "center", gap: "3px", height: "20px" }} aria-hidden="true"><span className="eq" style={{ height: "20px" }} />
<span className="eq" style={{ height: "20px", animationDelay: ".15s" }} />
<span className="eq" style={{ height: "20px", animationDelay: ".3s" }} />
<span className="eq" style={{ height: "20px", animationDelay: ".45s" }} /></div>
{" "}
<div style={{ flex: "1", height: "6px", borderRadius: "6px", background: "#232328", overflow: "hidden" }}><div className="prog" style={{ height: "6px", background: "#D4FF3F", borderRadius: "6px" }} /></div>
{" "}
<span style={{ fontSize: "13px", color: "#A1A1AA" }}>{"Playing · "}{c.len}</span>
{" "}</div>
{" "}</>) : null}
{" "}
{c.open ? (<>{" "}
<div style={{ margin: "12px 0 0 58px", background: "#0A0A0B", border: "1px solid #232328", borderRadius: "14px", padding: "16px", display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))", gap: "12px 20px" }}>{" "}
{(c.summary || []).map((line: any, __i13: number) => (<Fragment key={__i13}>{" "}
<div><p style={{ margin: "0", fontSize: "12px", letterSpacing: ".06em", textTransform: "uppercase", color: "#8B8B93", fontWeight: "600" }}>{line.k}</p>
<p style={{ margin: "4px 0 0", fontSize: "15px", lineHeight: "1.5" }}>{line.v}</p></div>
{" "}</Fragment>))}
{" "}
<div style={{ gridColumn: "1/-1", display: "flex", gap: "16px", flexWrap: "wrap", paddingTop: "4px" }}>{" "}
<a href="/app/calls" style={{ fontSize: "14px", fontWeight: "600", textDecoration: "none" }}>{"Read full transcript"}</a>
{" "}
<a href="#" style={{ fontSize: "14px", fontWeight: "600", textDecoration: "none" }}>{"Download recording"}</a>
{" "}</div>
{" "}</div>
{" "}</>) : null}
{" "}</div>
{" "}</Fragment>))}
{" "}</div>
{" "}</>) : null}
{" "}</section>
{" "}
<section className="acc" style={{ background: "#121214", border: "1px solid #232328", borderRadius: "18px", overflow: "hidden" }}>{" "}
<button onClick={V.fStatsToggle} aria-expanded={V.fStatsAria} style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px", padding: "14px 16px", background: "transparent", border: "none", color: "#FAFAF9", cursor: "pointer", textAlign: "left", fontFamily: "Inter,sans-serif", minHeight: "56px" }}>{" "}
<span style={{ display: "flex", alignItems: "center", gap: "10px", minWidth: "0" }}><span style={{ display: "flex", flexDirection: "column", gap: "2px", minWidth: "0" }}><span style={{ fontSize: "17px", fontWeight: "600" }}>{"Statistics"}</span>
<span style={{ fontSize: "13px", color: "#8B8B93", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{V.fStatsSum}</span></span></span>
{" "}
<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#D4FF3F" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flex: "none", transform: V.fStatsRot, transition: "transform .15s" }}><path d="M6 9l6 6 6-6" /></svg>
{" "}</button>
{" "}
{V.fStatsOpen ? (<>{" "}
<div style={{ padding: "0 16px 16px" }}>{" "}
<div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(150px,1fr))", gap: "8px" }}>{" "}
{(V.kpis || []).map((k: any, __i14: number) => (<Fragment key={__i14}>{" "}
<div style={{ background: "#0A0A0B", border: "1px solid #232328", borderRadius: "14px", padding: "12px 14px" }}>{" "}
<p style={{ margin: "0", fontSize: "13px", color: "#A1A1AA" }}>{k.label}</p>
{" "}
<p style={{ margin: "4px 0 0", fontFamily: "'Space Grotesk',sans-serif", fontSize: "26px", fontWeight: "600", letterSpacing: "-.02em" }}>{k.value}</p>
{" "}
<p style={{ margin: "0", fontSize: "12px", color: "#8B8B93" }}>{k.sub}</p>
{" "}</div>
{" "}</Fragment>))}
{" "}</div>
{" "}
<div style={{ display: "flex", flexWrap: "wrap", gap: "12px", alignItems: "flex-start", marginTop: "12px" }}>{" "}
{V.hasAsked ? (<>{" "}
<section style={{ flex: "1 1 380px", minWidth: "0", background: "#121214", border: "1px solid #232328", borderRadius: "20px", padding: "20px 22px" }}>{" "}
<h2 style={{ fontSize: "18px", fontWeight: "600", margin: "0 0 4px" }}>{"Most asked this week"}</h2>
{" "}
<p style={{ fontSize: "14px", color: "#8B8B93", margin: "0 0 12px" }}>{"What your callers want to know."}</p>
{" "}
{(V.asked || []).map((a: any, __i15: number) => (<Fragment key={__i15}>{" "}
<div style={{ display: "flex", justifyContent: "space-between", gap: "12px", padding: "10px 0", borderBottom: "1px solid #1A1A1E", fontSize: "15px" }}>{" "}
<span>{"“"}{a.q}{"”"}</span>
<span style={{ flex: "none", color: "#D4FF3F", fontWeight: "600" }}>{a.n}</span>
{" "}</div>
{" "}</Fragment>))}
{" "}</section>
{" "}</>) : null}
{" "}
{V.hasGaps ? (<>{" "}
<section style={{ flex: "1 1 380px", minWidth: "0", background: "#121214", border: "1px solid #232328", borderRadius: "20px", padding: "20px 22px" }}>{" "}
<h2 style={{ fontSize: "18px", fontWeight: "600", margin: "0 0 4px" }}>{"Help ANSR answer more"}</h2>
{" "}
<p style={{ fontSize: "14px", color: "#8B8B93", margin: "0 0 12px" }}>{"Callers asked these and ANSR had no answer yet, so it took a message."}</p>
{" "}
{(V.gaps || []).map((g: any, __i16: number) => (<Fragment key={__i16}>{" "}
<div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", padding: "12px 0", borderBottom: "1px solid #1A1A1E" }}>{" "}
<span style={{ fontSize: "15px" }}>{"“"}{g}{"”"}</span>
{" "}
<a href="/app/setup" style={{ flex: "none", fontSize: "14px", fontWeight: "600", textDecoration: "none", border: "1px solid #D4FF3F", borderRadius: "999px", padding: "8px 14px" }}>{"Add answer"}</a>
{" "}</div>
{" "}</Fragment>))}
{" "}</section>
{" "}</>) : null}
{" "}</div>
{" "}
<section style={{ background: "#1A1D0E", border: "1px solid #3A4410", borderRadius: "16px", padding: "14px 16px", marginTop: "12px", display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "14px" }}>{" "}
<div style={{ display: "flex", alignItems: "center", gap: "14px" }}>{" "}
<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#D4FF3F" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2" /></svg>
{" "}
<div><p style={{ margin: "0", fontSize: "16px", fontWeight: "600" }}>{V.teaser}</p>
<p style={{ margin: "3px 0 0", fontSize: "14px", color: "#A1A1AA" }}>{"Charts and ideas from your calls this week"}</p></div>
{" "}</div>
{" "}
<button onClick={V.goStats} style={{ minHeight: "44px", padding: "0 18px", borderRadius: "999px", border: "none", background: "#D4FF3F", color: "#0A0A0B", fontWeight: "600", fontSize: "14px", cursor: "pointer", fontFamily: "Inter,sans-serif" }}>{"See your statistics"}</button>
{" "}</section>
{" "}</div>
{" "}</>) : null}
{" "}</section>
{" "}
<section className="acc" style={{ background: "#121214", border: "1px solid #232328", borderRadius: "18px", overflow: "hidden" }}>{" "}
<button onClick={V.fUseToggle} aria-expanded={V.fUseAria} style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px", padding: "14px 16px", background: "transparent", border: "none", color: "#FAFAF9", cursor: "pointer", textAlign: "left", fontFamily: "Inter,sans-serif", minHeight: "56px" }}>{" "}
<span style={{ display: "flex", alignItems: "center", gap: "10px", minWidth: "0" }}><span style={{ display: "flex", flexDirection: "column", gap: "2px", minWidth: "0" }}><span style={{ fontSize: "17px", fontWeight: "600" }}>{"Usage"}</span>
<span style={{ fontSize: "13px", color: "#8B8B93", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{V.fUseSum}</span></span></span>
{" "}
<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#D4FF3F" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flex: "none", transform: V.fUseRot, transition: "transform .15s" }}><path d="M6 9l6 6 6-6" /></svg>
{" "}</button>
{" "}
{V.fUseOpen ? (<>{" "}
<div style={{ padding: "0 16px 16px" }}>{" "}
<div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>{" "}
<div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "10px" }}>{" "}
<p style={{ margin: "0", fontSize: "14px", fontWeight: "600" }}>{V.uUsed}
<span style={{ color: "#8B8B93", fontWeight: "400" }}>{" / "}{V.uIncl}{" min this month"}</span></p>
{" "}
<button onClick={V.goUsage} style={{ background: "none", border: "none", padding: "0", minHeight: "28px", color: "#D4FF3F", fontSize: "13px", fontWeight: "600", cursor: "pointer", fontFamily: "Inter,sans-serif" }}>{"Usage →"}</button>
{" "}</div>
{" "}
<div role="progressbar" aria-label="Included minutes used" aria-valuemin="0" aria-valuemax="100" aria-valuenow={V.uPct} style={{ height: "6px", borderRadius: "999px", background: "#232328", overflow: "hidden" }}><div style={{ height: "100%", width: V.uW, background: V.uColor, borderRadius: "999px" }} /></div>
{" "}
<div style={{ display: "flex", flexWrap: "wrap", gap: "4px 14px", fontSize: "12px", color: "#8B8B93" }}>{" "}
{(V.uMini || []).map((x: any, __i17: number) => (<Fragment key={__i17}><span>{x.label}{" "}
<span style={{ color: x.color, fontWeight: "600" }}>{x.value}</span></span></Fragment>))}
{" "}</div>
{" "}</div>
{" "}</div>
{" "}</>) : null}
{" "}</section>
{" "}</div>
{" "}</>) : null}
{" "}
{V.isStarter ? (<>{" "}
<div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>{" "}
<div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "flex-end", gap: "16px" }}>{" "}
<div>{" "}
<p style={{ fontSize: "13px", letterSpacing: ".1em", textTransform: "uppercase", color: "#D4FF3F", fontWeight: "600", margin: "0 0 8px" }}>{V.tradeLabel}{" · Starter plan"}</p>
{" "}
<h1 style={{ fontFamily: "'Space Grotesk',sans-serif", fontSize: "40px", lineHeight: "1.05", letterSpacing: "-.03em", fontWeight: "600", margin: "0" }}>{"Every call is answered."}</h1>
{" "}</div>
{" "}
{V.showSample ? (<><span style={{ fontSize: "12px", color: "#8B8B93", border: "1px dashed #3F3F46", borderRadius: "999px", padding: "7px 12px" }}>{"Sample data"}</span></>) : null}
{" "}</div>
{" "}
<section style={{ background: "#17110C", border: "1px solid #FF8A3D", borderRadius: "20px", padding: "18px 22px" }}>{" "}
<p style={{ margin: "0", fontSize: "16px", fontWeight: "600" }}>{"Urgent calls are emailed to you straight away"}</p>
{" "}
<p style={{ margin: "6px 0 0", fontSize: "14px", color: "#A1A1AA" }}>{"Latest: "}{V.starterUrgent}</p>
{" "}</section>
{" "}
<section className="acc" style={{ background: "#121214", border: "1px solid #232328", borderRadius: "18px", overflow: "hidden" }}>{" "}
<button onClick={V.fCallsToggle} aria-expanded={V.fCallsAria} style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px", padding: "14px 16px", background: "transparent", border: "none", color: "#FAFAF9", cursor: "pointer", textAlign: "left", fontFamily: "Inter,sans-serif", minHeight: "56px" }}>{" "}
<span style={{ display: "flex", alignItems: "center", gap: "10px", minWidth: "0" }}><span style={{ display: "flex", flexDirection: "column", gap: "2px", minWidth: "0" }}><span style={{ fontSize: "17px", fontWeight: "600" }}>{"Today's calls"}</span>
<span style={{ fontSize: "13px", color: "#8B8B93", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{V.fCallsSum}</span></span></span>
{" "}
<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#D4FF3F" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flex: "none", transform: V.fCallsRot, transition: "transform .15s" }}><path d="M6 9l6 6 6-6" /></svg>
{" "}</button>
{" "}
{V.fCallsOpen ? (<>{" "}
<div style={{ padding: "0 16px 16px" }}>{" "}
<p style={{ margin: "0 0 6px", fontSize: "13px", color: "#8B8B93" }}>{"A summary of each one is in your email"}</p>
{" "}
{V.noCalls ? (<><p style={{ margin: "4px 0 8px", fontSize: "15px", color: "#A1A1AA" }}>{"No calls yet today."}</p></>) : null}
{" "}
{(V.calls || []).map((c: any, __i18: number) => (<Fragment key={__i18}>{" "}
<div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: "12px", padding: "12px 0", borderTop: "1px solid #1F1F23" }}>{" "}
<div style={{ minWidth: "0", flex: "1 1 240px" }}><p style={{ margin: "0", fontSize: "15px", fontWeight: "600" }}>{c.who}{" "}
<a href={c.tel} style={{ fontWeight: "500", fontSize: "14px", textDecoration: "none", marginLeft: "6px" }}>{c.phone}</a></p>
<p style={{ margin: "3px 0 0", fontSize: "14px", color: "#A1A1AA" }}>{c.what}{" "}
<span style={{ color: "#6B6B73" }}>{"· "}{c.time}</span></p></div>
{" "}
<span style={{ flex: "none", fontSize: "12px", fontWeight: "600", borderRadius: "999px", padding: "4px 10px", border: "1px solid #3F3F46", color: "#D4D4D8" }}>{c.pill}</span>
{" "}</div>
{" "}</Fragment>))}
{" "}</div>
{" "}</>) : null}
{" "}</section>
{" "}
<section style={{ background: "#121214", border: "1px solid #232328", borderRadius: "20px", padding: "20px 22px", display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "14px" }}>{" "}
<div><h2 style={{ fontSize: "18px", fontWeight: "600", margin: "0" }}>{"Your knowledge base"}</h2>
<p style={{ margin: "6px 0 0", fontSize: "14px", color: "#A1A1AA" }}>{"Business details, prices and answers to common questions. The more you add, the more ANSR can answer."}</p></div>
{" "}
<a href="/app/setup" style={{ display: "inline-flex", alignItems: "center", minHeight: "44px", padding: "0 18px", borderRadius: "999px", border: "1px solid #3F3F46", color: "#FAFAF9", fontWeight: "600", fontSize: "14px", textDecoration: "none" }}>{"Open knowledge base"}</a>
{" "}</section>
{" "}
<section style={{ background: "#1A1D0E", border: "1px solid #D4FF3F", borderRadius: "20px", padding: "22px" }}>{" "}
<p style={{ fontSize: "12px", letterSpacing: ".1em", textTransform: "uppercase", color: "#D4FF3F", fontWeight: "600", margin: "0 0 8px" }}>{"Pro · €149 a month incl. VAT"}</p>
{" "}
<h2 style={{ fontFamily: "'Space Grotesk',sans-serif", fontSize: "26px", fontWeight: "600", margin: "0 0 6px" }}>{V.upTitle}</h2>
{" "}
<p style={{ fontSize: "15px", color: "#D4D4D8", margin: "0 0 16px", lineHeight: "1.5" }}>{V.upText}</p>
{" "}
<div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))", gap: "8px 16px", marginBottom: "18px" }}>{" "}
{(V.proPerks || []).map((pp: any, __i19: number) => (<Fragment key={__i19}><p style={{ margin: "0", fontSize: "14px", display: "flex", gap: "8px" }}><span style={{ color: "#D4FF3F" }}>{"✓"}</span>
{pp}</p></Fragment>))}
{" "}</div>
{" "}
<button onClick={V.goPro} style={{ minHeight: "48px", padding: "0 22px", borderRadius: "999px", border: "none", background: "#D4FF3F", color: "#0A0A0B", fontWeight: "600", fontSize: "15px", cursor: "pointer", fontFamily: "Inter,sans-serif" }}>{"Upgrade to Pro"}</button>
{" "}</section>
{" "}
<section className="acc" style={{ background: "#121214", border: "1px solid #232328", borderRadius: "18px", overflow: "hidden" }}>{" "}
<button onClick={V.fUseToggle} aria-expanded={V.fUseAria} style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px", padding: "14px 16px", background: "transparent", border: "none", color: "#FAFAF9", cursor: "pointer", textAlign: "left", fontFamily: "Inter,sans-serif", minHeight: "56px" }}>{" "}
<span style={{ display: "flex", alignItems: "center", gap: "10px", minWidth: "0" }}><span style={{ display: "flex", flexDirection: "column", gap: "2px", minWidth: "0" }}><span style={{ fontSize: "17px", fontWeight: "600" }}>{"Usage"}</span>
<span style={{ fontSize: "13px", color: "#8B8B93", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{V.fUseSum}</span></span></span>
{" "}
<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#D4FF3F" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flex: "none", transform: V.fUseRot, transition: "transform .15s" }}><path d="M6 9l6 6 6-6" /></svg>
{" "}</button>
{" "}
{V.fUseOpen ? (<>{" "}
<div style={{ padding: "0 16px 16px" }}>{" "}
<div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>{" "}
<div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "10px" }}>{" "}
<p style={{ margin: "0", fontSize: "14px", fontWeight: "600" }}>{V.uUsed}
<span style={{ color: "#8B8B93", fontWeight: "400" }}>{" / "}{V.uIncl}{" min this month"}</span></p>
{" "}
<button onClick={V.goUsage} style={{ background: "none", border: "none", padding: "0", minHeight: "28px", color: "#D4FF3F", fontSize: "13px", fontWeight: "600", cursor: "pointer", fontFamily: "Inter,sans-serif" }}>{"Usage →"}</button>
{" "}</div>
{" "}
<div role="progressbar" aria-label="Included minutes used" aria-valuemin="0" aria-valuemax="100" aria-valuenow={V.uPct} style={{ height: "6px", borderRadius: "999px", background: "#232328", overflow: "hidden" }}><div style={{ height: "100%", width: V.uW, background: V.uColor, borderRadius: "999px" }} /></div>
{" "}
<div style={{ display: "flex", flexWrap: "wrap", gap: "4px 14px", fontSize: "12px", color: "#8B8B93" }}>{" "}
{(V.uMini || []).map((x: any, __i20: number) => (<Fragment key={__i20}><span>{x.label}{" "}
<span style={{ color: x.color, fontWeight: "600" }}>{x.value}</span></span></Fragment>))}
{" "}</div>
{" "}</div>
{" "}</div>
{" "}</>) : null}
{" "}</section>
{" "}</div>
{" "}</>) : null}
{" "}</div>
{" "}</>) : null}
{" "}
{V.vUsage ? (<>{" "}
<div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>{" "}
<div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: "10px" }}>{" "}
<h1 style={{ fontFamily: "'Space Grotesk',sans-serif", fontSize: "24px", letterSpacing: "-.02em", fontWeight: "600", margin: "0" }}>{"Usage"}</h1>
{" "}
<a href="/app/billing" style={{ fontSize: "13px", color: "#D4FF3F", textDecoration: "none", fontWeight: "600" }}>{"Plan and invoices →"}</a>
{" "}</div>
{" "}
<section aria-label="Minutes and prepaid credit" style={{ background: "#121214", border: "1px solid #232328", borderRadius: "16px", padding: "14px 16px", display: "flex", flexDirection: "column", gap: "12px" }}>{" "}
<div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "flex-end", gap: "10px" }}>{" "}
<div><h2 style={{ fontSize: "15px", fontWeight: "600", margin: "0" }}>{"Minutes this month"}</h2>
<p style={{ margin: "2px 0 0", fontSize: "12px", color: "#8B8B93" }}>{V.uPlanNote}</p></div>
{" "}
<p style={{ margin: "0", fontFamily: "'Space Grotesk',sans-serif", fontSize: "20px", fontWeight: "600", letterSpacing: "-.02em" }}>{V.uUsed}
<span style={{ fontFamily: "Inter,sans-serif", fontSize: "14px", color: "#8B8B93", fontWeight: "400" }}>{" of "}{V.uIncl}{" included"}</span></p>
{" "}</div>
{" "}
<div role="progressbar" aria-label="Included minutes used" aria-valuemin="0" aria-valuemax="100" aria-valuenow={V.uPct} style={{ height: "6px", borderRadius: "999px", background: "#232328", overflow: "hidden" }}><div style={{ height: "100%", width: V.uW, background: V.uColor, borderRadius: "999px" }} /></div>
{" "}
<div style={{ display: "grid", gridTemplateColumns: "repeat(3,minmax(0,1fr))", gap: "8px" }}>{" "}
{(V.uStats || []).map((x: any, __i21: number) => (<Fragment key={__i21}>{" "}
<div style={{ background: "#0A0A0B", border: "1px solid #232328", borderRadius: "12px", padding: "8px 10px" }}><p style={{ margin: "0", fontSize: "11px", color: "#8B8B93" }}>{x.label}</p>
<p style={{ margin: "2px 0 0", fontSize: "16px", fontWeight: "600", color: x.color }}>{x.value}</p>
<p style={{ margin: "2px 0 0", fontSize: "11px", color: "#8B8B93" }}>{x.sub}</p></div>
{" "}</Fragment>))}
{" "}</div>
{" "}
{V.hasOut ? (<>{" "}
<div style={{ borderTop: "1px solid #1F1F23", paddingTop: "12px", display: "flex", flexDirection: "column", gap: "8px" }}>{" "}
<div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "flex-end", gap: "10px" }}>{" "}
<div><h2 style={{ fontSize: "15px", fontWeight: "600", margin: "0" }}>{"Reminder calls this month"}</h2>
<p style={{ margin: "2px 0 0", fontSize: "12px", color: "#8B8B93" }}>{V.oNote}</p></div>
{" "}
<p style={{ margin: "0", fontFamily: "'Space Grotesk',sans-serif", fontSize: "20px", fontWeight: "600", letterSpacing: "-.02em" }}>{V.oUsed}
<span style={{ fontFamily: "Inter,sans-serif", fontSize: "14px", color: "#8B8B93", fontWeight: "400" }}>{" of "}{V.oIncl}{" included"}</span></p>
{" "}</div>
{" "}
<div role="progressbar" aria-label="Included reminder minutes used" aria-valuemin="0" aria-valuemax="100" aria-valuenow={V.oPct} style={{ height: "6px", borderRadius: "999px", background: "#232328", overflow: "hidden" }}><div style={{ height: "100%", width: V.oW, background: V.oColor, borderRadius: "999px" }} /></div>
{" "}</div>
{" "}</>) : null}
{" "}
<div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(150px,1fr))", gap: "8px" }}>{" "}
{(V.uRates || []).map((x: any, __i22: number) => (<Fragment key={__i22}>{" "}
<div style={{ background: "#0A0A0B", border: "1px solid #232328", borderRadius: "12px", padding: "8px 10px" }}><p style={{ margin: "0", fontSize: "11px", color: "#8B8B93" }}>{x.label}</p>
<p style={{ margin: "2px 0 0", fontSize: "16px", fontWeight: "600", color: "#FAFAF9" }}>{x.value}</p>
<p style={{ margin: "2px 0 0", fontSize: "11px", color: "#8B8B93" }}>{x.sub}</p></div>
{" "}</Fragment>))}
{" "}</div>
{" "}
<div style={{ borderTop: "1px solid #1F1F23", paddingTop: "12px", display: "flex", flexDirection: "column", gap: "10px" }}>{" "}
<div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: "12px" }}>{" "}
<div style={{ minWidth: "0", flex: "1 1 260px" }}><p style={{ margin: "0", fontSize: "15px", fontWeight: "600" }}>{"Top up prepaid credit"}</p>
<p style={{ margin: "3px 0 0", fontSize: "13px", color: "#8B8B93" }}>{"Paid by card straight away through Stripe. Credit never expires."}</p></div>
{" "}
<div role="group" aria-label="Top up now" style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>{" "}
{(V.buyOpts || []).map((b: any, __i23: number) => (<Fragment key={__i23}><button onClick={b.buy} style={{ minHeight: "36px", padding: "0 12px", borderRadius: "999px", border: "1px solid #3F3F46", background: "transparent", color: "#FAFAF9", fontSize: "14px", fontWeight: "600", cursor: "pointer", fontFamily: "Inter,sans-serif" }}>{b.label}</button></Fragment>))}
{" "}</div>
{" "}</div>
{" "}
{V.justPaid ? (<><p role="status" style={{ margin: "0", fontSize: "14px", color: "#D4FF3F", fontWeight: "600" }}>{V.paidNote}</p></>) : null}
{" "}
<div style={{ display: "flex", alignItems: "center", gap: "12px", background: "#0A0A0B", border: "1px solid #232328", borderRadius: "12px", padding: "10px 12px" }}>{" "}
{V.autoOn ? (<><button role="switch" aria-checked="true" aria-label="Auto top-up: on" onClick={V.toggleAuto} style={{ flex: "none", width: "48px", height: "28px", borderRadius: "999px", border: "none", background: "#D4FF3F", padding: "3px", cursor: "pointer", display: "flex", justifyContent: "flex-end" }}><span style={{ width: "22px", height: "22px", borderRadius: "50%", background: "#0A0A0B" }} /></button></>) : null}
{" "}
{V.autoOff ? (<><button role="switch" aria-checked="false" aria-label="Auto top-up: off" onClick={V.toggleAuto} style={{ flex: "none", width: "48px", height: "28px", borderRadius: "999px", border: "1px solid #3F3F46", background: "#1C1C20", padding: "3px", cursor: "pointer", display: "flex", justifyContent: "flex-start", boxSizing: "border-box" }}><span style={{ width: "20px", height: "20px", borderRadius: "50%", background: "#71717A" }} /></button></>) : null}
{" "}
<div style={{ minWidth: "0", flex: "1 1 0" }}><p style={{ margin: "0", fontSize: "15px", fontWeight: "600" }}>{"Auto top-up"}</p>
<p style={{ margin: "3px 0 0", fontSize: "13px", color: "#A1A1AA", lineHeight: "1.5" }}>{V.autoNote}</p></div>
{" "}</div>
{" "}
{V.autoOn ? (<>{" "}
<div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))", gap: "10px" }}>{" "}
<div><p style={{ margin: "0 0 8px", fontSize: "12px", letterSpacing: ".06em", textTransform: "uppercase", color: "#8B8B93", fontWeight: "600" }}>{"Amount each time"}</p>
<div role="group" aria-label="Auto top-up amount" style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>{" "}
{(V.packOpts || []).map((o: any, __i24: number) => (<Fragment key={__i24}>{" "}
{o.on ? (<><button aria-pressed="true" onClick={o.pick} style={{ minHeight: "34px", padding: "0 12px", borderRadius: "999px", border: "1px solid #D4FF3F", background: "#D4FF3F", color: "#0A0A0B", fontSize: "13px", fontWeight: "600", cursor: "pointer", fontFamily: "Inter,sans-serif" }}>{o.label}</button></>) : null}
{" "}
{o.off ? (<><button aria-pressed="false" onClick={o.pick} style={{ minHeight: "34px", padding: "0 12px", borderRadius: "999px", border: "1px solid #2A2A2F", background: "transparent", color: "#A1A1AA", fontSize: "13px", cursor: "pointer", fontFamily: "Inter,sans-serif" }}>{o.label}</button></>) : null}
{" "}</Fragment>))}
{" "}</div></div>
{" "}
<div><p style={{ margin: "0 0 8px", fontSize: "12px", letterSpacing: ".06em", textTransform: "uppercase", color: "#8B8B93", fontWeight: "600" }}>{"Most auto top-up a month"}</p>
<div role="group" aria-label="Monthly auto top-up limit" style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>{" "}
{(V.limitOpts || []).map((o: any, __i25: number) => (<Fragment key={__i25}>{" "}
{o.on ? (<><button aria-pressed="true" onClick={o.pick} style={{ minHeight: "34px", padding: "0 12px", borderRadius: "999px", border: "1px solid #D4FF3F", background: "#D4FF3F", color: "#0A0A0B", fontSize: "13px", fontWeight: "600", cursor: "pointer", fontFamily: "Inter,sans-serif" }}>{o.label}</button></>) : null}
{" "}
{o.off ? (<><button aria-pressed="false" onClick={o.pick} style={{ minHeight: "34px", padding: "0 12px", borderRadius: "999px", border: "1px solid #2A2A2F", background: "transparent", color: "#A1A1AA", fontSize: "13px", cursor: "pointer", fontFamily: "Inter,sans-serif" }}>{o.label}</button></>) : null}
{" "}</Fragment>))}
{" "}</div></div>
{" "}</div>
{" "}</>) : null}
{" "}
<p role="status" style={{ margin: "0", fontSize: "13px", lineHeight: "1.4", color: V.runColor, fontWeight: "600" }}>{V.runNote}</p>
{" "}</div>
{" "}
<div role="note" style={{ background: "#2A1608", border: "1px solid #7A3A12", borderRadius: "14px", padding: "12px 14px" }}>{" "}
<p style={{ margin: "0", fontSize: "14px", lineHeight: "1.5", color: "#FFB27A", fontWeight: "600" }}>{"If your credit runs out, ANSR is completely suspended (not taking messages), and after 72 hours you lose access to your number."}</p>
{" "}
<p style={{ margin: "4px 0 0", fontSize: "13px", lineHeight: "1.5", color: "#FAFAF9" }}>{"We highly recommend switching on auto top-up to avoid any unnecessary problems. Extra minutes come from prepaid credit, so there are no surprise bills."}</p>
{" "}</div>
{" "}
{V.uUpgrade ? (<>{" "}
<div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: "12px", background: "#1A1D0E", border: "1px solid #3A4410", borderRadius: "14px", padding: "14px 16px" }}>{" "}
<p style={{ margin: "0", fontSize: "14px", lineHeight: "1.5", flex: "1 1 260px" }}>{V.uUpText}</p>
{" "}
<button onClick={V.goPro} style={{ minHeight: "44px", padding: "0 18px", borderRadius: "999px", border: "none", background: "#D4FF3F", color: "#0A0A0B", fontWeight: "600", fontSize: "14px", cursor: "pointer", fontFamily: "Inter,sans-serif" }}>{"Switch to Pro"}</button>
{" "}</div>
{" "}</>) : null}
{" "}</section>
{" "}</div>
{" "}</>) : null}
{" "}
{V.vStats ? (<>{" "}
<div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>{" "}
{V.isPro ? (<>{" "}
<div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>{" "}
<div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "flex-end", gap: "16px" }}>{" "}
<div>{" "}
<p style={{ fontSize: "13px", letterSpacing: ".1em", textTransform: "uppercase", color: "#D4FF3F", fontWeight: "600", margin: "0 0 8px" }}>{V.tradeLabel}{" statistics"}</p>
{" "}
<h1 style={{ fontFamily: "'Space Grotesk',sans-serif", fontSize: "40px", lineHeight: "1.05", letterSpacing: "-.03em", fontWeight: "600", margin: "0" }}>{"What your calls are telling you."}</h1>
{" "}</div>
{" "}
<div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "8px" }}>{" "}
<span style={{ fontSize: "12px", color: "#8B8B93", border: "1px dashed #3F3F46", borderRadius: "999px", padding: "7px 12px" }}>{V.statsSample}</span>
{" "}
{V.exToggle ? (<><button onClick={V.toggleEx} aria-pressed={V.exPressed} style={{ minHeight: "34px", padding: "0 14px", borderRadius: "999px", border: "1px solid #D4FF3F", background: V.exBg, color: V.exFg, fontSize: "13px", fontWeight: "600", cursor: "pointer", fontFamily: "Inter,sans-serif" }}>{V.exLabel}</button></>) : null}
{" "}</div>
{" "}</div>
{" "}
<div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(200px,1fr))", gap: "14px" }}>{" "}
{(V.statKpis || []).map((k: any, __i26: number) => (<Fragment key={__i26}>{" "}
<div style={{ background: "#121214", border: "1px solid #232328", borderRadius: "18px", padding: "18px 20px" }}>{" "}
<p style={{ margin: "0", fontSize: "14px", color: "#A1A1AA" }}>{k.label}</p>
{" "}
<p style={{ margin: "8px 0 2px", fontFamily: "'Space Grotesk',sans-serif", fontSize: "30px", fontWeight: "600", color: k.color }}>{k.value}</p>
{" "}
<p style={{ margin: "0", fontSize: "13px", color: "#8B8B93" }}>{k.sub}</p>
{" "}</div>
{" "}</Fragment>))}
{" "}</div>
{" "}
<div style={{ display: "flex", flexWrap: "wrap", gap: "20px" }}>{" "}
<section style={{ flex: "1 1 420px", minWidth: "0", background: "#121214", border: "1px solid #232328", borderRadius: "20px", padding: "20px 22px" }}>{" "}
<h2 style={{ fontSize: "18px", fontWeight: "600", margin: "0" }}>{"Calls this week"}</h2>
{" "}
<p style={{ fontSize: "13px", color: "#8B8B93", margin: "4px 0 16px" }}>{V.weekNote}</p>
{" "}
<div style={{ display: "flex", alignItems: "flex-end", gap: "10px", height: "180px" }} role="img" aria-label={V.weekNote}>{" "}
{(V.weekBars || []).map((b: any, __i27: number) => (<Fragment key={__i27}>{" "}
<div style={{ flex: "1", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "flex-end", gap: "6px", height: "180px" }}>{" "}
<span style={{ fontSize: "12px", color: "#D4D4D8" }}>{b.n}</span>
{" "}
<div style={{ width: "100%", maxWidth: "44px", borderRadius: "8px 8px 2px 2px", background: b.color, height: b.h }} />
{" "}
<span style={{ fontSize: "12px", color: "#8B8B93" }}>{b.label}</span>
{" "}</div>
{" "}</Fragment>))}
{" "}</div>
{" "}</section>
{" "}
<section style={{ flex: "1 1 420px", minWidth: "0", background: "#121214", border: "1px solid #232328", borderRadius: "20px", padding: "20px 22px" }}>{" "}
<h2 style={{ fontSize: "18px", fontWeight: "600", margin: "0" }}>{"Last 8 weeks"}</h2>
{" "}
<p style={{ fontSize: "13px", color: "#8B8B93", margin: "4px 0 16px" }}>{V.trendNote}</p>
{" "}
<div style={{ display: "flex", alignItems: "flex-end", gap: "10px", height: "180px" }} role="img" aria-label={V.trendNote}>{" "}
{(V.trendBars || []).map((b: any, __i28: number) => (<Fragment key={__i28}>{" "}
<div style={{ flex: "1", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "flex-end", gap: "6px", height: "180px" }}>{" "}
<span style={{ fontSize: "12px", color: "#D4D4D8" }}>{b.n}</span>
{" "}
<div style={{ width: "100%", maxWidth: "44px", borderRadius: "8px 8px 2px 2px", background: b.color, height: b.h }} />
{" "}
<span style={{ fontSize: "12px", color: "#8B8B93" }}>{b.label}</span>
{" "}</div>
{" "}</Fragment>))}
{" "}</div>
{" "}</section>
{" "}</div>
{" "}
<div style={{ display: "flex", flexWrap: "wrap", gap: "20px" }}>{" "}
<section style={{ flex: "1 1 420px", minWidth: "0", background: "#121214", border: "1px solid #232328", borderRadius: "20px", padding: "20px 22px" }}>{" "}
<h2 style={{ fontSize: "18px", fontWeight: "600", margin: "0" }}>{V.xTitle}</h2>
{" "}
<p style={{ fontSize: "13px", color: "#8B8B93", margin: "4px 0 16px" }}>{V.xSub}</p>
{" "}
<div style={{ display: "flex", alignItems: "flex-end", gap: "12px", height: "190px" }} role="img" aria-label={V.xTitle}>{" "}
{(V.xBars || []).map((b: any, __i29: number) => (<Fragment key={__i29}>{" "}
<div style={{ flex: "1", minWidth: "0", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "flex-end", gap: "6px", height: "190px" }}>{" "}
<span style={{ fontSize: "12px", color: "#D4D4D8" }}>{b.n}</span>
{" "}
<div style={{ width: "100%", maxWidth: "56px", borderRadius: "8px 8px 2px 2px", background: b.color, height: b.h }} />
{" "}
<span style={{ fontSize: "12px", color: "#8B8B93", textAlign: "center", lineHeight: "1.2", minHeight: "30px" }}>{b.label}</span>
{" "}</div>
{" "}</Fragment>))}
{" "}</div>
{" "}</section>
{" "}
<section style={{ flex: "1 1 420px", minWidth: "0", background: "#121214", border: "1px solid #232328", borderRadius: "20px", padding: "20px 22px" }}>{" "}
<h2 style={{ fontSize: "18px", fontWeight: "600", margin: "0" }}>{"How your calls turned out"}</h2>
{" "}
<p style={{ fontSize: "13px", color: "#8B8B93", margin: "4px 0 16px" }}>{"Every call this week, by what ANSR did"}</p>
{" "}
{(V.outcomes || []).map((o: any, __i30: number) => (<Fragment key={__i30}>{" "}
<div style={{ display: "grid", gridTemplateColumns: "170px minmax(0,1fr) 50px", gap: "12px", alignItems: "center", marginBottom: "12px" }}>{" "}
<span style={{ fontSize: "14px" }}>{o.name}</span>
{" "}
<div style={{ height: "14px", borderRadius: "8px", background: "#1C1C20", overflow: "hidden" }}><div style={{ height: "14px", borderRadius: "8px", background: o.color, width: o.w }} /></div>
{" "}
<span style={{ fontSize: "14px", color: "#A1A1AA", textAlign: "right" }}>{o.pct}</span>
{" "}</div>
{" "}</Fragment>))}
{" "}</section>
{" "}</div>
{" "}
<div style={{ display: "flex", flexWrap: "wrap", gap: "20px" }}>{" "}
<section style={{ flex: "1 1 300px", minWidth: "0", background: "#121214", border: "1px solid #232328", borderRadius: "20px", padding: "20px 22px" }}>{" "}
<h2 style={{ fontSize: "18px", fontWeight: "600", margin: "0" }}>{"New and repeat callers"}</h2>
{" "}
<p style={{ fontSize: "13px", color: "#8B8B93", margin: "4px 0 18px" }}>{V.nrNote}</p>
{" "}
<div style={{ display: "flex", height: "22px", borderRadius: "11px", overflow: "hidden" }} role="img" aria-label={V.nrNote}>{" "}
<div style={{ background: "#D4FF3F", width: V.newW }} />
<div style={{ background: "#52525B", width: V.repW }} />
{" "}</div>
{" "}
<div style={{ display: "flex", justifyContent: "space-between", marginTop: "12px", fontSize: "14px" }}>{" "}
<span style={{ display: "flex", alignItems: "center", gap: "8px" }}><span style={{ width: "10px", height: "10px", borderRadius: "3px", background: "#D4FF3F" }} />
{"New "}{V.newW}</span>
{" "}
<span style={{ display: "flex", alignItems: "center", gap: "8px" }}><span style={{ width: "10px", height: "10px", borderRadius: "3px", background: "#52525B" }} />
{"Repeat "}{V.repW}</span>
{" "}</div>
{" "}</section>
{" "}
<section style={{ flex: "1 1 300px", minWidth: "0", background: "#121214", border: "1px solid #232328", borderRadius: "20px", padding: "20px 22px" }}>{" "}
<h2 style={{ fontSize: "18px", fontWeight: "600", margin: "0" }}>{"Where callers ring from"}</h2>
{" "}
<p style={{ fontSize: "13px", color: "#8B8B93", margin: "4px 0 16px" }}>{"Distance from your business"}</p>
{" "}
{(V.dist || []).map((d: any, __i31: number) => (<Fragment key={__i31}>{" "}
<div style={{ display: "grid", gridTemplateColumns: "96px minmax(0,1fr) 44px", gap: "10px", alignItems: "center", marginBottom: "10px" }}>{" "}
<span style={{ fontSize: "14px" }}>{d.name}</span>
{" "}
<div style={{ height: "12px", borderRadius: "8px", background: "#1C1C20", overflow: "hidden" }}><div style={{ height: "12px", borderRadius: "8px", background: d.color, width: d.w }} /></div>
{" "}
<span style={{ fontSize: "14px", color: "#A1A1AA", textAlign: "right" }}>{d.pct}</span>
{" "}</div>
{" "}</Fragment>))}
{" "}</section>
{" "}
<section style={{ flex: "1 1 300px", minWidth: "0", background: "#121214", border: "1px solid #232328", borderRadius: "20px", padding: "20px 22px" }}>{" "}
<h2 style={{ fontSize: "18px", fontWeight: "600", margin: "0" }}>{"Why some callers didn't book"}</h2>
{" "}
<p style={{ fontSize: "13px", color: "#8B8B93", margin: "4px 0 16px" }}>{V.whyNote}</p>
{" "}
{(V.why || []).map((w: any, __i32: number) => (<Fragment key={__i32}>{" "}
<div style={{ marginBottom: "12px" }}>{" "}
<div style={{ display: "flex", justifyContent: "space-between", gap: "10px", fontSize: "14px", marginBottom: "4px" }}><span>{w.name}</span>
<span style={{ color: "#A1A1AA", flex: "none" }}>{w.n}</span></div>
{" "}
<div style={{ height: "10px", borderRadius: "8px", background: "#1C1C20", overflow: "hidden" }}><div style={{ height: "10px", borderRadius: "8px", background: "#FF8A3D", width: w.w }} /></div>
{" "}</div>
{" "}</Fragment>))}
{" "}</section>
{" "}</div>
{" "}
<section style={{ background: "#121214", border: "1px solid #D4FF3F", borderRadius: "20px", padding: "22px" }}>{" "}
<div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "flex-end", gap: "12px", marginBottom: "16px" }}>{" "}
<div>{" "}
<h2 style={{ fontFamily: "'Space Grotesk',sans-serif", fontSize: "28px", fontWeight: "600", letterSpacing: "-.02em", margin: "0" }}>{"Grow your business"}</h2>
{" "}
<p style={{ fontSize: "14px", color: "#A1A1AA", margin: "6px 0 0" }}>{"Learned from your calls this week. Only you can see this."}</p>
{" "}</div>
{" "}
<span style={{ fontSize: "13px", color: "#D4FF3F" }}>{"Updated after every call"}</span>
{" "}</div>
{" "}
<div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(200px,1fr))", gap: "12px", marginBottom: "16px" }}>{" "}
{(V.growKpis || []).map((g: any, __i33: number) => (<Fragment key={__i33}>{" "}
<div style={{ background: "#0A0A0B", border: "1px solid #232328", borderRadius: "16px", padding: "16px 18px" }}>{" "}
<p style={{ margin: "0", fontSize: "13px", color: "#A1A1AA" }}>{g.label}</p>
{" "}
<p style={{ margin: "8px 0 2px", fontFamily: "'Space Grotesk',sans-serif", fontSize: "30px", fontWeight: "600", color: g.color }}>{g.value}</p>
{" "}
<p style={{ margin: "0", fontSize: "13px", color: "#8B8B93" }}>{g.sub}</p>
{" "}</div>
{" "}</Fragment>))}
{" "}</div>
{" "}
<div style={{ display: "flex", flexWrap: "wrap", gap: "12px", marginBottom: "16px" }}>{" "}
<div style={{ flex: "1 1 380px", minWidth: "0", background: "#0A0A0B", border: "1px solid #232328", borderRadius: "16px", padding: "16px 18px" }}>{" "}
<p style={{ margin: "0", fontSize: "15px", fontWeight: "600" }}>{"When your phone rings"}</p>
{" "}
<p style={{ margin: "4px 0 14px", fontSize: "13px", color: "#8B8B93" }}>{V.peakNote}</p>
{" "}
<div style={{ display: "flex", alignItems: "flex-end", gap: "6px", height: "130px" }} role="img" aria-label={V.peakNote}>{" "}
{(V.bars || []).map((b: any, __i34: number) => (<Fragment key={__i34}>{" "}
<div style={{ flex: "1", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "flex-end", gap: "6px", height: "130px" }}>{" "}
<div style={{ width: "100%", maxWidth: "28px", borderRadius: "6px 6px 2px 2px", background: b.color, height: b.h }} />
{" "}
<span style={{ fontSize: "11px", color: "#8B8B93" }}>{b.label}</span>
{" "}</div>
{" "}</Fragment>))}
{" "}</div>
{" "}</div>
{" "}
<div style={{ flex: "1 1 320px", minWidth: "0", background: "#0A0A0B", border: "1px solid #232328", borderRadius: "16px", padding: "16px 18px" }}>{" "}
<p style={{ margin: "0", fontSize: "15px", fontWeight: "600" }}>{"Most in demand"}</p>
{" "}
<p style={{ margin: "4px 0 14px", fontSize: "13px", color: "#8B8B93" }}>{"What callers asked for this week"}</p>
{" "}
{(V.demand || []).map((d: any, __i35: number) => (<Fragment key={__i35}>{" "}
<div style={{ marginBottom: "10px" }}>{" "}
<div style={{ display: "flex", justifyContent: "space-between", fontSize: "14px", marginBottom: "4px" }}><span>{d.name}</span>
<span style={{ color: "#A1A1AA" }}>{d.n}{" calls"}</span></div>
{" "}
<div style={{ height: "8px", borderRadius: "8px", background: "#1C1C20", overflow: "hidden" }}><div style={{ height: "8px", borderRadius: "8px", background: "#D4FF3F", width: d.w }} /></div>
{" "}</div>
{" "}</Fragment>))}
{" "}</div>
{" "}</div>
{" "}
<p style={{ margin: "0 0 10px", fontSize: "15px", fontWeight: "600" }}>{"Ideas to grow"}</p>
{" "}
<div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(260px,1fr))", gap: "12px" }}>{" "}
{(V.tips || []).map((tp: any, __i36: number) => (<Fragment key={__i36}>{" "}
<div style={{ background: "#1A1D0E", border: "1px solid #3A4410", borderRadius: "16px", padding: "16px 18px" }}>{" "}
<p style={{ margin: "0", fontSize: "15px", fontWeight: "600", lineHeight: "1.4" }}>{tp.stat}</p>
{" "}
<p style={{ margin: "8px 0 0", fontSize: "14px", color: "#D4D4D8", lineHeight: "1.5" }}>{tp.idea}</p>
{" "}</div>
{" "}</Fragment>))}
{" "}</div>
{" "}</section>
{" "}</div>
{" "}</>) : null}
{" "}
{V.isStarter ? (<>{" "}
<div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>{" "}
<div>{" "}
<p style={{ fontSize: "13px", letterSpacing: ".1em", textTransform: "uppercase", color: "#D4FF3F", fontWeight: "600", margin: "0 0 8px" }}>{V.tradeLabel}{" statistics"}</p>
{" "}
<h1 style={{ fontFamily: "'Space Grotesk',sans-serif", fontSize: "40px", lineHeight: "1.05", letterSpacing: "-.03em", fontWeight: "600", margin: "0" }}>{"Statistics come with Pro."}</h1>
{" "}</div>
{" "}
<section style={{ background: "#1A1D0E", border: "1px solid #D4FF3F", borderRadius: "20px", padding: "22px" }}>{" "}
<p style={{ fontSize: "12px", letterSpacing: ".1em", textTransform: "uppercase", color: "#D4FF3F", fontWeight: "600", margin: "0 0 8px" }}>{"Pro · €149 a month incl. VAT"}</p>
{" "}
<h2 style={{ fontFamily: "'Space Grotesk',sans-serif", fontSize: "26px", fontWeight: "600", margin: "0 0 6px" }}>{V.upTitle}</h2>
{" "}
<p style={{ fontSize: "15px", color: "#D4D4D8", margin: "0 0 16px", lineHeight: "1.5" }}>{V.upText}</p>
{" "}
<div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))", gap: "8px 16px", marginBottom: "18px" }}>{" "}
{(V.proPerks || []).map((pp: any, __i37: number) => (<Fragment key={__i37}><p style={{ margin: "0", fontSize: "14px", display: "flex", gap: "8px" }}><span style={{ color: "#D4FF3F" }}>{"✓"}</span>
{pp}</p></Fragment>))}
{" "}</div>
{" "}
<button onClick={V.goPro} style={{ minHeight: "48px", padding: "0 22px", borderRadius: "999px", border: "none", background: "#D4FF3F", color: "#0A0A0B", fontWeight: "600", fontSize: "15px", cursor: "pointer", fontFamily: "Inter,sans-serif" }}>{"Upgrade to Pro"}</button>
{" "}</section>
{" "}</div>
{" "}</>) : null}
{" "}</div>
{" "}</>) : null}
{" "}</main>
{" "}</div>
{" "}
    </>
  );
}
