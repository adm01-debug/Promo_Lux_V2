/**
 * Mensagem de erro de campo de formulario. Existe como componente de modulo
 * (e nao dentro do componente pai) porque um componente criado no corpo do pai
 * e uma entidade nova a cada render: o React desmonta e remonta a subarvore,
 * perdendo foco e estado do input.
 */
export function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="text-[11px] text-destructive mt-0.5">{message}</p>;
}
