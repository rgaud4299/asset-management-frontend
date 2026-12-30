// Dynamic theme palette definitions and storage synchronization

export interface ColorTheme {
  name: string;
  id: string;
  colors: {
    50: string;
    100: string;
    200: string;
    300: string;
    400: string;
    500: string;
    600: string;
    700: string;
    800: string;
    900: string;
    950: string;
  };
}

export const COLOR_THEMES: ColorTheme[] = [
  {
    name: "Indigo",
    id: "indigo",
    colors: {
      50: "#eef2ff",
      100: "#e0e7ff",
      200: "#c7d2fe",
      300: "#a5b4fc",
      400: "#818cf8",
      500: "#6366f1",
      600: "#4f46e5",
      700: "#4338ca",
      800: "#3730a3",
      900: "#312e81",
      950: "#1e1b4b",
    },
  },
  {
    name: "Emerald",
    id: "emerald",
    colors: {
      50: "#ecfdf5",
      100: "#d1fae5",
      200: "#a7f3d0",
      300: "#6ee7b7",
      400: "#34d399",
      500: "#10b981",
      600: "#059669",
      700: "#047857",
      800: "#065f46",
      900: "#064e3b",
      950: "#022c22",
    },
  },
  {
    name: "Violet",
    id: "violet",
    colors: {
      50: "#f5f3ff",
      100: "#ede9fe",
      200: "#ddd6fe",
      300: "#c4b5fd",
      400: "#a78bfa",
      500: "#8b5cf6",
      600: "#7c3aed",
      700: "#6d28d9",
      800: "#5b21b6",
      900: "#4c1d95",
      950: "#2e1065",
    },
  },
  {
    name: "Rose",
    id: "rose",
    colors: {
      50: "#fff1f2",
      100: "#ffe4e6",
      200: "#fecdd3",
      300: "#fda4af",
      400: "#fb7185",
      500: "#f43f5e",
      600: "#e11d48",
      700: "#be123c",
      800: "#9f1239",
      900: "#881337",
      950: "#4c0519",
    },
  },
  {
    name: "Amber",
    id: "amber",
    colors: {
      50: "#fffbeb",
      100: "#fef3c7",
      200: "#fde68a",
      300: "#fcd34d",
      400: "#fbbf24",
      500: "#f59e0b",
      600: "#d97706",
      700: "#b45309",
      800: "#92400e",
      900: "#78350f",
      950: "#451a03",
    },
  },
  {
    name: "Blue",
    id: "blue",
    colors: {
      50: "#eff6ff",
      100: "#dbeafe",
      200: "#bfdbfe",
      300: "#93c5fd",
      400: "#60a5fa",
      500: "#3b82f6",
      600: "#2563eb",
      700: "#1d4ed8",
      800: "#1e40af",
      900: "#1e3a8a",
      950: "#172554",
    },
  },
];

export const getSavedColorTheme = (): string => {
  if (typeof window === "undefined") return "indigo";
  try {
    const saved =
      localStorage.getItem("assetvault_color_theme") ||
      localStorage.getItem("nerotix_sso_color_theme") ||
      localStorage.getItem("finanzol_color_theme");
    if (saved && COLOR_THEMES.some((t) => t.id === saved)) {
      return saved;
    }
  } catch {
    // ignore
  }
  return "indigo";
};

export const applyColorThemeGlobal = (themeId: string) => {
  if (typeof document === "undefined") return;
  const selected =
    COLOR_THEMES.find((t) => t.id === themeId) || COLOR_THEMES[0];
  const root = document.documentElement;

  Object.entries(selected.colors).forEach(([shade, hex]) => {
    root.style.setProperty(`--theme-primary-${shade}`, hex);
    root.style.setProperty(`--color-primary-${shade}`, hex);
  });
  root.style.setProperty("--theme-primary", selected.colors[600]);
  root.style.setProperty("--color-primary", selected.colors[600]);
  root.setAttribute("data-theme", selected.id);

  try {
    localStorage.setItem("assetvault_color_theme", selected.id);
  } catch {
    // ignore
  }

  try {
    window.dispatchEvent(
      new CustomEvent("color-theme-changed", { detail: { themeId: selected.id } })
    );
  } catch {
    // ignore
  }
};

export const syncAllThemes = () => {
  if (typeof document === "undefined") return;
  applyColorThemeGlobal(getSavedColorTheme());

  try {
    document.documentElement.classList.remove("dark");
    localStorage.setItem("assetvault_theme", "light");
    localStorage.setItem("theme", "light");
  } catch {
    // ignore
  }
};
