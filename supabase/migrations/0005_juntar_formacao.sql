-- 0005: "Desenvolvimento profissional" passa a fazer parte de "Formação e desenvolvimento".
update public.goals   set modulo = 'formacao' where modulo = 'desenvolvimento';
update public.itens   set modulo = 'formacao' where modulo = 'desenvolvimento';
update public.tarefas set modulo = 'formacao' where modulo = 'desenvolvimento';
