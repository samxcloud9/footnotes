import { z } from "zod";
export const limit = 450000;
export function localOrigin(
  host: string | undefined,
  origin: string | undefined,
) {
  return (
    !!host &&
    /^(localhost|127\.0\.0\.1|\[::1\])(:\d{1,5})?$/.test(host) &&
    origin === "http://" + host
  );
}
export const input = z.strictObject({
  question: z.string().trim().min(1).max(3000),
  records: z
    .array(
      z.strictObject({
        id: z.string().uuid(),
        date: z.union([z.literal(""), z.iso.date()]),
        text: z.string().trim().min(1).max(1500),
      }),
    )
    .min(1)
    .max(400)
    .refine((items) => new Set(items.map((x) => x.id)).size === items.length),
});
export function quota() {
  let times: number[] = [];
  return (now: number) => {
    times = times.filter((t) => now - t < 60000);
    if (times.length >= 10) return false;
    times.push(now);
    return true;
  };
}
