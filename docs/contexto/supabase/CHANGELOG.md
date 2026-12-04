# CHANGELOG do snapshot Supabase

Diff semântico gerado a cada coleta em que algo mudou.

## 2026-12-04 11:06 UTC

- **functions** alterado (2): `public.check_auth_rate_limit(p_identifier text, p_max_attempts integer, p_window_minutes integer)`, `public.check_auth_rate_limit_distinct_ips(p_identifier text, p_caller_ip text, p_max_identifiers integer)`
- **migrations** adicionado (3): `20261203200000_rate_limit_login_por_ip`, `20261203200100_monitoramento_erro_navegador`, `20261203210000_anon_sem_escrita_em_public`
- **policies (RLS)** adicionado (1): `public.auth_rate_limits.Servico interno apenas`
- **policies (RLS)** removido (2): `public.auth_rate_limits.Serviço interno apenas`, `public.auth_rate_limits.System can manage auth rate limits`

## 2026-12-03 22:06 UTC

- Snapshot inicial.

