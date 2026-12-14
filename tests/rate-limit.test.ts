import { describe, expect, it } from "vitest";
import { getClientIp, RATE_LIMITS, rateLimitKey } from "@/lib/rate-limit";

const request = (ip?: string) =>
  new Request("http://localhost", {
    headers: ip ? { "x-forwarded-for": ip } : {},
  });

describe("rate limit", () => {
  it("toma la primera IP de x-forwarded-for", () => {
    expect(getClientIp(request("1.2.3.4, 10.0.0.1"))).toBe("1.2.3.4");
    expect(getClientIp(request())).toBe("unknown");
  });

  it("separa login y pedidos sin guardar la IP", () => {
    const login = rateLimitKey(request("1.2.3.4"), RATE_LIMITS.login);
    const order = rateLimitKey(request("1.2.3.4"), RATE_LIMITS.order);
    expect(login).not.toBe(order);
    expect(login).not.toContain("1.2.3.4");
  });
});
