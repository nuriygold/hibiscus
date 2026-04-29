import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { requireUser, requireOrgRole } from "./lib/auth";
import { getAuthUserId } from "@convex-dev/auth/server";

export const create = mutation({
  args: { name: v.string(), slug: v.string() },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const existing = await ctx.db
      .query("organizations")
      .withIndex("by_slug", q => q.eq("slug", args.slug))
      .first();
    if (existing) throw new Error("Slug already taken");

    const orgId = await ctx.db.insert("organizations", {
      name: args.name,
      slug: args.slug,
      createdBy: user._id,
    });
    await ctx.db.insert("orgMembers", {
      organizationId: orgId,
      userId: user._id,
      role: "owner",
    });
    return orgId;
  },
});

export const getMyOrg = query({
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return null;
    const membership = await ctx.db
      .query("orgMembers")
      .withIndex("by_user", q => q.eq("userId", userId))
      .first();
    if (!membership) return null;
    const org = await ctx.db.get(membership.organizationId);
    return org ? { ...org, myRole: membership.role } : null;
  },
});

export const getMyOrgs = query({
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];
    const memberships = await ctx.db
      .query("orgMembers")
      .withIndex("by_user", q => q.eq("userId", userId))
      .collect();
    const orgs = await Promise.all(
      memberships.map(async m => {
        const org = await ctx.db.get(m.organizationId);
        return org ? { ...org, myRole: m.role } : null;
      })
    );
    return orgs.filter(Boolean);
  },
});

export const deleteOrg = mutation({
  args: { organizationId: v.id("organizations") },
  handler: async (ctx, args) => {
    await requireOrgRole(ctx, args.organizationId, ["owner"]);

    // Delete all members
    const members = await ctx.db
      .query("orgMembers")
      .withIndex("by_org", q => q.eq("organizationId", args.organizationId))
      .collect();
    for (const m of members) {
      await ctx.db.delete(m._id);
    }

    // Delete all pending invites
    const invites = await ctx.db
      .query("pendingInvites")
      .filter(q => q.eq(q.field("organizationId"), args.organizationId))
      .collect();
    for (const inv of invites) {
      await ctx.db.delete(inv._id);
    }

    // Delete the organization
    await ctx.db.delete(args.organizationId);
  },
});

export const getMyMembership = query({
  args: { organizationId: v.id("organizations") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return null;
    return await ctx.db
      .query("orgMembers")
      .withIndex("by_org_user", q =>
        q.eq("organizationId", args.organizationId).eq("userId", userId)
      )
      .first();
  },
});
