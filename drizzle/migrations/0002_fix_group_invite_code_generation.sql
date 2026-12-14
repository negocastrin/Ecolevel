CREATE OR REPLACE FUNCTION public.create_eco_group(_name text, _description text DEFAULT '')
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _user_id uuid := (select auth.uid());
  _group_id uuid;
  _code text;
  _attempt integer := 0;
BEGIN
  IF _user_id IS NULL THEN RAISE EXCEPTION 'Entre novamente para criar um grupo.'; END IF;
  IF char_length(trim(_name)) NOT BETWEEN 3 AND 50 THEN RAISE EXCEPTION 'O nome do grupo deve ter entre 3 e 50 caracteres.'; END IF;
  IF char_length(coalesce(_description, '')) > 200 THEN RAISE EXCEPTION 'A descrição deve ter no máximo 200 caracteres.'; END IF;
  LOOP
    _attempt := _attempt + 1;
    _code := upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6));
    BEGIN
      INSERT INTO public.eco_groups (owner_id, name, description, code)
        VALUES (_user_id, trim(_name), nullif(trim(coalesce(_description, '')), ''), _code) RETURNING id INTO _group_id;
      EXIT;
    EXCEPTION WHEN unique_violation THEN
      IF _attempt >= 5 THEN RAISE EXCEPTION 'Não foi possível criar o grupo. Tente novamente.'; END IF;
    END;
  END LOOP;
  INSERT INTO public.group_members (group_id, user_id, role) VALUES (_group_id, _user_id, 'owner');
  RETURN _group_id;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.create_eco_group(text, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.create_eco_group(text, text) TO authenticated, service_role;
