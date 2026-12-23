import { cleanup, fireEvent, render, screen, waitFor } from "@solidjs/testing-library";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { api } from "./lib/api";
import { ApiRequestError } from "./lib/errors";
import Todos from "./Todos";
import type { Todo } from "./types";

vi.mock("./lib/api", () => ({
  api: {
    listTodos: vi.fn(),
    createTodo: vi.fn(),
    updateTodo: vi.fn(),
    deleteTodo: vi.fn(),
    logOut: vi.fn(),
  },
}));

let milk: Todo;
let books: Todo;

beforeEach(() => {
  // Made fresh each time, because the page's store changes the objects it's given.
  milk = { id: 1, title: "Buy milk", done: false };
  books = { id: 2, title: "Return books", done: false };
  vi.resetAllMocks();
  // happy-dom has no animations, so test as someone who has turned them off.
  vi.stubGlobal("matchMedia", () => ({ matches: true }));
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const onLogOut = vi.fn();
const onExpired = vi.fn();
const ada = { id: 1, email: "ada@example.test" };
const show = () =>
  render(() => <Todos user={ada} focus={false} onLogOut={onLogOut} onExpired={onExpired} />);

const box = (name: string) => screen.findByRole<HTMLInputElement>("checkbox", { name });
const headline = () => screen.getByRole("heading").textContent;

it("starts empty, then adds a todo and clears the box", async () => {
  vi.mocked(api.listTodos).mockResolvedValue([]);
  vi.mocked(api.createTodo).mockResolvedValue(milk);
  show();
  await screen.findByText("Add a todo, tick it off, and the vial fills up.");

  const input = screen.getByLabelText<HTMLInputElement>("New todo");
  fireEvent.input(input, { target: { value: "Buy milk" } });
  fireEvent.click(screen.getByRole("button", { name: "Add" }));

  await box("Buy milk");
  expect(api.createTodo).toHaveBeenCalledWith({ title: "Buy milk" });
  expect(input.value).toBe("");
  expect(headline()).toBe("1 to do");
});

it("doesn't send an empty todo", async () => {
  vi.mocked(api.listTodos).mockResolvedValue([]);
  show();
  fireEvent.input(await screen.findByLabelText("New todo"), { target: { value: "   " } });
  fireEvent.click(screen.getByRole("button", { name: "Add" }));
  expect(api.createTodo).not.toHaveBeenCalled();
});

it("ticks todos off, keeping the same row, until all are done", async () => {
  vi.mocked(api.listTodos).mockResolvedValue([milk, { ...books, done: true }]);
  vi.mocked(api.updateTodo).mockResolvedValue({ ...milk, done: true });
  show();
  const row = await box("Buy milk");
  expect(screen.getByRole("status").textContent).toBe("1 of 2 done");

  fireEvent.click(row);

  await waitFor(() => expect(headline()).toBe("All done"));
  expect(api.updateTodo).toHaveBeenCalledWith(1, { done: true });
  expect(await box("Buy milk")).toBe(row);
  expect(row.checked).toBe(true);
});

it("unticks the box again when the change fails", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.mocked(api.listTodos).mockResolvedValue([milk]);
  vi.mocked(api.updateTodo).mockRejectedValue(
    new ApiRequestError("Something went wrong.", 500, "req-7"),
  );
  show();
  const row = await box("Buy milk");

  fireEvent.click(row);

  expect((await screen.findByRole("alert")).textContent).toBe("Something went wrong. (ref req-7)");
  await waitFor(() => expect(row.checked).toBe(false));
  expect(headline()).toBe("1 to do");
});

it("deletes a todo and moves focus to the next one", async () => {
  vi.mocked(api.listTodos).mockResolvedValue([milk, books]);
  vi.mocked(api.deleteTodo).mockResolvedValue(undefined);
  show();
  fireEvent.click(await screen.findByRole("button", { name: 'Delete "Buy milk"' }));

  await waitFor(() => expect(screen.queryByText("Buy milk")).toBeNull());
  expect(document.activeElement?.getAttribute("aria-label")).toBe('Delete "Return books"');

  fireEvent.click(screen.getByRole("button", { name: 'Delete "Return books"' }));
  await waitFor(() => expect(headline()).toBe("Nothing to do"));
  expect(document.activeElement).toBe(screen.getByLabelText("New todo"));
});

it("offers another try when the todos don't load", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.mocked(api.listTodos).mockRejectedValueOnce(new TypeError("fetch failed"));
  vi.mocked(api.listTodos).mockResolvedValueOnce([milk]);
  show();
  fireEvent.click(await screen.findByRole("button", { name: "Try again" }));
  await box("Buy milk");
});

it("logs out", async () => {
  vi.mocked(api.listTodos).mockResolvedValue([]);
  vi.mocked(api.logOut).mockResolvedValue(undefined);
  show();
  expect(screen.getByText("ada@example.test")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Log out" }));
  await waitFor(() => expect(onLogOut).toHaveBeenCalled());
});

it("goes back to logging in when the session has ended", async () => {
  vi.mocked(api.listTodos).mockResolvedValue([milk]);
  vi.mocked(api.updateTodo).mockRejectedValue(new ApiRequestError("Log in.", 401, null));
  show();
  fireEvent.click(await box("Buy milk"));
  await waitFor(() => expect(onExpired).toHaveBeenCalled());
});
