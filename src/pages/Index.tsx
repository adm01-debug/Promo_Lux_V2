import { useCallback, useEffect, useRef, Suspense } from "react";
import { useNavigationHistory, View } from "@/hooks/useNavigationHistory";
import { useBottomNavSwipe } from "@/hooks/useBottomNavSwipe";
import { useRecentViews } from "@/hooks/useRecentViews";
import { useSidebarState } from "@/hooks/useSidebarState";
import { useKeyboardShortcuts } from "@/hooks/useKeyboardShortcuts";
import { useFocusMode } from "@/hooks/useFocusMode";
import { useAuth } from "@/contexts/auth-context";
import { useActiveOrganization } from "@/contexts/active-org-context";
import { useDemo } from "@/contexts/demo-context";
import { useUnsavedChanges } from "@/hooks/unsaved-changes-context";
import { CommandPalette } from "@/components/lux/CommandPalette";
import { KeyboardShortcutsDialog } from "@/components/lux/KeyboardShortcutsDialog";
import { useRealtimeCompanies } from "@/hooks/useRealtimeCompanies";
import { useRealtimeScrapeJobs } from "@/hooks/useRealtimeScrapeJobs";
import { OnboardingTour } from "@/components/lux/OnboardingTour";
import { ChecklistPrimeirosPassos } from "@/components/lux/onboarding/ChecklistPrimeirosPassos";
import { BoasVindasMembro } from "@/components/lux/onboarding/BoasVindasMembro";
import { ViewSkeleton } from "@/components/lux/view-skeleton-map";
import { Sidebar } from "@/components/lux/layout/Sidebar";
import { Header } from "@/components/lux/layout/Header";
import { MobileBottomNav } from "@/components/lux/layout/MobileBottomNav";
import { ConnectionStatus } from "@/components/lux/ConnectionStatus";
import { ErrorBoundary } from "@/components/lux/ErrorBoundary";
import { FalhaDaTela } from "@/components/lux/FalhaDaTela";
import { AnimatePresence, motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { VIEW_MAP } from "@/lib/viewRegistry";
import { shouldShowDemoNotice } from "@/lib/demoViews";
import { DemoNotice } from "@/components/lux/DemoNotice";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { Minimize2, Eye, LogIn, Loader2 } from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

const slideVariants = {
  initial: (dir: string) => ({
    opacity: 0,
    x: dir === "forward" ? 30 : -30,
    y: 0,
    scale: 0.985,
    filter: "blur(4px)",
    willChange: "transform, opacity, filter",
  }),
  animate: {
    opacity: 1,
    x: 0,
    y: 0,
    scale: 1,
    filter: "blur(0px)",
  },
  exit: (dir: string) => ({
    opacity: 0,
    x: dir === "forward" ? -15 : 15,
    y: 0,
    scale: 0.99,
    filter: "blur(2px)",
  }),
};

const Index = () => {
  const {
    activeView,
    navigate,
    goBack,
    goForward,
    canGoBack,
    canGoForward,
    breadcrumbs,
    currentLabel,
    direction,
  } = useNavigationHistory();
  const { recentViews, trackView } = useRecentViews();
  const { collapsed, mobileOpen, toggleCollapse, openMobile, closeMobile } =
    useSidebarState();
  const { focusMode, toggleFocusMode } = useFocusMode();
  const { user, signOut } = useAuth();
  const { isDemoMode, exitDemo } = useDemo();
  const { isResolvingOrg } = useActiveOrganization();
  const routerNavigate = useNavigate();
  const { confirmNavigation } = useUnsavedChanges();
  useRealtimeCompanies();
  useRealtimeScrapeJobs();

  const prevView = useRef(activeView);

  // Keyboard shortcuts (Ctrl+B, Alt+1-9)
  const handleNav = useCallback(
    (id: View) => {
      confirmNavigation(() => {
        trackView(id);
        navigate(id);
        closeMobile();
      });
    },
    [confirmNavigation, trackView, navigate, closeMobile],
  );

  // Swipe between bottom-nav tabs on mobile
  useBottomNavSwipe(activeView, handleNav);

  useKeyboardShortcuts({
    onNavigate: handleNav,
    onToggleSidebar: toggleCollapse,
    onBack: goBack,
    onForward: goForward,
    canGoForward,
  });

  // Track view transitions for progress bar + scroll to top + dynamic title
  useEffect(() => {
    if (activeView !== prevView.current) {
      prevView.current = activeView;
      const main = document.getElementById("main-content");
      if (main) main.scrollTo({ top: 0, behavior: "instant" });
      window.scrollTo({ top: 0, behavior: "instant" });
    }
  }, [activeView]);

  // Dynamic document title
  useEffect(() => {
    document.title = `${currentLabel} — LUX IA`;
    return () => {
      document.title = "LUX IA — Sales Intelligence Platform";
    };
  }, [currentLabel]);

  const mainMargin = collapsed ? "lg:ml-16" : "lg:ml-64";
  const ActiveComponent = VIEW_MAP[activeView];
  const showDemoNotice = shouldShowDemoNotice(activeView, isDemoMode);

  const handleExitDemo = () => {
    exitDemo();
    routerNavigate("/login");
  };

  return (
    <div className="min-h-screen bg-background flex">
      {/* Skip nav is in index.html — no duplicate needed here */}

      <ConnectionStatus />
      {/* AutoTopProgressBar está no App.tsx para escopo global, o local trata apenas navegação suave se necessário */}
      <CommandPalette onNavigate={handleNav} recentViews={recentViews} />
      <KeyboardShortcutsDialog />
      <OnboardingTour />
      <ChecklistPrimeirosPassos onNavigate={handleNav} viewAtiva={activeView} />
      <BoasVindasMembro onNavigate={handleNav} />

      {/* Unsaved changes dialog é gerenciado globalmente no App.tsx */}

      {/* Mobile overlay with backdrop blur */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-background/60 backdrop-blur-sm z-40 lg:hidden"
            onClick={closeMobile}
          />
        )}
      </AnimatePresence>

      {/* Sidebar — hidden in focus mode on desktop */}
      {!focusMode && (
        <Sidebar
          activeView={activeView}
          collapsed={collapsed}
          mobileOpen={mobileOpen}
          onNavigate={handleNav}
          onMobileClose={closeMobile}
          onToggleCollapse={toggleCollapse}
        />
      )}

      {/* Main area */}
      <div
        className={cn(
          "flex-1 min-w-0 transition-all duration-300",
          !focusMode && mainMargin,
        )}
      >
        {!focusMode && (
          <Header
            breadcrumbs={breadcrumbs}
            canGoBack={canGoBack}
            canGoForward={canGoForward}
            currentLabel={currentLabel}
            userEmail={
              isDemoMode ? "demo@luxia.app" : (user?.email ?? undefined)
            }
            userAvatarUrl={
              isDemoMode ? undefined : user?.user_metadata?.avatar_url
            }
            onGoBack={goBack}
            onGoForward={goForward}
            onNavigate={handleNav}
            onOpenMobileSidebar={openMobile}
            onSignOut={signOut}
            onToggleFocusMode={toggleFocusMode}
          />
        )}

        {/* Focus mode exit bar */}
        {focusMode && (
          <div className="sticky top-0 z-30 flex items-center justify-between px-4 py-2 border-b border-border bg-card/80 backdrop-blur-sm">
            <span className="text-xs text-muted-foreground font-medium">
              Modo Foco —{" "}
              <kbd className="px-1.5 py-0.5 rounded bg-muted text-[10px] font-mono border border-border/50">
                ⌘⇧F
              </kbd>{" "}
              para sair
            </span>
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  onClick={toggleFocusMode}
                  className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary/50 transition-colors"
                  aria-label="Sair do Modo Foco"
                >
                  <Minimize2 className="h-4 w-4" />
                </button>
              </TooltipTrigger>
              <TooltipContent>Sair do Modo Foco</TooltipContent>
            </Tooltip>
          </div>
        )}

        <main
          id="main-content"
          className="p-4 lg:p-6 pb-[calc(6rem+env(safe-area-inset-bottom,0px))] lg:pb-6"
          role="main"
          aria-label={currentLabel}
        >
          {/* Região dedicada: anuncia só o nome da tela ao trocar, não o conteúdo inteiro. */}
          <div
            className="sr-only"
            role="status"
            aria-live="polite"
            aria-atomic="true"
          >
            {currentLabel}
          </div>
          {isResolvingOrg && (
            <div
              className="mb-4 flex items-center gap-3 px-4 py-3 rounded-xl glass border border-border/50 bg-secondary/20"
              role="status"
              aria-live="polite"
            >
              <div className="h-8 w-8 rounded-lg bg-primary/20 flex items-center justify-center">
                <Loader2
                  className="h-4 w-4 text-primary animate-spin"
                  aria-hidden="true"
                />
              </div>
              <div>
                <p className="text-sm font-semibold text-foreground">
                  Carregando sua organização
                </p>
                <p className="text-xs text-muted-foreground">
                  As telas mostram os dados assim que a organização ativa for
                  definida. Você pode continuar navegando.
                </p>
              </div>
            </div>
          )}
          {isDemoMode && (
            <motion.div
              initial={{ opacity: 0, y: -12 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-4 flex items-center justify-between gap-3 px-4 py-3 rounded-xl glass border border-primary/30 bg-gradient-to-r from-primary/10 via-primary/5 to-transparent"
            >
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <div className="h-8 w-8 rounded-lg bg-primary/20 flex items-center justify-center shrink-0">
                  <Eye className="h-4 w-4 text-primary" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-foreground">
                    Modo Demonstração
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Dados fictícios para exploração. Entre com sua conta para
                    ver dados reais.
                  </p>
                </div>
              </div>
              <Button
                size="sm"
                className="gap-1.5 text-xs h-8 shrink-0"
                onClick={handleExitDemo}
              >
                <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
                Entrar
              </Button>
            </motion.div>
          )}

          <Suspense
            fallback={
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                transition={{ duration: 0.2 }}
              >
                <ViewSkeleton view={activeView} />
              </motion.div>
            }
          >
            {/* Boundary por tela (F32): erro em uma view derrubava o app inteiro
                pelo boundary do App.tsx; aqui só a view quebrada cai e o menu
                continua utilizável. A `key` garante que trocar de tela limpa o
                erro e a próxima tenta renderizar normalmente. */}
            <ErrorBoundary
              key={activeView}
              fallback={<FalhaDaTela onVoltar={() => navigate("dashboard")} />}
            >
              <AnimatePresence mode="wait" custom={direction}>
                <motion.div
                  key={activeView}
                  custom={direction}
                  variants={slideVariants}
                  initial="initial"
                  animate="animate"
                  exit="exit"
                  transition={{
                    duration: 0.36,
                    ease: [0.22, 1, 0.36, 1],
                    opacity: { duration: 0.22 },
                    filter: { duration: 0.28 },
                    scale: { type: "spring", stiffness: 300, damping: 30 },
                  }}
                >
                  {showDemoNotice ? (
                    <DemoNotice
                      area={currentLabel}
                      onBack={() => handleNav("dashboard")}
                      onSignUp={handleExitDemo}
                    />
                  ) : (
                    <ActiveComponent />
                  )}
                </motion.div>
              </AnimatePresence>
            </ErrorBoundary>
          </Suspense>
        </main>
      </div>

      {/* Mobile bottom navigation */}
      {!focusMode && (
        <MobileBottomNav
          activeView={activeView}
          onNavigate={handleNav}
          onOpenMenu={openMobile}
        />
      )}
    </div>
  );
};

export default Index;
