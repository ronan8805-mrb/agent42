// @ts-nocheck
// Generated from design/Signup.html by design/convert.mjs. Edit the design template, not this file.
import { Fragment } from "react";
import { useDC } from "@/lib/dc";
import { Logic } from "./Signup.logic";

const CSS = "\nbody{margin:0;background:#0A0A0B}\na{color:#D4FF3F}a:hover{color:#E6FF85}\ninput::placeholder{color:#6B6B73}\ninput:focus,button:focus-visible,a:focus-visible{outline:2px solid #D4FF3F;outline-offset:2px}\n.pick:hover{border-color:#52525B!important}\n";

export function SignupView(props: Record<string, unknown>) {
  const V: any = useDC((props.Logic as any) || Logic, props);
  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      {" "}

{" "}
<div style={{ background: "#0A0A0B", color: "#FAFAF9", fontFamily: "Inter,system-ui,sans-serif", minHeight: "100vh" }}>{" "}
<header style={{ borderBottom: "1px solid #1F1F23" }}>{" "}
<div style={{ maxWidth: "1100px", margin: "0 auto", padding: "0 28px", boxSizing: "border-box", display: "flex", alignItems: "center", justifyContent: "space-between", gap: "16px", minHeight: "72px" }}>{" "}
<div style={{ display: "flex", alignItems: "center", gap: "12px" }}>{" "}
<img src="/brand/ansr-logo-white.png" alt="ANSR" style={{ height: "30px", width: "auto", display: "block" }} />
{" "}</div>
{" "}
<div style={{ display: "flex", alignItems: "center", gap: "14px" }}><span style={{ fontSize: "14px", color: "#A1A1AA" }}>{"Step "}{V.stepNum}{" of 5"}</span>
<span data-lang-slot style={{ display: "flex" }} /></div>
{" "}</div>
{" "}</header>
{" "}
<main style={{ maxWidth: "1100px", margin: "0 auto", padding: "48px 28px 80px", boxSizing: "border-box" }}>{" "}
<div style={{ display: "grid", gridTemplateColumns: "repeat(5,minmax(0,1fr))", gap: "8px", marginBottom: "40px" }} aria-hidden="true">{" "}
{(V.bars || []).map((b: any, __i0: number) => (<Fragment key={__i0}>{" "}
{b.done ? (<><span style={{ height: "4px", borderRadius: "4px", background: "#D4FF3F" }} /></>) : null}
{" "}
{b.todo ? (<><span style={{ height: "4px", borderRadius: "4px", background: "#232328" }} /></>) : null}
{" "}</Fragment>))}
{" "}</div>
{" "}
{V.s1 ? (<>{" "}
<div style={{ maxWidth: "560px" }}>{" "}
<p style={{ fontSize: "13px", letterSpacing: ".1em", textTransform: "uppercase", color: "#D4FF3F", fontWeight: "600", margin: "0 0 10px" }}>{V.introTag}</p>
{" "}
<h1 style={{ fontFamily: "'Space Grotesk',sans-serif", fontSize: "44px", lineHeight: "1.05", letterSpacing: "-.03em", fontWeight: "600", margin: "0 0 12px" }}>{V.introTitle}</h1>
{" "}
<p style={{ fontSize: "16px", color: "#A1A1AA", lineHeight: "1.6", margin: "0 0 28px" }}>{V.introText}</p>
{" "}
<div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>{" "}
<div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(200px,1fr))", gap: "14px" }}>{" "}
<label style={{ display: "flex", flexDirection: "column", gap: "6px", fontSize: "14px", color: "#A1A1AA" }}>{"Your name "}
<input type="text" autoComplete="name" value={V.fName} onChange={V.setName} placeholder="e.g. Aoife Byrne" style={{ minHeight: "48px", background: "#121214", border: "1px solid #2A2A2F", borderRadius: "12px", padding: "0 14px", color: "#FAFAF9", fontSize: "16px" }} />
{" "}</label>
{" "}
<label style={{ display: "flex", flexDirection: "column", gap: "6px", fontSize: "14px", color: "#A1A1AA" }}>{"Business name "}
<input type="text" autoComplete="organization" value={V.biz} onChange={V.setBiz} placeholder="e.g. Byrne Plumbing Ltd" style={{ minHeight: "48px", background: "#121214", border: "1px solid #2A2A2F", borderRadius: "12px", padding: "0 14px", color: "#FAFAF9", fontSize: "16px" }} />
{" "}</label>
{" "}</div>
{" "}
<label style={{ display: "flex", flexDirection: "column", gap: "6px", fontSize: "14px", color: "#A1A1AA" }}>{"Work email "}
<input type="email" autoComplete="email" value={V.fEmail} onChange={V.setEmail} placeholder="you@yourbusiness.ie" style={{ minHeight: "48px", background: "#121214", border: "1px solid #2A2A2F", borderRadius: "12px", padding: "0 14px", color: "#FAFAF9", fontSize: "16px" }} />
{" "}</label>
{" "}
<label style={{ display: "flex", flexDirection: "column", gap: "6px", fontSize: "14px", color: "#A1A1AA" }}>{"Mobile number "}
<input type="tel" autoComplete="tel" value={V.fMobile} onChange={V.setMobile} placeholder="+353 8…" style={{ minHeight: "48px", background: "#121214", border: "1px solid #2A2A2F", borderRadius: "12px", padding: "0 14px", color: "#FAFAF9", fontSize: "16px" }} />
{" "}</label>
{" "}
<label style={{ display: "flex", flexDirection: "column", gap: "6px", fontSize: "14px", color: "#A1A1AA" }}>{"Create a password "}
<input type="password" autoComplete="new-password" value={V.fPw} onChange={V.setPw} placeholder="8+ characters with letters and a number" style={{ minHeight: "48px", background: "#121214", border: "1px solid #2A2A2F", borderRadius: "12px", padding: "0 14px", color: "#FAFAF9", fontSize: "16px" }} />
{" "}</label>
{" "}
<label style={{ display: "flex", gap: "10px", alignItems: "flex-start", fontSize: "14px", color: "#A1A1AA", lineHeight: "1.5" }}><input type="checkbox" checked={V.fAgree} onChange={V.setAgree} style={{ width: "20px", height: "20px", marginTop: "1px", accentColor: "#D4FF3F" }} />
{" I agree to the ANSR "}
<a href="/legal/terms" style={{ fontWeight: "600", textDecoration: "none" }}>{"terms"}</a>
{" and "}
<a href="/legal/privacy" style={{ fontWeight: "600", textDecoration: "none" }}>{"privacy policy"}</a></label>
{" "}
{V.err1 ? (<><p role="alert" style={{ margin: "0", fontSize: "14px", color: "#FFB27A", fontWeight: "600" }}>{V.err1}</p></>) : null}
{" "}
<button onClick={V.createAccount} style={{ minHeight: "52px", borderRadius: "999px", border: "none", background: "#D4FF3F", color: "#0A0A0B", fontWeight: "600", fontSize: "16px", cursor: "pointer", fontFamily: "Inter,sans-serif", marginTop: "6px" }}>{"Create my account"}</button>
{" "}
<p style={{ fontSize: "14px", color: "#A1A1AA", margin: "6px 0 0", textAlign: "center" }}>{"Already have an account? "}
<a href="/login" style={{ fontWeight: "600", textDecoration: "none" }}>{"Log in"}</a></p>
{" "}</div>
{" "}</div>
{" "}</>) : null}
{" "}
{V.s2 ? (<>{" "}
<h1 style={{ fontFamily: "'Space Grotesk',sans-serif", fontSize: "44px", lineHeight: "1.05", letterSpacing: "-.03em", fontWeight: "600", margin: "0 0 12px" }}>{"What's your trade?"}</h1>
{" "}
<p style={{ fontSize: "16px", color: "#A1A1AA", lineHeight: "1.6", margin: "0 0 28px", maxWidth: "640px" }}>{"You'll get the setup page, dashboard and call rules made for your trade. This is set for your account."}</p>
{" "}
{(V.groups || []).map((g: any, __i1: number) => (<Fragment key={__i1}>{" "}
<p style={{ fontSize: "13px", color: "#D4FF3F", fontWeight: "600", margin: "22px 0 10px" }}>{g.name}</p>
{" "}
<div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(200px,1fr))", gap: "10px" }}>{" "}
{(g.items || []).map((t: any, __i2: number) => (<Fragment key={__i2}>{" "}
{t.on ? (<><button aria-pressed="true" onClick={t.pick} style={{ minHeight: "56px", textAlign: "left", padding: "0 16px", borderRadius: "14px", border: "2px solid #D4FF3F", background: "#1A1D0E", color: "#FAFAF9", fontSize: "15px", fontWeight: "600", cursor: "pointer", fontFamily: "Inter,sans-serif" }}>{t.label}</button></>) : null}
{" "}
{t.off ? (<><button className="pick" aria-pressed="false" onClick={t.pick} style={{ minHeight: "56px", textAlign: "left", padding: "0 16px", borderRadius: "14px", border: "1px solid #2A2A2F", background: "#121214", color: "#D4D4D8", fontSize: "15px", cursor: "pointer", fontFamily: "Inter,sans-serif" }}>{t.label}</button></>) : null}
{" "}</Fragment>))}
{" "}</div>
{" "}</Fragment>))}
{" "}
<div style={{ display: "flex", gap: "12px", marginTop: "32px", flexWrap: "wrap" }}>{" "}
<button onClick={V.back} style={{ minHeight: "52px", padding: "0 24px", borderRadius: "999px", border: "1px solid #3F3F46", background: "transparent", color: "#FAFAF9", fontWeight: "600", fontSize: "16px", cursor: "pointer", fontFamily: "Inter,sans-serif" }}>{"Back"}</button>
{" "}
<button onClick={V.next} style={{ minHeight: "52px", padding: "0 28px", borderRadius: "999px", border: "none", background: "#D4FF3F", color: "#0A0A0B", fontWeight: "600", fontSize: "16px", cursor: "pointer", fontFamily: "Inter,sans-serif" }}>{"Continue as "}{V.tradeLabel}</button>
{" "}</div>
{" "}</>) : null}
{" "}
{V.s3 ? (<>{" "}
<div style={{ maxWidth: "560px" }}>{" "}
<p style={{ fontSize: "13px", letterSpacing: ".1em", textTransform: "uppercase", color: "#D4FF3F", fontWeight: "600", margin: "0 0 10px" }}>{V.tradeLabel}</p>
{" "}
<h1 style={{ fontFamily: "'Space Grotesk',sans-serif", fontSize: "44px", lineHeight: "1.05", letterSpacing: "-.03em", fontWeight: "600", margin: "0 0 28px" }}>{"About your business."}</h1>
{" "}
<div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>{" "}
<label style={{ display: "flex", flexDirection: "column", gap: "6px", fontSize: "14px", color: "#A1A1AA" }}>{"Business name "}
<input value={V.biz} onChange={V.setBiz} placeholder="e.g. Byrne Steel Ltd" style={{ minHeight: "48px", background: "#121214", border: "1px solid #2A2A2F", borderRadius: "12px", padding: "0 14px", color: "#FAFAF9", fontSize: "16px" }} />
{" "}</label>
{" "}
<label style={{ display: "flex", flexDirection: "column", gap: "6px", fontSize: "14px", color: "#A1A1AA" }}>{"Business phone number (the one customers ring) "}
<input type="tel" value={V.fPhone} onChange={V.setPhone} placeholder="+353 ..." style={{ minHeight: "48px", background: "#121214", border: "1px solid #2A2A2F", borderRadius: "12px", padding: "0 14px", color: "#FAFAF9", fontSize: "16px" }} />
{" "}</label>
{" "}
<label style={{ display: "flex", flexDirection: "column", gap: "6px", fontSize: "14px", color: "#A1A1AA" }}>{"Website (optional, ANSR reads it) "}
<input value={V.fWeb} onChange={V.setWeb} placeholder="www.yourbusiness.ie" style={{ minHeight: "48px", background: "#121214", border: "1px solid #2A2A2F", borderRadius: "12px", padding: "0 14px", color: "#FAFAF9", fontSize: "16px" }} />
{" "}</label>
{" "}</div>
{" "}
<div style={{ display: "flex", gap: "12px", marginTop: "28px", flexWrap: "wrap" }}>{" "}
<button onClick={V.back} style={{ minHeight: "52px", padding: "0 24px", borderRadius: "999px", border: "1px solid #3F3F46", background: "transparent", color: "#FAFAF9", fontWeight: "600", fontSize: "16px", cursor: "pointer", fontFamily: "Inter,sans-serif" }}>{"Back"}</button>
{" "}
<button onClick={V.next} style={{ minHeight: "52px", padding: "0 28px", borderRadius: "999px", border: "none", background: "#D4FF3F", color: "#0A0A0B", fontWeight: "600", fontSize: "16px", cursor: "pointer", fontFamily: "Inter,sans-serif" }}>{"Continue to payment"}</button>
{" "}</div>
{" "}</div>
{" "}</>) : null}
{" "}
{V.s4 ? (<>{" "}
<div style={{ maxWidth: "760px" }}>{" "}
<h1 style={{ fontFamily: "'Space Grotesk',sans-serif", fontSize: "44px", lineHeight: "1.05", letterSpacing: "-.03em", fontWeight: "600", margin: "0 0 12px" }}>{"Choose your plan."}</h1>
{" "}
<p style={{ fontSize: "16px", color: "#A1A1AA", lineHeight: "1.6", margin: "0 0 24px" }}>{"Prices include VAT and come with minutes included every month. Extra minutes come from prepaid credit you top up from €10, with auto top-up if you want it, so there is never a surprise bill. Pay monthly, cancel any time. Try it free first: 24 hours or 60 minutes of calls, no card needed. Your ANSR phone number is set up straight away."}</p>
{" "}
<div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(260px,1fr))", gap: "14px" }}>{" "}
{(V.plans || []).map((p: any, __i3: number) => (<Fragment key={__i3}>{" "}
{p.on ? (<>{" "}
<button aria-pressed="true" onClick={p.pick} style={{ textAlign: "left", borderRadius: "20px", border: "2px solid #D4FF3F", background: "#1A1D0E", color: "#FAFAF9", padding: "22px", cursor: "pointer", fontFamily: "Inter,sans-serif", display: "flex", flexDirection: "column", gap: "10px" }}>{" "}
<span style={{ fontSize: "18px", fontWeight: "600" }}>{p.name}</span>
{" "}
<span style={{ fontFamily: "'Space Grotesk',sans-serif", fontSize: "40px", fontWeight: "600" }}>{p.price}
<span style={{ fontFamily: "Inter,sans-serif", fontSize: "14px", color: "#A1A1AA", fontWeight: "400" }}>{" / month incl. VAT"}</span></span>
{" "}
<span style={{ fontSize: "14px", fontWeight: "600", color: "#D4FF3F" }}>{p.mins}</span>
{" "}
<span style={{ fontSize: "14px", color: "#D4D4D8", lineHeight: "1.5" }}>{p.what}</span>
{" "}</button>
{" "}</>) : null}
{" "}
{p.off ? (<>{" "}
<button aria-pressed="false" onClick={p.pick} className="pick" style={{ textAlign: "left", borderRadius: "20px", border: "1px solid #2A2A2F", background: "#121214", color: "#FAFAF9", padding: "22px", cursor: "pointer", fontFamily: "Inter,sans-serif", display: "flex", flexDirection: "column", gap: "10px" }}>{" "}
<span style={{ fontSize: "18px", fontWeight: "600" }}>{p.name}</span>
{" "}
<span style={{ fontFamily: "'Space Grotesk',sans-serif", fontSize: "40px", fontWeight: "600" }}>{p.price}
<span style={{ fontFamily: "Inter,sans-serif", fontSize: "14px", color: "#A1A1AA", fontWeight: "400" }}>{" / month incl. VAT"}</span></span>
{" "}
<span style={{ fontSize: "14px", fontWeight: "600", color: "#D4FF3F" }}>{p.mins}</span>
{" "}
<span style={{ fontSize: "14px", color: "#A1A1AA", lineHeight: "1.5" }}>{p.what}</span>
{" "}</button>
{" "}</>) : null}
{" "}</Fragment>))}
{" "}</div>
{" "}
{V.showTrial ? (<>{" "}
<div style={{ display: "flex", alignItems: "center", gap: "14px", marginTop: "20px", background: "#121214", border: "1px solid #232328", borderRadius: "16px", padding: "16px 18px" }}>{" "}
{V.trial ? (<>{" "}
<button role="switch" aria-checked="true" aria-label="Start with the free trial: on" onClick={V.toggleTrial} style={{ flex: "none", width: "48px", height: "28px", borderRadius: "999px", border: "none", background: "#D4FF3F", padding: "3px", cursor: "pointer", display: "flex", justifyContent: "flex-end" }}><span style={{ width: "22px", height: "22px", borderRadius: "50%", background: "#0A0A0B" }} /></button>
{" "}</>) : null}
{" "}
{V.noTrial ? (<>{" "}
<button role="switch" aria-checked="false" aria-label="Start with the free trial: off" onClick={V.toggleTrial} style={{ flex: "none", width: "48px", height: "28px", borderRadius: "999px", border: "1px solid #3F3F46", background: "#1C1C20", padding: "3px", cursor: "pointer", display: "flex", justifyContent: "flex-start", boxSizing: "border-box" }}><span style={{ width: "20px", height: "20px", borderRadius: "50%", background: "#71717A" }} /></button>
{" "}</>) : null}
{" "}
<div><p style={{ margin: "0", fontSize: "15px", fontWeight: "600" }}>{"Start with a free trial: 24 hours or 60 minutes"}</p>
<p style={{ margin: "3px 0 0", fontSize: "13px", color: "#A1A1AA" }}>{V.trialNote}</p></div>
{" "}</div>
{" "}</>) : null}
{" "}
<div style={{ display: "flex", gap: "12px", marginTop: "20px", flexWrap: "wrap", alignItems: "center" }}>{" "}
<button onClick={V.back} style={{ minHeight: "52px", padding: "0 24px", borderRadius: "999px", border: "1px solid #3F3F46", background: "transparent", color: "#FAFAF9", fontWeight: "600", fontSize: "16px", cursor: "pointer", fontFamily: "Inter,sans-serif" }}>{"Back"}</button>
{" "}
<button onClick={V.finish} style={{ minHeight: "52px", padding: "0 28px", borderRadius: "999px", border: "none", background: "#D4FF3F", color: "#0A0A0B", fontWeight: "600", fontSize: "16px", cursor: "pointer", fontFamily: "Inter,sans-serif" }}>{V.payLabel}</button>
{" "}
{V.err4 ? (<><p role="alert" style={{ margin: "0", fontSize: "14px", color: "#FFB27A", fontWeight: "600", width: "100%" }}>{V.err4}</p></>) : null}
{" "}</div>
{" "}
<p style={{ fontSize: "13px", color: "#8B8B93", margin: "14px 0 0" }}>{"You'll go to Stripe's secure checkout to pay by card or SEPA Direct Debit, then come straight back here."}</p>
{" "}</div>
{" "}</>) : null}
{" "}
{V.s5 ? (<>{" "}
<div style={{ maxWidth: "720px" }}>{" "}
<span style={{ width: "56px", height: "56px", borderRadius: "16px", background: "#D4FF3F", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: "24px" }}><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#0A0A0B" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2" />
<path d="M8 11V7a4 4 0 0 1 8 0v4" /></svg></span>
{" "}
<h1 style={{ fontFamily: "'Space Grotesk',sans-serif", fontSize: "44px", lineHeight: "1.05", letterSpacing: "-.03em", fontWeight: "600", margin: "0 0 14px" }}>{V.headline}</h1>
{" "}
<p style={{ fontSize: "17px", color: "#A1A1AA", lineHeight: "1.6", margin: "0 0 22px" }}>{V.paidLine}{". Your business gets its own Irish ANSR number."}</p>
{" "}
<div style={{ background: "#121214", border: "1px solid #D4FF3F", borderRadius: "20px", padding: "22px", marginBottom: "18px" }}>{" "}
<p style={{ margin: "0 0 10px", fontSize: "12px", letterSpacing: ".08em", textTransform: "uppercase", color: "#D4FF3F", fontWeight: "600" }}>{"Your ANSR number"}</p>
{" "}
<p style={{ margin: "0", fontFamily: "'Space Grotesk',sans-serif", fontSize: "40px", fontWeight: "600", letterSpacing: ".02em" }}>{V.numberShow}</p>
{" "}
<p style={{ margin: "6px 0 14px", fontSize: "13px", color: "#8B8B93" }}>{V.numNote}</p>
{" "}
<p style={{ margin: "0", fontSize: "14px", color: "#A1A1AA", lineHeight: "1.5" }}>{"An Irish landline number. You divert your usual number to it, so your callers keep ringing the number they know."}</p>
{" "}</div>
{" "}
<div style={{ background: "#121214", border: "1px solid #232328", borderRadius: "20px", padding: "22px", marginBottom: "18px" }}>{" "}
<p style={{ margin: "0 0 6px", fontSize: "16px", fontWeight: "600" }}>{"Send your calls to ANSR"}</p>
{" "}
<p style={{ margin: "0 0 14px", fontSize: "14px", color: "#A1A1AA", lineHeight: "1.5" }}>{"Keep your own number. Divert it to your ANSR number, or give customers the new number directly. On most mobiles, dial:"}</p>
{" "}
<div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(200px,1fr))", gap: "10px" }}>{" "}
<div style={{ background: "#0A0A0B", border: "1px solid #232328", borderRadius: "12px", padding: "12px" }}><p style={{ margin: "0", fontSize: "13px", color: "#8B8B93" }}>{"When you don't answer"}</p>
<p style={{ margin: "4px 0 0", fontSize: "15px", fontWeight: "600" }}>{"**61*"}{V.numberDial}{"#"}</p></div>
{" "}
<div style={{ background: "#0A0A0B", border: "1px solid #232328", borderRadius: "12px", padding: "12px" }}><p style={{ margin: "0", fontSize: "13px", color: "#8B8B93" }}>{"When you're busy"}</p>
<p style={{ margin: "4px 0 0", fontSize: "15px", fontWeight: "600" }}>{"**67*"}{V.numberDial}{"#"}</p></div>
{" "}
<div style={{ background: "#0A0A0B", border: "1px solid #232328", borderRadius: "12px", padding: "12px" }}><p style={{ margin: "0", fontSize: "13px", color: "#8B8B93" }}>{"All calls, all the time"}</p>
<p style={{ margin: "4px 0 0", fontSize: "15px", fontWeight: "600" }}>{"**21*"}{V.numberDial}{"#"}</p></div>
{" "}</div>
{" "}
<p style={{ margin: "16px 0 6px", fontSize: "14px", fontWeight: "600" }}>{"Or do it in your phone's settings"}</p>
{" "}
<p style={{ margin: "0 0 4px", fontSize: "14px", color: "#A1A1AA", lineHeight: "1.5" }}><b style={{ color: "#FAFAF9" }}>{"iPhone:"}</b>
{" Settings → Apps → Phone → Call Forwarding → turn it on → enter your ANSR number. This sends every call to ANSR."}</p>
{" "}
<p style={{ margin: "0", fontSize: "14px", color: "#A1A1AA", lineHeight: "1.5" }}><b style={{ color: "#FAFAF9" }}>{"Android:"}</b>
{" open the Phone app → ⋮ (top right) → Settings → Calls or Supplementary services → Call forwarding → Voice calls → pick when (for example \"When unanswered\") → enter your ANSR number. Menu names vary a little by phone."}</p>
{" "}
<p style={{ margin: "12px 0 0", fontSize: "13px", color: "#8B8B93" }}>{"For a landline, ask your phone provider to divert to this number. You can test it straight away by ringing your own number."}</p>
{" "}</div>
{" "}
<p style={{ fontSize: "15px", color: "#A1A1AA", lineHeight: "1.6", margin: "0 0 18px" }}>{"Your "}{V.tradeLower}{" workspace is private: your setup, prices, calls, recordings and calendar can only be seen by you and the people you invite."}</p>
{" "}
<div style={{ background: "#121214", border: "1px solid #232328", borderRadius: "16px", padding: "18px 20px", display: "flex", flexDirection: "column", gap: "12px", marginBottom: "28px" }}>{" "}
<p style={{ margin: "0", fontSize: "15px", display: "flex", gap: "10px" }}><span style={{ color: "#D4FF3F" }}>{"✓"}</span>
{"Your own ANSR phone number"}</p>
{" "}
<p style={{ margin: "0", fontSize: "15px", display: "flex", gap: "10px" }}><span style={{ color: "#D4FF3F" }}>{"✓"}</span>
{"Your "}{V.tradeLower}{" knowledge base: details, prices, answers and call rules to fill in"}</p>
{" "}
<p style={{ margin: "0", fontSize: "15px", display: "flex", gap: "10px" }}><span style={{ color: "#D4FF3F" }}>{"✓"}</span>
{"Your own dashboard, calendar and call recordings"}</p>
{" "}
<p style={{ margin: "0", fontSize: "15px", display: "flex", gap: "10px" }}><span style={{ color: "#D4FF3F" }}>{"✓"}</span>
{"ANSR support can only see your calls if you give permission"}</p>
{" "}</div>
{" "}
{V.elitePicked ? (<>{" "}
<div style={{ background: "#121214", border: "2px solid #D4FF3F", borderRadius: "20px", padding: "22px", marginBottom: "18px" }}>{" "}
<p style={{ margin: "0 0 6px", fontSize: "12px", letterSpacing: ".08em", textTransform: "uppercase", color: "#D4FF3F", fontWeight: "600" }}>{"Elite · last step"}</p>
{" "}
<p style={{ margin: "0 0 6px", fontSize: "18px", fontWeight: "600" }}>{"Set up card payments"}</p>
{" "}
<p style={{ margin: "0 0 16px", fontSize: "14px", color: "#A1A1AA", lineHeight: "1.5" }}>{"So ANSR can take deposits on calls, paid straight into your bank. It takes about 5 minutes and stays inside ANSR: have your bank details (IBAN) and photo ID ready."}</p>
{" "}
<div style={{ display: "flex", gap: "12px", flexWrap: "wrap", alignItems: "center" }}>{" "}
<a href="/app/payments?setup=1" style={{ display: "inline-flex", alignItems: "center", minHeight: "48px", padding: "0 22px", borderRadius: "999px", background: "#D4FF3F", color: "#0A0A0B", fontWeight: "600", fontSize: "15px", textDecoration: "none" }}>{"Set up card payments"}</a>
{" "}
<span style={{ fontSize: "13px", color: "#8B8B93" }}>{"Or finish later from Payments in your dashboard."}</span>
{" "}</div>
{" "}</div>
{" "}</>) : null}
{" "}
<div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>{" "}
<a href="/app/setup" style={{ display: "inline-flex", alignItems: "center", minHeight: "52px", padding: "0 26px", borderRadius: "999px", background: "#D4FF3F", color: "#0A0A0B", fontWeight: "600", fontSize: "16px", textDecoration: "none" }}>{"Open my knowledge base"}</a>
{" "}
<a href="/app" style={{ display: "inline-flex", alignItems: "center", minHeight: "52px", padding: "0 26px", borderRadius: "999px", border: "1px solid #3F3F46", color: "#FAFAF9", fontWeight: "600", fontSize: "16px", textDecoration: "none" }}>{"Go to my dashboard"}</a>
{" "}</div>
{" "}
<p style={{ margin: "18px 0 0", fontSize: "15px", color: "#A1A1AA" }}>{"Want a hand? "}
<a href="/app/setup#setup-call" style={{ color: "#D4FF3F", fontWeight: "600" }}>{"Book a free 10-minute setup call"}</a>
{" and we'll ring you to set up call forwarding with you."}</p>
{" "}</div>
{" "}</>) : null}
{" "}</main>
{" "}</div>
{" "}
    </>
  );
}
