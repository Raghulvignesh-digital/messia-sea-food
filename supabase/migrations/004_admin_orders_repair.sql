-- Repair for deployments where 003_admin_orders.sql was not run or the RPC cache is stale.

drop function if exists public.admin_update_order(uuid, text, text, text);
drop function if exists public.admin_update_payment(uuid, text);

create or replace function public.admin_update_order(
  p_order_id uuid,
  p_status text,
  p_payment_status text,
  p_admin_notes text default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'Not allowed';
  end if;

  if p_status not in (
    'pending', 'confirmed', 'preparing', 'ready_for_dispatch',
    'out_for_delivery', 'delivered', 'cancelled'
  ) then
    raise exception 'Invalid order status';
  end if;

  if p_payment_status not in ('unpaid', 'pending_verification', 'paid', 'failed') then
    raise exception 'Invalid payment status';
  end if;

  update public.orders
  set status = p_status,
      payment_status = p_payment_status,
      admin_notes = p_admin_notes,
      updated_at = now()
  where id = p_order_id;

  if not found then
    raise exception 'Order not found';
  end if;
end;
$$;

create or replace function public.admin_update_payment(
  p_order_id uuid,
  p_status text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'Not allowed';
  end if;

  if p_status not in ('pending_verification', 'verified', 'rejected') then
    raise exception 'Invalid payment status';
  end if;

  update public.payments
  set status = p_status,
      verified_by = case when p_status = 'verified' then auth.uid() else null end,
      verified_at = case when p_status = 'verified' then now() else null end
  where order_id = p_order_id;

  if not found then
    raise exception 'Payment not found';
  end if;

  update public.orders
  set payment_status = case
        when p_status = 'verified' then 'paid'
        when p_status = 'rejected' then 'failed'
        else 'pending_verification'
      end,
      updated_at = now()
  where id = p_order_id;
end;
$$;

revoke all on function public.admin_update_order(uuid, text, text, text) from public;
revoke all on function public.admin_update_payment(uuid, text) from public;
grant execute on function public.admin_update_order(uuid, text, text, text) to authenticated;
grant execute on function public.admin_update_payment(uuid, text) to authenticated;
