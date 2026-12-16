import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Key, Webhook as WebhookIcon, Mail, FlaskConical, Puzzle, BarChart3 } from "lucide-react";
import { ApiKeysPanel } from "./integrations/ApiKeysPanel";
import { WebhooksPanel } from "./integrations/WebhooksPanel";
import { ApiDocsCard } from "./integrations/ApiDocsCard";
import { LinkedInExtensionPanel } from "./integrations/LinkedInExtensionPanel";
import { BiEmbedPanel } from "./integrations/BiEmbedPanel";
import { EmailAccountsPanel } from "./integrations/EmailAccountsPanel";
import { OAuthSandboxPanel } from "./integrations/OAuthSandboxPanel";
import { PermissionGate } from "@/components/lux/permissions/PermissionGate";
import { EmptyState } from "@/components/lux/EmptyState";
import { ShieldAlert } from "lucide-react";

export function IntegrationsView() {
  const [tab, setTab] = useState("api-keys");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">API & Webhooks</h1>
        <p className="text-xs text-muted-foreground mt-1">
          Integre seus dados com sistemas externos via REST API ou eventos de webhook.
        </p>
      </div>

      <PermissionGate
        entity="integrations"
        action="view"
        fallback={
          <EmptyState
            icon={ShieldAlert}
            title="Acesso restrito a administradores"
            description="As chaves de API, webhooks e contas de e-mail da organização só podem ser vistas por administradores. Peça a um admin do workspace para liberar o acesso."
          />
        }
      >
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList>
            <TabsTrigger value="api-keys" className="gap-1.5"><Key className="h-3.5 w-3.5" /> API Keys</TabsTrigger>
            <TabsTrigger value="webhooks" className="gap-1.5"><WebhookIcon className="h-3.5 w-3.5" /> Webhooks</TabsTrigger>
            <TabsTrigger value="email" className="gap-1.5"><Mail className="h-3.5 w-3.5" /> Email Accounts</TabsTrigger>
            <TabsTrigger value="oauth-sandbox" className="gap-1.5"><FlaskConical className="h-3.5 w-3.5" /> OAuth Sandbox</TabsTrigger>
            <TabsTrigger value="extension" className="gap-1.5"><Puzzle className="h-3.5 w-3.5" /> Extensão Chrome</TabsTrigger>
            <TabsTrigger value="bi-embed" className="gap-1.5"><BarChart3 className="h-3.5 w-3.5" /> BI embutido</TabsTrigger>
            <TabsTrigger value="docs">Documentação</TabsTrigger>
          </TabsList>

          <TabsContent value="api-keys" className="mt-4"><ApiKeysPanel /></TabsContent>
          <TabsContent value="webhooks" className="mt-4"><WebhooksPanel /></TabsContent>
          <TabsContent value="email" className="mt-4"><EmailAccountsPanel /></TabsContent>
          <TabsContent value="oauth-sandbox" className="mt-4"><OAuthSandboxPanel /></TabsContent>
          <TabsContent value="extension" className="mt-4"><LinkedInExtensionPanel /></TabsContent>
          <TabsContent value="bi-embed" className="mt-4"><BiEmbedPanel /></TabsContent>
          <TabsContent value="docs" className="mt-4"><ApiDocsCard /></TabsContent>
        </Tabs>
      </PermissionGate>
    </div>
  );
}