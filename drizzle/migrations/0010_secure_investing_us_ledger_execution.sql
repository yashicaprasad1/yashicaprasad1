ALTER FUNCTION public.fill_paper_order(uuid) SECURITY DEFINER;
ALTER FUNCTION public.execute_due_paper_orders() SECURITY DEFINER;
ALTER FUNCTION public.place_paper_order(text, text, text, numeric, numeric, numeric) SECURITY DEFINER;
ALTER FUNCTION public.cancel_paper_order(uuid) SECURITY DEFINER;
ALTER FUNCTION public.reset_paper_portfolio() SECURITY DEFINER;