import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import {
  dominioDaEmpresa,
  inteiroOuVazio,
  semIndefinidos,
  textoOuVazio,
} from "../crm-empresa.ts";

Deno.test("dominio: tira protocolo, www e caminho", () => {
  assertEquals(
    dominioDaEmpresa({ website: "https://www.Acme.com.br/sobre" }),
    "acme.com.br",
  );
});

Deno.test("dominio: aceita site sem protocolo", () => {
  assertEquals(dominioDaEmpresa({ website: "acme.com.br" }), "acme.com.br");
});

Deno.test("dominio: sem site ou sem ponto devolve null", () => {
  assertEquals(dominioDaEmpresa({ website: null }), null);
  assertEquals(dominioDaEmpresa({ website: "   " }), null);
  assertEquals(dominioDaEmpresa({ website: "localhost" }), null);
});

Deno.test(
  "texto vazio vira undefined para nao sobrescrever campo no CRM",
  () => {
    assertEquals(textoOuVazio("  "), undefined);
    assertEquals(textoOuVazio(null), undefined);
    assertEquals(textoOuVazio("  Varejo "), "Varejo");
  },
);

Deno.test("inteiro arredonda e descarta lixo", () => {
  assertEquals(inteiroOuVazio("120.6"), 121);
  assertEquals(inteiroOuVazio(0), 0);
  assertEquals(inteiroOuVazio("muitos"), undefined);
  assertEquals(inteiroOuVazio(null), undefined);
});

Deno.test("semIndefinidos remove so as chaves indefinidas", () => {
  assertEquals(
    semIndefinidos({ a: 1, b: undefined, c: false, d: "" } as Record<
      string,
      unknown
    >),
    { a: 1, c: false, d: "" },
  );
});
