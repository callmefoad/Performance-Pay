"use client";

import { useState } from "react";
import { seedData } from "@/lib/mock-data";
import type { Classification, ClassificationType, SeedData } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Modal } from "@/components/ui/modal";
import { SectionHeader } from "@/components/ui/section-header";
import { formatCurrency, formatPercent } from "@/lib/utils";

type ClassificationsViewProps = {
  data?: SeedData;
};

type ClassificationDraft = {
  id?: string;
  title: string;
  type: ClassificationType;
  rate: number;
};

const emptyDraft: ClassificationDraft = {
  title: "",
  type: "Percentage",
  rate: 10,
};

export function ClassificationsView({ data = seedData }: ClassificationsViewProps) {
  const [items, setItems] = useState(data.classifications);
  const [draft, setDraft] = useState<ClassificationDraft>(emptyDraft);
  const [modalOpen, setModalOpen] = useState(false);

  const openCreate = () => {
    setDraft(emptyDraft);
    setModalOpen(true);
  };

  const openEdit = (classification: Classification) => {
    setDraft({
      id: classification.id,
      title: classification.title,
      type: classification.type,
      rate: classification.rate,
    });
    setModalOpen(true);
  };

  const handleSubmit = () => {
    if (!draft.title.trim()) {
      return;
    }

    if (draft.id) {
      setItems((current) =>
        current.map((item) =>
          item.id === draft.id
            ? { ...item, title: draft.title.trim(), type: draft.type, rate: draft.rate }
            : item,
        ),
      );
    } else {
      setItems((current) => [
        {
          id: `classification-${draft.title.toLowerCase().replaceAll(" ", "-")}`,
          title: draft.title.trim(),
          type: draft.type,
          rate: draft.rate,
          createdAt: new Date().toISOString(),
        },
        ...current,
      ]);
    }

    setModalOpen(false);
  };

  return (
    <div className="space-y-6 md:space-y-8">
      <SectionHeader
        eyebrow="Pay Structures"
        title="Classifications"
        description="Define percentage and item-based performance triggers for each project type."
        action={<Button className="w-full sm:w-auto" onClick={openCreate}>Add Classification</Button>}
      />

      <div className="grid gap-4 md:hidden">
        {items.map((item) => (
          <Card key={item.id}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-slate-950">{item.title}</h2>
                <p className="mt-1 text-xs uppercase tracking-[0.16em] text-slate-400">{item.type}</p>
              </div>
              <span className="rounded-full bg-[var(--accent-soft)] px-3 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-[var(--accent-strong)]">
                {item.type === "Percentage" ? formatPercent(item.rate) : formatCurrency(item.rate)}
              </span>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <Button variant="secondary" size="sm" className="w-full" onClick={() => openEdit(item)}>
                Edit
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="w-full"
                onClick={() => setItems((current) => current.filter((candidate) => candidate.id !== item.id))}
              >
                Delete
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
                <th className="px-5 py-3 font-medium">Title</th>
                <th className="px-5 py-3 font-medium">Type</th>
                <th className="px-5 py-3 font-medium">Rate</th>
                <th className="px-5 py-3 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id} className="border-t border-[var(--line)] text-slate-700">
                  <td className="px-5 py-4 font-semibold text-slate-950">{item.title}</td>
                  <td className="px-5 py-4">{item.type}</td>
                  <td className="px-5 py-4">
                    {item.type === "Percentage" ? formatPercent(item.rate) : formatCurrency(item.rate)}
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex gap-2">
                      <Button variant="secondary" size="sm" onClick={() => openEdit(item)}>
                        Edit
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setItems((current) => current.filter((candidate) => candidate.id !== item.id))}
                      >
                        Delete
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
        title={draft.id ? "Edit Classification" : "Add Classification"}
        description="Create reusable pay structures that can be attached to jobs manually or during CSV cleanup."
      >
        <div className="grid gap-4 md:grid-cols-2">
          <label className="space-y-2 text-sm font-medium text-slate-700 md:col-span-2">
            <span>Title</span>
            <input
              value={draft.title}
              onChange={(event) => setDraft((current) => ({ ...current, title: event.target.value }))}
              className="h-11 w-full rounded-2xl border border-[var(--line)] px-4 outline-none transition focus:border-[var(--accent)]"
              placeholder="Crawl space drain"
            />
          </label>

          <label className="space-y-2 text-sm font-medium text-slate-700">
            <span>Type</span>
            <select
              value={draft.type}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  type: event.target.value as ClassificationType,
                }))
              }
              className="h-11 w-full rounded-2xl border border-[var(--line)] px-4 outline-none transition focus:border-[var(--accent)]"
            >
              <option value="Percentage">Percentage</option>
              <option value="Item">Item</option>
              <option value="Flat Item">Flat Item</option>
            </select>
          </label>

          <label className="space-y-2 text-sm font-medium text-slate-700">
            <span>Rate</span>
            <input
              type="number"
              min="0"
              step="0.01"
              value={draft.rate}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  rate: Number(event.target.value),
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
            {draft.id ? "Save Changes" : "Create Classification"}
          </Button>
        </div>
      </Modal>
    </div>
  );
}
