-- Supabase PostgreSQL Schema for Mimikay Political Movement (/joinus)
-- Run this script once in your Supabase Dashboard -> SQL Editor.

CREATE TABLE IF NOT EXISTS public.campaign_members (
  id TEXT PRIMARY KEY,
  first_name TEXT NOT NULL,
  middle_name TEXT NOT NULL DEFAULT '',
  last_name TEXT NOT NULL,
  email TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL,
  date_of_birth TEXT NOT NULL,
  gender TEXT NOT NULL,
  country_of_residence TEXT NOT NULL DEFAULT 'Nigeria',
  other_country TEXT NOT NULL DEFAULT '',
  voting_state TEXT NOT NULL,
  voting_lga TEXT NOT NULL,
  ward TEXT NOT NULL DEFAULT '',
  polling_unit TEXT NOT NULL DEFAULT '',
  has_voters_card TEXT NOT NULL DEFAULT '',
  why_joining JSONB NOT NULL DEFAULT '["Vote"]'::jsonb,
  accepted_terms BOOLEAN NOT NULL DEFAULT TRUE,
  referral_code TEXT UNIQUE NOT NULL,
  referred_by TEXT NOT NULL DEFAULT '',
  verified BOOLEAN NOT NULL DEFAULT FALSE,
  otp_code TEXT NOT NULL DEFAULT '',
  sheet_synced BOOLEAN NOT NULL DEFAULT FALSE,
  sheet_synced_at TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_campaign_members_created_at
  ON public.campaign_members (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_campaign_members_phone
  ON public.campaign_members (phone);

CREATE INDEX IF NOT EXISTS idx_campaign_members_referral
  ON public.campaign_members (referral_code);

CREATE INDEX IF NOT EXISTS idx_campaign_members_referred_by
  ON public.campaign_members (referred_by);

-- Lock down direct browser access via Row Level Security.
-- All reads and writes go through our server API using SUPABASE_SERVICE_ROLE_KEY.
ALTER TABLE public.campaign_members ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.campaign_members FROM anon, authenticated;
GRANT ALL ON TABLE public.campaign_members TO service_role;
