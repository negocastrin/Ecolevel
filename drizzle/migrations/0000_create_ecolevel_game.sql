CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (char_length(name) BETWEEN 2 AND 60),
  xp integer NOT NULL DEFAULT 0 CHECK (xp >= 0),
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read their own profile" ON public.profiles FOR SELECT TO authenticated USING (id = (select auth.uid()));

CREATE TABLE public.missions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE,
  category text NOT NULL DEFAULT 'Pessoal' CHECK (char_length(category) BETWEEN 2 AND 30),
  title text NOT NULL CHECK (char_length(title) BETWEEN 3 AND 80),
  description text NOT NULL CHECK (char_length(description) BETWEEN 5 AND 500),
  guidance text CHECK (guidance IS NULL OR char_length(guidance) <= 500),
  xp integer NOT NULL DEFAULT 5 CHECK (xp > 0),
  archived boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.missions TO authenticated;
GRANT ALL ON public.missions TO service_role;
ALTER TABLE public.missions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read official and own missions" ON public.missions FOR SELECT TO authenticated USING (user_id IS NULL OR user_id = (select auth.uid()));
CREATE POLICY "Create own personal missions" ON public.missions FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()) AND category = 'Pessoal' AND xp = 5 AND archived = false);
CREATE POLICY "Edit own personal missions" ON public.missions FOR UPDATE TO authenticated USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()) AND category = 'Pessoal' AND xp = 5);
CREATE INDEX missions_user_archived_idx ON public.missions (user_id, archived);
CREATE INDEX missions_official_category_idx ON public.missions (category, created_at) WHERE user_id IS NULL;

CREATE TABLE public.mission_completions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  mission_id uuid NOT NULL REFERENCES public.missions(id) ON DELETE CASCADE,
  completed_on date NOT NULL DEFAULT current_date,
  xp_awarded integer NOT NULL CHECK (xp_awarded > 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, mission_id, completed_on)
);
GRANT SELECT ON public.mission_completions TO authenticated;
GRANT ALL ON public.mission_completions TO service_role;
ALTER TABLE public.mission_completions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own completions" ON public.mission_completions FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE INDEX mission_completions_user_date_idx ON public.mission_completions (user_id, completed_on DESC);
CREATE INDEX mission_completions_mission_idx ON public.mission_completions (mission_id);

CREATE TABLE public.eco_groups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (char_length(name) BETWEEN 3 AND 50),
  description text CHECK (description IS NULL OR char_length(description) <= 200),
  code text NOT NULL UNIQUE CHECK (code ~ '^[A-F0-9]{6}$'),
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.eco_groups TO authenticated;
GRANT ALL ON public.eco_groups TO service_role;
ALTER TABLE public.eco_groups ENABLE ROW LEVEL SECURITY;
CREATE INDEX eco_groups_owner_idx ON public.eco_groups (owner_id);

CREATE TABLE public.group_members (
  group_id uuid NOT NULL REFERENCES public.eco_groups(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role text NOT NULL DEFAULT 'member' CHECK (role IN ('owner', 'member')),
  joined_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (group_id, user_id)
);
GRANT SELECT ON public.group_members TO authenticated;
GRANT ALL ON public.group_members TO service_role;
ALTER TABLE public.group_members ENABLE ROW LEVEL SECURITY;
CREATE INDEX group_members_user_group_idx ON public.group_members (user_id, group_id);

CREATE OR REPLACE FUNCTION public.user_group_ids()
RETURNS SETOF uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$ SELECT group_id FROM public.group_members WHERE user_id = (select auth.uid()) $$;
REVOKE EXECUTE ON FUNCTION public.user_group_ids() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.user_group_ids() TO authenticated, service_role;

CREATE POLICY "Members read group membership" ON public.group_members FOR SELECT TO authenticated USING (user_id = (select auth.uid()) OR group_id IN (select public.user_group_ids()));
CREATE POLICY "Members read their groups" ON public.eco_groups FOR SELECT TO authenticated USING (id IN (select public.user_group_ids()));
CREATE POLICY "Members read teammate profiles" ON public.profiles FOR SELECT TO authenticated USING (id IN (SELECT gm.user_id FROM public.group_members gm WHERE gm.group_id IN (select public.user_group_ids())));

CREATE TABLE public.group_missions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id uuid NOT NULL REFERENCES public.eco_groups(id) ON DELETE CASCADE,
  title text NOT NULL CHECK (char_length(title) BETWEEN 3 AND 80),
  description text NOT NULL CHECK (char_length(description) BETWEEN 5 AND 500),
  xp integer NOT NULL DEFAULT 20 CHECK (xp BETWEEN 10 AND 50),
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.group_missions TO authenticated;
GRANT ALL ON public.group_missions TO service_role;
ALTER TABLE public.group_missions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members read group missions" ON public.group_missions FOR SELECT TO authenticated USING (group_id IN (select public.user_group_ids()));
CREATE POLICY "Owners create group missions" ON public.group_missions FOR INSERT TO authenticated WITH CHECK (group_id IN (SELECT id FROM public.eco_groups WHERE owner_id = (select auth.uid())));
CREATE INDEX group_missions_group_created_idx ON public.group_missions (group_id, created_at DESC);

CREATE TABLE public.group_completions (
  group_mission_id uuid NOT NULL REFERENCES public.group_missions(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (group_mission_id, user_id)
);
GRANT SELECT ON public.group_completions TO authenticated;
GRANT ALL ON public.group_completions TO service_role;
ALTER TABLE public.group_completions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members read group completions" ON public.group_completions FOR SELECT TO authenticated USING (group_mission_id IN (SELECT id FROM public.group_missions WHERE group_id IN (select public.user_group_ids())));
CREATE INDEX group_completions_user_idx ON public.group_completions (user_id, group_mission_id);

CREATE OR REPLACE FUNCTION public.handle_new_ecolevel_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, name)
  VALUES (NEW.id, left(coalesce(nullif(trim(NEW.raw_user_meta_data ->> 'name'), ''), 'Novo guardião'), 60));
  RETURN NEW;
END;
$$;
CREATE TRIGGER on_auth_user_created_ecolevel AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_ecolevel_user();

CREATE OR REPLACE FUNCTION public.complete_mission(_mission_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _user_id uuid := (select auth.uid());
  _mission record;
  _before integer;
  _after integer;
  _personal_count integer;
  _inserted integer;
BEGIN
  IF _user_id IS NULL THEN RAISE EXCEPTION 'Entre novamente para concluir uma missão.'; END IF;
  SELECT m.id, m.user_id, m.xp, m.archived INTO _mission FROM public.missions m
    WHERE m.id = _mission_id AND (m.user_id IS NULL OR m.user_id = _user_id) FOR UPDATE;
  IF NOT FOUND OR _mission.archived THEN RAISE EXCEPTION 'Missão não encontrada ou arquivada.'; END IF;
  SELECT xp INTO _before FROM public.profiles WHERE id = _user_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Perfil não encontrado.'; END IF;
  IF _mission.user_id IS NOT NULL THEN
    SELECT count(*) INTO _personal_count FROM public.mission_completions c
      JOIN public.missions m ON m.id = c.mission_id
      WHERE c.user_id = _user_id AND c.completed_on = current_date AND m.user_id IS NOT NULL;
    IF _personal_count >= 3 THEN RAISE EXCEPTION 'Limite de 3 missões pessoais com XP por dia atingido.'; END IF;
  END IF;
  INSERT INTO public.mission_completions (user_id, mission_id, completed_on, xp_awarded)
    VALUES (_user_id, _mission.id, current_date, _mission.xp) ON CONFLICT DO NOTHING;
  GET DIAGNOSTICS _inserted = ROW_COUNT;
  IF _inserted = 0 THEN RAISE EXCEPTION 'Você já concluiu esta missão hoje. Volte amanhã!'; END IF;
  UPDATE public.profiles SET xp = xp + _mission.xp WHERE id = _user_id RETURNING xp INTO _after;
  RETURN jsonb_build_object('xp', _after, 'gained', _mission.xp);
END;
$$;
REVOKE EXECUTE ON FUNCTION public.complete_mission(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.complete_mission(uuid) TO authenticated, service_role;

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
    _code := upper(substr(encode(gen_random_bytes(6), 'hex'), 1, 6));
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

CREATE OR REPLACE FUNCTION public.join_eco_group(_code text)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _user_id uuid := (select auth.uid());
  _group_id uuid;
BEGIN
  IF _user_id IS NULL THEN RAISE EXCEPTION 'Entre novamente para participar de um grupo.'; END IF;
  SELECT id INTO _group_id FROM public.eco_groups WHERE code = upper(trim(coalesce(_code, '')));
  IF NOT FOUND THEN RAISE EXCEPTION 'Código de grupo não encontrado.'; END IF;
  INSERT INTO public.group_members (group_id, user_id, role) VALUES (_group_id, _user_id, 'member') ON CONFLICT DO NOTHING;
  RETURN _group_id;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.join_eco_group(text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.join_eco_group(text) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.complete_group_mission(_mission_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _user_id uuid := (select auth.uid());
  _mission record;
  _after integer;
  _inserted integer;
BEGIN
  IF _user_id IS NULL THEN RAISE EXCEPTION 'Entre novamente para concluir um desafio.'; END IF;
  SELECT m.id, m.xp INTO _mission FROM public.group_missions m
    WHERE m.id = _mission_id AND m.group_id IN (select public.user_group_ids());
  IF NOT FOUND THEN RAISE EXCEPTION 'Desafio não encontrado.'; END IF;
  INSERT INTO public.group_completions (group_mission_id, user_id) VALUES (_mission.id, _user_id) ON CONFLICT DO NOTHING;
  GET DIAGNOSTICS _inserted = ROW_COUNT;
  IF _inserted = 0 THEN RAISE EXCEPTION 'Você já registrou este desafio.'; END IF;
  UPDATE public.profiles SET xp = xp + _mission.xp WHERE id = _user_id RETURNING xp INTO _after;
  RETURN jsonb_build_object('xp', _after, 'gained', _mission.xp);
END;
$$;
REVOKE EXECUTE ON FUNCTION public.complete_group_mission(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.complete_group_mission(uuid) TO authenticated, service_role;

INSERT INTO public.missions (user_id, category, title, description, guidance, xp) VALUES
(NULL,'Água','Economizar água no banho','Reduza o tempo do banho e feche o chuveiro enquanto se ensaboa.','Use um timer de 5 minutos e feche o registro ao usar sabonete e shampoo.',15),
(NULL,'Resíduos','Separar corretamente os resíduos','Separe lixo reciclável do orgânico e do rejeito em casa ou na escola.','Lave embalagens recicláveis rapidamente e descarte cada tipo na lixeira correta.',20),
(NULL,'Consumo','Evitar o desperdício de alimentos','Planeje as refeições e aproveite o que já tem antes de comprar mais.','Sirva porções menores, guarde sobras em potes e use talos e cascas em receitas.',20),
(NULL,'Consumo','Reutilizar materiais','Dê nova função a um item que iria para o lixo: pote, caixa, tecido.','Pense em organizadores, vasos ou brinquedos feitos com o material reaproveitado.',15),
(NULL,'Resíduos','Usar uma garrafa reutilizável','Leve sua garrafa em vez de comprar bebidas em embalagens descartáveis.','Deixe a garrafa perto da mochila ou da porta para não esquecer.',10),
(NULL,'Energia','Economizar energia elétrica','Desligue luzes, carregadores e aparelhos que não estão em uso.','Revise o cômodo antes de sair e tire da tomada o que está em espera.',15),
(NULL,'Natureza','Plantar uma muda','Plante uma muda ou semente em um vaso, quintal ou espaço permitido.','Escolha uma espécie adequada ao local, use terra fofa e regue com moderação.',30),
(NULL,'Comunidade','Recolher resíduos de um espaço público','Recolha lixo de uma praça, calçada ou área comum, com segurança.','Use luvas e sacos resistentes, evite objetos cortantes e vá acompanhado.',30),
(NULL,'Resíduos','Evitar plástico desnecessário','Recuse canudos, copos e sacos plásticos descartáveis hoje.','Prefira alternativas duráveis e diga "sem canudo" ao pedir bebidas.',15),
(NULL,'Comunidade','Incentivar alguém a ter um hábito sustentável','Convide uma pessoa para adotar uma atitude ecológica.','Mostre o que você faz e explique o motivo sem cobrar ou julgar.',25),
(NULL,'Consumo','Utilizar sacolas reutilizáveis','Use sacolas de tecido ou retornáveis nas compras.','Mantenha uma sacola dobrada na mochila ou no carro.',10),
(NULL,'Comunidade','Manter um ambiente limpo','Organize e limpe seu quarto, sala de aula ou espaço de convivência.','Descarte cada item no lugar certo e deixe o local melhor do que encontrou.',15),
(NULL,'Energia','Aproveitar melhor a luz natural','Abra cortinas e janelas e use a luz do dia em vez de lâmpadas.','Posicione mesa de estudo ou trabalho perto de uma janela.',10),
(NULL,'Consumo','Reutilizar papel','Use o verso de folhas já impressas ou escritas como rascunho.','Separe uma pasta de rascunhos e recicle o papel quando não servir mais.',10),
(NULL,'Natureza','Cuidar de uma planta','Regue, adube ou limpe as folhas de uma planta.','Observe a terra antes de regar e deixe a planta em local com luz adequada.',15);
