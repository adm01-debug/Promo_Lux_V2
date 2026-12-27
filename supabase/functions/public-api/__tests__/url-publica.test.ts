import {
  assert,
  assertEquals,
} from "https://deno.land/std@0.224.0/assert/mod.ts";
import { ehUrlPublica } from "../url-publica.ts";

Deno.test("aceita destino publico https", () => {
  assert(ehUrlPublica("https://hooks.zapier.com/hooks/catch/123/abc"));
  assert(ehUrlPublica("https://webhook.site/1234-5678"));
  assert(ehUrlPublica("http://integracao.minhaempresa.com.br:8080/cb"));
});

Deno.test("recusa endereco da rede interna", () => {
  for (const url of [
    "http://localhost:3000/hook",
    "http://127.0.0.1/hook",
    "http://10.0.0.5/hook",
    "http://172.16.3.4/hook",
    "http://192.168.0.10/hook",
    "http://169.254.169.254/latest/meta-data",
    "http://100.64.0.1/hook",
    "http://0.0.0.0/hook",
    "http://[::1]/hook",
    "http://servidor.internal/hook",
    "http://printer.local/hook",
  ]) {
    assertEquals(ehUrlPublica(url), false, url);
  }
});

Deno.test("recusa esquema nao-http e url vazia ou longa demais", () => {
  assertEquals(ehUrlPublica("ftp://exemplo.com"), false);
  assertEquals(ehUrlPublica("javascript:alert(1)"), false);
  assertEquals(ehUrlPublica(""), false);
  assertEquals(ehUrlPublica(null), false);
  assertEquals(ehUrlPublica(`https://x.com/${"a".repeat(2100)}`), false);
});
