import { CalendarConnect } from "@/components/app/calendar-connect";
import { createFileRoute, Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Field } from "@/components/field";
import { useState } from "react";
import { useAppStore, useSessionUser } from "@/lib/store";
import { tradeOf } from "@/lib/ansr/account";
import { TRADES } from "@/lib/ansr/trade-list";

export const Route = createFileRoute("/app/settings")({ component: Settings });

function Settings() {
  const user = useSessionUser()!;
  const update = useAppStore((s) => s.updateUser);

  function saveProfile(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    update(user.id, {
      name: String(fd.get("name") ?? user.name),
      company: String(fd.get("company") ?? user.company),
      brandColor: String(fd.get("brand") ?? user.brandColor),
    });
    toast.success("Profile saved");
  }

  function savePassword(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const next = String(fd.get("password") ?? "");
    if (next.length < 6) {
      toast.error("Use at least six characters.");
      return;
    }
    update(user.id, { password: next });
    toast.success("Password updated");
    e.currentTarget.reset();
  }

  return (
    <>
      <div className="mt-8">
        <CalendarConnect />
      </div>

      <TradeSetting />

      <div className="mt-8 rounded-2xl border bg-card p-5">
        <h2 className="font-medium">What ANSR knows about you</h2>
        <p className="mt-1 text-sm text-muted">
          Your business details, prices, answers and call rules live in your knowledge base.
        </p>
        <Link to="/app/setup" className="mt-3 inline-block text-sm font-medium text-accent hover:underline">
          Open your knowledge base
        </Link>
      </div>

    <div className="max-w-xl space-y-12">
      <h1 className="text-2xl font-medium tracking-tight">Settings</h1>
      <form onSubmit={saveProfile} className="space-y-4">
        <h2 className="text-sm font-medium">Profile</h2>
        <Field id="name" label="Name">
          <Input id="name" name="name" defaultValue={user.name} />
        </Field>
        <Field id="email" label="Login email" hint="The email you signed up and log in with.">
          <Input id="email" value={user.email} readOnly />
        </Field>
        <Field id="company" label="Company">
          <Input id="company" name="company" defaultValue={user.company} />
        </Field>
        <Field id="brand" label="Brand colour" hint="Used on your dashboard chrome.">
          <Input id="brand" name="brand" defaultValue={user.brandColor} />
        </Field>
        <Button type="submit">Save profile</Button>
      </form>

      <section className="space-y-3">
        <h2 className="text-sm font-medium">Notifications</h2>
        <Row
          label="Email summaries"
          checked={user.notifyEmail}
          onChange={(v) => {
            update(user.id, { notifyEmail: v });
            toast.success("Saved");
          }}
        />
        <Row
          label="Urgent call alerts by email"
          checked={user.notifySms}
          onChange={(v) => {
            update(user.id, { notifySms: v });
            toast.success("Saved");
          }}
        />
        <Row
          label="Weekly digest"
          checked={user.notifyWeekly}
          onChange={(v) => {
            update(user.id, { notifyWeekly: v });
            toast.success("Saved");
          }}
        />
      </section>

      <form onSubmit={savePassword} className="space-y-4">
        <h2 className="text-sm font-medium">Password</h2>
        <Field id="password" label="New password">
          <Input id="password" name="password" type="password" autoComplete="new-password" />
        </Field>
        <Button type="submit" variant="outline">
          Update password
        </Button>
      </form>
    </div>
    </>
  );
}

function Row({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between rounded-xl border border-line px-4 py-3">
      <span className="text-sm">{label}</span>
      <Switch checked={checked} onCheckedChange={onChange} aria-label={label} />
    </div>
  );
}

/** Switch trade. Business details stay; each trade's prices and answers are kept, so switching back restores them. */
function TradeSetting() {
  const user = useSessionUser()!;
  const update = useAppStore((s) => s.updateUser);
  const current = tradeOf(user);
  const [pick, setPick] = useState(current);
  const groups = [...new Set(TRADES.map((t) => t.group))];
  const label = (id: string) => TRADES.find((t) => t.id === id)?.label ?? id;
  return (
    <div className="mt-8 rounded-2xl border bg-card p-5">
      <h2 className="font-medium">Your trade</h2>
      <p className="mt-1 text-sm text-muted">
        Sets the questions, price list and call rules in your knowledge base, and how ANSR talks about your business. Your business details always stay. Answers you've given for a trade are kept, so you can switch back.
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <label htmlFor="trade" className="sr-only">Trade</label>
        <select
          id="trade"
          value={pick}
          onChange={(e) => setPick(e.target.value)}
          className="min-h-[44px] min-w-0 flex-1 rounded-xl border bg-background px-3 text-sm"
        >
          {groups.map((g) => (
            <optgroup key={g} label={g}>
              {TRADES.filter((t) => t.group === g).map((t) => (
                <option key={t.id} value={t.id}>{t.label}</option>
              ))}
            </optgroup>
          ))}
        </select>
        <Button
          type="button"
          disabled={pick === current}
          onClick={() => {
            update(user.id, { trade: pick, industry: pick });
            toast.success(`Trade changed to ${label(pick)}`);
          }}
        >
          Change trade
        </Button>
      </div>
      {pick === current ? null : (
        <p className="mt-2 text-sm text-muted">From {label(current)} to {label(pick)}. Your knowledge base will show the {label(pick).toLowerCase()} questions and price list.</p>
      )}
    </div>
  );
}
