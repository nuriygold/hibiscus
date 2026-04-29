import { mutation, query, internalAction } from "./_generated/server";
import { internal } from "./_generated/api";
import { v } from "convex/values";
import { requireOrgRole, requireUser, sendAuthEmail } from "./lib/auth";
import { getAuthUserId } from "@convex-dev/auth/server";

export const getInviteByToken = query({
  args: { inviteToken: v.string() },
  handler: async (ctx, args) => {
    const invite = await ctx.db
      .query("pendingInvites")
      .withIndex("by_token", (q) => q.eq("inviteToken", args.inviteToken))
      .first();
    if (!invite) return null;

    const org = await ctx.db.get(invite.organizationId);
    const inviter = await ctx.db.get(invite.invitedBy);

    return {
      _id: invite._id,
      email: invite.email,
      role: invite.role,
      orgName: org?.name ?? "Unknown organization",
      inviterEmail: inviter?.email ?? "A team member",
      organizationId: invite.organizationId,
    };
  },
});

export const acceptInvite = mutation({
  args: { inviteToken: v.string() },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("You must be signed in to accept an invite.");

    const currentUser = await ctx.db.get(userId);
    if (!currentUser) throw new Error("User not found.");

    const invite = await ctx.db
      .query("pendingInvites")
      .withIndex("by_token", (q) => q.eq("inviteToken", args.inviteToken))
      .first();
    if (!invite) throw new Error("Invite not found or has already been used.");
    if (currentUser.email !== invite.email) {
      throw new Error(
        `This invite was sent to ${invite.email}. Please sign in with that email to accept.`
      );
    }
    const existing = await ctx.db
      .query("orgMembers")
      .withIndex("by_org_user", (q) =>
        q
          .eq("organizationId", invite.organizationId)
          .eq("userId", userId)
      )
      .first();
    if (existing) {
      await ctx.db.delete(invite._id);
      return { organizationId: invite.organizationId, alreadyMember: true };
    }

    await ctx.db.insert("orgMembers", {
      organizationId: invite.organizationId,
      userId,
      role: invite.role,
    });
    await ctx.db.delete(invite._id);

    return { organizationId: invite.organizationId, alreadyMember: false };
  },
});

export const declineInvite = mutation({
  args: { inviteToken: v.string() },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("You must be signed in to decline an invite.");

    const invite = await ctx.db
      .query("pendingInvites")
      .withIndex("by_token", (q) => q.eq("inviteToken", args.inviteToken))
      .first();
    if (!invite) throw new Error("Invite not found or has already been used.");

    await ctx.db.delete(invite._id);
  },
});

export const processMyPendingInvites = mutation({
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return;

    const user = await ctx.db.get(userId);
    if (!user?.email) return;

    const pending = await ctx.db
      .query("pendingInvites")
      .withIndex("by_email", (q) => q.eq("email", user.email!))
      .collect();

    for (const invite of pending) {
      const existing = await ctx.db
        .query("orgMembers")
        .withIndex("by_org_user", (q) =>
          q
            .eq("organizationId", invite.organizationId)
            .eq("userId", userId)
        )
        .first();
      if (!existing) {
        await ctx.db.insert("orgMembers", {
          organizationId: invite.organizationId,
          userId,
          role: invite.role,
        });
      }
      await ctx.db.delete(invite._id);
    }
  },
});

export const list = query({
  args: { organizationId: v.id("organizations") },
  handler: async (ctx, args) => {
    await requireOrgRole(ctx, args.organizationId, [
      "owner",
      "admin",
      "member",
      "viewer",
    ]);
    const members = await ctx.db
      .query("orgMembers")
      .withIndex("by_org", (q) => q.eq("organizationId", args.organizationId))
      .collect();
    return await Promise.all(
      members.map(async (m) => {
        const user = await ctx.db.get(m.userId);
        return { ...m, email: user?.email ?? "unknown" };
      })
    );
  },
});

export const addByEmail = mutation({
  args: {
    organizationId: v.id("organizations"),
    email: v.string(),
    role: v.union(
      v.literal("admin"),
      v.literal("member"),
      v.literal("viewer")
    ),
  },
  handler: async (ctx, args) => {
    await requireOrgRole(ctx, args.organizationId, ["owner", "admin"]);
    const inviter = await requireUser(ctx);

    const existingPending = await ctx.db
      .query("pendingInvites")
      .withIndex("by_email", (q) => q.eq("email", args.email))
      .filter((q) => q.eq(q.field("organizationId"), args.organizationId))
      .first();
    if (existingPending) {
      throw new Error(
        "An invite has already been sent to this email. Ask them to check their inbox."
      );
    }

    const user = await ctx.db
      .query("users")
      .withIndex("email", (q) => q.eq("email", args.email))
      .first();
    if (user) {
      const existing = await ctx.db
        .query("orgMembers")
        .withIndex("by_org_user", (q) =>
          q
            .eq("organizationId", args.organizationId)
            .eq("userId", user._id)
        )
        .first();
      if (existing) {
        throw new Error("User is already a member of this organization.");
      }
    }

    const inviteToken = Array.from(
      crypto.getRandomValues(new Uint8Array(24))
    )
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");

    await ctx.db.insert("pendingInvites", {
      email: args.email,
      organizationId: args.organizationId,
      role: args.role,
      invitedBy: inviter._id,
      inviteToken,
    });

    const org = await ctx.db.get(args.organizationId);
    await ctx.scheduler.runAfter(
      0,
      internal.orgMembers.sendInviteEmail,
      {
        to: args.email,
        orgName: org?.name ?? "your organization",
        inviteToken,
        inviterName: inviter.email ?? "A team member",
      }
    );
  },
});

export const createInviteLink = mutation({
  args: {
    organizationId: v.id("organizations"),
    email: v.string(),
    role: v.union(
      v.literal("admin"),
      v.literal("member"),
      v.literal("viewer")
    ),
  },
  handler: async (ctx, args) => {
    await requireOrgRole(ctx, args.organizationId, ["owner", "admin"]);
    const inviter = await requireUser(ctx);

    const existingPending = await ctx.db
      .query("pendingInvites")
      .filter((q) =>
        q.and(
          q.eq(q.field("email"), args.email),
          q.eq(q.field("organizationId"), args.organizationId)
        )
      )
      .first();
    if (existingPending)
      throw new Error("An invite already exists for this email.");

    const user = await ctx.db
      .query("users")
      .filter((q) => q.eq(q.field("email"), args.email))
      .first();
    if (user) {
      const existing = await ctx.db
        .query("orgMembers")
        .filter((q) =>
          q.and(
            q.eq(q.field("organizationId"), args.organizationId),
            q.eq(q.field("userId"), user._id)
          )
        )
        .first();
      if (existing)
        throw new Error("User is already a member of this organization.");
    }

    const inviteToken = Array.from(
      crypto.getRandomValues(new Uint8Array(24))
    )
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
    await ctx.db.insert("pendingInvites", {
      email: args.email,
      organizationId: args.organizationId,
      role: args.role,
      invitedBy: inviter._id,
      inviteToken,
    });
    return inviteToken;
  },
});

export const listPendingInvites = query({
  args: { organizationId: v.id("organizations") },
  handler: async (ctx, args) => {
    await requireOrgRole(ctx, args.organizationId, [
      "owner",
      "admin",
      "member",
      "viewer",
    ]);
    return await ctx.db
      .query("pendingInvites")
      .withIndex("by_email")
      .filter((q) =>
        q.eq(q.field("organizationId"), args.organizationId)
      )
      .collect();
  },
});

export const cancelInvite = mutation({
  args: { inviteId: v.id("pendingInvites") },
  handler: async (ctx, args) => {
    const invite = await ctx.db.get(args.inviteId);
    if (!invite) throw new Error("Invite not found");
    await requireOrgRole(ctx, invite.organizationId, ["owner", "admin"]);
    await ctx.db.delete(args.inviteId);
  },
});

export const updateRole = mutation({
  args: {
    memberId: v.id("orgMembers"),
    role: v.union(v.literal("admin"), v.literal("member"), v.literal("viewer")),
  },
  handler: async (ctx, args) => {
    const member = await ctx.db.get(args.memberId);
    if (!member) throw new Error("Member not found");

    // Owners cannot be demoted
    if (member.role === "owner") throw new Error("Cannot change the role of an owner.");

    const { membership: callerMembership } = await requireOrgRole(ctx, member.organizationId, ["owner", "admin"]);

    if (callerMembership && callerMembership.role === "admin" && member.role === "admin") {
      throw new Error("Admins cannot change the role of other admins.");
    }

    await ctx.db.patch(args.memberId, { role: args.role });
  },
});

export const remove = mutation({
  args: { memberId: v.id("orgMembers") },
  handler: async (ctx, args) => {
    const member = await ctx.db.get(args.memberId);
    if (!member) throw new Error("Member not found");

    if (member.role === "owner") throw new Error("Cannot remove an owner from the organization.");

    const { membership: callerMembership } = await requireOrgRole(ctx, member.organizationId, ["owner", "admin"]);

    if (callerMembership && callerMembership.role === "admin" && member.role === "admin") {
      throw new Error("Admins cannot remove other admins.");
    }

    const user = await ctx.db.get(member.userId);
    const userEmail = user?.email;
    if (userEmail) {
      const pendingInvite = await ctx.db
        .query("pendingInvites")
        .withIndex("by_email", (q) => q.eq("email", userEmail))
        .filter((q) =>
          q.eq(q.field("organizationId"), member.organizationId)
        )
        .first();
      if (pendingInvite) await ctx.db.delete(pendingInvite._id);
    }

    await ctx.db.delete(args.memberId);
  },
});

export const sendInviteEmail = internalAction({
  args: {
    to: v.string(),
    orgName: v.string(),
    inviteToken: v.string(),
    inviterName: v.string(),
  },
  handler: async (_ctx, args) => {
    const siteUrl = process.env.SITE_URL ?? "http://localhost:5176";
    const inviteUrl = `${siteUrl}/?invite=${args.inviteToken}`;
    await sendAuthEmail({
      to: args.to,
      subject: `You have been invited to join ${args.orgName}`,
      html: `<div style="font-family: sans-serif; max-width: 480px; margin: 0 auto; padding: 24px;">
  <h2>You're invited to ${args.orgName}</h2>
  <p>${args.inviterName} has invited you to join <strong>${args.orgName}</strong>.</p>
  <p>Click the link below to accept the invitation:</p>
  <div style="padding: 16px 0;">
    <a href="${inviteUrl}" style="display: inline-block; background: #111; color: #fff; padding: 12px 24px; border-radius: 6px; text-decoration: none; font-weight: 600;">Accept Invitation</a>
  </div>
  <p style="color: #999; font-size: 13px;">If you didn't expect this invitation, you can safely ignore this email.</p>
</div>`,
    });
  },
});