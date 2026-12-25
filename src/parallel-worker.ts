// The file that a worker runs, in Node, Bun, Deno and browsers.
import { answering, type Done, type Order } from "./parallel-work.js";

interface Port {
  on(event: "message", listener: (order: Order) => void): void;
  postMessage(done: Done, transfer: ArrayBuffer[]): void;
}
interface Scope {
  onmessage: ((event: { data: Order }) => void) | null;
  postMessage(done: Done, transfer: ArrayBuffer[]): void;
}

const scope = globalThis as unknown as Scope & {
  process?: { getBuiltinModule?: (name: string) => { parentPort: Port | null } };
};
const port = scope.process?.getBuiltinModule?.("node:worker_threads").parentPort;
if (port) {
  port.on(
    "message",
    answering((done, transfer) => port.postMessage(done, transfer)),
  );
} else {
  const answer = answering((done, transfer) => scope.postMessage(done, transfer));
  scope.onmessage = (event) => answer(event.data);
}
