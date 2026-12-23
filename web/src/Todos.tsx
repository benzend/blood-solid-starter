import { createSignal, For, onMount, Show } from "solid-js";
import { createStore } from "solid-js/store";
import { api } from "./lib/api";
import { dripInto, splatter } from "./lib/blood";
import { isLoggedOut, reportError, userMessage } from "./lib/errors";
import NoPulse from "./NoPulse";
import type { Todo, User } from "./types";
import Vial from "./Vial";

export default function Todos(props: {
  user: User;
  focus: boolean;
  onLogOut: () => void;
  onExpired: () => void;
}) {
  // A store, so ticking a todo changes its row in place: the paint animates and focus stays put.
  const [todos, setTodos] = createStore<Todo[]>([]);
  const [state, setState] = createSignal<"loading" | "ready" | "failed">("loading");
  const [title, setTitle] = createSignal("");
  const [error, setError] = createSignal<string | null>(null);
  const busy = new Set<number | "new" | "logout">();
  let heading!: HTMLHeadingElement;
  let input!: HTMLInputElement;
  let list: HTMLUListElement | undefined;
  let mouth!: SVGElement;
  let surface!: SVGElement;

  const done = () => todos.filter((t) => t.done).length;
  const left = () => todos.length - done();

  const headline = () => {
    if (state() === "loading") return "Loading";
    if (state() === "failed") return "No pulse";
    if (todos.length === 0) return "Nothing to do";
    return left() === 0 ? "All done" : `${left()} to do`;
  };

  /** Runs one change at a time per todo, and shows what went wrong. */
  const run = async (key: number | "new" | "logout", action: () => Promise<void>) => {
    if (busy.has(key)) return;
    busy.add(key);
    setError(null);
    try {
      await action();
    } catch (err) {
      if (isLoggedOut(err)) return props.onExpired();
      setError(userMessage(err));
      reportError(err);
    } finally {
      busy.delete(key);
    }
  };

  const load = async () => {
    setState("loading");
    try {
      setTodos(await api.listTodos());
      setState("ready");
    } catch (err) {
      if (isLoggedOut(err)) return props.onExpired();
      setState("failed");
      reportError(err);
    }
  };
  onMount(() => {
    load();
    if (props.focus) heading.focus();
  });

  const logOut = () =>
    run("logout", async () => {
      await api.logOut();
      props.onLogOut();
    });

  const add = (event: SubmitEvent) => {
    event.preventDefault();
    if (!title().trim()) {
      input.focus();
      return;
    }
    run("new", async () => {
      const todo = await api.createTodo({ title: title() });
      setTodos(todos.length, todo);
      setTitle("");
    });
  };

  const toggle = async (todo: Todo, box: HTMLInputElement) => {
    await run(todo.id, async () => {
      const updated = await api.updateTodo(todo.id, { done: !todo.done });
      if (updated.done) dripInto(box, mouth, surface);
      setTodos((t) => t.id === updated.id, "done", updated.done);
    });
    // The browser ticks the box by itself. Put it back if the change was refused.
    box.checked = todo.done;
  };

  const remove = (todo: Todo, words: HTMLElement) =>
    run(todo.id, async () => {
      await api.deleteTodo(todo.id);
      const at = todos.findIndex((t) => t.id === todo.id);
      splatter(words);
      setTodos((all) => all.filter((t) => t.id !== todo.id));
      // The focused button is gone, so move to the next todo's, or back to the start.
      const next = list?.querySelectorAll<HTMLElement>(".delete");
      (next?.[Math.min(at, next.length - 1)] ?? input).focus();
    });

  return (
    <main>
      <header>
        <h1 ref={heading} tabIndex={-1}>
          {headline()}
        </h1>
        <div class="under">
          <p class="count" role="status">
            <Show when={todos.length > 0}>
              {done()} of {todos.length} done
            </Show>
          </p>
          <p class="who">
            <span>{props.user.email}</span>
            <button type="button" class="link" onClick={logOut}>
              Log out
            </button>
          </p>
        </div>
      </header>

      <Vial
        done={done()}
        total={todos.length}
        mouth={(el) => {
          mouth = el;
        }}
        surface={(el) => {
          surface = el;
        }}
      />

      <div class="sheet">
        <Show when={state() !== "failed"} fallback={<NoPulse retry={load} />}>
          <form class="add" onSubmit={add}>
            <input
              ref={input}
              value={title()}
              onInput={(e) => setTitle(e.currentTarget.value)}
              placeholder="What needs doing?"
              aria-label="New todo"
              maxLength={200}
              autocomplete="off"
            />
            <button type="submit" class="paint">
              Add
            </button>
          </form>

          <Show when={error()}>
            <p role="alert">{error()}</p>
          </Show>

          <Show when={state() === "ready" && todos.length === 0}>
            <p class="empty">Add a todo, tick it off, and the vial fills up.</p>
          </Show>

          <ul ref={list}>
            <For each={todos}>
              {(todo) => {
                let words!: HTMLSpanElement;
                return (
                  <li>
                    <label>
                      <input
                        type="checkbox"
                        checked={todo.done}
                        onChange={(e) => toggle(todo, e.currentTarget)}
                      />
                      <span class="title">
                        <span ref={words} classList={{ struck: true, done: todo.done }}>
                          {todo.title}
                        </span>
                      </span>
                    </label>
                    <button
                      type="button"
                      class="delete"
                      aria-label={`Delete "${todo.title}"`}
                      onClick={() => remove(todo, words)}
                    >
                      Delete
                    </button>
                  </li>
                );
              }}
            </For>
          </ul>
        </Show>
      </div>
    </main>
  );
}
