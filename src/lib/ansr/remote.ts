import { supabase } from "@/lib/supabase";
import type { User } from "@/lib/types";

/**
 * Saves changes to a real (Supabase) account. Only the fields a customer may
 * change are sent; plans, balances and numbers are changed by the server.
 * Returns an error message, or null when everything saved.
 */
export async function saveAccountPatch(user: User, patch: Partial<User>): Promise<string | null> {
  if (user.source !== "supabase") return null;
  const errors: string[] = [];
  const run = async (p: PromiseLike<{ error: { message: string } | null }>) => {
    const { error } = await p;
    if (error) errors.push(error.message);
  };

  const profile: Record<string, unknown> = {};
  if (patch.name !== undefined) profile.full_name = patch.name;
  if (patch.mobile !== undefined) profile.mobile = patch.mobile;
  if (Object.keys(profile).length) await run(supabase.from("profiles").update(profile).eq("id", user.id));

  if (user.businessId) {
    const business: Record<string, unknown> = {};
    if (patch.company !== undefined) business.name = patch.company;
    if (patch.phone !== undefined) business.business_phone = patch.phone;
    if (patch.website !== undefined) business.website = patch.website;
    if (Object.keys(business).length) await run(supabase.from("businesses").update(business).eq("id", user.businessId));

    if (patch.retentionDays !== undefined || patch.shareForTraining !== undefined) {
      await run(
        supabase.rpc("update_privacy_settings", {
          p_business: user.businessId,
          p_retention_days: patch.retentionDays ?? user.retentionDays ?? 90,
          p_share_for_training: patch.shareForTraining ?? user.shareForTraining ?? true,
        }),
      );
    }

    if (patch.kb !== undefined) {
      await run(
        supabase
          .from("knowledge_bases")
          .update({ data: patch.kb, updated_at: new Date().toISOString() })
          .eq("business_id", user.businessId),
      );
    }

    if (patch.credit !== undefined) {
      const c = patch.credit;
      await run(
        supabase.rpc("update_credit_settings", {
          p_business: user.businessId,
          p_auto_topup: c.auto,
          p_pack_cents: Math.round(c.pack * 100),
          p_monthly_limit_cents: Math.round(c.limit * 100),
        }),
      );
    }
  }

  if (patch.password !== undefined && patch.password) {
    const { error } = await supabase.auth.updateUser({ password: patch.password });
    if (error) errors.push(error.message);
  }
  return errors.length ? errors.join(" ") : null;
}
