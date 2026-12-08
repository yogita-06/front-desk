import { createSupabaseServerClient, isSupabaseServerConfigured } from "@/lib/supabase/server";
import { getBusinessBySlugOrId } from "@/lib/data/repository";

/**
 * Verifies whether the current caller is authorized to mutate data for `businessId`.
 * - For non-demo businesses when Supabase Auth is configured: requires an authenticated user.
 * - For the isolated portfolio demo business ("ComfortPro Home Services"): allows safe demo interaction.
 */
export async function authorizeBusinessAccess(
  businessId: string
): Promise<{ authorized: boolean; userId?: string; isDemo: boolean }> {
  const business = await getBusinessBySlugOrId(businessId);
  const isDemo = business?.is_demo ?? true;

  if (!isSupabaseServerConfigured()) {
    return { authorized: isDemo, isDemo };
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = (await supabase?.auth.getUser()) ?? { data: { user: null } };

  if (user) {
    return { authorized: true, userId: user.id, isDemo };
  }

  return { authorized: isDemo, isDemo };
}
