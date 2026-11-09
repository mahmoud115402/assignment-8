import { EventEmitter } from "events";
export const eventEmitter = new EventEmitter();

eventEmitter.on("confirmEmail", async (fn) => {
  2;
  fn();
});
