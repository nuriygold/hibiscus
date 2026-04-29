import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import { authTables } from "@convex-dev/auth/server";

const schema = defineSchema({
  ...authTables,
  userRoles: defineTable({
    userId: v.id("users"),
    role: v.union(v.literal("superadmin"), v.literal("user")),
  })
    .index("by_user", ["userId"])
    .index("by_role", ["role"]),
  organizations: defineTable({
    name: v.string(),
    slug: v.string(),
    createdBy: v.id("users"),
  }).index("by_slug", ["slug"]),
  orgMembers: defineTable({
    organizationId: v.id("organizations"),
    userId: v.id("users"),
    role: v.union(v.literal("owner"), v.literal("admin"), v.literal("member"), v.literal("viewer")),
  })
    .index("by_org", ["organizationId"])
    .index("by_user", ["userId"])
    .index("by_org_user", ["organizationId", "userId"]),
  pendingInvites: defineTable({
    email: v.string(),
    organizationId: v.id("organizations"),
    role: v.union(v.literal("admin"), v.literal("member"), v.literal("viewer")),
    invitedBy: v.id("users"),
    inviteToken: v.string(),
  })
    .index("by_email", ["email"])
    .index("by_token", ["inviteToken"]),
  // Add your app-specific tables here, scoped to organizationId for multi-tenancy
});

export default schema;