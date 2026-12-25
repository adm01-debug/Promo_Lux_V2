import { lazy, Suspense } from "react";
import {
  QueryCache,
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";
import {
  BrowserRouter,
  Route,
  Routes,
  Navigate,
  useLocation,
  useNavigate,
} from "react-router-dom";
import { ThemeProvider } from "next-themes";
import { safeNextPath } from "@/lib/safe-next-path";
import { reportarErro } from "@/lib/reportarErro";
import { AnimatePresence, motion } from "framer-motion";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/contexts/AuthContext";
import { useAuth } from "@/contexts/auth-context";
import { usePermissions } from "@/hooks/usePermissions";
import { ActiveOrgProvider } from "@/contexts/ActiveOrgContext";
import { DemoProvider } from "@/contexts/DemoContext";
import { useDemo } from "@/contexts/demo-context";
import { UnsavedChangesProvider } from "@/hooks/useUnsavedChanges";
import { ConfirmProvider } from "@/hooks/useConfirm";
import { ErrorBoundary } from "@/components/lux/ErrorBoundary";
import { PageTransition } from "@/components/lux/PageTransition";
import { OrgErrorBanner } from "@/components/lux/OrgErrorBanner";
import { DemoRouteBanner } from "@/components/lux/DemoRouteBanner";
import { useIpBlockedNotice } from "@/hooks/useIpBlockedNotice";
import { AutoTopProgressBar } from "@/components/lux/AutoTopProgressBar";
import { UnsavedChangesDialog } from "@/components/lux/UnsavedChangesDialog";
import { MfaEnrollmentGate } from "@/components/lux/auth/MfaEnrollmentGate";
import { useOrgMfaPolicy } from "@/hooks/useOrgMfaPolicy";
import { useEffect } from "react";
import {
  registerQueryClient,
  installGlobalOrgErrorHandler,
  handleOrgError,
} from "@/lib/orgErrorHandler";
import { setOrgErrorListener } from "@/integrations/supabase/withOrg";

const Index = lazy(() => import("./pages/Index"));
const Login = lazy(() => import("./pages/Login"));
const ResetPassword = lazy(() => import("./pages/ResetPassword"));
const AcceptInvite = lazy(() => import("./pages/AcceptInvite"));
const SurveyResponse = lazy(() => import("./pages/SurveyResponse"));
const NotFound = lazy(() => import("./pages/NotFound"));
const Monitoring = lazy(() => import("./pages/Monitoring"));
const CnpjSettingsPage = lazy(() => import("./pages/CnpjSettingsPage"));
const OAuthConsent = lazy(() => import("./pages/OAuthConsent"));
const AdminCompanies = lazy(() => import("./pages/AdminCompanies"));
const AdminPlatform = lazy(() => import("./pages/AdminPlatform"));
const StatusPage = lazy(() => import("./pages/StatusPage"));
const PrivacyPolicy = lazy(() => import("./pages/PrivacyPolicy"));
const HelpCenter = lazy(() => import("./pages/HelpCenter"));
const EmbedBI = lazy(() => import("./pages/EmbedBI"));

const queryClient = new QueryClient({
  // Erro de consulta nao passa pelo listener global de `main.tsx` nem pelo
  // ErrorBoundary: o React Query captura e entrega aqui. Sem isto o coletor da
  // etapa 291 so via tela quebrada, nunca a falha de leitura de dados -- que e
  // a maior parte dos incidentes reais.
  queryCache: new QueryCache({
    onError: (erro) => reportarErro("query", erro),
  }),
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 2, // 2 min
      retry: (failureCount, error) => {
        if (error && typeof error === "object") {
          // AuthError/fetch errors carregam `.status` numérico (401/403).
          if ("status" in error) {
            const status = (error as { status: number }).status;
            if (status === 401 || status === 403) return false;
          }
          // A maioria das queries passa por withOrg.ts (PostgREST), cujos
          // erros são PostgrestError — sem `.status`, só `.code`. Sem checar
          // isso também, um erro de auth/RLS nunca batia no early-return
          // acima e a query tentava de novo 3x antes de desistir.
          if ("code" in error) {
            const code = (error as { code: string }).code;
            // PGRST301/PGRST302: JWT ausente/expirado. 42501: RLS/permissão negada.
            if (code === "PGRST301" || code === "PGRST302" || code === "42501")
              return false;
          }
        }
        return failureCount < 3;
      },
      retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000), // Exponential backoff
      refetchOnWindowFocus: false,
    },
    mutations: {
      retry: 1,
      retryDelay: 2000,
    },
  },
});

// Registra o QueryClient e conecta o listener síncrono que `withOrg.ts`
// usa para disparar toasts no momento exato em que a operação é bloqueada.
registerQueryClient(queryClient);
setOrgErrorListener((err) => {
  handleOrgError(err);
});

function PageLoader() {
  return (
    <div
      className="min-h-screen bg-background flex flex-col items-center justify-center gap-6"
      role="status"
      aria-label="Carregando LUX IA"
    >
      <div className="relative">
        <div className="absolute inset-0 bg-primary/20 blur-2xl rounded-full animate-pulse" />
        <div className="relative h-16 w-16 rounded-2xl bg-card border border-border/50 flex items-center justify-center shadow-2xl">
          <svg
            className="h-8 w-8 text-primary"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M12 3l1.912 5.813L20 10.125l-4.587 3.89L16.824 20 12 16.5 7.176 20l1.411-6.172L4 10.125l6.088-1.312z" />
          </svg>
        </div>
      </div>
      <div className="flex flex-col items-center gap-2">
        <div className="h-1 w-32 rounded-full bg-muted overflow-hidden relative">
          <div className="absolute inset-0 bg-primary/10" />
          <motion.div
            className="h-full bg-primary rounded-full shadow-[0_0_10px_hsl(var(--primary)/0.5)]"
            initial={{ width: "0%" }}
            animate={{ width: "100%" }}
            transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
          />
        </div>
        <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground/60">
          Iniciando Inteligência
        </span>
      </div>
    </div>
  );
}

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading, mfaRequired, mfaEnrollmentRequired } = useAuth();
  const { isDemoMode } = useDemo();
  const orgMfa = useOrgMfaPolicy();
  if (isDemoMode) return <>{children}</>;
  if (loading) return <PageLoader />;
  if (!user) return <Navigate to="/login" replace />;
  // Sessao existente mas ainda em AAL1 com fator ativo: exige o codigo do
  // autenticador antes de liberar o dashboard.
  if (mfaRequired) return <Navigate to="/login" replace />;
  // Etapa 153: admin com a politica de MFA ligada e sem fator cadastrado —
  // cadastra aqui antes de usar o sistema.
  if (mfaEnrollmentRequired) return <MfaEnrollmentGate />;
  // H3: a organizacao ativa exige segundo fator de todos os membros e este
  // membro ainda nao cadastrou nenhum.
  if (orgMfa.data?.enrollmentRequired) {
    return (
      <MfaEnrollmentGate origem="org" onRecheck={() => orgMfa.refetch()} />
    );
  }
  return <>{children}</>;
}

/**
 * Telemetria de plataforma (snapshots de circuit breaker, SLA, historico de QA)
 * e dado da instalacao, nao do cliente: as policies dessas tabelas exigem o
 * papel admin. Sem esta guarda a tela abria vazia para quem nao e admin, o que
 * parece falha do sistema em vez de falta de permissao.
 */
function AdminRoute({ children }: { children: React.ReactNode }) {
  const { papelConhecido, isAdmin } = usePermissions();
  const { isDemoMode } = useDemo();
  // No modo demonstracao nao existe sessao: `usePermissions` nunca resolve o
  // papel e a tela ficaria presa no loader. Mesmo criterio do ProtectedRoute.
  if (isDemoMode) return <>{children}</>;
  if (!papelConhecido) return <PageLoader />;
  if (!isAdmin) return <Navigate to="/" replace />;
  return <>{children}</>;
}

function PublicRoute({ children }: { children: React.ReactNode }) {
  const { user, loading, mfaRequired } = useAuth();
  const { isDemoMode } = useDemo();
  if (isDemoMode) return <Navigate to="/" replace />;
  if (loading) return <PageLoader />;
  if (mfaRequired) return <>{children}</>;
  if (user) {
    const pendingInvite = sessionStorage.getItem("lux:pending-invite");
    if (pendingInvite) {
      sessionStorage.removeItem("lux:pending-invite");
      return <Navigate to={`/invite/${pendingInvite}`} replace />;
    }
    const next = safeNextPath(window.location.search);
    if (next) return <Navigate to={next} replace />;
    return <Navigate to="/" replace />;
  }
  return <>{children}</>;
}
function AnimatedRoutes() {
  const location = useLocation();
  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>
        <Route
          path="/login"
          element={
            <PublicRoute>
              <PageTransition>
                <Login />
              </PageTransition>
            </PublicRoute>
          }
        />
        <Route
          path="/.lovable/oauth/consent"
          element={
            <PageTransition>
              <OAuthConsent />
            </PageTransition>
          }
        />
        <Route
          path="/reset-password"
          element={
            <PageTransition>
              <ResetPassword />
            </PageTransition>
          }
        />
        <Route
          path="/invite/:token"
          element={
            <PageTransition>
              <AcceptInvite />
            </PageTransition>
          }
        />
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <PageTransition>
                <Index />
              </PageTransition>
            </ProtectedRoute>
          }
        />
        <Route
          path="/monitoring"
          element={
            <ProtectedRoute>
              <AdminRoute>
                <PageTransition>
                  <Monitoring />
                </PageTransition>
              </AdminRoute>
            </ProtectedRoute>
          }
        />
        <Route
          path="/settings/cnpj"
          element={
            <ProtectedRoute>
              <PageTransition>
                <CnpjSettingsPage />
              </PageTransition>
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/plataforma"
          element={
            <ProtectedRoute>
              <AdminRoute>
                <PageTransition>
                  <AdminPlatform />
                </PageTransition>
              </AdminRoute>
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/companies"
          element={
            <ProtectedRoute>
              <AdminRoute>
                <PageTransition>
                  <AdminCompanies />
                </PageTransition>
              </AdminRoute>
            </ProtectedRoute>
          }
        />
        <Route
          path="/survey/:token"
          element={
            <PageTransition>
              <SurveyResponse />
            </PageTransition>
          }
        />
        <Route
          path="/status"
          element={
            <PageTransition>
              <StatusPage />
            </PageTransition>
          }
        />
        <Route
          path="/ajuda"
          element={
            <PageTransition>
              <HelpCenter />
            </PageTransition>
          }
        />
        <Route
          path="/privacidade"
          element={
            <PageTransition>
              <PrivacyPolicy />
            </PageTransition>
          }
        />
        <Route path="/lusha" element={<Navigate to="/?view=lusha" replace />} />
        <Route
          path="/espelho"
          element={<Navigate to="/?view=espelho" replace />}
        />
        <Route
          path="/embed/bi"
          element={
            <PageTransition>
              <EmbedBI />
            </PageTransition>
          }
        />
        <Route
          path="*"
          element={
            <PageTransition>
              <NotFound />
            </PageTransition>
          }
        />
      </Routes>
    </AnimatePresence>
  );
}

/**
 * Escuta o evento `lux:deep-link` (disparado por Notification.onclick que roda
 * fora da árvore React) e navega via react-router preservando o cache do SPA.
 * Deve ser montado DENTRO de <BrowserRouter>.
 */
function DeepLinkBridge() {
  const navigate = useNavigate();
  useEffect(() => {
    const handler = (e: Event) => {
      const url = (e as CustomEvent<{ url: string }>).detail?.url;
      if (url) navigate(url);
    };
    window.addEventListener("lux:deep-link", handler);
    return () => window.removeEventListener("lux:deep-link", handler);
  }, [navigate]);
  return null;
}

const App = () => (
  <ErrorBoundary>
    <ThemeProvider attribute="class" defaultTheme="dark" enableSystem={false}>
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <AuthProvider>
            <ActiveOrgProvider>
              <DemoProvider>
                <ConfirmProvider>
                  <GlobalOrgErrorListener />
                  <IpBlockedNotice />
                  <AutoTopProgressBar />
                  <OrgErrorBanner />
                  <Toaster />
                  <Sonner />
                  <BrowserRouter>
                    <DeepLinkBridge />
                    <DemoRouteBanner />
                    <UnsavedChangesProvider>
                      {/* Precisa ficar DENTRO do provider: fora dele o
                          useUnsavedChanges cai no default do contexto, que tem
                          showConfirmDialog fixo em false, e o aviso nunca abre. */}
                      <UnsavedChangesDialog />
                      <Suspense fallback={<PageLoader />}>
                        <AnimatedRoutes />
                      </Suspense>
                    </UnsavedChangesProvider>
                  </BrowserRouter>
                </ConfirmProvider>
              </DemoProvider>
            </ActiveOrgProvider>
          </AuthProvider>
        </TooltipProvider>
      </QueryClientProvider>
    </ThemeProvider>
  </ErrorBoundary>
);

export default App;

/** Instala o listener de unhandledrejection apenas no client. */
function GlobalOrgErrorListener() {
  useEffect(() => installGlobalOrgErrorHandler(), []);
  return null;
}

/**
 * Avisa em qualquer tela quando o IP do usuário está fora da allowlist da
 * organização. Sem isso o bloqueio aparecia como telas vazias, sem explicação.
 */
function IpBlockedNotice() {
  useIpBlockedNotice();
  return null;
}
