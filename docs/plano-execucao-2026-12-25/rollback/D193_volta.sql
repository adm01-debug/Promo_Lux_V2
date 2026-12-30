-- Volta da D193: remove a leitura paginada do historico de login.
-- A tabela `login_attempts` e os dados NAO sao tocados: o historico continua
-- guardado para sempre (decisao do dono de 26/12). A tela volta a usar
-- `read_login_attempts`, que nunca deixou de existir.
DROP FUNCTION IF EXISTS public.read_login_attempts_pagina(uuid, integer, text, integer, integer);
