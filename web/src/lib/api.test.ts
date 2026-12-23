import { afterEach, expect, it, vi } from "vitest";
import { api } from "./api";

const answer = (body: string | null, init: ResponseInit) => {
  const fetch = vi.fn().mockResolvedValue(new Response(body, init));
  vi.stubGlobal("fetch", fetch);
  return fetch;
};

afterEach(() => vi.unstubAllGlobals());

it("sends JSON and reads the answer", async () => {
  const fetch = answer('{"id":1,"title":"Buy milk","done":false}', { status: 201 });
  expect(await api.createTodo({ title: "Buy milk" })).toEqual({
    id: 1,
    title: "Buy milk",
    done: false,
  });
  expect(fetch).toHaveBeenCalledWith("/api/todos", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: '{"title":"Buy milk"}',
  });
});

it("reads an empty answer", async () => {
  answer(null, { status: 204 });
  expect(await api.deleteTodo(1)).toBeUndefined();
});

it("fails with the server's message and request ID", async () => {
  answer('{"message":"Not found."}', { status: 404, headers: { "x-request-id": "req-1" } });
  await expect(api.deleteTodo(1)).rejects.toMatchObject({
    message: "Not found.",
    status: 404,
    requestId: "req-1",
  });
});

it("explains an overloaded server, which doesn't answer in JSON", async () => {
  answer("Service Unavailable", { status: 503 });
  await expect(api.listTodos()).rejects.toThrow("The server is busy. Try again in a moment.");
});
