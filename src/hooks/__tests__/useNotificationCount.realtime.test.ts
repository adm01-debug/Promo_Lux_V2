import { describe, it, expect, vi, beforeEach } from "vitest";

type RealtimePayload = { eventType?: string };

const { mockInvalidateQueries, mockRemoveChannel, mockQueryResult } = vi.hoisted(() => ({
  mockInvalidateQueries: vi.fn(),
  mockRemoveChannel: vi.fn(),
  mockQueryResult: { data: 0 },
}));
let subscribeCb: ((payload: RealtimePayload) => void) | null = null;
let channelName: string | null = null;
let channelOptions: unknown = null;
let onConfig: Record<string, unknown> | null = null;

vi.mock("@tanstack/react-query", () => ({
  useQuery: () => ({ data: mockQueryResult.data }),
  useQueryClient: () => ({ invalidateQueries: mockInvalidateQueries }),
}));

const mockUser = { id: "u-1" };
let currentUser: typeof mockUser | null = mockUser;

vi.mock("@/contexts/auth-context", () => ({
  useAuth: () => ({ user: currentUser }),
}));

vi.mock("@/contexts/demo-context", () => ({
  useDemo: () => ({ isDemoMode: false }),
}));

vi.mock("@/hooks/useOrganizations", () => ({
  useActiveOrganization: () => ({ activeOrgId: "org-1" }),
}));

vi.mock("@/integrations/supabase/withOrg", () => ({
  db: { from: () => ({ select: () => ({ eq: () => ({ limit: async () => ({ data: [], error: null }) }) }) }) },
}));

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    channel: (name: string, options: unknown) => {
      channelName = name;
      channelOptions = options;
      return {
        on: (_event: string, config: Record<string, unknown>, cb: (p: RealtimePayload) => void) => {
          onConfig = config;
          subscribeCb = cb;
          return { subscribe: () => ({}) };
        },
      };
    },
    removeChannel: mockRemoveChannel,
  },
}));

import { renderHook } from "@testing-library/react";
import { useNotificationCount } from "../useNotificationCount";

describe("useNotificationCount reage ao realtime do sino (E393)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    subscribeCb = null;
    channelName = null;
    channelOptions = null;
    onConfig = null;
    currentUser = mockUser;
  });

  it("assina o canal privado do usuário com filtro por user_id", () => {
    renderHook(() => useNotificationCount());
    expect(channelName).toBe("private:u-1:notifications:count");
    expect(channelOptions).toMatchObject({ config: { private: true } });
    expect(onConfig).toMatchObject({
      event: "*",
      schema: "public",
      table: "notifications",
      filter: "user_id=eq.u-1",
    });
    expect(subscribeCb).toBeTypeOf("function");
  });

  it("um aviso novo invalida a contagem do sino sem esperar o polling", () => {
    renderHook(() => useNotificationCount());
    subscribeCb!({ eventType: "INSERT" });
    expect(mockInvalidateQueries).toHaveBeenCalledWith({ queryKey: ["notifications-count"] });
  });

  it("não assina canal privado sem usuário logado", () => {
    currentUser = null;
    renderHook(() => useNotificationCount());
    expect(channelName).toBeNull();
    expect(subscribeCb).toBeNull();
  });

  it("remove o canal ao desmontar", () => {
    const { unmount } = renderHook(() => useNotificationCount());
    unmount();
    expect(mockRemoveChannel).toHaveBeenCalled();
  });
});
