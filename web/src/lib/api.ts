// The API calls. Their types are written by the server (`make types`), so they can't drift.
import type { ApiError, Credentials, NewTodo, Todo, UpdateTodo, User } from "../types";
import { ApiRequestError } from "./errors";

async function request<T>(path: string, method = "GET", body?: unknown): Promise<T> {
  const res = await fetch(`/api${path}`, {
    method,
    headers: body === undefined ? {} : { "Content-Type": "application/json" },
    body: body === undefined ? null : JSON.stringify(body),
  });
  if (!res.ok) {
    // An overloaded server answers in plain text, so the body isn't always JSON.
    const err: ApiError = await res
      .json()
      .catch(() => ({ message: "The server is busy. Try again in a moment." }));
    throw new ApiRequestError(err.message, res.status, res.headers.get("x-request-id"));
  }
  return (res.status === 204 ? undefined : await res.json()) as T;
}

export const api = {
  me: () => request<User>("/auth/me"),
  signUp: (input: Credentials) => request<User>("/auth/signup", "POST", input),
  logIn: (input: Credentials) => request<User>("/auth/login", "POST", input),
  logOut: () => request<void>("/auth/logout", "POST"),
  listTodos: () => request<Todo[]>("/todos"),
  createTodo: (input: NewTodo) => request<Todo>("/todos", "POST", input),
  updateTodo: (id: number, input: UpdateTodo) => request<Todo>(`/todos/${id}`, "PATCH", input),
  deleteTodo: (id: number) => request<void>(`/todos/${id}`, "DELETE"),
};
