"use client";

import { useState } from "react";
import type { AppUser, SeedData, UserRole } from "@/lib/types";
import { seedData } from "@/lib/mock-data";
import { formatCurrency, generateMagicLinkHash } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Modal } from "@/components/ui/modal";
import { SectionHeader } from "@/components/ui/section-header";

type UsersViewProps = {
  data?: SeedData;
};

type UserDraft = {
  id?: string;
  name: string;
  role: UserRole;
  baseHourlyRate: number;
};

const emptyDraft: UserDraft = {
  name: "",
  role: "Worker",
  baseHourlyRate: 20,
};

export function UsersView({ data = seedData }: UsersViewProps) {
  const [users, setUsers] = useState(data.users);
  const [draft, setDraft] = useState<UserDraft>(emptyDraft);
  const [modalOpen, setModalOpen] = useState(false);
  const [copiedUserId, setCopiedUserId] = useState<string | null>(null);

  const openCreate = () => {
    setDraft(emptyDraft);
    setModalOpen(true);
  };

  const openEdit = (user: AppUser) => {
    setDraft({
      id: user.id,
      name: user.name,
      role: user.role,
      baseHourlyRate: user.baseHourlyRate,
    });
    setModalOpen(true);
  };

  const handleSubmit = () => {
    if (!draft.name.trim()) {
      return;
    }

    if (draft.id) {
      setUsers((current) =>
        current.map((user) =>
          user.id === draft.id
            ? {
                ...user,
                name: draft.name.trim(),
                role: draft.role,
                baseHourlyRate: draft.baseHourlyRate,
              }
            : user,
        ),
      );
    } else {
      const nextIndex = users.length + 1000;
      setUsers((current) => [
        {
          id: `user-${draft.name.toLowerCase().replaceAll(" ", "-")}`,
          name: draft.name.trim(),
          role: draft.role,
          baseHourlyRate: draft.baseHourlyRate,
          magicLinkHash: generateMagicLinkHash(),
          eeCode: `${nextIndex}`,
          createdAt: new Date().toISOString(),
        },
        ...current,
      ]);
    }

    setModalOpen(false);
  };

  const copyPortalLink = async (user: AppUser) => {
    const origin = window.location.origin;
    await navigator.clipboard.writeText(`${origin}/crew/${user.magicLinkHash}`);
    setCopiedUserId(user.id);
    window.setTimeout(() => setCopiedUserId(null), 2000);
  };

  return (
    <div className="space-y-6 md:space-y-8">
      <SectionHeader
        eyebrow="Crew Directory"
        title="Users"
        description="Manage crew members, hourly rates, roles, and passwordless portal links."
        action={<Button className="w-full sm:w-auto" onClick={openCreate}>Add New User</Button>}
      />

      <div className="grid gap-4 md:hidden">
        {users.map((user) => (
          <Card key={user.id}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-slate-950">{user.name}</h2>
                <p className="mt-1 text-xs uppercase tracking-[0.16em] text-slate-400">{user.role}</p>
              </div>
              <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-slate-600">
                {formatCurrency(user.baseHourlyRate)}
              </span>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3 text-sm text-slate-600">
              <div className="rounded-2xl bg-slate-50 px-3 py-3">
                <p className="text-xs uppercase tracking-[0.14em] text-slate-400">Role</p>
                <p className="mt-2 font-semibold text-slate-950">{user.role}</p>
              </div>
              <div className="rounded-2xl bg-slate-50 px-3 py-3">
                <p className="text-xs uppercase tracking-[0.14em] text-slate-400">EE Code</p>
                <p className="mt-2 font-mono text-xs font-semibold text-slate-950">{user.eeCode || "Blank"}</p>
              </div>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <Button variant="secondary" size="sm" className="w-full" onClick={() => openEdit(user)}>
                Edit
              </Button>
              <Button variant="ghost" size="sm" className="w-full" onClick={() => copyPortalLink(user)}>
                {copiedUserId === user.id ? "Copied" : "Copy Link"}
              </Button>
            </div>
          </Card>
        ))}
      </div>

      <Card className="hidden p-0 md:block">
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-slate-50/80 text-slate-500">
              <tr>
                <th className="px-5 py-3 font-medium">Name</th>
                <th className="px-5 py-3 font-medium">Role</th>
                <th className="px-5 py-3 font-medium">Hourly Rate</th>
                <th className="px-5 py-3 font-medium">EE Code</th>
                <th className="px-5 py-3 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.id} className="border-t border-[var(--line)] text-slate-700">
                  <td className="px-5 py-4 font-semibold text-slate-950">{user.name}</td>
                  <td className="px-5 py-4">
                    <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-slate-600">
                      {user.role}
                    </span>
                  </td>
                  <td className="px-5 py-4">{formatCurrency(user.baseHourlyRate)}</td>
                  <td className="px-5 py-4 font-mono text-xs">{user.eeCode}</td>
                  <td className="px-5 py-4">
                    <div className="flex flex-wrap gap-2">
                      <Button variant="secondary" size="sm" onClick={() => openEdit(user)}>
                        Edit
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => copyPortalLink(user)}>
                        {copiedUserId === user.id ? "Copied" : "Copy Portal Link"}
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={draft.id ? "Edit User" : "Add New User"}
        description="Capture the minimum fields needed for crew setup and payroll export."
      >
        <div className="grid gap-4 md:grid-cols-2">
          <label className="space-y-2 text-sm font-medium text-slate-700 md:col-span-2">
            <span>Name</span>
            <input
              value={draft.name}
              onChange={(event) => setDraft((current) => ({ ...current, name: event.target.value }))}
              className="h-11 w-full rounded-2xl border border-[var(--line)] px-4 outline-none transition focus:border-[var(--accent)]"
              placeholder="Crew member name"
            />
          </label>

          <label className="space-y-2 text-sm font-medium text-slate-700">
            <span>Role</span>
            <select
              value={draft.role}
              onChange={(event) =>
                setDraft((current) => ({ ...current, role: event.target.value as UserRole }))
              }
              className="h-11 w-full rounded-2xl border border-[var(--line)] px-4 outline-none transition focus:border-[var(--accent)]"
            >
              <option value="Admin">Admin</option>
              <option value="Sales">Sales</option>
              <option value="Foreman">Foreman</option>
              <option value="Worker">Worker</option>
            </select>
          </label>

          <label className="space-y-2 text-sm font-medium text-slate-700">
            <span>Hourly Rate</span>
            <input
              type="number"
              min="0"
              step="0.01"
              value={draft.baseHourlyRate}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  baseHourlyRate: Number(event.target.value),
                }))
              }
              className="h-11 w-full rounded-2xl border border-[var(--line)] px-4 outline-none transition focus:border-[var(--accent)]"
            />
          </label>
        </div>
        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button variant="secondary" className="w-full sm:w-auto" onClick={() => setModalOpen(false)}>
            Cancel
          </Button>
          <Button className="w-full sm:w-auto" onClick={handleSubmit}>
            {draft.id ? "Save Changes" : "Create User"}
          </Button>
        </div>
      </Modal>
    </div>
  );
}
