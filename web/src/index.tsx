import { render } from "solid-js/web";
import App from "./App";
import { reportError } from "./lib/errors";
import "@fontsource-variable/martian-mono/standard.css";
import "./index.css";

// Anything thrown outside a component or a handled promise.
window.addEventListener("error", (event) => reportError(event.error ?? event.message));
window.addEventListener("unhandledrejection", (event) => reportError(event.reason));

const root = document.getElementById("root");
if (!root) throw new Error("#root element not found");

render(() => <App />, root);
