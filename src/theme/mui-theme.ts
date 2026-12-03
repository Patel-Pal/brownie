"use client";

import { createTheme } from "@mui/material/styles";

export const brownieTheme = createTheme({
  palette: {
    mode: "light",
    primary: {
      main: "#3B2117",
      light: "#5A301F",
      dark: "#24140D",
      contrastText: "#FBF6EF",
    },
    secondary: {
      main: "#B86B35",
      light: "#D4A373",
      dark: "#8F4E22",
      contrastText: "#FFFFFF",
    },
    background: {
      default: "#FBF6EF",
      paper: "#FFFFFF",
    },
    text: {
      primary: "#2B1A12",
      secondary: "#6E5547",
    },
    divider: "#E6D5C3",
    success: {
      main: "#2F6F4E",
    },
    warning: {
      main: "#C97A2B",
    },
    error: {
      main: "#B5382A",
    },
  },
  typography: {
    fontFamily: "var(--font-jakarta), system-ui, -apple-system, sans-serif",
    h1: {
      fontFamily: "var(--font-cormorant), Georgia, serif",
      fontWeight: 700,
      letterSpacing: "-0.02em",
    },
    h2: {
      fontFamily: "var(--font-cormorant), Georgia, serif",
      fontWeight: 700,
      letterSpacing: "-0.015em",
    },
    h3: {
      fontFamily: "var(--font-cormorant), Georgia, serif",
      fontWeight: 600,
    },
    h4: {
      fontFamily: "var(--font-cormorant), Georgia, serif",
      fontWeight: 600,
    },
    button: {
      textTransform: "none",
      fontWeight: 600,
      letterSpacing: "0.01em",
    },
  },
  shape: {
    borderRadius: 12,
  },
  components: {
    MuiButton: {
      styleOverrides: {
        root: {
          borderRadius: 999,
          paddingInline: 22,
          paddingBlock: 10,
          boxShadow: "none",
          "&:hover": {
            boxShadow: "0 8px 20px rgba(36, 20, 13, 0.14)",
          },
        },
        sizeLarge: {
          paddingInline: 28,
          paddingBlock: 13,
          fontSize: "0.975rem",
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          borderRadius: 18,
          border: "1px solid #EFE3D5",
          boxShadow: "0 10px 30px rgba(36, 20, 13, 0.04)",
        },
      },
    },
    MuiTextField: {
      defaultProps: {
        variant: "outlined",
      },
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          borderRadius: 12,
          backgroundColor: "#FFFFFF",
          "& fieldset": {
            borderColor: "#DFCBB6",
          },
          "&:hover fieldset": {
            borderColor: "#B86B35",
          },
        },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: {
          fontWeight: 500,
        },
      },
    },
  },
});
