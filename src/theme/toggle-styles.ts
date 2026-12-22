/**
 * Clear selected state for MUI ToggleButtons (the default is only a faint grey tint).
 * Matches the brand-filled size/variation buttons on the waiter product card.
 */
export const highlightedToggleSx = {
  textTransform: "none",
  fontWeight: 700,
  color: "#5A301F",
  borderColor: "#E6D5C3",
  backgroundColor: "#FFFFFF",
  "&:hover": { backgroundColor: "#F6ECE0" },
  "&.Mui-selected": {
    color: "#FFFFFF",
    backgroundColor: "#B86B35",
    borderColor: "#B86B35",
  },
  "&.Mui-selected:hover": { backgroundColor: "#8F4E22" },
  "&.Mui-disabled.Mui-selected": { color: "#FFFFFF", backgroundColor: "#D7A77F" },
};
