import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Field } from "@/components/field";
import { useAppStore } from "@/lib/store";
import { planLabel } from "@/lib/utils";
import type { Plan } from "@/lib/types";

export const Route = createFileRoute("/admin/clients/")({ component: Clients });

function Clients() {
  const allUsers = useAppStore((s) => s.users);
  const users = allUsers.filter((u) => u.role === "customer");
  const agents = useAppStore((s) => s.agents);
  const createCustomer = useAppStore((s) => s.createCustomer);
  const [q, setQ] = useState("");
  const [plan, setPlan] = useState<"all" | Plan>("all");
  const [open, setOpen] = useState(false);

  const rows = useMemo(() => {
    return users.filter((u) => {
      if (plan !== "all" && u.plan !== plan) return false;
      const s = q.trim().toLowerCase();
      if (!s) return true;
      return (
        u.company.toLowerCase().includes(s) ||
        u.name.toLowerCase().includes(s) ||
        u.email.toLowerCase().includes(s)
      );
    });
  }, [users, q, plan]);

  function onCreate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const result = createCustomer({
      name: String(fd.get("name") ?? ""),
      company: String(fd.get("company") ?? ""),
      email: String(fd.get("email") ?? ""),
      password: String(fd.get("password") ?? ""),
      plan: (String(fd.get("plan") ?? "pro") as Plan) || "pro",
    });
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success("Dashboard created. They can sign in with those details.");
    setOpen(false);
    e.currentTarget.reset();
  }

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-medium tracking-tight">Clients</h1>
          <p className="mt-1 text-sm text-muted">
            Create a dashboard, set the email and password, and they sign in to their own desk.
          </p>
        </div>
        <Button onClick={() => setOpen((v) => !v)}>{open ? "Cancel" : "New customer"}</Button>
      </div>

      {open ? (
        <form onSubmit={onCreate} className="mt-6 grid gap-4 rounded-2xl border border-line p-5 sm:grid-cols-2">
          <Field id="name" label="Name">
            <Input id="name" name="name" required />
          </Field>
          <Field id="company" label="Company">
            <Input id="company" name="company" required />
          </Field>
          <Field id="email" label="Email (username)">
            <Input id="email" name="email" type="email" required autoComplete="off" />
          </Field>
          <Field id="password" label="Password">
            <Input id="password" name="password" type="text" required autoComplete="off" />
          </Field>
          <Field id="plan" label="Plan">
            <select
              id="plan"
              name="plan"
              defaultValue="pro"
              className="h-10 w-full rounded-md border border-line bg-background px-3 text-sm"
            >
              <option value="pro">Pro — full dashboard</option>
              <option value="starter">Starter</option>
              <option value="enterprise">Enterprise</option>
              <option value="trial">Trial</option>
            </select>
          </Field>
          <div className="flex items-end">
            <Button type="submit" className="w-full">Create dashboard</Button>
          </div>
        </form>
      ) : null}

      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        <Input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search company, name, email"
          aria-label="Search clients"
          className="sm:max-w-xs"
        />
        <div className="flex flex-wrap gap-1">
          {(["all", "trial", "starter", "pro", "enterprise"] as const).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPlan(p)}
              className={
                plan === p
                  ? "rounded-full bg-foreground px-3 py-1.5 text-xs text-background"
                  : "rounded-full px-3 py-1.5 text-xs text-muted hover:bg-mist"
              }
            >
              {p === "all" ? "All" : planLabel(p)}
            </button>
          ))}
        </div>
      </div>
      <div className="mt-4 overflow-hidden rounded-2xl border border-line">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-line text-xs text-muted">
            <tr>
              <th className="px-4 py-3 font-medium">Company</th>
              <th className="hidden px-4 py-3 font-medium sm:table-cell">Plan</th>
              <th className="px-4 py-3 font-medium">Agent</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((u) => {
              const agent = agents.find((a) => a.clientId === u.id);
              return (
                <tr key={u.id} className="border-b border-line last:border-0">
                  <td className="px-4 py-3">
                    <Link to="/admin/clients/$id" params={{ id: u.id }} className="font-medium hover:underline">
                      {u.company}
                    </Link>
                    <p className="text-xs text-muted">{u.email}</p>
                  </td>
                  <td className="hidden px-4 py-3 sm:table-cell">
                    <Badge variant="outline">{planLabel(u.plan)}</Badge>
                  </td>
                  <td className="px-4 py-3 text-muted">{agent?.status ?? "—"}</td>
                </tr>
              );
            })}
            {rows.length === 0 ? (
              <tr>
                <td colSpan={3} className="px-4 py-8 text-center text-sm text-muted">
                  No clients yet. Create one above.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}
