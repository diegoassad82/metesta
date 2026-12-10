-- Me Testa — 011_api_grants.sql
revoke execute on function public.enforce_connection_transitions() from public, anon, authenticated;
revoke execute on function public.connections_before_insert() from public, anon, authenticated;
revoke execute on function public.connections_after_status_change() from public, anon, authenticated;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.refresh_reputation() from public, anon, authenticated;
revoke execute on function public.prevent_profile_privilege_escalation() from public, anon, authenticated;
revoke execute on function public.set_updated_at() from public, anon, authenticated;
revoke execute on function public.count_completed_deliveries(uuid) from public, anon, authenticated;
revoke execute on function public.has_active_offer_with_tc(uuid) from public, anon, authenticated;
revoke execute on function public.app_setting_int(text, integer) from public, anon, authenticated;
revoke execute on function public.available_testacoins(uuid) from public, anon, authenticated;

grant execute on function public.is_community_admin() to anon, authenticated;
grant execute on function public.is_suspended(uuid) to anon, authenticated;
grant execute on function public.can_act_as_member(uuid) to anon, authenticated;

revoke execute on function public.admin_moderate(text, text, text, text, text) from public, anon;
grant execute on function public.admin_moderate(text, text, text, text, text) to authenticated;
revoke execute on function public.my_account() from public, anon;
grant execute on function public.my_account() to authenticated;

grant select (id, full_name, city, state_uf, bio, acting_type, verification_status,
              reputation_avg, reputation_count, avatar_url, created_at)
  on public.profiles to anon, authenticated;
grant update (full_name, city, state_uf, bio, acting_type, avatar_url,
              terms_accepted_at, verification_status)
  on public.profiles to authenticated;

grant select, insert, update on public.profile_private to authenticated;

grant select on public.posts to anon, authenticated;
grant insert (id, author_id, title, post_type, category, tags, description, format, availability,
              city, state_uf, terms_accepted, testacoins_amount, validation_what_to_test,
              validation_where_fails, validation_expected_return, is_growth_contribution,
              dynamic_kind, available_now, estimated_hours, urgent_window,
              urgent_window_hours, reverse_auction)
  on public.posts to authenticated;
grant update (title, description, category, tags, is_active, available_now)
  on public.posts to authenticated;

grant select on public.connections to authenticated;
grant select on public.connections_safe to authenticated;
grant insert (id, post_id, requester_id, message, scope_summary, terms_accepted,
              testacoins_amount, estimated_hours)
  on public.connections to authenticated;
grant update (status) on public.connections to authenticated;

grant select on public.reviews to anon, authenticated;
grant insert (id, connection_id, reviewer_id, reviewee_id, rating, comment,
              had_voluntary_gratification, interest_in_job_or_partnership)
  on public.reviews to authenticated;

grant select on public.testacoin_ledger to authenticated;
grant select on public.testacoin_holds to authenticated;

grant select on public.moderation_reports to authenticated;
grant insert (id, reporter_id, target_type, target_id, reason) on public.moderation_reports to authenticated;
grant select on public.audit_log to authenticated;
