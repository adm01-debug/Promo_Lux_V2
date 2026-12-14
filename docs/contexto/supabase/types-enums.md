# Tipos customizados (enums, domains, composites)

| tipo | kind | valores / definição | usado em |
|---|---|---|---|
| public.app_role | enum | admin, sdr, viewer, manager | public.organization_invites.role, public.organization_members.role, public.role_permissions.role, public.user_roles.role |
| public.audit_action | enum | create, update, delete, execute | public.audit_logs.action |
| public.automation_status | enum | pending, running, completed, failed, cancelled | public.automation_steps.status |
| public.campaign_status | enum | draft, active, paused, completed, archived | public.campaigns.status |
| public.scrape_job_status | enum | pending, running, working, completed, failed, cancelled | public.scrape_jobs.status |
| public.scrape_queue_status | enum | queued, processing, succeeded, dead | public.scrape_queue.status |
| public.web_scrape_status | enum | queued, processing, succeeded, failed, dead | public.web_scrape_queue.status |
| public.workflow_status | enum | draft, active, paused, completed, failed, running, archived | public.workflows.status |
