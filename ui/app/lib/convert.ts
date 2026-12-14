import type { Timestamp } from "@bufbuild/protobuf/wkt"

export function timestampToDate(timestamp: Timestamp): Date {
  // Convert seconds to milliseconds, and nanoseconds to milliseconds
  const secondsMs = Number(timestamp.seconds) * 1000
  const nanosMs = timestamp.nanos ?? 0 / 1_000_000

  return new Date(secondsMs + nanosMs)
}
