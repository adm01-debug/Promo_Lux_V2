-- Espelho de entidades: leitura restrita a administrador.
--
-- Causa: a migration 20261207260000 criou as politicas de leitura de
-- mirror_suppliers, mirror_carriers, mirror_contacts e mirror_employees como
-- `for select to authenticated using (true)`. As tabelas nao tem
-- organization_id (o espelho e global), entao any usuario logado de qualquer
-- organizacao lia a copia inteira: nome, e-mail, telefone e cargo dos contatos
-- de fornecedores/transportadoras e a lista de colaboradores do DP. Os
-- comentarios da migration original e do hook useEspelhoEntidades ja diziam
-- "a RLS libera so administrador" - o SQL nao fazia isso.
--
-- Efeito do aperto: a tela de espelho (Configuracoes > Espelho de entidades)
-- passa a exigir papel admin, que ja e o unico papel com acesso a ela.

drop policy if exists mirror_suppliers_read on public.mirror_suppliers;
drop policy if exists mirror_carriers_read  on public.mirror_carriers;
drop policy if exists mirror_contacts_read  on public.mirror_contacts;
drop policy if exists mirror_employees_read on public.mirror_employees;

create policy mirror_suppliers_read on public.mirror_suppliers
  for select to authenticated using (public.has_role(auth.uid(), 'admin'::public.app_role));

create policy mirror_carriers_read on public.mirror_carriers
  for select to authenticated using (public.has_role(auth.uid(), 'admin'::public.app_role));

create policy mirror_contacts_read on public.mirror_contacts
  for select to authenticated using (public.has_role(auth.uid(), 'admin'::public.app_role));

create policy mirror_employees_read on public.mirror_employees
  for select to authenticated using (public.has_role(auth.uid(), 'admin'::public.app_role));
