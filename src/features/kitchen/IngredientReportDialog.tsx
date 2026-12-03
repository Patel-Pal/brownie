"use client";

import { useState } from "react";
import {
  Autocomplete,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  TextField,
} from "@mui/material";
import { formatShortDate } from "@/utils/format";
import { formatIstTime } from "@/lib/order-number";
import { useIngredientOptions, useKitchenReports, useReportIngredient } from "@/features/orders/orders.api";
import type { IngredientDTO } from "@/types";

interface IngredientReportDialogProps {
  open: boolean;
  onClose: () => void;
}

/** Kitchen reports an unavailable ingredient; admins are notified in real time. */
export function IngredientReportDialog({ open, onClose }: IngredientReportDialogProps) {
  const [selected, setSelected] = useState<IngredientDTO | null>(null);
  const [note, setNote] = useState("");
  const ingredients = useIngredientOptions(open);
  const reports = useKitchenReports(open);
  const report = useReportIngredient();

  const noteValid = note.trim().length >= 3;

  const submit = () => {
    if (!selected || !noteValid) return;
    report.mutate(
      { ingredientId: selected.id, note: note.trim() },
      {
        onSuccess: () => {
          setSelected(null);
          setNote("");
        },
      }
    );
  };

  return (
    <Dialog open={open} onClose={report.isPending ? undefined : onClose} fullWidth maxWidth="sm">
      <DialogTitle sx={{ fontFamily: "var(--font-display, serif)", fontWeight: 700 }}>
        Report unavailable ingredient
      </DialogTitle>
      <DialogContent className="space-y-4">
        <Autocomplete
          options={ingredients.data ?? []}
          loading={ingredients.isLoading}
          value={selected}
          onChange={(_, value) => setSelected(value)}
          getOptionLabel={(option) => option.name}
          isOptionEqualToValue={(a, b) => a.id === b.id}
          renderInput={(params) => <TextField {...params} label="Ingredient" placeholder="Search ingredient" />}
        />
        <TextField
          fullWidth
          multiline
          minRows={2}
          label="What is the issue?"
          placeholder="e.g. Out of dark chocolate until the evening delivery"
          value={note}
          onChange={(e) => setNote(e.target.value.slice(0, 200))}
          helperText={note.length > 0 && !noteValid ? "Describe the issue in at least 3 characters." : " "}
          error={note.length > 0 && !noteValid}
        />

        <div>
          <h4 className="mb-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#8F4E22]">Recent reports</h4>
          {reports.isLoading ? (
            <p className="text-sm text-[#6E5547]">Loading...</p>
          ) : (reports.data ?? []).length === 0 ? (
            <p className="text-sm text-[#6E5547]">No ingredient reports yet.</p>
          ) : (
            <ul className="max-h-48 space-y-2 overflow-y-auto pr-1">
              {(reports.data ?? []).slice(0, 20).map((item) => (
                <li key={item.id} className="rounded-lg border border-[#EFE3D5] bg-[#FBF6EF] px-3 py-2 text-sm">
                  <p className="font-bold text-[#24140D]">{item.ingredientName}</p>
                  <p className="text-[#5A301F]">{item.note}</p>
                  <p className="text-xs text-[#6E5547]">
                    {item.reportedByName} · {formatShortDate(item.createdAt)} {formatIstTime(item.createdAt)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5 }}>
        <Button onClick={onClose} color="inherit" disabled={report.isPending}>
          Close
        </Button>
        <Button variant="contained" onClick={submit} disabled={!selected || !noteValid || report.isPending}>
          {report.isPending ? "Reporting..." : "Report to team"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
