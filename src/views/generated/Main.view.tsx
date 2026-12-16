// @ts-nocheck
// Generated from design/Main.html by design/convert.mjs. Edit the design template, not this file.
import { Fragment } from "react";
import { useDC } from "@/lib/dc";
import { Logic } from "./Main.logic";

const CSS = "\nbody{margin:0;background:#0A0A0B}\na{color:#D4FF3F}a:hover{color:#E6FF85}\n.wrap{max-width:1200px;margin:0 auto;padding:0 32px;box-sizing:border-box}\n.navlinks a,.foot a{color:#A1A1AA;text-decoration:none}.navlinks a:hover,.foot a:hover{color:#FAFAF9}\n.btn{display:inline-flex;align-items:center;gap:10px;min-height:48px;padding:0 22px;border-radius:999px;font-weight:600;font-size:15px;text-decoration:none;box-sizing:border-box}\n.bar{width:4px;border-radius:4px;background:#D4FF3F;animation:eq 1.1s ease-in-out infinite}\n@keyframes eq{0%,100%{transform:scaleY(.35)}50%{transform:scaleY(1)}}\n.pulse{animation:pl 1.6s ease-out infinite}@keyframes pl{0%{box-shadow:0 0 0 0 rgba(212,255,63,.55)}100%{box-shadow:0 0 0 12px rgba(212,255,63,0)}}\n@media (max-width:760px){.navlinks{display:none!important}.h1{font-size:44px!important}.wrap{padding:0 20px}}\n@media (max-width:760px){\n.ind-chip{padding:10px 16px!important;font-size:14px!important}\n.hdr{height:64px!important;gap:12px!important}\n.hdr-logo{height:28px!important}\n.hdr-actions{gap:14px!important}\n.hdr-login{font-size:14px!important}\n.hdr-cta{min-height:34px!important;padding:0 12px!important;font-size:13px!important;gap:6px!important}\n.pricing-head{margin-bottom:28px!important}\n.pricing-head h2{font-size:36px!important}\n.plan{padding:22px!important;gap:14px!important;border-radius:20px!important}\n.plan h3{font-size:18px!important}\n.plan-price{font-size:40px!important}\n.plan-mins{padding:10px 12px!important}\n.plan-mins span:first-child{font-size:15px!important}\n.plan-list{gap:6px!important;font-size:14px!important;line-height:1.4}\n.plan .btn{min-height:44px!important}\n#pricing{padding-bottom:64px!important}\n.apps{margin-top:40px!important}\n.apps>div{gap:10px!important;flex-wrap:nowrap!important}\n.app-badge{height:auto!important;width:calc(50vw - 30px)!important;max-width:170px}\n}\n@media (max-width:760px){.sample-h{font-size:32px!important}.hero{padding:24px 0 32px!important}.hero .h1{margin:20px 0 14px!important}.hero-lead{font-size:14.5px!important;line-height:1.5!important;margin:0 0 22px!important}.hero .wrap{gap:20px!important}.ring-card{padding:10px 14px!important;gap:12px!important}.ring-card .ring-ic{width:38px!important;height:38px!important}.ring-card .ring-num{font-size:19px!important}.ring-card .ring-sub{font-size:12px!important}}\n@media (max-width:420px){.hero-sub{padding:0 16px!important;gap:8px!important;font-size:14px!important}}\n@media (max-width:400px){\n.hdr{gap:8px!important}\n.hdr-actions{gap:9px!important}\n.hdr-logo{height:24px!important}\n.hdr-login{font-size:13px!important}\n.hdr-cta{padding:0 10px!important;font-size:12px!important}\n}\n.foot-grid .foot-brand img{align-self:flex-start}\n@media (max-width:640px){.foot-grid{grid-template-columns:1fr 1fr!important}.foot-brand{grid-column:1/-1}}\n";

export function MainView(props: Record<string, unknown>) {
  const V: any = useDC((props.Logic as any) || Logic, props);
  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      {" "}

{" "}
<div style={{ background: "#0A0A0B", color: "#FAFAF9", fontFamily: "Inter,system-ui,sans-serif", minHeight: "100vh" }}>{" "}
<header style={{ borderBottom: "1px solid #1F1F23", position: "relative" }}>{" "}
<div className="wrap hdr" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "24px", height: "76px" }}>{" "}
<a href="/" style={{ display: "flex", alignItems: "center", gap: "10px", textDecoration: "none", color: "#FAFAF9" }}>{" "}
<img className="hdr-logo" src="/brand/ansr-logo-white.png" alt="ANSR" style={{ height: "34px", width: "auto", display: "block" }} />
{" "}</a>
{" "}
<nav className="navlinks" style={{ display: "flex", gap: "32px", fontSize: "15px" }}>{" "}
<a href="#product">{"Product"}</a>
<a href="#how">{"How it works"}</a>
<a href="#pricing">{"Pricing"}</a>
<a href="#industries">{"Industries"}</a>
<a href="/contact">{"Contact"}</a>
{" "}</nav>
{" "}
<div className="hdr-actions" style={{ display: "flex", alignItems: "center", gap: "20px" }}>{" "}
<span data-lang-slot style={{ display: "flex" }} />
{" "}
<a href="/login" className="hdr-login" style={{ display: "flex", fontSize: "15px", color: "#FAFAF9", textDecoration: "none", fontWeight: "600", whiteSpace: "nowrap" }}>{"Log in"}</a>
{" "}
<a href="/signup" className="btn hdr-cta" style={{ background: "#D4FF3F", color: "#0A0A0B", minHeight: "40px", padding: "0 18px", fontSize: "14px", whiteSpace: "nowrap", letterSpacing: ".02em" }}>{"FREE TRIAL"}</a>
{" "}</div>
{" "}</div>
{" "}</header>
{" "}
<section className="hero" style={{ padding: "88px 0 72px" }}>{" "}
<div className="wrap" style={{ display: "flex", flexWrap: "wrap", gap: "56px", alignItems: "center" }}>{" "}
<div style={{ flex: "1 1 460px", minWidth: "0" }}>{" "}
<div style={{ display: "inline-flex", alignItems: "center", gap: "10px", padding: "8px 14px", border: "1px solid #2A2A2F", borderRadius: "999px", fontSize: "13px", color: "#D4D4D8" }}>{" "}
<span className="pulse" style={{ width: "8px", height: "8px", borderRadius: "50%", background: "#D4FF3F" }} />
{"AI receptionist · answering right now "}</div>
{" "}
<h1 className="h1" style={{ fontFamily: "'Space Grotesk',sans-serif", fontSize: "76px", lineHeight: "1.0", letterSpacing: "-.035em", fontWeight: "600", margin: "28px 0 24px" }}>{"Missed calls are lost jobs."}
<br />
<span style={{ color: "#D4FF3F" }}>{"ANSR picks up."}</span></h1>
{" "}
<p className="hero-lead" style={{ fontSize: "19px", lineHeight: "1.55", color: "#A1A1AA", margin: "0 0 32px", maxWidth: "520px" }}>{"An AI receptionist that answers every call, 24/7, in 25 languages. It books the appointment into your calendar and sends you a clear brief of every conversation. Works at 3am. Never calls in sick."}</p>
{" "}
<div style={{ display: "flex", flexWrap: "wrap", gap: "14px" }}>{" "}
<a href="/signup" className="btn" style={{ background: "#D4FF3F", color: "#0A0A0B" }}>{"Start 24-hour free trial "}
<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg></a>
{" "}
<a href="#sample" className="btn hero-sub" style={{ border: "1px solid #3F3F46", color: "#FAFAF9" }}>{" "}
<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z" /></svg>
{"Hear a sample call"}</a>
{" "}
<a href="#pricing" className="btn hero-sub" style={{ border: "1px solid #3F3F46", color: "#FAFAF9" }}>{"Pricing"}</a>
{" "}</div>
{" "}
<p style={{ fontSize: "14px", color: "#8B8B93", margin: "20px 0 0" }}>{"No card needed · Up to 60 minutes of calls · Keep your existing number"}</p>
{" "}
<p style={{ fontSize: "15px", color: "#D4D4D8", margin: "14px 0 0" }}>{"New to this? "}
<a href="/setup-call" style={{ color: "#D4FF3F", fontWeight: "600" }}>{"Book a free 10-minute setup call"}</a>
{" with a real person first, and we'll start your trial with you."}</p>
{" "}</div>
{" "}
<div style={{ flex: "1 1 340px", minWidth: "0", display: "flex", justifyContent: "center" }}>{" "}
<a href="tel:+353412140146" className="ring-card" style={{ display: "flex", alignItems: "center", gap: "14px", margin: "0", padding: "18px 20px", maxWidth: "520px", width: "100%", boxSizing: "border-box", border: "1px solid #2F3A12", background: "#151A08", borderRadius: "18px", textDecoration: "none", color: "#FAFAF9" }}>{" "}
<span className="ring-ic" style={{ flex: "none", display: "grid", placeItems: "center", width: "44px", height: "44px", borderRadius: "50%", background: "#D4FF3F", color: "#0A0A0B" }}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z" /></svg></span>
{" "}
<span style={{ minWidth: "0" }}><span className="ring-sub" style={{ display: "block", fontSize: "13px", color: "#A1A1AA" }}>{"Ring our AI now and hear it for yourself"}</span>
<span className="ring-num" style={{ display: "block", fontSize: "22px", fontWeight: "600", letterSpacing: "-.01em", color: "#D4FF3F" }}>{"041 214 0146"}</span>
<span className="ring-sub" style={{ display: "block", fontSize: "13px", color: "#8B8B93" }}>{"Ask it anything about ANSR, or have it answer as your business."}</span></span>
{" "}</a>
{" "}</div>
{" "}</div>
{" "}</section>
{" "}
<section style={{ borderTop: "1px solid #1F1F23", borderBottom: "1px solid #1F1F23", padding: "28px 0" }}>{" "}
<div className="wrap" style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "14px 28px", fontFamily: "'Space Grotesk',sans-serif", fontSize: "20px", color: "#6B6B73" }}>{" "}
<span style={{ fontFamily: "Inter,sans-serif", fontSize: "13px", letterSpacing: ".08em", textTransform: "uppercase", color: "#D4FF3F", fontWeight: "600" }}>{"25 languages"}</span>
{" "}
<span>{"Hello"}</span>
<span>{"Dia duit"}</span>
<span>{"Hola"}</span>
<span>{"Bonjour"}</span>
<span>{"Hallo"}</span>
<span>{"Ciao"}</span>
<span>{"Olá"}</span>
<span>{"Cześć"}</span>
<span>{"Labas"}</span>
<span>{"Bună"}</span>
<span>{"Hej"}</span>
<span>{"+14 more"}</span>
{" "}</div>
{" "}</section>
{" "}
<section id="how" style={{ padding: "112px 0" }}>{" "}
<div className="wrap">{" "}
<p style={{ fontSize: "13px", letterSpacing: ".1em", textTransform: "uppercase", color: "#D4FF3F", fontWeight: "600", margin: "0 0 16px" }}>{"How it works"}</p>
{" "}
<h2 style={{ fontFamily: "'Space Grotesk',sans-serif", fontSize: "52px", lineHeight: "1.05", letterSpacing: "-.03em", fontWeight: "600", margin: "0 0 56px", maxWidth: "720px" }}>{"Three steps. Zero missed calls."}</h2>
{" "}
<div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(280px,1fr))", gap: "20px" }}>{" "}
<div style={{ background: "#121214", border: "1px solid #232328", borderRadius: "20px", padding: "32px" }}>{" "}
<div style={{ fontFamily: "'Space Grotesk',sans-serif", fontSize: "56px", fontWeight: "600", color: "#2E2E34", lineHeight: "1" }}>{"01"}</div>
{" "}
<h3 style={{ fontSize: "22px", fontWeight: "600", margin: "28px 0 10px" }}>{"It answers"}</h3>
{" "}
<p style={{ fontSize: "16px", lineHeight: "1.6", color: "#A1A1AA", margin: "0" }}>{"When you're busy, closed or on another line, ANSR picks up within a ring, in the caller's own language."}</p>
{" "}</div>
{" "}
<div style={{ background: "#121214", border: "1px solid #232328", borderRadius: "20px", padding: "32px" }}>{" "}
<div style={{ fontFamily: "'Space Grotesk',sans-serif", fontSize: "56px", fontWeight: "600", color: "#2E2E34", lineHeight: "1" }}>{"02"}</div>
{" "}
<h3 style={{ fontSize: "22px", fontWeight: "600", margin: "28px 0 10px" }}>{"It books"}</h3>
{" "}
<p style={{ fontSize: "16px", lineHeight: "1.6", color: "#A1A1AA", margin: "0" }}>{"Appointments and jobs go straight into your calendar, and the caller gets an email confirmation."}</p>
{" "}</div>
{" "}
<div style={{ background: "#121214", border: "1px solid #232328", borderRadius: "20px", padding: "32px" }}>{" "}
<div style={{ fontFamily: "'Space Grotesk',sans-serif", fontSize: "56px", fontWeight: "600", color: "#2E2E34", lineHeight: "1" }}>{"03"}</div>
{" "}
<h3 style={{ fontSize: "22px", fontWeight: "600", margin: "28px 0 10px" }}>{"You get the brief"}</h3>
{" "}
<p style={{ fontSize: "16px", lineHeight: "1.6", color: "#A1A1AA", margin: "0" }}>{"A short written summary of every call, with the full transcript, lands in your inbox and dashboard."}</p>
{" "}</div>
{" "}</div>
{" "}</div>
{" "}</section>
{" "}
<section id="product" style={{ padding: "0 0 112px" }}>{" "}
<div className="wrap">{" "}
<p style={{ fontSize: "13px", letterSpacing: ".1em", textTransform: "uppercase", color: "#D4FF3F", fontWeight: "600", margin: "0 0 16px" }}>{"Product"}</p>
{" "}
<h2 style={{ fontFamily: "'Space Grotesk',sans-serif", fontSize: "52px", lineHeight: "1.05", letterSpacing: "-.03em", fontWeight: "600", margin: "0 0 56px", maxWidth: "760px" }}>{"A front desk that never sleeps."}</h2>
{" "}
<div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(340px,1fr))", gap: "20px" }}>{" "}
<div style={{ gridColumn: "1/-1", background: "#121214", border: "1px solid #232328", borderRadius: "24px", padding: "32px", display: "flex", flexWrap: "wrap", gap: "40px", alignItems: "center" }}>{" "}
<div style={{ flex: "1 1 300px", minWidth: "0" }}>{" "}
<h3 style={{ fontSize: "26px", fontWeight: "600", margin: "0 0 12px" }}>{"Every call, in one dashboard"}</h3>
{" "}
<p style={{ fontSize: "16px", lineHeight: "1.6", color: "#A1A1AA", margin: "0" }}>{"See who rang, what they wanted and what ANSR booked. Read the transcript, follow up in one click."}</p>
{" "}</div>
{" "}
<div style={{ flex: "2 1 480px", minWidth: "0", background: "#0A0A0B", border: "1px solid #232328", borderRadius: "16px", overflow: "hidden" }}>{" "}
<div style={{ display: "grid", gridTemplateColumns: "1.2fr 2fr 1fr", gap: "12px", padding: "12px 18px", fontSize: "12px", letterSpacing: ".06em", textTransform: "uppercase", color: "#8B8B93", borderBottom: "1px solid #232328" }}><span>{"Caller"}</span>
<span>{"Summary"}</span>
<span>{"Outcome"}</span></div>
{" "}
<div style={{ display: "grid", gridTemplateColumns: "1.2fr 2fr 1fr", gap: "12px", padding: "14px 18px", fontSize: "14px", borderBottom: "1px solid #1A1A1E", alignItems: "center" }}><span>{"[Caller name]"}</span>
<span style={{ color: "#A1A1AA" }}>{"Emergency toothache, today"}</span>
<span style={{ color: "#0A0A0B", background: "#D4FF3F", borderRadius: "999px", padding: "4px 10px", fontSize: "12px", fontWeight: "600", justifySelf: "start" }}>{"Booked"}</span></div>
{" "}
<div style={{ display: "grid", gridTemplateColumns: "1.2fr 2fr 1fr", gap: "12px", padding: "14px 18px", fontSize: "14px", borderBottom: "1px solid #1A1A1E", alignItems: "center" }}><span>{"[Caller name]"}</span>
<span style={{ color: "#A1A1AA" }}>{"Quote request, boiler service"}</span>
<span style={{ color: "#FAFAF9", border: "1px solid #3F3F46", borderRadius: "999px", padding: "4px 10px", fontSize: "12px", fontWeight: "600", justifySelf: "start" }}>{"Call back"}</span></div>
{" "}
<div style={{ display: "grid", gridTemplateColumns: "1.2fr 2fr 1fr", gap: "12px", padding: "14px 18px", fontSize: "14px", alignItems: "center" }}><span>{"[Caller name]"}</span>
<span style={{ color: "#A1A1AA" }}>{"Opening hours, Sunday"}</span>
<span style={{ color: "#FAFAF9", border: "1px solid #3F3F46", borderRadius: "999px", padding: "4px 10px", fontSize: "12px", fontWeight: "600", justifySelf: "start" }}>{"Answered"}</span></div>
{" "}</div>
{" "}</div>
{" "}
<div style={{ background: "#121214", border: "1px solid #232328", borderRadius: "24px", padding: "32px" }}>{" "}
<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#D4FF3F" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9" />
<path d="M12 7v5l3 2" /></svg>
{" "}
<h3 style={{ fontSize: "20px", fontWeight: "600", margin: "22px 0 8px" }}>{"24/7, no sick days"}</h3>
{" "}
<p style={{ fontSize: "15px", lineHeight: "1.6", color: "#A1A1AA", margin: "0" }}>{"Nights, weekends, bank holidays, lunch rush. Every call gets a real answer."}</p>
{" "}</div>
{" "}
<div style={{ background: "#121214", border: "1px solid #232328", borderRadius: "24px", padding: "32px" }}>{" "}
<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#D4FF3F" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9" />
<path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" /></svg>
{" "}
<h3 style={{ fontSize: "20px", fontWeight: "600", margin: "22px 0 8px" }}>{"25 languages"}</h3>
{" "}
<p style={{ fontSize: "15px", lineHeight: "1.6", color: "#A1A1AA", margin: "0" }}>{"Callers are greeted and helped in their own language, Irish included."}</p>
{" "}</div>
{" "}
<div style={{ background: "#121214", border: "1px solid #232328", borderRadius: "24px", padding: "32px" }}>{" "}
<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#D4FF3F" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2" />
<path d="M16 3v4M8 3v4M3 10h18M9 15l2 2 4-4" /></svg>
{" "}
<h3 style={{ fontSize: "20px", fontWeight: "600", margin: "22px 0 8px" }}>{"Books straight in"}</h3>
{" "}
<p style={{ fontSize: "15px", lineHeight: "1.6", color: "#A1A1AA", margin: "0" }}>{"Appointments land in your calendar with an email confirmation to the caller."}</p>
{" "}</div>
{" "}</div>
{" "}</div>
{" "}</section>
{" "}
<section id="industries" style={{ padding: "0 0 112px" }}>{" "}
<div className="wrap">{" "}
<div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "flex-end", gap: "24px", marginBottom: "40px" }}>{" "}
<div><p style={{ fontSize: "13px", letterSpacing: ".1em", textTransform: "uppercase", color: "#D4FF3F", fontWeight: "600", margin: "0 0 16px" }}>{"Industries"}</p>
{" "}
<h2 style={{ fontFamily: "'Space Grotesk',sans-serif", fontSize: "52px", lineHeight: "1.05", letterSpacing: "-.03em", fontWeight: "600", margin: "0", maxWidth: "640px" }}>{"Built for businesses that live on the phone."}</h2></div>
{" "}
<p style={{ fontSize: "16px", color: "#A1A1AA", margin: "0", maxWidth: "340px", lineHeight: "1.6" }}>{"From a one-chair salon to a multi-site group."}</p>
{" "}</div>
{" "}
<div style={{ display: "flex", flexWrap: "wrap", gap: "12px" }}>{" "}
<a href="/industries/salon" style={{ padding: "14px 22px", border: "1px solid #2A2A2F", borderRadius: "999px", color: "#FAFAF9", textDecoration: "none", fontSize: "16px" }} className="ind-chip">{"Salons"}</a>
{" "}
<a href="/industries/plumber" style={{ padding: "14px 22px", border: "1px solid #2A2A2F", borderRadius: "999px", color: "#FAFAF9", textDecoration: "none", fontSize: "16px" }} className="ind-chip">{"Trades"}</a>
{" "}
<a href="/industries/dental" style={{ padding: "14px 22px", border: "1px solid #2A2A2F", borderRadius: "999px", color: "#FAFAF9", textDecoration: "none", fontSize: "16px" }} className="ind-chip">{"Clinics"}</a>
{" "}
<a href="/industries/garage" style={{ padding: "14px 22px", border: "1px solid #2A2A2F", borderRadius: "999px", color: "#FAFAF9", textDecoration: "none", fontSize: "16px" }} className="ind-chip">{"Garages"}</a>
{" "}
<a href="/industries/resto" style={{ padding: "14px 22px", border: "1px solid #2A2A2F", borderRadius: "999px", color: "#FAFAF9", textDecoration: "none", fontSize: "16px" }} className="ind-chip">{"Restaurants"}</a>
{" "}
<a href="/industries/gym" style={{ padding: "14px 22px", border: "1px solid #2A2A2F", borderRadius: "999px", color: "#FAFAF9", textDecoration: "none", fontSize: "16px" }} className="ind-chip">{"Gyms"}</a>
{" "}
<a href="/industries/takeaway" style={{ padding: "14px 22px", border: "1px solid #2A2A2F", borderRadius: "999px", color: "#FAFAF9", textDecoration: "none", fontSize: "16px" }} className="ind-chip">{"Takeaways"}</a>
{" "}
<a href="/industries/solicitor" style={{ padding: "14px 22px", border: "1px solid #2A2A2F", borderRadius: "999px", color: "#FAFAF9", textDecoration: "none", fontSize: "16px" }} className="ind-chip">{"Professional services"}</a>
{" "}
<a href="/industries/property" style={{ padding: "14px 22px", border: "1px solid #2A2A2F", borderRadius: "999px", color: "#FAFAF9", textDecoration: "none", fontSize: "16px" }} className="ind-chip">{"Property"}</a>
{" "}
<a href="/industries/hotel" style={{ padding: "14px 22px", border: "1px solid #2A2A2F", borderRadius: "999px", color: "#FAFAF9", textDecoration: "none", fontSize: "16px" }} className="ind-chip">{"Hotels"}</a>
{" "}
<a href="/industries/courier" style={{ padding: "14px 22px", border: "1px solid #2A2A2F", borderRadius: "999px", color: "#FAFAF9", textDecoration: "none", fontSize: "16px" }} className="ind-chip">{"Logistics"}</a>
{" "}
<a href="/industries" style={{ padding: "14px 22px", border: "1px solid #D4FF3F", borderRadius: "999px", color: "#D4FF3F", textDecoration: "none", fontSize: "16px" }} className="ind-chip">{"All 86 trades"}</a>
{" "}</div>
{" "}</div>
{" "}</section>
{" "}
<section id="sample" style={{ padding: "24px 0 112px", scrollMarginTop: "8px" }}>{" "}
<div className="wrap">{" "}
<p style={{ fontSize: "13px", letterSpacing: ".1em", textTransform: "uppercase", color: "#D4FF3F", fontWeight: "600", margin: "0 0 16px", textAlign: "center" }}>{"Sample call"}</p>
{" "}
<h2 className="sample-h" style={{ fontFamily: "'Space Grotesk',sans-serif", fontSize: "44px", lineHeight: "1.05", letterSpacing: "-.03em", fontWeight: "600", margin: "0 auto 32px", maxWidth: "620px", textAlign: "center" }}>{"Hear ANSR take a real booking."}</h2>
{" "}
<div id="demo" style={{ scrollMarginTop: "24px", maxWidth: "620px", margin: "0 auto", background: "#121214", border: "1px solid #232328", borderRadius: "24px", padding: "24px", boxSizing: "border-box" }}>{" "}
<div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px", paddingBottom: "18px", borderBottom: "1px solid #232328" }}>{" "}
<div style={{ display: "flex", alignItems: "center", gap: "12px" }}>{" "}
<span style={{ width: "40px", height: "40px", borderRadius: "12px", background: "#1C1C20", display: "flex", alignItems: "center", justifyContent: "center" }}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#D4FF3F" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z" /></svg></span>
{" "}
<div><div style={{ fontWeight: "600", fontSize: "15px" }}>{"Inbound call · Dental clinic"}</div>
<div style={{ fontSize: "13px", color: "#8B8B93" }}>{"Sample call · 0:36"}</div></div>
{" "}</div>
{" "}
<div style={{ display: "flex", alignItems: "center", gap: "3px", height: "28px" }} aria-hidden="true">{" "}
<span className="bar" style={{ height: "28px" }} />
<span className="bar" style={{ height: "28px", animationDelay: ".15s" }} />
<span className="bar" style={{ height: "28px", animationDelay: ".3s" }} />
<span className="bar" style={{ height: "28px", animationDelay: ".45s" }} />
<span className="bar" style={{ height: "28px", animationDelay: ".6s" }} />
<span className="bar" style={{ height: "28px", animationDelay: ".75s" }} />
{" "}</div>
{" "}</div>
{" "}
<div style={{ padding: "18px 0 0" }}>{" "}
<p style={{ margin: "0 0 8px", fontSize: "13px", color: "#A1A1AA" }}>{"Press play to hear ANSR answer a dental clinic's call"}</p>
{" "}
<audio controls="controls" preload="none" src="/audio/dentist-demo.mp3" aria-label="Sample call: ANSR answering a dental clinic" style={{ width: "100%", height: "44px", colorScheme: "dark", borderRadius: "12px" }} />
{" "}</div>
{" "}
<details style={{ margin: "14px 0 16px" }}>{" "}
<summary style={{ cursor: "pointer", fontSize: "13px", fontWeight: "600", color: "#D4FF3F" }}>{"Read the call (4 lines)"}</summary>
{" "}
<div style={{ display: "flex", flexDirection: "column", gap: "6px", padding: "10px 0 0" }}>{" "}
<div style={{ alignSelf: "flex-start", maxWidth: "85%", background: "#1C1C20", borderRadius: "12px 12px 12px 4px", padding: "7px 11px", fontSize: "13px", lineHeight: "1.4" }}>{"Hi, I've a really bad toothache. Is there any chance someone can see me today?"}</div>
{" "}
<div style={{ alignSelf: "flex-end", maxWidth: "85%", background: "#D4FF3F", color: "#0A0A0B", borderRadius: "12px 12px 4px 12px", padding: "7px 11px", fontSize: "13px", lineHeight: "1.4" }}>{"I'm sorry you're in pain. We have an emergency slot at 4:30 this afternoon. Shall I book it for you?"}</div>
{" "}
<div style={{ alignSelf: "flex-start", maxWidth: "85%", background: "#1C1C20", borderRadius: "12px 12px 12px 4px", padding: "7px 11px", fontSize: "13px", lineHeight: "1.4" }}>{"Yes please, that's perfect."}</div>
{" "}
<div style={{ alignSelf: "flex-end", maxWidth: "85%", background: "#D4FF3F", color: "#0A0A0B", borderRadius: "12px 12px 4px 12px", padding: "7px 11px", fontSize: "13px", lineHeight: "1.4" }}>{"Done. You're booked for 4:30 today, and I've emailed you the confirmation."}</div>
{" "}</div>
{" "}</details>
{" "}
<div style={{ background: "#0A0A0B", border: "1px solid #232328", borderRadius: "14px", padding: "12px 14px", display: "flex", gap: "12px", alignItems: "flex-start" }}>{" "}
<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#D4FF3F" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flex: "none", marginTop: "2px" }}><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
<path d="M14 2v6h6M8 13h8M8 17h5" /></svg>
{" "}
<div><div style={{ fontSize: "12px", letterSpacing: ".08em", textTransform: "uppercase", color: "#D4FF3F", fontWeight: "600" }}>{"Call brief sent to you"}</div>
{" "}
<div style={{ fontSize: "13px", lineHeight: "1.45", color: "#D4D4D8", marginTop: "4px" }}>{"New patient, severe toothache. Booked emergency slot 16:30 today. Confirmation emailed. Calendar updated."}</div></div>
{" "}</div>
{" "}</div>
{" "}</div>
{" "}</section>
{" "}
<section id="pricing" style={{ padding: "0 0 112px" }}>{" "}
<div className="wrap">{" "}
<div className="pricing-head" style={{ textAlign: "center", marginBottom: "56px" }}>{" "}
<p style={{ fontSize: "13px", letterSpacing: ".1em", textTransform: "uppercase", color: "#D4FF3F", fontWeight: "600", margin: "0 0 16px" }}>{"Pricing"}</p>
{" "}
<h2 style={{ fontFamily: "'Space Grotesk',sans-serif", fontSize: "52px", lineHeight: "1.05", letterSpacing: "-.03em", fontWeight: "600", margin: "0 0 16px" }}>{"One missed callout pays for the month."}</h2>
{" "}
<p style={{ fontSize: "16px", color: "#A1A1AA", margin: "0" }}>{"Three simple plans with minutes included every month. Prices include VAT. Need more? Extra answering minutes are 15c on every plan, and Elite reminder calls are 23c a minute, both from prepaid credit you top up from €10, so there is never a surprise bill. No contract."}</p>
{" "}</div>
{" "}
<div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(280px,1fr))", gap: "20px", alignItems: "stretch", maxWidth: "1180px", margin: "0 auto" }}>{" "}
<div className="plan" style={{ background: "#121214", border: "1px solid #232328", borderRadius: "24px", padding: "36px", display: "flex", flexDirection: "column", gap: "24px" }}>{" "}
<div><h3 style={{ fontSize: "20px", fontWeight: "600", margin: "0 0 6px" }}>{"Starter"}</h3>
<p style={{ fontSize: "15px", color: "#A1A1AA", margin: "0" }}>{"Never miss a call."}</p></div>
{" "}
<div className="plan-price" style={{ fontFamily: "'Space Grotesk',sans-serif", fontSize: "56px", fontWeight: "600", letterSpacing: "-.03em" }}>{"€99"}
<span style={{ fontFamily: "Inter,sans-serif", fontSize: "16px", color: "#8B8B93", fontWeight: "400" }}>{" / month incl. VAT"}</span></div>
{" "}
<div className="plan-mins" style={{ display: "flex", flexDirection: "column", gap: "4px", padding: "14px 16px", border: "1px solid #2A2A2F", borderRadius: "14px" }}><span style={{ fontSize: "17px", fontWeight: "600" }}>{"100 minutes included"}</span>
<span style={{ fontSize: "14px", color: "#A1A1AA" }}>{"About 40 calls. Then 15c a minute from prepaid credit."}</span></div>
{" "}
<ul className="plan-list" style={{ listStyle: "none", padding: "0", margin: "0", display: "flex", flexDirection: "column", gap: "12px", fontSize: "15px", color: "#D4D4D8", flex: "1" }}><li>{"✓ Your own ANSR number"}</li>
<li>{"✓ 24/7 answering in 25 languages"}</li>
<li>{"✓ Basic knowledge base: details, prices, FAQs"}</li>
<li>{"✓ Takes messages and quote requests"}</li>
<li>{"✓ Email summary of every call"}</li>
<li>{"✓ Urgent calls emailed to you straight away"}</li></ul>
{" "}
<a href="/signup?plan=starter&sub=1" className="btn" style={{ border: "1px solid #3F3F46", color: "#FAFAF9", justifyContent: "center" }}>{"Subscribe now"}</a>
{" "}</div>
{" "}
<div className="plan" style={{ background: "#D4FF3F", color: "#0A0A0B", borderRadius: "24px", padding: "36px", display: "flex", flexDirection: "column", gap: "24px" }}>{" "}
<div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "12px" }}><div style={{ minWidth: "0" }}><h3 style={{ fontSize: "20px", fontWeight: "600", margin: "0 0 6px" }}>{"Pro"}</h3>
<p style={{ fontSize: "15px", color: "#3A4410", margin: "0" }}>{"Turn calls into business."}</p></div>
<span style={{ background: "#0A0A0B", color: "#D4FF3F", borderRadius: "999px", padding: "6px 12px", fontSize: "12px", fontWeight: "600", whiteSpace: "nowrap", flex: "none", textAlign: "center", lineHeight: "1.3" }}>{"Most popular"}</span></div>
{" "}
<div className="plan-price" style={{ fontFamily: "'Space Grotesk',sans-serif", fontSize: "56px", fontWeight: "600", letterSpacing: "-.03em" }}>{"€149"}
<span style={{ fontFamily: "Inter,sans-serif", fontSize: "16px", color: "#3A4410", fontWeight: "400" }}>{" / month incl. VAT"}</span></div>
{" "}
<div className="plan-mins" style={{ display: "flex", flexDirection: "column", gap: "4px", padding: "14px 16px", border: "1px solid rgba(10,10,11,.25)", borderRadius: "14px" }}><span style={{ fontSize: "17px", fontWeight: "600" }}>{"250 minutes included"}</span>
<span style={{ fontSize: "14px", color: "#3A4410" }}>{"About 100 calls. Then 15c a minute from prepaid credit."}</span></div>
{" "}
<ul className="plan-list" style={{ listStyle: "none", padding: "0", margin: "0", display: "flex", flexDirection: "column", gap: "12px", fontSize: "15px", flex: "1" }}><li>{"✓ Everything in Starter"}</li>
<li>{"✓ Books straight into your calendar (Google or ANSR)"}</li>
<li style={{ fontWeight: "600" }}>{"★ Every call recorded, with transcripts"}</li>
<li>{"✓ Your own dashboard with urgent alerts"}</li>
<li>{"✓ Statistics & ideas to grow"}</li>
<li>{"✓ Full trade knowledge base, call rules & weekly website reading"}</li>
<li>{"✓ Urgent calls handed straight to you"}</li>
<li>{"✓ Team logins for your staff"}</li>
<li>{"✓ Priority support"}</li></ul>
{" "}
<a href="/signup?plan=pro&sub=1" className="btn" style={{ background: "#0A0A0B", color: "#FAFAF9", justifyContent: "center" }}>{"Subscribe now"}</a>
{" "}</div>
{" "}
<div className="plan" style={{ background: "#121214", border: "2px solid #D4FF3F", borderRadius: "24px", padding: "36px", display: "flex", flexDirection: "column", gap: "24px" }}>{" "}
<div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "12px" }}><div style={{ minWidth: "0" }}><h3 style={{ fontSize: "20px", fontWeight: "600", margin: "0 0 6px" }}>{"Elite"}</h3>
<p style={{ fontSize: "15px", color: "#A1A1AA", margin: "0", whiteSpace: "nowrap" }}>{"Stop no-shows."}</p></div>
<span style={{ background: "#D4FF3F", color: "#0A0A0B", borderRadius: "999px", padding: "6px 12px", fontSize: "12px", fontWeight: "600", whiteSpace: "nowrap", flex: "none", textAlign: "center", lineHeight: "1.3" }}>{"Reminders & payments"}</span></div>
{" "}
<div className="plan-price" style={{ fontFamily: "'Space Grotesk',sans-serif", fontSize: "56px", fontWeight: "600", letterSpacing: "-.03em" }}>{"€249"}
<span style={{ fontFamily: "Inter,sans-serif", fontSize: "16px", color: "#8B8B93", fontWeight: "400" }}>{" / month incl. VAT"}</span></div>
{" "}
<div className="plan-mins" style={{ display: "flex", flexDirection: "column", gap: "4px", padding: "14px 16px", border: "1px solid #2A2A2F", borderRadius: "14px" }}><span style={{ fontSize: "17px", fontWeight: "600" }}>{"400 answering minutes + 100 reminder minutes"}</span>
<span style={{ fontSize: "14px", color: "#A1A1AA" }}>{"Answering: about 160 calls, then 15c a minute. Reminder calls: about 100 reminders, then 23c a minute. Extra minutes come from prepaid credit."}</span></div>
{" "}
<ul className="plan-list" style={{ listStyle: "none", padding: "0", margin: "0", display: "flex", flexDirection: "column", gap: "12px", fontSize: "15px", color: "#D4D4D8", flex: "1" }}><li>{"✓ Everything in Pro"}</li>
<li style={{ fontWeight: "600", color: "#FAFAF9" }}>{"★ ANSR rings your customers before every booking"}</li>
<li>{"✓ They confirm, cancel or move it on the call"}</li>
<li>{"✓ Your calendar updates straight away"}</li>
<li>{"✓ You choose when reminders go out"}</li>
<li style={{ fontWeight: "600", color: "#FAFAF9" }}>{"★ Take deposits by card on the call"}</li>
<li>{"✓ Money goes straight to your bank"}</li></ul>
{" "}
<a href="/signup?plan=elite&sub=1" className="btn" style={{ background: "#D4FF3F", color: "#0A0A0B", justifyContent: "center" }}>{"Subscribe now"}</a>
{" "}</div>
{" "}</div>
{" "}</div>
{" "}</section>
{" "}
<section id="trial" style={{ padding: "0 0 112px" }}>{" "}
<div className="wrap">{" "}
<div style={{ background: "#121214", border: "1px solid #232328", borderRadius: "32px", padding: "80px 40px", textAlign: "center", position: "relative", overflow: "hidden" }}>{" "}
<div style={{ display: "flex", justifyContent: "center", alignItems: "center", gap: "5px", height: "48px", marginBottom: "32px" }} aria-hidden="true">{" "}
<span className="bar" style={{ height: "48px" }} />
<span className="bar" style={{ height: "48px", animationDelay: ".1s" }} />
<span className="bar" style={{ height: "48px", animationDelay: ".2s" }} />
<span className="bar" style={{ height: "48px", animationDelay: ".3s" }} />
<span className="bar" style={{ height: "48px", animationDelay: ".4s" }} />
<span className="bar" style={{ height: "48px", animationDelay: ".5s" }} />
<span className="bar" style={{ height: "48px", animationDelay: ".6s" }} />
<span className="bar" style={{ height: "48px", animationDelay: ".7s" }} />
<span className="bar" style={{ height: "48px", animationDelay: ".8s" }} />
{" "}</div>
{" "}
<h2 style={{ fontFamily: "'Space Grotesk',sans-serif", fontSize: "60px", lineHeight: "1.02", letterSpacing: "-.035em", fontWeight: "600", margin: "0 auto 20px", maxWidth: "760px" }}>{"Let ANSR take tonight's calls."}</h2>
{" "}
<p style={{ fontSize: "18px", lineHeight: "1.6", color: "#A1A1AA", margin: "0 auto 36px", maxWidth: "520px" }}>{"Start a free 24-hour night shift with up to 60 minutes of calls, no card needed, with every Pro feature switched on: bookings, recordings, your dashboard and statistics. If you like what you hear in the morning, pick a plan and keep the number."}</p>
{" "}
<div style={{ display: "flex", flexWrap: "wrap", gap: "14px", justifyContent: "center" }}>{" "}
<a href="/signup" className="btn" style={{ background: "#D4FF3F", color: "#0A0A0B" }}>{"Start the free night shift"}</a>
{" "}
<a href="#sample" className="btn" style={{ border: "1px solid #3F3F46", color: "#FAFAF9" }}>{"Hear a sample call"}</a>
{" "}</div>
{" "}</div>
{" "}
<div className="apps" style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "16px", marginTop: "56px" }}>{" "}
<span style={{ fontSize: "13px", letterSpacing: ".08em", textTransform: "uppercase", color: "#8B8B93" }}>{"The ANSR app"}</span>
{" "}
<div style={{ display: "flex", flexWrap: "wrap", gap: "16px", justifyContent: "center" }}>{" "}
<img className="app-badge" src="/brand/app-store-soon.png" alt="Coming soon to the App Store" style={{ height: "64px", width: "auto", display: "block" }} />
{" "}
<img className="app-badge" src="/brand/google-play-soon.png" alt="Coming soon to Google Play" style={{ height: "64px", width: "auto", display: "block" }} />
{" "}</div>
{" "}</div>
{" "}</div>
{" "}</section>
{" "}
<footer className="foot" style={{ borderTop: "1px solid #1F1F23" }}>{" "}
<div className="wrap foot-grid" style={{ display: "grid", gridTemplateColumns: "repeat(4,minmax(0,1fr))", gap: "32px", paddingTop: "48px", paddingBottom: "48px" }}>{" "}
<div className="foot-brand"><img src="/brand/ansr-logo-white.png" alt="ANSR" style={{ height: "26px", width: "auto", display: "block" }} />
<p style={{ margin: "12px 0 0", maxWidth: "280px", fontSize: "14px", color: "#8B8B93" }}>{"The AI receptionist for every call."}</p></div>
{" "}
<div><p style={{ margin: "0", fontSize: "12px", fontWeight: "600", letterSpacing: ".1em", textTransform: "uppercase", color: "#D4FF3F" }}>{"Product"}</p>
<ul style={{ listStyle: "none", margin: "12px 0 0", padding: "0", display: "grid", gap: "8px", fontSize: "14px" }}><li><a href="#how">{"How it works"}</a></li>
<li><a href="#pricing">{"Pricing"}</a></li>
<li><a href="/industries">{"Industries"}</a></li>
<li><a href="/signup">{"Free trial"}</a></li></ul></div>
{" "}
<div><p style={{ margin: "0", fontSize: "12px", fontWeight: "600", letterSpacing: ".1em", textTransform: "uppercase", color: "#D4FF3F" }}>{"Company"}</p>
<ul style={{ listStyle: "none", margin: "12px 0 0", padding: "0", display: "grid", gap: "8px", fontSize: "14px" }}><li><a href="/about">{"About"}</a></li>
<li><a href="/contact">{"Contact"}</a></li>
<li><a href="/login">{"Log in"}</a></li></ul></div>
{" "}
<div><p style={{ margin: "0", fontSize: "12px", fontWeight: "600", letterSpacing: ".1em", textTransform: "uppercase", color: "#D4FF3F" }}>{"Legal"}</p>
<ul style={{ listStyle: "none", margin: "12px 0 0", padding: "0", display: "grid", gap: "8px", fontSize: "14px" }}><li><a href="/legal/privacy">{"Privacy"}</a></li>
<li><a href="/legal/terms">{"Terms"}</a></li></ul></div>
{" "}</div>
{" "}
<div style={{ borderTop: "1px solid #1F1F23" }}><div className="wrap" style={{ display: "flex", justifyContent: "space-between", gap: "12px", paddingTop: "20px", paddingBottom: "20px", fontSize: "12px", color: "#6B6B73" }}><span>{"© 2026 ANSR"}</span>
<span>{"ansrmycall.com"}</span></div></div>
{" "}</footer>
{" "}</div>
{" "}
    </>
  );
}
