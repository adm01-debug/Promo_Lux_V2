/**
 * Hierarquia do enum public.app_role: viewer < sdr < manager < admin.
 *
 * Fica num modulo proprio (e nao dentro do workflow-engine) para poder ser
 * testado: um papel ausente aqui vira `-1` no comparador, ou seja, membro da
 * organizacao recebendo 403 em todas as acoes do motor. Quando `manager` entrou
 * no enum, este mapa precisou subir junto.
 */
export const ROLE_RANK: Record<string, number> = {
  viewer: 0,
  sdr: 1,
  manager: 2,
  admin: 3,
};

/** `true` quando `role` atende ou supera `minRole`. Papel desconhecido nunca atende. */
export function hasMinRole(role: string | null | undefined, minRole: string): boolean {
  if (!role) return false;
  return (ROLE_RANK[role] ?? -1) >= (ROLE_RANK[minRole] ?? 99);
}