// @ts-nocheck
// Generated from design/Admin.html by design/convert.mjs. Edit the design template, not this file.
import { Fragment } from "react";
import { useDC } from "@/lib/dc";
import { Logic } from "./Admin.logic";

const CSS = "\nbody{margin:0;background:#0A0A0B}\na{color:#D4FF3F}a:hover{color:#E6FF85}\nbutton:focus-visible,a:focus-visible,select:focus{outline:2px solid #D4FF3F;outline-offset:2px}\n.tab{color:#A1A1AA;text-decoration:none}.tab:hover{color:#FAFAF9}\n.crow:hover{background:#151518}\n.chiprow{scrollbar-width:thin;scrollbar-color:#3F3F46 transparent}.chiprow::-webkit-scrollbar{height:6px}.chiprow::-webkit-scrollbar-thumb{background:#3F3F46;border-radius:6px}\n@media (max-width:760px){\n.chiprow{flex-wrap:wrap!important;white-space:normal!important;gap:6px 18px!important;overflow:visible!important}\n[style*=\"grid-template-columns\"]:not([style*=\"auto-fit\"]){grid-template-columns:repeat(2,minmax(0,1fr))!important}\n[style*=\"grid-template-columns\"][style*=\"uppercase\"]{display:none!important}\n[style*=\"grid-template-columns\"]:not([style*=\"auto-fit\"])>*{min-width:0;overflow-wrap:anywhere}\n[style*=\"min-width:7\"],[style*=\"min-width:9\"],[style*=\"min-width:1\"],[style*=\"min-width: 7\"],[style*=\"min-width: 9\"],[style*=\"min-width: 1\"]{min-width:0!important}\nlabel,select{max-width:100%}\n}\n";

export function AdminView(props: Record<string, unknown>) {
  const V: any = useDC((props.Logic as any) || Logic, props);
  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      {" "}

{" "}
<div style={{ background: "#0A0A0B", color: "#FAFAF9", fontFamily: "Inter,system-ui,sans-serif", minHeight: "100vh" }}>{" "}
<header style={{ borderBottom: "1px solid #1F1F23" }}>{" "}
<div style={{ maxWidth: "1400px", margin: "0 auto", padding: "0 28px", boxSizing: "border-box", display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "16px", minHeight: "72px" }}>{" "}
<div style={{ display: "flex", alignItems: "center", gap: "12px" }}>{" "}
<img src="/brand/ansr-logo-white.png" alt="ANSR" style={{ height: "30px", width: "auto", display: "block" }} />
{" "}
<span style={{ fontSize: "12px", fontWeight: "600", color: "#0A0A0B", background: "#FF8A3D", borderRadius: "999px", padding: "4px 10px" }}>{"Admin · ANSR team only"}</span>
{" "}</div>
{" "}
<nav className="chiprow" style={{ display: "flex", gap: "24px", fontSize: "15px", alignItems: "center", overflowX: "auto", whiteSpace: "nowrap", maxWidth: "100%" }}>{" "}
{(V.views || []).map((v: any, __i0: number) => (<Fragment key={__i0}>{" "}
{v.on ? (<><button aria-current="page" onClick={v.pick} style={{ background: "none", border: "none", padding: "8px 0", color: "#FAFAF9", fontWeight: "600", fontSize: "15px", cursor: "pointer", fontFamily: "Inter,sans-serif", borderBottom: "2px solid #D4FF3F" }}>{v.label}</button></>) : null}
{" "}
{v.off ? (<><button onClick={v.pick} className="tab" style={{ background: "none", border: "none", padding: "8px 0", color: "#A1A1AA", fontSize: "15px", cursor: "pointer", fontFamily: "Inter,sans-serif", borderBottom: "2px solid transparent" }}>{v.label}</button></>) : null}
{" "}</Fragment>))}
{" "}
<a href="/admin/templates" className="tab" style={{ padding: "8px 0", borderBottom: "2px solid transparent" }}>{"Trade templates"}</a>
{" "}
<a href="/admin/preview" className="tab" style={{ padding: "8px 0", borderBottom: "2px solid transparent" }}>{"Dashboard previews"}</a>
{" "}
<a href="/admin/tickets" className="tab" style={{ padding: "8px 0", borderBottom: "2px solid transparent" }}>{"Support"}</a>
{" "}
{V.canLogout ? (<><button onClick={V.logout} className="tab" style={{ background: "none", border: "none", padding: "8px 0", fontSize: "15px", cursor: "pointer", fontFamily: "Inter,sans-serif" }}>{"Log out"}</button></>) : null}
{" "}</nav>
{" "}</div>
{" "}</header>
{" "}
<main style={{ maxWidth: "1400px", margin: "0 auto", padding: "28px 28px 64px", boxSizing: "border-box", display: "flex", flexDirection: "column", gap: "20px" }}>{" "}
{V.vCust ? (<>{" "}
<div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>{" "}
<div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "flex-end", gap: "16px" }}>{" "}
<div>{" "}
<h1 style={{ fontFamily: "'Space Grotesk',sans-serif", fontSize: "40px", lineHeight: "1.05", letterSpacing: "-.03em", fontWeight: "600", margin: "0" }}>{"Customers"}</h1>
{" "}
<p style={{ fontSize: "15px", color: "#A1A1AA", margin: "8px 0 0", maxWidth: "720px", lineHeight: "1.5" }}>{"Every business gets its own private workspace for the trade it picked. Here you manage accounts, plans and numbers. Their calls, recordings, prices and callers' details stay private unless the customer grants support access."}</p>
{" "}</div>
{" "}
<span style={{ fontSize: "12px", color: "#8B8B93", border: "1px dashed #3F3F46", borderRadius: "999px", padding: "7px 12px" }}>{"Sample data"}</span>
{" "}</div>
{" "}
<div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(190px,1fr))", gap: "14px" }}>{" "}
{(V.kpis || []).map((k: any, __i1: number) => (<Fragment key={__i1}>{" "}
<div style={{ background: "#121214", border: "1px solid #232328", borderRadius: "18px", padding: "18px 20px" }}>{" "}
<p style={{ margin: "0", fontSize: "14px", color: "#A1A1AA" }}>{k.label}</p>
{" "}
<p style={{ margin: "8px 0 0", fontFamily: "'Space Grotesk',sans-serif", fontSize: "32px", fontWeight: "600" }}>{k.value}</p>
{" "}</div>
{" "}</Fragment>))}
{" "}</div>
{" "}
<section id="customers" style={{ background: "#121214", border: "1px solid #232328", borderRadius: "20px", padding: "20px 22px" }}>{" "}
<div style={{ display: "flex", flexWrap: "wrap", gap: "12px", alignItems: "center", justifyContent: "space-between", marginBottom: "14px" }}>{" "}
<div role="group" aria-label="Filter by status" style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>{" "}
{(V.statuses || []).map((o: any, __i2: number) => (<Fragment key={__i2}>{" "}
{o.on ? (<><button aria-pressed="true" onClick={o.pick} style={{ minHeight: "40px", padding: "0 14px", borderRadius: "999px", border: "1px solid #D4FF3F", background: "#D4FF3F", color: "#0A0A0B", fontSize: "13px", fontWeight: "600", cursor: "pointer", fontFamily: "Inter,sans-serif" }}>{o.label}</button></>) : null}
{" "}
{o.off ? (<><button aria-pressed="false" onClick={o.pick} style={{ minHeight: "40px", padding: "0 14px", borderRadius: "999px", border: "1px solid #2A2A2F", background: "transparent", color: "#A1A1AA", fontSize: "13px", cursor: "pointer", fontFamily: "Inter,sans-serif" }}>{o.label}</button></>) : null}
{" "}</Fragment>))}
{" "}</div>
{" "}
<label style={{ display: "flex", alignItems: "center", gap: "10px", fontSize: "14px", color: "#A1A1AA" }}>{"Trade "}
<select onChange={V.setTrade} style={{ minHeight: "40px", background: "#0A0A0B", color: "#FAFAF9", border: "1px solid #2A2A2F", borderRadius: "10px", padding: "0 12px", fontSize: "14px", fontFamily: "Inter,sans-serif" }}>
{(V.tradeOpts || []).map((t: any, __i3: number) => (<Fragment key={__i3}><option value={t.id}>{t.label}</option></Fragment>))}
</select>
{" "}</label>
{" "}</div>
{" "}
<div style={{ overflowX: "auto" }}>{" "}
<div style={{ minWidth: "980px" }}>{" "}
<div style={{ display: "grid", gridTemplateColumns: "2.2fr 1.4fr 0.9fr 1fr 0.9fr 0.9fr 0.9fr 0.9fr 1fr", gap: "12px", padding: "8px 12px", fontSize: "12px", letterSpacing: ".06em", textTransform: "uppercase", color: "#8B8B93", borderBottom: "1px solid #232328" }}>{" "}
<span>{"Business"}</span>
<span>{"Trade"}</span>
<span>{"Plan"}</span>
<span>{"Status"}</span>
<span>{"Setup"}</span>
<span>{"Calls / mo"}</span>
<span>{"Min used / incl."}</span>
<span>{"Joined"}</span>
<span />
{" "}</div>
{" "}
{V.noRows ? (<><p style={{ padding: "18px 12px", margin: "0", color: "#8B8B93" }}>{"No customers match these filters."}</p></>) : null}
{" "}
{(V.rows || []).map((r: any, __i4: number) => (<Fragment key={__i4}>{" "}
<div style={{ borderBottom: "1px solid #1A1A1E" }}>{" "}
<div className="crow" style={{ display: "grid", gridTemplateColumns: "2.2fr 1.4fr 0.9fr 1fr 0.9fr 0.9fr 0.9fr 0.9fr 1fr", gap: "12px", padding: "14px 12px", alignItems: "center", fontSize: "14px", borderRadius: "10px" }}>{" "}
<div style={{ minWidth: "0" }}><p style={{ margin: "0", fontWeight: "600", fontSize: "15px" }}>{r.biz}</p>
<p style={{ margin: "2px 0 0", color: "#8B8B93", fontSize: "13px" }}>{r.town}</p></div>
{" "}
<span>{r.tradeLabel}</span>
{" "}
<span>{r.plan}</span>
{" "}
<span><span style={{ fontSize: "12px", fontWeight: "600", borderRadius: "999px", padding: "4px 10px", background: r.sBg, color: r.sFg, border: `1px solid ${r.sBd}` }}>{r.status}</span></span>
{" "}
<span>{r.setup}</span>
{" "}
<span>{r.calls}</span>
{" "}
<span>{r.mins}</span>
{" "}
<span style={{ color: "#A1A1AA" }}>{r.joined}</span>
{" "}
<button onClick={r.toggle} aria-expanded={r.expanded} style={{ minHeight: "40px", padding: "0 14px", borderRadius: "999px", border: "1px solid #3F3F46", background: "transparent", color: "#FAFAF9", fontSize: "13px", fontWeight: "600", cursor: "pointer", fontFamily: "Inter,sans-serif" }}>{r.btn}</button>
{" "}</div>
{" "}
{r.open ? (<>{" "}
<div style={{ margin: "0 12px 16px", background: "#0A0A0B", border: "1px solid #232328", borderRadius: "16px", padding: "18px", display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(260px,1fr))", gap: "18px" }}>{" "}
<div>{" "}
<p style={{ margin: "0 0 8px", fontSize: "12px", letterSpacing: ".06em", textTransform: "uppercase", color: "#8B8B93", fontWeight: "600" }}>{"Plan"}</p>
{" "}
<div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>{" "}
{(r.plans || []).map((p: any, __i5: number) => (<Fragment key={__i5}>{" "}
{p.on ? (<><button aria-pressed="true" onClick={p.pick} style={{ minHeight: "40px", padding: "0 14px", borderRadius: "999px", border: "1px solid #D4FF3F", background: "#D4FF3F", color: "#0A0A0B", fontSize: "13px", fontWeight: "600", cursor: "pointer", fontFamily: "Inter,sans-serif" }}>{p.label}</button></>) : null}
{" "}
{p.off ? (<><button aria-pressed="false" onClick={p.pick} style={{ minHeight: "40px", padding: "0 14px", borderRadius: "999px", border: "1px solid #2A2A2F", background: "transparent", color: "#A1A1AA", fontSize: "13px", cursor: "pointer", fontFamily: "Inter,sans-serif" }}>{p.label}</button></>) : null}
{" "}</Fragment>))}
{" "}</div>
{" "}
<p style={{ margin: "16px 0 8px", fontSize: "12px", letterSpacing: ".06em", textTransform: "uppercase", color: "#8B8B93", fontWeight: "600" }}>{"Account"}</p>
{" "}
<button onClick={r.pause} style={{ minHeight: "40px", padding: "0 14px", borderRadius: "999px", border: "1px solid #3F3F46", background: "transparent", color: "#FAFAF9", fontSize: "13px", fontWeight: "600", cursor: "pointer", fontFamily: "Inter,sans-serif" }}>{r.pauseLabel}</button>
{" "}</div>
{" "}
<div>{" "}
<p style={{ margin: "0 0 8px", fontSize: "12px", letterSpacing: ".06em", textTransform: "uppercase", color: "#8B8B93", fontWeight: "600" }}>{"Trade & number"}</p>
{" "}
<p style={{ margin: "0", fontSize: "15px" }}>{r.tradeLabel}{" "}
<span style={{ color: "#8B8B93" }}>{"· locked at sign-up"}</span></p>
{" "}
<p style={{ margin: "6px 0 0", fontSize: "15px" }}>{"Twilio number: "}{r.line}</p>
{" "}
<div style={{ display: "flex", gap: "14px", flexWrap: "wrap", marginTop: "10px" }}>{" "}
<a href="#" style={{ fontSize: "14px", fontWeight: "600", textDecoration: "none" }}>{"Change Twilio number"}</a>
{" "}
<a href="#" style={{ fontSize: "14px", fontWeight: "600", textDecoration: "none" }}>{"Move to another trade"}</a>
{" "}</div>
{" "}</div>
{" "}
<div>{" "}
<p style={{ margin: "0 0 8px", fontSize: "12px", letterSpacing: ".06em", textTransform: "uppercase", color: "#8B8B93", fontWeight: "600" }}>{"Privacy"}</p>
{" "}
<p style={{ margin: "0", fontSize: "15px", display: "flex", gap: "8px", alignItems: "center" }}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#D4FF3F" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2" />
<path d="M8 11V7a4 4 0 0 1 8 0v4" /></svg>
{"Workspace private to this customer"}</p>
{" "}
<p style={{ margin: "8px 0 0", fontSize: "14px", color: "#A1A1AA" }}>{"Support access to calls & recordings: "}
<span style={{ color: r.accColor, fontWeight: "600" }}>{r.access}</span></p>
{" "}
<button onClick={r.ask} style={{ marginTop: "10px", minHeight: "40px", padding: "0 14px", borderRadius: "999px", border: "1px solid #3F3F46", background: "transparent", color: "#FAFAF9", fontSize: "13px", fontWeight: "600", cursor: "pointer", fontFamily: "Inter,sans-serif" }}>{r.askLabel}</button>
{" "}</div>
{" "}
<div>{" "}
<p style={{ margin: "0 0 8px", fontSize: "12px", letterSpacing: ".06em", textTransform: "uppercase", color: "#8B8B93", fontWeight: "600" }}>{"Billing"}</p>
{" "}
<p style={{ margin: "0 0 4px", fontSize: "15px" }}>{r.billLine}</p>
{" "}
<p style={{ margin: "0 0 4px", fontSize: "14px", color: "#A1A1AA" }}>{r.method}</p>
{" "}
<p style={{ margin: "0 0 4px", fontSize: "14px", color: r.creditColor, fontWeight: "600" }}>{r.credit}</p>
{" "}
<p style={{ margin: "0 0 14px", fontSize: "14px", color: r.owedColor, fontWeight: "600" }}>{r.owed}</p>
{" "}
<p style={{ margin: "0 0 8px", fontSize: "12px", letterSpacing: ".06em", textTransform: "uppercase", color: "#8B8B93", fontWeight: "600" }}>{"More"}</p>
{" "}
<div style={{ display: "flex", flexDirection: "column", gap: "8px", alignItems: "flex-start" }}>{" "}
<a href="#" style={{ fontSize: "14px", fontWeight: "600", textDecoration: "none" }}>{"Send setup reminder"}</a>
{" "}
<a href="#" style={{ fontSize: "14px", fontWeight: "600", textDecoration: "none" }}>{"Export account data"}</a>
{" "}
<a href="#" style={{ fontSize: "14px", fontWeight: "600", textDecoration: "none", color: "#FF8A3D" }}>{"Close account"}</a>
{" "}</div>
{" "}</div>
{" "}</div>
{" "}</>) : null}
{" "}</div>
{" "}</Fragment>))}
{" "}</div>
{" "}</div>
{" "}</section>
{" "}
<section id="templates" style={{ background: "#121214", border: "1px solid #232328", borderRadius: "20px", padding: "20px 22px" }}>{" "}
<div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: "12px", marginBottom: "4px" }}>{" "}
<h2 style={{ fontSize: "20px", fontWeight: "600", margin: "0" }}>{"Trade templates"}</h2>
{" "}
<button style={{ minHeight: "40px", padding: "0 16px", borderRadius: "999px", border: "none", background: "#D4FF3F", color: "#0A0A0B", fontSize: "14px", fontWeight: "600", cursor: "pointer", fontFamily: "Inter,sans-serif" }}>{"+ New trade"}</button>
{" "}</div>
{" "}
<p style={{ fontSize: "14px", color: "#8B8B93", margin: "0 0 12px" }}>{"Change a template and every new customer in that trade gets it. Customers' own answers and prices are never overwritten."}</p>
{" "}
<div style={{ overflowX: "auto" }}>{" "}
<div style={{ minWidth: "760px" }}>{" "}
<div style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr 1fr 1fr 1fr 1fr", gap: "12px", padding: "8px 12px", fontSize: "12px", letterSpacing: ".06em", textTransform: "uppercase", color: "#8B8B93", borderBottom: "1px solid #232328" }}>{" "}
<span>{"Trade"}</span>
<span>{"Customers"}</span>
<span>{"Details"}</span>
<span>{"Prices"}</span>
<span>{"Questions"}</span>
<span>{"Rules"}</span>
<span />
{" "}</div>
{" "}
{(V.templates || []).map((t: any, __i6: number) => (<Fragment key={__i6}>{" "}
<div className="crow" style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr 1fr 1fr 1fr 1fr", gap: "12px", padding: "12px", fontSize: "14px", borderBottom: "1px solid #1A1A1E", alignItems: "center", borderRadius: "10px" }}>{" "}
<div><p style={{ margin: "0", fontWeight: "600" }}>{t.label}</p>
<p style={{ margin: "2px 0 0", fontSize: "13px", color: "#8B8B93" }}>{t.group}</p></div>
{" "}
<span>{t.customers}</span>
<span>{t.nd}</span>
<span>{t.nc}</span>
<span>{t.nq}</span>
<span>{t.nr}</span>
{" "}
<a href="/admin/templates" style={{ fontSize: "14px", fontWeight: "600", textDecoration: "none" }}>{"Edit template"}</a>
{" "}</div>
{" "}</Fragment>))}
{" "}</div>
{" "}</div>
{" "}</section>
{" "}</div>
{" "}</>) : null}
{" "}
{V.vBill ? (<>{" "}
<div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>{" "}
<div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "flex-end", gap: "16px" }}>{" "}
<div>{" "}
<h1 style={{ fontFamily: "'Space Grotesk',sans-serif", fontSize: "40px", lineHeight: "1.05", letterSpacing: "-.03em", fontWeight: "600", margin: "0" }}>{"Billing"}</h1>
{" "}
<p style={{ fontSize: "15px", color: "#A1A1AA", margin: "8px 0 0", maxWidth: "760px", lineHeight: "1.5" }}>{"Synced live from Stripe. Plan changes, payment retries, reminders and refunds you make here go straight to Stripe. Customers update their card and download invoices from their own dashboard."}</p>
{" "}</div>
{" "}
<div style={{ display: "flex", gap: "10px", flexWrap: "wrap", alignItems: "center" }}>{" "}
<span style={{ display: "inline-flex", alignItems: "center", gap: "8px", fontSize: "13px", color: "#D4D4D8", border: "1px solid #2A2A2F", borderRadius: "999px", padding: "8px 12px" }}><span style={{ width: "8px", height: "8px", borderRadius: "50%", background: "#D4FF3F" }} />
{"Connected to Stripe · synced 2 min ago"}</span>
{" "}
<a href="#" style={{ display: "inline-flex", alignItems: "center", minHeight: "40px", padding: "0 16px", borderRadius: "999px", border: "1px solid #3F3F46", color: "#FAFAF9", fontSize: "14px", fontWeight: "600", textDecoration: "none" }}>{"Open Stripe"}</a>
{" "}
<a href="#" style={{ display: "inline-flex", alignItems: "center", minHeight: "40px", padding: "0 16px", borderRadius: "999px", background: "#D4FF3F", color: "#0A0A0B", fontSize: "14px", fontWeight: "600", textDecoration: "none" }}>{"Export for accountant"}</a>
{" "}</div>
{" "}</div>
{" "}
<div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(190px,1fr))", gap: "14px" }}>{" "}
{(V.bk || []).map((k: any, __i7: number) => (<Fragment key={__i7}>{" "}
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
<section style={{ background: "#17110C", border: "1px solid #FF8A3D", borderRadius: "20px", padding: "20px 22px" }}>{" "}
<div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", marginBottom: "6px", flexWrap: "wrap" }}>{" "}
<h2 style={{ fontSize: "20px", fontWeight: "600", margin: "0" }}>{"Who owes money"}</h2>
{" "}
<span style={{ fontSize: "14px", color: "#FFB27A", fontWeight: "600" }}>{V.owedTotal}</span>
{" "}</div>
{" "}
<p style={{ fontSize: "14px", color: "#A1A1AA", margin: "0 0 10px" }}>{"Stripe retries failed cards automatically. Chase the rest from here."}</p>
{" "}
{V.noOwed ? (<><p style={{ margin: "8px 0", color: "#A1A1AA" }}>{"Nobody owes anything. Everything is paid."}</p></>) : null}
{" "}
{(V.owing || []).map((o: any, __i8: number) => (<Fragment key={__i8}>{" "}
<div style={{ display: "flex", flexWrap: "wrap", gap: "14px", alignItems: "center", justifyContent: "space-between", background: "#0A0A0B", border: "1px solid #3A2414", borderRadius: "14px", padding: "14px 16px", marginTop: "10px" }}>{" "}
<div style={{ flex: "1 1 260px", minWidth: "0" }}>{" "}
<p style={{ margin: "0", fontSize: "16px", fontWeight: "600" }}>{o.biz}{" "}
<span style={{ fontWeight: "400", color: "#8B8B93", fontSize: "14px" }}>{"· "}{o.no}</span></p>
{" "}
<p style={{ margin: "4px 0 0", fontSize: "14px", color: "#A1A1AA" }}>{o.issue}</p>
{" "}</div>
{" "}
<div style={{ flex: "none", textAlign: "right", minWidth: "120px" }}>{" "}
<p style={{ margin: "0", fontSize: "18px", fontWeight: "600" }}>{o.total}</p>
{" "}
<p style={{ margin: "2px 0 0", fontSize: "13px", color: o.dueColor, fontWeight: "600" }}>{o.due}</p>
{" "}</div>
{" "}
<div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>{" "}
<button onClick={o.retry} style={{ minHeight: "40px", padding: "0 14px", borderRadius: "999px", border: "none", background: "#FF8A3D", color: "#0A0A0B", fontSize: "13px", fontWeight: "600", cursor: "pointer", fontFamily: "Inter,sans-serif" }}>{o.retryLabel}</button>
{" "}
<button onClick={o.remind} style={{ minHeight: "40px", padding: "0 14px", borderRadius: "999px", border: "1px solid #3F3F46", background: "transparent", color: "#FAFAF9", fontSize: "13px", fontWeight: "600", cursor: "pointer", fontFamily: "Inter,sans-serif" }}>{o.remindLabel}</button>
{" "}
<button onClick={o.paid} style={{ minHeight: "40px", padding: "0 14px", borderRadius: "999px", border: "1px solid #3F3F46", background: "transparent", color: "#FAFAF9", fontSize: "13px", fontWeight: "600", cursor: "pointer", fontFamily: "Inter,sans-serif" }}>{"Mark paid"}</button>
{" "}</div>
{" "}</div>
{" "}</Fragment>))}
{" "}</section>
{" "}
<section style={{ background: "#121214", border: "1px solid #232328", borderRadius: "20px", padding: "20px 22px" }}>{" "}
<h2 style={{ fontSize: "20px", fontWeight: "600", margin: "0 0 12px" }}>{"Subscriptions"}</h2>
{" "}
<div style={{ overflowX: "auto" }}><div style={{ minWidth: "1040px" }}>{" "}
<div style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr 1fr 1fr 1.1fr 1.4fr 1.2fr 1fr", gap: "12px", padding: "8px 12px", fontSize: "12px", letterSpacing: ".06em", textTransform: "uppercase", color: "#8B8B93", borderBottom: "1px solid #232328" }}>{" "}
<span>{"Customer"}</span>
<span>{"Plan"}</span>
<span>{"Price"}</span>
<span>{"Billing"}</span>
<span>{"Since"}</span>
<span>{"Renews"}</span>
<span>{"Payment method"}</span>
<span>{"Status"}</span>
<span />
{" "}</div>
{" "}
{(V.subs || []).map((x: any, __i9: number) => (<Fragment key={__i9}>{" "}
<div className="crow" style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr 1fr 1fr 1.1fr 1.4fr 1.2fr 1fr", gap: "12px", padding: "13px 12px", fontSize: "14px", borderBottom: "1px solid #1A1A1E", alignItems: "center", borderRadius: "10px" }}>{" "}
<div style={{ minWidth: "0" }}><p style={{ margin: "0", fontWeight: "600" }}>{x.biz}</p>
<p style={{ margin: "2px 0 0", fontSize: "12px", color: "#6B6B73" }}>{x.sid}</p></div>
{" "}
<span>{x.plan}</span>
<span>{x.price}</span>
<span>{x.cycle}</span>
<span style={{ color: "#A1A1AA" }}>{x.since}</span>
<span>{x.renews}</span>
<span style={{ color: "#D4D4D8" }}>{x.method}</span>
{" "}
<span><span style={{ fontSize: "12px", fontWeight: "600", borderRadius: "999px", padding: "4px 10px", background: x.bg, color: x.fg, border: `1px solid ${x.bd}` }}>{x.status}</span></span>
{" "}
<a href="#" style={{ fontSize: "13px", fontWeight: "600", textDecoration: "none" }}>{"Open in Stripe"}</a>
{" "}</div>
{" "}</Fragment>))}
{" "}</div></div>
{" "}</section>
{" "}
<section style={{ background: "#121214", border: "1px solid #232328", borderRadius: "20px", padding: "20px 22px" }}>{" "}
<div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "flex-end", gap: "12px", marginBottom: "12px" }}>{" "}
<div><h2 style={{ fontSize: "20px", fontWeight: "600", margin: "0" }}>{"Prepaid credit"}</h2>
<p style={{ margin: "4px 0 0", fontSize: "13px", color: "#8B8B93" }}>{"Extra minutes are paid up front by card. Packs €10, €25, €50, €100 (+€10 free). No credit, no extra minutes: ANSR takes messages only."}</p></div>
{" "}
<span style={{ fontSize: "13px", color: V.lowColor, fontWeight: "600" }}>{V.lowNote}</span>
{" "}</div>
{" "}
<div style={{ overflowX: "auto" }}><div style={{ minWidth: "760px" }}>{" "}
<div style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr 1.4fr 1fr", gap: "12px", padding: "8px 12px", fontSize: "12px", letterSpacing: ".06em", textTransform: "uppercase", color: "#8B8B93", borderBottom: "1px solid #232328" }}><span>{"Customer"}</span>
<span>{"Date"}</span>
<span>{"Amount"}</span>
<span>{"How"}</span>
<span>{"Status"}</span></div>
{" "}
{(V.topups || []).map((t: any, __i10: number) => (<Fragment key={__i10}>{" "}
<div style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr 1.4fr 1fr", gap: "12px", padding: "12px", fontSize: "14px", borderBottom: "1px solid #1A1A1E", alignItems: "center" }}>{" "}
<span style={{ fontWeight: "600" }}>{t.biz}</span>
<span style={{ color: "#A1A1AA" }}>{t.date}</span>
<span>{t.amt}</span>
<span style={{ color: "#D4D4D8" }}>{t.how}</span>
{" "}
<span><span style={{ fontSize: "12px", fontWeight: "600", borderRadius: "999px", padding: "4px 10px", background: t.bg, color: "#0A0A0B" }}>{t.st}</span></span>
{" "}</div>
{" "}</Fragment>))}
{" "}</div></div>
{" "}</section>
{" "}
<section style={{ background: "#121214", border: "1px solid #232328", borderRadius: "20px", padding: "20px 22px" }}>{" "}
<div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: "12px", marginBottom: "12px" }}>{" "}
<h2 style={{ fontSize: "20px", fontWeight: "600", margin: "0" }}>{"Invoices"}</h2>
{" "}
<div role="group" aria-label="Filter invoices" style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>{" "}
{(V.invFilters || []).map((f: any, __i11: number) => (<Fragment key={__i11}>{" "}
{f.on ? (<><button aria-pressed="true" onClick={f.pick} style={{ minHeight: "40px", padding: "0 14px", borderRadius: "999px", border: "1px solid #D4FF3F", background: "#D4FF3F", color: "#0A0A0B", fontSize: "13px", fontWeight: "600", cursor: "pointer", fontFamily: "Inter,sans-serif" }}>{f.label}</button></>) : null}
{" "}
{f.off ? (<><button aria-pressed="false" onClick={f.pick} style={{ minHeight: "40px", padding: "0 14px", borderRadius: "999px", border: "1px solid #2A2A2F", background: "transparent", color: "#A1A1AA", fontSize: "13px", cursor: "pointer", fontFamily: "Inter,sans-serif" }}>{f.label}</button></>) : null}
{" "}</Fragment>))}
{" "}</div>
{" "}</div>
{" "}
<div style={{ overflowX: "auto" }}><div style={{ minWidth: "900px" }}>{" "}
<div style={{ display: "grid", gridTemplateColumns: "1fr 2fr 1fr 1fr 1fr 1fr 1fr 0.8fr", gap: "12px", padding: "8px 12px", fontSize: "12px", letterSpacing: ".06em", textTransform: "uppercase", color: "#8B8B93", borderBottom: "1px solid #232328" }}>{" "}
<span>{"Invoice"}</span>
<span>{"Customer"}</span>
<span>{"Date"}</span>
<span>{"Before VAT"}</span>
<span>{"VAT 23%"}</span>
<span>{"Total"}</span>
<span>{"Status"}</span>
<span />
{" "}</div>
{" "}
{(V.invs || []).map((i: any, __i12: number) => (<Fragment key={__i12}>{" "}
<div style={{ borderBottom: "1px solid #1A1A1E" }}>{" "}
<div className="crow" style={{ display: "grid", gridTemplateColumns: "1fr 2fr 1fr 1fr 1fr 1fr 1fr 0.8fr", gap: "12px", padding: "12px", fontSize: "14px", alignItems: "center", borderRadius: "10px" }}>{" "}
<span style={{ fontWeight: "600" }}>{i.no}</span>
<span>{i.biz}</span>
<span style={{ color: "#A1A1AA" }}>{i.date}</span>
<span>{i.net}</span>
<span style={{ color: "#A1A1AA" }}>{i.vat}</span>
<span style={{ fontWeight: "600" }}>{i.total}</span>
{" "}
<span><span style={{ fontSize: "12px", fontWeight: "600", borderRadius: "999px", padding: "4px 10px", background: i.bg, color: i.fg, border: `1px solid ${i.bd}` }}>{i.status}</span></span>
{" "}
<button onClick={i.toggle} aria-expanded={i.expanded} style={{ minHeight: "36px", padding: "0 12px", borderRadius: "999px", border: "1px solid #3F3F46", background: "transparent", color: "#FAFAF9", fontSize: "13px", fontWeight: "600", cursor: "pointer", fontFamily: "Inter,sans-serif" }}>{i.btn}</button>
{" "}</div>
{" "}
{i.open ? (<>{" "}
<div style={{ margin: "4px 12px 16px", background: "#FAFAF9", color: "#0A0A0B", borderRadius: "16px", padding: "28px", maxWidth: "720px" }}>{" "}
<div style={{ display: "flex", justifyContent: "space-between", gap: "20px", flexWrap: "wrap" }}>{" "}
<div><img src="/brand/ansr-logo-dark.png" alt="ANSR" style={{ height: "30px", width: "auto", display: "block" }} />
<p style={{ margin: "4px 0 0", fontSize: "13px", color: "#52525B" }}>{"[Your company name] · VAT [Your VAT no.]"}</p></div>
{" "}
<div style={{ textAlign: "right" }}><p style={{ margin: "0", fontSize: "22px", fontWeight: "600" }}>{"Invoice"}</p>
<p style={{ margin: "4px 0 0", fontSize: "13px", color: "#52525B" }}>{i.no}{" · "}{i.date}</p></div>
{" "}</div>
{" "}
<p style={{ margin: "22px 0 4px", fontSize: "12px", letterSpacing: ".06em", textTransform: "uppercase", color: "#71717A", fontWeight: "600" }}>{"Bill to"}</p>
{" "}
<p style={{ margin: "0", fontSize: "15px", fontWeight: "600" }}>{i.biz}</p>
{" "}
<div style={{ marginTop: "18px", borderTop: "1px solid #E4E4E7" }}>{" "}
{(i.lines || []).map((l: any, __i13: number) => (<Fragment key={__i13}>{" "}
<div style={{ display: "flex", justifyContent: "space-between", gap: "16px", padding: "10px 0", borderBottom: "1px solid #E4E4E7", fontSize: "14px" }}><span>{l.what}</span>
<span>{l.amt}</span></div>
{" "}</Fragment>))}
{" "}
<div style={{ display: "flex", justifyContent: "space-between", padding: "8px 0", fontSize: "17px", fontWeight: "700" }}><span>{"Total (incl. VAT)"}</span>
<span>{i.total}</span></div>
{" "}
<div style={{ display: "flex", justifyContent: "space-between", padding: "2px 0", fontSize: "13px", color: "#52525B" }}><span>{"Includes VAT at 23%"}</span>
<span>{i.vat}</span></div>
{" "}
<div style={{ display: "flex", justifyContent: "space-between", padding: "2px 0 8px", fontSize: "13px", color: "#52525B" }}><span>{"Amount before VAT"}</span>
<span>{i.net}</span></div>
{" "}</div>
{" "}
<p style={{ margin: "10px 0 0", fontSize: "13px", color: "#52525B" }}>{i.payLine}</p>
{" "}
<div style={{ display: "flex", gap: "8px", flexWrap: "wrap", marginTop: "18px" }}>{" "}
<a href="#" style={{ display: "inline-flex", alignItems: "center", minHeight: "40px", padding: "0 14px", borderRadius: "999px", background: "#0A0A0B", color: "#FAFAF9", fontSize: "13px", fontWeight: "600", textDecoration: "none" }}>{"Download PDF"}</a>
{" "}
<a href="#" style={{ display: "inline-flex", alignItems: "center", minHeight: "40px", padding: "0 14px", borderRadius: "999px", border: "1px solid #A1A1AA", color: "#0A0A0B", fontSize: "13px", fontWeight: "600", textDecoration: "none" }}>{"Email to customer"}</a>
{" "}
<a href="#" style={{ display: "inline-flex", alignItems: "center", minHeight: "40px", padding: "0 14px", borderRadius: "999px", border: "1px solid #A1A1AA", color: "#0A0A0B", fontSize: "13px", fontWeight: "600", textDecoration: "none" }}>{"Refund"}</a>
{" "}</div>
{" "}</div>
{" "}</>) : null}
{" "}</div>
{" "}</Fragment>))}
{" "}</div></div>
{" "}</section>
{" "}</div>
{" "}</>) : null}
{" "}</main>
{" "}</div>
{" "}
    </>
  );
}
