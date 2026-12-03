"use client";

import { useState } from "react";
import { Tab, Tabs } from "@mui/material";
import { CategoriesAdminPanel } from "./CategoriesAdminPanel";
import { ProductsAdminPanel } from "./ProductsAdminPanel";

export function AdminMenuWorkspace() {
  const [tab, setTab] = useState<"products" | "categories">("products");

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#8F4E22]">Menu Management</p>
        <h2 className="font-display text-2xl font-bold text-[#24140D]">Menu & Categories</h2>
      </header>

      <Tabs
        value={tab}
        onChange={(_, value: "products" | "categories") => setTab(value)}
        variant="scrollable"
        allowScrollButtonsMobile
        sx={{
          borderBottom: "1px solid #E6D5C3",
          "& .MuiTab-root": { textTransform: "none", fontWeight: 700, color: "#6B5C52" },
          "& .Mui-selected": { color: "#8F4E22" },
          "& .MuiTabs-indicator": { backgroundColor: "#B86B35" },
        }}
      >
        <Tab value="products" label="Products" />
        <Tab value="categories" label="Categories" />
      </Tabs>

      {tab === "products" ? <ProductsAdminPanel /> : <CategoriesAdminPanel />}
    </div>
  );
}
