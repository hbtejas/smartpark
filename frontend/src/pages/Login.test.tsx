import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import Login from "../pages/Login";
import { ToastProvider } from "../components/ui/toaster";

const loginMock = vi.fn();

vi.mock("../context/auth", () => ({
  useAuth: () => ({ user: null, loading: false, login: loginMock, logout: vi.fn(), isAdmin: false }),
}));

function renderLogin() {
  return render(
    <MemoryRouter initialEntries={["/login"]}>
      <ToastProvider>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/dashboard" element={<div>Dashboard home</div>} />
        </Routes>
      </ToastProvider>
    </MemoryRouter>
  );
}

describe("login form", () => {
  beforeEach(() => loginMock.mockReset());

  it("shows validation errors for an invalid email", async () => {
    renderLogin();
    await userEvent.type(screen.getByLabelText(/email/i), "not-an-email");
    await userEvent.type(screen.getByLabelText(/^password$/i), "secret");
    fireEvent.submit(screen.getByRole("button", { name: /sign in/i }).closest("form")!);
    expect(await screen.findByText(/valid email/i)).toBeInTheDocument();
    expect(loginMock).not.toHaveBeenCalled();
  });

  it("submits valid credentials and navigates to the dashboard", async () => {
    loginMock.mockResolvedValue(undefined);
    renderLogin();
    await userEvent.type(screen.getByLabelText(/email/i), "admin@smartpark.com");
    await userEvent.type(screen.getByLabelText(/^password$/i), "Password123!");
    await userEvent.click(screen.getByRole("button", { name: /sign in/i }));

    await waitFor(() => expect(loginMock).toHaveBeenCalledWith("admin@smartpark.com", "Password123!"));
    expect(await screen.findByText(/dashboard home/i)).toBeInTheDocument();
  });

  it("renders the demo credentials hint", () => {
    renderLogin();
    expect(screen.getByText(/admin@smartpark.com/i)).toBeInTheDocument();
  });
});
