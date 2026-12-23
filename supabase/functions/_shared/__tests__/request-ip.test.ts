import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { getClientIp } from "../request-ip.ts";

const ip = (headers: Record<string, string>) => getClientIp(new Request("http://x", { headers }));

Deno.test("usa o IP da Cloudflare, nao o do proxy interno nem o forjado", () => {
  assertEquals(
    ip({
      "cf-connecting-ip": "186.207.138.1",
      "x-real-ip": "13.248.114.174",
      "x-forwarded-for": "1.2.3.4, 186.207.138.1, 13.248.114.174",
    }),
    "186.207.138.1",
  );
});

Deno.test("o mesmo visitante por proxies diferentes conta como um IP so", () => {
  const vistos = ["13.248.114.174", "3.2.51.17", "99.82.165.72"].map((proxy) =>
    ip({ "cf-connecting-ip": "186.207.138.1", "x-forwarded-for": `186.207.138.1, ${proxy}` })
  );
  assertEquals(new Set(vistos).size, 1);
});

Deno.test("sem Cloudflare, mantem a regra anterior", () => {
  assertEquals(ip({ "x-real-ip": "198.51.100.9", "x-forwarded-for": "1.2.3.4" }), "198.51.100.9");
  assertEquals(ip({ "x-forwarded-for": "1.2.3.4, 198.51.100.9" }), "198.51.100.9");
  assertEquals(ip({}), null);
});
