DROP POLICY "Users read their own profile" ON public.profiles;
DROP POLICY "Members read teammate profiles" ON public.profiles;
CREATE POLICY "Users read own and teammate profiles" ON public.profiles FOR SELECT TO authenticated USING (id = (select auth.uid()) OR id IN (SELECT gm.user_id FROM public.group_members gm WHERE gm.group_id IN (select public.user_group_ids())));
