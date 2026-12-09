import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import Landing from "./Landing";

vi.mock("../context/auth", () => ({
  useAuth: () => ({ user: null, loading: false, login: vi.fn(), logout: vi.fn(), isAdmin: false }),
}));

describe("landing page", () => {
  it("renders the hero headline and primary call to action", () => {
    render(
      <MemoryRouter>
        <Landing />
      </MemoryRouter>
    );

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(/parking/i);
    const ctas = screen.getAllByRole("link", { name: /open the dashboard|sign in/i });
    expect(ctas.length).toBeGreaterThan(0);
  });

  it("links sign in to the login route", () => {
    render(
      <MemoryRouter>
        <Landing />
      </MemoryRouter>
    );
    const signIn = screen.getAllByRole("link", { name: /sign in/i })[0];
    expect(signIn).toHaveAttribute("href", "/login");
  });

  it("lists the product features and engineering notes", () => {
    render(
      <MemoryRouter>
        <Landing />
      </MemoryRouter>
    );
    expect(screen.getByText(/atomic check-in/i)).toBeInTheDocument();
    expect(screen.getAllByText(/decimal-safe/i).length).toBeGreaterThan(0);
  });
});
