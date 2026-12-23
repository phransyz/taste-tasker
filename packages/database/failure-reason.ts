/** A loggable reason. Skips Drizzle's wrapper, which repeats the SQL and parameters. */
export function failureReason(error: unknown): string {
  const reason = error instanceof Error ? (error.cause ?? error) : error;
  if (!(reason instanceof Error)) return "unknown error";
  if (reason.message) return reason.message;
  // A host with several addresses fails as an AggregateError with no message.
  if ("code" in reason && typeof reason.code === "string") return reason.code;
  return reason instanceof AggregateError ? failureReason(reason.errors[0]) : "unknown error";
}
