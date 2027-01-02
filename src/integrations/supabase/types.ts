export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      account_deletion_requests: {
        Row: {
          id: string
          user_id: string
          subject_email: string
          status: string
          reason: string | null
          requested_at: string
          due_at: string
          cancelled_at: string | null
          completed_at: string | null
          dsar_request_ids: string[]
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          subject_email: string
          status?: string
          reason?: string | null
          requested_at?: string
          due_at: string
          cancelled_at?: string | null
          completed_at?: string | null
          dsar_request_ids?: string[]
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          subject_email?: string
          status?: string
          reason?: string | null
          requested_at?: string
          due_at?: string
          cancelled_at?: string | null
          completed_at?: string | null
          dsar_request_ids?: string[]
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      agent_chat_messages: {
        Row: {
          content: string
          created_at: string
          id: string
          organization_id: string
          role: string
          user_id: string
        }
        Insert: {
          content: string
          created_at?: string
          id?: string
          organization_id?: string
          role: string
          user_id?: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          organization_id?: string
          role?: string
          user_id?: string
        }
        Relationships: []
      }
      api_keys: {
        Row: {
          active: boolean
          created_at: string
          deleted_at: string | null
          expires_at: string | null
          id: string
          interna: boolean
          key_hash: string
          last_used_at: string | null
          name: string
          organization_id: string
          prefix: string
          scopes: string[]
          user_id: string
        }
        Insert: {
          active?: boolean
          created_at?: string
          deleted_at?: string | null
          expires_at?: string | null
          id?: string
          interna?: boolean
          key_hash: string
          last_used_at?: string | null
          name: string
          organization_id?: string
          prefix: string
          scopes?: string[]
          user_id?: string
        }
        Update: {
          active?: boolean
          created_at?: string
          deleted_at?: string | null
          expires_at?: string | null
          id?: string
          interna?: boolean
          key_hash?: string
          last_used_at?: string | null
          name?: string
          organization_id?: string
          prefix?: string
          scopes?: string[]
          user_id?: string
        }
        Relationships: []
      }
      api_latency_alert_history: {
        Row: {
          admins_notified: number
          consecutive: number
          created_at: string
          error_rate: number | null
          error_rate_critical_pct: number | null
          id: string
          organization_id: string
          p95_critical_ms: number
          p95_ms: number
          path: string
          requests: number | null
        }
        Insert: {
          admins_notified?: number
          consecutive: number
          created_at?: string
          error_rate?: number | null
          error_rate_critical_pct?: number | null
          id?: string
          organization_id: string
          p95_critical_ms: number
          p95_ms: number
          path: string
          requests?: number | null
        }
        Update: {
          admins_notified?: number
          consecutive?: number
          created_at?: string
          error_rate?: number | null
          error_rate_critical_pct?: number | null
          id?: string
          organization_id?: string
          p95_critical_ms?: number
          p95_ms?: number
          path?: string
          requests?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "api_latency_alert_history_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      api_latency_alert_settings: {
        Row: {
          consecutive: number
          cooldown_hours: number
          enabled: boolean
          error_rate_critical_pct: number
          organization_id: string
          p95_critical_ms: number
          updated_at: string
        }
        Insert: {
          consecutive?: number
          cooldown_hours?: number
          enabled?: boolean
          error_rate_critical_pct?: number
          organization_id: string
          p95_critical_ms?: number
          updated_at?: string
        }
        Update: {
          consecutive?: number
          cooldown_hours?: number
          enabled?: boolean
          error_rate_critical_pct?: number
          organization_id?: string
          p95_critical_ms?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "api_latency_alert_settings_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: true
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      api_latency_snapshots: {
        Row: {
          captured_at: string
          error_rate: number
          errors: number
          id: string
          organization_id: string
          p50_ms: number
          p95_ms: number
          p99_ms: number
          path: string
          requests: number
        }
        Insert: {
          captured_at?: string
          error_rate?: number
          errors?: number
          id?: string
          organization_id: string
          p50_ms?: number
          p95_ms?: number
          p99_ms?: number
          path: string
          requests?: number
        }
        Update: {
          captured_at?: string
          error_rate?: number
          errors?: number
          id?: string
          organization_id?: string
          p50_ms?: number
          p95_ms?: number
          p99_ms?: number
          path?: string
          requests?: number
        }
        Relationships: [
          {
            foreignKeyName: "api_latency_snapshots_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      api_org_rate_limits: {
        Row: {
          id: string
          organization_id: string
          window_start: string
          count: number
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          organization_id: string
          window_start?: string
          count?: number
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          organization_id?: string
          window_start?: string
          count?: number
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "api_org_rate_limits_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      api_rate_limits: {
        Row: {
          api_key_id: string
          count: number
          created_at: string
          id: string
          updated_at: string
          window_start: string
        }
        Insert: {
          api_key_id: string
          count?: number
          created_at?: string
          id?: string
          updated_at?: string
          window_start?: string
        }
        Update: {
          api_key_id?: string
          count?: number
          created_at?: string
          id?: string
          updated_at?: string
          window_start?: string
        }
        Relationships: [
          {
            foreignKeyName: "api_rate_limits_api_key_id_fkey"
            columns: ["api_key_id"]
            isOneToOne: false
            referencedRelation: "api_keys"
            referencedColumns: ["id"]
          },
        ]
      }
      api_request_logs: {
        Row: {
          api_key_id: string | null
          api_key_prefix: string | null
          created_at: string
          duration_ms: number
          error_message: string | null
          id: string
          interna: boolean
          ip_address: string | null
          method: string
          organization_id: string | null
          path: string
          resource: string | null
          status_code: number
          trace_id: string | null
          user_agent: string | null
          user_id: string | null
        }
        Insert: {
          api_key_id?: string | null
          api_key_prefix?: string | null
          created_at?: string
          duration_ms: number
          error_message?: string | null
          id?: string
          interna?: boolean
          ip_address?: string | null
          method: string
          organization_id?: string | null
          path: string
          resource?: string | null
          status_code: number
          trace_id?: string | null
          user_agent?: string | null
          user_id?: string | null
        }
        Update: {
          api_key_id?: string | null
          api_key_prefix?: string | null
          created_at?: string
          duration_ms?: number
          error_message?: string | null
          id?: string
          interna?: boolean
          ip_address?: string | null
          method?: string
          organization_id?: string | null
          path?: string
          resource?: string | null
          status_code?: number
          trace_id?: string | null
          user_agent?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      apollo_rate_state: {
        Row: {
          bucket: string
          day_count: number
          day_start: string
          disabled_until: string | null
          last_error: string | null
          limit_per_day: number
          limit_per_minute: number
          request_count: number
          updated_at: string
          window_start: string
        }
        Insert: {
          bucket?: string
          day_count?: number
          day_start?: string
          disabled_until?: string | null
          last_error?: string | null
          limit_per_day?: number
          limit_per_minute?: number
          request_count?: number
          updated_at?: string
          window_start?: string
        }
        Update: {
          bucket?: string
          day_count?: number
          day_start?: string
          disabled_until?: string | null
          last_error?: string | null
          limit_per_day?: number
          limit_per_minute?: number
          request_count?: number
          updated_at?: string
          window_start?: string
        }
        Relationships: []
      }
      apollo_search_cache: {
        Row: {
          cache_key: string
          contact_count: number
          domain: string
          expires_at: string
          fetched_at: string
          hit_count: number
          payload: Json
          status: string
        }
        Insert: {
          cache_key: string
          contact_count?: number
          domain: string
          expires_at: string
          fetched_at?: string
          hit_count?: number
          payload?: Json
          status: string
        }
        Update: {
          cache_key?: string
          contact_count?: number
          domain?: string
          expires_at?: string
          fetched_at?: string
          hit_count?: number
          payload?: Json
          status?: string
        }
        Relationships: []
      }
      arquivo_de_comandos: {
        Row: {
          arquivado_em: string
          comando: string
          comando_md5: string
        }
        Insert: {
          arquivado_em?: string
          comando: string
          comando_md5: string
        }
        Update: {
          arquivado_em?: string
          comando?: string
          comando_md5?: string
        }
        Relationships: []
      }
      arquivo_de_linhas: {
        Row: {
          arquivado_em: string
          id: number
          linha: Json
          tabela: string
        }
        Insert: {
          arquivado_em?: string
          id?: never
          linha: Json
          tabela: string
        }
        Update: {
          arquivado_em?: string
          id?: never
          linha?: Json
          tabela?: string
        }
        Relationships: []
      }
      audit_log_stream_deliveries: {
        Row: {
          created_at: string
          duration_ms: number | null
          error: string | null
          http_status: number | null
          id: string
          organization_id: string
          row_count: number
          status: string
          stream_id: string
          window_from: string | null
          window_to: string | null
        }
        Insert: {
          created_at?: string
          duration_ms?: number | null
          error?: string | null
          http_status?: number | null
          id?: string
          organization_id: string
          row_count?: number
          status: string
          stream_id: string
          window_from?: string | null
          window_to?: string | null
        }
        Update: {
          created_at?: string
          duration_ms?: number | null
          error?: string | null
          http_status?: number | null
          id?: string
          organization_id?: string
          row_count?: number
          status?: string
          stream_id?: string
          window_from?: string | null
          window_to?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "audit_log_stream_deliveries_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "audit_log_stream_deliveries_stream_id_fkey"
            columns: ["stream_id"]
            isOneToOne: false
            referencedRelation: "audit_log_streams"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_log_streams: {
        Row: {
          auth_ciphertext: string | null
          auth_header_name: string
          auth_hint: string | null
          created_at: string
          created_by: string | null
          cursor_created_at: string | null
          cursor_id: string | null
          endpoint_url: string
          failure_count: number
          filters_actions: string[]
          filters_tables: string[]
          format: string
          id: string
          is_active: boolean
          last_delivered_at: string | null
          name: string
          organization_id: string
          updated_at: string
        }
        Insert: {
          auth_ciphertext?: string | null
          auth_header_name?: string
          auth_hint?: string | null
          created_at?: string
          created_by?: string | null
          cursor_created_at?: string | null
          cursor_id?: string | null
          endpoint_url: string
          failure_count?: number
          filters_actions?: string[]
          filters_tables?: string[]
          format?: string
          id?: string
          is_active?: boolean
          last_delivered_at?: string | null
          name: string
          organization_id: string
          updated_at?: string
        }
        Update: {
          auth_ciphertext?: string | null
          auth_header_name?: string
          auth_hint?: string | null
          created_at?: string
          created_by?: string | null
          cursor_created_at?: string | null
          cursor_id?: string | null
          endpoint_url?: string
          failure_count?: number
          filters_actions?: string[]
          filters_tables?: string[]
          format?: string
          id?: string
          is_active?: boolean
          last_delivered_at?: string | null
          name?: string
          organization_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "audit_log_streams_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_logs: {
        Row: {
          action: Database["public"]["Enums"]["audit_action"]
          actor_id: string | null
          created_at: string
          id: string
          metadata: Json | null
          new_data: Json | null
          old_data: Json | null
          organization_id: string | null
          record_id: string
          table_name: string
          trace_id: string | null
        }
        Insert: {
          action: Database["public"]["Enums"]["audit_action"]
          actor_id?: string | null
          created_at?: string
          id?: string
          metadata?: Json | null
          new_data?: Json | null
          old_data?: Json | null
          organization_id?: string | null
          record_id: string
          table_name: string
          trace_id?: string | null
        }
        Update: {
          action?: Database["public"]["Enums"]["audit_action"]
          actor_id?: string | null
          created_at?: string
          id?: string
          metadata?: Json | null
          new_data?: Json | null
          old_data?: Json | null
          organization_id?: string | null
          record_id?: string
          table_name?: string
          trace_id?: string | null
        }
        Relationships: []
      }
      auth_rate_limits: {
        Row: {
          attempts: number | null
          created_at: string | null
          id: string
          identifier: string
          last_attempt: string | null
          locked_until: string | null
          updated_at: string | null
        }
        Insert: {
          attempts?: number | null
          created_at?: string | null
          id?: string
          identifier: string
          last_attempt?: string | null
          locked_until?: string | null
          updated_at?: string | null
        }
        Update: {
          attempts?: number | null
          created_at?: string | null
          id?: string
          identifier?: string
          last_attempt?: string | null
          locked_until?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      automation_alerts: {
        Row: {
          created_at: string | null
          delivery_method: string
          event_type: string
          id: string
          is_active: boolean | null
          organization_id: string | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          created_at?: string | null
          delivery_method: string
          event_type: string
          id?: string
          is_active?: boolean | null
          organization_id?: string | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          delivery_method?: string
          event_type?: string
          id?: string
          is_active?: boolean | null
          organization_id?: string | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "automation_alerts_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      automation_execution_logs: {
        Row: {
          attempt: number | null
          correlation_id: string | null
          created_at: string
          duration_ms: number | null
          error_detail: string | null
          failure_reason: string | null
          http_status: number | null
          id: string
          level: string
          max_attempts: number | null
          message: string | null
          metadata: Json
          organization_id: string
          phase: string
          queue_task_id: string | null
          run_id: string | null
          scrape_job_id: string | null
          source: string
          status: string
          step_index: number | null
          step_name: string | null
          transient: boolean | null
          user_id: string | null
          worker_id: string | null
          workflow_id: string | null
        }
        Insert: {
          attempt?: number | null
          correlation_id?: string | null
          created_at?: string
          duration_ms?: number | null
          error_detail?: string | null
          failure_reason?: string | null
          http_status?: number | null
          id?: string
          level?: string
          max_attempts?: number | null
          message?: string | null
          metadata?: Json
          organization_id: string
          phase?: string
          queue_task_id?: string | null
          run_id?: string | null
          scrape_job_id?: string | null
          source?: string
          status?: string
          step_index?: number | null
          step_name?: string | null
          transient?: boolean | null
          user_id?: string | null
          worker_id?: string | null
          workflow_id?: string | null
        }
        Update: {
          attempt?: number | null
          correlation_id?: string | null
          created_at?: string
          duration_ms?: number | null
          error_detail?: string | null
          failure_reason?: string | null
          http_status?: number | null
          id?: string
          level?: string
          max_attempts?: number | null
          message?: string | null
          metadata?: Json
          organization_id?: string
          phase?: string
          queue_task_id?: string | null
          run_id?: string | null
          scrape_job_id?: string | null
          source?: string
          status?: string
          step_index?: number | null
          step_name?: string | null
          transient?: boolean | null
          user_id?: string | null
          worker_id?: string | null
          workflow_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "automation_execution_logs_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      automation_steps: {
        Row: {
          completed_at: string | null
          created_at: string | null
          error_stack: string | null
          id: string
          job_id: string | null
          message: string | null
          name: string
          organization_id: string
          payload: Json | null
          run_id: string | null
          started_at: string | null
          status: Database["public"]["Enums"]["automation_status"] | null
          updated_at: string | null
        }
        Insert: {
          completed_at?: string | null
          created_at?: string | null
          error_stack?: string | null
          id?: string
          job_id?: string | null
          message?: string | null
          name: string
          organization_id: string
          payload?: Json | null
          run_id?: string | null
          started_at?: string | null
          status?: Database["public"]["Enums"]["automation_status"] | null
          updated_at?: string | null
        }
        Update: {
          completed_at?: string | null
          created_at?: string | null
          error_stack?: string | null
          id?: string
          job_id?: string | null
          message?: string | null
          name?: string
          organization_id?: string
          payload?: Json | null
          run_id?: string | null
          started_at?: string | null
          status?: Database["public"]["Enums"]["automation_status"] | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "automation_steps_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "scrape_jobs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "automation_steps_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "automation_steps_run_id_fkey"
            columns: ["run_id"]
            isOneToOne: false
            referencedRelation: "workflow_runs"
            referencedColumns: ["id"]
          },
        ]
      }
      bi_embed_tokens: {
        Row: {
          active: boolean
          allowed_reports: string[]
          created_at: string
          created_by: string | null
          deleted_at: string | null
          expires_at: string | null
          id: string
          last_used_at: string | null
          name: string
          organization_id: string
          token_hash: string
          token_prefix: string
          updated_at: string
          views: number
        }
        Insert: {
          active?: boolean
          allowed_reports?: string[]
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          expires_at?: string | null
          id?: string
          last_used_at?: string | null
          name: string
          organization_id?: string
          token_hash: string
          token_prefix: string
          updated_at?: string
          views?: number
        }
        Update: {
          active?: boolean
          allowed_reports?: string[]
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          expires_at?: string | null
          id?: string
          last_used_at?: string | null
          name?: string
          organization_id?: string
          token_hash?: string
          token_prefix?: string
          updated_at?: string
          views?: number
        }
        Relationships: []
      }
      bulk_imports: {
        Row: {
          created_at: string
          entity: string
          errors: Json
          file_name: string | null
          id: string
          inserted_count: number
          invalid_count: number
          organization_id: string
          skipped_count: number
          total_rows: number
          user_id: string
        }
        Insert: {
          created_at?: string
          entity?: string
          errors?: Json
          file_name?: string | null
          id?: string
          inserted_count?: number
          invalid_count?: number
          organization_id: string
          skipped_count?: number
          total_rows?: number
          user_id?: string
        }
        Update: {
          created_at?: string
          entity?: string
          errors?: Json
          file_name?: string | null
          id?: string
          inserted_count?: number
          invalid_count?: number
          organization_id?: string
          skipped_count?: number
          total_rows?: number
          user_id?: string
        }
        Relationships: []
      }
      campaign_events: {
        Row: {
          campaign_id: string
          event_type: string
          id: string
          ip_address: string | null
          metadata: Json | null
          occurred_at: string
          organization_id: string
          recipient_id: string
          url: string | null
          user_agent: string | null
        }
        Insert: {
          campaign_id: string
          event_type: string
          id?: string
          ip_address?: string | null
          metadata?: Json | null
          occurred_at?: string
          organization_id: string
          recipient_id: string
          url?: string | null
          user_agent?: string | null
        }
        Update: {
          campaign_id?: string
          event_type?: string
          id?: string
          ip_address?: string | null
          metadata?: Json | null
          occurred_at?: string
          organization_id?: string
          recipient_id?: string
          url?: string | null
          user_agent?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "campaign_events_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "campaign_events_recipient_id_fkey"
            columns: ["recipient_id"]
            isOneToOne: false
            referencedRelation: "campaign_recipients"
            referencedColumns: ["id"]
          },
        ]
      }
      campaign_meetings: {
        Row: {
          id: string
          organization_id: string
          campaign_id: string
          company_id: string
          deal_id: string | null
          created_at: string
        }
        Insert: {
          id?: string
          organization_id: string
          campaign_id: string
          company_id: string
          deal_id?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          organization_id?: string
          campaign_id?: string
          company_id?: string
          deal_id?: string | null
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "campaign_meetings_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "campaign_meetings_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "campaign_meetings_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "deals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "campaign_meetings_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      campaign_messages: {
        Row: {
          campaign_id: string
          channel: string
          created_at: string
          delivery_status: string | null
          email_account_id: string | null
          message_log_id: string | null
          id: string
          organization_id: string
          provider: string | null
          provider_message_id: string | null
          recipient_id: string
          rfc822_message_id: string | null
          send_error: string | null
          sending_started_at: string | null
          sent_at: string
          step_index: number
          subject: string | null
          thread_id: string | null
          user_id: string
        }
        Insert: {
          campaign_id: string
          channel?: string
          created_at?: string
          delivery_status?: string | null
          email_account_id?: string | null
          message_log_id?: string | null
          id?: string
          organization_id?: string
          provider?: string | null
          provider_message_id?: string | null
          recipient_id: string
          rfc822_message_id?: string | null
          send_error?: string | null
          sending_started_at?: string | null
          sent_at?: string
          step_index?: number
          subject?: string | null
          thread_id?: string | null
          user_id?: string
        }
        Update: {
          campaign_id?: string
          channel?: string
          created_at?: string
          delivery_status?: string | null
          email_account_id?: string | null
          message_log_id?: string | null
          id?: string
          organization_id?: string
          provider?: string | null
          provider_message_id?: string | null
          recipient_id?: string
          rfc822_message_id?: string | null
          send_error?: string | null
          sending_started_at?: string | null
          sent_at?: string
          step_index?: number
          subject?: string | null
          thread_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "campaign_messages_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "campaign_messages_email_account_id_fkey"
            columns: ["email_account_id"]
            isOneToOne: false
            referencedRelation: "email_accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "campaign_messages_message_log_id_fkey"
            columns: ["message_log_id"]
            isOneToOne: false
            referencedRelation: "message_logs"
            referencedColumns: ["id"]
          },          {
            foreignKeyName: "campaign_messages_recipient_id_fkey"
            columns: ["recipient_id"]
            isOneToOne: false
            referencedRelation: "campaign_recipients"
            referencedColumns: ["id"]
          },
        ]
      }
      campaign_recipients: {
        Row: {
          bounced_at: string | null
          campaign_id: string
          click_count: number
          company_id: string | null
          created_at: string
          current_step: number
          email: string
          first_clicked_at: string | null
          first_opened_at: string | null
          full_name: string | null
          id: string
          last_clicked_at: string | null
          last_opened_at: string | null
          last_step_error: string | null
          next_action_at: string
          open_count: number
          personalized_at: string | null
          personalized_body: string | null
          personalized_by: string | null
          personalized_step: number | null
          personalized_subject: string | null
          organization_id: string
          replied_at: string | null
          sent_at: string | null
          sequence_completed_at: string | null
          stakeholder_id: string | null
          status: string
          unsubscribed_at: string | null
          updated_at: string
          user_id: string
          variant: string | null
        }
        Insert: {
          bounced_at?: string | null
          campaign_id: string
          click_count?: number
          company_id?: string | null
          created_at?: string
          current_step?: number
          email: string
          first_clicked_at?: string | null
          first_opened_at?: string | null
          full_name?: string | null
          id?: string
          last_clicked_at?: string | null
          last_opened_at?: string | null
          last_step_error?: string | null
          next_action_at?: string
          open_count?: number
          personalized_at?: string | null
          personalized_body?: string | null
          personalized_by?: string | null
          personalized_step?: number | null
          personalized_subject?: string | null
          organization_id?: string
          replied_at?: string | null
          sent_at?: string | null
          sequence_completed_at?: string | null
          stakeholder_id?: string | null
          status?: string
          unsubscribed_at?: string | null
          updated_at?: string
          user_id?: string
          variant?: string | null
        }
        Update: {
          bounced_at?: string | null
          campaign_id?: string
          click_count?: number
          company_id?: string | null
          created_at?: string
          current_step?: number
          email?: string
          first_clicked_at?: string | null
          first_opened_at?: string | null
          full_name?: string | null
          id?: string
          last_clicked_at?: string | null
          last_opened_at?: string | null
          last_step_error?: string | null
          next_action_at?: string
          open_count?: number
          personalized_at?: string | null
          personalized_body?: string | null
          personalized_by?: string | null
          personalized_step?: number | null
          personalized_subject?: string | null
          organization_id?: string
          replied_at?: string | null
          sent_at?: string | null
          sequence_completed_at?: string | null
          stakeholder_id?: string | null
          status?: string
          unsubscribed_at?: string | null
          updated_at?: string
          user_id?: string
          variant?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "campaign_recipients_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "campaign_recipients_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "campaign_recipients_stakeholder_id_fkey"
            columns: ["stakeholder_id"]
            isOneToOne: false
            referencedRelation: "stakeholders"
            referencedColumns: ["id"]
          },
        ]
      }
      campaign_warmup_state: {
        Row: {
          campaign_id: string
          created_at: string
          current_day: number
          emails_sent_today: number
          id: string
          last_reset_date: string
          organization_id: string
          updated_at: string
        }
        Insert: {
          campaign_id: string
          created_at?: string
          current_day?: number
          emails_sent_today?: number
          id?: string
          last_reset_date?: string
          organization_id?: string
          updated_at?: string
        }
        Update: {
          campaign_id?: string
          created_at?: string
          current_day?: number
          emails_sent_today?: number
          id?: string
          last_reset_date?: string
          organization_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "campaign_warmup_state_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: true
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "campaign_warmup_state_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      campaign_replies: {
        Row: {
          body_text: string | null
          campaign_id: string
          created_at: string
          email_account_id: string | null
          from_email: string | null
          from_name: string | null
          id: string
          in_reply_to: string | null
          message_id: string | null
          organization_id: string
          provider: string
          provider_message_id: string
          received_at: string
          recipient_id: string
          snippet: string | null
          subject: string | null
          thread_id: string | null
        }
        Insert: {
          body_text?: string | null
          campaign_id: string
          created_at?: string
          email_account_id?: string | null
          from_email?: string | null
          from_name?: string | null
          id?: string
          in_reply_to?: string | null
          message_id?: string | null
          organization_id: string
          provider: string
          provider_message_id: string
          received_at: string
          recipient_id: string
          snippet?: string | null
          subject?: string | null
          thread_id?: string | null
        }
        Update: {
          body_text?: string | null
          campaign_id?: string
          created_at?: string
          email_account_id?: string | null
          from_email?: string | null
          from_name?: string | null
          id?: string
          in_reply_to?: string | null
          message_id?: string | null
          organization_id?: string
          provider?: string
          provider_message_id?: string
          received_at?: string
          recipient_id?: string
          snippet?: string | null
          subject?: string | null
          thread_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "campaign_replies_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "campaign_replies_email_account_id_fkey"
            columns: ["email_account_id"]
            isOneToOne: false
            referencedRelation: "email_accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "campaign_replies_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "campaign_messages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "campaign_replies_recipient_id_fkey"
            columns: ["recipient_id"]
            isOneToOne: false
            referencedRelation: "campaign_recipients"
            referencedColumns: ["id"]
          },
        ]
      }
      campaigns: {
        Row: {
          ab_min_confidence: number
          ab_min_sample: number
          ab_test_enabled: boolean
          ab_winner_decided_at: string | null
          ab_winner_lift: number | null
          ab_winner_metric: string
          ab_winner_p_value: number | null
          ab_winner_reason: string | null
          ab_winner_variant: string | null
          bounced: number
          created_at: string
          deleted_at: string | null
          failed: number
          id: string
          meetings: number
          name: string
          opened: number
          organization_id: string
          prospects: number
          replied: number
          sent: number
          send_window_days: number[]
          send_window_enabled: boolean
          send_window_end: number
          send_window_start: number
          sequence: Json
          start_date: string | null
          status: Database["public"]["Enums"]["campaign_status"]
          updated_at: string
          user_id: string
          visibility: string
        }
        Insert: {
          ab_min_confidence?: number
          ab_min_sample?: number
          ab_test_enabled?: boolean
          ab_winner_decided_at?: string | null
          ab_winner_lift?: number | null
          ab_winner_metric?: string
          ab_winner_p_value?: number | null
          ab_winner_reason?: string | null
          ab_winner_variant?: string | null
          bounced?: number
          created_at?: string
          deleted_at?: string | null
          failed?: number
          id?: string
          meetings?: number
          name: string
          opened?: number
          organization_id?: string
          prospects?: number
          replied?: number
          sent?: number
          send_window_days?: number[]
          send_window_enabled?: boolean
          send_window_end?: number
          send_window_start?: number
          sequence?: Json
          start_date?: string | null
          status?: Database["public"]["Enums"]["campaign_status"]
          updated_at?: string
          user_id?: string
          visibility?: string
        }
        Update: {
          ab_min_confidence?: number
          ab_min_sample?: number
          ab_test_enabled?: boolean
          ab_winner_decided_at?: string | null
          ab_winner_lift?: number | null
          ab_winner_metric?: string
          ab_winner_p_value?: number | null
          ab_winner_reason?: string | null
          ab_winner_variant?: string | null
          bounced?: number
          created_at?: string
          deleted_at?: string | null
          failed?: number
          id?: string
          meetings?: number
          name?: string
          opened?: number
          organization_id?: string
          prospects?: number
          replied?: number
          sent?: number
          send_window_days?: number[]
          send_window_enabled?: boolean
          send_window_end?: number
          send_window_start?: number
          sequence?: Json
          start_date?: string | null
          status?: Database["public"]["Enums"]["campaign_status"]
          updated_at?: string
          user_id?: string
          visibility?: string
        }
        Relationships: []
      }
      circuit_breaker_alert_history: {
        Row: {
          admins_notified: number
          failure_count: number
          id: string
          reason: string
          service_name: string
          state: string
          triggered_at: string
        }
        Insert: {
          admins_notified?: number
          failure_count: number
          id?: string
          reason: string
          service_name: string
          state: string
          triggered_at?: string
        }
        Update: {
          admins_notified?: number
          failure_count?: number
          id?: string
          reason?: string
          service_name?: string
          state?: string
          triggered_at?: string
        }
        Relationships: []
      }
      circuit_breaker_alert_settings: {
        Row: {
          alert_on_open: boolean
          cooldown_minutes: number
          created_at: string
          enabled: boolean
          failure_count_threshold: number
          id: boolean
          updated_at: string
        }
        Insert: {
          alert_on_open?: boolean
          cooldown_minutes?: number
          created_at?: string
          enabled?: boolean
          failure_count_threshold?: number
          id?: boolean
          updated_at?: string
        }
        Update: {
          alert_on_open?: boolean
          cooldown_minutes?: number
          created_at?: string
          enabled?: boolean
          failure_count_threshold?: number
          id?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      circuit_breaker_snapshots: {
        Row: {
          captured_at: string
          failure_count: number
          id: string
          last_failure_at: string | null
          opened_at: string | null
          service_name: string
          state: string
          threshold: number
        }
        Insert: {
          captured_at?: string
          failure_count?: number
          id?: string
          last_failure_at?: string | null
          opened_at?: string | null
          service_name: string
          state: string
          threshold: number
        }
        Update: {
          captured_at?: string
          failure_count?: number
          id?: string
          last_failure_at?: string | null
          opened_at?: string | null
          service_name?: string
          state?: string
          threshold?: number
        }
        Relationships: []
      }
      circuit_breakers: {
        Row: {
          failure_count: number | null
          half_open_at: string | null
          last_failure_at: string | null
          opened_at: string | null
          reset_timeout_ms: number | null
          service_name: string
          state: string
          threshold: number | null
        }
        Insert: {
          failure_count?: number | null
          half_open_at?: string | null
          last_failure_at?: string | null
          opened_at?: string | null
          reset_timeout_ms?: number | null
          service_name: string
          state?: string
          threshold?: number | null
        }
        Update: {
          failure_count?: number | null
          half_open_at?: string | null
          last_failure_at?: string | null
          opened_at?: string | null
          reset_timeout_ms?: number | null
          service_name?: string
          state?: string
          threshold?: number | null
        }
        Relationships: []
      }
      client_error_reports: {
        Row: {
          id: string
          message: string
          stack: string | null
          origem: string
          url: string | null
          user_agent: string | null
          organization_id: string | null
          actor_id: string | null
          ip: string | null
          fingerprint: string | null
          ocorrido_em: string
          created_at: string
          edge_function: string | null
          trace_id: string | null
          codigo_http: number | null
        }
        Insert: {
          id?: string
          message: string
          stack?: string | null
          origem: string
          url?: string | null
          user_agent?: string | null
          organization_id?: string | null
          actor_id?: string | null
          ip?: string | null
          fingerprint?: string | null
          ocorrido_em?: string
          created_at?: string
          edge_function?: string | null
          trace_id?: string | null
          codigo_http?: number | null
        }
        Update: {
          id?: string
          message?: string
          stack?: string | null
          origem?: string
          url?: string | null
          user_agent?: string | null
          organization_id?: string | null
          actor_id?: string | null
          ip?: string | null
          fingerprint?: string | null
          ocorrido_em?: string
          created_at?: string
          edge_function?: string | null
          trace_id?: string | null
          codigo_http?: number | null
        }
        Relationships: []
      }
      indicadores_360_chaves: {
        Row: {
          ativo: boolean
          chave_hash: string
          criado_em: string
          empresa_id: string | null
          expira_em: string | null
          id: string
          nome: string
        }
        Insert: {
          ativo?: boolean
          chave_hash: string
          criado_em?: string
          empresa_id?: string | null
          expira_em?: string | null
          id?: string
          nome: string
        }
        Update: {
          ativo?: boolean
          chave_hash?: string
          criado_em?: string
          empresa_id?: string | null
          expira_em?: string | null
          id?: string
          nome?: string
        }
        Relationships: []
      }
      cnpj_enrich_cache: {
        Row: {
          cnpj: string
          expires_at: string
          fetched_at: string
          hit_count: number
          payload: Json | null
          source: string
          status: string
        }
        Insert: {
          cnpj: string
          expires_at: string
          fetched_at?: string
          hit_count?: number
          payload?: Json | null
          source: string
          status: string
        }
        Update: {
          cnpj?: string
          expires_at?: string
          fetched_at?: string
          hit_count?: number
          payload?: Json | null
          source?: string
          status?: string
        }
        Relationships: []
      }
      cnpj_enrich_queue: {
        Row: {
          attempts: number
          cnpj: string
          created_at: string
          id: string
          last_error: string | null
          max_attempts: number
          next_retry_at: string
          requested_by: string | null
          result: Json | null
          source: string | null
          status: string
          updated_at: string
        }
        Insert: {
          attempts?: number
          cnpj: string
          created_at?: string
          id?: string
          last_error?: string | null
          max_attempts?: number
          next_retry_at?: string
          requested_by?: string | null
          result?: Json | null
          source?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          attempts?: number
          cnpj?: string
          created_at?: string
          id?: string
          last_error?: string | null
          max_attempts?: number
          next_retry_at?: string
          requested_by?: string | null
          result?: Json | null
          source?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      cnpj_enrich_rate_state: {
        Row: {
          limit_per_minute: number
          request_count: number
          source: string
          updated_at: string
          window_start: string
        }
        Insert: {
          limit_per_minute?: number
          request_count?: number
          source: string
          updated_at?: string
          window_start?: string
        }
        Update: {
          limit_per_minute?: number
          request_count?: number
          source?: string
          updated_at?: string
          window_start?: string
        }
        Relationships: []
      }
      changelog_entries: {
        Row: {
          body: string
          category: string
          created_at: string
          id: string
          published_at: string
          slug: string
          title: string
          version: string | null
        }
        Insert: {
          body?: string
          category?: string
          created_at?: string
          id?: string
          published_at?: string
          slug: string
          title: string
          version?: string | null
        }
        Update: {
          body?: string
          category?: string
          created_at?: string
          id?: string
          published_at?: string
          slug?: string
          title?: string
          version?: string | null
        }
        Relationships: []
      }
      companies: {
        Row: {
          business_status: string | null
          cid: string | null
          cnae_code: string | null
          cnae_text: string | null
          cnpj: string | null
          created_at: string
          deleted_at: string | null
          description: string | null
          descriptions: string | null
          email: string | null
          funding_stage: string | null
          funding_total_usd: number | null
          headcount: number | null
          headcount_growth_pct: number | null
          last_news_collect_at: string | null
          visibility: string
          last_funding_at: string | null
          parent_company: string | null
          employees: string | null
          enriched: boolean | null
          google_maps_url: string | null
          hubspot_id: string | null
          id: string
          images: string[] | null
          instagram_url: string | null
          ipc_score: number | null
          lat: number | null
          latitude: number | null
          lifecycle_stage: string | null
          lifecycle_changed_at: string | null
          linkedin_url: string | null
          lng: number | null
          location: string | null
          logo_url: string | null
          longitude: number | null
          menu_url: string | null
          name: string
          open_hours: Json | null
          order_online_url: string | null
          organization_id: string
          owner_claimed: boolean | null
          phone: string | null
          pipedrive_id: string | null
          place_id: string | null
          plus_code: string | null
          popular_times: Json | null
          price_range: string | null
          rating: number | null
          raw_data: Json | null
          reservations_url: string | null
          revenue: number | null
          review_count: number | null
          salesforce_id: string | null
          sector: string | null
          source: string
          starred: boolean | null
          street_view_url: string | null
          thumbnail_url: string | null
          timezone: string | null
          updated_at: string
          user_id: string
          version: number
          website: string | null
        }
        Insert: {
          business_status?: string | null
          cid?: string | null
          cnae_code?: string | null
          cnae_text?: string | null
          cnpj?: string | null
          created_at?: string
          deleted_at?: string | null
          description?: string | null
          descriptions?: string | null
          email?: string | null
          funding_stage?: string | null
          funding_total_usd?: number | null
          headcount?: number | null
          headcount_growth_pct?: number | null
          last_news_collect_at?: string | null
          visibility?: string
          last_funding_at?: string | null
          parent_company?: string | null
          employees?: string | null
          enriched?: boolean | null
          google_maps_url?: string | null
          hubspot_id?: string | null
          id?: string
          images?: string[] | null
          instagram_url?: string | null
          ipc_score?: number | null
          lat?: number | null
          latitude?: number | null
          lifecycle_stage?: string | null
          lifecycle_changed_at?: string | null
          linkedin_url?: string | null
          lng?: number | null
          location?: string | null
          logo_url?: string | null
          longitude?: number | null
          menu_url?: string | null
          name: string
          open_hours?: Json | null
          order_online_url?: string | null
          organization_id?: string
          owner_claimed?: boolean | null
          phone?: string | null
          pipedrive_id?: string | null
          place_id?: string | null
          plus_code?: string | null
          popular_times?: Json | null
          price_range?: string | null
          rating?: number | null
          raw_data?: Json | null
          reservations_url?: string | null
          revenue?: number | null
          review_count?: number | null
          salesforce_id?: string | null
          sector?: string | null
          source?: string
          starred?: boolean | null
          street_view_url?: string | null
          thumbnail_url?: string | null
          timezone?: string | null
          updated_at?: string
          user_id?: string
          version?: number
          website?: string | null
        }
        Update: {
          business_status?: string | null
          cid?: string | null
          cnae_code?: string | null
          cnae_text?: string | null
          cnpj?: string | null
          created_at?: string
          deleted_at?: string | null
          description?: string | null
          descriptions?: string | null
          email?: string | null
          funding_stage?: string | null
          funding_total_usd?: number | null
          headcount?: number | null
          headcount_growth_pct?: number | null
          last_news_collect_at?: string | null
          visibility?: string
          last_funding_at?: string | null
          parent_company?: string | null
          employees?: string | null
          enriched?: boolean | null
          google_maps_url?: string | null
          hubspot_id?: string | null
          id?: string
          images?: string[] | null
          instagram_url?: string | null
          ipc_score?: number | null
          lat?: number | null
          latitude?: number | null
          lifecycle_stage?: string | null
          lifecycle_changed_at?: string | null
          linkedin_url?: string | null
          lng?: number | null
          location?: string | null
          logo_url?: string | null
          longitude?: number | null
          menu_url?: string | null
          name?: string
          open_hours?: Json | null
          order_online_url?: string | null
          organization_id?: string
          owner_claimed?: boolean | null
          phone?: string | null
          pipedrive_id?: string | null
          place_id?: string | null
          plus_code?: string | null
          popular_times?: Json | null
          price_range?: string | null
          rating?: number | null
          raw_data?: Json | null
          reservations_url?: string | null
          revenue?: number | null
          review_count?: number | null
          salesforce_id?: string | null
          sector?: string | null
          source?: string
          starred?: boolean | null
          street_view_url?: string | null
          thumbnail_url?: string | null
          timezone?: string | null
          updated_at?: string
          user_id?: string
          version?: number
          website?: string | null
        }
        Relationships: []
      }
      consent_records: {
        Row: {
          base_legal: string
          company_id: string | null
          created_at: string
          created_by: string | null
          evidencia: string | null
          finalidade: string
          id: string
          organization_id: string
          origem: string
          stakeholder_id: string | null
          status: string
          subject_email: string
        }
        Insert: {
          base_legal: string
          company_id?: string | null
          created_at?: string
          created_by?: string | null
          evidencia?: string | null
          finalidade: string
          id?: string
          organization_id?: string
          origem: string
          stakeholder_id?: string | null
          status: string
          subject_email: string
        }
        Update: {
          base_legal?: string
          company_id?: string | null
          created_at?: string
          created_by?: string | null
          evidencia?: string | null
          finalidade?: string
          id?: string
          organization_id?: string
          origem?: string
          stakeholder_id?: string | null
          status?: string
          subject_email?: string
        }
        Relationships: []
      }
      company_score_history: {
        Row: {
          actor_id: string | null
          company_id: string
          created_at: string
          id: string
          organization_id: string
          origem: string
          score_anterior: number | null
          score_novo: number
        }
        Insert: {
          actor_id?: string | null
          company_id: string
          created_at?: string
          id?: string
          organization_id: string
          origem?: string
          score_anterior?: number | null
          score_novo: number
        }
        Update: {
          actor_id?: string | null
          company_id?: string
          created_at?: string
          id?: string
          organization_id?: string
          origem?: string
          score_anterior?: number | null
          score_novo?: number
        }
        Relationships: [
          {
            foreignKeyName: "company_score_history_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "company_score_history_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      company_lifecycle_history: {
        Row: {
          company_id: string
          created_at: string
          from_stage: string | null
          id: string
          organization_id: string
          reason: string | null
          to_stage: string
        }
        Insert: {
          company_id: string
          created_at?: string
          from_stage?: string | null
          id?: string
          organization_id: string
          reason?: string | null
          to_stage: string
        }
        Update: {
          company_id?: string
          created_at?: string
          from_stage?: string | null
          id?: string
          organization_id?: string
          reason?: string | null
          to_stage?: string
        }
        Relationships: [
          {
            foreignKeyName: "company_lifecycle_history_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "company_lifecycle_history_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      company_reviews: {
        Row: {
          author_avatar: string | null
          author_name: string | null
          comment: string | null
          company_id: string
          created_at: string
          external_id: string | null
          id: string
          organization_id: string
          owner_response: string | null
          rating: number | null
          raw_data: Json | null
          reviewed_at: string | null
        }
        Insert: {
          author_avatar?: string | null
          author_name?: string | null
          comment?: string | null
          company_id: string
          created_at?: string
          external_id?: string | null
          id?: string
          organization_id: string
          owner_response?: string | null
          rating?: number | null
          raw_data?: Json | null
          reviewed_at?: string | null
        }
        Update: {
          author_avatar?: string | null
          author_name?: string | null
          comment?: string | null
          company_id?: string
          created_at?: string
          external_id?: string | null
          id?: string
          organization_id?: string
          owner_response?: string | null
          rating?: number | null
          raw_data?: Json | null
          reviewed_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "company_reviews_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "company_reviews_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      cron_http_archive: {
        Row: {
          response_id: number
          jobid: number | null
          jobname: string | null
          status_code: number | null
          timed_out: boolean
          error_msg: string | null
          response_created: string
          archived_at: string
        }
        Insert: {
          response_id: number
          jobid?: number | null
          jobname?: string | null
          status_code?: number | null
          timed_out?: boolean
          error_msg?: string | null
          response_created: string
          archived_at?: string
        }
        Update: {
          response_id?: number
          jobid?: number | null
          jobname?: string | null
          status_code?: number | null
          timed_out?: boolean
          error_msg?: string | null
          response_created?: string
          archived_at?: string
        }
        Relationships: []
      }
      cron_http_pedidos: {
        Row: {
          request_id: number
          jobid: number | null
          jobname: string
          created_at: string
        }
        Insert: {
          request_id: number
          jobid?: number | null
          jobname: string
          created_at?: string
        }
        Update: {
          request_id?: number
          jobid?: number | null
          jobname?: string
          created_at?: string
        }
        Relationships: []
      }
      cron_job_esperado: {
        Row: {
          jobname: string
          intervalo_minutos: number
          tolerancia_minutos: number
          ativo: boolean
          criado_em: string
        }
        Insert: {
          jobname: string
          intervalo_minutos: number
          tolerancia_minutos?: number
          ativo?: boolean
          criado_em?: string
        }
        Update: {
          jobname?: string
          intervalo_minutos?: number
          tolerancia_minutos?: number
          ativo?: boolean
          criado_em?: string
        }
        Relationships: []
      }
      db_health_snapshots: {
        Row: {
          active_connections: number
          cache_hit_ratio: number
          captured_at: string
          commits: number
          connection_pct: number
          db_size_bytes: number
          deadlocks: number
          id: string
          longest_query_secs: number
          max_connections: number
          postmaster_start: string
          restart_detected: boolean
          rollbacks: number
        }
        Insert: {
          active_connections: number
          cache_hit_ratio?: number
          captured_at?: string
          commits?: number
          connection_pct: number
          db_size_bytes: number
          deadlocks?: number
          id?: string
          longest_query_secs?: number
          max_connections: number
          postmaster_start: string
          restart_detected?: boolean
          rollbacks?: number
        }
        Update: {
          active_connections?: number
          cache_hit_ratio?: number
          captured_at?: string
          commits?: number
          connection_pct?: number
          db_size_bytes?: number
          deadlocks?: number
          id?: string
          longest_query_secs?: number
          max_connections?: number
          postmaster_start?: string
          restart_detected?: boolean
          rollbacks?: number
        }
        Relationships: []
      }
      dashboard_layouts: {
        Row: {
          created_at: string
          dashboard_key: string
          id: string
          organization_id: string | null
          updated_at: string
          user_id: string
          widgets: Json
        }
        Insert: {
          created_at?: string
          dashboard_key?: string
          id?: string
          organization_id?: string | null
          updated_at?: string
          user_id?: string
          widgets?: Json
        }
        Update: {
          created_at?: string
          dashboard_key?: string
          id?: string
          organization_id?: string | null
          updated_at?: string
          user_id?: string
          widgets?: Json
        }
        Relationships: [
          {
            foreignKeyName: "dashboard_layouts_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      data_subject_requests: {
        Row: {
          completed_at: string | null
          created_at: string
          due_at: string
          handled_by: string | null
          id: string
          legal_basis: string | null
          notes: string | null
          organization_id: string
          rejection_reason: string | null
          request_type: string
          requested_at: string
          result_summary: Json
          status: string
          subject_email: string
          subject_handles: string[] | null
          subject_name: string | null
          subject_urls: string[] | null
          subject_user_id: string | null
          updated_at: string
        }
        Insert: {
          completed_at?: string | null
          created_at?: string
          due_at: string
          handled_by?: string | null
          id?: string
          legal_basis?: string | null
          notes?: string | null
          organization_id: string
          rejection_reason?: string | null
          request_type: string
          requested_at?: string
          result_summary?: Json
          status?: string
          subject_email: string
          subject_handles?: string[] | null
          subject_name?: string | null
          subject_urls?: string[] | null
          subject_user_id?: string | null
          updated_at?: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          due_at?: string
          handled_by?: string | null
          id?: string
          legal_basis?: string | null
          notes?: string | null
          organization_id?: string
          rejection_reason?: string | null
          request_type?: string
          requested_at?: string
          result_summary?: Json
          status?: string
          subject_email?: string
          subject_handles?: string[] | null
          subject_name?: string | null
          subject_urls?: string[] | null
          subject_user_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "data_subject_requests_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      mirror_carriers: {
        Row: {
          id: string
          origin_key: string
          external_id: string
          company_id: string
          name: string
          trade_name: string | null
          cnpj: string | null
          email: string | null
          phone: string | null
          website: string | null
          sector: string | null
          tipo_transporte: string | null
          estados_atendidos: string | null
          cidades_atendidas: string | null
          prazo_por_trecho: string | null
          tipo_frete: string | null
          transportadora_validada: boolean
          data_validacao: string | null
          homologado: boolean
          score_geral: number | null
          observacoes: string | null
          raw_data: Json | null
          origin_updated_at: string | null
          synced_at: string
          removed_at: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          origin_key?: string
          external_id: string
          company_id: string
          name: string
          trade_name?: string | null
          cnpj?: string | null
          email?: string | null
          phone?: string | null
          website?: string | null
          sector?: string | null
          tipo_transporte?: string | null
          estados_atendidos?: string | null
          cidades_atendidas?: string | null
          prazo_por_trecho?: string | null
          tipo_frete?: string | null
          transportadora_validada?: boolean
          data_validacao?: string | null
          homologado?: boolean
          score_geral?: number | null
          observacoes?: string | null
          raw_data?: Json | null
          origin_updated_at?: string | null
          synced_at?: string
          removed_at?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          origin_key?: string
          external_id?: string
          company_id?: string
          name?: string
          trade_name?: string | null
          cnpj?: string | null
          email?: string | null
          phone?: string | null
          website?: string | null
          sector?: string | null
          tipo_transporte?: string | null
          estados_atendidos?: string | null
          cidades_atendidas?: string | null
          prazo_por_trecho?: string | null
          tipo_frete?: string | null
          transportadora_validada?: boolean
          data_validacao?: string | null
          homologado?: boolean
          score_geral?: number | null
          observacoes?: string | null
          raw_data?: Json | null
          origin_updated_at?: string | null
          synced_at?: string
          removed_at?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "mirror_carriers_origin_key_fkey"
            columns: ["origin_key"]
            isOneToOne: false
            referencedRelation: "mirror_origins"
            referencedColumns: ["key"]
          },
        ]
      }
      mirror_contacts: {
        Row: {
          id: string
          origin_key: string
          external_id: string
          company_id: string
          full_name: string
          email: string | null
          phone: string | null
          cargo: string | null
          departamento: string | null
          entity_kind: string | null
          source: string | null
          raw_data: Json | null
          origin_updated_at: string | null
          synced_at: string
          removed_at: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          origin_key?: string
          external_id: string
          company_id: string
          full_name: string
          email?: string | null
          phone?: string | null
          cargo?: string | null
          departamento?: string | null
          entity_kind?: string | null
          source?: string | null
          raw_data?: Json | null
          origin_updated_at?: string | null
          synced_at?: string
          removed_at?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          origin_key?: string
          external_id?: string
          company_id?: string
          full_name?: string
          email?: string | null
          phone?: string | null
          cargo?: string | null
          departamento?: string | null
          entity_kind?: string | null
          source?: string | null
          raw_data?: Json | null
          origin_updated_at?: string | null
          synced_at?: string
          removed_at?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "mirror_contacts_origin_key_fkey"
            columns: ["origin_key"]
            isOneToOne: false
            referencedRelation: "mirror_origins"
            referencedColumns: ["key"]
          },
        ]
      }
      mirror_employees: {
        Row: {
          id: string
          origin_key: string
          external_id: string
          full_name: string
          email: string | null
          cargo: string | null
          cargo_id: string | null
          departamento: string | null
          status: string | null
          data_admissao: string | null
          raw_data: Json | null
          origin_updated_at: string | null
          synced_at: string
          removed_at: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          origin_key?: string
          external_id: string
          full_name: string
          email?: string | null
          cargo?: string | null
          cargo_id?: string | null
          departamento?: string | null
          status?: string | null
          data_admissao?: string | null
          raw_data?: Json | null
          origin_updated_at?: string | null
          synced_at?: string
          removed_at?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          origin_key?: string
          external_id?: string
          full_name?: string
          email?: string | null
          cargo?: string | null
          cargo_id?: string | null
          departamento?: string | null
          status?: string | null
          data_admissao?: string | null
          raw_data?: Json | null
          origin_updated_at?: string | null
          synced_at?: string
          removed_at?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "mirror_employees_origin_key_fkey"
            columns: ["origin_key"]
            isOneToOne: false
            referencedRelation: "mirror_origins"
            referencedColumns: ["key"]
          },
        ]
      }
      mirror_origins: {
        Row: {
          key: string
          label: string
          project_ref: string
          last_synced_at: string | null
          last_status: string | null
          last_message: string | null
          last_rows: number | null
          created_at: string
          updated_at: string
        }
        Insert: {
          key: string
          label: string
          project_ref: string
          last_synced_at?: string | null
          last_status?: string | null
          last_message?: string | null
          last_rows?: number | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          key?: string
          label?: string
          project_ref?: string
          last_synced_at?: string | null
          last_status?: string | null
          last_message?: string | null
          last_rows?: number | null
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      mirror_suppliers: {
        Row: {
          id: string
          origin_key: string
          external_id: string
          company_id: string
          name: string
          trade_name: string | null
          cnpj: string | null
          email: string | null
          phone: string | null
          website: string | null
          sector: string | null
          categoria: string | null
          tipo_fornecedor: string | null
          homologado: boolean
          data_homologacao: string | null
          score_geral: number | null
          prazo_entrega_medio: string | null
          pedido_minimo: string | null
          forma_pagamento: string | null
          prazo_pagamento: string | null
          tem_integracao: boolean
          raw_data: Json | null
          origin_updated_at: string | null
          synced_at: string
          removed_at: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          origin_key?: string
          external_id: string
          company_id: string
          name: string
          trade_name?: string | null
          cnpj?: string | null
          email?: string | null
          phone?: string | null
          website?: string | null
          sector?: string | null
          categoria?: string | null
          tipo_fornecedor?: string | null
          homologado?: boolean
          data_homologacao?: string | null
          score_geral?: number | null
          prazo_entrega_medio?: string | null
          pedido_minimo?: string | null
          forma_pagamento?: string | null
          prazo_pagamento?: string | null
          tem_integracao?: boolean
          raw_data?: Json | null
          origin_updated_at?: string | null
          synced_at?: string
          removed_at?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          origin_key?: string
          external_id?: string
          company_id?: string
          name?: string
          trade_name?: string | null
          cnpj?: string | null
          email?: string | null
          phone?: string | null
          website?: string | null
          sector?: string | null
          categoria?: string | null
          tipo_fornecedor?: string | null
          homologado?: boolean
          data_homologacao?: string | null
          score_geral?: number | null
          prazo_entrega_medio?: string | null
          pedido_minimo?: string | null
          forma_pagamento?: string | null
          prazo_pagamento?: string | null
          tem_integracao?: boolean
          raw_data?: Json | null
          origin_updated_at?: string | null
          synced_at?: string
          removed_at?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "mirror_suppliers_origin_key_fkey"
            columns: ["origin_key"]
            isOneToOne: false
            referencedRelation: "mirror_origins"
            referencedColumns: ["key"]
          },
        ]
      }
      oauth_state_nonces: {
        Row: {
          nonce: string
          user_id: string
          provider: string
          scope_type: string
          organization_id: string | null
          created_at: string
          expires_at: string
        }
        Insert: {
          nonce: string
          user_id: string
          provider: string
          scope_type: string
          organization_id?: string | null
          created_at?: string
          expires_at?: string
        }
        Update: {
          nonce?: string
          user_id?: string
          provider?: string
          scope_type?: string
          organization_id?: string | null
          created_at?: string
          expires_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "oauth_state_nonces_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "oauth_state_nonces_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      org_credit_budgets: {
        Row: {
          id: string
          organization_id: string
          provider: string
          monthly_credit_limit: number
          updated_by: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          organization_id: string
          provider: string
          monthly_credit_limit: number
          updated_by?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          organization_id?: string
          provider?: string
          monthly_credit_limit?: number
          updated_by?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "org_credit_budgets_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      org_function_rate_limits: {
        Row: {
          id: string
          function_name: string
          scope_kind: string
          scope_id: string
          window_start: string
          count: number
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          function_name: string
          scope_kind: string
          scope_id: string
          window_start?: string
          count?: number
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          function_name?: string
          scope_kind?: string
          scope_id?: string
          window_start?: string
          count?: number
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      pii_redaction_rules: {
        Row: {
          action: string
          category: string
          created_at: string
          enabled: boolean
          id: string
          organization_id: string
          updated_at: string
        }
        Insert: {
          action?: string
          category: string
          created_at?: string
          enabled?: boolean
          id?: string
          organization_id: string
          updated_at?: string
        }
        Update: {
          action?: string
          category?: string
          created_at?: string
          enabled?: boolean
          id?: string
          organization_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "pii_redaction_rules_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      deal_activities: {
        Row: {
          content: string | null
          created_at: string
          deal_id: string
          id: string
          metadata: Json | null
          organization_id: string
          title: string
          type: string
          user_id: string
        }
        Insert: {
          content?: string | null
          created_at?: string
          deal_id: string
          id?: string
          metadata?: Json | null
          organization_id?: string
          title: string
          type?: string
          user_id?: string
        }
        Update: {
          content?: string | null
          created_at?: string
          deal_id?: string
          id?: string
          metadata?: Json | null
          organization_id?: string
          title?: string
          type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "deal_activities_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "deals"
            referencedColumns: ["id"]
          },
        ]
      }
      deal_lost_reasons: {
        Row: {
          active: boolean
          category: string
          created_at: string
          id: string
          label: string
          organization_id: string | null
          position: number
          updated_at: string
          user_id: string
        }
        Insert: {
          active?: boolean
          category?: string
          created_at?: string
          id?: string
          label: string
          organization_id?: string | null
          position?: number
          updated_at?: string
          user_id?: string
        }
        Update: {
          active?: boolean
          category?: string
          created_at?: string
          id?: string
          label?: string
          organization_id?: string | null
          position?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "deal_lost_reasons_org_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      deal_predictions: {
        Row: {
          computed_at: string
          created_at: string
          deal_id: string
          drivers: Json
          id: string
          model_version: string
          organization_id: string
          predicted_close_date: string | null
          updated_at: string
          user_id: string
          weighted_value: number
          win_probability: number
        }
        Insert: {
          computed_at?: string
          created_at?: string
          deal_id: string
          drivers?: Json
          id?: string
          model_version?: string
          organization_id: string
          predicted_close_date?: string | null
          updated_at?: string
          user_id?: string
          weighted_value?: number
          win_probability?: number
        }
        Update: {
          computed_at?: string
          created_at?: string
          deal_id?: string
          drivers?: Json
          id?: string
          model_version?: string
          organization_id?: string
          predicted_close_date?: string | null
          updated_at?: string
          user_id?: string
          weighted_value?: number
          win_probability?: number
        }
        Relationships: [
          {
            foreignKeyName: "deal_predictions_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: true
            referencedRelation: "deals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deal_predictions_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      deal_stages: {
        Row: {
          color: string
          created_at: string
          id: string
          name: string
          organization_id: string
          position: number
          probability: number
          type: string
          updated_at: string
          user_id: string
        }
        Insert: {
          color?: string
          created_at?: string
          id?: string
          name: string
          organization_id?: string
          position?: number
          probability?: number
          type?: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          color?: string
          created_at?: string
          id?: string
          name?: string
          organization_id?: string
          position?: number
          probability?: number
          type?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      deal_task_calendar_links: {
        Row: {
          created_at: string
          email_account_id: string
          evento_id: string
          id: string
          last_error: string | null
          last_synced_at: string | null
          organization_id: string
          task_id: string
          updated_at: string
          versao_enviada: string | null
          versao_recebida: string | null
        }
        Insert: {
          created_at?: string
          email_account_id: string
          evento_id: string
          id?: string
          last_error?: string | null
          last_synced_at?: string | null
          organization_id: string
          task_id: string
          updated_at?: string
          versao_enviada?: string | null
          versao_recebida?: string | null
        }
        Update: {
          created_at?: string
          email_account_id?: string
          evento_id?: string
          id?: string
          last_error?: string | null
          last_synced_at?: string | null
          organization_id?: string
          task_id?: string
          updated_at?: string
          versao_enviada?: string | null
          versao_recebida?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "deal_task_calendar_links_email_account_id_fkey"
            columns: ["email_account_id"]
            isOneToOne: false
            referencedRelation: "email_accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deal_task_calendar_links_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "deal_tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      deal_tasks: {
        Row: {
          assigned_to: string | null
          completed: boolean
          completed_at: string | null
          created_at: string
          deal_id: string | null
          description: string | null
          due_at: string | null
          id: string
          organization_id: string
          priority: string
          recurrence: string
          remind_at: string | null
          reminded: boolean
          snoozed_until: string | null
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          assigned_to?: string | null
          completed?: boolean
          completed_at?: string | null
          created_at?: string
          deal_id?: string | null
          description?: string | null
          due_at?: string | null
          id?: string
          organization_id?: string
          priority?: string
          recurrence?: string
          remind_at?: string | null
          reminded?: boolean
          snoozed_until?: string | null
          title: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          assigned_to?: string | null
          completed?: boolean
          completed_at?: string | null
          created_at?: string
          deal_id?: string | null
          description?: string | null
          due_at?: string | null
          id?: string
          organization_id?: string
          priority?: string
          recurrence?: string
          remind_at?: string | null
          reminded?: boolean
          snoozed_until?: string | null
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "deal_tasks_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "deals"
            referencedColumns: ["id"]
          },
        ]
      }
      deals: {
        Row: {
          closed_at: string | null
          company_id: string | null
          created_at: string
          currency: string
          deleted_at: string | null
          description: string | null
          expected_close_date: string | null
          hubspot_id: string | null
          id: string
          lost_notes: string | null
          lost_reason_id: string | null
          organization_id: string
          position: number
          priority: string
          stage_id: string
          stakeholder_id: string | null
          tags: string[] | null
          title: string
          updated_at: string
          user_id: string
          value: number | null
          version: number
        }
        Insert: {
          closed_at?: string | null
          company_id?: string | null
          created_at?: string
          currency?: string
          deleted_at?: string | null
          description?: string | null
          expected_close_date?: string | null
          hubspot_id?: string | null
          id?: string
          lost_notes?: string | null
          lost_reason_id?: string | null
          organization_id?: string
          position?: number
          priority?: string
          stage_id: string
          stakeholder_id?: string | null
          tags?: string[] | null
          title: string
          updated_at?: string
          user_id?: string
          value?: number | null
          version?: number
        }
        Update: {
          closed_at?: string | null
          company_id?: string | null
          created_at?: string
          currency?: string
          deleted_at?: string | null
          description?: string | null
          expected_close_date?: string | null
          hubspot_id?: string | null
          id?: string
          lost_notes?: string | null
          lost_reason_id?: string | null
          organization_id?: string
          position?: number
          priority?: string
          stage_id?: string
          stakeholder_id?: string | null
          tags?: string[] | null
          title?: string
          updated_at?: string
          user_id?: string
          value?: number | null
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "deals_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deals_stage_id_fkey"
            columns: ["stage_id"]
            isOneToOne: false
            referencedRelation: "deal_stages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deals_stakeholder_id_fkey"
            columns: ["stakeholder_id"]
            isOneToOne: false
            referencedRelation: "stakeholders"
            referencedColumns: ["id"]
          },
        ]
      }
      dlq_alert_history: {
        Row: {
          admins_notified: number
          consecutive: number
          id: string
          organization_id: string
          pending_critical: number
          pending_items: number
          queue_kind: string
          triggered_at: string
        }
        Insert: {
          admins_notified?: number
          consecutive: number
          id?: string
          organization_id: string
          pending_critical: number
          pending_items: number
          queue_kind?: string
          triggered_at?: string
        }
        Update: {
          admins_notified?: number
          consecutive?: number
          id?: string
          organization_id?: string
          pending_critical?: number
          pending_items?: number
          queue_kind?: string
          triggered_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "dlq_alert_history_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      dlq_alert_settings: {
        Row: {
          consecutive: number
          cooldown_hours: number
          created_at: string
          enabled: boolean
          organization_id: string
          pending_critical: number
          queue_kind: string
          updated_at: string
        }
        Insert: {
          consecutive?: number
          cooldown_hours?: number
          created_at?: string
          enabled?: boolean
          organization_id: string
          pending_critical?: number
          queue_kind?: string
          updated_at?: string
        }
        Update: {
          consecutive?: number
          cooldown_hours?: number
          created_at?: string
          enabled?: boolean
          organization_id?: string
          pending_critical?: number
          queue_kind?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "dlq_alert_settings_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      dlq_health_snapshots: {
        Row: {
          captured_at: string
          id: string
          oldest_pending_age_secs: number
          organization_id: string
          pending_items: number
          queue_kind: string
          replayed_items: number
          total_items: number
        }
        Insert: {
          captured_at?: string
          id?: string
          oldest_pending_age_secs?: number
          organization_id: string
          pending_items?: number
          queue_kind?: string
          replayed_items?: number
          total_items?: number
        }
        Update: {
          captured_at?: string
          id?: string
          oldest_pending_age_secs?: number
          organization_id?: string
          pending_items?: number
          queue_kind?: string
          replayed_items?: number
          total_items?: number
        }
        Relationships: [
          {
            foreignKeyName: "dlq_health_snapshots_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      email_templates: {
        Row: {
          body: string | null
          category: string
          created_at: string
          deleted_at: string | null
          description: string | null
          id: string
          last_used_at: string | null
          name: string
          organization_id: string
          sequence: Json | null
          subject: string | null
          tags: string[]
          updated_at: string
          usage_count: number
          user_id: string
          variables: string[]
          version: number
        }
        Insert: {
          body?: string | null
          category?: string
          created_at?: string
          deleted_at?: string | null
          description?: string | null
          id?: string
          last_used_at?: string | null
          name: string
          organization_id?: string
          sequence?: Json | null
          subject?: string | null
          tags?: string[]
          updated_at?: string
          usage_count?: number
          user_id?: string
          variables?: string[]
          version?: number
        }
        Update: {
          body?: string | null
          category?: string
          created_at?: string
          deleted_at?: string | null
          description?: string | null
          id?: string
          last_used_at?: string | null
          name?: string
          organization_id?: string
          sequence?: Json | null
          subject?: string | null
          tags?: string[]
          updated_at?: string
          usage_count?: number
          user_id?: string
          variables?: string[]
          version?: number
        }
        Relationships: []
      }
      email_accounts: {
        Row: {
          access_token: string | null
          active: boolean
          created_at: string
          deleted_at: string | null
          delta_link: string | null
          display_name: string | null
          email: string
          expires_at: string | null
          history_id: string | null
          id: string
          last_error: string | null
          last_polled_at: string | null
          organization_id: string
          provider: string
          reconnect_attempts: number
          reconnect_base_delay_seconds: number
          reconnect_last_error: string | null
          reconnect_max_attempts: number
          reconnect_next_at: string | null
          reconnect_required: boolean
          refresh_token: string | null
          scope: string | null
          scope_type: string
          updated_at: string
          user_id: string
        }
        Insert: {
          access_token?: string | null
          active?: boolean
          created_at?: string
          deleted_at?: string | null
          delta_link?: string | null
          display_name?: string | null
          email: string
          expires_at?: string | null
          history_id?: string | null
          id?: string
          last_error?: string | null
          last_polled_at?: string | null
          organization_id?: string
          provider: string
          reconnect_attempts?: number
          reconnect_base_delay_seconds?: number
          reconnect_last_error?: string | null
          reconnect_max_attempts?: number
          reconnect_next_at?: string | null
          reconnect_required?: boolean
          refresh_token?: string | null
          scope?: string | null
          scope_type?: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          access_token?: string | null
          active?: boolean
          created_at?: string
          deleted_at?: string | null
          delta_link?: string | null
          display_name?: string | null
          email?: string
          expires_at?: string | null
          history_id?: string | null
          id?: string
          last_error?: string | null
          last_polled_at?: string | null
          organization_id?: string
          provider?: string
          reconnect_attempts?: number
          reconnect_base_delay_seconds?: number
          reconnect_last_error?: string | null
          reconnect_max_attempts?: number
          reconnect_next_at?: string | null
          reconnect_required?: boolean
          refresh_token?: string | null
          scope?: string | null
          scope_type?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      email_suppressions: {
        Row: {
          created_at: string
          deleted_at: string | null
          email: string
          id: string
          notes: string | null
          organization_id: string
          reason: string
          source_campaign_id: string | null
          source_recipient_id: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          deleted_at?: string | null
          email: string
          id?: string
          notes?: string | null
          organization_id: string
          reason: string
          source_campaign_id?: string | null
          source_recipient_id?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          deleted_at?: string | null
          email?: string
          id?: string
          notes?: string | null
          organization_id?: string
          reason?: string
          source_campaign_id?: string | null
          source_recipient_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "email_suppressions_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "email_suppressions_source_campaign_id_fkey"
            columns: ["source_campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      email_sync_log: {
        Row: {
          attempt: number | null
          created_at: string
          duration_ms: number | null
          email_account_id: string
          error_message: string | null
          fatal: boolean | null
          id: string
          inserted: number | null
          max_attempts: number | null
          next_retry_at: string | null
          organization_id: string
          provider: string
          reconnect_required: boolean
          scanned: number | null
          scope_type: string
          skipped_reason: string | null
          status: string
        }
        Insert: {
          attempt?: number | null
          created_at?: string
          duration_ms?: number | null
          email_account_id: string
          error_message?: string | null
          fatal?: boolean | null
          id?: string
          inserted?: number | null
          max_attempts?: number | null
          next_retry_at?: string | null
          organization_id: string
          provider: string
          reconnect_required?: boolean
          scanned?: number | null
          scope_type: string
          skipped_reason?: string | null
          status: string
        }
        Update: {
          attempt?: number | null
          created_at?: string
          duration_ms?: number | null
          email_account_id?: string
          error_message?: string | null
          fatal?: boolean | null
          id?: string
          inserted?: number | null
          max_attempts?: number | null
          next_retry_at?: string | null
          organization_id?: string
          provider?: string
          reconnect_required?: boolean
          scanned?: number | null
          scope_type?: string
          skipped_reason?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "email_sync_log_email_account_id_fkey"
            columns: ["email_account_id"]
            isOneToOne: false
            referencedRelation: "email_accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      enrichment_provider_pricing: {
        Row: {
          capability: string
          created_at: string
          notes: string | null
          organization_id: string
          provider: string
          unit_cost_usd: number
          updated_at: string
        }
        Insert: {
          capability: string
          created_at?: string
          notes?: string | null
          organization_id?: string
          provider: string
          unit_cost_usd?: number
          updated_at?: string
        }
        Update: {
          capability?: string
          created_at?: string
          notes?: string | null
          organization_id?: string
          provider?: string
          unit_cost_usd?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "enrichment_provider_pricing_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      enrichment_provider_runs: {
        Row: {
          attempt_id: string
          attempt_order: number
          capability: string
          contact_id: string | null
          cost_actual: number | null
          cost_estimated: number
          created_at: string
          error_message: string | null
          fields_found: string[]
          http_status: number | null
          id: string
          latency_ms: number | null
          organization_id: string
          provider: string
          status: string
        }
        Insert: {
          attempt_id?: string
          attempt_order?: number
          capability: string
          contact_id?: string | null
          cost_actual?: number | null
          cost_estimated?: number
          created_at?: string
          error_message?: string | null
          fields_found?: string[]
          http_status?: number | null
          id?: string
          latency_ms?: number | null
          organization_id: string
          provider: string
          status: string
        }
        Update: {
          attempt_id?: string
          attempt_order?: number
          capability?: string
          contact_id?: string | null
          cost_actual?: number | null
          cost_estimated?: number
          created_at?: string
          error_message?: string | null
          fields_found?: string[]
          http_status?: number | null
          id?: string
          latency_ms?: number | null
          organization_id?: string
          provider?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "enrichment_provider_runs_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      feature_flags: {
        Row: {
          config: Json | null
          created_at: string
          description: string | null
          flag_key: string | null
          id: string
          is_enabled: boolean | null
          organization_id: string | null
          updated_at: string
        }
        Insert: {
          config?: Json | null
          created_at?: string
          description?: string | null
          flag_key?: string | null
          id?: string
          is_enabled?: boolean | null
          organization_id?: string | null
          updated_at?: string
        }
        Update: {
          config?: Json | null
          created_at?: string
          description?: string | null
          flag_key?: string | null
          id?: string
          is_enabled?: boolean | null
          organization_id?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      health_checks: {
        Row: {
          id: string
          last_check: string
          latency_ms: number | null
          metadata: Json | null
          service_name: string
          status: string
        }
        Insert: {
          id?: string
          last_check?: string
          latency_ms?: number | null
          metadata?: Json | null
          service_name: string
          status: string
        }
        Update: {
          id?: string
          last_check?: string
          latency_ms?: number | null
          metadata?: Json | null
          service_name?: string
          status?: string
        }
        Relationships: []
      }
      incidents: {
        Row: {
          body: string | null
          components: string[]
          created_at: string
          deleted_at: string | null
          id: string
          impact: string
          is_public: boolean
          organization_id: string
          postmortem: string | null
          resolved_at: string | null
          started_at: string
          status: string
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          body?: string | null
          components?: string[]
          created_at?: string
          deleted_at?: string | null
          id?: string
          impact?: string
          is_public?: boolean
          organization_id?: string
          postmortem?: string | null
          resolved_at?: string | null
          started_at?: string
          status?: string
          title: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          body?: string | null
          components?: string[]
          created_at?: string
          deleted_at?: string | null
          id?: string
          impact?: string
          is_public?: boolean
          organization_id?: string
          postmortem?: string | null
          resolved_at?: string | null
          started_at?: string
          status?: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      idempotency_keys: {
        Row: {
          created_at: string
          id: string
          key: string
          response_body: Json
          status_code: number
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          key: string
          response_body: Json
          status_code: number
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          key?: string
          response_body?: Json
          status_code?: number
          user_id?: string
        }
        Relationships: []
      }
      instagram_scrape_dead_letter: {
        Row: {
          attempts: number
          created_at: string
          error_class: string | null
          first_seen_at: string
          id: string
          last_error: string | null
          last_seen_at: string
          organization_id: string
          params: Json
          queue_id: string
          target_type: string
          target_value: string
        }
        Insert: {
          attempts: number
          created_at?: string
          error_class?: string | null
          first_seen_at?: string
          id?: string
          last_error?: string | null
          last_seen_at?: string
          organization_id: string
          params?: Json
          queue_id: string
          target_type: string
          target_value: string
        }
        Update: {
          attempts?: number
          created_at?: string
          error_class?: string | null
          first_seen_at?: string
          id?: string
          last_error?: string | null
          last_seen_at?: string
          organization_id?: string
          params?: Json
          queue_id?: string
          target_type?: string
          target_value?: string
        }
        Relationships: [
          {
            foreignKeyName: "instagram_scrape_dead_letter_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      instagram_scrape_queue: {
        Row: {
          attempt: number
          config_hash: string
          correlation_id: string | null
          created_at: string
          created_by: string | null
          id: string
          last_error: string | null
          locked_at: string | null
          locked_by: string | null
          max_attempts: number
          next_run_at: string
          organization_id: string
          params: Json
          priority: number
          sla_seconds: number | null
          status: string
          target_type: string
          target_value: string
          trace_id: string
          updated_at: string
        }
        Insert: {
          attempt?: number
          config_hash: string
          correlation_id?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          last_error?: string | null
          locked_at?: string | null
          locked_by?: string | null
          max_attempts?: number
          next_run_at?: string
          organization_id: string
          params?: Json
          priority?: number
          sla_seconds?: number | null
          status?: string
          target_type: string
          target_value: string
          trace_id?: string
          updated_at?: string
        }
        Update: {
          attempt?: number
          config_hash?: string
          correlation_id?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          last_error?: string | null
          locked_at?: string | null
          locked_by?: string | null
          max_attempts?: number
          next_run_at?: string
          organization_id?: string
          params?: Json
          priority?: number
          sla_seconds?: number | null
          status?: string
          target_type?: string
          target_value?: string
          trace_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "instagram_scrape_queue_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      instagram_scrape_results: {
        Row: {
          created_at: string
          fetched_at: string
          id: string
          item_type: string
          normalized: Json
          organization_id: string
          queue_id: string
          raw: Json | null
          target_type: string
          target_value: string
        }
        Insert: {
          created_at?: string
          fetched_at?: string
          id?: string
          item_type: string
          normalized: Json
          organization_id: string
          queue_id: string
          raw?: Json | null
          target_type: string
          target_value: string
        }
        Update: {
          created_at?: string
          fetched_at?: string
          id?: string
          item_type?: string
          normalized?: Json
          organization_id?: string
          queue_id?: string
          raw?: Json | null
          target_type?: string
          target_value?: string
        }
        Relationships: [
          {
            foreignKeyName: "instagram_scrape_results_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "instagram_scrape_results_queue_id_fkey"
            columns: ["queue_id"]
            isOneToOne: false
            referencedRelation: "instagram_scrape_queue"
            referencedColumns: ["id"]
          },
        ]
      }
      intent_signals: {
        Row: {
          company_id: string | null
          company_name: string
          created_at: string
          details: string | null
          id: string
          metadata: Json | null
          organization_id: string
          signal: string
          strength: string
          type: string
          user_id: string
        }
        Insert: {
          company_id?: string | null
          company_name: string
          created_at?: string
          details?: string | null
          id?: string
          metadata?: Json | null
          organization_id?: string
          signal: string
          strength?: string
          type?: string
          user_id?: string
        }
        Update: {
          company_id?: string | null
          company_name?: string
          created_at?: string
          details?: string | null
          id?: string
          metadata?: Json | null
          organization_id?: string
          signal?: string
          strength?: string
          type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "intent_signals_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      ip_allowlist: {
        Row: {
          cidr: string
          created_at: string
          created_by: string | null
          id: string
          label: string | null
          organization_id: string
          updated_at: string
        }
        Insert: {
          cidr: string
          created_at?: string
          created_by?: string | null
          id?: string
          label?: string | null
          organization_id?: string
          updated_at?: string
        }
        Update: {
          cidr?: string
          created_at?: string
          created_by?: string | null
          id?: string
          label?: string | null
          organization_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ip_allowlist_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      ipc_config: {
        Row: {
          created_at: string
          criteria: Json
          id: string
          is_active: boolean | null
          name: string
          organization_id: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          criteria?: Json
          id?: string
          is_active?: boolean | null
          name?: string
          organization_id?: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          created_at?: string
          criteria?: Json
          id?: string
          is_active?: boolean | null
          name?: string
          organization_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      job_exports: {
        Row: {
          arquivado_em: string | null
          arquivo_bytes: number | null
          arquivo_objeto: string | null
          created_at: string | null
          file_url: string | null
          format: string
          id: string
          job_id: string
          organization_id: string
          status: string | null
          user_id: string
        }
        Insert: {
          arquivado_em?: string | null
          arquivo_bytes?: number | null
          arquivo_objeto?: string | null
          created_at?: string | null
          file_url?: string | null
          format: string
          id?: string
          job_id: string
          organization_id: string
          status?: string | null
          user_id: string
        }
        Update: {
          arquivado_em?: string | null
          arquivo_bytes?: number | null
          arquivo_objeto?: string | null
          created_at?: string | null
          file_url?: string | null
          format?: string
          id?: string
          job_id?: string
          organization_id?: string
          status?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "job_exports_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "scrape_jobs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "job_exports_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      lead_score_models: {
        Row: {
          acuracia: number | null
          amostra_n: number
          ativo: boolean
          criado_por: string | null
          escala: Json
          id: string
          limiar: number
          negativos: number
          organization_id: string
          pesos: Json
          positivos: number
          treinado_em: string
          versao: string
        }
        Insert: {
          acuracia?: number | null
          amostra_n?: number
          ativo?: boolean
          criado_por?: string | null
          escala?: Json
          id?: string
          limiar?: number
          negativos?: number
          organization_id: string
          pesos?: Json
          positivos?: number
          treinado_em?: string
          versao: string
        }
        Update: {
          acuracia?: number | null
          amostra_n?: number
          ativo?: boolean
          criado_por?: string | null
          escala?: Json
          id?: string
          limiar?: number
          negativos?: number
          organization_id?: string
          pesos?: Json
          positivos?: number
          treinado_em?: string
          versao?: string
        }
        Relationships: [
          {
            foreignKeyName: "lead_score_models_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      lead_scores: {
        Row: {
          computed_at: string
          created_at: string
          id: string
          model_version: string
          organization_id: string
          score: number
          signals: Json
          stakeholder_id: string
          tier: string
          updated_at: string
          user_id: string
        }
        Insert: {
          computed_at?: string
          created_at?: string
          id?: string
          model_version?: string
          organization_id: string
          score?: number
          signals?: Json
          stakeholder_id: string
          tier?: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          computed_at?: string
          created_at?: string
          id?: string
          model_version?: string
          organization_id?: string
          score?: number
          signals?: Json
          stakeholder_id?: string
          tier?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "lead_scores_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lead_scores_stakeholder_id_fkey"
            columns: ["stakeholder_id"]
            isOneToOne: true
            referencedRelation: "stakeholders"
            referencedColumns: ["id"]
          },
        ]
      }
      login_attempts: {
        Row: {
          created_at: string
          email: string
          id: string
          ip: string | null
          metodo: string
          repeticoes: number
          resultado: string
          session_id: string | null
          ultima_em: string
          user_agent: string | null
          user_id: string | null
        }
        Insert: {
          created_at?: string
          email: string
          id?: string
          ip?: string | null
          metodo?: string
          repeticoes?: number
          resultado?: string
          session_id?: string | null
          ultima_em?: string
          user_agent?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          ip?: string | null
          metodo?: string
          repeticoes?: number
          resultado?: string
          session_id?: string | null
          ultima_em?: string
          user_agent?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      lusha_contacts: {
        Row: {
          bitrix_card_id: string | null
          bitrix_contact_id: string | null
          bitrix_stage_id: string | null
          bitrix_synced_at: string | null
          card_stage: string | null
          company_email_domain: string | null
          company_id: string | null
          company_linkedin_followers: number | null
          company_linkedin_url: string | null
          company_locations: Json | null
          company_type: string | null
          confidence_score: number | null
          contact_source: string
          created_at: string
          crm_card_id: string | null
          crm_contact_id: string | null
          data_freshness_ttl: number
          dedup_hash: string | null
          department_en: string | null
          department_pt: string | null
          email: string | null
          email_source: string | null
          email_validated_at: string | null
          email_validation_status: string | null
          enrichment_attempts: number
          enrichment_status: string
          first_name: string | null
          full_name: string
          has_email: boolean | null
          has_phone: boolean | null
          id: string
          is_duplicate: boolean
          job_title: string | null
          last_enriched_at: string | null
          last_error: string | null
          last_recheck_at: string | null
          linkedin_awards: string[] | null
          linkedin_certifications: string[] | null
          linkedin_connections_count: number | null
          linkedin_courses: string[] | null
          linkedin_followers_count: number | null
          linkedin_public_id: string | null
          linkedin_skills: string[] | null
          linkedin_url: string | null
          lusha_company_lid: string | null
          lusha_company_name: string
          lusha_popularity_tier: string | null
          n8n_execution_id: string | null
          n8n_workflow_id: string | null
          organization_id: string
          phone_formatted: string | null
          phone_raw: string | null
          phone_source: string | null
          raw_leadcontact_email: Json
          raw_leadcontact_phone: Json
          raw_lusha_payload: Json
          seniority: string | null
          session_id: string | null
          stakeholder_id: string | null
          updated_at: string
          user_id: string
          x_url: string | null
        }
        Insert: {
          bitrix_card_id?: string | null
          bitrix_contact_id?: string | null
          bitrix_stage_id?: string | null
          bitrix_synced_at?: string | null
          card_stage?: string | null
          company_email_domain?: string | null
          company_id?: string | null
          company_linkedin_followers?: number | null
          company_linkedin_url?: string | null
          company_locations?: Json | null
          company_type?: string | null
          confidence_score?: number | null
          contact_source?: string
          created_at?: string
          crm_card_id?: string | null
          crm_contact_id?: string | null
          data_freshness_ttl?: number
          dedup_hash?: string | null
          department_en?: string | null
          department_pt?: string | null
          email?: string | null
          email_source?: string | null
          email_validated_at?: string | null
          email_validation_status?: string | null
          enrichment_attempts?: number
          enrichment_status?: string
          first_name?: string | null
          full_name: string
          has_email?: boolean | null
          has_phone?: boolean | null
          id?: string
          is_duplicate?: boolean
          job_title?: string | null
          last_enriched_at?: string | null
          last_error?: string | null
          last_recheck_at?: string | null
          linkedin_awards?: string[] | null
          linkedin_certifications?: string[] | null
          linkedin_connections_count?: number | null
          linkedin_courses?: string[] | null
          linkedin_followers_count?: number | null
          linkedin_public_id?: string | null
          linkedin_skills?: string[] | null
          linkedin_url?: string | null
          lusha_company_lid?: string | null
          lusha_company_name: string
          lusha_popularity_tier?: string | null
          n8n_execution_id?: string | null
          n8n_workflow_id?: string | null
          organization_id?: string
          phone_formatted?: string | null
          phone_raw?: string | null
          phone_source?: string | null
          raw_leadcontact_email?: Json
          raw_leadcontact_phone?: Json
          raw_lusha_payload?: Json
          seniority?: string | null
          session_id?: string | null
          stakeholder_id?: string | null
          updated_at?: string
          user_id?: string
          x_url?: string | null
        }
        Update: {
          bitrix_card_id?: string | null
          bitrix_contact_id?: string | null
          bitrix_stage_id?: string | null
          bitrix_synced_at?: string | null
          card_stage?: string | null
          company_email_domain?: string | null
          company_id?: string | null
          company_linkedin_followers?: number | null
          company_linkedin_url?: string | null
          company_locations?: Json | null
          company_type?: string | null
          confidence_score?: number | null
          contact_source?: string
          created_at?: string
          crm_card_id?: string | null
          crm_contact_id?: string | null
          data_freshness_ttl?: number
          dedup_hash?: string | null
          department_en?: string | null
          department_pt?: string | null
          email?: string | null
          email_source?: string | null
          email_validated_at?: string | null
          email_validation_status?: string | null
          enrichment_attempts?: number
          enrichment_status?: string
          first_name?: string | null
          full_name?: string
          has_email?: boolean | null
          has_phone?: boolean | null
          id?: string
          is_duplicate?: boolean
          job_title?: string | null
          last_enriched_at?: string | null
          last_error?: string | null
          last_recheck_at?: string | null
          linkedin_awards?: string[] | null
          linkedin_certifications?: string[] | null
          linkedin_connections_count?: number | null
          linkedin_courses?: string[] | null
          linkedin_followers_count?: number | null
          linkedin_public_id?: string | null
          linkedin_skills?: string[] | null
          linkedin_url?: string | null
          lusha_company_lid?: string | null
          lusha_company_name?: string
          lusha_popularity_tier?: string | null
          n8n_execution_id?: string | null
          n8n_workflow_id?: string | null
          organization_id?: string
          phone_formatted?: string | null
          phone_raw?: string | null
          phone_source?: string | null
          raw_leadcontact_email?: Json
          raw_leadcontact_phone?: Json
          raw_lusha_payload?: Json
          seniority?: string | null
          session_id?: string | null
          stakeholder_id?: string | null
          updated_at?: string
          user_id?: string
          x_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "lusha_contacts_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lusha_contacts_crm_card_id_fkey"
            columns: ["crm_card_id"]
            isOneToOne: false
            referencedRelation: "deals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lusha_contacts_crm_contact_id_fkey"
            columns: ["crm_contact_id"]
            isOneToOne: false
            referencedRelation: "stakeholders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lusha_contacts_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "lusha_search_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lusha_contacts_stakeholder_id_fkey"
            columns: ["stakeholder_id"]
            isOneToOne: false
            referencedRelation: "stakeholders"
            referencedColumns: ["id"]
          },
        ]
      }
      lusha_credit_usage_log: {
        Row: {
          api_version: string | null
          bitrix_card_id: string | null
          company_name: string | null
          created_at: string
          credits_charged: number
          domain: string | null
          endpoint: string
          error_code: string | null
          id: string
          operation: string
          organization_id: string
          records_returned: number
          request_id: string | null
          session_id: string | null
          success: boolean
          user_id: string | null
        }
        Insert: {
          api_version?: string | null
          bitrix_card_id?: string | null
          company_name?: string | null
          created_at?: string
          credits_charged?: number
          domain?: string | null
          endpoint: string
          error_code?: string | null
          id?: string
          operation: string
          organization_id: string
          records_returned?: number
          request_id?: string | null
          session_id?: string | null
          success?: boolean
          user_id?: string | null
        }
        Update: {
          api_version?: string | null
          bitrix_card_id?: string | null
          company_name?: string | null
          created_at?: string
          credits_charged?: number
          domain?: string | null
          endpoint?: string
          error_code?: string | null
          id?: string
          operation?: string
          organization_id?: string
          records_returned?: number
          request_id?: string | null
          session_id?: string | null
          success?: boolean
          user_id?: string | null
        }
        Relationships: []
      }
      lusha_dm_search_history: {
        Row: {
          created_at: string
          decision_makers_count: number
          domain: string
          duration_ms: number | null
          error_message: string | null
          id: string
          linkedin_url: string | null
          metadata: Json
          organization_id: string | null
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          decision_makers_count?: number
          domain: string
          duration_ms?: number | null
          error_message?: string | null
          id?: string
          linkedin_url?: string | null
          metadata?: Json
          organization_id?: string | null
          status: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          decision_makers_count?: number
          domain?: string
          duration_ms?: number | null
          error_message?: string | null
          id?: string
          linkedin_url?: string | null
          metadata?: Json
          organization_id?: string | null
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      lusha_search_sessions: {
        Row: {
          bitrix_card_id: string | null
          bitrix_company_id: string | null
          bitrix_user_id: string | null
          company_id: string | null
          company_name: string
          completed_at: string | null
          created_at: string
          departments_mapped: string[]
          departments_not_found: string[]
          departments_requested: string[]
          domain_searched: string | null
          enrichment_rate: number | null
          error_message: string | null
          id: string
          idempotency_key: string | null
          lusha_company_lid: string | null
          organization_id: string
          progress_pct: number
          search_type: string
          started_at: string
          status: string
          total_duplicates: number
          total_empty: number
          total_enriched: number
          total_errors: number
          total_found: number
          total_inserted_bitrix: number
          updated_at: string
          user_id: string
        }
        Insert: {
          bitrix_card_id?: string | null
          bitrix_company_id?: string | null
          bitrix_user_id?: string | null
          company_id?: string | null
          company_name: string
          completed_at?: string | null
          created_at?: string
          departments_mapped?: string[]
          departments_not_found?: string[]
          departments_requested?: string[]
          domain_searched?: string | null
          enrichment_rate?: number | null
          error_message?: string | null
          id?: string
          idempotency_key?: string | null
          lusha_company_lid?: string | null
          organization_id?: string
          progress_pct?: number
          search_type?: string
          started_at?: string
          status?: string
          total_duplicates?: number
          total_empty?: number
          total_enriched?: number
          total_errors?: number
          total_found?: number
          total_inserted_bitrix?: number
          updated_at?: string
          user_id?: string
        }
        Update: {
          bitrix_card_id?: string | null
          bitrix_company_id?: string | null
          bitrix_user_id?: string | null
          company_id?: string | null
          company_name?: string
          completed_at?: string | null
          created_at?: string
          departments_mapped?: string[]
          departments_not_found?: string[]
          departments_requested?: string[]
          domain_searched?: string | null
          enrichment_rate?: number | null
          error_message?: string | null
          id?: string
          idempotency_key?: string | null
          lusha_company_lid?: string | null
          organization_id?: string
          progress_pct?: number
          search_type?: string
          started_at?: string
          status?: string
          total_duplicates?: number
          total_empty?: number
          total_enriched?: number
          total_errors?: number
          total_found?: number
          total_inserted_bitrix?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "lusha_search_sessions_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      message_channels: {
        Row: {
          account_ref: string
          channel: string
          created_at: string
          created_by: string | null
          deleted_at: string | null
          from_number: string | null
          id: string
          is_active: boolean
          name: string
          organization_id: string
          secret_ciphertext: string
          secret_hint: string | null
          updated_at: string
        }
        Insert: {
          account_ref: string
          channel: string
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          from_number?: string | null
          id?: string
          is_active?: boolean
          name: string
          organization_id: string
          secret_ciphertext: string
          secret_hint?: string | null
          updated_at?: string
        }
        Update: {
          account_ref?: string
          channel?: string
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          from_number?: string | null
          id?: string
          is_active?: boolean
          name?: string
          organization_id?: string
          secret_ciphertext?: string
          secret_hint?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "message_channels_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      message_logs: {
        Row: {
          body: string
          channel: string
          channel_id: string | null
          created_at: string
          dedupe_key: string | null
          error_message: string | null
          id: string
          organization_id: string
          provider: string | null
          provider_message_id: string | null
          sent_at: string | null
          status: string
          to_number: string
          user_id: string | null
        }
        Insert: {
          body: string
          channel: string
          channel_id?: string | null
          created_at?: string
          dedupe_key?: string | null
          error_message?: string | null
          id?: string
          organization_id: string
          provider?: string | null
          provider_message_id?: string | null
          sent_at?: string | null
          status?: string
          to_number: string
          user_id?: string | null
        }
        Update: {
          body?: string
          channel?: string
          channel_id?: string | null
          created_at?: string
          dedupe_key?: string | null
          error_message?: string | null
          id?: string
          organization_id?: string
          provider?: string | null
          provider_message_id?: string | null
          sent_at?: string | null
          status?: string
          to_number?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "message_logs_channel_id_fkey"
            columns: ["channel_id"]
            isOneToOne: false
            referencedRelation: "message_channels"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "message_logs_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      next_best_actions: {
        Row: {
          action_type: string
          channel: string
          created_at: string
          days_since_contact: number | null
          deal_id: string
          dismissed_at: string | null
          id: string
          organization_id: string
          priority: number
          reason: string
          stakeholder_id: string | null
          suggested_at: string
          updated_at: string
          win_probability: number | null
        }
        Insert: {
          action_type: string
          channel: string
          created_at?: string
          days_since_contact?: number | null
          deal_id: string
          dismissed_at?: string | null
          id?: string
          organization_id: string
          priority?: number
          reason: string
          stakeholder_id?: string | null
          suggested_at?: string
          updated_at?: string
          win_probability?: number | null
        }
        Update: {
          action_type?: string
          channel?: string
          created_at?: string
          days_since_contact?: number | null
          deal_id?: string
          dismissed_at?: string | null
          id?: string
          organization_id?: string
          priority?: number
          reason?: string
          stakeholder_id?: string | null
          suggested_at?: string
          updated_at?: string
          win_probability?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "next_best_actions_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: true
            referencedRelation: "deals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "next_best_actions_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "next_best_actions_stakeholder_id_fkey"
            columns: ["stakeholder_id"]
            isOneToOne: false
            referencedRelation: "stakeholders"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          created_at: string
          id: string
          message: string
          metadata: Json | null
          organization_id: string
          read: boolean
          title: string
          type: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          message: string
          metadata?: Json | null
          organization_id?: string
          read?: boolean
          title: string
          type?: string
          user_id?: string
        }
        Update: {
          created_at?: string
          id?: string
          message?: string
          metadata?: Json | null
          organization_id?: string
          read?: boolean
          title?: string
          type?: string
          user_id?: string
        }
        Relationships: []
      }
      oauth_sandbox_snapshots: {
        Row: {
          auth_url_preview: string | null
          client_id_configured: boolean
          client_secret_configured: boolean
          created_at: string
          id: string
          label: string
          notes: string | null
          organization_id: string
          provider: string
          redirect_uri: string
          redirect_uri_normalized: string
          scope_type: string
          scopes: string[]
          user_id: string
          warnings: string[]
        }
        Insert: {
          auth_url_preview?: string | null
          client_id_configured: boolean
          client_secret_configured: boolean
          created_at?: string
          id?: string
          label: string
          notes?: string | null
          organization_id?: string
          provider: string
          redirect_uri: string
          redirect_uri_normalized: string
          scope_type: string
          scopes?: string[]
          user_id?: string
          warnings?: string[]
        }
        Update: {
          auth_url_preview?: string | null
          client_id_configured?: boolean
          client_secret_configured?: boolean
          created_at?: string
          id?: string
          label?: string
          notes?: string | null
          organization_id?: string
          provider?: string
          redirect_uri?: string
          redirect_uri_normalized?: string
          scope_type?: string
          scopes?: string[]
          user_id?: string
          warnings?: string[]
        }
        Relationships: []
      }
      oracle_rate_limits: {
        Row: {
          action: string
          count: number
          created_at: string
          id: string
          organization_id: string
          updated_at: string
          window_start: string
        }
        Insert: {
          action?: string
          count?: number
          created_at?: string
          id?: string
          organization_id: string
          updated_at?: string
          window_start?: string
        }
        Update: {
          action?: string
          count?: number
          created_at?: string
          id?: string
          organization_id?: string
          updated_at?: string
          window_start?: string
        }
        Relationships: []
      }
      org_proxies: {
        Row: {
          created_at: string
          id: string
          is_active: boolean
          label: string
          last_used_at: string | null
          organization_id: string
          proxy_type: string
          updated_at: string
          url: string
          usage_count: number
        }
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean
          label: string
          last_used_at?: string | null
          organization_id: string
          proxy_type?: string
          updated_at?: string
          url: string
          usage_count?: number
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean
          label?: string
          last_used_at?: string | null
          organization_id?: string
          proxy_type?: string
          updated_at?: string
          url?: string
          usage_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "org_proxies_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      org_retry_policies: {
        Row: {
          organization_id: string
          policy: Json
          source_advisory_id: string | null
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          organization_id: string
          policy: Json
          source_advisory_id?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          organization_id?: string
          policy?: Json
          source_advisory_id?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "org_retry_policies_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: true
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "org_retry_policies_source_advisory_id_fkey"
            columns: ["source_advisory_id"]
            isOneToOne: false
            referencedRelation: "retry_policy_advisories"
            referencedColumns: ["id"]
          },
        ]
      }
      org_scrape_rate_limits: {
        Row: {
          created_at: string
          max_concurrent: number
          max_per_hour: number
          notes: string | null
          organization_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          max_concurrent?: number
          max_per_hour?: number
          notes?: string | null
          organization_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          max_concurrent?: number
          max_per_hour?: number
          notes?: string | null
          organization_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "org_scrape_rate_limits_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: true
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      org_violation_alert_settings: {
        Row: {
          cooldown_minutes: number
          enabled: boolean
          organization_id: string
          threshold: number
          updated_at: string
          updated_by: string | null
          window_minutes: number
        }
        Insert: {
          cooldown_minutes?: number
          enabled?: boolean
          organization_id: string
          threshold?: number
          updated_at?: string
          updated_by?: string | null
          window_minutes?: number
        }
        Update: {
          cooldown_minutes?: number
          enabled?: boolean
          organization_id?: string
          threshold?: number
          updated_at?: string
          updated_by?: string | null
          window_minutes?: number
        }
        Relationships: [
          {
            foreignKeyName: "org_violation_alert_settings_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: true
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      org_violation_alerts: {
        Row: {
          distinct_actors: number
          distinct_correlations: number
          id: string
          notes: string | null
          organization_id: string
          threshold: number
          top_tables: Json
          triggered_at: string
          violation_count: number
          webhook_dispatch: Json
          window_minutes: number
        }
        Insert: {
          distinct_actors?: number
          distinct_correlations?: number
          id?: string
          notes?: string | null
          organization_id: string
          threshold: number
          top_tables?: Json
          triggered_at?: string
          violation_count: number
          webhook_dispatch?: Json
          window_minutes: number
        }
        Update: {
          distinct_actors?: number
          distinct_correlations?: number
          id?: string
          notes?: string | null
          organization_id?: string
          threshold?: number
          top_tables?: Json
          triggered_at?: string
          violation_count?: number
          webhook_dispatch?: Json
          window_minutes?: number
        }
        Relationships: [
          {
            foreignKeyName: "org_violation_alerts_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organization_invites: {
        Row: {
          accepted_at: string | null
          accepted_by: string | null
          created_at: string
          created_by: string
          email: string | null
          expires_at: string
          id: string
          organization_id: string
          revoked: boolean
          role: Database["public"]["Enums"]["app_role"]
          token: string
        }
        Insert: {
          accepted_at?: string | null
          accepted_by?: string | null
          created_at?: string
          created_by: string
          email?: string | null
          expires_at?: string
          id?: string
          organization_id: string
          revoked?: boolean
          role?: Database["public"]["Enums"]["app_role"]
          token?: string
        }
        Update: {
          accepted_at?: string | null
          accepted_by?: string | null
          created_at?: string
          created_by?: string
          email?: string | null
          expires_at?: string
          id?: string
          organization_id?: string
          revoked?: boolean
          role?: Database["public"]["Enums"]["app_role"]
          token?: string
        }
        Relationships: [
          {
            foreignKeyName: "organization_invites_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organization_members: {
        Row: {
          created_at: string
          deleted_at: string | null
          id: string
          last_known_ip: string | null
          organization_id: string
          role: Database["public"]["Enums"]["app_role"]
          scim_active: boolean
          scim_external_id: string | null
          user_id: string
        }
        Insert: {
          created_at?: string
          deleted_at?: string | null
          id?: string
          last_known_ip?: string | null
          organization_id: string
          role?: Database["public"]["Enums"]["app_role"]
          scim_active?: boolean
          scim_external_id?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          deleted_at?: string | null
          id?: string
          last_known_ip?: string | null
          organization_id?: string
          role?: Database["public"]["Enums"]["app_role"]
          scim_active?: boolean
          scim_external_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "organization_members_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organizations: {
        Row: {
          api_rate_limit_override: number | null
          cnpj_auto_enrich_enabled: boolean
          created_at: string
          id: string
          ip_allowlist_enabled: boolean
          last_known_ip: string | null
          mfa_required: boolean
          name: string
          owner_id: string
          plan_id: string | null
          scim_token_hash: string | null
          slug: string
          updated_at: string
        }
        Insert: {
          api_rate_limit_override?: number | null
          cnpj_auto_enrich_enabled?: boolean
          created_at?: string
          id?: string
          ip_allowlist_enabled?: boolean
          last_known_ip?: string | null
          mfa_required?: boolean
          name: string
          owner_id: string
          plan_id?: string | null
          scim_token_hash?: string | null
          slug: string
          updated_at?: string
        }
        Update: {
          api_rate_limit_override?: number | null
          cnpj_auto_enrich_enabled?: boolean
          created_at?: string
          id?: string
          ip_allowlist_enabled?: boolean
          last_known_ip?: string | null
          mfa_required?: boolean
          name?: string
          owner_id?: string
          plan_id?: string | null
          scim_token_hash?: string | null
          slug?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "organizations_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "plans"
            referencedColumns: ["id"]
          },
        ]
      }
      organizations_deleted_audit: {
        Row: {
          audit_logs: Json
          created_at: string
          deleted_by: string | null
          id: string
          organization_id: string
          organization_name: string
          organization_slug: string | null
          owner_id: string | null
          total_audit_logs: number
        }
        Insert: {
          audit_logs?: Json
          created_at?: string
          deleted_by?: string | null
          id?: string
          organization_id: string
          organization_name: string
          organization_slug?: string | null
          owner_id?: string | null
          total_audit_logs?: number
        }
        Update: {
          audit_logs?: Json
          created_at?: string
          deleted_by?: string | null
          id?: string
          organization_id?: string
          organization_name?: string
          organization_slug?: string | null
          owner_id?: string | null
          total_audit_logs?: number
        }
        Relationships: []
      }
      org_integrations: {
        Row: {
          config: Json
          created_at: string
          enabled: boolean
          id: string
          last_synced_at: string | null
          organization_id: string
          provider: string
          updated_at: string
        }
        Insert: {
          config?: Json
          created_at?: string
          enabled?: boolean
          id?: string
          last_synced_at?: string | null
          organization_id: string
          provider: string
          updated_at?: string
        }
        Update: {
          config?: Json
          created_at?: string
          enabled?: boolean
          id?: string
          last_synced_at?: string | null
          organization_id?: string
          provider?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "org_integrations_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      partition_advisories: {
        Row: {
          acknowledged_at: string | null
          acknowledged_by: string | null
          breached_bytes: boolean
          breached_rows: boolean
          created_at: string
          id: string
          live_rows: number
          policy_id: string | null
          recommendation: string
          table_name: string
          threshold_bytes: number
          threshold_rows: number
          total_bytes: number
        }
        Insert: {
          acknowledged_at?: string | null
          acknowledged_by?: string | null
          breached_bytes?: boolean
          breached_rows?: boolean
          created_at?: string
          id?: string
          live_rows: number
          policy_id?: string | null
          recommendation: string
          table_name: string
          threshold_bytes: number
          threshold_rows: number
          total_bytes: number
        }
        Update: {
          acknowledged_at?: string | null
          acknowledged_by?: string | null
          breached_bytes?: boolean
          breached_rows?: boolean
          created_at?: string
          id?: string
          live_rows?: number
          policy_id?: string | null
          recommendation?: string
          table_name?: string
          threshold_bytes?: number
          threshold_rows?: number
          total_bytes?: number
        }
        Relationships: [
          {
            foreignKeyName: "partition_advisories_policy_id_fkey"
            columns: ["policy_id"]
            isOneToOne: false
            referencedRelation: "partition_policies"
            referencedColumns: ["id"]
          },
        ]
      }
      partition_policies: {
        Row: {
          cooldown_hours: number
          created_at: string
          enabled: boolean
          id: string
          notes: string | null
          partition_by: string
          table_name: string
          threshold_bytes: number
          threshold_rows: number
          updated_at: string
        }
        Insert: {
          cooldown_hours?: number
          created_at?: string
          enabled?: boolean
          id?: string
          notes?: string | null
          partition_by?: string
          table_name: string
          threshold_bytes?: number
          threshold_rows?: number
          updated_at?: string
        }
        Update: {
          cooldown_hours?: number
          created_at?: string
          enabled?: boolean
          id?: string
          notes?: string | null
          partition_by?: string
          table_name?: string
          threshold_bytes?: number
          threshold_rows?: number
          updated_at?: string
        }
        Relationships: []
      }
      pg_net_health_snapshots: {
        Row: {
          backlog_pending: number
          captured_at: string
          created_at: string
          error_count: number
          error_rate_pct: number
          id: string
          p95_latency_ms: number | null
          total_requests: number
          window_hours: number
        }
        Insert: {
          backlog_pending?: number
          captured_at?: string
          created_at?: string
          error_count?: number
          error_rate_pct?: number
          id?: string
          p95_latency_ms?: number | null
          total_requests?: number
          window_hours?: number
        }
        Update: {
          backlog_pending?: number
          captured_at?: string
          created_at?: string
          error_count?: number
          error_rate_pct?: number
          id?: string
          p95_latency_ms?: number | null
          total_requests?: number
          window_hours?: number
        }
        Relationships: []
      }
      places_api_usage: {
        Row: {
          calls_enterprise: number
          calls_essentials: number
          calls_pro: number
          created_at: string
          estimated_cost_usd: number
          id: string
          last_call_at: string | null
          month: string
          organization_id: string
          updated_at: string
        }
        Insert: {
          calls_enterprise?: number
          calls_essentials?: number
          calls_pro?: number
          created_at?: string
          estimated_cost_usd?: number
          id?: string
          last_call_at?: string | null
          month: string
          organization_id: string
          updated_at?: string
        }
        Update: {
          calls_enterprise?: number
          calls_essentials?: number
          calls_pro?: number
          created_at?: string
          estimated_cost_usd?: number
          id?: string
          last_call_at?: string | null
          month?: string
          organization_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "places_api_usage_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      plans: {
        Row: {
          api_rate_limit_per_hour: number
          ativo: boolean
          created_at: string
          id: string
          name: string
          ordem: number
          slug: string
          updated_at: string
        }
        Insert: {
          api_rate_limit_per_hour: number
          ativo?: boolean
          created_at?: string
          id?: string
          name: string
          ordem?: number
          slug: string
          updated_at?: string
        }
        Update: {
          api_rate_limit_per_hour?: number
          ativo?: boolean
          created_at?: string
          id?: string
          name?: string
          ordem?: number
          slug?: string
          updated_at?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          full_name: string | null
          id: string
          notification_prefs: Json
          onboarding_completed: boolean
          skin: string
          updated_at: string
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string
          full_name?: string | null
          id: string
          notification_prefs?: Json
          onboarding_completed?: boolean
          skin?: string
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          full_name?: string | null
          id?: string
          notification_prefs?: Json
          onboarding_completed?: boolean
          skin?: string
          updated_at?: string
        }
        Relationships: []
      }
      public_api_event_stream: {
        Row: {
          action: string | null
          actor_id: string | null
          audit_id: string
          created_at: string
          metadata: Json | null
          new_data: Json | null
          organization_id: string | null
          record_id: string | null
          seq: number
          table_name: string | null
        }
        Insert: {
          action?: string | null
          actor_id?: string | null
          audit_id: string
          created_at?: string
          metadata?: Json | null
          new_data?: Json | null
          organization_id?: string | null
          record_id?: string | null
          seq?: never
          table_name?: string | null
        }
        Update: {
          action?: string | null
          actor_id?: string | null
          audit_id?: string
          created_at?: string
          metadata?: Json | null
          new_data?: Json | null
          organization_id?: string | null
          record_id?: string | null
          seq?: never
          table_name?: string | null
        }
        Relationships: []
      }
      push_subscriptions: {
        Row: {
          auth: string
          created_at: string
          endpoint: string
          id: string
          last_seen_at: string
          organization_id: string
          p256dh: string
          user_agent: string | null
          user_id: string
        }
        Insert: {
          auth: string
          created_at?: string
          endpoint: string
          id?: string
          last_seen_at?: string
          organization_id: string
          p256dh: string
          user_agent?: string | null
          user_id: string
        }
        Update: {
          auth?: string
          created_at?: string
          endpoint?: string
          id?: string
          last_seen_at?: string
          organization_id?: string
          p256dh?: string
          user_agent?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "push_subscriptions_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "push_subscriptions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      qa_ingest_tokens: {
        Row: {
          id: string
          label: string
          token_hash: string
          created_by: string | null
          created_at: string
          last_used_at: string | null
          revoked_at: string | null
        }
        Insert: {
          id?: string
          label?: string
          token_hash: string
          created_by?: string | null
          created_at?: string
          last_used_at?: string | null
          revoked_at?: string | null
        }
        Update: {
          id?: string
          label?: string
          token_hash?: string
          created_by?: string | null
          created_at?: string
          last_used_at?: string | null
          revoked_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "qa_ingest_tokens_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      qa_reaper_runs: {
        Row: {
          bitrix_requeued: number
          cnpj_requeued: number
          crm_requeued: number
          duration_ms: number | null
          id: string
          instagram_dead: number
          instagram_requeued: number
          ran_at: string
          scrape_dead: number
          scrape_requeued: number
          stale_after_seconds: number
          web_dead: number
          web_requeued: number
          webhook_failed: number
          webhook_requeued: number
        }
        Insert: {
          bitrix_requeued?: number
          cnpj_requeued?: number
          crm_requeued?: number
          duration_ms?: number | null
          id?: string
          instagram_dead?: number
          instagram_requeued?: number
          ran_at?: string
          scrape_dead?: number
          scrape_requeued?: number
          stale_after_seconds: number
          web_dead?: number
          web_requeued?: number
          webhook_failed?: number
          webhook_requeued?: number
        }
        Update: {
          bitrix_requeued?: number
          cnpj_requeued?: number
          crm_requeued?: number
          duration_ms?: number | null
          id?: string
          instagram_dead?: number
          instagram_requeued?: number
          ran_at?: string
          scrape_dead?: number
          scrape_requeued?: number
          stale_after_seconds?: number
          web_dead?: number
          web_requeued?: number
          webhook_failed?: number
          webhook_requeued?: number
        }
        Relationships: []
      }
      qa_test_runs: {
        Row: {
          branch: string | null
          commit_sha: string | null
          coverage_pct: number | null
          created_at: string
          duration_ms: number
          id: string
          kind: string
          metadata: Json
          round: number | null
          run_key: string | null
          suite: string | null
          tests_failed: number
          tests_passed: number
          tests_skipped: number
          tests_total: number
        }
        Insert: {
          branch?: string | null
          commit_sha?: string | null
          coverage_pct?: number | null
          created_at?: string
          duration_ms?: number
          id?: string
          kind: string
          metadata?: Json
          round?: number | null
          run_key?: string | null
          suite?: string | null
          tests_failed?: number
          tests_passed?: number
          tests_skipped?: number
          tests_total?: number
        }
        Update: {
          branch?: string | null
          commit_sha?: string | null
          coverage_pct?: number | null
          created_at?: string
          duration_ms?: number
          id?: string
          kind?: string
          metadata?: Json
          round?: number | null
          run_key?: string | null
          suite?: string | null
          tests_failed?: number
          tests_passed?: number
          tests_skipped?: number
          tests_total?: number
        }
        Relationships: []
      }
      queue_sla_defaults: {
        Row: {
          auto_tune: boolean
          created_at: string
          last_applied_at: string | null
          queue_kind: string
          sla_seconds: number
          source: string
          updated_at: string
        }
        Insert: {
          auto_tune?: boolean
          created_at?: string
          last_applied_at?: string | null
          queue_kind: string
          sla_seconds: number
          source?: string
          updated_at?: string
        }
        Update: {
          auto_tune?: boolean
          created_at?: string
          last_applied_at?: string | null
          queue_kind?: string
          sla_seconds?: number
          source?: string
          updated_at?: string
        }
        Relationships: []
      }
      queue_sla_history: {
        Row: {
          changed_by: string | null
          created_at: string
          id: string
          new_sla_seconds: number
          old_sla_seconds: number | null
          queue_kind: string
          source: string
        }
        Insert: {
          changed_by?: string | null
          created_at?: string
          id?: string
          new_sla_seconds: number
          old_sla_seconds?: number | null
          queue_kind: string
          source: string
        }
        Update: {
          changed_by?: string | null
          created_at?: string
          id?: string
          new_sla_seconds?: number
          old_sla_seconds?: number | null
          queue_kind?: string
          source?: string
        }
        Relationships: []
      }
      reaper_alert_history: {
        Row: {
          consecutive: number
          details: Json
          id: string
          instagram_dead: number
          last_run_at: string | null
          reason: string
          scrape_dead: number
          triggered_at: string
          web_dead: number
          webhook_failed: number
        }
        Insert: {
          consecutive?: number
          details?: Json
          id?: string
          instagram_dead?: number
          last_run_at?: string | null
          reason: string
          scrape_dead?: number
          triggered_at?: string
          web_dead?: number
          webhook_failed?: number
        }
        Update: {
          consecutive?: number
          details?: Json
          id?: string
          instagram_dead?: number
          last_run_at?: string | null
          reason?: string
          scrape_dead?: number
          triggered_at?: string
          web_dead?: number
          webhook_failed?: number
        }
        Relationships: []
      }
      reaper_alert_settings: {
        Row: {
          consecutive: number
          cooldown_hours: number
          created_at: string
          enabled: boolean
          id: string
          min_dead_per_run: number
          no_run_hours: number
          singleton: boolean
          updated_at: string
        }
        Insert: {
          consecutive?: number
          cooldown_hours?: number
          created_at?: string
          enabled?: boolean
          id?: string
          min_dead_per_run?: number
          no_run_hours?: number
          singleton?: boolean
          updated_at?: string
        }
        Update: {
          consecutive?: number
          cooldown_hours?: number
          created_at?: string
          enabled?: boolean
          id?: string
          min_dead_per_run?: number
          no_run_hours?: number
          singleton?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      retry_policy_advisories: {
        Row: {
          applied_at: string | null
          applied_by: string | null
          applied_scope: string | null
          candidate_dlq_rate: number
          candidate_policy: Json
          candidate_success_rate: number
          confidence: number
          created_at: string
          current_policy: Json
          dismissed_at: string | null
          id: string
          improvement_pp: number
          notes: string | null
          observed_success_rate: number
          organization_id: string | null
          previous_policy: Json | null
          queue_kind: string
          rolled_back_at: string | null
          rolled_back_by: string | null
          sample_size: number
        }
        Insert: {
          applied_at?: string | null
          applied_by?: string | null
          applied_scope?: string | null
          candidate_dlq_rate: number
          candidate_policy: Json
          candidate_success_rate: number
          confidence: number
          created_at?: string
          current_policy: Json
          dismissed_at?: string | null
          id?: string
          improvement_pp: number
          notes?: string | null
          observed_success_rate: number
          organization_id?: string | null
          previous_policy?: Json | null
          queue_kind?: string
          rolled_back_at?: string | null
          rolled_back_by?: string | null
          sample_size: number
        }
        Update: {
          applied_at?: string | null
          applied_by?: string | null
          applied_scope?: string | null
          candidate_dlq_rate?: number
          candidate_policy?: Json
          candidate_success_rate?: number
          confidence?: number
          created_at?: string
          current_policy?: Json
          dismissed_at?: string | null
          id?: string
          improvement_pp?: number
          notes?: string | null
          observed_success_rate?: number
          organization_id?: string | null
          previous_policy?: Json | null
          queue_kind?: string
          rolled_back_at?: string | null
          rolled_back_by?: string | null
          sample_size?: number
        }
        Relationships: [
          {
            foreignKeyName: "retry_policy_advisories_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      robots_cache: {
        Row: {
          expires_at: string
          fetched_at: string
          host: string
          http_status: number | null
          robots_txt: string
        }
        Insert: {
          expires_at?: string
          fetched_at?: string
          host: string
          http_status?: number | null
          robots_txt: string
        }
        Update: {
          expires_at?: string
          fetched_at?: string
          host?: string
          http_status?: number | null
          robots_txt?: string
        }
        Relationships: []
      }
      scrape_dead_letter: {
        Row: {
          attempts: number
          created_at: string
          failed_at: string
          id: string
          last_error: string | null
          organization_id: string
          payload: Json
          queue_id: string | null
          replayed_at: string | null
          scrape_job_id: string | null
          source: string
          user_id: string
        }
        Insert: {
          attempts?: number
          created_at?: string
          failed_at?: string
          id?: string
          last_error?: string | null
          organization_id: string
          payload?: Json
          queue_id?: string | null
          replayed_at?: string | null
          scrape_job_id?: string | null
          source?: string
          user_id: string
        }
        Update: {
          attempts?: number
          created_at?: string
          failed_at?: string
          id?: string
          last_error?: string | null
          organization_id?: string
          payload?: Json
          queue_id?: string | null
          replayed_at?: string | null
          scrape_job_id?: string | null
          source?: string
          user_id?: string
        }
        Relationships: []
      }
      role_permissions: {
        Row: {
          can_create: boolean
          can_delete: boolean
          can_manage: boolean
          can_update: boolean
          can_view: boolean
          created_at: string
          id: string
          organization_id: string
          resource: string
          role: Database["public"]["Enums"]["app_role"]
          updated_at: string
        }
        Insert: {
          can_create?: boolean
          can_delete?: boolean
          can_manage?: boolean
          can_update?: boolean
          can_view?: boolean
          created_at?: string
          id?: string
          organization_id: string
          resource: string
          role: Database["public"]["Enums"]["app_role"]
          updated_at?: string
        }
        Update: {
          can_create?: boolean
          can_delete?: boolean
          can_manage?: boolean
          can_update?: boolean
          can_view?: boolean
          created_at?: string
          id?: string
          organization_id?: string
          resource?: string
          role?: Database["public"]["Enums"]["app_role"]
          updated_at?: string
        }
        Relationships: []
      }
      scheduled_report_runs: {
        Row: {
          created_at: string
          error_message: string | null
          id: string
          payload: Json | null
          period_end: string
          period_start: string
          recipients_count: number
          report_id: string
          status: string
          user_id: string
        }
        Insert: {
          created_at?: string
          error_message?: string | null
          id?: string
          payload?: Json | null
          period_end: string
          period_start: string
          recipients_count?: number
          report_id: string
          status?: string
          user_id: string
        }
        Update: {
          created_at?: string
          error_message?: string | null
          id?: string
          payload?: Json | null
          period_end?: string
          period_start?: string
          recipients_count?: number
          report_id?: string
          status?: string
          user_id?: string
        }
        Relationships: []
      }
      sales_goals: {
        Row: {
          created_at: string
          created_by: string
          id: string
          metric: string
          organization_id: string
          owner_id: string | null
          period: string
          period_start: string
          target: number
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          created_by?: string
          id?: string
          metric: string
          organization_id: string
          owner_id?: string | null
          period: string
          period_start: string
          target: number
          updated_at?: string
          user_id?: string
        }
        Update: {
          created_at?: string
          created_by?: string
          id?: string
          metric?: string
          organization_id?: string
          owner_id?: string | null
          period?: string
          period_start?: string
          target?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "sales_goals_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      satisfaction_surveys: {
        Row: {
          active: boolean
          created_at: string
          created_by: string
          id: string
          kind: string
          name: string
          organization_id: string
          question: string
          scale_max: number
          updated_at: string
        }
        Insert: {
          active?: boolean
          created_at?: string
          created_by?: string
          id?: string
          kind: string
          name: string
          organization_id?: string
          question: string
          scale_max?: number
          updated_at?: string
        }
        Update: {
          active?: boolean
          created_at?: string
          created_by?: string
          id?: string
          kind?: string
          name?: string
          organization_id?: string
          question?: string
          scale_max?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "satisfaction_surveys_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      satisfaction_responses: {
        Row: {
          attempts: number
          comment: string | null
          company_id: string | null
          contact_email: string | null
          created_at: string
          expires_at: string
          id: string
          organization_id: string
          responded_at: string | null
          score: number | null
          survey_id: string
          token: string
        }
        Insert: {
          attempts?: number
          comment?: string | null
          company_id?: string | null
          contact_email?: string | null
          created_at?: string
          expires_at?: string
          id?: string
          organization_id?: string
          responded_at?: string | null
          score?: number | null
          survey_id: string
          token?: string
        }
        Update: {
          attempts?: number
          comment?: string | null
          company_id?: string | null
          contact_email?: string | null
          created_at?: string
          expires_at?: string
          id?: string
          organization_id?: string
          responded_at?: string | null
          score?: number | null
          survey_id?: string
          token?: string
        }
        Relationships: [
          {
            foreignKeyName: "satisfaction_responses_survey_id_fkey"
            columns: ["survey_id"]
            isOneToOne: false
            referencedRelation: "satisfaction_surveys"
            referencedColumns: ["id"]
          },
        ]
      }
      scheduled_reports: {
        Row: {
          active: boolean
          created_at: string
          day_of_month: number | null
          day_of_week: number | null
          deleted_at: string | null
          filters: Json
          frequency: string
          hour_utc: number
          id: string
          last_sent_at: string | null
          metric: string
          name: string
          organization_id: string
          recipients: string[]
          updated_at: string
          user_id: string
        }
        Insert: {
          active?: boolean
          created_at?: string
          day_of_month?: number | null
          day_of_week?: number | null
          deleted_at?: string | null
          filters?: Json
          frequency?: string
          hour_utc?: number
          id?: string
          last_sent_at?: string | null
          metric: string
          name: string
          organization_id: string
          recipients?: string[]
          updated_at?: string
          user_id?: string
        }
        Update: {
          active?: boolean
          created_at?: string
          day_of_month?: number | null
          day_of_week?: number | null
          deleted_at?: string | null
          filters?: Json
          frequency?: string
          hour_utc?: number
          id?: string
          last_sent_at?: string | null
          metric?: string
          name?: string
          organization_id?: string
          recipients?: string[]
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      scrape_jobs: {
        Row: {
          auto_sync: boolean | null
          completed_at: string | null
          config: Json
          config_hash: string | null
          created_at: string
          error_message: string | null
          external_id: string | null
          extra_reviews: boolean | null
          id: string
          name: string
          organization_id: string
          results_count: number | null
          source: string
          started_at: string | null
          status: Database["public"]["Enums"]["scrape_job_status"]
          trace_id: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          auto_sync?: boolean | null
          completed_at?: string | null
          config?: Json
          config_hash?: string | null
          created_at?: string
          error_message?: string | null
          external_id?: string | null
          extra_reviews?: boolean | null
          id?: string
          name: string
          organization_id?: string
          results_count?: number | null
          source?: string
          started_at?: string | null
          status?: Database["public"]["Enums"]["scrape_job_status"]
          trace_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Update: {
          auto_sync?: boolean | null
          completed_at?: string | null
          config?: Json
          config_hash?: string | null
          created_at?: string
          error_message?: string | null
          external_id?: string | null
          extra_reviews?: boolean | null
          id?: string
          name?: string
          organization_id?: string
          results_count?: number | null
          source?: string
          started_at?: string | null
          status?: Database["public"]["Enums"]["scrape_job_status"]
          trace_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      scrape_queue: {
        Row: {
          attempts: number
          base_delay_secs: number
          created_at: string
          id: string
          last_error: string | null
          locked_at: string | null
          locked_by: string | null
          max_attempts: number
          max_delay_secs: number
          next_run_at: string
          organization_id: string
          payload: Json
          payload_hash: string | null
          priority: number
          scrape_job_id: string | null
          sla_seconds: number | null
          source: string
          status: Database["public"]["Enums"]["scrape_queue_status"]
          updated_at: string
          user_id: string
        }
        Insert: {
          attempts?: number
          base_delay_secs?: number
          created_at?: string
          id?: string
          last_error?: string | null
          locked_at?: string | null
          locked_by?: string | null
          max_attempts?: number
          max_delay_secs?: number
          next_run_at?: string
          organization_id: string
          payload?: Json
          payload_hash?: string | null
          priority?: number
          scrape_job_id?: string | null
          sla_seconds?: number | null
          source?: string
          status?: Database["public"]["Enums"]["scrape_queue_status"]
          updated_at?: string
          user_id: string
        }
        Update: {
          attempts?: number
          base_delay_secs?: number
          created_at?: string
          id?: string
          last_error?: string | null
          locked_at?: string | null
          locked_by?: string | null
          max_attempts?: number
          max_delay_secs?: number
          next_run_at?: string
          organization_id?: string
          payload?: Json
          payload_hash?: string | null
          priority?: number
          scrape_job_id?: string | null
          sla_seconds?: number | null
          source?: string
          status?: Database["public"]["Enums"]["scrape_queue_status"]
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "scrape_queue_scrape_job_id_fkey"
            columns: ["scrape_job_id"]
            isOneToOne: false
            referencedRelation: "scrape_jobs"
            referencedColumns: ["id"]
          },
        ]
      }
      scrape_results: {
        Row: {
          company_id: string | null
          created_at: string
          id: string
          job_id: string
          organization_id: string
          processed: boolean | null
          raw_data: Json
          user_id: string
        }
        Insert: {
          company_id?: string | null
          created_at?: string
          id?: string
          job_id: string
          organization_id?: string
          processed?: boolean | null
          raw_data?: Json
          user_id?: string
        }
        Update: {
          company_id?: string | null
          created_at?: string
          id?: string
          job_id?: string
          organization_id?: string
          processed?: boolean | null
          raw_data?: Json
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "scrape_results_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "scrape_results_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "scrape_jobs"
            referencedColumns: ["id"]
          },
        ]
      }
      scrape_worker_state: {
        Row: {
          consecutive_empty_batches: number
          last_batch_size: number
          last_run_at: string | null
          next_run_at: string
          updated_at: string
          worker_name: string
        }
        Insert: {
          consecutive_empty_batches?: number
          last_batch_size?: number
          last_run_at?: string | null
          next_run_at?: string
          updated_at?: string
          worker_name: string
        }
        Update: {
          consecutive_empty_batches?: number
          last_batch_size?: number
          last_run_at?: string | null
          next_run_at?: string
          updated_at?: string
          worker_name?: string
        }
        Relationships: []
      }
      sla_alert_history: {
        Row: {
          breach_rate: number
          details: Json
          id: string
          p95_seconds: number | null
          queue_kind: string
          sample_size: number
          sla_p95: number | null
          triggered_at: string
          window_hours: number
        }
        Insert: {
          breach_rate: number
          details?: Json
          id?: string
          p95_seconds?: number | null
          queue_kind: string
          sample_size: number
          sla_p95?: number | null
          triggered_at?: string
          window_hours: number
        }
        Update: {
          breach_rate?: number
          details?: Json
          id?: string
          p95_seconds?: number | null
          queue_kind?: string
          sample_size?: number
          sla_p95?: number | null
          triggered_at?: string
          window_hours?: number
        }
        Relationships: []
      }
      sla_alert_settings: {
        Row: {
          breach_pct: number
          cooldown_hours: number
          created_at: string
          enabled: boolean
          id: string
          min_sample: number
          updated_at: string
          window_hours: number
        }
        Insert: {
          breach_pct?: number
          cooldown_hours?: number
          created_at?: string
          enabled?: boolean
          id?: string
          min_sample?: number
          updated_at?: string
          window_hours?: number
        }
        Update: {
          breach_pct?: number
          cooldown_hours?: number
          created_at?: string
          enabled?: boolean
          id?: string
          min_sample?: number
          updated_at?: string
          window_hours?: number
        }
        Relationships: []
      }
      sla_autotune_runs: {
        Row: {
          applied: boolean
          created_at: string
          id: string
          new_sla_seconds: number | null
          old_sla_seconds: number | null
          queue_kind: string
          reason: string | null
        }
        Insert: {
          applied?: boolean
          created_at?: string
          id?: string
          new_sla_seconds?: number | null
          old_sla_seconds?: number | null
          queue_kind: string
          reason?: string | null
        }
        Update: {
          applied?: boolean
          created_at?: string
          id?: string
          new_sla_seconds?: number | null
          old_sla_seconds?: number | null
          queue_kind?: string
          reason?: string | null
        }
        Relationships: []
      }
      sla_snapshots: {
        Row: {
          breach_rate: number
          breaches: number
          captured_at: string
          id: string
          p50_seconds: number | null
          p95_seconds: number | null
          p99_seconds: number | null
          queue_kind: string
          sample_size: number
          sla_p50: number | null
          sla_p95: number | null
          window_hours: number
          with_sla: number
        }
        Insert: {
          breach_rate?: number
          breaches?: number
          captured_at?: string
          id?: string
          p50_seconds?: number | null
          p95_seconds?: number | null
          p99_seconds?: number | null
          queue_kind: string
          sample_size?: number
          sla_p50?: number | null
          sla_p95?: number | null
          window_hours: number
          with_sla?: number
        }
        Update: {
          breach_rate?: number
          breaches?: number
          captured_at?: string
          id?: string
          p50_seconds?: number | null
          p95_seconds?: number | null
          p99_seconds?: number | null
          queue_kind?: string
          sample_size?: number
          sla_p50?: number | null
          sla_p95?: number | null
          window_hours?: number
          with_sla?: number
        }
        Relationships: []
      }
      stakeholders: {
        Row: {
          avatar_url: string | null
          company_id: string | null
          confidence_score: number | null
          created_at: string
          deleted_at: string | null
          department: string | null
          email: string | null
          full_name: string
          hubspot_id: string | null
          id: string
          last_contacted_at: string | null
          linkedin_url: string | null
          notes: string | null
          organization_id: string
          phone: string | null
          raw_data: Json | null
          role: string | null
          seniority: string | null
          source: string | null
          tags: string[] | null
          updated_at: string
          user_id: string
        }
        Insert: {
          avatar_url?: string | null
          company_id?: string | null
          confidence_score?: number | null
          created_at?: string
          deleted_at?: string | null
          department?: string | null
          email?: string | null
          full_name: string
          hubspot_id?: string | null
          id?: string
          last_contacted_at?: string | null
          linkedin_url?: string | null
          notes?: string | null
          organization_id?: string
          phone?: string | null
          raw_data?: Json | null
          role?: string | null
          seniority?: string | null
          source?: string | null
          tags?: string[] | null
          updated_at?: string
          user_id?: string
        }
        Update: {
          avatar_url?: string | null
          company_id?: string | null
          confidence_score?: number | null
          created_at?: string
          deleted_at?: string | null
          department?: string | null
          email?: string | null
          full_name?: string
          hubspot_id?: string | null
          id?: string
          last_contacted_at?: string | null
          linkedin_url?: string | null
          notes?: string | null
          organization_id?: string
          phone?: string | null
          raw_data?: Json | null
          role?: string | null
          seniority?: string | null
          source?: string | null
          tags?: string[] | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "stakeholders_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }

      team_members: {
        Row: {
          added_at: string
          added_by: string
          organization_id: string
          team_id: string
          user_id: string
        }
        Insert: {
          added_at?: string
          added_by?: string
          organization_id?: string
          team_id: string
          user_id: string
        }
        Update: {
          added_at?: string
          added_by?: string
          organization_id?: string
          team_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "team_members_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "team_members_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
        ]
      }
      teams: {
        Row: {
          created_at: string
          created_by: string
          deleted_at: string | null
          id: string
          name: string
          organization_id: string
        }
        Insert: {
          created_at?: string
          created_by?: string
          deleted_at?: string | null
          id?: string
          name: string
          organization_id?: string
        }
        Update: {
          created_at?: string
          created_by?: string
          deleted_at?: string | null
          id?: string
          name?: string
          organization_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "teams_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      vault_cookie_alert_history: {
        Row: {
          days_until_expiry: number | null
          id: string
          reason: string
          servico: string
          severity: string
          triggered_at: string
        }
        Insert: {
          days_until_expiry?: number | null
          id?: string
          reason: string
          servico: string
          severity: string
          triggered_at?: string
        }
        Update: {
          days_until_expiry?: number | null
          id?: string
          reason?: string
          servico?: string
          severity?: string
          triggered_at?: string
        }
        Relationships: []
      }
      vault_cookie_snapshots: {
        Row: {
          checked_at: string
          days_until_expiry: number | null
          error_message: string | null
          expires_at: string | null
          health_status: string | null
          id: string
          is_healthy: boolean | null
          servico: string
          vault_available: boolean
        }
        Insert: {
          checked_at?: string
          days_until_expiry?: number | null
          error_message?: string | null
          expires_at?: string | null
          health_status?: string | null
          id?: string
          is_healthy?: boolean | null
          servico: string
          vault_available?: boolean
        }
        Update: {
          checked_at?: string
          days_until_expiry?: number | null
          error_message?: string | null
          expires_at?: string | null
          health_status?: string | null
          id?: string
          is_healthy?: boolean | null
          servico?: string
          vault_available?: boolean
        }
        Relationships: []
      }
      web_scrape_dead_letter: {
        Row: {
          attempts: number
          created_at: string
          failed_at: string
          failure_reason: string | null
          id: string
          last_error: string | null
          organization_id: string
          original_task_id: string | null
          payload: Json
          replayed_at: string | null
          trace_id: string | null
          url: string
          user_id: string
        }
        Insert: {
          attempts: number
          created_at?: string
          failed_at?: string
          failure_reason?: string | null
          id?: string
          last_error?: string | null
          organization_id: string
          original_task_id?: string | null
          payload: Json
          replayed_at?: string | null
          trace_id?: string | null
          url: string
          user_id: string
        }
        Update: {
          attempts?: number
          created_at?: string
          failed_at?: string
          failure_reason?: string | null
          id?: string
          last_error?: string | null
          organization_id?: string
          original_task_id?: string | null
          payload?: Json
          replayed_at?: string | null
          trace_id?: string | null
          url?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "web_scrape_dead_letter_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      web_scrape_queue: {
        Row: {
          attempts: number
          config_hash: string
          created_at: string
          extract_schema: Json | null
          extract_schema_hash: string | null
          formats: string[]
          id: string
          last_error: string | null
          locked_at: string | null
          locked_by: string | null
          max_attempts: number
          max_bytes: number
          next_run_at: string
          organization_id: string
          priority: number
          result_id: string | null
          sla_seconds: number | null
          status: Database["public"]["Enums"]["web_scrape_status"]
          trace_id: string
          updated_at: string
          url: string
          user_id: string
          wait_for_ms: number
        }
        Insert: {
          attempts?: number
          config_hash: string
          created_at?: string
          extract_schema?: Json | null
          extract_schema_hash?: string | null
          formats?: string[]
          id?: string
          last_error?: string | null
          locked_at?: string | null
          locked_by?: string | null
          max_attempts?: number
          max_bytes?: number
          next_run_at?: string
          organization_id: string
          priority?: number
          result_id?: string | null
          sla_seconds?: number | null
          status?: Database["public"]["Enums"]["web_scrape_status"]
          trace_id?: string
          updated_at?: string
          url: string
          user_id: string
          wait_for_ms?: number
        }
        Update: {
          attempts?: number
          config_hash?: string
          created_at?: string
          extract_schema?: Json | null
          extract_schema_hash?: string | null
          formats?: string[]
          id?: string
          last_error?: string | null
          locked_at?: string | null
          locked_by?: string | null
          max_attempts?: number
          max_bytes?: number
          next_run_at?: string
          organization_id?: string
          priority?: number
          result_id?: string | null
          sla_seconds?: number | null
          status?: Database["public"]["Enums"]["web_scrape_status"]
          trace_id?: string
          updated_at?: string
          url?: string
          user_id?: string
          wait_for_ms?: number
        }
        Relationships: [
          {
            foreignKeyName: "web_scrape_queue_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      web_scrape_results: {
        Row: {
          bytes: number | null
          content_type: string | null
          created_at: string
          description: string | null
          duration_ms: number | null
          extract_schema_hash: string | null
          extracted_json: Json | null
          fetched_at: string
          final_url: string | null
          http_status: number | null
          id: string
          links: Json
          markdown: string | null
          organization_id: string
          partial_content: boolean
          queue_task_id: string | null
          title: string | null
          trace_id: string | null
          url: string
          user_id: string
        }
        Insert: {
          bytes?: number | null
          content_type?: string | null
          created_at?: string
          description?: string | null
          duration_ms?: number | null
          extract_schema_hash?: string | null
          extracted_json?: Json | null
          fetched_at?: string
          final_url?: string | null
          http_status?: number | null
          id?: string
          links?: Json
          markdown?: string | null
          organization_id: string
          partial_content?: boolean
          queue_task_id?: string | null
          title?: string | null
          trace_id?: string | null
          url: string
          user_id: string
        }
        Update: {
          bytes?: number | null
          content_type?: string | null
          created_at?: string
          description?: string | null
          duration_ms?: number | null
          extract_schema_hash?: string | null
          extracted_json?: Json | null
          fetched_at?: string
          final_url?: string | null
          http_status?: number | null
          id?: string
          links?: Json
          markdown?: string | null
          organization_id?: string
          partial_content?: boolean
          queue_task_id?: string | null
          title?: string | null
          trace_id?: string | null
          url?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "web_scrape_results_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "web_scrape_results_queue_task_id_fkey"
            columns: ["queue_task_id"]
            isOneToOne: false
            referencedRelation: "web_scrape_queue"
            referencedColumns: ["id"]
          },
        ]
      }
      warmup_profiles: {
        Row: {
          allowed_weekdays: number[]
          created_at: string
          daily_increment: number
          enabled: boolean
          id: string
          max_per_day: number
          organization_id: string
          ramp_days: number
          send_window_end: number
          send_window_start: number
          start_per_day: number
          updated_at: string
        }
        Insert: {
          allowed_weekdays?: number[]
          created_at?: string
          daily_increment?: number
          enabled?: boolean
          id?: string
          max_per_day?: number
          organization_id?: string
          ramp_days?: number
          send_window_end?: number
          send_window_start?: number
          start_per_day?: number
          updated_at?: string
        }
        Update: {
          allowed_weekdays?: number[]
          created_at?: string
          daily_increment?: number
          enabled?: boolean
          id?: string
          max_per_day?: number
          organization_id?: string
          ramp_days?: number
          send_window_end?: number
          send_window_start?: number
          start_per_day?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "warmup_profiles_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: true
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      webhook_deliveries: {
        Row: {
          attempts: number
          created_at: string
          delivered_at: string | null
          error_message: string | null
          event: string
          id: string
          next_retry_at: string | null
          organization_id: string
          payload: Json
          response_body: string | null
          status: string
          status_code: number | null
          user_id: string
          webhook_id: string
        }
        Insert: {
          attempts?: number
          created_at?: string
          delivered_at?: string | null
          error_message?: string | null
          event: string
          id?: string
          next_retry_at?: string | null
          organization_id?: string
          payload: Json
          response_body?: string | null
          status?: string
          status_code?: number | null
          user_id: string
          webhook_id: string
        }
        Update: {
          attempts?: number
          created_at?: string
          delivered_at?: string | null
          error_message?: string | null
          event?: string
          id?: string
          next_retry_at?: string | null
          organization_id?: string
          payload?: Json
          response_body?: string | null
          status?: string
          status_code?: number | null
          user_id?: string
          webhook_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "webhook_deliveries_webhook_id_fkey"
            columns: ["webhook_id"]
            isOneToOne: false
            referencedRelation: "webhooks"
            referencedColumns: ["id"]
          },
        ]
      }
      webhooks: {
        Row: {
          active: boolean
          contract_version: string
          created_at: string
          deleted_at: string | null
          events: string[]
          id: string
          last_triggered_at: string | null
          name: string
          organization_id: string
          secret: string
          total_failed: number
          total_sent: number
          updated_at: string
          url: string
          user_id: string
        }
        Insert: {
          active?: boolean
          contract_version?: string
          created_at?: string
          deleted_at?: string | null
          events?: string[]
          id?: string
          last_triggered_at?: string | null
          name: string
          organization_id?: string
          secret?: string
          total_failed?: number
          total_sent?: number
          updated_at?: string
          url: string
          user_id?: string
        }
        Update: {
          active?: boolean
          contract_version?: string
          created_at?: string
          deleted_at?: string | null
          events?: string[]
          id?: string
          last_triggered_at?: string | null
          name?: string
          organization_id?: string
          secret?: string
          total_failed?: number
          total_sent?: number
          updated_at?: string
          url?: string
          user_id?: string
        }
        Relationships: []
      }
      workflow_run_events: {
        Row: {
          created_at: string
          dedupe_key: string | null
          event_type: string
          id: string
          organization_id: string
          payload: Json | null
          run_id: string
          step_name: string | null
        }
        Insert: {
          created_at?: string
          dedupe_key?: string | null
          event_type: string
          id?: string
          organization_id: string
          payload?: Json | null
          run_id: string
          step_name?: string | null
        }
        Update: {
          created_at?: string
          dedupe_key?: string | null
          event_type?: string
          id?: string
          organization_id?: string
          payload?: Json | null
          run_id?: string
          step_name?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "workflow_run_events_run_id_fkey"
            columns: ["run_id"]
            isOneToOne: false
            referencedRelation: "workflow_runs"
            referencedColumns: ["id"]
          },
        ]
      }
      workflow_runs: {
        Row: {
          attempt: number
          completed_at: string | null
          created_at: string
          current_step: string | null
          error_message: string | null
          heartbeat_at: string | null
          id: string
          locked_by: string | null
          locked_until: string | null
          organization_id: string
          paused_company_ids: Json | null
          paused_condition_false: boolean | null
          paused_reason: string | null
          paused_step_index: number | null
          paused_variables: Json | null
          remaining_steps: Json | null
          results: Json | null
          started_at: string | null
          status: string
          user_id: string
          waiting_until: string | null
          workflow_id: string
        }
        Insert: {
          attempt?: number
          completed_at?: string | null
          created_at?: string
          current_step?: string | null
          error_message?: string | null
          heartbeat_at?: string | null
          id?: string
          locked_by?: string | null
          locked_until?: string | null
          organization_id?: string
          paused_company_ids?: Json | null
          paused_condition_false?: boolean | null
          paused_reason?: string | null
          paused_step_index?: number | null
          paused_variables?: Json | null
          remaining_steps?: Json | null
          results?: Json | null
          started_at?: string | null
          status?: string
          user_id?: string
          waiting_until?: string | null
          workflow_id: string
        }
        Update: {
          attempt?: number
          completed_at?: string | null
          created_at?: string
          current_step?: string | null
          error_message?: string | null
          heartbeat_at?: string | null
          id?: string
          locked_by?: string | null
          locked_until?: string | null
          organization_id?: string
          paused_company_ids?: Json | null
          paused_condition_false?: boolean | null
          paused_reason?: string | null
          paused_step_index?: number | null
          paused_variables?: Json | null
          remaining_steps?: Json | null
          results?: Json | null
          started_at?: string | null
          status?: string
          user_id?: string
          waiting_until?: string | null
          workflow_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "workflow_runs_workflow_id_fkey"
            columns: ["workflow_id"]
            isOneToOne: false
            referencedRelation: "workflows"
            referencedColumns: ["id"]
          },
        ]
      }
      workflows: {
        Row: {
          config: Json
          created_at: string
          deleted_at: string | null
          description: string | null
          id: string
          last_run_at: string | null
          leads_processed: number | null
          leads_qualified: number | null
          name: string
          organization_id: string
          status: Database["public"]["Enums"]["workflow_status"]
          steps: Json
          success_rate: number | null
          updated_at: string
          user_id: string
        }
        Insert: {
          config?: Json
          created_at?: string
          deleted_at?: string | null
          description?: string | null
          id?: string
          last_run_at?: string | null
          leads_processed?: number | null
          leads_qualified?: number | null
          name: string
          organization_id?: string
          status?: Database["public"]["Enums"]["workflow_status"]
          steps?: Json
          success_rate?: number | null
          updated_at?: string
          user_id?: string
        }
        Update: {
          config?: Json
          created_at?: string
          deleted_at?: string | null
          description?: string | null
          id?: string
          last_run_at?: string | null
          leads_processed?: number | null
          leads_qualified?: number | null
          name?: string
          organization_id?: string
          status?: Database["public"]["Enums"]["workflow_status"]
          steps?: Json
          success_rate?: number | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      consentimento_atual: {
        Row: {
          base_legal: string | null
          company_id: string | null
          created_by: string | null
          decidido_em: string | null
          evidencia: string | null
          finalidade: string | null
          organization_id: string | null
          origem: string | null
          status: string | null
          stakeholder_id: string | null
          subject_email: string | null
        }
        Relationships: []
      }
      deal_lost_reason_stats: {
        Row: {
          category: string | null
          deal_count: number | null
          label: string | null
          lost_reason_id: string | null
          organization_id: string | null
          total_value: number | null
        }
        Relationships: []
      }
      org_leaderboard: {
        Row: {
          activities: number
          full_name: string | null
          month_start: string
          new_companies: number
          organization_id: string
          score_value: number
          user_id: string
          won_deals: number
          won_value: number
          won_value_by_currency: Json
        }
        Relationships: []
      }
      sales_goal_progress: {
        Row: {
          achieved: number
          achieved_by_currency: Json
          goal_id: string
          metric: string
          organization_id: string
          owner_id: string | null
          pct: number
          period: string
          period_start: string
          target: number
        }
        Relationships: []
      }
      sales_goals_detailed: {
        Row: {
          achieved: number
          achieved_by_currency: Json
          created_at: string
          goal_id: string
          metric: string
          organization_id: string
          owner_id: string | null
          owner_name: string | null
          pct: number
          period: string
          period_start: string
          target: number
          updated_at: string
        }
        Relationships: []
      }
      satisfaction_stats: {
        Row: {
          active: boolean
          avg_score: number | null
          detractors: number
          kind: string
          name: string
          organization_id: string
          passives: number
          pending: number
          promoters: number
          responses: number
          scale_max: number
          score_index: number | null
          survey_id: string
        }
        Relationships: []
      }
      email_template_stats: {
        Row: {
          category: string | null
          organization_id: string | null
          templates: number | null
          ultimo_uso: string | null
          usados: number | null
          usos_totais: number | null
        }
        Relationships: []
      }
      oracle_v2_health: {
        Row: {
          errors_24h: number | null
          events_24h: number | null
          last_event_at: string | null
          organization_id: string | null
          source: string | null
          success_24h: number | null
          success_rate_pct: number | null
        }
        Relationships: [
          {
            foreignKeyName: "automation_execution_logs_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      v_extensions_audit: {
        Row: {
          current_schema: unknown
          extension_name: unknown
          migration_risk: string | null
          status: string | null
          version: string | null
        }
        Relationships: []
      }
      v_lusha_cache_stats: {
        Row: {
          avg_ttl_days: number | null
          cache_eligible_hits: number | null
          duplicates: number | null
          errors: number | null
          most_recent_enrichment: string | null
          oldest_enrichment: string | null
          organization_id: string | null
          pending: number | null
          pushed_to_bitrix: number | null
          total_contacts: number | null
          with_email: number | null
          with_phone: number | null
        }
        Relationships: []
      }
      v_lux_enrichment_health: {
        Row: {
          avg_api_attempts: number | null
          bitrix_sync_rate_pct: number | null
          cache_eligible_90d: number | null
          cache_hit_rate_pct: number | null
          cache_hits_recorded: number | null
          cnt_enriched: number | null
          cnt_error_bitrix: number | null
          cnt_other_status: number | null
          cnt_pending: number | null
          cnt_pushing_bitrix: number | null
          duplicates: number | null
          email_fill_rate_pct: number | null
          enrichment_rate_pct: number | null
          last_enrichment_at: string | null
          newest_contact_at: string | null
          organization_id: string | null
          phone_fill_rate_pct: number | null
          synced_to_bitrix: number | null
          total_api_calls: number | null
          total_contacts: number | null
          with_email: number | null
          with_phone: number | null
        }
        Relationships: []
      }
      v_sec_definer_anon_grants: {
        Row: {
          checked_at: string | null
          function_args: string | null
          function_name: unknown
          grantee_role: unknown
          privilege_type: string | null
          risk_level: string | null
          schema_name: unknown
        }
        Relationships: []
      }
    }
    Functions: {
      public_api_evento_assinatura: {
        Args: { _action?: string; _key_hash: string; _table_name?: string; _url: string }
        Returns: Json
      }
      public_api_evento_desassinatura: {
        Args: { _id: string; _key_hash: string }
        Returns: Json
      }
      public_api_evento_disparar_teste: { Args: { _key_hash: string }; Returns: Json }
      public_api_eventos_zapier: {
        Args: { _action?: string; _after?: string; _key_hash: string; _limit?: number; _table_name?: string }
        Returns: Json
      }
      public_api_url_publica: { Args: { _url: string }; Returns: boolean }
      audit_stream_commit: {
        Args: {
          _duration_ms: number
          _error: string
          _http_status: number
          _last_created_at: string
          _last_id: string
          _row_count: number
          _status: string
          _stream_id: string
          _window_from: string
          _window_to: string
        }
        Returns: string
      }
      audit_stream_fetch: {
        Args: { _limit?: number; _stream_id: string }
        Returns: {
          action: string
          actor_id: string
          created_at: string
          id: string
          metadata: Json
          new_data: Json
          old_data: Json
          organization_id: string
          record_id: string
          table_name: string
        }[]
      }
      audit_stream_secret: { Args: { _stream_id: string }; Returns: string }
      authenticate_api_key: {
        Args: { _key_hash: string; _limit?: number }
        Returns: {
          allowed: boolean
          current_count: number
          key_id: string
          organization_id: string
          prefix: string
          reset_at: string
          scopes: string[]
          user_id: string
        }[]
      }
      check_api_key_rate_limit: {
        Args: { _api_key_id: string; _limit?: number }
        Returns: {
          allowed: boolean
          current_count: number
          reset_at: string
        }[]
      }
      check_auth_rate_limit: {
        Args: {
          p_identifier: string
          p_max_attempts?: number
          p_window_minutes?: number
        }
        Returns: Json
      }
      minha_quota_api: {
        Args: Record<PropertyKey, never>
        Returns: {
          organization_id: string
          plan_slug: string | null
          plan_name: string | null
          limite_por_hora: number
          override_aplicado: boolean
        }[]
      }
      check_org_credit_budget: {
        Args: { _org_id: string; _provider?: string; _units?: number }
        Returns: {
          allowed: boolean
          configured: boolean
          monthly_credit_limit: number
          period_start: string
          remaining_credits: number
          used_credits: number
        }[]
      }
      check_org_function_rate_limit: {
        Args: {
          _function_name: string
          _limit: number
          _scope_id: string
          _scope_kind: string
        }
        Returns: {
          allowed: boolean
          current_count: number
          reset_at: string
        }[]
      }
      claim_paused_workflow_run: {
        Args: { _worker_id: string }
        Returns: {
          organization_id: string
          paused_company_ids: Json
          paused_condition_false: boolean
          paused_step_index: number
          paused_variables: Json
          remaining_steps: Json
          results: Json
          run_id: string
          user_id: string
          workflow_id: string
        }[]
      }
      claim_workflow_run: {
        Args: {
          _lease_seconds?: number
          _run_id?: string
          _worker_id: string
          _workflow_id?: string
        }
        Returns: {
          attempt: number
          current_step: string | null
          organization_id: string
          run_id: string
          workflow_id: string
        }[]
      }
      complete_workflow_step: {
        Args: {
          _payload?: Json
          _run_id: string
          _step_name: string
          _worker_id: string
        }
        Returns: boolean
      }
      fail_workflow_step: {
        Args: {
          _error: string
          _retry?: boolean
          _run_id: string
          _step_name: string
          _worker_id: string
        }
        Returns: boolean
      }
      finish_workflow_run: {
        Args: { _run_id: string; _worker_id: string }
        Returns: boolean
      }
      heartbeat_workflow_run: {
        Args: { _lease_seconds?: number; _run_id: string; _worker_id: string }
        Returns: boolean
      }
      ipc_qualified_threshold: { Args: never; Returns: number }
      is_places_api_new_enabled: { Args: never; Returns: boolean }
      message_channel_passphrase: { Args: never; Returns: string }
      message_channel_save: {
        Args: {
          _account_ref: string
          _channel: string
          _channel_id: string | null
          _from_number: string | null
          _name: string
          _secret: string | null
        }
        Returns: string
      }
      message_channel_secret: {
        Args: { _channel_id: string }
        Returns: {
          account_ref: string
          channel: string
          from_number: string | null
          id: string
          is_active: boolean
          name: string
          organization_id: string
          secret_plain: string
        }[]
      }
      my_deletion_dsar_status: {
        Args: never
        Returns: {
          atendido_em: string | null
          criado_em: string | null
          dias_restantes: number | null
          organization_name: string
          prazo_em: string | null
          request_id: string
          request_type: string
          status: string
        }[]
      }
      public_api_list: {
        Args: {
          _key_hash: string
          _limit?: number
          _name?: string
          _offset?: number
          _sector?: string
          _table_name: string
        }
        Returns: Json
      }
      read_client_error_summary: {
        Args: {
          _org_id: string
          _horas?: number
          _limite?: number
        }
        Returns: {
          fingerprint: string
          message: string
          ocorrencias: number
          orgs_afetadas: number
          origem: string
          primeira_em: string
          ultima_em: string
          ultima_url: string | null
          usuarios_afetados: number
        }[]
      }
      read_login_attempts: {
        Args: {
          _deslocamento?: number
          _horas?: number
          _limite?: number
          _org_id: string
          _resultado?: string
        }
        Returns: {
          conta_existe: boolean
          criado_em: string
          email: string
          id: string
          ip: string
          metodo: string
          repeticoes: number
          resultado: string
          total_bloqueado: number
          total_falha: number
          total_sucesso: number
          ultima_em: string
          user_agent: string
        }[]
      }
      lixeira_listar: {
        Args: {
          _coluna_rotulo: string
          _limite?: number
          _org_id: string
          _tabela: string
        }
        Returns: {
          deleted_at: string
          id: string
          rotulo: string
        }[]
      }
      lixeira_restaurar: {
        Args: { _id: string; _org_id: string; _tabela: string }
        Returns: number
      }
      lixeira_excluir_definitivo: {
        Args: { _id: string; _org_id: string; _tabela: string }
        Returns: number
      }
      reatribuir_registros: {
        Args: { p_de: string; p_org: string; p_para: string }
        Returns: Json
      }
      registrar_exportacao: {
        Args: { _linhas?: number; _org_id: string; _tela: string }
        Returns: undefined
      }
      registrar_tentativa_login: {
        Args: {
          p_bloqueada?: boolean
          p_bloqueio_por_ip?: boolean
          p_email: string
          p_ip: string
          p_user_agent: string
        }
        Returns: undefined
      }
      set_places_api_new_flag: {
        Args: { _enabled: boolean }
        Returns: {
          config: Json | null
          created_at: string
          flag_key: string
          id: string
          is_enabled: boolean
          organization_id: string | null
          updated_at: string
        }
      }
      get_survey_by_token: { Args: { _token: string }; Returns: Json }
      submit_survey_response: {
        Args: {
          _comment?: string
          _score: number
          _token: string
        }
        Returns: Json
      }
      dismiss_retry_advisory: {
        Args: { _advisory_id: string }
        Returns: {
          applied_at: string | null
          applied_by: string | null
          applied_scope: string | null
          candidate_dlq_rate: number
          candidate_policy: Json
          candidate_success_rate: number
          confidence: number
          created_at: string
          current_policy: Json
          dismissed_at: string | null
          id: string
          improvement_pp: number
          notes: string | null
          observed_success_rate: number
          organization_id: string | null
          previous_policy: Json | null
          queue_kind: string
          rolled_back_at: string | null
          rolled_back_by: string | null
          sample_size: number
        }
        SetofOptions: {
          from: "*"
          to: "retry_policy_advisories"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      duplicate_email_template: {
        Args: { _template_id: string; _name?: string | null }
        Returns: string
      }
      mark_email_template_used: {
        Args: { _template_id: string }
        Returns: undefined
      }
      get_public_status: { Args: Record<string, never>; Returns: Json }
      get_warmup_slot: {
        Args: { _org_id: string; _campaign_id: string }
        Returns: {
          allowed: boolean
          daily_limit: number | null
          emails_sent_today: number
          remaining: number | null
          current_day: number | null
          reason: string
        }[]
      }
      consume_warmup_slot: {
        Args: { _campaign_id: string; _count: number }
        Returns: undefined
      }
      contar_registros_do_membro: {
        Args: { p_de: string; p_org: string }
        Returns: Json
      }
      get_public_uptime: {
        Args: { _days?: number }
        Returns: {
          day: string
          events: number
          failures: number
          uptime_pct: number | null
        }[]
      }
      accept_org_invite: { Args: { _token: string }; Returns: string }
      get_my_ip_status: { Args: Record<string, never>; Returns: Json }
      get_my_ip_access: { Args: Record<string, never>; Returns: Json }
      ip_in_cidr: { Args: { _cidr: string; _ip: string }; Returns: boolean }
      is_ip_allowed: { Args: { _ip: string; _org_id: string }; Returns: boolean }
      touch_last_known_ip: { Args: Record<string, never>; Returns: undefined }
      list_my_sessions: { Args: Record<string, never>; Returns: { id: string; created_at: string; updated_at: string; user_agent: string; ip: string; is_current: boolean }[] }
      dismiss_next_best_action: { Args: { _id: string }; Returns: boolean }
      list_next_best_actions: {
        Args: { _org_id: string; _limit?: number; _include_dismissed?: boolean }
        Returns: {
          id: string
          deal_id: string
          deal_title: string
          deal_value: number
          stage_name: string
          stakeholder_id: string
          stakeholder_name: string
          stakeholder_email: string
          stakeholder_phone: string
          stakeholder_linkedin: string
          action_type: string
          channel: string
          priority: number
          reason: string
          days_since_contact: number
          win_probability: number
          suggested_at: string
          dismissed_at: string
        }[]
      }
      nba_recommend: {
        Args: { _days_since: number; _win_prob: number; _has_email: boolean; _has_phone: boolean; _has_linkedin: boolean }
        Returns: Json
      }
      refresh_next_best_actions: { Args: { _org_id: string }; Returns: number }
      revoke_my_session: { Args: { _session_id: string }; Returns: boolean }
      revoke_other_sessions: { Args: Record<string, never>; Returns: number }
      audit_log_facets: { Args: { _org_id: string }; Returns: Json }
      count_audit_logs: {
        Args: {
          _action?: string
          _actor_id?: string
          _from?: string
          _org_id: string
          _table_name?: string
          _to?: string
        }
        Returns: number
      }
      exposicao_de_visitante: { Args: Record<PropertyKey, never>; Returns: Json }
      export_audit_logs: {
        Args: {
          _action?: string
          _actor_id?: string
          _after_created_at?: string
          _after_id?: string
          _from?: string
          _limit?: number
          _org_id: string
          _table_name?: string
          _to?: string
        }
        Returns: {
          id: string
          organization_id: string
          actor_id: string
          action: string
          table_name: string
          record_id: string
          old_data: Json
          new_data: Json
          metadata: Json
          created_at: string
        }[]
      }
      create_dsar_request: {
        Args: {
          _legal_basis?: string
          _notes?: string
          _org_id: string
          _request_type: string
          _subject_email: string
          _subject_handles?: string[]
          _subject_name?: string
          _subject_urls?: string[]
          _subject_user_id?: string
        }
        Returns: string
      }
      dsar_sla_alerts: {
        Args: { _org_id: string; _within_days?: number }
        Returns: {
          days_remaining: number
          due_at: string
          id: string
          is_overdue: boolean
          request_type: string
          subject_email: string
        }[]
      }
      dsar_token: { Args: { _value: string }; Returns: string }
      admin_mfa_policy: { Args: never; Returns: Json }
      org_mfa_policy: { Args: { p_org_id: string }; Returns: Json }
      set_org_mfa_required: { Args: { p_org_id: string; p_required: boolean }; Returns: Json }
      org_cnpj_auto_enrich: { Args: { p_org_id: string }; Returns: Json }
      set_org_cnpj_auto_enrich: { Args: { p_org_id: string; p_enabled: boolean }; Returns: Json }
      admin_listar_papeis_globais: {
        Args: never
        Returns: { user_id: string; email: string; roles: string[] }[]
      }
      admin_conceder_papel_global: {
        Args: { p_user_id: string; p_role: Database["public"]["Enums"]["app_role"] }
        Returns: Json
      }
      admin_revogar_papel_global: {
        Args: { p_user_id: string; p_role: Database["public"]["Enums"]["app_role"] }
        Returns: Json
      }
      admin_salvar_novidade: {
        Args: {
          p_slug: string
          p_title: string
          p_body?: string
          p_category?: string
          p_version?: string | null
          p_published_at?: string | null
        }
        Returns: Database["public"]["Tables"]["changelog_entries"]["Row"]
      }
      admin_apagar_novidade: { Args: { p_id: string }; Returns: Json }
      dashboard_sparklines: { Args: { p_org_id: string; p_dias?: number }; Returns: Json }
      company_facet_counts: { Args: { p_org_id: string }; Returns: Json }
      cron_http_resumo: {
        Args: { p_horas?: number }
        Returns: {
          jobname: string
          chamadas: number
          falhas: number
          timeouts: number
          ultimo_status: number | null
          ultimo_erro: string | null
          ultima_chamada: string | null
          ultima_falha: string | null
        }[]
      }
      cancel_account_deletion: { Args: never; Returns: Json }
      my_account_deletion_request: { Args: never; Returns: Json }
      org_credit_budget_status: {
        Args: { _org_id: string; _provider?: string }
        Returns: {
          configured: boolean
          exceeded: boolean
          monthly_credit_limit: number
          period_start: string
          remaining_credits: number
          updated_at: string
          used_credits: number
        }[]
      }
      request_account_deletion: {
        Args: { _confirmation: string; _reason?: string }
        Returns: Json
      }
      set_org_credit_budget: {
        Args: { _monthly_credit_limit: number | null; _org_id: string; _provider?: string }
        Returns: {
          configured: boolean
          exceeded: boolean
          monthly_credit_limit: number
          period_start: string
          remaining_credits: number
          updated_at: string
          used_credits: number
        }[]
      }
      set_require_admin_mfa_flag: { Args: { _enabled: boolean }; Returns: Json }
      erase_subject_data: {
        Args: {
          _org_id: string
          _reason?: string
          _subject_email: string
          _subject_user_id?: string
          _subject_handles?: string[]
          _subject_urls?: string[]
        }
        Returns: Json
      }
      export_subject_data: {
        Args: {
          _org_id: string
          _subject_email: string
          _subject_user_id?: string
          _subject_handles?: string[]
          _subject_urls?: string[]
        }
        Returns: Json
      }
      fulfill_dsar_request: {
        Args: { _notes?: string; _org_id: string; _request_id: string }
        Returns: Json
      }
      list_dsar_requests: {
        Args: { _org_id: string }
        Returns: {
          completed_at: string
          days_remaining: number
          due_at: string
          id: string
          is_overdue: boolean
          legal_basis: string
          notes: string
          request_type: string
          requested_at: string
          result_summary: Json
          status: string
          subject_email: string
          subject_name: string
        }[]
      }
      list_pii_rules: {
        Args: { _org_id: string }
        Returns: {
          action: string
          category: string
          enabled: boolean
        }[]
      }
      pii_active_rules: {
        Args: { _org_id: string }
        Returns: {
          action: string
          category: string
        }[]
      }
      pii_apply_category: {
        Args: { _action: string; _category: string; _value: string }
        Returns: string
      }
      pii_hash: { Args: { _value: string }; Returns: string }
      pii_redact_jsonb: {
        Args: { _data: Json; _org_id: string }
        Returns: Json
      }
      pii_redact_text: {
        Args: { _org_id: string; _value: string }
        Returns: string
      }
      pii_regex: { Args: { _category: string }; Returns: string }
      pii_scan: {
        Args: { _org_id: string }
        Returns: {
          category: string
          column_name: string
          rows_total: number
          rows_with_pii: number
          table_name: string
        }[]
      }
      read_audit_logs_safe: {
        Args: {
          _action?: string
          _from?: string
          _limit?: number
          _offset?: number
          _org_id: string
          _tables?: string[]
          _to?: string
        }
        Returns: {
          action: string
          actor_id: string
          created_at: string
          id: string
          metadata: Json
          new_data: Json
          old_data: Json
          organization_id: string
          record_id: string
          table_name: string
          total_count: number
          trace_id: string
        }[]
      }
      set_pii_rule: {
        Args: {
          _action?: string
          _category: string
          _enabled?: boolean
          _org_id: string
        }
        Returns: boolean
      }
      advance_recipient_step: {
        Args: {
          _completed: boolean
          _error?: string
          _next_action_at: string
          _next_step: number
          _recipient_id: string
        }
        Returns: undefined
      }
      api_latency_percentiles: {
        Args: { _hours?: number; _path?: string }
        Returns: {
          avg_error_rate: number
          bucket: string
          p50_ms: number
          p95_ms: number
          p99_ms: number
          path: string
          samples: number
        }[]
      }
      api_latency_stats: {
        Args: { _hours?: number; _incluir_internos?: boolean; _limit?: number }
        Returns: {
          avg_ms: number
          error_rate: number
          errors: number
          max_ms: number
          p50_ms: number
          p95_ms: number
          p99_ms: number
          path: string
          requests: number
        }[]
      }
      api_latency_trend: {
        Args: {
          _bucket_minutes?: number
          _hours?: number
          _incluir_internos?: boolean
        }
        Returns: {
          bucket: string
          error_rate: number
          errors: number
          p50_ms: number
          p95_ms: number
          requests: number
        }[]
      }
      apollo_cache_get: { Args: { p_key: string }; Returns: Json }
      apollo_cache_put: {
        Args: {
          p_contact_count: number
          p_domain: string
          p_key: string
          p_payload: Json
          p_status: string
          p_ttl_seconds: number
        }
        Returns: undefined
      }
      apollo_rate_consume: { Args: never; Returns: Json }
      apollo_rate_disable: {
        Args: { p_reason: string; p_seconds: number }
        Returns: undefined
      }
      apply_retry_advisory: {
        Args: { _advisory_id: string }
        Returns: {
          organization_id: string
          policy: Json
          source_advisory_id: string | null
          updated_at: string
          updated_by: string | null
        }
        SetofOptions: {
          from: "*"
          to: "org_retry_policies"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      apply_sla_recommendation: {
        Args: { p_hours?: number; p_queue_kind: string }
        Returns: {
          auto_tune: boolean
          created_at: string
          last_applied_at: string | null
          queue_kind: string
          sla_seconds: number
          source: string
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "queue_sla_defaults"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      audit_stream_save: {
        Args: {
          _auth_header_name: string
          _auth_value: string | null
          _endpoint_url: string
          _filters_actions: string[]
          _filters_tables: string[]
          _format: string
          _name: string
          _stream_id: string | null
        }
        Returns: string
      }
      audit_stream_set_active: {
        Args: { _active: boolean; _stream_id: string }
        Returns: undefined
      }
      audit_stream_delete: {
        Args: { _stream_id: string }
        Returns: undefined
      }
      auto_tune_queue_slas: {
        Args: { p_hours?: number; p_min_drift_pct?: number }
        Returns: {
          applied: boolean
          new_sla_seconds: number
          old_sla_seconds: number
          queue_kind: string
          reason: string
        }[]
      }
      can_access: {
        Args: {
          _action?: string
          _org_id: string
          _resource: string
          _user_id: string
        }
        Returns: boolean
      }
      campaign_ab_stats: {
        Args: { _campaign_id: string }
        Returns: {
          bounced: number
          click_rate: number
          clicked: number
          is_significant: boolean
          is_winner: boolean
          lift_pct: number | null
          open_rate: number
          opened: number
          p_value: number | null
          recipients: number
          replied: number
          reply_rate: number
          sent: number
          variant: string
        }[]
      }
      campaign_step_stats: {
        Args: { _campaign_id: string }
        Returns: {
          step_index: number
          enviados: number
          abertos: number
          clicados: number
          respondidos: number
          continuou: number
          open_rate: number | null
          click_rate: number | null
          reply_rate: number | null
          continue_rate: number | null
        }[]
      }
      capture_api_latency_snapshots: {
        Args: { _hours?: number }
        Returns: number
      }
      capture_circuit_breaker_snapshots: { Args: never; Returns: number }
      capture_db_health_snapshot: {
        Args: never
        Returns: {
          active_connections: number
          cache_hit_ratio: number
          captured_at: string
          commits: number
          connection_pct: number
          db_size_bytes: number
          deadlocks: number
          id: string
          longest_query_secs: number
          max_connections: number
          postmaster_start: string
          restart_detected: boolean
          rollbacks: number
        }
        SetofOptions: {
          from: "*"
          to: "db_health_snapshots"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      capture_dlq_health_snapshots: { Args: never; Returns: number }
      capture_sla_snapshot: { Args: { p_hours?: number }; Returns: number }
      capture_web_dlq_health_snapshots: { Args: never; Returns: number }
      check_oracle_rate_limit: {
        Args: { _action?: string; _limit?: number; _organization_id: string }
        Returns: {
          allowed: boolean
          current_count: number
          reset_at: string
        }[]
      }
      claim_instagram_job: {
        Args: { p_batch_size?: number; p_worker_id: string }
        Returns: {
          attempt: number
          config_hash: string
          correlation_id: string | null
          created_at: string
          created_by: string | null
          id: string
          last_error: string | null
          locked_at: string | null
          locked_by: string | null
          max_attempts: number
          next_run_at: string
          organization_id: string
          params: Json
          priority: number
          sla_seconds: number | null
          status: string
          target_type: string
          target_value: string
          trace_id: string
          updated_at: string
        }[]
        SetofOptions: {
          from: "*"
          to: "instagram_scrape_queue"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      claim_instagram_tasks: {
        Args: { _limit?: number; _organization_id?: string; _worker?: string }
        Returns: {
          attempt: number
          config_hash: string
          correlation_id: string | null
          created_at: string
          created_by: string | null
          id: string
          last_error: string | null
          locked_at: string | null
          locked_by: string | null
          max_attempts: number
          next_run_at: string
          organization_id: string
          params: Json
          priority: number
          sla_seconds: number | null
          status: string
          target_type: string
          target_value: string
          trace_id: string
          updated_at: string
        }[]
        SetofOptions: {
          from: "*"
          to: "instagram_scrape_queue"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      claim_scrape_tasks: {
        Args: { _limit?: number; _worker?: string }
        Returns: {
          attempts: number
          base_delay_secs: number
          created_at: string
          id: string
          last_error: string | null
          locked_at: string | null
          locked_by: string | null
          max_attempts: number
          max_delay_secs: number
          next_run_at: string
          organization_id: string
          payload: Json
          payload_hash: string | null
          priority: number
          scrape_job_id: string | null
          sla_seconds: number | null
          source: string
          status: Database["public"]["Enums"]["scrape_queue_status"]
          updated_at: string
          user_id: string
        }[]
        SetofOptions: {
          from: "*"
          to: "scrape_queue"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      claim_web_scrape_tasks: {
        Args: { _limit?: number; _worker?: string }
        Returns: {
          attempts: number
          config_hash: string
          created_at: string
          extract_schema: Json | null
          extract_schema_hash: string | null
          formats: string[]
          id: string
          last_error: string | null
          locked_at: string | null
          locked_by: string | null
          max_attempts: number
          max_bytes: number
          next_run_at: string
          organization_id: string
          priority: number
          result_id: string | null
          sla_seconds: number | null
          status: Database["public"]["Enums"]["web_scrape_status"]
          trace_id: string
          updated_at: string
          url: string
          user_id: string
          wait_for_ms: number
        }[]
        SetofOptions: {
          from: "*"
          to: "web_scrape_queue"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      cnpj_claim_enrich_jobs: {
        Args: { _limit?: number }
        Returns: {
          attempts: number
          cnpj: string
          created_at: string
          id: string
          last_error: string | null
          max_attempts: number
          next_retry_at: string
          requested_by: string | null
          result: Json | null
          source: string | null
          status: string
          updated_at: string
        }[]
        SetofOptions: {
          from: "*"
          to: "cnpj_enrich_queue"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      cnpj_reserve_rate_slot: {
        Args: { _limit_per_minute: number; _source: string }
        Returns: boolean
      }
      complete_scrape_task: { Args: { _id: string }; Returns: undefined }
      complete_web_scrape_task: {
        Args: { _id: string; _result_id?: string }
        Returns: undefined
      }
      compute_deal_prediction: {
        Args: { _deal_id: string }
        Returns: {
          win_probability: number
          predicted_close_date: string
          weighted_value: number
          drivers: Json
        }[]
      }
      compute_lead_score: {
        Args: { _stakeholder_id: string }
        Returns: {
          score: number
          tier: string
          signals: Json
        }[]
      }
      compute_sla_backoff: {
        Args: { p_attempt: number; p_sla_seconds: number }
        Returns: string
      }
      count_recent_org_violations: {
        Args: { _window_minutes?: number }
        Returns: {
          distinct_actors: number
          distinct_correlations: number
          organization_id: string
          top_tables: Json
          violation_count: number
        }[]
      }
      create_default_deal_stages: {
        Args: { _user_id: string }
        Returns: undefined
      }
      decide_ab_winner: { Args: { _campaign_id: string }; Returns: string }
      default_org_for_current_user: { Args: never; Returns: string }
      default_sla_seconds: { Args: { _queue_kind: string }; Returns: number }
      default_role_permissions: {
        Args: never
        Returns: {
          can_create: boolean
          can_delete: boolean
          can_manage: boolean
          can_update: boolean
          can_view: boolean
          resource: string
          role: Database["public"]["Enums"]["app_role"]
        }[]
      }
      defer_scrape_task: {
        Args: { _delay_secs?: number; _id: string; _reason?: string }
        Returns: Database["public"]["Enums"]["scrape_queue_status"]
      }
      defer_web_scrape_task: {
        Args: { _delay_secs?: number; _id: string; _reason?: string }
        Returns: undefined
      }
      dlq_health_metrics: {
        Args: never
        Returns: {
          added_last_24h: number
          oldest_pending_age_secs: number
          pending_items: number
          replayed_items: number
          replayed_last_24h: number
          total_items: number
        }[]
      }
      dlq_health_trend: {
        Args: { _hours?: number }
        Returns: {
          captured_at: string
          oldest_pending_age_secs: number
          pending_items: number
          replayed_items: number
          total_items: number
        }[]
      }
      dlq_purge_stale_network_errors: {
        Args: { _days?: number }
        Returns: number
      }
      dlq_top_reasons: {
        Args: { _limit?: number }
        Returns: {
          failure_reason: string
          first_seen: string
          last_seen: string
          occurrences: number
          sample_error: string
        }[]
      }
      enqueue_scrape_task: {
        Args: {
          _max_attempts?: number
          _payload?: Json
          _priority?: number
          _scrape_job_id: string
          _source?: string
        }
        Returns: string
      }
      enrichment_cost_summary: {
        Args: { _days?: number }
        Returns: {
          provider: string
          capability: string
          runs: number
          hits: number
          misses: number
          errors: number
          hit_rate: number
          cost_estimated: number
          cost_actual: number
          avg_latency_ms: number
          last_run_at: string
        }[]
      }
      enrichment_funnel_counts: {
        Args: never
        Returns: {
          enriched: number
          high_score: number
          qualified: number
          total: number
        }[]
      }
      evaluate_api_latency_alerts: {
        Args: {
          _consecutive?: number
          _cooldown_hours?: number
          _p95_critical_ms?: number
        }
        Returns: number
      }
      evaluate_circuit_breaker_alerts: { Args: never; Returns: number }
      evaluate_dlq_alerts: {
        Args: {
          _consecutive?: number
          _cooldown_hours?: number
          _pending_critical?: number
        }
        Returns: number
      }
      evaluate_org_violation_alerts: {
        Args: never
        Returns: {
          cooldown_minutes: number
          distinct_actors: number
          distinct_correlations: number
          last_alert_at: string
          organization_id: string
          threshold: number
          top_tables: Json
          violation_count: number
          window_minutes: number
        }[]
      }
      evaluate_partition_policies: {
        Args: never
        Returns: {
          advisory_created: boolean
          breached: boolean
          live_rows: number
          table_name: string
          total_bytes: number
        }[]
      }
      evaluate_vault_cookie_alerts: { Args: never; Returns: number }
      fail_scrape_task: {
        Args: { _error: string; _id: string; _transient?: boolean }
        Returns: Database["public"]["Enums"]["scrape_queue_status"]
      }
      fail_web_scrape_task: {
        Args: {
          _error: string
          _failure_reason?: string
          _id: string
          _transient?: boolean
        }
        Returns: string
      }
      fn_lusha_contact_cache_lookup: {
        Args: { p_linkedin_url: string; p_organization_id?: string }
        Returns: {
          bitrix_card_id: string | null
          bitrix_contact_id: string | null
          company_email_domain: string | null
          company_id: string | null
          company_linkedin_followers: number | null
          company_linkedin_url: string | null
          company_locations: Json | null
          company_type: string | null
          confidence_score: number | null
          contact_source: string
          created_at: string
          data_freshness_ttl: number
          dedup_hash: string | null
          department_en: string | null
          department_pt: string | null
          email: string | null
          email_source: string | null
          enrichment_attempts: number
          enrichment_status: string
          first_name: string | null
          full_name: string
          has_email: boolean | null
          has_phone: boolean | null
          id: string
          is_duplicate: boolean
          job_title: string | null
          last_enriched_at: string | null
          last_error: string | null
          last_recheck_at: string | null
          linkedin_awards: string[] | null
          linkedin_certifications: string[] | null
          linkedin_connections_count: number | null
          linkedin_courses: string[] | null
          linkedin_followers_count: number | null
          linkedin_public_id: string | null
          linkedin_skills: string[] | null
          linkedin_url: string | null
          lusha_company_lid: string | null
          lusha_company_name: string
          lusha_popularity_tier: string | null
          n8n_execution_id: string | null
          n8n_workflow_id: string | null
          organization_id: string
          phone_formatted: string | null
          phone_raw: string | null
          phone_source: string | null
          raw_leadcontact_email: Json
          raw_leadcontact_phone: Json
          raw_lusha_payload: Json
          seniority: string | null
          session_id: string | null
          stakeholder_id: string | null
          updated_at: string
          user_id: string
          x_url: string | null
        }[]
        SetofOptions: {
          from: "*"
          to: "lusha_contacts"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      fn_lusha_contact_mark_cache_hit: {
        Args: { p_id: string }
        Returns: undefined
      }
      fn_lux_cache_gate: {
        Args: { p_linkedin_url: string; p_organization_id?: string }
        Returns: Json
      }
      fn_lux_cache_stats: {
        Args: { p_organization_id?: string }
        Returns: {
          metric: string
          value: number
        }[]
      }
      fn_lux_enrichment_gate: {
        Args: { p_linkedin_url: string; p_organization_id: string }
        Returns: Json
      }
      fn_lux_save_enriched_contact: {
        Args: {
          p_dedup_hash?: string
          p_enrichment_status: string
          p_full_name: string
          p_has_email?: boolean
          p_has_phone?: boolean
          p_linkedin_url: string
          p_lusha_company_name: string
          p_organization_id: string
          p_raw_payload?: Json
          p_session_id?: string
          p_user_id: string
        }
        Returns: {
          contact_id: string
          enrichment_status: string
          was_created: boolean
        }[]
      }
      fn_mark_contact_rechecked: {
        Args: { p_enrichment_status?: string; p_id: string }
        Returns: boolean
      }
      fn_web_scrape_regression_check: {
        Args: { _threshold?: number }
        Returns: {
          alerted: boolean
          delta: number
          organization_id: string
          success_24h: number
          success_7d: number
        }[]
      }
      company_analytics_summary: {
        Args: { _org_id: string }
        Returns: {
          avg_ipc: number
          enriched_companies: number
          enriched_pct: number
          top_sector: string
          total_companies: number
          with_email: number
          with_phone: number
          with_website: number
        }[]
      }
      company_growth_trend: {
        Args: { _months?: number; _org_id: string }
        Returns: {
          enriched_companies: number
          month_start: string
          new_companies: number
        }[]
      }
      company_ipc_distribution: {
        Args: { _org_id: string }
        Returns: {
          bucket: string
          bucket_pos: number
          total: number
        }[]
      }
      company_sector_distribution: {
        Args: { _limit?: number; _org_id: string }
        Returns: {
          pct: number
          sector: string
          total: number
        }[]
      }
      company_source_distribution: {
        Args: { _limit?: number; _org_id: string }
        Returns: {
          enriched: number
          source: string
          total: number
        }[]
      }
      get_dashboard_stats: { Args: { p_org_id: string }; Returns: Json }
      get_sector_summary: {
        Args: { p_user_id: string }
        Returns: {
          count: number
          sector: string
        }[]
      }
      has_org_role: {
        Args: {
          _min_role: Database["public"]["Enums"]["app_role"]
          _org_id: string
          _user_id: string
        }
        Returns: boolean
      }
      generate_scim_token: {
        Args: { p_org_id: string }
        Returns: string
      }
      excluir_workspace: {
        Args: { p_confirmacao: string; p_org: string }
        Returns: Json
      }
      transferir_propriedade: {
        Args: { p_novo_dono: string; p_org: string }
        Returns: Json
      }
      verify_scim_token: {
        Args: { p_org_id: string; p_token: string }
        Returns: boolean
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_org_member: {
        Args: { _org_id: string; _user_id: string }
        Returns: boolean
      }
      log_automation_event: {
        Args: {
          _attempt?: number
          _correlation_id?: string
          _duration_ms?: number
          _error_detail?: string
          _failure_reason?: string
          _http_status?: number
          _level?: string
          _max_attempts?: number
          _message?: string
          _metadata?: Json
          _organization_id: string
          _phase: string
          _queue_task_id?: string
          _run_id?: string
          _scrape_job_id?: string
          _source?: string
          _status: string
          _step_index?: number
          _step_name?: string
          _transient?: boolean
          _worker_id?: string
          _workflow_id?: string
        }
        Returns: string
      }
      limpar_restos_de_empresa_apagada: {
        Args: { _confirmar?: boolean }
        Returns: Json
      }
      org_member_last_ips: {
        Args: { _org_id: string }
        Returns: {
          user_id: string
          nome: string
          papel: string
          last_known_ip: string | null
        }[]
      }
      pg_catalog_rls_tables: {
        Args: never
        Returns: {
          table_name: string
        }[]
      }
      pg_columns_for_insert: {
        Args: { _table_name: string }
        Returns: {
          column_default: string
          column_name: string
          data_type: string
          has_default: boolean
          is_nullable: boolean
          udt_name: string
        }[]
      }
      pg_net_health: {
        Args: { _window_hours?: number }
        Returns: {
          backlog_pending: number
          error_count: number
          error_rate_pct: number
          p95_latency_ms: number
          total_requests: number
        }[]
      }
      pg_net_watchdog_should_notify: {
        Args: { _admin_id: string; _cooldown_minutes?: number }
        Returns: boolean
      }
      pg_net_watchdog_try_lock: { Args: never; Returns: boolean }
      prune_api_latency_snapshots: { Args: never; Returns: number }
      prune_api_request_logs: {
        Args: { retention_days?: number }
        Returns: number
      }
      prune_audit_logs: { Args: { retention_days?: number }; Returns: number }
      prune_auth_rate_limits: { Args: never; Returns: undefined }
      prune_automation_execution_logs: {
        Args: { retention_days?: number }
        Returns: number
      }
      prune_campaign_events: {
        Args: { retention_days?: number }
        Returns: number
      }
      prune_dlq_health_snapshots: { Args: never; Returns: number }
      prune_email_sync_log: {
        Args: { retention_days?: number }
        Returns: number
      }
      prune_scheduled_report_runs: {
        Args: { _retention_days?: number }
        Returns: number
      }
      prune_pg_net_health_snapshots: {
        Args: { retention_days?: number }
        Returns: number
      }
      purge_dead_letter: {
        Args: {
          _replayed_retention_days?: number
          _stale_retention_days?: number
        }
        Returns: number
      }
      purge_soft_deleted: { Args: never; Returns: undefined }
      reap_stuck_queue_tasks: {
        Args: { p_stale_after_seconds?: number }
        Returns: {
          duration_ms: number | null
          id: string
          instagram_dead: number
          instagram_requeued: number
          ran_at: string
          scrape_dead: number
          scrape_requeued: number
          stale_after_seconds: number
          web_dead: number
          web_requeued: number
        }
        SetofOptions: {
          from: "*"
          to: "qa_reaper_runs"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      record_campaign_event: {
        Args: {
          _event_type: string
          _ip: string
          _recipient_id: string
          _ua: string
          _url: string
        }
        Returns: string
      }
      record_campaign_reply: {
        Args: {
          _body: string
          _email_account_id: string
          _from_email: string
          _from_name: string
          _in_reply_to: string
          _provider: string
          _provider_message_id: string
          _received_at: string
          _snippet: string
          _subject: string
          _thread_id: string
        }
        Returns: string
      }
      record_org_violation: {
        Args: { _expected_org: string | null; _payload: Json }
        Returns: undefined
      }
      record_places_api_call: {
        Args: { _calls?: number; _organization_id: string; _tier: string }
        Returns: undefined
      }
      record_vault_cookie_snapshots: {
        Args: { _payload: Json }
        Returns: number
      }
      refresh_deal_prediction: {
        Args: { _deal_id: string }
        Returns: Database["public"]["Tables"]["deal_predictions"]["Row"]
      }
      refresh_lead_score: {
        Args: { _stakeholder_id: string }
        Returns: Database["public"]["Tables"]["lead_scores"]["Row"]
      }
      lead_score_modelo_ativo: {
        Args: { _org_id: string }
        Returns: {
          acuracia: number | null
          amostra_n: number
          ativo: boolean
          criado_por: string | null
          escala: Json | null
          id: string
          limiar: number
          negativos: number
          organization_id: string
          pesos: Json
          positivos: number
          treinado_em: string
          versao: string
        } | null
      }
      treinar_lead_score_modelo: {
        Args: { _org_id: string }
        Returns: {
          acuracia: number | null
          amostra_n: number
          ativo: boolean
          criado_por: string | null
          escala: Json | null
          id: string
          limiar: number
          negativos: number
          organization_id: string
          pesos: Json
          positivos: number
          treinado_em: string
          versao: string
        } | null
      }
      refresh_org_scores: {
        Args: { _org_id: string }
        Returns: {
          leads_atualizados: number
          deals_atualizados: number
        }[]
      }
      replay_dead_letter: { Args: { _dlq_id: string }; Returns: string }
      replay_dead_letter_batch: {
        Args: { _limit?: number; _organization_id?: string }
        Returns: number
      }
      replay_instagram_dead_letter_batch: {
        Args: {
          p_actor?: string
          p_dlq_ids?: string[]
          p_limit?: number
          p_organization_id?: string
          p_reason?: string
        }
        Returns: Json
      }
      replay_web_dead_letter_batch:
        | {
            Args: { _limit?: number; _organization_id?: string }
            Returns: number
          }
        | {
            Args: {
              p_actor?: string
              p_dlq_ids?: string[]
              p_limit?: number
              p_organization_id?: string
              p_reason?: string
            }
            Returns: Json
          }
      reset_circuit_breaker: {
        Args: { _service_name: string }
        Returns: {
          failure_count: number | null
          last_failure_at: string | null
          opened_at: string | null
          reset_timeout_ms: number | null
          service_name: string
          state: string
          threshold: number | null
        }
        SetofOptions: {
          from: "*"
          to: "circuit_breakers"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      restos_de_empresa_apagada: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      rollback_retry_advisory: {
        Args: { _advisory_id: string }
        Returns: {
          organization_id: string
          policy: Json
          source_advisory_id: string | null
          updated_at: string
          updated_by: string | null
        }
        SetofOptions: {
          from: "*"
          to: "org_retry_policies"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      sla_autotune_blocked_streaks: {
        Args: never
        Returns: {
          blocked_days: number
          blocked_runs: number
          first_blocked_at: string
          last_reason: string
          queue_kind: string
        }[]
      }
      sla_compliance_stats: {
        Args: { p_hours?: number }
        Returns: {
          breach_rate: number
          breaches: number
          p50_seconds: number
          p95_seconds: number
          p99_seconds: number
          queue_kind: string
          sample_size: number
          sla_p50: number
          sla_p95: number
          with_sla: number
        }[]
      }
      sla_deadline: {
        Args: { _created_at: string; _sla_seconds: number }
        Returns: string
      }
      sla_recommendations: {
        Args: { p_hours?: number }
        Returns: {
          current_sla_p50: number
          delta_seconds: number
          p50_seconds: number
          p95_seconds: number
          queue_kind: string
          recommended_sla_seconds: number
          sample_size: number
          verdict: string
        }[]
      }
      source_quality_report: {
        Args: {
          p_bucket?: string
          p_end: string
          p_queue?: string
          p_start: string
        }
        Returns: {
          br_count: number
          br_rate: number
          bucket_start: string
          email_rate: number
          queue: string
          source: string
          suppressed: number
          suppression_rate: number
          total: number
          with_email: number
        }[]
      }
      system_recovery_health: { Args: never; Returns: Json }
      sistema_saude_atual: {
        Args: never
        Returns: {
          status: string
          last_check: string
          idade_minutos: number
          checks_atrasados: string[]
        }[]
      }
      touch_api_key: { Args: { _key_id: string }; Returns: undefined }
      verify_api_key: {
        Args: { _key_hash: string }
        Returns: {
          key_id: string
          scopes: string[]
          user_id: string
        }[]
      }
      web_dlq_health_metrics: {
        Args: never
        Returns: {
          added_last_24h: number
          oldest_pending_age_secs: number
          pending_items: number
          replayed_items: number
          replayed_last_24h: number
          total_items: number
        }[]
      }
      worker_report_batch: {
        Args: { _size: number; _worker: string }
        Returns: undefined
      }
      worker_should_run: { Args: { _worker: string }; Returns: boolean }
    }
    Enums: {
      app_role: "admin" | "manager" | "sdr" | "viewer"
      audit_action: "create" | "update" | "delete" | "execute"
      automation_status:
        | "pending"
        | "running"
        | "completed"
        | "failed"
        | "cancelled"
      campaign_status: "draft" | "active" | "paused" | "completed" | "archived"
      scrape_job_status:
        | "pending"
        | "running"
        | "working"
        | "completed"
        | "failed"
        | "cancelled"
      scrape_queue_status: "queued" | "processing" | "succeeded" | "dead"
      web_scrape_status:
        | "queued"
        | "processing"
        | "succeeded"
        | "failed"
        | "dead"
      workflow_status:
        | "draft"
        | "active"
        | "paused"
        | "completed"
        | "failed"
        | "running"
        | "archived"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "manager", "sdr", "viewer"],
      audit_action: ["create", "update", "delete", "execute"],
      automation_status: [
        "pending",
        "running",
        "completed",
        "failed",
        "cancelled",
      ],
      campaign_status: ["draft", "active", "paused", "completed", "archived"],
      scrape_job_status: [
        "pending",
        "running",
        "working",
        "completed",
        "failed",
        "cancelled",
      ],
      scrape_queue_status: ["queued", "processing", "succeeded", "dead"],
      web_scrape_status: [
        "queued",
        "processing",
        "succeeded",
        "failed",
        "dead",
      ],
      workflow_status: [
        "draft",
        "active",
        "paused",
        "completed",
        "failed",
        "running",
        "archived",
      ],
    },
  },
} as const
