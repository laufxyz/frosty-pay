-- ============================================================
-- Frosty Coins — tabelas, funções e políticas RLS
-- ============================================================

-- pgcrypto já habilitado no schema principal (gen_random_bytes)

-- ── Coin rate no perfil do usuário ────────────────────────────────────────────
ALTER TABLE users
  ADD COLUMN IF NOT EXISTS coin_rate numeric(5,2) NOT NULL DEFAULT 1.00;

-- ── Ledger de movimentações de coins ─────────────────────────────────────────
CREATE TABLE coin_transactions (
  id               uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id          uuid        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  appointment_id   uuid        REFERENCES appointments(id) ON DELETE SET NULL,
  amount           integer     NOT NULL,   -- positivo = crédito, negativo = débito
  type             text        NOT NULL CHECK (type IN ('payment_credit', 'redemption', 'bonus', 'adjustment')),
  description      text        NOT NULL,
  created_at       timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_coin_tx_user_id        ON coin_transactions(user_id);
CREATE INDEX idx_coin_tx_appointment_id ON coin_transactions(appointment_id);

-- ── Catálogo de recompensas ───────────────────────────────────────────────────
CREATE TABLE coin_rewards (
  id           uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  name         text        NOT NULL,
  description  text,
  coin_cost    integer     NOT NULL CHECK (coin_cost > 0),
  reward_type  text        NOT NULL CHECK (reward_type IN ('discount_percent', 'discount_fixed', 'free_service', 'custom')),
  reward_value integer     NOT NULL DEFAULT 0,   -- % ou centavos conforme reward_type
  is_active    boolean     NOT NULL DEFAULT true,
  stock        integer,                           -- NULL = ilimitado
  sort_order   integer     NOT NULL DEFAULT 0,
  created_at   timestamptz NOT NULL DEFAULT now()
);

-- ── Registro de resgates ──────────────────────────────────────────────────────
CREATE TABLE coin_redemptions (
  id             uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id        uuid        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  reward_id      uuid        NOT NULL REFERENCES coin_rewards(id) ON DELETE RESTRICT,
  transaction_id uuid        NOT NULL REFERENCES coin_transactions(id) ON DELETE RESTRICT,
  coins_spent    integer     NOT NULL,
  coupon_code    text        NOT NULL UNIQUE,
  status         text        NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'used', 'expired', 'cancelled')),
  redeemed_at    timestamptz NOT NULL DEFAULT now(),
  used_at        timestamptz,
  created_at     timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_coin_redemptions_user_id   ON coin_redemptions(user_id);
CREATE INDEX idx_coin_redemptions_reward_id ON coin_redemptions(reward_id);

-- ── RLS ───────────────────────────────────────────────────────────────────────
ALTER TABLE coin_transactions  ENABLE ROW LEVEL SECURITY;
ALTER TABLE coin_rewards        ENABLE ROW LEVEL SECURITY;
ALTER TABLE coin_redemptions    ENABLE ROW LEVEL SECURITY;

CREATE POLICY "owner vê próprias transações"
  ON coin_transactions FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "todos vêem recompensas ativas"
  ON coin_rewards FOR SELECT USING (is_active = true);

CREATE POLICY "owner vê próprios resgates"
  ON coin_redemptions FOR SELECT USING (auth.uid() = user_id);

-- ── Função atômica de resgate (SECURITY DEFINER = bypassa RLS) ───────────────
CREATE OR REPLACE FUNCTION redeem_reward(
  p_user_id  uuid,
  p_reward_id uuid
) RETURNS json LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  v_reward        coin_rewards%ROWTYPE;
  v_balance       integer;
  v_stock_used    integer;
  v_coupon_code   text;
  v_tx_id         uuid;
  v_redemption_id uuid;
BEGIN
  -- Bloqueia a linha da recompensa para evitar race condition no estoque
  SELECT * INTO v_reward
    FROM coin_rewards
   WHERE id = p_reward_id AND is_active = true
     FOR UPDATE;

  IF NOT FOUND THEN
    RETURN json_build_object('error', 'Recompensa não encontrada ou inativa');
  END IF;

  -- Saldo atual do usuário
  SELECT COALESCE(SUM(amount), 0)::integer INTO v_balance
    FROM coin_transactions WHERE user_id = p_user_id;

  IF v_balance < v_reward.coin_cost THEN
    RETURN json_build_object('error', 'Saldo insuficiente de Frosty Coins');
  END IF;

  -- Verifica estoque (se limitado)
  IF v_reward.stock IS NOT NULL THEN
    SELECT COUNT(*)::integer INTO v_stock_used
      FROM coin_redemptions
     WHERE reward_id = p_reward_id AND status != 'cancelled';

    IF v_stock_used >= v_reward.stock THEN
      RETURN json_build_object('error', 'Recompensa esgotada');
    END IF;
  END IF;

  -- Gera código de cupom único: FROSTY-XXXX-XXXX (hex)
  LOOP
    v_coupon_code := 'FROSTY-'
      || upper(encode(gen_random_bytes(2), 'hex'))
      || '-'
      || upper(encode(gen_random_bytes(2), 'hex'));

    EXIT WHEN NOT EXISTS (
      SELECT 1 FROM coin_redemptions WHERE coupon_code = v_coupon_code
    );
  END LOOP;

  -- Débito de coins
  INSERT INTO coin_transactions (user_id, amount, type, description)
  VALUES (p_user_id, -v_reward.coin_cost, 'redemption', 'Resgate: ' || v_reward.name)
  RETURNING id INTO v_tx_id;

  -- Registro do resgate
  INSERT INTO coin_redemptions (user_id, reward_id, transaction_id, coins_spent, coupon_code)
  VALUES (p_user_id, p_reward_id, v_tx_id, v_reward.coin_cost, v_coupon_code)
  RETURNING id INTO v_redemption_id;

  RETURN json_build_object(
    'success',       true,
    'coupon_code',   v_coupon_code,
    'redemption_id', v_redemption_id,
    'coins_spent',   v_reward.coin_cost
  );
END;
$$;

-- ── Seed — recompensas iniciais da plataforma ─────────────────────────────────
INSERT INTO coin_rewards (name, description, coin_cost, reward_type, reward_value, is_active, sort_order) VALUES
  ('Desconto 10%',        '10% de desconto na próxima mensalidade do Frosty Pay',    100,  'discount_percent', 10,   true, 1),
  ('Desconto R$ 20',      'R$ 20,00 de desconto na próxima mensalidade',              200,  'discount_fixed',   2000, true, 2),
  ('Mês Grátis',          '1 mês gratuito de assinatura Frosty Pay',                 500,  'free_service',     1,    true, 3),
  ('Consultoria Premium', 'Sessão de consultoria personalizada de 30 minutos',        1000, 'custom',           0,    true, 4);
