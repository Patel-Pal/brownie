import { ROLE_DEFINITIONS } from "@/constants/permissions";
import { connectDB, isMongoConfigured } from "@/lib/mongodb";
import { hashPassword } from "@/lib/password";
import type { CreateUserInput, UpdateUserInput } from "@/lib/validations/user";
import { Role, User } from "@/models";
import { recordAuditLog } from "@/services/audit.service";
import type { EmployeeDTO, RoleDTO, RoleSlug, SessionUser } from "@/types";

export async function listRolesWithCounts(): Promise<RoleDTO[]> {
  if (!isMongoConfigured()) {
    return (Object.keys(ROLE_DEFINITIONS) as RoleSlug[]).map((slug) => ({
      id: `role-${slug}`,
      name: ROLE_DEFINITIONS[slug].name,
      slug,
      description: ROLE_DEFINITIONS[slug].description,
      permissions: ROLE_DEFINITIONS[slug].permissions,
      isSystem: true,
      userCount: 0,
    }));
  }

  await connectDB();

  const [roles, counts] = await Promise.all([
    Role.find({}).sort({ name: 1 }).lean(),
    User.aggregate<{ _id: RoleSlug; count: number }>([
      { $match: { deletedAt: null } },
      { $group: { _id: "$role", count: { $sum: 1 } } },
    ]),
  ]);

  const countMap = new Map(counts.map((c) => [c._id, c.count]));

  if (roles.length === 0) {
    return (Object.keys(ROLE_DEFINITIONS) as RoleSlug[]).map((slug) => ({
      id: `role-${slug}`,
      name: ROLE_DEFINITIONS[slug].name,
      slug,
      description: ROLE_DEFINITIONS[slug].description,
      permissions: ROLE_DEFINITIONS[slug].permissions,
      isSystem: true,
      userCount: countMap.get(slug) ?? 0,
    }));
  }

  // Ignore role documents for roles that no longer exist in code (e.g. the retired "reception").
  return roles
    .filter((r) => r.slug in ROLE_DEFINITIONS)
    .map((r) => ({
    id: r._id.toString(),
    name: r.name,
    slug: r.slug,
    description: r.description,
    permissions: r.permissions,
    isSystem: r.isSystem,
    userCount: countMap.get(r.slug) ?? 0,
  }));
}

export async function listEmployees(): Promise<EmployeeDTO[]> {
  if (!isMongoConfigured()) return [];
  await connectDB();

  const users = await User.find({ deletedAt: null }).sort({ createdAt: -1 }).lean();
  return users.map((u) => ({
    id: u._id.toString(),
    name: u.name,
    email: u.email,
    phone: u.phone,
    role: u.role,
    isActive: u.isActive,
    lastLoginAt: u.lastLoginAt?.toISOString(),
    createdAt: u.createdAt.toISOString(),
  }));
}

export async function createEmployee(
  input: CreateUserInput,
  actor: SessionUser,
  ipAddress?: string
): Promise<EmployeeDTO> {
  await connectDB();

  const roleDoc = await Role.findOne({ slug: input.role }).lean();
  const passwordHash = await hashPassword(input.password);

  const created = await User.create({
    name: input.name,
    email: input.email.toLowerCase().trim(),
    phone: input.phone || undefined,
    passwordHash,
    role: input.role,
    roleRef: roleDoc?._id,
    isActive: true,
  });

  await recordAuditLog({
    actorId: actor.id,
    actorName: actor.name,
    actorRole: actor.role,
    action: "employee.created",
    entityType: "User",
    entityId: created._id.toString(),
    metadata: { email: created.email, role: created.role },
    ipAddress,
  });

  return {
    id: created._id.toString(),
    name: created.name,
    email: created.email,
    phone: created.phone,
    role: created.role,
    isActive: created.isActive,
    createdAt: created.createdAt.toISOString(),
  };
}

export async function updateEmployee(
  userId: string,
  input: UpdateUserInput,
  actor: SessionUser,
  ipAddress?: string
): Promise<EmployeeDTO | null> {
  await connectDB();

  const updatePayload: Record<string, unknown> = {};
  if (input.name !== undefined) updatePayload.name = input.name;
  if (input.phone !== undefined) updatePayload.phone = input.phone || undefined;
  if (input.role !== undefined) {
    updatePayload.role = input.role;
    const roleDoc = await Role.findOne({ slug: input.role }).lean();
    if (roleDoc) updatePayload.roleRef = roleDoc._id;
  }
  if (input.isActive !== undefined) updatePayload.isActive = input.isActive;
  if (input.password) {
    updatePayload.passwordHash = await hashPassword(input.password);
  }

  const updated = await User.findOneAndUpdate(
    { _id: userId, deletedAt: null },
    { $set: updatePayload },
    { new: true }
  ).lean();

  if (!updated) return null;

  await recordAuditLog({
    actorId: actor.id,
    actorName: actor.name,
    actorRole: actor.role,
    action: "employee.updated",
    entityType: "User",
    entityId: updated._id.toString(),
    metadata: {
      role: input.role,
      isActive: input.isActive,
    },
    ipAddress,
  });

  return {
    id: updated._id.toString(),
    name: updated.name,
    email: updated.email,
    phone: updated.phone,
    role: updated.role,
    isActive: updated.isActive,
    lastLoginAt: updated.lastLoginAt?.toISOString(),
    createdAt: updated.createdAt.toISOString(),
  };
}
