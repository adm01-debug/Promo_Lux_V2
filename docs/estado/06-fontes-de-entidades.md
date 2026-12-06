# Fontes de dados de entidades (definidas pelo dono em 2026-12-07)

O LUX não é dono de nenhuma destas entidades. Cada uma mora em **um** sistema e
o LUX lê de lá. Não criar tabela equivalente aqui, não duplicar cadastro e não
escrever no banco de origem sem decisão explícita do dono.

| Entidade                                     | Sistema dono            | Projeto Supabase       | Repositório                           |
| -------------------------------------------- | ----------------------- | ---------------------- | ------------------------------------- |
| Clientes — empresas e contatos               | Singu_V2                | `pgxfvjmuubtbowutlide` | `adm01-debug/Singu_V2`                |
| Fornecedores — empresas e contatos           | Singu_V2                | `pgxfvjmuubtbowutlide` | `adm01-debug/Singu_V2`                |
| Transportadoras — empresas e contatos        | Singu_V2                | `pgxfvjmuubtbowutlide` | `adm01-debug/Singu_V2`                |
| Colaboradores da Promo Brindes e seus cargos | Departamento Pessoal V3 | `frjbfeamybqsejlvmqbl` | `adm01-debug/Departamento_Pessoal_V3` |

Estado medido: `grep -rniE "\bsingu_v?[0-9]*\b|pgxfvjmuubtbowutlide|frjbfeamybqsejlvmqbl" src/ supabase/`
→ **zero** referências no código. Hoje os dois sistemas e o LUX são ilhas: o LUX
não lê nenhuma dessas fontes. É um vínculo a construir, não um vínculo rompido.

> Cuidado com a busca ingênua: `grep -i singu` devolve 37 linhas em `src/` — todas
> de "**singu**lar" em `orgErrorHandler.ts` e num teste. O limite de palavra
> (`\bsingu\b`) é obrigatório aqui, senão a "prova" de ausência sai invertida.

---

## Singu_V2 — o modelo não é uma flag, são quatro tabelas

A leitura fácil ("empresa com `is_customer` / `is_supplier` / `is_carrier`")
está incompleta: essas três colunas existem em `public.companies`, mas o dado de
tipo mora em tabelas próprias, ligadas **1:1 por `company_id`**.

```
public.companies            -- a empresa (CNPJ, razão social, endereço…)
├── public.suppliers        -- 1:1. company_id UNIQUE. qualificação, produtos, prazo
├── public.carriers         -- 1:1. company_id. transporte, frete, homologação
└── (cliente)               -- companies.is_customer = true, sem tabela própria

public.contacts             -- a pessoa. company_id NULLABLE, FK -> companies.id
├── public.contact_emails       -- múltiplos canais
├── public.contact_phones
└── public.contact_social_media

public.company_emails / public.company_phones   -- canais da empresa
```

Pontos que quebram uma integração feita no impulso:

1. **`contacts.company_id` é nulo-ável.** Contato sem empresa existe e é
   legítimo. Qualquer join interno descarta esses registros — use LEFT JOIN.
2. **O comentário da própria tabela avisa**: e-mail/telefone legados em
   `contacts` e `companies` **não equivalem** às tabelas `contact_emails`,
   `contact_phones`, `company_emails`, `company_phones`. Para múltiplos canais,
   ler as tabelas próprias.
3. **`suppliers` e `carriers` têm `company_id NOT NULL`**, então fornecedor ou
   transportadora sempre tem empresa — o inverso de `contacts`.
4. **Homologação e score são cache de trigger**: `homologado`,
   `data_homologacao`, `score_geral` são mantidos por trigger a partir de
   `supplier_scores` / `carrier_scores`. Ler o cache para exibição; ler a tabela
   de score para explicar o número.
5. `contacts.full_name` é **coluna gerada** (`first_name || ' ' || last_name`).
   Não escrever nela; não usar como identidade (homônimos existem).

## Departamento Pessoal V3 — colaborador e cargo

```
public.colaboradores
  id, nome, matricula, cpf, cargo, departamento, status,
  data_admissao, data_demissao, email, telefone, gestor_id -> colaboradores.id
  status IN ('ativo','ferias','afastado','desligado','admissao')
public.cargos
  id, empresa_id, nome, descricao, cbo, nivel, salario_base, salario_teto
```

Pontos de atenção:

1. **`colaboradores.cargo` é texto e `cargo_id` também existe** em versões da
   tabela (migration `20260516150858`). Consulte os dois e prefira `cargo_id`
   quando preenchido — o texto pode divergir do cadastro de `cargos`.
2. **Desligado não é excluído.** Filtre por `status` / `data_demissao`; contar
   linha da tabela como "colaborador atual" infla o quadro.
3. **Dado pessoal e sensível** (CPF, salário, dados bancários, dependentes).
   Só o que a tela precisa, nunca em log nem em resposta de API pública.

---

## O que falta para virar integração de verdade

Nada disso está implementado hoje. Em ordem de valor:

1. **Credencial de leitura.** O LUX precisa de um usuário de leitura nos dois
   projetos. É decisão do dono (quem, com qual escopo, e se é service key ou
   conexão direta).
2. **Contrato entre os bancos.** Não há chave comum entre `companies` do Singu e
   `companies` do LUX. Sem CNPJ como chave (ou coluna de referência), o vínculo
   não fecha.
3. **Superfície de leitura no LUX.** Uma edge que lê da origem e devolve um DTO
   enxuto — nunca um proxy genérico que expõe a tabela inteira.
