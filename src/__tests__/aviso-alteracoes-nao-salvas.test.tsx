import { describe, it, expect, vi } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { render, screen, fireEvent } from "@testing-library/react";

import { UnsavedChangesProvider } from "@/hooks/useUnsavedChanges";
import { useUnsavedChanges } from "@/hooks/unsaved-changes-context";
import { UnsavedChangesDialog } from "@/components/lux/UnsavedChangesDialog";

/**
 * O aviso "Alteracoes nao salvas" ficou renderizado FORA do
 * UnsavedChangesProvider: `useUnsavedChanges` caia no default do contexto
 * (unsaved-changes-context.ts:16, showConfirmDialog fixo em false) e o dialogo
 * nunca abria, enquanto `confirmNavigation` devolvia false e engolia o clique.
 *
 * O primeiro teste e estrutural de proposito: o bug nao estava no componente
 * nem no provider — os dois sempre funcionaram — e so aparece na ORDEM em que
 * App.tsx os monta. Um teste de comportamento sozinho passaria com o bug no ar.
 */
describe("aviso de alteracoes nao salvas", () => {
  it("fica dentro do UnsavedChangesProvider em src/App.tsx", () => {
    // Mesmo motivo documentado em botoes-com-manipulador.test.ts:16-18: sob
    // jsdom o import.meta.url nao e uma URL file://, entao o caminho sai do cwd.
    const app = fs.readFileSync(
      path.resolve(process.cwd(), "src/App.tsx"),
      "utf8",
    );
    const abre = app.indexOf("<UnsavedChangesProvider>");
    const fecha = app.indexOf("</UnsavedChangesProvider>");
    const dialogo = app.indexOf("<UnsavedChangesDialog />");
    expect(
      abre,
      "App.tsx deve montar <UnsavedChangesProvider>",
    ).toBeGreaterThan(-1);
    expect(
      dialogo,
      "App.tsx deve montar <UnsavedChangesDialog />",
    ).toBeGreaterThan(-1);
    expect(dialogo).toBeGreaterThan(abre);
    expect(dialogo).toBeLessThan(fecha);
  });

  it("abre o aviso quando ha alteracao pendente e so entao executa a navegacao", () => {
    const acao = vi.fn();
    const Tela = () => {
      const { setHasUnsavedChanges, confirmNavigation } = useUnsavedChanges();
      return (
        <>
          <button onClick={() => setHasUnsavedChanges(true)}>sujar</button>
          <button onClick={() => confirmNavigation(acao)}>sair</button>
        </>
      );
    };
    render(
      <UnsavedChangesProvider>
        <UnsavedChangesDialog />
        <Tela />
      </UnsavedChangesProvider>,
    );

    fireEvent.click(screen.getByText("sujar"));
    fireEvent.click(screen.getByText("sair"));

    expect(screen.getByText("Alterações não salvas")).toBeInTheDocument();
    expect(acao).not.toHaveBeenCalled();

    fireEvent.click(screen.getByText("Sair sem salvar"));
    expect(acao).toHaveBeenCalledTimes(1);
  });

  it("nao abre o aviso quando nao ha alteracao pendente", () => {
    const acao = vi.fn();
    const Tela = () => {
      const { confirmNavigation } = useUnsavedChanges();
      return <button onClick={() => confirmNavigation(acao)}>sair</button>;
    };
    render(
      <UnsavedChangesProvider>
        <UnsavedChangesDialog />
        <Tela />
      </UnsavedChangesProvider>,
    );

    fireEvent.click(screen.getByText("sair"));
    expect(screen.queryByText("Alterações não salvas")).toBeNull();
    expect(acao).toHaveBeenCalledTimes(1);
  });

  it("continuar editando fecha o aviso sem executar a navegacao", () => {
    const acao = vi.fn();
    const Tela = () => {
      const { setHasUnsavedChanges, confirmNavigation } = useUnsavedChanges();
      return (
        <>
          <button onClick={() => setHasUnsavedChanges(true)}>sujar</button>
          <button onClick={() => confirmNavigation(acao)}>sair</button>
        </>
      );
    };
    render(
      <UnsavedChangesProvider>
        <UnsavedChangesDialog />
        <Tela />
      </UnsavedChangesProvider>,
    );

    fireEvent.click(screen.getByText("sujar"));
    fireEvent.click(screen.getByText("sair"));
    fireEvent.click(screen.getByText("Continuar editando"));

    expect(screen.queryByText("Alterações não salvas")).toBeNull();
    expect(acao).not.toHaveBeenCalled();
  });
});
