import { createSignal, flush, onSettled, Show } from "solid-js";
import { api } from "./lib/api";
import { reportError, userMessage } from "./lib/errors";
import type { User } from "./types";
import Vial from "./Vial";

const PASSWORD_MIN = 8;

/** Log in and sign up, on one screen. */
export default function Auth(props: {
  focus: boolean;
  notice: string | null;
  onUser: (user: User) => void;
}) {
  const [joining, setJoining] = createSignal(false);
  const [email, setEmail] = createSignal("");
  const [password, setPassword] = createSignal("");
  const [error, setError] = createSignal(() => props.notice);
  const [busy, setBusy] = createSignal(false);
  let heading!: HTMLHeadingElement;

  onSettled(() => {
    if (props.focus) heading.focus();
  });

  const submit = async (event: SubmitEvent) => {
    event.preventDefault();
    flush(); // A password manager can fill and submit at once, before Solid settles the values.
    if (busy()) return;
    setBusy(true);
    setError(null);
    try {
      const input = { email: email(), password: password() };
      props.onUser(await (joining() ? api.signUp(input) : api.logIn(input)));
    } catch (err) {
      setError(userMessage(err));
      reportError(err);
    } finally {
      setBusy(false);
    }
  };

  const swap = () => {
    setJoining(!joining());
    setError(null);
  };

  // A new password fills the vial: one mark for each character it needs.
  const typed = () => (joining() ? Math.min([...password()].length, PASSWORD_MIN) : 0);

  return (
    <main>
      <header>
        <h1 ref={heading} tabindex={-1}>
          {joining() ? "Sign up" : "Log in"}
        </h1>
      </header>

      <Vial done={typed()} total={joining() ? PASSWORD_MIN : 0} />

      <div class="sheet">
        <Show when={error()}>
          <p role="alert">{error()}</p>
        </Show>
        <form class="account-form" onSubmit={submit}>
          <label for="email">Email</label>
          <input
            id="email"
            type="email"
            required
            maxlength={254}
            autocomplete="username"
            value={email()}
            onInput={(e) => setEmail(e.currentTarget.value)}
          />
          <label for="password">Password</label>
          <input
            id="password"
            type="password"
            required
            maxlength={128}
            autocomplete={joining() ? "new-password" : "current-password"}
            aria-describedby={joining() ? "password-hint" : undefined}
            value={password()}
            onInput={(e) => setPassword(e.currentTarget.value)}
          />
          <Show when={joining()}>
            <p id="password-hint" class="hint">
              At least {PASSWORD_MIN} characters
            </p>
          </Show>
          <button type="submit" class="paint">
            {joining() ? "Sign up" : "Log in"}
          </button>
        </form>
        <p class="swap">
          {joining() ? "Have an account?" : "No account yet?"}{" "}
          <button type="button" class="link" onClick={swap}>
            {joining() ? "Log in" : "Sign up"}
          </button>
        </p>
      </div>
    </main>
  );
}
