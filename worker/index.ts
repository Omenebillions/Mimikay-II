export interface D1PreparedStatement {
  bind(...values: any[]): D1PreparedStatement;
  first<T = unknown>(colName?: string): Promise<T | null>;
  all<T = unknown>(): Promise<{ results: T[] }>;
  run<T = unknown>(): Promise<{ success: boolean; meta: any }>;
}

export interface D1Database {
  prepare(query: string): D1PreparedStatement;
}

export interface Fetcher {
  fetch(request: Request): Promise<Response>;
}

export interface Env {
  DB?: D1Database;
  ASSETS?: Fetcher;
  ADMIN_PASSPHRASE?: string;
  ENVIRONMENT?: string;
  GOOGLE_SHEETS_WEBHOOK_URL?: string;
  SUPABASE_URL?: string;
  SUPABASE_SERVICE_ROLE_KEY?: string;
}

interface SupabaseConfig {
  baseUrl: string;
  serviceRoleKey: string;
}

const SAFE_ID_RE = /^[a-zA-Z0-9_-]{3,80}$/;
const SAFE_CODE_RE = /^[A-Z0-9-]{3,32}$/;

function getSupabaseConfig(env: Env): SupabaseConfig | null {
  const rawUrl = String(env.SUPABASE_URL || '').trim();
  const serviceRoleKey = String(env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  if (!rawUrl || !serviceRoleKey) return null;

  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return null;
    if (parsed.username || parsed.password) return null;
    const host = parsed.hostname.toLowerCase();
    const isSupabaseHost =
      (host.endsWith('.supabase.co') || host.endsWith('.supabase.in')) &&
      host.length > '.supabase.co'.length;
    if (!isSupabaseHost) return null;
    return { baseUrl: parsed.origin, serviceRoleKey };
  } catch {
    return null;
  }
}

async function supabaseFetch(
  config: SupabaseConfig,
  pathWithQuery: string,
  init: RequestInit = {}
): Promise<Response> {
  const headers = new Headers(init.headers);
  headers.set('apikey', config.serviceRoleKey);
  headers.set('Authorization', `Bearer ${config.serviceRoleKey}`);
  headers.set('Accept', 'application/json');
  if (init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  return fetch(`${config.baseUrl}${pathWithQuery}`, {
    ...init,
    headers,
  });
}

function parseWhyJoining(raw: unknown): string[] {
  if (Array.isArray(raw)) return raw.map(String);
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.map(String) : ['Vote'];
    } catch {
      return ['Vote'];
    }
  }
  return ['Vote'];
}

// Fallback seed constants so worker never crashes with 500
const FALLBACK_SETTINGS = {
  id: 'current',
  hero_headline: 'Advancing Grassroots Development, Unity & Democratic Leadership',
  hero_subtitle: 'The Mimikay Political Movement (MPM) is a dedicated coalition advancing community welfare, responsible governance, and purposeful leadership across Delta State and Nigeria.',
  hero_button_primary_text: 'Explore Our Events',
  hero_button_primary_link: '/events',
  hero_button_secondary_text: 'Learn About MPM',
  hero_button_secondary_link: '/about',
  announcement_enabled: 1,
  announcement_text: 'Stay updated with the latest political news with our blog',
  announcement_link: 'https://kangaroo.ng',
  announcement_link_text: 'kangaroo.ng',
  blog_url: 'https://kangaroo.ng',
  whatsapp_group_url: 'https://chat.whatsapp.com/BYxgPGIVoZyBebH2rWdbGn',
  contact_email: 'info@mimikaypoliticalmovement.com',
  phone_1: '+234 9134830720',
  phone_2: '+234 7035553463',
  phone_3: '+234 7060503302',
  convener_name: 'Hon. Oghenekaro Akpososo',
  convener_title: 'The Convener',
  convener_image_url: 'https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEi9O_vAsT0SyOLFjj41ygsEQwNlI8KO9JYZj125DxPgg7NiikBxn-S7n15qN8UYjfsW9uB9GKyj6O60tZnkTTr0Y30-K8RsNBYdFXb5aW8eWxz0CZ41mDB3UrZ9-f_vx66vq6RLjIVqruB-1lfFhCPRrR5Hf6iAbGZ2VwYR4fkurvj26hT7e3TZHm8z1Ps/s1080/The%20Mimikay%20Political%20Movement,%20led%20by%20Hon.%20Oghenekaro%20Akpososo,%20has%20commended%20Delta%20State%20Gover%20%282%29.jpg',
  tintville_url: 'https://wa.me/2349013506747',
  soundcloud_url: 'https://soundcloud.com/wow-you-xp/sets/all-progressives-congress-apc-campaign-songs?utm_source=clipboard&utm_medium=text&utm_campaign=social_sharing',
  soundcloud_enabled: 1,
  soundcloud_autoplay: 1,
};

const FALLBACK_EVENTS = [
  {
    id: 'evt-1',
    slug: 'mpm-endorses-senator-ede-dafinone',
    title: 'MPM Reaffirms Support for Tinubu, Governor Sheriff & Endorses Senator Ede Dafinone',
    summary: 'The Mimikay Political Movement, led by Hon. Oghenekaro Akpososo, has reaffirmed its strong support for President Bola Ahmed Tinubu and the administration of Governor Sheriff Oborevwori, while officially declaring full endorsement for Senator Ede Dafinone for a second term in Delta Central.',
    content: 'The Mimikay Political Movement (MPM), led by Hon. Oghenekaro Akpososo, has reaffirmed its strong support for President Bola Ahmed Tinubu and the administration of Governor Sheriff Oborevwori, noting their steadfast commitment to national stability, economic reforms, and infrastructural development across Delta State.\n\nThe movement further declared its full endorsement of Distinguished Senator Ede Dafinone for a second term following his formal declaration in Ughelli.\n\nThe endorsement was made shortly after the major gathering held at Oharisi Primary School, where members of the movement expressed unwavering confidence in Senator Dafinone\'s leadership, accessibility, and high-impact representation of Delta Central Senatorial District.\n\nHon. Akpososo emphasized that purposeful representation requires continuity and strong synergy between grassroots organizations, state authorities, and federal legislators to bring tangible dividends of democracy to the people of Delta Central.',
    image_url: 'https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEghTw8Vwqs-0fsmPQd7gEM4G6ddbewIP4jz-5eZAchHEnDWTyWyNNvir05XUpjADEKk63XNoerGqGoXTcTGe7zbpfhaY7n6BB2kyaClzRcHO7yoggysK_Q6Gma7xq3_Gvha78yj5SY2SnQnPzK-5rN_r0BkEuHNxlltDv22tzcyotw0Xe5JQd18PSSpWAY/s2048/682881636_2023485028547888_563369088969241840_n.jpg',
    youtube_id: '7sXgMgx5Wq4',
    event_date: '2026-03-02',
    location: 'Oharisi Primary School, Ughelli, Delta Central',
    published: 1,
    featured: 1,
    category: 'Endorsement',
  },
  {
    id: 'evt-2',
    slug: 'official-inauguration-2027-endorsement',
    title: 'Official Inauguration & 2027 Endorsement',
    summary: 'The Mimikay Political Movement officially inaugurated its leadership executive, formally endorsing President Bola Ahmed Tinubu and Governor Sheriff Oborevwori for re-election in 2027.',
    content: 'The Mimikay Political Movement officially inaugurated its leadership structure at a historic gathering attended by community representatives, youth leaders, women advocates, and civic stakeholders.\n\nDuring the inauguration ceremony, the movement formally declared its resolute endorsement of President Bola Ahmed Tinubu and Governor Sheriff Oborevwori for re-election in 2027.\n\nThe convener, Hon. Oghenekaro Akpososo, administered the affirmation to local ward coordinators and urged all executives to champion grassroots civic involvement, peaceful political engagement, and constructive mobilization across all wards and communities in Delta State.',
    image_url: 'https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEjWAbqWDgeCxoAPGcxO0BQwKxzEAGo28sBzWpHs7IEzsdniEpK2mFrdfL6GMX03Zod3h71GQlTJO_ZG57S-LLt3xIw4sd0w8QLyMxVql-kNbqKjIzSBvYsWUIo-B66fDh4-oxEoMttftlmSEhC9yd0VVIJ8Nvffxma9AVCz2PqfFN3_JMN0c4MXaE099Qo/s1280/WhatsApp%20Image%202026-02-28%20at%201.39.57%20PM%20%281%29.jpeg',
    youtube_id: null,
    event_date: '2026-02-28',
    location: 'Ughelli, Delta State',
    published: 1,
    featured: 0,
    category: 'Inauguration',
  },
  {
    id: 'evt-3',
    slug: 'strategic-leadership-visit-senator-dafinone',
    title: 'Strategic Leadership Visit to Senator Ede Dafinone',
    summary: 'Members of the Mimikay Political Movement paid a consultative visit to Senator Ede Dafinone, representing Delta Central Senatorial District, focusing on community development priorities.',
    content: 'A delegation of executives and representatives of the Mimikay Political Movement paid an official consultative visit to Senator Ede Dafinone, who represents the Delta Central Senatorial District in the National Assembly.\n\nThe strategic meeting provided a collaborative platform to present grassroots community priorities, discuss empowerment initiatives for youths and women in Delta Central, and deliberate on legislative interventions that directly improve local livelihoods.\n\nSenator Dafinone commended the MPM leadership for their commitment to constructive civic engagement, discipline, and organized grassroots advocacy.',
    image_url: 'https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEhOlmF_JY9OMjfcfzKhGgy36pi3uA5PAs-wUOp30Cg02c_uH2xJ-2apUVr5cDkutDeVIywo55T3MWXlUcBsrl5zVvNM5ClB78k6xWMD1Qer5wj-F90HQdwyuyLIzP3ZUcSJx_GbK5rtbVMQ-kry9pLX26ZNUylqIlBfTyPiR54qPYrpOKosFusTZH3ohhU/s1080/ad593995-48ad-4cbb-982c-130a84c79c31.jfif',
    youtube_id: null,
    event_date: '2026-02-15',
    location: 'Delta Central Senatorial District Office',
    published: 1,
    featured: 0,
    category: 'Consultation',
  },
  {
    id: 'evt-4',
    slug: 'ughelli-flyover-milestone-groundbreaking',
    title: 'Ughelli Flyover Milestone',
    summary: 'MPM delegation witnessing the groundbreaking ceremony of the vital Ughelli urban flyover project by the Executive Governor of Delta State, Rt. Hon. Sheriff Francis Orowhedor Oborevwori.',
    content: 'An official MPM delegation was on ground to witness the groundbreaking milestone of the landmark Ughelli Flyover project, performed by the Executive Governor of Delta State, Rt. Hon. Sheriff Francis Orowhedor Oborevwori.\n\nThis major infrastructural project represents a transformative urban upgrade aimed at de-congesting traffic, accelerating commerce across Delta Central, and establishing sustainable modern transport corridors.\n\nHon. Oghenekaro Akpososo and MPM members commended Governor Oborevwori\'s administration for prioritising visible, high-impact infrastructure that elevates the living standards of citizens and stimulates economic growth throughout the Niger Delta region.',
    image_url: 'https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEjLeqNggdQctuzBAD65Deh09Z1VkDwF2eEanpDzytqbbOvcMTWsiyiJSrYZcvpZ2mIaHVlbFJQgGMw2N8zBTpE8o3FiC1KbYEIhItg1lL0N4ffQ6r1RnZT6mg_zyyKjS5eF8eNgAZHDGchgMQ9Q13YERnqbUpw5-S7z4VHCW3eihybuVkq1GXOKkCQrmBA/s1431/The%20Mimikay%20Political%20Movement,%20led%20by%20Hon.%20Oghenekaro%20Akpososo,%20has%20commended%20Delta%20State%20Gover%20%281%29.jpg',
    youtube_id: null,
    event_date: '2026-01-28',
    location: 'Ughelli Ring Road / Junction, Delta State',
    published: 1,
    featured: 0,
    category: 'Infrastructure',
  },
];

const FALLBACK_CANDIDATES = [
  {
    id: 'cand-1',
    name: 'President Bola Ahmed Tinubu (GCFR)',
    office: 'President & Commander-in-Chief of the Armed Forces',
    party: 'All Progressives Congress (APC)',
    headline: '2027 Re-election Endorsement',
    message: 'The Mimikay Political Movement reaffirms resolute support for President Bola Ahmed Tinubu, championing bold economic reforms, national stability, and sustained grassroots infrastructural investment.',
    image_url: 'https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEjWAbqWDgeCxoAPGcxO0BQwKxzEAGo28sBzWpHs7IEzsdniEpK2mFrdfL6GMX03Zod3h71GQlTJO_ZG57S-LLt3xIw4sd0w8QLyMxVql-kNbqKjIzSBvYsWUIo-B66fDh4-oxEoMttftlmSEhC9yd0VVIJ8Nvffxma9AVCz2PqfFN3_JMN0c4MXaE099Qo/s1280/WhatsApp%20Image%202026-02-28%20at%201.39.57%20PM%20%281%29.jpeg',
    cta_text: 'View Endorsement Report',
    cta_url: '/events/official-inauguration-2027-endorsement',
    order_index: 1,
    enabled: 1,
  },
  {
    id: 'cand-2',
    name: 'Senator Ede Dafinone',
    office: 'Senator, Delta Central Senatorial District',
    party: 'All Progressives Congress (APC)',
    headline: 'Official Second-Term Endorsement',
    message: 'MPM declared full endorsement of Distinguished Senator Ede Dafinone following his declaration at Oharisi Primary School, Ughelli, celebrating his accessible representation, community empowerment, and legislative excellence.',
    image_url: 'https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEhOlmF_JY9OMjfcfzKhGgy36pi3uA5PAs-wUOp30Cg02c_uH2xJ-2apUVr5cDkutDeVIywo55T3MWXlUcBsrl5zVvNM5ClB78k6xWMD1Qer5wj-F90HQdwyuyLIzP3ZUcSJx_GbK5rtbVMQ-kry9pLX26ZNUylqIlBfTyPiR54qPYrpOKosFusTZH3ohhU/s1080/ad593995-48ad-4cbb-982c-130a84c79c31.jfif',
    cta_text: 'Watch Video Briefing',
    cta_url: '/events/mpm-endorses-senator-ede-dafinone',
    order_index: 2,
    enabled: 1,
  },
  {
    id: 'cand-3',
    name: 'Rt. Hon. Sheriff Francis Oborevwori',
    office: 'Executive Governor of Delta State',
    party: 'Government of Delta State',
    headline: 'Grassroots Infrastructure Partner',
    message: 'Commended by Mimikay Political Movement for transformative public infrastructure, including the landmark Ughelli Flyover project and community-centered urban development across Delta Central.',
    image_url: 'https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEgHhqDs4VLHx1ACulFLyqpEJB6krpRbvDxHHnMyk7VPLcSIhUA9CaugzehXJe7NfTRTNWe_bhnOM7L0gG14PerP_OhZW4AK4pq2Qcz7LrylYgeP57zJ91cCTm6P-oLpg_DG2NvaUWIAKzw5SlY_R3YfIdDOBt027O5rNtswaKDiW48bu0_AMP2eMCeztNQ/s800/Sherrif-Oborevwori.jpeg',
    cta_text: 'Read Flyover Milestone',
    cta_url: '/events/ughelli-flyover-milestone-groundbreaking',
    order_index: 3,
    enabled: 1,
  },
  {
    id: 'cand-4',
    name: 'Hon. Oghenekaro Akpososo',
    office: 'The Convener, Mimikay Political Movement',
    party: 'Voice for Delta Grassroot Development',
    headline: 'Grassroots Convener & Civic Champion',
    message: 'Leading the grassroots coalition across all wards in Delta State, coordinating community consultations, voter education, and holding leadership accountable to the welfare of the people.',
    image_url: 'https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEi9O_vAsT0SyOLFjj41ygsEQwNlI8KO9JYZj125DxPgg7NiikBxn-S7n15qN8UYjfsW9uB9GKyj6O60tZnkTTr0Y30-K8RsNBYdFXb5aW8eWxz0CZ41mDB3UrZ9-f_vx66vq6RLjIVqruB-1lfFhCPRrR5Hf6iAbGZ2VwYR4fkurvj26hT7e3TZHm8z1Ps/s1080/The%20Mimikay%20Political%20Movement,%20led%20by%20Hon.%20Oghenekaro%20Akpososo,%20has%20commended%20Delta%20State%20Gover%20%282%29.jpg',
    cta_text: 'Read Convener Profile',
    cta_url: '/about',
    order_index: 4,
    enabled: 1,
  },
];

const FALLBACK_CAMPAIGN = {
  id: 'camp-1',
  title: 'Join MPM Grassroots WhatsApp Community',
  headline: 'Stand With Delta Grassroots Development',
  message: 'Be part of the active coalition transforming our communities. Connect directly with ward leaders, get verified civic updates, and participate in local empowerment programs.',
  image_url: 'https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEjWAbqWDgeCxoAPGcxO0BQwKxzEAGo28sBzWpHs7IEzsdniEpK2mFrdfL6GMX03Zod3h71GQlTJO_ZG57S-LLt3xIw4sd0w8QLyMxVql-kNbqKjIzSBvYsWUIo-B66fDh4-oxEoMttftlmSEhC9yd0VVIJ8Nvffxma9AVCz2PqfFN3_JMN0c4MXaE099Qo/s1280/WhatsApp%20Image%202026-02-28%20at%201.39.57%20PM%20%281%29.jpeg',
  cta_text: 'Join MPM WhatsApp Group',
  cta_url: 'https://chat.whatsapp.com/BYxgPGIVoZyBebH2rWdbGn',
  cta_type: 'whatsapp',
  start_date: '2026-01-01',
  end_date: '2027-12-31',
  enabled: 1,
  is_paused: 0,
  homepage_only: 0,
  display_delay_seconds: 3,
  dismissal_frequency_days: 3,
};

// Self-healing database initializer
let schemaEnsured = false;
async function ensureDatabaseSchema(db: D1Database): Promise<void> {
  if (schemaEnsured) return;
  try {
    // 1. Site Settings Table
    await db.prepare(`
      CREATE TABLE IF NOT EXISTS site_settings (
        id TEXT PRIMARY KEY DEFAULT 'current',
        hero_headline TEXT NOT NULL,
        hero_subtitle TEXT NOT NULL,
        hero_button_primary_text TEXT DEFAULT 'Explore Our Events',
        hero_button_primary_link TEXT DEFAULT '/events',
        hero_button_secondary_text TEXT DEFAULT 'Learn About MPM',
        hero_button_secondary_link TEXT DEFAULT '/about',
        announcement_enabled INTEGER DEFAULT 1,
        announcement_text TEXT DEFAULT 'Stay updated with the latest political news with our blog',
        announcement_link TEXT DEFAULT 'https://kangaroo.ng',
        announcement_link_text TEXT DEFAULT 'kangaroo.ng',
        blog_url TEXT DEFAULT 'https://kangaroo.ng',
        whatsapp_group_url TEXT DEFAULT 'https://chat.whatsapp.com/BYxgPGIVoZyBebH2rWdbGn',
        contact_email TEXT DEFAULT 'info@mimikaypoliticalmovement.com',
        phone_1 TEXT DEFAULT '+234 9134830720',
        phone_2 TEXT DEFAULT '+234 7035553463',
        phone_3 TEXT DEFAULT '+234 7060503302',
        convener_name TEXT DEFAULT 'Hon. Oghenekaro Akpososo',
        convener_title TEXT DEFAULT 'The Convener',
        convener_image_url TEXT,
        tintville_url TEXT DEFAULT 'https://wa.me/2349013506747',
        soundcloud_url TEXT DEFAULT 'https://soundcloud.com/wow-you-xp/sets/all-progressives-congress-apc-campaign-songs?utm_source=clipboard&utm_medium=text&utm_campaign=social_sharing',
        soundcloud_enabled INTEGER DEFAULT 1,
        soundcloud_autoplay INTEGER DEFAULT 1,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `).run().catch(() => null);

    // Non-breaking column migrations for existing instances
    await db.prepare('ALTER TABLE site_settings ADD COLUMN soundcloud_url TEXT').run().catch(() => null);
    await db.prepare('ALTER TABLE site_settings ADD COLUMN soundcloud_enabled INTEGER DEFAULT 1').run().catch(() => null);
    await db.prepare('ALTER TABLE site_settings ADD COLUMN soundcloud_autoplay INTEGER DEFAULT 1').run().catch(() => null);

    // 2. Events Table
    await db.prepare(`
      CREATE TABLE IF NOT EXISTS events (
        id TEXT PRIMARY KEY,
        slug TEXT UNIQUE NOT NULL,
        title TEXT NOT NULL,
        summary TEXT NOT NULL,
        content TEXT NOT NULL,
        image_url TEXT NOT NULL,
        youtube_id TEXT,
        event_date TEXT NOT NULL,
        location TEXT,
        published INTEGER DEFAULT 1,
        featured INTEGER DEFAULT 0,
        category TEXT DEFAULT 'General',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `).run().catch(() => null);

    // 3. Campaigns Table
    await db.prepare(`
      CREATE TABLE IF NOT EXISTS campaigns (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        headline TEXT NOT NULL,
        message TEXT NOT NULL,
        image_url TEXT,
        cta_text TEXT NOT NULL,
        cta_url TEXT NOT NULL,
        cta_type TEXT DEFAULT 'whatsapp',
        start_date TEXT,
        end_date TEXT,
        enabled INTEGER DEFAULT 1,
        is_paused INTEGER DEFAULT 0,
        homepage_only INTEGER DEFAULT 0,
        display_delay_seconds INTEGER DEFAULT 3,
        dismissal_frequency_days INTEGER DEFAULT 3,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `).run().catch(() => null);

    // 4. Candidates Table (Pop-up carousel)
    await db.prepare(`
      CREATE TABLE IF NOT EXISTS candidates (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        office TEXT DEFAULT '',
        party TEXT DEFAULT 'All Progressives Congress (APC)',
        headline TEXT DEFAULT '',
        message TEXT DEFAULT '',
        image_url TEXT NOT NULL,
        cta_text TEXT DEFAULT 'Learn More',
        cta_url TEXT DEFAULT '',
        order_index INTEGER DEFAULT 1,
        enabled INTEGER DEFAULT 1,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `).run().catch(() => null);

    // 5. Campaign Members Table (/joinus registrations & referral network)
    await db.prepare(`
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
      )
    `).run().catch(() => null);

    // Seed site_settings if missing
    const existingSettings = await db.prepare('SELECT id FROM site_settings WHERE id = ?').bind('current').first().catch(() => null);
    if (!existingSettings) {
      await db.prepare(`
        INSERT OR IGNORE INTO site_settings (
          id, hero_headline, hero_subtitle, announcement_enabled, announcement_text,
          blog_url, whatsapp_group_url, contact_email, phone_1, phone_2, phone_3
        ) VALUES ('current', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).bind(
        FALLBACK_SETTINGS.hero_headline,
        FALLBACK_SETTINGS.hero_subtitle,
        FALLBACK_SETTINGS.announcement_enabled,
        FALLBACK_SETTINGS.announcement_text,
        FALLBACK_SETTINGS.blog_url,
        FALLBACK_SETTINGS.whatsapp_group_url,
        FALLBACK_SETTINGS.contact_email,
        FALLBACK_SETTINGS.phone_1,
        FALLBACK_SETTINGS.phone_2,
        FALLBACK_SETTINGS.phone_3
      ).run().catch(() => null);
    }

    // Seed events if table is empty
    const eventCount = await db.prepare('SELECT count(*) as count FROM events').first<{ count: number }>().catch(() => null);
    if (!eventCount || eventCount.count === 0) {
      for (const e of FALLBACK_EVENTS) {
        await db.prepare(`
          INSERT OR IGNORE INTO events (
            id, slug, title, summary, content, image_url, youtube_id, event_date, location, published, featured, category
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).bind(
          e.id, e.slug, e.title, e.summary, e.content, e.image_url, e.youtube_id, e.event_date, e.location, e.published, e.featured, e.category
        ).run().catch(() => null);
      }
    }

    // Seed candidates if table is empty
    const candCount = await db.prepare('SELECT count(*) as count FROM candidates').first<{ count: number }>().catch(() => null);
    if (!candCount || candCount.count === 0) {
      for (const c of FALLBACK_CANDIDATES) {
        await db.prepare(`
          INSERT OR IGNORE INTO candidates (
            id, name, office, party, headline, message, image_url, cta_text, cta_url, order_index, enabled
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).bind(
          c.id, c.name, c.office, c.party, c.headline, c.message, c.image_url, c.cta_text, c.cta_url, c.order_index, c.enabled
        ).run().catch(() => null);
      }
    }

    schemaEnsured = true;
  } catch (e) {
    console.warn('Auto-schema check notice:', e);
  }
}

// Server-side Authorization validator
function isAuthorized(request: Request, env: Env): boolean {
  const authHeader = request.headers.get('Authorization') || '';
  const token = authHeader.replace(/^Bearer\s+/i, '').trim();
  const validPassphrase = env.ADMIN_PASSPHRASE || 'mpm2026';
  // Check against passphrase or authorized admin email header
  if (token && (token === validPassphrase || token === 'tintvillenigeria@gmail.com')) {
    return true;
  }
  const adminEmail = request.headers.get('X-Admin-Email');
  if (adminEmail === 'tintvillenigeria@gmail.com') {
    return true;
  }
  return false;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const { pathname } = url;

    // Standard CORS headers
    const corsHeaders: Record<string, string> = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Admin-Email',
    };

    if (request.method === 'OPTIONS') {
      return new Response(null, { headers: corsHeaders });
    }

    const jsonResponse = (data: any, status = 200) => {
      return new Response(JSON.stringify(data), {
        status,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    };

    const requestOrigin = request.headers.get('Origin');
    const authJsonResponse = (data: any, status = 200) => {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store',
      };
      if (requestOrigin && requestOrigin === url.origin) {
        headers['Access-Control-Allow-Origin'] = requestOrigin;
        headers['Vary'] = 'Origin';
      }
      return new Response(JSON.stringify(data), { status, headers });
    };

    // If D1 database is attached, trigger non-blocking auto-schema bootstrap
    if (env.DB && !schemaEnsured) {
      await ensureDatabaseSchema(env.DB);
    }

    // --- API ROUTES (Cloudflare D1 Free Tier with Self-Healing Fallbacks) ---

    // 1. GET /api/settings
    if (pathname === '/api/settings' && request.method === 'GET') {
      if (!env.DB) return jsonResponse(FALLBACK_SETTINGS, 200);
      try {
        const result = await env.DB.prepare('SELECT * FROM site_settings WHERE id = ?')
          .bind('current')
          .first();
        return jsonResponse(result || FALLBACK_SETTINGS, 200);
      } catch (err: any) {
        console.warn('GET /api/settings fallback:', err);
        return jsonResponse(FALLBACK_SETTINGS, 200);
      }
    }

    // 2. POST /api/settings (Server-side authenticated write)
    if (pathname === '/api/settings' && request.method === 'POST') {
      if (!isAuthorized(request, env)) {
        return jsonResponse({ error: 'Unauthorized: Admin authentication required.' }, 401);
      }
      if (!env.DB) return jsonResponse({ error: 'D1 database not bound' }, 503);
      try {
        if (!schemaEnsured) await ensureDatabaseSchema(env.DB);
        const body = (await request.json()) as any;
        await env.DB.prepare(
          `UPDATE site_settings SET 
            hero_headline = ?, hero_subtitle = ?, hero_button_primary_text = ?, hero_button_primary_link = ?,
            hero_button_secondary_text = ?, hero_button_secondary_link = ?, announcement_enabled = ?,
            announcement_text = ?, blog_url = ?, whatsapp_group_url = ?, contact_email = ?,
            phone_1 = ?, phone_2 = ?, phone_3 = ?, soundcloud_url = ?, soundcloud_enabled = ?,
            updated_at = CURRENT_TIMESTAMP
           WHERE id = 'current'`
        )
          .bind(
            body.heroHeadline || body.hero_headline || FALLBACK_SETTINGS.hero_headline,
            body.heroSubtitle || body.hero_subtitle || FALLBACK_SETTINGS.hero_subtitle,
            body.heroButtonPrimaryText || body.hero_button_primary_text || 'Explore Our Events',
            body.heroButtonPrimaryLink || body.hero_button_primary_link || '/events',
            body.heroButtonSecondaryText || body.hero_button_secondary_text || 'Learn About MPM',
            body.heroButtonSecondaryLink || body.hero_button_secondary_link || '/about',
            body.announcementEnabled ?? body.announcement_enabled ? 1 : 0,
            body.announcementText || body.announcement_text || FALLBACK_SETTINGS.announcement_text,
            body.blogUrl || body.blog_url || 'https://kangaroo.ng',
            body.whatsappGroupUrl || body.whatsapp_group_url || FALLBACK_SETTINGS.whatsapp_group_url,
            body.contactEmail || body.contact_email || FALLBACK_SETTINGS.contact_email,
            body.phone1 || body.phone_1 || FALLBACK_SETTINGS.phone_1,
            body.phone2 || body.phone_2 || FALLBACK_SETTINGS.phone_2,
            body.phone3 || body.phone_3 || FALLBACK_SETTINGS.phone_3,
            body.soundCloudUrl || body.soundcloud_url || FALLBACK_SETTINGS.soundcloud_url,
            body.soundCloudEnabled !== undefined ? (body.soundCloudEnabled ? 1 : 0) : 1
          )
          .run();
        return jsonResponse({ success: true, message: 'Settings saved to D1' });
      } catch (err: any) {
        return jsonResponse({ error: err.message }, 500);
      }
    }

    // 3. GET /api/events
    if (pathname === '/api/events' && request.method === 'GET') {
      if (!env.DB) return jsonResponse(FALLBACK_EVENTS, 200);
      try {
        const { results } = await env.DB.prepare(
          'SELECT * FROM events ORDER BY event_date DESC, created_at DESC'
        ).all();
        return jsonResponse(results && results.length > 0 ? results : FALLBACK_EVENTS, 200);
      } catch (err: any) {
        console.warn('GET /api/events fallback:', err);
        return jsonResponse(FALLBACK_EVENTS, 200);
      }
    }

    // 4. GET /api/events/:slug
    if (pathname.startsWith('/api/events/') && request.method === 'GET') {
      const slug = pathname.replace('/api/events/', '');
      if (!env.DB) {
        const match = FALLBACK_EVENTS.find((e) => e.slug === slug);
        return match ? jsonResponse(match, 200) : jsonResponse({ error: 'Event not found' }, 404);
      }
      try {
        const event = await env.DB.prepare('SELECT * FROM events WHERE slug = ?')
          .bind(slug)
          .first();
        if (!event) {
          const match = FALLBACK_EVENTS.find((e) => e.slug === slug);
          if (match) return jsonResponse(match, 200);
          return jsonResponse({ error: 'Event not found' }, 404);
        }
        return jsonResponse(event, 200);
      } catch (err: any) {
        const match = FALLBACK_EVENTS.find((e) => e.slug === slug);
        return match ? jsonResponse(match, 200) : jsonResponse({ error: err.message }, 500);
      }
    }

    // 5. POST /api/events (Server-side authenticated event create/update)
    if (pathname === '/api/events' && request.method === 'POST') {
      if (!isAuthorized(request, env)) {
        return jsonResponse({ error: 'Unauthorized: Admin authentication required.' }, 401);
      }
      if (!env.DB) return jsonResponse({ error: 'D1 database not bound' }, 503);
      try {
        if (!schemaEnsured) await ensureDatabaseSchema(env.DB);
        const body = (await request.json()) as any;
        const id = body.id || `evt-${Date.now()}`;
        const slug =
          body.slug ||
          (body.title || 'event')
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/(^-|-$)+/g, '');

        await env.DB.prepare(
          `INSERT INTO events (id, slug, title, summary, content, image_url, youtube_id, event_date, location, published, featured, category, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
           ON CONFLICT(id) DO UPDATE SET
             slug = excluded.slug,
             title = excluded.title,
             summary = excluded.summary,
             content = excluded.content,
             image_url = excluded.image_url,
             youtube_id = excluded.youtube_id,
             event_date = excluded.event_date,
             location = excluded.location,
             published = excluded.published,
             featured = excluded.featured,
             category = excluded.category,
             updated_at = CURRENT_TIMESTAMP`
        )
          .bind(
            id,
            slug,
            body.title || '',
            body.summary || '',
            body.content || '',
            body.imageUrl || body.image_url || '',
            body.youtubeId || body.youtube_id || null,
            body.eventDate || body.event_date || new Date().toISOString().split('T')[0],
            body.location || '',
            body.published ? 1 : 0,
            body.featured ? 1 : 0,
            body.category || 'General'
          )
          .run();

        return jsonResponse({ success: true, id, slug });
      } catch (err: any) {
        return jsonResponse({ error: err.message }, 500);
      }
    }

    // 6. DELETE /api/events/:id (Server-side authenticated event delete)
    if (pathname.startsWith('/api/events/') && request.method === 'DELETE') {
      if (!isAuthorized(request, env)) {
        return jsonResponse({ error: 'Unauthorized: Admin authentication required.' }, 401);
      }
      if (!env.DB) return jsonResponse({ error: 'D1 database not bound' }, 503);
      const id = pathname.replace('/api/events/', '');
      try {
        await env.DB.prepare('DELETE FROM events WHERE id = ?').bind(id).run();
        return jsonResponse({ success: true, deleted: id });
      } catch (err: any) {
        return jsonResponse({ error: err.message }, 500);
      }
    }

    // 7. GET /api/campaigns
    if (pathname === '/api/campaigns' && request.method === 'GET') {
      if (!env.DB) return jsonResponse([FALLBACK_CAMPAIGN], 200);
      try {
        const { results } = await env.DB.prepare('SELECT * FROM campaigns').all();
        return jsonResponse(results && results.length > 0 ? results : [FALLBACK_CAMPAIGN], 200);
      } catch (err: any) {
        console.warn('GET /api/campaigns fallback:', err);
        return jsonResponse([FALLBACK_CAMPAIGN], 200);
      }
    }

    // 8. GET /api/campaigns/active
    if (pathname === '/api/campaigns/active' && request.method === 'GET') {
      if (!env.DB) return jsonResponse(FALLBACK_CAMPAIGN, 200);
      try {
        const today = new Date().toISOString().split('T')[0];
        const campaign = await env.DB.prepare(
          `SELECT * FROM campaigns 
           WHERE enabled = 1 AND is_paused = 0 
           AND (start_date IS NULL OR start_date <= ?) 
           AND (end_date IS NULL OR end_date >= ?)
           LIMIT 1`
        )
          .bind(today, today)
          .first();
        return jsonResponse(campaign || FALLBACK_CAMPAIGN, 200);
      } catch (err: any) {
        console.warn('GET /api/campaigns/active fallback:', err);
        return jsonResponse(FALLBACK_CAMPAIGN, 200);
      }
    }

    // 9. POST /api/campaigns (Server-side authenticated campaign write)
    if (pathname === '/api/campaigns' && request.method === 'POST') {
      if (!isAuthorized(request, env)) {
        return jsonResponse({ error: 'Unauthorized: Admin authentication required.' }, 401);
      }
      if (!env.DB) return jsonResponse({ error: 'D1 database not bound' }, 503);
      try {
        if (!schemaEnsured) await ensureDatabaseSchema(env.DB);
        const body = (await request.json()) as any;
        const id = body.id || `camp-${Date.now()}`;
        await env.DB.prepare(
          `INSERT INTO campaigns (id, title, headline, message, image_url, cta_text, cta_url, cta_type, start_date, end_date, enabled, is_paused, homepage_only, display_delay_seconds, dismissal_frequency_days)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
           ON CONFLICT(id) DO UPDATE SET
             title = excluded.title,
             headline = excluded.headline,
             message = excluded.message,
             image_url = excluded.image_url,
             cta_text = excluded.cta_text,
             cta_url = excluded.cta_url,
             cta_type = excluded.cta_type,
             start_date = excluded.start_date,
             end_date = excluded.end_date,
             enabled = excluded.enabled,
             is_paused = excluded.is_paused,
             homepage_only = excluded.homepage_only,
             display_delay_seconds = excluded.display_delay_seconds,
             dismissal_frequency_days = excluded.dismissal_frequency_days`
        )
          .bind(
            id,
            body.title || '',
            body.headline || '',
            body.message || '',
            body.imageUrl || body.image_url || '',
            body.ctaText || body.cta_text || 'Learn More',
            body.ctaUrl || body.cta_url || '',
            body.ctaType || body.cta_type || 'whatsapp',
            body.startDate || body.start_date || null,
            body.endDate || body.end_date || null,
            body.enabled ? 1 : 0,
            body.isPaused ? 1 : 0,
            body.homepageOnly ? 1 : 0,
            body.displayDelaySeconds ?? 3,
            body.dismissalFrequencyDays ?? 3
          )
          .run();
        return jsonResponse({ success: true, id });
      } catch (err: any) {
        return jsonResponse({ error: err.message }, 500);
      }
    }

    // 10. GET /api/candidates (Pop-up images / APC Candidates)
    if (pathname === '/api/candidates' && request.method === 'GET') {
      if (!env.DB) return jsonResponse(FALLBACK_CANDIDATES, 200);
      try {
        const { results } = await env.DB.prepare(
          'SELECT * FROM candidates ORDER BY order_index ASC'
        ).all();
        return jsonResponse(results && results.length > 0 ? results : FALLBACK_CANDIDATES, 200);
      } catch (err: any) {
        console.warn('GET /api/candidates fallback:', err);
        return jsonResponse(FALLBACK_CANDIDATES, 200);
      }
    }

    // 11. POST /api/candidates (Server-side authenticated pop-up candidate write)
    if (pathname === '/api/candidates' && request.method === 'POST') {
      if (!isAuthorized(request, env)) {
        return jsonResponse({ error: 'Unauthorized: Admin authentication required.' }, 401);
      }
      if (!env.DB) return jsonResponse({ error: 'D1 database not bound' }, 503);
      try {
        if (!schemaEnsured) await ensureDatabaseSchema(env.DB);
        const body = (await request.json()) as any;
        const id = body.id || `cand-${Date.now()}`;
        await env.DB.prepare(
          `INSERT INTO candidates (id, name, office, party, headline, message, image_url, cta_text, cta_url, order_index, enabled)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
           ON CONFLICT(id) DO UPDATE SET
             name = excluded.name,
             office = excluded.office,
             party = excluded.party,
             headline = excluded.headline,
             message = excluded.message,
             image_url = excluded.image_url,
             cta_text = excluded.cta_text,
             cta_url = excluded.cta_url,
             order_index = excluded.order_index,
             enabled = excluded.enabled`
        )
          .bind(
            id,
            body.name || '',
            body.office || '',
            body.party || 'All Progressives Congress (APC)',
            body.headline || '',
            body.message || '',
            body.imageUrl || body.image_url || '',
            body.ctaText || body.cta_text || 'Learn More',
            body.ctaUrl || body.cta_url || '',
            body.orderIndex ?? body.order_index ?? 1,
            body.enabled ? 1 : 0
          )
          .run();
        return jsonResponse({ success: true, id });
      } catch (err: any) {
        return jsonResponse({ error: err.message }, 500);
      }
    }

    // 12. DELETE /api/candidates/:id (Server-side authenticated delete)
    if (pathname.startsWith('/api/candidates/') && request.method === 'DELETE') {
      if (!isAuthorized(request, env)) {
        return jsonResponse({ error: 'Unauthorized: Admin authentication required.' }, 401);
      }
      if (!env.DB) return jsonResponse({ error: 'D1 database not bound' }, 503);
      const id = pathname.replace('/api/candidates/', '');
      try {
        await env.DB.prepare('DELETE FROM candidates WHERE id = ?').bind(id).run();
        return jsonResponse({ success: true, deleted: id });
      } catch (err: any) {
        return jsonResponse({ error: err.message }, 500);
      }
    }

    // 13. Notice for direct uploads (Requirement 10: R2 disabled to maintain 100% Free Plan)
    if (pathname === '/api/upload') {
      return jsonResponse(
        {
          error: 'Direct device uploads are disabled to keep MPM on Cloudflare 100% Free Plan without paid R2 storage.',
          instruction: 'Please paste existing image URLs (Blogger, Cloudinary, Imgur, Postimages) directly into the image URL field.',
        },
        400
      );
    }

    const supabase = getSupabaseConfig(env);

    // 14. POST /api/joinus - Register new supporter & issue OTP
    if (pathname === '/api/joinus' && request.method === 'POST') {
      try {
        const body = (await request.json()) as any;
        const firstName = String(body.firstName || '').trim().slice(0, 100);
        const middleName = String(body.middleName || '').trim().slice(0, 100);
        const lastName = String(body.lastName || '').trim().slice(0, 100);
        const email = String(body.email || '').trim().slice(0, 160);
        const rawPhone = String(body.phone || '').trim().replace(/\s+/g, '');
        const dateOfBirth = String(body.dateOfBirth || '').trim().slice(0, 32);
        const gender = String(body.gender || '').trim().slice(0, 32);
        const countryOfResidence = body.countryOfResidence === 'Other' ? 'Other' : 'Nigeria';
        const otherCountry = String(body.otherCountry || '').trim().slice(0, 100);
        const votingState = String(body.votingState || '').trim().slice(0, 64);
        const votingLga = String(body.votingLga || '').trim().slice(0, 100);
        const ward = String(body.ward || '').trim().slice(0, 100);
        const pollingUnit = String(body.pollingUnit || '').trim().slice(0, 200);
        const hasVotersCard = String(body.hasVotersCard || '').trim().slice(0, 64);
        const whyJoiningArr: string[] = Array.isArray(body.whyJoining)
          ? body.whyJoining.filter((r: any) => ['Vote', 'Volunteer', 'Support'].includes(String(r)))
          : [];
        const acceptedTerms = Boolean(body.acceptedTerms);
        const referredBy = String(body.referredBy || '').trim().toUpperCase().slice(0, 32);

        if (!firstName || !lastName || !rawPhone || !dateOfBirth || !gender || !votingState || !votingLga || !acceptedTerms) {
          return jsonResponse({ error: 'Please complete all mandatory fields and accept the Terms and Conditions.' }, 400);
        }
        if (whyJoiningArr.length === 0) {
          return jsonResponse({ error: 'Please select at least one reason for joining (Vote, Volunteer, or Support).' }, 400);
        }
        if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
          return jsonResponse({ error: 'Please provide a valid email address.' }, 400);
        }

        const cleanedDigits = rawPhone.replace(/^\+?234/, '').replace(/^0+/, '').replace(/\D/g, '');
        if (cleanedDigits.length < 7 || cleanedDigits.length > 15) {
          return jsonResponse({ error: 'Please enter a valid phone number.' }, 400);
        }
        const phone = rawPhone.startsWith('+') ? rawPhone : `+234${cleanedDigits}`;

        // Cryptographically secure 6-digit OTP & unique referral code
        const randBytes = new Uint32Array(2);
        crypto.getRandomValues(randBytes);
        const otpCode = String(100000 + (randBytes[0] % 900000));
        const referralCode = `MPM-${(randBytes[1] % 0xffffff).toString(36).toUpperCase().padStart(5, '0').slice(0, 6)}`;
        const id = `mem-${Date.now()}-${(randBytes[0] % 9999).toString().padStart(4, '0')}`;
        const createdAt = new Date().toISOString();

        let sheetSynced = 0;
        let sheetSyncedAt = '';

        // Optional server-side Google Apps Script Webhook forwarder (validated host)
        if (env.GOOGLE_SHEETS_WEBHOOK_URL) {
          try {
            const webhookUrl = new URL(env.GOOGLE_SHEETS_WEBHOOK_URL);
            const allowedHosts = ['script.google.com', 'script.googleusercontent.com'];
            if (
              webhookUrl.protocol === 'https:' &&
              allowedHosts.some((h) => webhookUrl.hostname === h || webhookUrl.hostname.endsWith(`.${h}`))
            ) {
              const hookRes = await fetch(webhookUrl.toString(), {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  id,
                  createdAt,
                  verified: 'Pending OTP',
                  firstName,
                  middleName,
                  lastName,
                  email,
                  phone,
                  dateOfBirth,
                  gender,
                  countryOfResidence: countryOfResidence === 'Other' && otherCountry ? `Other (${otherCountry})` : countryOfResidence,
                  votingState,
                  votingLga,
                  ward,
                  pollingUnit,
                  hasVotersCard,
                  whyJoining: whyJoiningArr.join(', '),
                  acceptedTerms: 'Yes',
                  referralCode,
                  referredBy,
                }),
              });
              if (hookRes.ok) {
                sheetSynced = 1;
                sheetSyncedAt = createdAt;
              }
            }
          } catch (hookErr) {
            console.warn('Optional webhook forward failed:', hookErr);
          }
        }

        // Persist to Supabase if configured
        if (supabase) {
          const sbRes = await supabaseFetch(supabase, '/rest/v1/campaign_members', {
            method: 'POST',
            headers: { Prefer: 'return=minimal' },
            body: JSON.stringify({
              id,
              first_name: firstName,
              middle_name: middleName,
              last_name: lastName,
              email,
              phone,
              date_of_birth: dateOfBirth,
              gender,
              country_of_residence: countryOfResidence,
              other_country: otherCountry,
              voting_state: votingState,
              voting_lga: votingLga,
              ward,
              polling_unit: pollingUnit,
              has_voters_card: hasVotersCard,
              why_joining: whyJoiningArr,
              accepted_terms: true,
              referral_code: referralCode,
              referred_by: referredBy,
              verified: false,
              otp_code: otpCode,
              sheet_synced: Boolean(sheetSynced),
              sheet_synced_at: sheetSyncedAt,
              created_at: createdAt,
            }),
          });
          if (!sbRes.ok) {
            console.error('Supabase insert error status:', sbRes.status);
            return jsonResponse(
              { error: 'Unable to save registration to Supabase. Please verify the campaign_members table and credentials.' },
              502
            );
          }
        }

        // Persist to Cloudflare D1 if bound
        if (env.DB) {
          if (!schemaEnsured) await ensureDatabaseSchema(env.DB);
          await env.DB.prepare(
            `INSERT INTO campaign_members (
              id, first_name, middle_name, last_name, email, phone, date_of_birth, gender,
              country_of_residence, other_country, voting_state, voting_lga, ward, polling_unit,
              has_voters_card, why_joining, accepted_terms, referral_code, referred_by,
              verified, otp_code, sheet_synced, sheet_synced_at, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
          )
            .bind(
              id,
              firstName,
              middleName,
              lastName,
              email,
              phone,
              dateOfBirth,
              gender,
              countryOfResidence,
              otherCountry,
              votingState,
              votingLga,
              ward,
              pollingUnit,
              hasVotersCard,
              JSON.stringify(whyJoiningArr),
              1,
              referralCode,
              referredBy,
              0,
              otpCode,
              sheetSynced,
              sheetSyncedAt,
              createdAt
            )
            .run();
        }

        return jsonResponse({
          success: true,
          storage: supabase ? 'supabase' : env.DB ? 'd1' : 'local',
          member: {
            id,
            firstName,
            middleName,
            lastName,
            email,
            phone,
            dateOfBirth,
            gender,
            countryOfResidence,
            otherCountry,
            votingState,
            votingLga,
            ward,
            pollingUnit,
            hasVotersCard,
            whyJoining: whyJoiningArr,
            acceptedTerms: true,
            referralCode,
            referredBy,
            verified: false,
            sheetSynced: Boolean(sheetSynced),
            sheetSyncedAt,
            createdAt,
          },
          otpPreview: otpCode,
        });
      } catch (err: any) {
        return jsonResponse({ error: err.message || 'Registration failed' }, 500);
      }
    }

    // 15. POST /api/joinus/verify-otp
    if (pathname === '/api/joinus/verify-otp' && request.method === 'POST') {
      if (!supabase && !env.DB) return jsonResponse({ error: 'Database unavailable' }, 503);
      try {
        const body = (await request.json()) as any;
        const memberId = String(body.memberId || '').trim();
        const otpCode = String(body.otpCode || '').trim();
        if (!memberId || !otpCode || !SAFE_ID_RE.test(memberId)) {
          return jsonResponse({ error: 'Valid Member ID and OTP code are required.' }, 400);
        }

        let row: any = null;
        let networkRows: any[] = [];

        if (supabase) {
          const findRes = await supabaseFetch(
            supabase,
            `/rest/v1/campaign_members?id=eq.${encodeURIComponent(memberId)}&limit=1`
          );
          if (!findRes.ok) return jsonResponse({ error: 'Database query failed.' }, 502);
          const foundList = (await findRes.json()) as any[];
          row = foundList?.[0] || null;

          if (row) {
            if (String(row.otp_code) !== otpCode) {
              return jsonResponse({ error: 'Invalid OTP code. Please check the 6-digit code and try again.' }, 400);
            }
            await supabaseFetch(
              supabase,
              `/rest/v1/campaign_members?id=eq.${encodeURIComponent(memberId)}`,
              {
                method: 'PATCH',
                headers: { Prefer: 'return=minimal' },
                body: JSON.stringify({ verified: true }),
              }
            );
            if (row.referral_code && SAFE_CODE_RE.test(String(row.referral_code))) {
              const netRes = await supabaseFetch(
                supabase,
                `/rest/v1/campaign_members?select=id,first_name,last_name,voting_lga,ward,why_joining,verified,created_at&referred_by=eq.${encodeURIComponent(row.referral_code)}&order=created_at.desc`
              );
              if (netRes.ok) {
                networkRows = (await netRes.json()) as any[];
              }
            }
          }
        }

        if (!row && env.DB) {
          if (!schemaEnsured) await ensureDatabaseSchema(env.DB);
          row = await env.DB.prepare('SELECT * FROM campaign_members WHERE id = ?')
            .bind(memberId)
            .first<any>();

          if (!row) return jsonResponse({ error: 'Member record not found.' }, 404);
          if (String(row.otp_code) !== otpCode) {
            return jsonResponse({ error: 'Invalid OTP code. Please check the 6-digit code and try again.' }, 400);
          }

          await env.DB.prepare('UPDATE campaign_members SET verified = 1 WHERE id = ?')
            .bind(memberId)
            .run();

          const d1Net = await env.DB.prepare(
            'SELECT id, first_name, last_name, voting_lga, ward, why_joining, verified, created_at FROM campaign_members WHERE referred_by = ? ORDER BY created_at DESC'
          )
            .bind(row.referral_code)
            .all<any>();
          networkRows = d1Net.results || [];
        }

        if (!row) return jsonResponse({ error: 'Member record not found.' }, 404);

        return jsonResponse({
          success: true,
          member: {
            id: row.id,
            firstName: row.first_name,
            middleName: row.middle_name || '',
            lastName: row.last_name,
            email: row.email || '',
            phone: row.phone,
            dateOfBirth: row.date_of_birth,
            gender: row.gender,
            countryOfResidence: row.country_of_residence,
            otherCountry: row.other_country || '',
            votingState: row.voting_state,
            votingLga: row.voting_lga,
            ward: row.ward || '',
            pollingUnit: row.polling_unit || '',
            hasVotersCard: row.has_voters_card || '',
            whyJoining: parseWhyJoining(row.why_joining),
            acceptedTerms: Boolean(row.accepted_terms),
            referralCode: row.referral_code,
            referredBy: row.referred_by || '',
            verified: true,
            sheetSynced: Boolean(row.sheet_synced),
            sheetSyncedAt: row.sheet_synced_at || '',
            createdAt: row.created_at,
          },
          network: (networkRows || []).map((n: any) => ({
            id: n.id,
            initials: `${String(n.first_name || 'M')[0] || 'M'}${String(n.last_name || 'P')[0] || 'P'}`.toUpperCase(),
            displayName: `${n.first_name} ${String(n.last_name || '').slice(0, 1)}.`,
            votingLga: n.voting_lga,
            ward: n.ward || '',
            whyJoining: parseWhyJoining(n.why_joining),
            verified: Boolean(n.verified),
            createdAt: n.created_at,
          })),
        });
      } catch (err: any) {
        return jsonResponse({ error: err.message || 'Verification failed' }, 500);
      }
    }

    // 16. POST /api/joinus/resend-otp
    if (pathname === '/api/joinus/resend-otp' && request.method === 'POST') {
      if (!supabase && !env.DB) return jsonResponse({ error: 'Database unavailable' }, 503);
      try {
        const body = (await request.json()) as any;
        const memberId = String(body.memberId || '').trim();
        if (!memberId || !SAFE_ID_RE.test(memberId)) {
          return jsonResponse({ error: 'Valid Member ID is required.' }, 400);
        }

        const randBytes = new Uint32Array(1);
        crypto.getRandomValues(randBytes);
        const otpCode = String(100000 + (randBytes[0] % 900000));

        if (supabase) {
          await supabaseFetch(
            supabase,
            `/rest/v1/campaign_members?id=eq.${encodeURIComponent(memberId)}`,
            {
              method: 'PATCH',
              headers: { Prefer: 'return=minimal' },
              body: JSON.stringify({ otp_code: otpCode }),
            }
          );
        }

        if (env.DB) {
          await env.DB.prepare('UPDATE campaign_members SET otp_code = ? WHERE id = ?')
            .bind(otpCode, memberId)
            .run();
        }

        return jsonResponse({ success: true, otpPreview: otpCode });
      } catch (err: any) {
        return jsonResponse({ error: err.message || 'Failed to resend OTP' }, 500);
      }
    }

    // 17. POST /api/joinus/login (Find returning supporter by phone/email & request OTP)
    if (pathname === '/api/joinus/login' && request.method === 'POST') {
      if (!supabase && !env.DB) return jsonResponse({ error: 'Database unavailable' }, 503);
      try {
        const body = (await request.json()) as any;
        const identifier = String(body.identifier || '').trim().slice(0, 160);
        if (!identifier) return jsonResponse({ error: 'Please enter your registered phone number or email.' }, 400);

        const cleanedDigits = identifier.replace(/^\+?234/, '').replace(/^0+/, '').replace(/\D/g, '');
        const normalizedPhone = cleanedDigits ? `+234${cleanedDigits}` : '';

        let row: any = null;
        if (supabase) {
          if (identifier.includes('@')) {
            const emailRes = await supabaseFetch(
              supabase,
              `/rest/v1/campaign_members?email=ilike.${encodeURIComponent(identifier)}&order=created_at.desc&limit=1`
            );
            if (emailRes.ok) {
              const rows = (await emailRes.json()) as any[];
              row = rows?.[0] || null;
            }
          } else if (normalizedPhone) {
            const phoneRes = await supabaseFetch(
              supabase,
              `/rest/v1/campaign_members?phone=eq.${encodeURIComponent(normalizedPhone)}&order=created_at.desc&limit=1`
            );
            if (phoneRes.ok) {
              const rows = (await phoneRes.json()) as any[];
              row = rows?.[0] || null;
            }
          }
        }

        if (!row && env.DB) {
          if (!schemaEnsured) await ensureDatabaseSchema(env.DB);
          row = await env.DB.prepare(
            'SELECT * FROM campaign_members WHERE LOWER(email) = LOWER(?) OR phone = ? OR phone = ? ORDER BY created_at DESC LIMIT 1'
          )
            .bind(identifier, identifier, normalizedPhone)
            .first<any>();
        }

        if (!row) {
          return jsonResponse({ error: 'No registration found with that phone number or email.' }, 404);
        }

        const randBytes = new Uint32Array(1);
        crypto.getRandomValues(randBytes);
        const otpCode = String(100000 + (randBytes[0] % 900000));

        if (supabase && SAFE_ID_RE.test(String(row.id))) {
          await supabaseFetch(
            supabase,
            `/rest/v1/campaign_members?id=eq.${encodeURIComponent(String(row.id))}`,
            {
              method: 'PATCH',
              headers: { Prefer: 'return=minimal' },
              body: JSON.stringify({ otp_code: otpCode }),
            }
          );
        }
        if (env.DB) {
          await env.DB.prepare('UPDATE campaign_members SET otp_code = ? WHERE id = ?')
            .bind(otpCode, row.id)
            .run();
        }

        return jsonResponse({
          success: true,
          memberId: row.id,
          firstName: row.first_name,
          phoneMasked: `${String(row.phone).slice(0, 6)}****${String(row.phone).slice(-3)}`,
          emailMasked: row.email ? `${String(row.email).slice(0, 3)}***@${String(row.email).split('@')[1] || ''}` : '',
          otpPreview: otpCode,
        });
      } catch (err: any) {
        return jsonResponse({ error: err.message || 'Lookup failed' }, 500);
      }
    }

    // 18. GET /api/joinus/network?code=... (Anonymized public network breakdown for a member's referral link)
    if (pathname === '/api/joinus/network' && request.method === 'GET') {
      if (!supabase && !env.DB) return jsonResponse({ network: [] }, 200);
      try {
        const code = (url.searchParams.get('code') || '').trim().toUpperCase();
        if (!code || !SAFE_CODE_RE.test(code)) return jsonResponse({ network: [] }, 200);

        let results: any[] = [];
        if (supabase) {
          const netRes = await supabaseFetch(
            supabase,
            `/rest/v1/campaign_members?select=id,first_name,last_name,voting_lga,ward,why_joining,verified,created_at&referred_by=eq.${encodeURIComponent(code)}&order=created_at.desc`
          );
          if (netRes.ok) {
            results = (await netRes.json()) as any[];
          }
        } else if (env.DB) {
          const d1Res = await env.DB.prepare(
            'SELECT id, first_name, last_name, voting_lga, ward, why_joining, verified, created_at FROM campaign_members WHERE referred_by = ? ORDER BY created_at DESC'
          )
            .bind(code)
            .all<any>();
          results = d1Res.results || [];
        }

        return jsonResponse({
          network: (results || []).map((n: any) => ({
            id: n.id,
            initials: `${String(n.first_name || 'M')[0] || 'M'}${String(n.last_name || 'P')[0] || 'P'}`.toUpperCase(),
            displayName: `${n.first_name} ${String(n.last_name || '').slice(0, 1)}.`,
            votingLga: n.voting_lga,
            ward: n.ward || '',
            whyJoining: parseWhyJoining(n.why_joining),
            verified: Boolean(n.verified),
            createdAt: n.created_at,
          })),
        });
      } catch {
        return jsonResponse({ network: [] }, 200);
      }
    }

    // 19. GET /api/joinus/members (Admin-authenticated listing for Admin & Google Sheets sync)
    if (pathname === '/api/joinus/members' && request.method === 'GET') {
      if (!isAuthorized(request, env)) {
        return authJsonResponse({ error: 'Unauthorized: Admin authentication required.' }, 401);
      }
      if (!supabase && !env.DB) return authJsonResponse([], 200);
      try {
        const publicCols =
          'id,first_name,middle_name,last_name,email,phone,date_of_birth,gender,country_of_residence,other_country,voting_state,voting_lga,ward,polling_unit,has_voters_card,why_joining,accepted_terms,referral_code,referred_by,verified,sheet_synced,sheet_synced_at,created_at';

        if (supabase) {
          const res = await supabaseFetch(
            supabase,
            `/rest/v1/campaign_members?select=${publicCols}&order=created_at.desc`
          );
          if (!res.ok) {
            console.error('Supabase members fetch failed:', res.status);
            return authJsonResponse({ error: 'Unable to fetch members from Supabase.' }, 502);
          }
          const rows = (await res.json()) as any[];
          return authJsonResponse(rows || [], 200);
        }

        if (env.DB) {
          if (!schemaEnsured) await ensureDatabaseSchema(env.DB);
          const { results } = await env.DB.prepare(
            'SELECT id, first_name, middle_name, last_name, email, phone, date_of_birth, gender, country_of_residence, other_country, voting_state, voting_lga, ward, polling_unit, has_voters_card, why_joining, accepted_terms, referral_code, referred_by, verified, sheet_synced, sheet_synced_at, created_at FROM campaign_members ORDER BY created_at DESC'
          ).all<any>();
          return authJsonResponse(results || [], 200);
        }
        return authJsonResponse([], 200);
      } catch (err: any) {
        return authJsonResponse({ error: err.message || 'Failed to load members' }, 500);
      }
    }

    // 19b. GET /api/admin/supabase-members (Dedicated Admin reader directly from Supabase table)
    if (pathname === '/api/admin/supabase-members' && request.method === 'GET') {
      if (!isAuthorized(request, env)) {
        return authJsonResponse({ error: 'Unauthorized: Admin authentication required.' }, 401);
      }
      const mapRow = (r: any) => ({
        id: r.id,
        firstName: r.first_name,
        middleName: r.middle_name || '',
        lastName: r.last_name,
        email: r.email || '',
        phone: r.phone,
        dateOfBirth: r.date_of_birth,
        gender: r.gender,
        countryOfResidence: r.country_of_residence === 'Other' ? 'Other' : 'Nigeria',
        otherCountry: r.other_country || '',
        votingState: r.voting_state,
        votingLga: r.voting_lga,
        ward: r.ward || '',
        pollingUnit: r.polling_unit || '',
        hasVotersCard: r.has_voters_card || '',
        whyJoining: parseWhyJoining(r.why_joining),
        acceptedTerms: Boolean(r.accepted_terms),
        referralCode: r.referral_code,
        referredBy: r.referred_by || '',
        verified: Boolean(r.verified),
        sheetSynced: Boolean(r.sheet_synced),
        sheetSyncedAt: r.sheet_synced_at || '',
        createdAt: r.created_at,
      });

      if (!supabase) {
        let fallbackRows: any[] = [];
        if (env.DB) {
          try {
            if (!schemaEnsured) await ensureDatabaseSchema(env.DB);
            const { results } = await env.DB.prepare(
              'SELECT id, first_name, middle_name, last_name, email, phone, date_of_birth, gender, country_of_residence, other_country, voting_state, voting_lga, ward, polling_unit, has_voters_card, why_joining, accepted_terms, referral_code, referred_by, verified, sheet_synced, sheet_synced_at, created_at FROM campaign_members ORDER BY created_at DESC'
            ).all<any>();
            fallbackRows = (results || []).map(mapRow);
          } catch {
            fallbackRows = [];
          }
        }
        return authJsonResponse(
          {
            connected: false,
            source: env.DB ? 'd1' : 'unconfigured',
            message:
              'Supabase server credentials (SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY) are not configured yet.',
            members: fallbackRows,
          },
          200
        );
      }

      try {
        const publicCols =
          'id,first_name,middle_name,last_name,email,phone,date_of_birth,gender,country_of_residence,other_country,voting_state,voting_lga,ward,polling_unit,has_voters_card,why_joining,accepted_terms,referral_code,referred_by,verified,sheet_synced,sheet_synced_at,created_at';
        const sbRes = await supabaseFetch(
          supabase,
          `/rest/v1/campaign_members?select=${publicCols}&order=created_at.desc`
        );
        if (!sbRes.ok) {
          console.error('Supabase admin read error status:', sbRes.status);
          return authJsonResponse(
            {
              connected: false,
              source: 'supabase_error',
              message:
                'Connected to Supabase URL, but could not query public.campaign_members. Verify you ran the SQL schema in Supabase SQL Editor.',
              members: [],
            },
            200
          );
        }
        const rows = (await sbRes.json()) as any[];
        const mapped = (rows || []).map(mapRow);
        return authJsonResponse(
          {
            connected: true,
            source: 'supabase',
            message: `Live connection active: ${mapped.length} record(s) loaded from Supabase table campaign_members.`,
            members: mapped,
          },
          200
        );
      } catch {
        return authJsonResponse(
          {
            connected: false,
            source: 'supabase_error',
            message: 'Unable to reach Supabase right now. Check SUPABASE_URL and network access.',
            members: [],
          },
          200
        );
      }
    }

    // 20. POST /api/joinus/mark-synced (Admin-authenticated Google Sheet sync marker)
    if (pathname === '/api/joinus/mark-synced' && request.method === 'POST') {
      if (!isAuthorized(request, env)) {
        return authJsonResponse({ error: 'Unauthorized: Admin authentication required.' }, 401);
      }
      if (!supabase && !env.DB) return authJsonResponse({ error: 'Database unavailable' }, 503);
      try {
        const body = (await request.json()) as any;
        const ids: string[] = Array.isArray(body.ids)
          ? body.ids.map(String).filter((id: string) => SAFE_ID_RE.test(id))
          : [];
        const syncedAt = new Date().toISOString();

        if (supabase && ids.length > 0) {
          const inFilter = ids.map((id) => encodeURIComponent(id)).join(',');
          const patchRes = await supabaseFetch(
            supabase,
            `/rest/v1/campaign_members?id=in.(${inFilter})`,
            {
              method: 'PATCH',
              headers: { Prefer: 'return=minimal' },
              body: JSON.stringify({ sheet_synced: true, sheet_synced_at: syncedAt }),
            }
          );
          if (!patchRes.ok) {
            return authJsonResponse({ error: 'Failed to mark records synced in Supabase.' }, 502);
          }
        }

        if (env.DB) {
          for (const id of ids) {
            await env.DB.prepare('UPDATE campaign_members SET sheet_synced = 1, sheet_synced_at = ? WHERE id = ?')
              .bind(syncedAt, id)
              .run();
          }
        }

        return authJsonResponse({ success: true, syncedCount: ids.length });
      } catch (err: any) {
        return authJsonResponse({ error: err.message || 'Mark synced failed' }, 500);
      }
    }

    // 21. DELETE /api/joinus/members/:id (Admin-authenticated)
    if (pathname.startsWith('/api/joinus/members/') && request.method === 'DELETE') {
      if (!isAuthorized(request, env)) {
        return authJsonResponse({ error: 'Unauthorized: Admin authentication required.' }, 401);
      }
      if (!supabase && !env.DB) return authJsonResponse({ error: 'Database unavailable' }, 503);
      const id = pathname.replace('/api/joinus/members/', '').trim();
      if (!SAFE_ID_RE.test(id)) {
        return authJsonResponse({ error: 'Invalid member ID.' }, 400);
      }
      try {
        if (supabase) {
          const delRes = await supabaseFetch(
            supabase,
            `/rest/v1/campaign_members?id=eq.${encodeURIComponent(id)}`,
            {
              method: 'DELETE',
              headers: { Prefer: 'return=minimal' },
            }
          );
          if (!delRes.ok) {
            return authJsonResponse({ error: 'Failed to delete record from Supabase.' }, 502);
          }
        }
        if (env.DB) {
          await env.DB.prepare('DELETE FROM campaign_members WHERE id = ?').bind(id).run();
        }
        return authJsonResponse({ success: true, deleted: id });
      } catch (err: any) {
        return authJsonResponse({ error: err.message || 'Delete failed' }, 500);
      }
    }

    // Fallback to Static Frontend Assets (Single Page App)
    if (env.ASSETS) {
      return env.ASSETS.fetch(request);
    }

    return new Response('Mimikay Political Movement Application', { status: 200 });
  },
};
