// @ts-nocheck
// Generated from design/PricePage.html by design/convert.mjs. Edit the design template, not this file.
import { Fragment } from "react";
import { useDC } from "@/lib/dc";
import { Logic } from "./PricePage.logic";

const CSS = "\nbody{margin:0;background:#0A0A0B}\na{color:#D4FF3F}a:hover{color:#E6FF85}\ninput,textarea{font-family:Inter,sans-serif}\ninput::placeholder,textarea::placeholder{color:#6B6B73}\ninput:focus,textarea:focus,button:focus-visible{outline:2px solid #D4FF3F;outline-offset:1px}\n.ind:hover{background:#18181B!important}\n.row:hover{background:#151518}\n.chiprow{scrollbar-width:thin;scrollbar-color:#3F3F46 transparent}.chiprow::-webkit-scrollbar{height:6px}.chiprow::-webkit-scrollbar-thumb{background:#3F3F46;border-radius:6px}.chiprow::-webkit-scrollbar-track{background:transparent}\n.chips{display:none}\n@media (max-width:900px){.chips{display:flex}.side{display:none!important}}\n.ddopt:hover{background:#1C1C20!important;color:#FAFAF9!important}.ddpanel{scrollbar-width:thin;scrollbar-color:#3F3F46 transparent}\n.kbsec input,.kbsec textarea{max-width:100%}.kbdel:hover{color:#FF8A3D!important;background:#1C1C20!important}\n@media (max-width:640px){.kbsec{padding:16px!important;border-radius:16px!important}.kbsec h2{font-size:17px!important}.kbh1{font-size:34px!important}.prow{grid-template-columns:minmax(0,1fr) 92px 30px!important}}\n";

export function PricePageView(props: Record<string, unknown>) {
  const V: any = useDC((props.Logic as any) || Logic, props);
  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      {" "}

{" "}
<div style={{ background: "#0A0A0B", color: "#FAFAF9", fontFamily: "Inter,system-ui,sans-serif", minHeight: "100vh" }}>{" "}
{V.showPreview ? (<><header style={{ borderBottom: "1px solid #1F1F23" }}>{" "}
<div style={{ maxWidth: "1400px", margin: "0 auto", padding: "0 28px", boxSizing: "border-box", display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "16px", minHeight: "72px" }}>{" "}
<div style={{ display: "flex", alignItems: "center", gap: "14px" }}>{" "}
<img src="/brand/ansr-logo-white.png" alt="ANSR" style={{ height: "30px", width: "auto", display: "block" }} />
{" "}
<span style={{ color: "#3F3F46" }}>{"/"}</span>
{" "}
<span style={{ fontSize: "15px", color: "#A1A1AA" }}>{V.bizName}</span>
{" "}</div>
{" "}
<div style={{ display: "flex", alignItems: "center", gap: "14px", flexWrap: "wrap" }}>{" "}
<span style={{ display: "inline-flex", alignItems: "center", gap: "6px", fontSize: "13px", color: "#D4D4D8", border: "1px solid #2A2A2F", borderRadius: "999px", padding: "7px 12px" }}><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#D4FF3F" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2" />
<path d="M8 11V7a4 4 0 0 1 8 0v4" /></svg>
{"Private"}</span>
{" "}
<span style={{ display: "inline-flex", alignItems: "center", gap: "8px", fontSize: "13px", color: "#D4D4D8", border: "1px solid #2A2A2F", borderRadius: "999px", padding: "7px 12px" }}><span style={{ width: "8px", height: "8px", borderRadius: "50%", background: "#D4FF3F" }} />
{"Live on calls"}</span>
{" "}
<a href={V.homeHref} style={{ display: "inline-flex", alignItems: "center", minHeight: "44px", padding: "0 18px", borderRadius: "999px", border: "1px solid #3F3F46", color: "#FAFAF9", fontSize: "15px", textDecoration: "none" }}>{V.homeLabel}</a>
{" "}
{V.canSave ? (<><button onClick={V.save} style={{ minHeight: "44px", padding: "0 20px", borderRadius: "999px", border: "none", background: "#D4FF3F", color: "#0A0A0B", fontWeight: "600", fontSize: "15px", cursor: "pointer", fontFamily: "Inter,sans-serif" }}>{V.saveLabel}</button></>) : null}
{" "}</div>
{" "}</div>
{" "}</header>
{" "}</>) : null}
{" "}
<div style={{ maxWidth: "1400px", margin: "0 auto", padding: "32px 28px 64px", boxSizing: "border-box", display: "flex", flexWrap: "wrap", gap: "28px", alignItems: "flex-start" }}>{" "}
{V.showPreview ? (<><aside className="side" style={{ flex: "1 1 240px", maxWidth: "280px", minWidth: "0" }}>{" "}
<p style={{ fontSize: "12px", letterSpacing: ".1em", textTransform: "uppercase", color: "#8B8B93", fontWeight: "600", margin: "0 0 8px" }}>{"Preview plan"}</p>
{" "}
<div role="group" aria-label="Preview plan" style={{ display: "flex", gap: "6px", marginBottom: "18px" }}>{" "}
{(V.planOpts || []).map((po: any, __i0: number) => (<Fragment key={__i0}>{" "}
{po.on ? (<><button aria-pressed="true" onClick={po.pick} style={{ minHeight: "36px", padding: "0 12px", borderRadius: "999px", border: "1px solid #FAFAF9", background: "#FAFAF9", color: "#0A0A0B", fontSize: "13px", fontWeight: "600", cursor: "pointer", fontFamily: "Inter,sans-serif" }}>{po.label}</button></>) : null}
{" "}
{po.off ? (<><button aria-pressed="false" onClick={po.pick} style={{ minHeight: "36px", padding: "0 12px", borderRadius: "999px", border: "1px solid #3F3F46", background: "transparent", color: "#A1A1AA", fontSize: "13px", cursor: "pointer", fontFamily: "Inter,sans-serif" }}>{po.label}</button></>) : null}
{" "}</Fragment>))}
{" "}</div>
{" "}
<p style={{ fontSize: "12px", letterSpacing: ".1em", textTransform: "uppercase", color: "#8B8B93", fontWeight: "600", margin: "0 0 6px" }}>{V.tradeCount}{" trade templates"}</p>
{" "}
<p style={{ fontSize: "13px", color: "#8B8B93", margin: "0 0 18px", lineHeight: "1.5" }}>{"Design preview. A customer picks their trade at sign-up and only ever sees their own page."}</p>
{" "}
{(V.groups || []).map((g: any, __i1: number) => (<Fragment key={__i1}>{" "}
<div style={{ marginBottom: "18px" }}>{" "}
<p style={{ fontSize: "12px", color: "#D4FF3F", fontWeight: "600", margin: "0 0 6px" }}>{g.name}</p>
{" "}
<div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>{" "}
{(g.items || []).map((it: any, __i2: number) => (<Fragment key={__i2}>{" "}
{it.active ? (<>{" "}
<button onClick={it.pick} style={{ textAlign: "left", minHeight: "40px", padding: "0 12px", borderRadius: "10px", border: "1px solid #D4FF3F", background: "#1A1D0E", color: "#FAFAF9", fontSize: "14px", fontWeight: "600", cursor: "pointer", fontFamily: "Inter,sans-serif" }}>{it.label}</button>
{" "}</>) : null}
{" "}
{it.inactive ? (<>{" "}
<button className="ind" onClick={it.pick} style={{ textAlign: "left", minHeight: "40px", padding: "0 12px", borderRadius: "10px", border: "1px solid transparent", background: "transparent", color: "#A1A1AA", fontSize: "14px", cursor: "pointer", fontFamily: "Inter,sans-serif" }}>{it.label}</button>
{" "}</>) : null}
{" "}</Fragment>))}
{" "}</div>
{" "}</div>
{" "}</Fragment>))}
{" "}</aside>
{" "}</>) : null}
{" "}
<main style={{ flex: "999 1 560px", minWidth: "0", display: "flex", flexDirection: "column", gap: "18px" }}>{" "}
<div>{" "}
{V.showPreview ? (<><div className="chips" role="group" aria-label="Preview plan" style={{ gap: "6px", marginBottom: "12px", alignItems: "center" }}>{" "}
<span style={{ fontSize: "12px", letterSpacing: ".1em", textTransform: "uppercase", color: "#8B8B93", fontWeight: "600", marginRight: "4px" }}>{"Plan"}</span>
{" "}
{(V.planOpts || []).map((po: any, __i3: number) => (<Fragment key={__i3}>{" "}
{po.on ? (<><button aria-pressed="true" onClick={po.pick} style={{ minHeight: "36px", padding: "0 12px", borderRadius: "999px", border: "1px solid #FAFAF9", background: "#FAFAF9", color: "#0A0A0B", fontSize: "13px", fontWeight: "600", cursor: "pointer", fontFamily: "Inter,sans-serif" }}>{po.label}</button></>) : null}
{" "}
{po.off ? (<><button aria-pressed="false" onClick={po.pick} style={{ minHeight: "36px", padding: "0 12px", borderRadius: "999px", border: "1px solid #3F3F46", background: "transparent", color: "#A1A1AA", fontSize: "13px", cursor: "pointer", fontFamily: "Inter,sans-serif" }}>{po.label}</button></>) : null}
{" "}</Fragment>))}
{" "}</div>
{" "}
<div style={{ margin: "0 0 18px", maxWidth: "420px" }}><div style={{ position: "relative", width: "100%" }}>{" "}
<button aria-haspopup="listbox" aria-expanded={V.menuOpenAria} aria-label={`${V.tradeMenuLabel}: ${V.tradeNow}`} onClick={V.toggleMenu} style={{ width: "100%", minHeight: "46px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px", padding: "6px 14px 6px 16px", borderRadius: "14px", border: "1px solid #3F3F46", background: "#121214", color: "#FAFAF9", cursor: "pointer", fontFamily: "Inter,sans-serif", textAlign: "left", boxSizing: "border-box" }}>{" "}
<span style={{ display: "flex", flexDirection: "column", gap: "2px", minWidth: "0" }}><span style={{ fontSize: "11px", letterSpacing: ".08em", textTransform: "uppercase", color: "#8B8B93", fontWeight: "600" }}>{V.tradeMenuLabel}</span>
<span style={{ fontSize: "15px", fontWeight: "600", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{V.tradeNow}</span></span>
{" "}
<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#D4FF3F" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flex: "none", transform: V.chevron, transition: "transform .15s" }}><path d="M6 9l6 6 6-6" /></svg>
{" "}</button>
{" "}
{V.menuOpen ? (<>{" "}
<div onClick={V.closeMenu} style={{ position: "fixed", inset: "0", zIndex: "40", background: "rgba(0,0,0,.35)" }} />
{" "}
<div role="listbox" aria-label="Pick a trade template" className="ddpanel" style={{ position: "absolute", zIndex: "50", top: "calc(100% + 8px)", left: "0", width: "max(100%,300px)", maxWidth: "calc(100vw - 32px)", maxHeight: "min(62vh,480px)", overflowY: "auto", background: "#121214", border: "1px solid #2A2A2F", borderRadius: "18px", boxShadow: "0 24px 60px rgba(0,0,0,.6)", padding: "8px", boxSizing: "border-box" }}>{" "}
{(V.tradeGroups || []).map((g: any, __i4: number) => (<Fragment key={__i4}>{" "}
<p style={{ margin: "10px 10px 4px", fontSize: "11px", letterSpacing: ".08em", textTransform: "uppercase", color: "#8B8B93", fontWeight: "600" }}>{g.name}</p>
{" "}
{(g.items || []).map((t: any, __i5: number) => (<Fragment key={__i5}>{" "}
{t.active ? (<><button role="option" aria-selected="true" onClick={t.pick} style={{ width: "100%", minHeight: "42px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: "10px", padding: "0 12px", borderRadius: "10px", border: "none", background: "#1A1D0E", color: "#D4FF3F", fontSize: "14px", fontWeight: "600", cursor: "pointer", fontFamily: "Inter,sans-serif", textAlign: "left" }}>{t.label}
<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#D4FF3F" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12l5 5 9-10" /></svg></button></>) : null}
{" "}
{t.inactive ? (<><button role="option" aria-selected="false" onClick={t.pick} className="ddopt" style={{ width: "100%", minHeight: "42px", display: "flex", alignItems: "center", padding: "0 12px", borderRadius: "10px", border: "none", background: "transparent", color: "#D4D4D8", fontSize: "14px", cursor: "pointer", fontFamily: "Inter,sans-serif", textAlign: "left" }}>{t.label}</button></>) : null}
{" "}</Fragment>))}
{" "}</Fragment>))}
{" "}</div>
{" "}</>) : null}
{" "}</div></div>
{" "}</>) : null}
{" "}
<p style={{ fontSize: "13px", letterSpacing: ".1em", textTransform: "uppercase", color: "#D4FF3F", fontWeight: "600", margin: "0 0 6px" }}>{V.indLabel}{" knowledge base"}</p>
{" "}
<p style={{ fontSize: "14px", color: "#8B8B93", margin: "0 0 14px" }}>{"Every "}{V.indLower}{" on ANSR gets this same page."}</p>
{" "}
<h1 className="kbh1" style={{ fontFamily: "'Space Grotesk',sans-serif", fontSize: "44px", lineHeight: "1.05", letterSpacing: "-.03em", fontWeight: "600", margin: "0 0 12px" }}>{"Teach ANSR your business."}</h1>
{" "}
<p style={{ fontSize: "16px", lineHeight: "1.6", color: "#A1A1AA", margin: "0", maxWidth: "640px" }}>{"Connect your website, then fill in the rest. The more ANSR knows, the more it can answer on the phone: your site, details, prices, answers to common questions and call rules all go straight into how it handles your calls."}</p>
{" "}</div>
{" "}
<section className="kbsec" style={{ background: "#121214", border: "1px solid #232328", borderRadius: "20px", padding: "22px" }}>{" "}
<div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", marginBottom: "6px", flexWrap: "wrap" }}>{" "}
<h2 style={{ fontSize: "18px", fontWeight: "600", margin: "0" }}>{"Start here · Connect your website"}</h2>
{" "}
<span style={{ fontSize: "13px", color: "#D4FF3F" }}>{V.webStatus}</span>
{" "}</div>
{" "}
<p style={{ fontSize: "14px", lineHeight: "1.6", color: "#8B8B93", margin: "0 0 16px", maxWidth: "680px" }}>{"Paste your website and ANSR reads it: services, prices, opening hours, FAQs, staff, directions and any price-list PDFs. Your price list is replaced with what your website actually sells (any price you typed yourself is kept), whatever else it finds fills in the blanks below, and the rest of your site becomes backup answers for calls. If your website and this page disagree, what you type on this page wins."}</p>
{" "}
<div style={{ display: "flex", flexWrap: "wrap", gap: "10px", alignItems: "flex-end" }}>{" "}
<label style={{ flex: "1 1 280px", minWidth: "0", display: "flex", flexDirection: "column", gap: "6px", fontSize: "13px", color: "#A1A1AA" }}>{"Your website address "}
<input value={V.webUrl} onChange={V.setWeb} placeholder="www.yourbusiness.ie" inputMode="url" style={{ minHeight: "48px", background: "#0A0A0B", border: "1px solid #2A2A2F", borderRadius: "10px", padding: "0 14px", color: "#FAFAF9", fontSize: "15px", minWidth: "0", boxSizing: "border-box" }} />
{" "}</label>
{" "}
<button onClick={V.scan} disabled={V.scanBusy} style={{ minHeight: "48px", padding: "0 22px", borderRadius: "999px", border: "none", background: "#D4FF3F", color: "#0A0A0B", fontWeight: "600", fontSize: "15px", cursor: "pointer", fontFamily: "Inter,sans-serif", opacity: V.scanOpacity }}>{V.scanLabel}</button>
{" "}</div>
{" "}
{V.scanBusy ? (<>{" "}
<p role="status" style={{ margin: "12px 0 0", fontSize: "14px", color: "#D4D4D8" }}>{"Reading your website. This usually takes 1 to 2 minutes. You can keep editing below…"}</p>
{" "}</>) : null}
{" "}
{V.webErrorOn ? (<>{" "}
<p role="alert" style={{ margin: "12px 0 0", fontSize: "14px", color: "#FFB27A" }}>{V.webError}</p>
{" "}</>) : null}
{" "}
{V.scanned ? (<>{" "}
<div style={{ marginTop: "18px", borderTop: "1px solid #1F1F23", paddingTop: "16px" }}>{" "}
<p style={{ fontSize: "13px", color: "#A1A1AA", margin: "0 0 12px" }}>{V.readSummary}</p>
{" "}
<div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))", gap: "10px" }}>{" "}
{(V.learned || []).map((l: any, __i6: number) => (<Fragment key={__i6}>{" "}
<div style={{ display: "flex", gap: "10px", alignItems: "flex-start", background: "#0A0A0B", border: "1px solid #232328", borderRadius: "12px", padding: "12px" }}>{" "}
{l.ok ? (<><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#D4FF3F" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-label="Found" style={{ flex: "none", marginTop: "1px" }}><path d="M5 12l5 5L20 7" /></svg></>) : null}
{l.no ? (<><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#71717A" strokeWidth="2.4" strokeLinecap="round" aria-label="Not found" style={{ flex: "none", marginTop: "1px" }}><path d="M6 12h12" /></svg></>) : null}
{" "}
<div><p style={{ margin: "0", fontSize: "14px", fontWeight: "600" }}>{l.title}</p>
<p style={{ margin: "2px 0 0", fontSize: "13px", color: "#8B8B93" }}>{l.where}</p></div>
{" "}</div>
{" "}</Fragment>))}
{" "}</div>
{" "}
<div style={{ display: "flex", alignItems: "center", gap: "14px", marginTop: "16px" }}>{" "}
{V.weekly ? (<>{" "}
<button role="switch" aria-checked="true" aria-label="Re-read my website every week: on" onClick={V.toggleWeekly} style={{ flex: "none", width: "48px", height: "28px", borderRadius: "999px", border: "none", background: "#D4FF3F", padding: "3px", cursor: "pointer", display: "flex", justifyContent: "flex-end" }}><span style={{ width: "22px", height: "22px", borderRadius: "50%", background: "#0A0A0B" }} /></button>
{" "}</>) : null}
{" "}
{V.notWeekly ? (<>{" "}
<button role="switch" aria-checked="false" aria-label="Re-read my website every week: off" onClick={V.toggleWeekly} style={{ flex: "none", width: "48px", height: "28px", borderRadius: "999px", border: "1px solid #3F3F46", background: "#1C1C20", padding: "3px", cursor: "pointer", display: "flex", justifyContent: "flex-start", boxSizing: "border-box" }}><span style={{ width: "20px", height: "20px", borderRadius: "50%", background: "#71717A" }} /></button>
{" "}</>) : null}
{" "}
<p style={{ margin: "0", fontSize: "14px", color: "#D4D4D8" }}>{V.weeklyText}</p>
{" "}</div>
{" "}</div>
{" "}</>) : null}
{" "}</section>
{" "}
<section className="kbsec" style={{ background: "#121214", border: "1px solid #232328", borderRadius: "20px", padding: "22px" }}>{" "}
<div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", marginBottom: "6px", flexWrap: "wrap" }}>{" "}
<h2 style={{ fontSize: "18px", fontWeight: "600", margin: "0" }}>{"Choose ANSR's voice"}</h2>
{" "}
<span style={{ fontSize: "13px", color: "#D4FF3F" }}>{V.voiceStatus}</span>
{" "}</div>
{" "}
<p style={{ fontSize: "14px", lineHeight: "1.6", color: "#8B8B93", margin: "0 0 16px", maxWidth: "680px" }}>{"Pick the voice your callers hear. It's used on every call, reminder calls included, and you can change it any time. Irish voices are coming soon."}</p>
{" "}
<div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(260px,1fr))", gap: "12px" }}>{" "}
{(V.voices || []).map((v: any, __i7: number) => (<Fragment key={__i7}>{" "}
<div style={{ background: "#0A0A0B", border: `1px solid ${v.border}`, borderRadius: "16px", padding: "18px", display: "flex", flexDirection: "column", gap: "10px" }}>{" "}
<p style={{ margin: "0", fontSize: "16px", fontWeight: "600" }}>{v.name}</p>
{" "}
<p style={{ margin: "0", fontSize: "14px", color: "#A1A1AA", lineHeight: "1.5" }}>{v.blurb}</p>
{" "}
<button onClick={v.pick} style={{ minHeight: "44px", padding: "0 18px", borderRadius: "999px", border: v.btnBorder, background: v.btnBg, color: v.btnColor, fontWeight: "600", fontSize: "15px", cursor: "pointer", fontFamily: "Inter,sans-serif" }}>{v.label}</button>
{" "}</div>
{" "}</Fragment>))}
{" "}</div>
{" "}</section>
{" "}
<section className="kbsec" style={{ background: "#121214", border: "1px solid #232328", borderRadius: "20px", padding: "22px" }}>{" "}
<div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", marginBottom: "6px", flexWrap: "wrap" }}>{" "}
<h2 style={{ fontSize: "18px", fontWeight: "600", margin: "0" }}>{"Connect your calendar"}</h2>
{" "}
<span style={{ fontSize: "13px", color: "#D4FF3F" }}>{V.calStatus}</span>
{" "}</div>
{" "}
<p style={{ fontSize: "14px", lineHeight: "1.6", color: "#8B8B93", margin: "0 0 16px", maxWidth: "680px" }}>{"ANSR books callers straight into your calendar and only offers times you're free. Use your Google Calendar, or the calendar built into your ANSR dashboard."}</p>
{" "}
<div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(260px,1fr))", gap: "12px" }}>{" "}
<div style={{ background: "#0A0A0B", border: `1px solid ${V.gBorder}`, borderRadius: "16px", padding: "18px", display: "flex", flexDirection: "column", gap: "10px" }}>{" "}
<div style={{ display: "flex", alignItems: "center", gap: "10px" }}><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#D4FF3F" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2" />
<path d="M16 3v4M8 3v4M3 10h18" /></svg>
<p style={{ margin: "0", fontSize: "16px", fontWeight: "600" }}>{"Google Calendar"}</p></div>
{" "}
<p style={{ margin: "0", fontSize: "14px", color: "#A1A1AA", lineHeight: "1.5" }}>{"Sign in with your Gmail or Google Workspace account. Bookings show up in Google and on your dashboard."}</p>
{" "}
{V.gOn ? (<>{" "}
<p style={{ margin: "0", fontSize: "14px", color: "#D4FF3F" }}>{"Connected · "}{V.gAccount}</p>
{" "}
<label style={{ display: "flex", flexDirection: "column", gap: "6px", fontSize: "13px", color: "#A1A1AA" }}>{V.staffCalLabel}{" "}
<input value={V.xStaffCal} onChange={V.setXStaffCal} placeholder={V.staffCalHint} style={{ minHeight: "44px", background: "#121214", border: "1px solid #2A2A2F", borderRadius: "10px", padding: "0 12px", color: "#FAFAF9", fontSize: "15px", minWidth: "0", boxSizing: "border-box" }} />
{" "}</label>
{" "}</>) : null}
{" "}
<button onClick={V.pickGoogle} style={{ alignSelf: "flex-start", minHeight: "44px", padding: "0 18px", borderRadius: "999px", border: "none", background: "#D4FF3F", color: "#0A0A0B", fontWeight: "600", fontSize: "14px", cursor: "pointer", fontFamily: "Inter,sans-serif" }}>{V.gButton}</button>
{" "}</div>
{" "}
<div style={{ background: "#0A0A0B", border: `1px solid ${V.aBorder}`, borderRadius: "16px", padding: "18px", display: "flex", flexDirection: "column", gap: "10px" }}>{" "}
<div style={{ display: "flex", alignItems: "center", gap: "10px" }}><span style={{ width: "22px", height: "22px", borderRadius: "7px", background: "#D4FF3F", display: "flex", alignItems: "center", justifyContent: "center" }}><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#0A0A0B" strokeWidth="3" strokeLinecap="round" aria-hidden="true"><path d="M8 8v8M12 5v14M16 8v8" /></svg></span>
<p style={{ margin: "0", fontSize: "16px", fontWeight: "600" }}>{"ANSR calendar"}</p></div>
{" "}
<p style={{ margin: "0", fontSize: "14px", color: "#A1A1AA", lineHeight: "1.5" }}>{"No Google account needed. A full calendar built into your dashboard, ready straight away."}</p>
{" "}
<button onClick={V.pickAnsr} style={{ alignSelf: "flex-start", minHeight: "44px", padding: "0 18px", borderRadius: "999px", border: "1px solid #3F3F46", background: "transparent", color: "#FAFAF9", fontWeight: "600", fontSize: "14px", cursor: "pointer", fontFamily: "Inter,sans-serif" }}>{V.aButton}</button>
{" "}</div>
{" "}</div>
{" "}
<div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))", gap: "14px", marginTop: "16px" }}>{" "}
<label style={{ display: "flex", flexDirection: "column", gap: "6px", fontSize: "13px", color: "#A1A1AA" }}>{"Hours callers can book "}
<input value={V.xBookHours} onChange={V.setXBookHours} placeholder="e.g. Mon–Fri 9–5:30, Sat 10–1" style={{ minHeight: "44px", background: "#0A0A0B", border: "1px solid #2A2A2F", borderRadius: "10px", padding: "0 12px", color: "#FAFAF9", fontSize: "15px", minWidth: "0", boxSizing: "border-box" }} />
{" "}</label>
{" "}
<label style={{ display: "flex", flexDirection: "column", gap: "6px", fontSize: "13px", color: "#A1A1AA" }}>{"Gap between bookings "}
<input value={V.xBookGap} onChange={V.setXBookGap} placeholder="e.g. 10 minutes" style={{ minHeight: "44px", background: "#0A0A0B", border: "1px solid #2A2A2F", borderRadius: "10px", padding: "0 12px", color: "#FAFAF9", fontSize: "15px", minWidth: "0", boxSizing: "border-box" }} />
{" "}</label>
{" "}
<label style={{ display: "flex", flexDirection: "column", gap: "6px", fontSize: "13px", color: "#A1A1AA" }}>{"How far ahead callers can book "}
<input value={V.xBookAhead} onChange={V.setXBookAhead} placeholder="e.g. Up to 8 weeks" style={{ minHeight: "44px", background: "#0A0A0B", border: "1px solid #2A2A2F", borderRadius: "10px", padding: "0 12px", color: "#FAFAF9", fontSize: "15px", minWidth: "0", boxSizing: "border-box" }} />
{" "}</label>
{" "}</div>
{" "}</section>
{" "}
<section className="kbsec" style={{ background: "#121214", border: "1px solid #232328", borderRadius: "20px", padding: "22px" }}>{" "}
<div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", marginBottom: "16px", flexWrap: "wrap" }}>{" "}
<h2 style={{ fontSize: "18px", fontWeight: "600", margin: "0" }}>{"1 · Business details"}</h2>
{" "}
<span style={{ fontSize: "13px", color: "#8B8B93" }}>{"Every business fills these in"}</span>
{" "}</div>
{" "}
<div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(240px,1fr))", gap: "12px" }}>{" "}
{(V.fields || []).map((f: any, __i8: number) => (<Fragment key={__i8}>{" "}
<label style={{ display: "flex", flexDirection: "column", gap: "6px", fontSize: "13px", color: "#A1A1AA" }}>{f.label}{" "}
<input value={f.value} onChange={f.set} placeholder={f.hint} style={{ minHeight: "44px", background: "#0A0A0B", border: "1px solid #2A2A2F", borderRadius: "10px", padding: "0 12px", color: "#FAFAF9", fontSize: "15px", minWidth: "0", boxSizing: "border-box" }} />
{" "}</label>
{" "}</Fragment>))}
{" "}</div>
{" "}</section>
{" "}
{V.isPro ? (<>{" "}
<section className="kbsec" style={{ background: "#121214", border: "1px solid #D4FF3F", borderRadius: "20px", padding: "22px" }}>{" "}
<div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", marginBottom: "16px", flexWrap: "wrap" }}>{" "}
<h2 style={{ fontSize: "18px", fontWeight: "600", margin: "0" }}>{"2 · "}{V.indLabel}{" details"}</h2>
{" "}
<span style={{ fontSize: "13px", color: "#D4FF3F" }}>{"Only on the "}{V.indLower}{" template"}</span>
{" "}</div>
{" "}
<div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(240px,1fr))", gap: "12px" }}>{" "}
{(V.tradeFields || []).map((f: any, __i9: number) => (<Fragment key={__i9}>{" "}
<label style={{ display: "flex", flexDirection: "column", gap: "6px", fontSize: "13px", color: "#A1A1AA" }}>{f.label}{" "}
<input value={f.value} onChange={f.set} placeholder={f.hint} style={{ minHeight: "44px", background: "#0A0A0B", border: "1px solid #2A2A2F", borderRadius: "10px", padding: "0 12px", color: "#FAFAF9", fontSize: "15px", minWidth: "0", boxSizing: "border-box" }} />
{" "}</label>
{" "}</Fragment>))}
{" "}</div>
{" "}</section>
{" "}</>) : null}
{" "}
{V.isStarter ? (<>{" "}
<section className="kbsec" style={{ background: "#121214", border: "1px dashed #3F3F46", borderRadius: "20px", padding: "22px", display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: "14px" }}>{" "}
<div style={{ flex: "1 1 300px", minWidth: "0" }}><h2 style={{ fontSize: "18px", fontWeight: "600", margin: "0", display: "flex", alignItems: "center", gap: "8px" }}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#D4FF3F" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2" />
<path d="M8 11V7a4 4 0 0 1 8 0v4" /></svg>
{"2 · "}{V.indLabel}{" details · Pro"}</h2>
<p style={{ margin: "6px 0 0", fontSize: "14px", color: "#A1A1AA", lineHeight: "1.5" }}>{"The full "}{V.indLower}{" questions, so ANSR can answer anything specific to your trade."}</p></div>
{" "}
<button onClick={V.goPro} style={{ minHeight: "44px", padding: "0 18px", borderRadius: "999px", border: "none", background: "#D4FF3F", color: "#0A0A0B", fontWeight: "600", fontSize: "14px", cursor: "pointer", fontFamily: "Inter,sans-serif" }}>{"Upgrade to Pro"}</button>
{" "}</section>
{" "}</>) : null}
{" "}
<div className="kbsec" style={{ background: "#121214", border: "1px solid #232328", borderRadius: "20px", padding: "18px 22px", marginTop: "6px", display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: "14px" }}>{" "}
<div style={{ flex: "1 1 300px", minWidth: "0" }}>{" "}
<h2 style={{ fontSize: "22px", fontWeight: "600", margin: "0" }}>{"3 · Prices"}</h2>
{" "}
<p style={{ fontSize: "14px", color: "#8B8B93", margin: "6px 0 0", lineHeight: "1.5" }}>{V.priceNote}</p>
{" "}</div>
{" "}
<div style={{ display: "flex", alignItems: "center", gap: "12px" }}>{" "}
<span style={{ fontSize: "14px", color: "#D4D4D8" }}>{"Give prices on calls"}</span>
{" "}
{V.pricesOn ? (<>{" "}
<button role="switch" aria-checked="true" aria-label="Give prices on calls: on" onClick={V.togglePrices} style={{ flex: "none", width: "48px", height: "28px", borderRadius: "999px", border: "none", background: "#D4FF3F", padding: "3px", cursor: "pointer", display: "flex", justifyContent: "flex-end" }}><span style={{ width: "22px", height: "22px", borderRadius: "50%", background: "#0A0A0B" }} /></button>
{" "}</>) : null}
{" "}
{V.pricesOff ? (<>{" "}
<button role="switch" aria-checked="false" aria-label="Give prices on calls: off" onClick={V.togglePrices} style={{ flex: "none", width: "48px", height: "28px", borderRadius: "999px", border: "1px solid #3F3F46", background: "#1C1C20", padding: "3px", cursor: "pointer", display: "flex", justifyContent: "flex-start", boxSizing: "border-box" }}><span style={{ width: "20px", height: "20px", borderRadius: "50%", background: "#71717A" }} /></button>
{" "}</>) : null}
{" "}</div>
{" "}</div>
{" "}
{(V.cats || []).map((c: any, __i10: number) => (<Fragment key={__i10}>{" "}
<section className="kbsec" style={{ background: "#121214", border: "1px solid #232328", borderRadius: "20px", padding: "18px 18px 8px" }}>{" "}
<div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: "12px", marginBottom: "8px" }}>{" "}
<h3 style={{ fontSize: "16px", fontWeight: "600", margin: "0" }}>{c.title}</h3>
{" "}
<span style={{ fontSize: "12px", color: "#8B8B93", whiteSpace: "nowrap" }}>{c.count}</span>
{" "}</div>
{" "}
<div className="prow" style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) 112px 34px", gap: "6px", padding: "0 2px 6px", fontSize: "11px", letterSpacing: ".06em", textTransform: "uppercase", color: "#8B8B93", fontWeight: "600" }}><span>{"Service"}</span>
<span>{"Price"}</span>
<span /></div>
{" "}
{(c.rows || []).map((r: any, __i11: number) => (<Fragment key={__i11}>{" "}
<div className="prow" style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) 112px 34px", gap: "6px", alignItems: "center", padding: "3px 0" }}>{" "}
<input value={r.name} onChange={r.setName} onFocus={r.select} aria-label="Service name" placeholder="Service name" style={{ width: "100%", minHeight: "42px", background: "#0A0A0B", border: "1px solid #2A2A2F", borderRadius: "10px", padding: "0 12px", color: "#FAFAF9", fontSize: "15px", minWidth: "0", boxSizing: "border-box", textOverflow: "ellipsis" }} />
{" "}
{V.pricesOn ? (<>{" "}
<div style={{ display: "flex", alignItems: "center", gap: "4px", border: "1px solid #2A2A2F", borderRadius: "10px", padding: "0 10px", minHeight: "42px", background: "#0A0A0B", boxSizing: "border-box", minWidth: "0" }}>{" "}
<span style={{ color: "#8B8B93", fontSize: "15px" }}>{"€"}</span>
{" "}
<input value={r.price} onChange={r.setPrice} onFocus={r.select} placeholder="0" inputMode="decimal" aria-label={`Price for ${r.name}`} style={{ width: "100%", minWidth: "0", background: "transparent", border: "none", color: "#FAFAF9", fontSize: "15px", minHeight: "38px", padding: "0" }} />
{" "}</div>
{" "}</>) : null}
{" "}
{V.pricesOff ? (<>{" "}
<span style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: "42px", padding: "0 8px", border: "1px dashed #2A2A2F", borderRadius: "10px", fontSize: "13px", color: "#8B8B93", boxSizing: "border-box" }}>{"Quote"}</span>
{" "}</>) : null}
{" "}
<button onClick={r.remove} aria-label={`Remove ${r.name}`} className="kbdel" style={{ width: "34px", height: "42px", borderRadius: "10px", border: "none", background: "transparent", color: "#6B6B73", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", padding: "0" }}><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg></button>
{" "}</div>
{" "}</Fragment>))}
{" "}
<button onClick={c.add} style={{ margin: "4px 0 2px", minHeight: "40px", padding: "0 2px", background: "transparent", border: "none", color: "#D4FF3F", fontSize: "14px", fontWeight: "600", cursor: "pointer", fontFamily: "Inter,sans-serif" }}>{"+ Add service"}</button>
{" "}</section>
{" "}</Fragment>))}
{" "}
<section className="kbsec" style={{ background: "#121214", border: "1px solid #232328", borderRadius: "20px", padding: "22px" }}>{" "}
<div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", marginBottom: "6px", flexWrap: "wrap" }}>{" "}
<h2 style={{ fontSize: "18px", fontWeight: "600", margin: "0" }}>{"4 · What your callers ask"}</h2>
{" "}
<span style={{ fontSize: "13px", color: "#8B8B93" }}>{V.qCount}</span>
{" "}</div>
{" "}
<p style={{ fontSize: "14px", color: "#8B8B93", margin: "0 0 16px" }}>{V.qIntro}</p>
{" "}
{V.ownTop ? (<>{" "}
<div style={{ marginBottom: "18px", paddingBottom: "16px", borderBottom: "1px solid #1F1F23" }}>{" "}
<p style={{ margin: "0 0 4px", fontSize: "15px", fontWeight: "600" }}>{V.ownTitle}</p>
{" "}
<p style={{ margin: "0 0 10px", fontSize: "13px", color: "#8B8B93" }}>{V.ownNote}</p>
{" "}
<div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>{" "}
{(V.myQs || []).map((m: any, __i12: number) => (<Fragment key={__i12}>{" "}
<div style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) 34px", gap: "6px", alignItems: "start", background: "#0A0A0B", border: "1px solid #232328", borderRadius: "12px", padding: "8px" }}>{" "}
<div style={{ display: "flex", flexDirection: "column", gap: "6px", minWidth: "0" }}>{" "}
<input value={m.q} onChange={m.setQ} placeholder="The question, e.g. Do you open on bank holidays?" aria-label="Question" style={{ minHeight: "40px", background: "#121214", border: "1px solid #2A2A2F", borderRadius: "9px", padding: "0 10px", color: "#FAFAF9", fontSize: "15px", fontWeight: "600", minWidth: "0", boxSizing: "border-box" }} />
{" "}
<input value={m.a} onChange={m.setA} placeholder="Your answer, e.g. Yes, 10am to 2pm" aria-label="Answer" style={{ minHeight: "40px", background: "#121214", border: "1px solid #2A2A2F", borderRadius: "9px", padding: "0 10px", color: "#FAFAF9", fontSize: "15px", minWidth: "0", boxSizing: "border-box" }} />
{" "}</div>
{" "}
<button onClick={m.remove} aria-label="Remove this question" className="kbdel" style={{ width: "34px", height: "42px", borderRadius: "10px", border: "none", background: "transparent", color: "#6B6B73", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", padding: "0" }}><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg></button>
{" "}</div>
{" "}</Fragment>))}
{" "}</div>
{" "}
<button onClick={V.addQ} style={{ marginTop: "8px", minHeight: "40px", padding: "0 2px", background: "transparent", border: "none", color: "#D4FF3F", fontSize: "14px", fontWeight: "600", cursor: "pointer", fontFamily: "Inter,sans-serif" }}>{"+ Add a question"}</button>
{" "}</div>
{" "}</>) : null}
{" "}
{V.stdOn ? (<>{" "}
<p style={{ margin: "0 0 10px", fontSize: "15px", fontWeight: "600" }}>{V.stdTitle}</p>
{" "}
<div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>{" "}
{(V.questions || []).map((q: any, __i13: number) => (<Fragment key={__i13}>{" "}
<label style={{ display: "flex", flexDirection: "column", gap: "6px", fontSize: "15px", color: "#FAFAF9", fontWeight: "500" }}>{"“"}{q.label}{"” "}
<input value={q.value} onChange={q.set} placeholder={q.hint} style={{ minHeight: "44px", background: "#0A0A0B", border: "1px solid #2A2A2F", borderRadius: "10px", padding: "0 12px", color: "#FAFAF9", fontSize: "15px", fontWeight: "400", minWidth: "0", boxSizing: "border-box" }} />
{" "}</label>
{" "}</Fragment>))}
{" "}</div>
{" "}</>) : null}
{" "}
{V.moreQsOn ? (<>{" "}
<details style={{ marginTop: "16px", border: "1px solid #232328", borderRadius: "12px", padding: "12px 14px", background: "#0A0A0B" }}>{" "}
<summary style={{ cursor: "pointer", fontSize: "15px", fontWeight: "600", color: "#FAFAF9" }}>{V.moreQsTitle}</summary>
{" "}
<p style={{ margin: "8px 0 12px", fontSize: "13px", color: "#8B8B93" }}>{"Your website doesn't answer these. Add an answer to any you'd like ANSR to give. Leave the rest blank and ANSR takes a message instead."}</p>
{" "}
<div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>{" "}
{(V.moreQs || []).map((q: any, __i14: number) => (<Fragment key={__i14}>{" "}
<label style={{ display: "flex", flexDirection: "column", gap: "6px", fontSize: "15px", color: "#FAFAF9", fontWeight: "500" }}>{"“"}{q.label}{"” "}
<input value={q.value} onChange={q.set} placeholder={q.hint} style={{ minHeight: "44px", background: "#0A0A0B", border: "1px solid #2A2A2F", borderRadius: "10px", padding: "0 12px", color: "#FAFAF9", fontSize: "15px", fontWeight: "400", minWidth: "0", boxSizing: "border-box" }} />
{" "}</label>
{" "}</Fragment>))}
{" "}</div>
{" "}</details>
{" "}</>) : null}
{" "}
{V.ownBottom ? (<>{" "}
<div style={{ borderTop: "1px solid #1F1F23", marginTop: "16px", paddingTop: "14px" }}>{" "}
<p style={{ margin: "0 0 4px", fontSize: "15px", fontWeight: "600" }}>{V.ownTitle}</p>
{" "}
<p style={{ margin: "0 0 10px", fontSize: "13px", color: "#8B8B93" }}>{V.ownNote}</p>
{" "}
<div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>{" "}
{(V.myQs || []).map((m: any, __i15: number) => (<Fragment key={__i15}>{" "}
<div style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) 34px", gap: "6px", alignItems: "start", background: "#0A0A0B", border: "1px solid #232328", borderRadius: "12px", padding: "8px" }}>{" "}
<div style={{ display: "flex", flexDirection: "column", gap: "6px", minWidth: "0" }}>{" "}
<input value={m.q} onChange={m.setQ} placeholder="The question, e.g. Do you open on bank holidays?" aria-label="Question" style={{ minHeight: "40px", background: "#121214", border: "1px solid #2A2A2F", borderRadius: "9px", padding: "0 10px", color: "#FAFAF9", fontSize: "15px", fontWeight: "600", minWidth: "0", boxSizing: "border-box" }} />
{" "}
<input value={m.a} onChange={m.setA} placeholder="Your answer, e.g. Yes, 10am to 2pm" aria-label="Answer" style={{ minHeight: "40px", background: "#121214", border: "1px solid #2A2A2F", borderRadius: "9px", padding: "0 10px", color: "#FAFAF9", fontSize: "15px", minWidth: "0", boxSizing: "border-box" }} />
{" "}</div>
{" "}
<button onClick={m.remove} aria-label="Remove this question" className="kbdel" style={{ width: "34px", height: "42px", borderRadius: "10px", border: "none", background: "transparent", color: "#6B6B73", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", padding: "0" }}><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg></button>
{" "}</div>
{" "}</Fragment>))}
{" "}</div>
{" "}
<button onClick={V.addQ} style={{ marginTop: "8px", minHeight: "40px", padding: "0 2px", background: "transparent", border: "none", color: "#D4FF3F", fontSize: "14px", fontWeight: "600", cursor: "pointer", fontFamily: "Inter,sans-serif" }}>{"+ Add a question"}</button>
{" "}</div>
{" "}</>) : null}
{" "}</section>
{" "}
{V.isPro ? (<>{" "}
<section className="kbsec" style={{ background: "#121214", border: "1px solid #232328", borderRadius: "20px", padding: "22px" }}>{" "}
<div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", marginBottom: "6px", flexWrap: "wrap" }}>{" "}
<h2 style={{ fontSize: "18px", fontWeight: "600", margin: "0" }}>{"5 · Call rules"}</h2>
{" "}
<span style={{ fontSize: "13px", color: "#8B8B93" }}>{V.rulesOn}</span>
{" "}</div>
{" "}
<div style={{ background: "#0A0A0B", border: "1px solid #232328", borderRadius: "14px", padding: "6px 16px", margin: "10px 0 12px" }}>{" "}
<p style={{ margin: "10px 0 2px", fontSize: "12px", letterSpacing: ".08em", textTransform: "uppercase", color: "#8B8B93", fontWeight: "600" }}>{"Always on, every call"}</p>
{" "}
<div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", padding: "10px 0", borderBottom: "1px solid #1F1F23", flexWrap: "wrap" }}>{" "}
<p style={{ margin: "0", fontSize: "15px" }}>{"Ask every caller for their name"}</p>
{" "}
<span style={{ fontSize: "13px", color: "#D4FF3F", display: "inline-flex", alignItems: "center", gap: "6px" }}><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2" />
<path d="M8 11V7a4 4 0 0 1 8 0v4" /></svg>
{"Always on"}</span>
{" "}</div>
{" "}
<div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", padding: "10px 0", flexWrap: "wrap" }}>{" "}
<p style={{ margin: "0", fontSize: "15px" }}>{"Capture their phone number (if it’s withheld, ANSR asks for it)"}</p>
{" "}
<span style={{ fontSize: "13px", color: "#D4FF3F", display: "inline-flex", alignItems: "center", gap: "6px" }}><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2" />
<path d="M8 11V7a4 4 0 0 1 8 0v4" /></svg>
{"Always on"}</span>
{" "}</div>
{" "}</div>
{" "}
<p style={{ fontSize: "14px", color: "#8B8B93", margin: "0 0 8px" }}>{"Every call lands on your own ANSR dashboard. Urgent alerts go to the top of it. Switch a rule off and ANSR just takes a message for your dashboard."}</p>
{" "}
{(V.rules || []).map((r: any, __i16: number) => (<Fragment key={__i16}>{" "}
<div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: "10px", padding: "12px 0", borderTop: "1px solid #1F1F23" }}>{" "}
<div style={{ display: "flex", alignItems: "center", gap: "14px", flex: "1 1 260px", minWidth: "0" }}>{" "}
{r.on ? (<>{" "}
<button role="switch" aria-checked="true" aria-label={`${r.label}: on`} onClick={r.toggle} style={{ flex: "none", width: "48px", height: "28px", borderRadius: "999px", border: "none", background: "#D4FF3F", padding: "3px", cursor: "pointer", display: "flex", justifyContent: "flex-end" }}><span style={{ width: "22px", height: "22px", borderRadius: "50%", background: "#0A0A0B" }} /></button>
{" "}</>) : null}
{" "}
{r.off ? (<>{" "}
<button role="switch" aria-checked="false" aria-label={`${r.label}: off`} onClick={r.toggle} style={{ flex: "none", width: "48px", height: "28px", borderRadius: "999px", border: "1px solid #3F3F46", background: "#1C1C20", padding: "3px", cursor: "pointer", display: "flex", justifyContent: "flex-start", boxSizing: "border-box" }}><span style={{ width: "20px", height: "20px", borderRadius: "50%", background: "#71717A" }} /></button>
{" "}</>) : null}
{" "}
<p style={{ margin: "0", fontSize: "15px", lineHeight: "1.5", color: r.color }}>{r.label}</p>
{" "}</div>
{" "}
{r.off ? (<>{" "}
<span style={{ fontSize: "13px", color: "#8B8B93", padding: "0 6px" }}>{"Off · message to dashboard"}</span>
{" "}</>) : null}
{" "}
{r.on ? (<>{" "}
<div role="group" aria-label="What ANSR does" style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>{" "}
{(r.opts || []).map((o: any, __i17: number) => (<Fragment key={__i17}>{" "}
{o.on ? (<>{" "}
<button aria-pressed="true" onClick={o.pick} style={{ minHeight: "36px", padding: "0 12px", borderRadius: "999px", border: "1px solid #D4FF3F", background: "#D4FF3F", color: "#0A0A0B", fontSize: "13px", fontWeight: "600", cursor: "pointer", fontFamily: "Inter,sans-serif" }}>{o.label}</button>
{" "}</>) : null}
{" "}
{o.off ? (<>{" "}
<button aria-pressed="false" onClick={o.pick} style={{ minHeight: "36px", padding: "0 12px", borderRadius: "999px", border: "1px solid #2A2A2F", background: "transparent", color: "#A1A1AA", fontSize: "13px", cursor: "pointer", fontFamily: "Inter,sans-serif" }}>{o.label}</button>
{" "}</>) : null}
{" "}</Fragment>))}
{" "}</div>
{" "}</>) : null}
{" "}</div>
{" "}</Fragment>))}
{" "}</section>
{" "}</>) : null}
{" "}
{V.isStarter ? (<>{" "}
<section className="kbsec" style={{ background: "#121214", border: "1px dashed #3F3F46", borderRadius: "20px", padding: "22px", display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: "14px" }}>{" "}
<div style={{ flex: "1 1 300px", minWidth: "0" }}><h2 style={{ fontSize: "18px", fontWeight: "600", margin: "0", display: "flex", alignItems: "center", gap: "8px" }}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#D4FF3F" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2" />
<path d="M8 11V7a4 4 0 0 1 8 0v4" /></svg>
{"5 · Call rules · Pro"}</h2>
<p style={{ margin: "6px 0 0", fontSize: "14px", color: "#A1A1AA", lineHeight: "1.5" }}>{"Choose what ANSR does with every kind of call: book it, hand it to you, take a message or decline it. On Starter, ANSR takes a message and emails urgent calls to you straight away."}</p></div>
{" "}
<button onClick={V.goPro} style={{ minHeight: "44px", padding: "0 18px", borderRadius: "999px", border: "none", background: "#D4FF3F", color: "#0A0A0B", fontWeight: "600", fontSize: "14px", cursor: "pointer", fontFamily: "Inter,sans-serif" }}>{"Upgrade to Pro"}</button>
{" "}</section>
{" "}</>) : null}
{" "}
{V.canSave ? (<>{" "}
<div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", alignItems: "center", gap: "10px", padding: "4px 0" }}>{" "}
{V.clearIdle ? (<>{" "}
<button onClick={V.askClear} style={{ minHeight: "44px", padding: "0 16px", borderRadius: "999px", border: "1px solid #3F3F46", background: "transparent", color: "#A1A1AA", fontSize: "14px", fontWeight: "600", cursor: "pointer", fontFamily: "Inter,sans-serif" }}>{"Clear all answers"}</button>
{" "}</>) : null}
{" "}
{V.clearAsk ? (<>{" "}
<p role="alert" style={{ margin: "0", fontSize: "14px", color: "#FFB27A", flex: "1 1 100%", textAlign: "center" }}>{"Clear every price, answer and trade detail for "}{V.indLower}{"? Your business details, call rules and calendar stay. This can't be undone."}</p>
{" "}
<button onClick={V.doClear} style={{ minHeight: "44px", padding: "0 18px", borderRadius: "999px", border: "none", background: "#FFB27A", color: "#0A0A0B", fontSize: "14px", fontWeight: "600", cursor: "pointer", fontFamily: "Inter,sans-serif" }}>{"Yes, clear all"}</button>
{" "}
<button onClick={V.cancelClear} style={{ minHeight: "44px", padding: "0 18px", borderRadius: "999px", border: "1px solid #3F3F46", background: "transparent", color: "#FAFAF9", fontSize: "14px", fontWeight: "600", cursor: "pointer", fontFamily: "Inter,sans-serif" }}>{"Cancel"}</button>
{" "}</>) : null}
{" "}</div>
{" "}</>) : null}
{" "}
{V.canSave ? (<>{" "}
<div style={{ position: "sticky", bottom: "12px", zIndex: "30", display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px", background: "#17171A", border: `1px solid ${V.saveBorder}`, borderRadius: "16px", padding: "10px 10px 10px 16px", boxShadow: "0 12px 30px rgba(0,0,0,.5)" }}>{" "}
<p style={{ margin: "0", fontSize: "14px", color: V.saveColor, fontWeight: "600" }}>{V.saveNote}</p>
{" "}
<button onClick={V.save} style={{ minHeight: "42px", padding: "0 20px", borderRadius: "999px", border: "none", background: "#D4FF3F", color: "#0A0A0B", fontWeight: "600", fontSize: "15px", cursor: "pointer", fontFamily: "Inter,sans-serif" }}>{V.saveLabel}</button>
{" "}</div>
{" "}</>) : null}
{" "}</main>
{" "}
<div style={{ flex: "1 1 320px", maxWidth: "380px", minWidth: "0", display: "flex", flexDirection: "column", gap: "18px" }}>{" "}
<div style={{ background: "#121214", border: "1px solid #232328", borderRadius: "20px", padding: "22px" }}>{" "}
<div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px", marginBottom: "18px" }}>{" "}
<p style={{ fontSize: "12px", letterSpacing: ".1em", textTransform: "uppercase", color: "#D4FF3F", fontWeight: "600", margin: "0" }}>{"Live call preview"}</p>
{" "}
<span style={{ fontSize: "12px", color: "#8B8B93" }}>{"Tap a service"}</span>
{" "}</div>
{" "}
<div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>{" "}
<div style={{ alignSelf: "flex-start", maxWidth: "88%", background: "#1C1C20", borderRadius: "16px 16px 16px 4px", padding: "12px 14px", fontSize: "15px", lineHeight: "1.5" }}>{V.question}</div>
{" "}
<div style={{ alignSelf: "flex-end", maxWidth: "88%", background: "#D4FF3F", color: "#0A0A0B", borderRadius: "16px 16px 4px 16px", padding: "12px 14px", fontSize: "15px", lineHeight: "1.5" }}>{V.answer}</div>
{" "}</div>
{" "}</div>
{" "}
<div style={{ background: "#121214", border: "1px solid #232328", borderRadius: "20px", padding: "22px", display: "flex", flexDirection: "column", gap: "14px" }}>{" "}
<p style={{ fontSize: "12px", letterSpacing: ".1em", textTransform: "uppercase", color: "#8B8B93", fontWeight: "600", margin: "0" }}>{"How well ANSR knows you"}</p>
{" "}
<div style={{ display: "grid", gridTemplateColumns: "repeat(2,minmax(0,1fr))", gap: "14px" }}>{" "}
<div><p style={{ fontFamily: "'Space Grotesk',sans-serif", fontSize: "28px", fontWeight: "600", margin: "0" }}>{V.filled}</p>
<p style={{ fontSize: "13px", color: "#A1A1AA", margin: "2px 0 0" }}>{"prices"}</p></div>
{" "}
<div><p style={{ fontFamily: "'Space Grotesk',sans-serif", fontSize: "28px", fontWeight: "600", margin: "0" }}>{V.answered}</p>
<p style={{ fontSize: "13px", color: "#A1A1AA", margin: "2px 0 0" }}>{"answers"}</p></div>
{" "}</div>
{" "}</div>
{" "}
<div style={{ background: "#121214", border: "1px solid #232328", borderRadius: "20px", padding: "22px", display: "flex", flexDirection: "column", gap: "10px" }}>{" "}
<label htmlFor="notes" style={{ fontSize: "12px", letterSpacing: ".1em", textTransform: "uppercase", color: "#8B8B93", fontWeight: "600" }}>{"Anything else ANSR should know?"}</label>
{" "}
<textarea id="notes" rows="5" value={V.xNotes} onChange={V.setXNotes} placeholder={V.notesHint} style={{ background: "#0A0A0B", border: "1px solid #2A2A2F", borderRadius: "12px", padding: "12px", color: "#FAFAF9", fontSize: "14px", lineHeight: "1.5", resize: "vertical" }} />
{" "}</div>
{" "}</div>
{" "}</div>
{" "}</div>
{" "}
    </>
  );
}
