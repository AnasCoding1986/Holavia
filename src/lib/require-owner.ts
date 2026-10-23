import { createMiddleware } from "@tanstack/react-start";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

/**
 * Server guard for every dashboard server function.
 * Builds on requireSupabaseAuth (valid bearer session), then checks the
 * owner role through has_role() as the signed-in user. Rejects otherwise.
 *
 * Usage: createServerFn({ method: "POST" }).middleware([requireOwner])...
 */
export const requireOwner = createMiddleware({ type: "function" })
  .middleware([requireSupabaseAuth])
  .server(async ({ next, context }) => {
    const { data: isOwner, error } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "owner",
    });
    if (error || isOwner !== true) {
      throw new Response("Forbidden", { status: 403 });
    }
    return next({ context: { isOwner: true as const } });
  });
