import { createFileRoute, Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Field } from "@/components/field";
import { useAppStore, useSessionUser } from "@/lib/store";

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
      <div className="mt-8 rounded-2xl border bg-card p-5">
        <h2 className="font-medium">Calendar</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Connect a calendar so the receptionist can check availability and book appointments.
        </p>
        <div className="mt-4 space-y-3">
          <Button variant="outline" className="w-full justify-start" asChild>
            <a href="https://accounts.google.com/o/oauth2/v2/auth?client_id=YOUR_GOOGLE_CLIENT_ID&redirect_uri=https://ansrmycall.com/api/google/callback&response_type=code&scope=https://www.googleapis.com/auth/calendar&access_type=offline&prompt=consent">
              Connect Google Calendar
            </a>
          </Button>
          <Button variant="outline" className="w-full justify-start" asChild>
            <Link to="/app/calendar">Use ANSR Calendar Booking</Link>
          </Button>
        </div>
      </div>

      <div className="mt-8 rounded-2xl border bg-card p-5">
        <h2 className="font-medium">Company brief</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          This is what the receptionist knows about you. Save it before your number is assigned.
        </p>
        <form className="mt-4 space-y-3" onSubmit={(e) => {
          e.preventDefault();
          const fd = new FormData(e.currentTarget);
          useAppStore.getState().updateUser(session.id, {
            description: String(fd.get("description") ?? ""),
            website: String(fd.get("website") ?? ""),
            hours: String(fd.get("hours") ?? ""),
            briefSaved: true,
          });
          toast.success("Brief saved. Admin can now assign your number.");
        }}>
          <Field id="description" label="What do you do?">
            <Textarea id="description" name="description" rows={3} defaultValue={session?.description || ""} placeholder="Short description of the business" required />
          </Field>
          <Field id="website" label="Website (optional)">
            <Input id="website" name="website" defaultValue={session?.website || ""} placeholder="https://..." />
          </Field>
          <Field id="hours" label="Opening hours">
            <Input id="hours" name="hours" defaultValue={session?.hours || ""} placeholder="Mon–Fri 9–5, Sat 10–2" required />
          </Field>
          <Button type="submit">Save brief</Button>
        </form>
      </div>

    <div className="max-w-xl space-y-12">
      <h1 className="text-2xl font-medium tracking-tight">Settings</h1>
      <form onSubmit={saveProfile} className="space-y-4">
        <h2 className="text-sm font-medium">Profile</h2>
        <Field id="name" label="Name">
          <Input id="name" name="name" defaultValue={user.name} />
        </Field>
        <Field id="email" label="Email">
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
          label="SMS alerts"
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
