// Lets the API layer signal the auth context to log out (e.g. on a 401 when a
// token is expired or the account was deactivated) without a circular import.
let handler: () => void = () => {};

export function setOnUnauthorized(fn: () => void): void {
  handler = fn;
}

export function fireUnauthorized(): void {
  handler();
}
