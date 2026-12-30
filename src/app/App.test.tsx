import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { ThemeProvider } from "next-themes";
import { AuthProvider } from "@/lib/auth-context";
import App from "./App";

describe("AssetVault App", () => {
  it("renders login screen when unauthenticated", () => {
    localStorage.clear();
    render(
      <ThemeProvider attribute="class" defaultTheme="light">
        <MemoryRouter initialEntries={["/login"]}>
          <AuthProvider>
            <App />
          </AuthProvider>
        </MemoryRouter>
      </ThemeProvider>
    );
    expect(screen.getByText(/Welcome back/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^Login$/i })).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /Sign Up/i })
    ).not.toBeInTheDocument();
  });
});
