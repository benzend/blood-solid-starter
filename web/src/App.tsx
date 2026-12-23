import { createSignal, Match, onSettled, Show, Switch } from "solid-js";
import Auth from "./Auth";
import { api } from "./lib/api";
import { isLoggedOut, reportError } from "./lib/errors";
import NoPulse from "./NoPulse";
import Todos from "./Todos";
import type { User } from "./types";
import Vial from "./Vial";

/** Asks who is logged in, then shows their todos or the log-in screen. */
export default function App() {
  const [state, setState] = createSignal<"loading" | "failed" | "ready">("loading");
  const [user, setUser] = createSignal<User | null>(null);
  const [notice, setNotice] = createSignal<string | null>(null);
  // The first screen leaves focus alone. Later ones take it, since the button that led there is gone.
  const [moved, setMoved] = createSignal(false);

  const load = async () => {
    setState("loading");
    try {
      setUser(await api.me());
      setState("ready");
    } catch (err) {
      setState(isLoggedOut(err) ? "ready" : "failed");
      reportError(err);
    }
  };
  onSettled(() => {
    load();
  });

  const show = (next: User | null, why: string | null = null) => {
    setMoved(true);
    setNotice(why);
    setUser(next);
  };

  return (
    <Switch>
      <Match when={state() !== "ready"}>
        <main>
          <header>
            <h1>{state() === "loading" ? "Loading" : "No pulse"}</h1>
          </header>
          <Vial done={0} total={0} />
          <div class="sheet">
            <Show when={state() === "failed"}>
              <NoPulse retry={load} />
            </Show>
          </div>
        </main>
      </Match>
      <Match when={user()}>
        {(who) => (
          <Todos
            user={who()}
            focus={moved()}
            onLogOut={() => show(null)}
            onExpired={() => show(null, "Your session ended. Log in to continue.")}
          />
        )}
      </Match>
      <Match when={!user()}>
        <Auth focus={moved()} notice={notice()} onUser={(who) => show(who)} />
      </Match>
    </Switch>
  );
}
