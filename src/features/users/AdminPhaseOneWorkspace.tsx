"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Alert,
  Button,
  Chip,
  Dialog,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  MenuItem,
  Skeleton,
  Switch,
  Tab,
  Tabs,
  TextField,
} from "@mui/material";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Check,
  MessageSquareQuote,
  Save,
  Settings,
  ShieldCheck,
  Star,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { ROLE_LABELS } from "@/constants/permissions";
import { SalesOverview } from "@/features/analytics/SalesOverview";
import {
  updateBusinessSettingsSchema,
  type UpdateBusinessSettingsInput,
} from "@/lib/validations/settings";
import { createUserSchema, type CreateUserInput } from "@/lib/validations/user";
import { useUiStore } from "@/stores/ui.store";
import type {
  BusinessSettingsDTO,
  EmployeeDTO,
  ReviewDTO,
  RoleDTO,
  RoleSlug,
} from "@/types";
import { formatShortDate } from "@/utils/format";

export function AdminPhaseOneWorkspace() {
  const [activeTab, setActiveTab] = useState(0);
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const queryClient = useQueryClient();
  const showToast = useUiStore((s) => s.showToast);

  // 1. Roles Query
  const rolesQuery = useQuery<RoleDTO[]>({
    queryKey: ["admin", "roles"],
    queryFn: async () => {
      const res = await fetch("/api/roles", { credentials: "include" });
      if (!res.ok) throw new Error("Failed to load roles");
      const json = await res.json();
      return json.data.roles;
    },
  });

  // 2. Employees Query
  const employeesQuery = useQuery<EmployeeDTO[]>({
    queryKey: ["admin", "employees"],
    queryFn: async () => {
      const res = await fetch("/api/users", { credentials: "include" });
      if (!res.ok) throw new Error("Failed to load team members");
      const json = await res.json();
      return json.data.employees;
    },
  });

  // 3. Reviews Moderation Query
  const reviewsQuery = useQuery<ReviewDTO[]>({
    queryKey: ["admin", "reviews"],
    queryFn: async () => {
      const res = await fetch("/api/reviews?scope=all", {
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to load reviews");
      const json = await res.json();
      return json.data.reviews;
    },
  });

  // 4. Settings Query
  const settingsQuery = useQuery<BusinessSettingsDTO>({
    queryKey: ["admin", "settings"],
    queryFn: async () => {
      const res = await fetch("/api/settings", { credentials: "include" });
      if (!res.ok) throw new Error("Failed to load settings");
      const json = await res.json();
      return json.data.settings;
    },
  });

  // Create Employee Form
  const createUserForm = useForm<CreateUserInput>({
    resolver: zodResolver(createUserSchema),
    defaultValues: {
      name: "",
      email: "",
      phone: "",
      password: "",
      role: "waiter",
    },
  });

  const createEmployeeMutation = useMutation({
    mutationFn: async (input: CreateUserInput) => {
      const res = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(input),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json?.error?.message || "Could not create staff account.");
      }
      return json;
    },
    onSuccess: (json) => {
      queryClient.invalidateQueries({ queryKey: ["admin", "employees"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "roles"] });
      showToast(json.message || "Staff member added.", "success");
      createUserForm.reset();
      setCreateDialogOpen(false);
    },
    onError: (err: Error) => showToast(err.message, "error"),
  });

  const updateEmployeeMutation = useMutation({
    mutationFn: async (payload: {
      id: string;
      role?: RoleSlug;
      isActive?: boolean;
    }) => {
      const res = await fetch(`/api/users/${payload.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          role: payload.role,
          isActive: payload.isActive,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json?.error?.message || "Update failed.");
      }
      return json;
    },
    onSuccess: (json) => {
      queryClient.invalidateQueries({ queryKey: ["admin", "employees"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "roles"] });
      showToast(json.message || "Employee updated.", "success");
    },
    onError: (err: Error) => showToast(err.message, "error"),
  });

  const moderateReviewMutation = useMutation({
    mutationFn: async (payload: {
      id: string;
      status: "approved" | "rejected";
    }) => {
      const res = await fetch(`/api/reviews/${payload.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ status: payload.status }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error?.message || "Moderation failed.");
      return json;
    },
    onSuccess: (json) => {
      queryClient.invalidateQueries({ queryKey: ["admin", "reviews"] });
      showToast(json.message || "Review status updated.", "success");
    },
    onError: (err: Error) => showToast(err.message, "error"),
  });

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Phase 1 Summary Strip */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-[#E6D5C3] bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#8F4E22]">
            Operational Roles
          </p>
          <p className="mt-2 font-display text-3xl font-bold text-[#24140D]">
            {rolesQuery.data?.length ?? 4}
          </p>
          <p className="mt-1 text-xs text-[#6E5547]">
            RBAC enforced on UI &amp; API
          </p>
        </div>
        <div className="rounded-2xl border border-[#E6D5C3] bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#8F4E22]">
            Active Staff
          </p>
          <p className="mt-2 font-display text-3xl font-bold text-[#24140D]">
            {employeesQuery.data?.filter((e) => e.isActive).length ?? 0}
          </p>
          <p className="mt-1 text-xs text-[#6E5547]">
            {employeesQuery.data?.length ?? 0} total team accounts
          </p>
        </div>
        <div className="rounded-2xl border border-[#E6D5C3] bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#8F4E22]">
            Pending Reviews
          </p>
          <p className="mt-2 font-display text-3xl font-bold text-[#24140D]">
            {reviewsQuery.data?.filter((r) => r.status === "pending").length ?? 0}
          </p>
          <p className="mt-1 text-xs text-[#6E5547]">
            Awaiting admin approval
          </p>
        </div>
        <div className="rounded-2xl border border-[#E6D5C3] bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#8F4E22]">
            Store Tax Rate
          </p>
          <p className="mt-2 font-display text-3xl font-bold text-[#24140D]">
            {settingsQuery.data?.gstEnabled === false ? "Off" : `${settingsQuery.data?.taxPercentage ?? 5}%`}
          </p>
          <p className="mt-1 text-xs text-[#6E5547]">
            {settingsQuery.data?.gstEnabled === false ? "GST is not added to bills" : "GST added to every bill"}
          </p>
        </div>
      </div>

      {/* Sales overview: orders done, revenue, cash / UPI / card split */}
      <SalesOverview />

      {/* Main Tabbed Workspace */}
      <div className="rounded-3xl border border-[#E6D5C3] bg-white shadow-sm">
        <div className="border-b border-[#EFE3D5] px-4 pt-3 sm:px-6">
          <Tabs
            value={activeTab}
            onChange={(_, v) => setActiveTab(v)}
            variant="scrollable"
            scrollButtons="auto"
          >
            <Tab
              icon={<ShieldCheck className="h-4 w-4" />}
              iconPosition="start"
              label="Roles & Permissions"
            />
            <Tab
              icon={<Users className="h-4 w-4" />}
              iconPosition="start"
              label="Staff Management"
            />
            <Tab
              icon={<MessageSquareQuote className="h-4 w-4" />}
              iconPosition="start"
              label="Review Moderation"
            />
            <Tab
              icon={<Settings className="h-4 w-4" />}
              iconPosition="start"
              label="Store Settings"
            />
          </Tabs>
        </div>

        <div className="p-5 sm:p-7">
          {/* TAB 0: ROLES & PERMISSIONS */}
          {activeTab === 0 && (
            <div className="space-y-4">
              <div>
                <h2 className="font-display text-2xl font-bold text-[#24140D]">
                  Role-Based Access Control (RBAC) Matrix
                </h2>
                <p className="mt-1 text-sm text-[#6E5547]">
                  Permissions below are verified server-side on every API route
                  and edge proxy navigation.
                </p>
              </div>

              {rolesQuery.isLoading ? (
                <Skeleton variant="rounded" height={220} />
              ) : (
                <div className="grid gap-4 md:grid-cols-2">
                  {rolesQuery.data?.map((role) => (
                    <div
                      key={role.id}
                      className="rounded-2xl border border-[#EADCCF] bg-[#FBF6EF] p-5"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h3 className="font-display text-xl font-bold text-[#24140D]">
                            {role.name}
                          </h3>
                          <p className="mt-1 text-xs leading-relaxed text-[#6E5547]">
                            {role.description}
                          </p>
                        </div>
                        <Chip
                          size="small"
                          label={`${role.userCount ?? 0} staff`}
                          sx={{
                            backgroundColor: "#3B2117",
                            color: "#FBF6EF",
                            fontWeight: 600,
                          }}
                        />
                      </div>

                      <div className="mt-4 flex flex-wrap gap-1.5">
                        {role.permissions.slice(0, 12).map((perm) => (
                          <Chip
                            key={perm}
                            size="small"
                            label={perm}
                            sx={{
                              fontFamily: "monospace",
                              fontSize: "0.7rem",
                              height: 22,
                              backgroundColor: "#FFFFFF",
                              border: "1px solid #E6D5C3",
                            }}
                          />
                        ))}
                        {role.permissions.length > 12 && (
                          <Chip
                            size="small"
                            label={`+${role.permissions.length - 12} more`}
                            sx={{
                              fontSize: "0.7rem",
                              height: 22,
                              backgroundColor: "#EFE3D5",
                            }}
                          />
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 1: STAFF MANAGEMENT */}
          {activeTab === 1 && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-2xl font-bold text-[#24140D]">
                    Team &amp; Staff Accounts
                  </h2>
                  <p className="mt-1 text-sm text-[#6E5547]">
                    Create accounts, reassign operational roles, or deactivate
                    access immediately.
                  </p>
                </div>
                <Button
                  variant="contained"
                  color="primary"
                  startIcon={<UserPlus className="h-4 w-4" />}
                  onClick={() => setCreateDialogOpen(true)}
                >
                  Add Staff Member
                </Button>
              </div>

              {employeesQuery.isLoading ? (
                <Skeleton variant="rounded" height={220} />
              ) : employeesQuery.data && employeesQuery.data.length > 0 ? (
                <div className="overflow-x-auto rounded-2xl border border-[#EADCCF]">
                  <table className="w-full min-w-[640px] text-left text-sm">
                    <thead className="bg-[#F6ECE0] text-xs uppercase tracking-wider text-[#5A301F]">
                      <tr>
                        <th className="px-4 py-3.5">Name</th>
                        <th className="px-4 py-3.5">Email &amp; Phone</th>
                        <th className="px-4 py-3.5">Role</th>
                        <th className="px-4 py-3.5">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F0E4D7] bg-white">
                      {employeesQuery.data.map((emp) => (
                        <tr key={emp.id} className="hover:bg-[#FBF6EF]/60">
                          <td className="px-4 py-3.5 font-semibold text-[#24140D]">
                            {emp.name}
                          </td>
                          <td className="px-4 py-3.5 text-[#5E4639]">
                            <div>{emp.email}</div>
                            {emp.phone && (
                              <div className="text-xs text-[#8A7061]">
                                {emp.phone}
                              </div>
                            )}
                          </td>
                          <td className="px-4 py-3.5">
                            <TextField
                              select
                              size="small"
                              value={emp.role}
                              onChange={(e) =>
                                updateEmployeeMutation.mutate({
                                  id: emp.id,
                                  role: e.target.value as RoleSlug,
                                })
                              }
                              sx={{ minWidth: 165 }}
                            >
                              {(Object.keys(ROLE_LABELS) as RoleSlug[]).map(
                                (slug) => (
                                  <MenuItem key={slug} value={slug}>
                                    {ROLE_LABELS[slug]}
                                  </MenuItem>
                                )
                              )}
                            </TextField>
                          </td>
                          <td className="px-4 py-3.5">
                            <div className="flex items-center gap-2">
                              <Switch
                                checked={emp.isActive}
                                color="primary"
                                onChange={(_, checked) =>
                                  updateEmployeeMutation.mutate({
                                    id: emp.id,
                                    isActive: checked,
                                  })
                                }
                              />
                              <span
                                className={`text-xs font-semibold ${
                                  emp.isActive
                                    ? "text-[#2F6F4E]"
                                    : "text-[#B5382A]"
                                }`}
                              >
                                {emp.isActive ? "Active" : "Disabled"}
                              </span>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <Alert severity="info" sx={{ borderRadius: 2.5 }}>
                  No staff records found yet. Ensure MongoDB is seeded or add a
                  staff account above.
                </Alert>
              )}
            </div>
          )}

          {/* TAB 2: REVIEW MODERATION */}
          {activeTab === 2 && (
            <div className="space-y-4">
              <div>
                <h2 className="font-display text-2xl font-bold text-[#24140D]">
                  Customer Review Approval Queue
                </h2>
                <p className="mt-1 text-sm text-[#6E5547]">
                  Approve authentic customer feedback to publish it immediately
                  on the landing page.
                </p>
              </div>

              {reviewsQuery.isLoading ? (
                <Skeleton variant="rounded" height={200} />
              ) : reviewsQuery.data && reviewsQuery.data.length > 0 ? (
                <div className="space-y-3">
                  {reviewsQuery.data.map((rev) => (
                    <div
                      key={rev.id}
                      className="flex flex-col justify-between gap-4 rounded-2xl border border-[#EADCCF] bg-[#FBF6EF] p-5 sm:flex-row sm:items-center"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-[#24140D]">
                            {rev.customerName}
                          </span>
                          <span className="inline-flex items-center gap-0.5 text-xs font-bold text-[#B86B35]">
                            <Star className="h-3.5 w-3.5 fill-[#B86B35]" />
                            {rev.rating}/5
                          </span>
                          <Chip
                            size="small"
                            label={rev.status.toUpperCase()}
                            color={
                              rev.status === "approved"
                                ? "success"
                                : rev.status === "rejected"
                                  ? "error"
                                  : "warning"
                            }
                            sx={{ height: 22, fontSize: "0.7rem" }}
                          />
                          <span className="text-xs text-[#7D6354]">
                            {formatShortDate(rev.createdAt)}
                          </span>
                        </div>
                        <p className="text-sm text-[#4C362A]">{rev.comment}</p>
                        <p className="text-xs text-[#7D6354]">
                          {rev.customerEmail || rev.customerPhone}
                          {rev.orderReference ? ` · Order ${rev.orderReference}` : ""}
                        </p>
                      </div>

                      <div className="flex shrink-0 gap-2">
                        {rev.status !== "approved" && (
                          <Button
                            size="small"
                            variant="contained"
                            color="success"
                            startIcon={<Check className="h-3.5 w-3.5" />}
                            onClick={() =>
                              moderateReviewMutation.mutate({
                                id: rev.id,
                                status: "approved",
                              })
                            }
                          >
                            Approve
                          </Button>
                        )}
                        {rev.status !== "rejected" && (
                          <Button
                            size="small"
                            variant="outlined"
                            color="error"
                            startIcon={<X className="h-3.5 w-3.5" />}
                            onClick={() =>
                              moderateReviewMutation.mutate({
                                id: rev.id,
                                status: "rejected",
                              })
                            }
                          >
                            Reject
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <Alert severity="info" sx={{ borderRadius: 2.5 }}>
                  No customer reviews have been submitted yet.
                </Alert>
              )}
            </div>
          )}

          {/* TAB 3: STORE SETTINGS */}
          {activeTab === 3 && settingsQuery.data && (
            <StoreSettingsEditor initialSettings={settingsQuery.data} />
          )}
        </div>
      </div>

      {/* Add Staff Dialog */}
      <Dialog
        open={createDialogOpen}
        onClose={() => setCreateDialogOpen(false)}
        maxWidth="xs"
        fullWidth
        PaperProps={{ sx: { borderRadius: 3.5 } }}
      >
        <DialogTitle sx={{ fontFamily: "var(--font-cormorant)", fontWeight: 700, fontSize: "1.6rem" }}>
          Add New Staff Member
        </DialogTitle>
        <DialogContent>
          <form
            onSubmit={createUserForm.handleSubmit((vals) =>
              createEmployeeMutation.mutate(vals)
            )}
            className="mt-2 space-y-3.5"
          >
            <TextField
              fullWidth
              size="small"
              label="Full Name *"
              {...createUserForm.register("name")}
              error={Boolean(createUserForm.formState.errors.name)}
              helperText={createUserForm.formState.errors.name?.message}
            />
            <TextField
              fullWidth
              size="small"
              label="Work Email *"
              type="email"
              {...createUserForm.register("email")}
              error={Boolean(createUserForm.formState.errors.email)}
              helperText={createUserForm.formState.errors.email?.message}
            />
            <TextField
              fullWidth
              size="small"
              label="Phone Number"
              {...createUserForm.register("phone")}
              error={Boolean(createUserForm.formState.errors.phone)}
              helperText={createUserForm.formState.errors.phone?.message}
            />
            <TextField
              fullWidth
              size="small"
              select
              label="Operational Role *"
              defaultValue="waiter"
              {...createUserForm.register("role")}
            >
              {(Object.keys(ROLE_LABELS) as RoleSlug[]).map((slug) => (
                <MenuItem key={slug} value={slug}>
                  {ROLE_LABELS[slug]}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              fullWidth
              size="small"
              label="Temporary Password *"
              type="password"
              {...createUserForm.register("password")}
              error={Boolean(createUserForm.formState.errors.password)}
              helperText={
                createUserForm.formState.errors.password?.message ||
                "Minimum 8 characters"
              }
            />
            <div className="flex justify-end gap-2 pt-3">
              <Button
                variant="outlined"
                onClick={() => setCreateDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="contained"
                color="primary"
                disabled={createEmployeeMutation.isPending}
              >
                {createEmployeeMutation.isPending ? "Creating..." : "Create Staff"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function StoreSettingsEditor({
  initialSettings,
}: {
  initialSettings: BusinessSettingsDTO;
}) {
  const queryClient = useQueryClient();
  const showToast = useUiStore((s) => s.showToast);

  const form = useForm<UpdateBusinessSettingsInput>({
    resolver: zodResolver(updateBusinessSettingsSchema),
    defaultValues: {
      storeName: initialSettings.storeName,
      tagline: initialSettings.tagline,
      address: initialSettings.address,
      city: initialSettings.city,
      phone: initialSettings.phone,
      whatsappNumber: initialSettings.whatsappNumber,
      email: initialSettings.email,
      instagramUrl: initialSettings.instagramUrl,
      googleMapsUrl: initialSettings.googleMapsUrl,
      gstNumber: initialSettings.gstNumber ?? "",
      gstEnabled: initialSettings.gstEnabled,
      taxPercentage: initialSettings.taxPercentage,
      iceCreamEnabled: initialSettings.iceCreamEnabled ?? false,
      iceCreamPrice: initialSettings.iceCreamPrice ?? 0,
      currencySymbol: initialSettings.currencySymbol,
      receiptFooterMessage: initialSettings.receiptFooterMessage,
      heroHeading: initialSettings.heroHeading,
      heroSubheading: initialSettings.heroSubheading,
      openingHours: initialSettings.openingHours,
    },
  });

  const gstEnabled = useWatch({ control: form.control, name: "gstEnabled" });
  const iceCreamEnabled = useWatch({ control: form.control, name: "iceCreamEnabled" });

  const saveMutation = useMutation({
    mutationFn: async (values: UpdateBusinessSettingsInput) => {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(values),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error?.message || "Failed to save settings.");
      return json;
    },
    onSuccess: (json) => {
      queryClient.invalidateQueries({ queryKey: ["admin", "settings"] });
      showToast(json.message || "Store settings published!", "success");
    },
    onError: (err: Error) => showToast(err.message, "error"),
  });

  return (
    <form
      onSubmit={form.handleSubmit((vals) => saveMutation.mutate(vals))}
      className="space-y-5"
    >
      <div>
        <h2 className="font-display text-2xl font-bold text-[#24140D]">
          Configurable Store &amp; Brand Information
        </h2>
        <p className="mt-1 text-sm text-[#6E5547]">
          Changes immediately invalidate the Redis cache and update the public
          landing page, contact section, and receipt defaults.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          fullWidth
          size="small"
          label="Store Name"
          {...form.register("storeName")}
          error={Boolean(form.formState.errors.storeName)}
          helperText={form.formState.errors.storeName?.message}
        />
        <TextField
          fullWidth
          size="small"
          label="Brand Tagline"
          {...form.register("tagline")}
        />
        <TextField
          fullWidth
          size="small"
          label="Hero Heading"
          {...form.register("heroHeading")}
        />
        <TextField
          fullWidth
          size="small"
          label="Hero Subheading"
          {...form.register("heroSubheading")}
        />
        <TextField
          fullWidth
          size="small"
          label="Contact Phone"
          {...form.register("phone")}
        />
        <TextField
          fullWidth
          size="small"
          label="WhatsApp Number (with country code)"
          {...form.register("whatsappNumber")}
        />
        <TextField
          fullWidth
          size="small"
          label="Public Email"
          {...form.register("email")}
        />
        <TextField
          fullWidth
          size="small"
          label="Instagram URL"
          {...form.register("instagramUrl")}
        />
        <TextField
          fullWidth
          size="small"
          label="Street Address"
          {...form.register("address")}
        />
        <TextField
          fullWidth
          size="small"
          label="City & Pincode"
          {...form.register("city")}
        />
        <TextField
          fullWidth
          size="small"
          label="Google Maps URL"
          {...form.register("googleMapsUrl")}
        />
        <div className="grid grid-cols-2 gap-3">
          <TextField
            fullWidth
            size="small"
            label="GST Number"
            {...form.register("gstNumber")}
          />
          <TextField
            fullWidth
            size="small"
            type="number"
            label="Tax %"
            disabled={!gstEnabled}
            error={Boolean(form.formState.errors.taxPercentage)}
            helperText={form.formState.errors.taxPercentage?.message}
            {...form.register("taxPercentage", { valueAsNumber: true })}
          />
        </div>
      </div>

      <div className="flex items-center justify-between gap-4 rounded-2xl border border-[#E6D5C3] bg-[#FBF6EF] p-4">
        <div>
          <p className="text-sm font-semibold text-[#24140D]">Charge GST on bills</p>
          <p className="mt-0.5 text-xs text-[#6E5547]">
            {gstEnabled
              ? "GST is added to every new bill and shown on receipts."
              : "GST is switched off. New bills and receipts will not include any tax."}
          </p>
        </div>
        <Controller
          control={form.control}
          name="gstEnabled"
          render={({ field }) => (
            <FormControlLabel
              sx={{ mr: 0 }}
              label={field.value ? "On" : "Off"}
              control={
                <Switch
                  color="success"
                  checked={field.value}
                  onChange={(e) => field.onChange(e.target.checked)}
                  slotProps={{ input: { "aria-label": "Charge GST on bills" } }}
                />
              }
            />
          )}
        />
      </div>

      <div className="space-y-3 rounded-2xl border border-[#E6D5C3] bg-[#FBF6EF] p-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-[#24140D]">Ice cream add-on</p>
            <p className="mt-0.5 text-xs text-[#6E5547]">
              {iceCreamEnabled
                ? "Waiters can add ice cream to any order item. The price below is added per item to the bill."
                : "Switched off. Waiters will not see the ice cream option."}
            </p>
          </div>
          <Controller
            control={form.control}
            name="iceCreamEnabled"
            render={({ field }) => (
              <FormControlLabel
                sx={{ mr: 0 }}
                label={field.value ? "On" : "Off"}
                control={
                  <Switch
                    color="success"
                    checked={field.value}
                    onChange={(e) => field.onChange(e.target.checked)}
                    slotProps={{ input: { "aria-label": "Offer ice cream add-on" } }}
                  />
                }
              />
            )}
          />
        </div>
        <TextField
          size="small"
          type="number"
          label="Ice cream price per item"
          disabled={!iceCreamEnabled}
          slotProps={{ htmlInput: { min: 0, step: "any" } }}
          error={Boolean(form.formState.errors.iceCreamPrice)}
          helperText={form.formState.errors.iceCreamPrice?.message ?? "Charged for each unit that has ice cream added."}
          sx={{ maxWidth: 280 }}
          {...form.register("iceCreamPrice", { valueAsNumber: true })}
        />
      </div>

      <TextField
        fullWidth
        size="small"
        multiline
        rows={2}
        label="Receipt Footer Message"
        {...form.register("receiptFooterMessage")}
      />

      <div className="flex justify-end">
        <Button
          type="submit"
          variant="contained"
          color="primary"
          size="large"
          disabled={saveMutation.isPending}
          startIcon={<Save className="h-4 w-4" />}
        >
          {saveMutation.isPending ? "Saving Changes..." : "Save Store Settings"}
        </Button>
      </div>
    </form>
  );
}
