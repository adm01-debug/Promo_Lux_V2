// `serve` do std do Deno: cai no mesmo `Deno.serve` que o teste captura.
export function serve(
  handler: (req: Request) => Response | Promise<Response>,
): void {
  (
    globalThis as unknown as { Deno: { serve: (h: typeof handler) => void } }
  ).Deno.serve(handler);
}
