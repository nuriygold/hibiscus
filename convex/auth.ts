import { convexAuth, getAuthUserId } from "@convex-dev/auth/server";
import { Password } from "@convex-dev/auth/providers/Password";
import { Anonymous } from "@convex-dev/auth/providers/Anonymous";
import { Email } from "@convex-dev/auth/providers/Email";
import { query, internalQuery } from "./_generated/server";
import { v, ConvexError } from "convex/values";
import { Id } from "./_generated/dataModel";
import { sendAuthEmail } from "./lib/auth";

const PasswordResetEmail = Email({
  id: "password-reset",
  generateVerificationToken: () => {
    return String(Math.floor(100000 + Math.random() * 900000));
  },
  sendVerificationRequest: async ({ identifier: email, token }) => {
    await sendAuthEmail({
      to: email,
      subject: "Reset your password",
      html: "<div style=\"font-family: sans-serif; max-width: 480px; margin: 0 auto; padding: 24px;\">\n  <h2>Reset your password</h2>\n  <p>Enter this code to reset your password:</p>\n  <div style=\"font-size: 32px; font-weight: bold; letter-spacing: 8px; padding: 16px 0;\">{{TOKEN}}</div>\n  <p style=\"color: #999; font-size: 13px;\">This code expires in 1 hour. If you didn't request a password reset, ignore this email.</p>\n</div>".replace("{{TOKEN}}", token),
    });
  },
});

export const { auth, signIn, signOut, store } = convexAuth({
  providers: [Password({ reset: PasswordResetEmail }), Anonymous],
  callbacks: {
    async afterUserCreatedOrUpdated(ctx, { userId, existingUserId }) {
      if (!existingUserId) {
        try {
          const existingSuperadmin = await ctx.db
            .query("userRoles")
            .filter((q) => q.eq(q.field("role"), "superadmin"))
            .first();
          await ctx.db.insert("userRoles", {
            userId,
            role: existingSuperadmin ? "user" : "superadmin",
          });
        } catch (e) {
          console.error("Failed to assign user role:", e);
        }
        // Process any pending invites for this user's email
        const user = await ctx.db.get(userId);
        if (user?.email) {
          const pending = await ctx.db
            .query("pendingInvites")
            .filter((q) => q.eq(q.field("email"), user.email!))
            .collect();
          for (const invite of pending) {
            await ctx.db.insert("orgMembers", {
              organizationId: invite.organizationId,
              userId,
              role: invite.role,
            });
            await ctx.db.delete(invite._id);
          }
        }
      }
    },
  },
});

export const checkOrgRole = internalQuery({
  args: {
    organizationId: v.id("organizations"),
    roles: v.array(v.union(v.literal("owner"), v.literal("admin"), v.literal("member"), v.literal("viewer"))),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Unauthorized");

    const membership = await ctx.db
      .query("orgMembers")
      .filter((q) =>
        q.and(
          q.eq(q.field("organizationId"), args.organizationId),
          q.eq(q.field("userId"), userId)
        )
      )
      .first();

    if (!membership) {
      throw new ConvexError("Forbidden: insufficient organization permissions");
    }

    if (membership.role !== "owner" && !args.roles.includes(membership.role)) {
      throw new ConvexError("Forbidden: insufficient organization permissions");
    }

    return { userId, isSuperadmin: false };
  },
});

export const loggedInUser = query({
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      return null;
    }
    const user = await ctx.db.get(userId);
    if (!user) {
      return null;
    }
    return user;
  },
});
