-- Migration: Campaign Members & Referral Network for /joinus
CREATE TABLE IF NOT EXISTS campaign_members (
  id TEXT PRIMARY KEY,
  first_name TEXT NOT NULL,
  middle_name TEXT DEFAULT '',
  last_name TEXT NOT NULL,
  email TEXT DEFAULT '',
  phone TEXT NOT NULL,
  date_of_birth TEXT NOT NULL,
  gender TEXT NOT NULL,
  country_of_residence TEXT NOT NULL DEFAULT 'Nigeria',
  other_country TEXT DEFAULT '',
  voting_state TEXT NOT NULL,
  voting_lga TEXT NOT NULL,
  ward TEXT DEFAULT '',
  polling_unit TEXT DEFAULT '',
  has_voters_card TEXT DEFAULT '',
  why_joining TEXT NOT NULL,
  accepted_terms INTEGER NOT NULL DEFAULT 1,
  referral_code TEXT UNIQUE NOT NULL,
  referred_by TEXT DEFAULT '',
  verified INTEGER NOT NULL DEFAULT 0,
  otp_code TEXT DEFAULT '',
  sheet_synced INTEGER NOT NULL DEFAULT 0,
  sheet_synced_at TEXT DEFAULT '',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_campaign_members_phone ON campaign_members(phone);
CREATE INDEX IF NOT EXISTS idx_campaign_members_referral ON campaign_members(referral_code);
CREATE INDEX IF NOT EXISTS idx_campaign_members_referred_by ON campaign_members(referred_by);
