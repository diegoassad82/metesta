create or replace function public.admin_profiles()
returns table (
  id uuid,
  account_role text,
  suspended_at timestamptz,
  suspension_reason text,
  terms_accepted_at timestamptz,
  testacoins_balance integer
)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.is_community_admin() then
    raise exception 'admin required';
  end if;
  return query
    select p.id, p.account_role, p.suspended_at, p.suspension_reason, p.terms_accepted_at, p.testacoins_balance
    from public.profiles p;
end;
$$;

revoke execute on function public.admin_profiles() from public, anon;
grant execute on function public.admin_profiles() to authenticated;
