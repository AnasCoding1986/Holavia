import { supabase } from "@/integrations/supabase/client";

/** Client-side owner check. RLS and requireOwner remain the real protection. */
export async function checkCurrentUserIsOwner(): Promise<
  { status: "signed-out" } | { status: "not-owner" } | { status: "owner"; email: string }
> {
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return { status: "signed-out" };
  const { data: isOwner, error: roleError } = await supabase.rpc("has_role", {
    _user_id: data.user.id,
    _role: "owner",
  });
  if (roleError || isOwner !== true) return { status: "not-owner" };
  return { status: "owner", email: data.user.email ?? "" };
}
