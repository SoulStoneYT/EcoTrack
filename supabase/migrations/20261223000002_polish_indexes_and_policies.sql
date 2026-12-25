-- EcoTrack Stage 1 Polish: merge profiles UPDATE policies + index remaining FKs

drop policy if exists "profiles_update_own_no_role_change" on public.profiles;
drop policy if exists "profiles_update_admin" on public.profiles;

create policy "profiles_update_self_or_admin"
  on public.profiles for update to authenticated
  using (
    id = (select auth.uid())
    or (select private.current_user_role()) = 'Admin'
  )
  with check (
    (select private.current_user_role()) = 'Admin'
    or (
      id = (select auth.uid())
      and role = (select private.current_user_role())
    )
  );

create index if not exists idx_alerts_node on public.alerts(node_id);
create index if not exists idx_audit_events_actor on public.audit_events(actor_id);
create index if not exists idx_community_reports_reviewer on public.community_reports(reviewed_by);
create index if not exists idx_maintenance_technician on public.maintenance_logs(technician_id);
create index if not exists idx_remediation_approved_by on public.remediation_plans(approved_by);
create index if not exists idx_remediation_assigned_to on public.remediation_plans(assigned_to);
