import { cleanup, fireEvent, render, screen, waitFor } from "@solidjs/testing-library";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import App from "./App";
import { api } from "./lib/api";
import { ApiRequestError } from "./lib/errors";

vi.mock("./lib/api", () => ({
  api: { me: vi.fn(), signUp: vi.fn(), logIn: vi.fn(), logOut: vi.fn(), listTodos: vi.fn() },
}));

const ada = { id: 1, email: "ada@example.test" };
const loggedOut = new ApiRequestError("Log in to continue.", 401, null);

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(api.listTodos).mockResolvedValue([]);
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const heading = (name: string) => screen.findByRole("heading", { name });
const fill = (password: string) => {
  fireEvent.input(screen.getByLabelText("Email"), { target: { value: ada.email } });
  fireEvent.input(screen.getByLabelText("Password"), { target: { value: password } });
};
const submit = () => {
  const form = screen.getByLabelText("Email").closest("form");
  if (form) fireEvent.submit(form);
};

it("goes straight to the todos when already logged in", async () => {
  vi.mocked(api.me).mockResolvedValue(ada);
  render(() => <App />);
  await heading("Nothing to do");
  expect(screen.getByText(ada.email)).toBeTruthy();
});

it("logs in, then logs out, moving focus to each new screen", async () => {
  vi.mocked(api.me).mockRejectedValue(loggedOut);
  vi.mocked(api.logIn).mockResolvedValue(ada);
  vi.mocked(api.logOut).mockResolvedValue(undefined);
  render(() => <App />);
  await heading("Log in");
  fill("correct horse");
  submit();

  const todos = await heading("Nothing to do");
  expect(api.logIn).toHaveBeenCalledWith({ email: ada.email, password: "correct horse" });
  expect(document.activeElement).toBe(todos);

  fireEvent.click(screen.getByRole("button", { name: "Log out" }));
  const login = await heading("Log in");
  expect(document.activeElement).toBe(login);
  expect(screen.getByLabelText<HTMLInputElement>("Password").value).toBe("");
});

it("shows why logging in failed and keeps what was typed", async () => {
  vi.mocked(api.me).mockRejectedValue(loggedOut);
  vi.mocked(api.logIn).mockRejectedValue(
    new ApiRequestError("Wrong email or password.", 401, null),
  );
  render(() => <App />);
  await heading("Log in");
  fill("wrong");
  submit();
  expect((await screen.findByRole("alert")).textContent).toBe("Wrong email or password.");
  expect(screen.getByLabelText<HTMLInputElement>("Email").value).toBe(ada.email);
});

it("signs up", async () => {
  vi.mocked(api.me).mockRejectedValue(loggedOut);
  vi.mocked(api.signUp).mockResolvedValue(ada);
  render(() => <App />);
  fireEvent.click(await screen.findByRole("button", { name: "Sign up" }));
  await heading("Sign up");
  expect(screen.getByLabelText("Password").getAttribute("autocomplete")).toBe("new-password");
  fill("correct horse");
  submit();
  await heading("Nothing to do");
  expect(api.logIn).not.toHaveBeenCalled();
});

it("explains a session that ended", async () => {
  vi.mocked(api.me).mockResolvedValue(ada);
  vi.mocked(api.listTodos).mockRejectedValue(loggedOut);
  render(() => <App />);
  await heading("Log in");
  expect(screen.getByRole("alert").textContent).toBe("Your session ended. Log in to continue.");
});

it("offers another try when the server is down", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.mocked(api.me).mockRejectedValueOnce(new TypeError("fetch failed")).mockResolvedValueOnce(ada);
  render(() => <App />);
  fireEvent.click(await screen.findByRole("button", { name: "Try again" }));
  await waitFor(() => heading("Nothing to do"));
});
