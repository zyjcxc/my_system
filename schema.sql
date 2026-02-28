-- ================================================================
-- 生活记账管理 App 完整数据库初始化脚本
-- 执行方式：粘贴到 Supabase -> SQL Editor -> New Query -> RUN
-- ================================================================

-- 1. 账本表 (ledgers)
CREATE TABLE IF NOT EXISTS public.ledgers (
    id   uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    name text NOT NULL,
    icon text NOT NULL DEFAULT '📒',
    include_in_stats boolean NOT NULL DEFAULT true  -- false 表示该账本不纳入统计
);
ALTER TABLE public.ledgers DISABLE ROW LEVEL SECURITY;

-- 2. 消费分类表 (categories)
CREATE TABLE IF NOT EXISTS public.categories (
    id   uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    name text NOT NULL,
    icon text NOT NULL DEFAULT '🏷️',
    type text NOT NULL DEFAULT 'expense'  -- 'expense' 或 'income'
);
ALTER TABLE public.categories DISABLE ROW LEVEL SECURITY;

-- 3. 资产账户表 (accounts)
CREATE TABLE IF NOT EXISTS public.accounts (
    id              uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    name            text    NOT NULL,
    icon            text    NOT NULL DEFAULT '💳',
    initial_balance numeric NOT NULL DEFAULT 0,
    type            text    NOT NULL DEFAULT 'debit' -- 'debit':借记卡 'credit':信用卡 'wallet':现金/余额
);
ALTER TABLE public.accounts DISABLE ROW LEVEL SECURITY;

-- 4. 记账记录表 (expenses) —— 完整兼容原 CSV 全部字段
CREATE TABLE IF NOT EXISTS public.expenses (
    id           uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    created_at   timestamp with time zone DEFAULT now() NOT NULL,
    record_time  timestamp with time zone NOT NULL,  -- 账单实际发生时间（精确时间戳，应用层格式化为 YYYY/M/D H:mm）
    amount       numeric NOT NULL,                   -- 正数=收入，负数=支出
    category     text    NOT NULL,                   -- 分类名称（和原 CSV 一致）
    account      text    NOT NULL,                   -- 账户名称（和原 CSV 一致）
    ledger       text    NOT NULL DEFAULT '默认账本',  -- 账本（和原 CSV 一致，关键字段！）
    currency     text    NOT NULL DEFAULT '人民币',   -- 币种（和原 CSV 一致）
    note         text                                -- 备注
);
ALTER TABLE public.expenses DISABLE ROW LEVEL SECURITY;

-- 5. 存钱计划表 (savings_goals)
CREATE TABLE IF NOT EXISTS public.savings_goals (
    id             uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    created_at     timestamp with time zone DEFAULT now() NOT NULL,
    name           text    NOT NULL,
    target_amount  numeric NOT NULL DEFAULT 0,
    current_amount numeric NOT NULL DEFAULT 0,
    deadline       date,
    note           text
);
ALTER TABLE public.savings_goals DISABLE ROW LEVEL SECURITY;


-- ================================================================
-- 种子数据：预设账本
-- ================================================================
INSERT INTO public.ledgers (name, icon, include_in_stats) VALUES
  ('默认账本',         '📒', true),
  ('还款账本',         '💸', false),
  ('互相转账账本',     '🔄', false),
  ('房贷还款账本',     '🏠', false),
  ('媳妇转账',         '💕', true)
ON CONFLICT DO NOTHING;


-- ================================================================
-- 种子数据：预设消费分类（支出类）—— 对应图1
-- ================================================================
INSERT INTO public.categories (name, icon, type) VALUES
  ('餐饮',   '🍜', 'expense'),
  ('超市',   '🛒', 'expense'),
  ('交通',   '🚌', 'expense'),
  ('购物',   '🛍️', 'expense'),
  ('日用',   '🧻', 'expense'),
  ('水果',   '🍎', 'expense'),
  ('游戏软件','🎮', 'expense'),
  ('娱乐',   '🎰', 'expense'),
  ('通讯',   '📱', 'expense'),
  ('住房',   '🏠', 'expense'),
  ('社交',   '👥', 'expense'),
  ('家庭',   '❤️', 'expense'),
  ('数码',   '📷', 'expense'),
  ('运动',   '🏓', 'expense'),
  ('汽车充电','⚡', 'expense'),
  ('还款',   '↩️', 'expense')
ON CONFLICT DO NOTHING;

-- 种子数据：预设收入分类
INSERT INTO public.categories (name, icon, type) VALUES
  ('工资',   '💰', 'income'),
  ('红包',   '🧧', 'income'),
  ('理财',   '📈', 'income'),
  ('兼职',   '💼', 'income'),
  ('其他收入','💵', 'income')
ON CONFLICT DO NOTHING;
