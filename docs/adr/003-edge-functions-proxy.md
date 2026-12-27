# ADR-003: Edge Functions como Proxy Seguro

## Status
Aceito

> **Cobertura real em 2026-01-02 (E194 / D12-S81-A023).** A frase “todas as edge functions validam com Zod”
> **não se confirma**: 19 das 79 funções em `supabase/functions/*/index.ts` importam `zod`
> (`grep -rl zod supabase/functions/*/index.ts | wc -l` → 19). As 60 restantes validam por outro caminho
> (checagem manual de tipo/tamanho) ou confiam no JWT do gateway. A lista de origens citada abaixo também é
> parcial — o gateway `gmaps-proxy` é o caso central, e as demais origens são chamadas diretas
> autenticadas. A decisão de usar edge function como proxy continua correta; o alcance é que era menor.

## Contexto
A API externa de raspagem (GMaps Scraper) não possui autenticação própria. Chamá-la diretamente do frontend exporia o endpoint e permitiria abuso.

## Decisão
- Todas as chamadas à API externa passam por edge functions
- Edge functions validam JWT do usuário antes de qualquer operação
- Input validado com Zod schemas tipados
- CORS com whitelist de origins (produção + preview)
- Timeouts explícitos em chamadas externas (`AbortSignal.timeout`)
- Resultados salvos no banco com `user_id` para isolamento via RLS

## Consequências
- **Positivo**: API externa nunca exposta ao cliente; rate limiting e validação centralizados
- **Positivo**: Dados de raspagem persistidos e auditáveis
- **Negativo**: Latência adicional de ~50ms por hop
- **Regra**: Nunca chamar APIs externas diretamente do frontend
