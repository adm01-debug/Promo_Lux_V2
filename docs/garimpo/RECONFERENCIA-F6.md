## F6 - RECONFERENCIA POR CODIGO (31/12, base 68ba50179)

O metodo original ("etapa feita SO quando o commit cita o numero") **subestima o trabalho feito**.
Medido por artefato na main:

| Medida | Etapas |
|---|---|
| TODOS os artefatos do plano presentes | 86 |
| PARCIAL | 50 |
| NENHUM artefato | 8 |
| Sem artefato declarado (verificacao/doc R0) | 12 |

Unindo artefato + migration do plano: **101 das 156 estao feitas** (o inventario contava 0).

### As 6 com ZERO artefato - todas Risco R3, aprovacao humana obrigatoria

| Etapa | O que fazer | Estado |
|---|---|---|
| E016 | REVOKE EXECUTE FROM authenticated nas funcoes que so o servidor usa | a fazer, R3 |
| E021 | Preencher empresa dona nos registros recuperaveis | a fazer, R3 |
| E022 | Proibir registro novo sem empresa dona | a fazer, R3 |
| E123 | Versionar CodeQL em .github/workflows/codeql.yml | a fazer, R3 (CI) |
| E144 | Retirar indices repetidos e criar os que faltam | a fazer, R3 |
| E025 | IPv6 em ip_in_cidr | **JA FEITA**: 20261227134002_ip_in_cidr_compara_ipv6_como_endereco_a020.sql |
