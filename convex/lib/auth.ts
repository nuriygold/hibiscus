import { QueryCtx, MutationCtx } from "../_generated/server";
import { Id } from "../_generated/dataModel";
import { ConvexError } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";

type Ctx = QueryCtx | MutationCtx;

// ─── App-level (userRoles) ────────────────────────────────────────────────────
// Answers: "what can this user do in the platform?"
// superadmin → your internal team, bypasses org checks
// user       → regular user, can create orgs and use the app

/**
 * Returns the authenticated user or throws Unauthorized.
 */
export async function requireUser(ctx: Ctx) {
  const userId = await getAuthUserId(ctx);
  if (!userId) throw new ConvexError("Unauthorized");
  const user = await ctx.db.get(userId);
  if (!user) throw new ConvexError("User not found");
  return user;
}

/**
 * Returns the app-level role for a user. Defaults to "user".
 */
export async function getAppRole(ctx: Ctx, userId: Id<"users">) {
  const record = await ctx.db
    .query("userRoles")
    .withIndex("by_user", q => q.eq("userId", userId))
    .first();
  return record?.role ?? "user";
}

/**
 * Requires the current user to be a superadmin (your internal team).
 * Use this to protect internal/admin-only platform functions.
 */
export async function requireSuperadmin(ctx: Ctx) {
  const user = await requireUser(ctx);
  const role = await getAppRole(ctx, user._id);
  if (role !== "superadmin") throw new ConvexError("Forbidden: superadmin only");
  return user;
}

// ─── Org-level (orgMembers) ───────────────────────────────────────────────────
// Answers: "what can this user do inside a specific org?"
// owner  → created the org, full control including deletion
// admin  → full control, can manage members and settings
// member → can create and edit data within the org
// viewer → read-only access

/**
 * Requires the current user to be a member of the given org with one of the allowed roles.
 * Superadmins bypass this check and always have access.
 */
export async function requireOrgRole(
  ctx: Ctx,
  organizationId: Id<"organizations">,
  roles: Array<"owner" | "admin" | "member" | "viewer">
) {
  const user = await requireUser(ctx);

  // Superadmins bypass org role checks
  const appRole = await getAppRole(ctx, user._id);
  if (appRole === "superadmin") return { user, membership: null, isSuperadmin: true };

  const membership = await ctx.db
    .query("orgMembers")
    .withIndex("by_org_user", q =>
      q.eq("organizationId", organizationId).eq("userId", user._id)
    )
    .first();

  if (!membership) {
    throw new ConvexError("Forbidden: insufficient organization permissions");
  }

  // Owners always have access regardless of the requested roles
  if (membership.role !== "owner" && !roles.includes(membership.role)) {
    throw new ConvexError("Forbidden: insufficient organization permissions");
  }

  return { user, membership, isSuperadmin: false };
}

/**
 * Returns the org membership for the current user, or null if not a member.
 */
export async function getOrgMembership(ctx: Ctx, organizationId: Id<"organizations">) {
  const userId = await getAuthUserId(ctx);
  if (!userId) return null;
  return await ctx.db
    .query("orgMembers")
    .withIndex("by_org_user", q =>
      q.eq("organizationId", organizationId).eq("userId", userId)
    )
    .first();
}

// ─── Email (Resend API) ──────────────────────────────────────────────────────
// Direct Resend API helper for use in auth provider callbacks (no Convex ctx).
// For emails from mutations/actions, use the Resend component in convex/emails.ts instead.

export async function sendAuthEmail({
  to,
  subject,
  html,
}: {
  to: string;
  subject: string;
  html: string;
}) {

  const apiKey = process.env.AUTH_RESEND_API_KEY
  const from = process.env.AUTH_RESEND_FROM_EMAIL

  if (!apiKey || !from) {
    console.warn("Missing Resend API key or from email. Set AUTH_RESEND_API_KEY and AUTH_RESEND_FROM_EMAIL in your environment variables to enable email sending.");
    return;
  }

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.AUTH_RESEND_API_KEY}`,
    },
    body: JSON.stringify({
      from,
      to: [to],
      subject,
      html,
    }),
  });
  if (!res.ok) {
    throw new Error(`Failed to send email: ${await res.text()}`);
  }
}
