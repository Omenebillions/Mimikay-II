import {
  MPMEvent,
  SiteSettings,
  CampaignPopup,
  CorePillar,
  APCCandidate,
  SoundCloudTrack,
  CampaignMember,
  JoinReason,
  NetworkMemberSummary,
} from '../types';
import {
  SEED_EVENTS,
  SEED_SETTINGS,
  SEED_CAMPAIGNS,
  SEED_PILLARS,
  SEED_CANDIDATES,
  SEED_SOUNDCLOUD_TRACKS,
} from '../data/seedData';

const STORAGE_KEYS = {
  EVENTS: 'mpm_events_data_v1',
  SETTINGS: 'mpm_settings_data_v1',
  CAMPAIGNS: 'mpm_campaigns_data_v1',
  CANDIDATES: 'mpm_candidates_data_v1',
  SOUNDCLOUD_TRACKS: 'mpm_soundcloud_tracks_v1',
  DISMISSED_CAMPAIGNS: 'mpm_dismissed_campaigns_v1',
  ADMIN_AUTH: 'mpm_admin_authenticated_v1',
  ADMIN_EMAIL: 'mpm_admin_email_v1',
  CAMPAIGN_MEMBERS: 'mpm_campaign_members_v1',
  ACTIVE_MEMBER_ID: 'mpm_active_member_id_v1',
};

// Clean any accidental base64 image strings to ensure zero base64 database storage
function sanitizeImageUrl(url: string | undefined, fallback: string): string {
  if (!url) return fallback;
  // If url is a large base64 image, discard it and return the authentic Blogger fallback
  if (url.startsWith('data:image/') && url.length > 500) {
    return fallback;
  }
  return url;
}

class StoreService {
  private events: MPMEvent[] = [];
  private settings: SiteSettings = SEED_SETTINGS;
  private campaigns: CampaignPopup[] = [];
  private candidates: APCCandidate[] = [];
  private soundCloudTracks: SoundCloudTrack[] = [];
  private initialized = false;

  constructor() {
    this.init();
  }

  public init(): void {
    if (typeof window === 'undefined') return;

    try {
      // 1. Load Settings
      const savedSettings = localStorage.getItem(STORAGE_KEYS.SETTINGS);
      if (savedSettings) {
        this.settings = { ...SEED_SETTINGS, ...JSON.parse(savedSettings) };
      } else {
        this.settings = { ...SEED_SETTINGS };
        localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(this.settings));
      }

      // 2. Load Events (idempotent seed initialization & sanitize base64)
      const savedEvents = localStorage.getItem(STORAGE_KEYS.EVENTS);
      if (savedEvents) {
        const parsed = JSON.parse(savedEvents) as MPMEvent[];
        const sanitized = parsed.map((e, idx) => ({
          ...e,
          imageUrl: sanitizeImageUrl(e.imageUrl, SEED_EVENTS[idx % SEED_EVENTS.length].imageUrl),
        }));
        const existingIds = new Set(sanitized.map((e) => e.id));
        const merged = [...sanitized];
        for (const seed of SEED_EVENTS) {
          if (!existingIds.has(seed.id)) {
            merged.push(seed);
          }
        }
        this.events = merged;
      } else {
        this.events = [...SEED_EVENTS];
        localStorage.setItem(STORAGE_KEYS.EVENTS, JSON.stringify(this.events));
      }

      // 3. Load Campaigns
      const savedCampaigns = localStorage.getItem(STORAGE_KEYS.CAMPAIGNS);
      if (savedCampaigns) {
        this.campaigns = JSON.parse(savedCampaigns);
      } else {
        this.campaigns = [...SEED_CAMPAIGNS];
        localStorage.setItem(STORAGE_KEYS.CAMPAIGNS, JSON.stringify(this.campaigns));
      }

      // 4. Load Candidates Popups (purging Omo-Agege and sanitizing base64)
      const savedCandidates = localStorage.getItem(STORAGE_KEYS.CANDIDATES);
      if (savedCandidates) {
        const parsedCand = (JSON.parse(savedCandidates) as APCCandidate[])
          .filter((c) => c.id !== 'cand-5' && !c.name?.toLowerCase().includes('omo-agege'))
          .map((c, idx) => ({
            ...c,
            imageUrl: sanitizeImageUrl(c.imageUrl, SEED_CANDIDATES[idx % SEED_CANDIDATES.length].imageUrl),
            enabled: c.enabled === undefined || c.enabled === null ? true : Boolean(c.enabled),
          }));
        const existingCandIds = new Set(parsedCand.map((c) => c.id));
        const mergedCand = [...parsedCand];
        for (const seed of SEED_CANDIDATES) {
          if (!existingCandIds.has(seed.id)) {
            mergedCand.push(seed);
          }
        }
        // Ensure at least one valid enabled candidate if storage was left completely empty
        const validCand = mergedCand.filter((c) => Boolean(c.imageUrl));
        this.candidates = validCand.length > 0 ? validCand : [...SEED_CANDIDATES];
        localStorage.setItem(STORAGE_KEYS.CANDIDATES, JSON.stringify(this.candidates));
      } else {
        this.candidates = [...SEED_CANDIDATES];
        localStorage.setItem(STORAGE_KEYS.CANDIDATES, JSON.stringify(this.candidates));
      }

      // 5. Load Audio Tracks (YouTube Music & SoundCloud)
      const savedTracks = localStorage.getItem(STORAGE_KEYS.SOUNDCLOUD_TRACKS);
      if (savedTracks) {
        const parsedTracks = JSON.parse(savedTracks) as SoundCloudTrack[];
        const mergedTracks = [...parsedTracks];
        for (const seed of SEED_SOUNDCLOUD_TRACKS) {
          if (!mergedTracks.some(t => t.url === seed.url || t.id === seed.id)) {
            mergedTracks.unshift(seed);
          }
        }
        this.soundCloudTracks = mergedTracks;
        localStorage.setItem(STORAGE_KEYS.SOUNDCLOUD_TRACKS, JSON.stringify(this.soundCloudTracks));
      } else {
        this.soundCloudTracks = [...SEED_SOUNDCLOUD_TRACKS];
        localStorage.setItem(STORAGE_KEYS.SOUNDCLOUD_TRACKS, JSON.stringify(this.soundCloudTracks));
      }

      // Ensure soundCloudUrl is set to the default YouTube Music APC song
      if (!this.settings.soundCloudUrl || this.settings.soundCloudUrl.includes('all-progressives-congress-apc-campaign-songs')) {
        this.settings.soundCloudUrl = SEED_SETTINGS.soundCloudUrl;
        this.settings.soundCloudEnabled = true;
        this.settings.soundCloudAutoplay = true;
        localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(this.settings));
      }

      this.initialized = true;

      // Asynchronously sync with Cloudflare D1 server-side API if available
      this.syncWithServer();
    } catch (err) {
      console.error('Error initializing MPM store:', err);
      this.settings = { ...SEED_SETTINGS };
      this.events = [...SEED_EVENTS];
      this.campaigns = [...SEED_CAMPAIGNS];
      this.candidates = [...SEED_CANDIDATES];
      this.soundCloudTracks = [...SEED_SOUNDCLOUD_TRACKS];
    }
  }

  // Background hydration from Cloudflare D1 SQL
  private async syncWithServer(): Promise<void> {
    if (typeof window === 'undefined') return;
    try {
      // 1. Fetch settings from D1
      const settingsRes = await fetch('/api/settings').catch(() => null);
      if (
        settingsRes &&
        settingsRes.ok &&
        (settingsRes.headers.get('content-type') || '').includes('application/json')
      ) {
        const serverSettings = await settingsRes.json();
        if (serverSettings && serverSettings.hero_headline) {
          this.settings = {
            ...this.settings,
            heroHeadline: serverSettings.hero_headline || this.settings.heroHeadline,
            heroSubtitle: serverSettings.hero_subtitle || this.settings.heroSubtitle,
            announcementText: serverSettings.announcement_text || this.settings.announcementText,
            blogUrl: serverSettings.blog_url || this.settings.blogUrl,
            whatsappGroupUrl: serverSettings.whatsapp_group_url || this.settings.whatsappGroupUrl,
            soundCloudUrl: serverSettings.soundcloud_url || this.settings.soundCloudUrl,
            soundCloudEnabled: serverSettings.soundcloud_enabled !== undefined ? Boolean(serverSettings.soundcloud_enabled) : this.settings.soundCloudEnabled,
          };
          window.dispatchEvent(new CustomEvent('mpm-settings-updated', { detail: this.settings }));
        }
      }

      // 2. Fetch events from D1
      const eventsRes = await fetch('/api/events').catch(() => null);
      if (
        eventsRes &&
        eventsRes.ok &&
        (eventsRes.headers.get('content-type') || '').includes('application/json')
      ) {
        const serverEvents = await eventsRes.json();
        if (Array.isArray(serverEvents) && serverEvents.length > 0) {
          const mapped: MPMEvent[] = serverEvents.map((r: any) => ({
            id: r.id,
            slug: r.slug,
            title: r.title,
            summary: r.summary,
            content: r.content,
            imageUrl: r.image_url,
            youtubeId: r.youtube_id || undefined,
            eventDate: r.event_date,
            location: r.location || '',
            published: Boolean(r.published),
            featured: Boolean(r.featured),
            category: r.category || 'General',
            createdAt: r.created_at || new Date().toISOString(),
            updatedAt: r.updated_at || new Date().toISOString(),
          }));
          this.events = mapped;
          localStorage.setItem(STORAGE_KEYS.EVENTS, JSON.stringify(this.events));
          window.dispatchEvent(new CustomEvent('mpm-events-updated', { detail: this.events }));
        }
      }

      // 3. Fetch candidates from D1
      const candRes = await fetch('/api/candidates').catch(() => null);
      if (
        candRes &&
        candRes.ok &&
        (candRes.headers.get('content-type') || '').includes('application/json')
      ) {
        const serverCands = await candRes.json();
        if (Array.isArray(serverCands) && serverCands.length > 0) {
          const mappedCand: APCCandidate[] = serverCands
            .map((r: any, idx: number) => ({
              id: r.id,
              name: r.name,
              office: r.office || '',
              party: r.party || 'All Progressives Congress (APC)',
              headline: r.headline || '',
              message: r.message || '',
              imageUrl: sanitizeImageUrl(
                r.image_url || r.imageUrl,
                SEED_CANDIDATES[idx % SEED_CANDIDATES.length].imageUrl
              ),
              ctaText: r.cta_text || r.ctaText || 'Learn More',
              ctaUrl: r.cta_url || r.ctaUrl || '',
              orderIndex: r.order_index ?? r.orderIndex ?? idx + 1,
              enabled:
                r.enabled === undefined || r.enabled === null
                  ? true
                  : r.enabled === true ||
                    r.enabled === 1 ||
                    r.enabled === '1' ||
                    r.enabled === 'true',
            }))
            .filter(
              (c) =>
                c.id !== 'cand-5' &&
                !c.name?.toLowerCase().includes('omo-agege') &&
                Boolean(c.imageUrl)
            );
          if (mappedCand.length > 0) {
            this.candidates = mappedCand;
            localStorage.setItem(STORAGE_KEYS.CANDIDATES, JSON.stringify(this.candidates));
            window.dispatchEvent(new CustomEvent('mpm-candidates-updated', { detail: this.candidates }));
          }
        }
      }
    } catch {
      // Graceful offline fallback
    }
  }

  private getAuthHeaders(): Record<string, string> {
    return {
      'Content-Type': 'application/json',
      Authorization: 'Bearer mpm2026',
      'X-Admin-Email': this.getAdminEmail() || 'tintvillenigeria@gmail.com',
    };
  }

  public getPillars(): CorePillar[] {
    return SEED_PILLARS;
  }

  // --- SETTINGS ---
  public getSettings(): SiteSettings {
    if (!this.initialized) this.init();
    return { ...this.settings };
  }

  public updateSettings(updates: Partial<SiteSettings>): SiteSettings {
    this.settings = { ...this.settings, ...updates };
    try {
      localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(this.settings));
      window.dispatchEvent(new CustomEvent('mpm-settings-updated', { detail: this.settings }));
      // Server-side write to Cloudflare D1
      fetch('/api/settings', {
        method: 'POST',
        headers: this.getAuthHeaders(),
        body: JSON.stringify(this.settings),
      }).catch(() => null);
    } catch (err) {
      console.error('Failed to save settings:', err);
    }
    return { ...this.settings };
  }

  // --- EVENTS ---
  public getEvents(includeUnpublished = false): MPMEvent[] {
    if (!this.initialized) this.init();
    const list = includeUnpublished ? this.events : this.events.filter((e) => e.published);
    return [...list].sort(
      (a, b) => new Date(b.eventDate || b.createdAt).getTime() - new Date(a.eventDate || a.createdAt).getTime()
    );
  }

  public getEventBySlug(slug: string): MPMEvent | undefined {
    if (!this.initialized) this.init();
    return this.events.find((e) => e.slug === slug);
  }

  public getEventById(id: string): MPMEvent | undefined {
    if (!this.initialized) this.init();
    return this.events.find((e) => e.id === id);
  }

  public saveEvent(event: Omit<MPMEvent, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }): MPMEvent {
    const now = new Date().toISOString();
    let saved: MPMEvent;

    if (event.id) {
      const index = this.events.findIndex((e) => e.id === event.id);
      if (index >= 0) {
        saved = {
          ...this.events[index],
          ...event,
          id: event.id,
          updatedAt: now,
        };
        this.events[index] = saved;
      } else {
        saved = {
          ...event,
          id: event.id,
          createdAt: now,
          updatedAt: now,
        };
        this.events.unshift(saved);
      }
    } else {
      const generatedId = 'evt-' + Date.now();
      const generatedSlug = (event.slug || event.title)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)+/g, '');

      saved = {
        ...event,
        id: generatedId,
        slug: generatedSlug,
        createdAt: now,
        updatedAt: now,
      };
      this.events.unshift(saved);
    }

    try {
      localStorage.setItem(STORAGE_KEYS.EVENTS, JSON.stringify(this.events));
      window.dispatchEvent(new CustomEvent('mpm-events-updated', { detail: this.events }));
      // Server-side write to Cloudflare D1
      fetch('/api/events', {
        method: 'POST',
        headers: this.getAuthHeaders(),
        body: JSON.stringify(saved),
      }).catch(() => null);
    } catch (err) {
      console.error('Failed to save event:', err);
    }

    return saved;
  }

  public deleteEvent(id: string): boolean {
    const beforeCount = this.events.length;
    this.events = this.events.filter((e) => e.id !== id);
    if (this.events.length !== beforeCount) {
      try {
        localStorage.setItem(STORAGE_KEYS.EVENTS, JSON.stringify(this.events));
        window.dispatchEvent(new CustomEvent('mpm-events-updated', { detail: this.events }));
        // Server-side write to Cloudflare D1
        fetch(`/api/events/${id}`, {
          method: 'DELETE',
          headers: this.getAuthHeaders(),
        }).catch(() => null);
      } catch (err) {
        console.error('Failed to delete event:', err);
      }
      return true;
    }
    return false;
  }

  // --- CANDIDATES (SWIPABLE APC POPUP CAROUSEL) ---
  public getCandidates(onlyEnabled = true): APCCandidate[] {
    if (!this.initialized) this.init();
    if (this.candidates.length === 0) {
      this.candidates = [...SEED_CANDIDATES];
    }
    const list = onlyEnabled
      ? this.candidates.filter((c) => c.enabled && Boolean(c.imageUrl))
      : this.candidates;
    // If all candidates were left disabled/corrupted with no active items on public load, recover seed items
    const resolved = onlyEnabled && list.length === 0 ? SEED_CANDIDATES : list;
    return [...resolved].sort((a, b) => (a.orderIndex ?? 1) - (b.orderIndex ?? 1));
  }

  public saveCandidate(candidate: Omit<APCCandidate, 'id'> & { id?: string }): APCCandidate {
    let saved: APCCandidate;
    if (candidate.id) {
      const index = this.candidates.findIndex((c) => c.id === candidate.id);
      if (index >= 0) {
        saved = { ...this.candidates[index], ...candidate, id: candidate.id };
        this.candidates[index] = saved;
      } else {
        saved = { ...candidate, id: candidate.id };
        this.candidates.push(saved);
      }
    } else {
      saved = {
        ...candidate,
        id: 'cand-' + Date.now(),
        orderIndex: this.candidates.length + 1,
      };
      this.candidates.push(saved);
    }

    try {
      localStorage.setItem(STORAGE_KEYS.CANDIDATES, JSON.stringify(this.candidates));
      window.dispatchEvent(new CustomEvent('mpm-candidates-updated', { detail: this.candidates }));
      // Server-side write to Cloudflare D1
      fetch('/api/candidates', {
        method: 'POST',
        headers: this.getAuthHeaders(),
        body: JSON.stringify(saved),
      }).catch(() => null);
    } catch (err) {
      console.error('Failed to save candidate:', err);
    }
    return saved;
  }

  public deleteCandidate(id: string): boolean {
    const beforeCount = this.candidates.length;
    this.candidates = this.candidates.filter((c) => c.id !== id);
    if (this.candidates.length !== beforeCount) {
      try {
        localStorage.setItem(STORAGE_KEYS.CANDIDATES, JSON.stringify(this.candidates));
        window.dispatchEvent(new CustomEvent('mpm-candidates-updated', { detail: this.candidates }));
        // Server-side write to Cloudflare D1
        fetch(`/api/candidates/${id}`, {
          method: 'DELETE',
          headers: this.getAuthHeaders(),
        }).catch(() => null);
      } catch (err) {
        console.error('Failed to delete candidate:', err);
      }
      return true;
    }
    return false;
  }

  // --- CAMPAIGNS ---
  public getCampaigns(): CampaignPopup[] {
    if (!this.initialized) this.init();
    return [...this.campaigns];
  }

  public getActiveCampaign(isHomepage = true): CampaignPopup | null {
    if (!this.initialized) this.init();
    const today = new Date().toISOString().split('T')[0];

    const active = this.campaigns.find((c) => {
      if (!c.enabled || c.isPaused) return false;
      if (c.homepageOnly && !isHomepage) return false;
      if (c.startDate && c.startDate > today) return false;
      if (c.endDate && c.endDate < today) return false;

      // Check suppression period
      if (typeof window !== 'undefined') {
        try {
          const dismissedRaw = localStorage.getItem(STORAGE_KEYS.DISMISSED_CAMPAIGNS);
          if (dismissedRaw) {
            const dismissed = JSON.parse(dismissedRaw);
            const dismissedAt = dismissed[c.id];
            if (dismissedAt) {
              const diffMs = Date.now() - dismissedAt;
              const diffDays = diffMs / (1000 * 60 * 60 * 24);
              if (diffDays < (c.dismissalFrequencyDays || 1)) {
                return false;
              }
            }
          }
        } catch {
          // continue
        }
      }

      return true;
    });

    return active || null;
  }

  public dismissCampaign(campaignId: string): void {
    if (typeof window === 'undefined') return;
    try {
      const dismissedRaw = localStorage.getItem(STORAGE_KEYS.DISMISSED_CAMPAIGNS) || '{}';
      const dismissed = JSON.parse(dismissedRaw);
      dismissed[campaignId] = Date.now();
      localStorage.setItem(STORAGE_KEYS.DISMISSED_CAMPAIGNS, JSON.stringify(dismissed));
    } catch (err) {
      console.error('Failed to record campaign dismissal:', err);
    }
  }

  public saveCampaign(campaign: Omit<CampaignPopup, 'id' | 'createdAt'> & { id?: string }): CampaignPopup {
    let saved: CampaignPopup;
    if (campaign.id) {
      const index = this.campaigns.findIndex((c) => c.id === campaign.id);
      if (index >= 0) {
        saved = { ...this.campaigns[index], ...campaign, id: campaign.id };
        this.campaigns[index] = saved;
      } else {
        saved = { ...campaign, id: campaign.id, createdAt: new Date().toISOString() };
        this.campaigns.unshift(saved);
      }
    } else {
      saved = {
        ...campaign,
        id: 'camp-' + Date.now(),
        createdAt: new Date().toISOString(),
      };
      this.campaigns.unshift(saved);
    }

    try {
      localStorage.setItem(STORAGE_KEYS.CAMPAIGNS, JSON.stringify(this.campaigns));
      window.dispatchEvent(new CustomEvent('mpm-campaigns-updated', { detail: this.campaigns }));
      // Server-side write to Cloudflare D1
      fetch('/api/campaigns', {
        method: 'POST',
        headers: this.getAuthHeaders(),
        body: JSON.stringify(saved),
      }).catch(() => null);
    } catch (err) {
      console.error('Failed to save campaign:', err);
    }
    return saved;
  }

  public deleteCampaign(id: string): boolean {
    const beforeCount = this.campaigns.length;
    this.campaigns = this.campaigns.filter((c) => c.id !== id);
    if (this.campaigns.length !== beforeCount) {
      try {
        localStorage.setItem(STORAGE_KEYS.CAMPAIGNS, JSON.stringify(this.campaigns));
        window.dispatchEvent(new CustomEvent('mpm-campaigns-updated', { detail: this.campaigns }));
        // Server-side write to Cloudflare D1
        fetch(`/api/campaigns/${id}`, {
          method: 'DELETE',
          headers: this.getAuthHeaders(),
        }).catch(() => null);
      } catch (err) {
        console.error('Failed to delete campaign:', err);
      }
      return true;
    }
    return false;
  }

  // --- SOUNDCLOUD TRACKS MANAGEMENT ---
  public getSoundCloudTracks(): SoundCloudTrack[] {
    if (!this.initialized) this.init();
    return [...this.soundCloudTracks];
  }

  public saveSoundCloudTrack(
    track: Omit<SoundCloudTrack, 'id'> & { id?: string }
  ): SoundCloudTrack {
    if (!this.initialized) this.init();
    let saved: SoundCloudTrack;
    if (track.id) {
      this.soundCloudTracks = this.soundCloudTracks.map((t) =>
        t.id === track.id ? { ...t, ...track, id: track.id! } : t
      );
      saved = this.soundCloudTracks.find((t) => t.id === track.id)!;
    } else {
      saved = {
        ...track,
        id: `sc-${Date.now()}`,
        addedAt: new Date().toISOString(),
        enabled: track.enabled ?? true,
      };
      this.soundCloudTracks.unshift(saved);
    }
    try {
      localStorage.setItem(
        STORAGE_KEYS.SOUNDCLOUD_TRACKS,
        JSON.stringify(this.soundCloudTracks)
      );
      window.dispatchEvent(
        new CustomEvent('mpm-soundcloud-updated', { detail: this.soundCloudTracks })
      );
    } catch (err) {
      console.error('Failed to save soundcloud track:', err);
    }
    return saved;
  }

  public deleteSoundCloudTrack(id: string): boolean {
    if (!this.initialized) this.init();
    const initialLen = this.soundCloudTracks.length;
    this.soundCloudTracks = this.soundCloudTracks.filter((t) => t.id !== id);
    if (this.soundCloudTracks.length !== initialLen) {
      try {
        localStorage.setItem(
          STORAGE_KEYS.SOUNDCLOUD_TRACKS,
          JSON.stringify(this.soundCloudTracks)
        );
        window.dispatchEvent(
          new CustomEvent('mpm-soundcloud-updated', { detail: this.soundCloudTracks })
        );
        return true;
      } catch (err) {
        console.error('Failed to delete soundcloud track:', err);
      }
    }
    return false;
  }

  public setActiveSoundCloudUrl(url: string): void {
    this.updateSettings({ soundCloudUrl: url, soundCloudEnabled: true });
  }

  // --- SEED RESET ---
  public resetToOriginalSeed(): void {
    this.settings = { ...SEED_SETTINGS };
    this.events = [...SEED_EVENTS];
    this.campaigns = [...SEED_CAMPAIGNS];
    this.candidates = [...SEED_CANDIDATES];
    this.soundCloudTracks = [...SEED_SOUNDCLOUD_TRACKS];
    try {
      localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(this.settings));
      localStorage.setItem(STORAGE_KEYS.EVENTS, JSON.stringify(this.events));
      localStorage.setItem(STORAGE_KEYS.CAMPAIGNS, JSON.stringify(this.campaigns));
      localStorage.setItem(STORAGE_KEYS.CANDIDATES, JSON.stringify(this.candidates));
      localStorage.setItem(STORAGE_KEYS.SOUNDCLOUD_TRACKS, JSON.stringify(this.soundCloudTracks));
      localStorage.removeItem(STORAGE_KEYS.DISMISSED_CAMPAIGNS);
      window.dispatchEvent(new CustomEvent('mpm-settings-updated', { detail: this.settings }));
      window.dispatchEvent(new CustomEvent('mpm-events-updated', { detail: this.events }));
      window.dispatchEvent(new CustomEvent('mpm-campaigns-updated', { detail: this.campaigns }));
      window.dispatchEvent(new CustomEvent('mpm-candidates-updated', { detail: this.candidates }));
      window.dispatchEvent(new CustomEvent('mpm-soundcloud-updated', { detail: this.soundCloudTracks }));
    } catch (err) {
      console.error('Failed to reset store:', err);
    }
  }

  // --- ADMIN AUTH ---
  public isAdminAuthenticated(): boolean {
    if (typeof window === 'undefined') return false;
    return sessionStorage.getItem(STORAGE_KEYS.ADMIN_AUTH) === 'true';
  }

  public getAdminEmail(): string {
    if (typeof window === 'undefined') return '';
    return sessionStorage.getItem(STORAGE_KEYS.ADMIN_EMAIL) || '';
  }

  public setAdminAuthenticated(auth: boolean, email = ''): void {
    if (typeof window === 'undefined') return;
    if (auth) {
      sessionStorage.setItem(STORAGE_KEYS.ADMIN_AUTH, 'true');
      sessionStorage.setItem(STORAGE_KEYS.ADMIN_EMAIL, email || 'tintvillenigeria@gmail.com');
    } else {
      sessionStorage.removeItem(STORAGE_KEYS.ADMIN_AUTH);
      sessionStorage.removeItem(STORAGE_KEYS.ADMIN_EMAIL);
    }
  }

  // --- /JOINUS CAMPAIGN REGISTRATION, OTP, REFERRAL NETWORK & GOOGLE SHEETS SYNC ---
  private getLocalMembers(): CampaignMember[] {
    if (typeof window === 'undefined') return [];
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.CAMPAIGN_MEMBERS);
      return raw ? (JSON.parse(raw) as CampaignMember[]) : [];
    } catch {
      return [];
    }
  }

  private saveLocalMembers(members: CampaignMember[]): void {
    if (typeof window === 'undefined') return;
    try {
      localStorage.setItem(STORAGE_KEYS.CAMPAIGN_MEMBERS, JSON.stringify(members));
      window.dispatchEvent(new CustomEvent('mpm-members-updated', { detail: members }));
    } catch (err) {
      console.error('Failed to persist local campaign members:', err);
    }
  }

  public getActiveMember(): CampaignMember | null {
    if (typeof window === 'undefined') return null;
    const id = localStorage.getItem(STORAGE_KEYS.ACTIVE_MEMBER_ID);
    if (!id) return null;
    return this.getLocalMembers().find((m) => m.id === id) || null;
  }

  public setActiveMemberId(id: string | null): void {
    if (typeof window === 'undefined') return;
    if (id) {
      localStorage.setItem(STORAGE_KEYS.ACTIVE_MEMBER_ID, id);
    } else {
      localStorage.removeItem(STORAGE_KEYS.ACTIVE_MEMBER_ID);
    }
  }

  public async registerCampaignMember(payload: {
    firstName: string;
    middleName?: string;
    lastName: string;
    email?: string;
    phone: string;
    dateOfBirth: string;
    gender: string;
    countryOfResidence: 'Nigeria' | 'Other';
    otherCountry?: string;
    votingState: string;
    votingLga: string;
    ward?: string;
    pollingUnit?: string;
    hasVotersCard?: string;
    whyJoining: JoinReason[];
    acceptedTerms: boolean;
    referredBy?: string;
  }): Promise<{ member: CampaignMember; otpPreview: string; storage?: string }> {
    // Submit to server-side Supabase / D1 API
    try {
      const res = await fetch('/api/joinus', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const contentType = res.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || 'Registration failed');
        }
        if (data.member) {
          const existing = this.getLocalMembers().filter((m) => m.id !== data.member.id);
          const storedMember: CampaignMember = {
            ...data.member,
            otpCode: data.otpPreview,
          };
          this.saveLocalMembers([storedMember, ...existing]);
          return {
            member: storedMember,
            otpPreview: String(data.otpPreview || ''),
            storage: String(data.storage || 'server'),
          };
        }
      }
    } catch (err: any) {
      // Only rethrow explicit validation errors from API
      if (err?.message && !err.message.includes('Failed to fetch') && !err.message.includes('Unexpected token')) {
        throw err;
      }
    }

    // Resilient local fallback for offline / Vite preview mode
    const rand = new Uint32Array(2);
    crypto.getRandomValues(rand);
    const otpCode = String(100000 + (rand[0] % 900000));
    const referralCode = `MPM-${(rand[1] % 0xffffff).toString(36).toUpperCase().padStart(5, '0').slice(0, 6)}`;
    const digits = payload.phone.replace(/^\+?234/, '').replace(/^0+/, '').replace(/\D/g, '');
    const normalizedPhone = payload.phone.startsWith('+') ? payload.phone : `+234${digits}`;

    const member: CampaignMember = {
      id: `mem-${Date.now()}-${(rand[0] % 9999).toString().padStart(4, '0')}`,
      firstName: payload.firstName.trim(),
      middleName: payload.middleName?.trim() || '',
      lastName: payload.lastName.trim(),
      email: payload.email?.trim() || '',
      phone: normalizedPhone,
      dateOfBirth: payload.dateOfBirth,
      gender: payload.gender,
      countryOfResidence: payload.countryOfResidence,
      otherCountry: payload.otherCountry?.trim() || '',
      votingState: payload.votingState,
      votingLga: payload.votingLga,
      ward: payload.ward?.trim() || '',
      pollingUnit: payload.pollingUnit?.trim() || '',
      hasVotersCard: payload.hasVotersCard?.trim() || '',
      whyJoining: payload.whyJoining,
      acceptedTerms: payload.acceptedTerms,
      referralCode,
      referredBy: payload.referredBy?.trim().toUpperCase() || '',
      verified: false,
      otpCode,
      sheetSynced: false,
      createdAt: new Date().toISOString(),
    };

    const existing = this.getLocalMembers();
    this.saveLocalMembers([member, ...existing]);
    return { member, otpPreview: otpCode };
  }

  public async verifyMemberOtp(
    memberId: string,
    otpCode: string
  ): Promise<{ member: CampaignMember; network: NetworkMemberSummary[] }> {
    // Try server D1 first
    try {
      const res = await fetch('/api/joinus/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ memberId, otpCode }),
      });
      const contentType = res.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || 'OTP verification failed');
        }
        if (data.member) {
          const all = this.getLocalMembers();
          const updated = all.some((m) => m.id === data.member.id)
            ? all.map((m) => (m.id === data.member.id ? { ...m, ...data.member, verified: true } : m))
            : [data.member, ...all];
          this.saveLocalMembers(updated);
          this.setActiveMemberId(data.member.id);
          return { member: data.member, network: data.network || [] };
        }
      }
    } catch (err: any) {
      if (err?.message && !err.message.includes('Failed to fetch') && !err.message.includes('Unexpected token')) {
        throw err;
      }
    }

    // Local fallback
    const members = this.getLocalMembers();
    const target = members.find((m) => m.id === memberId);
    if (!target) {
      throw new Error('Registration session not found. Please register or log in again.');
    }
    if (String(target.otpCode || '') !== otpCode.trim()) {
      throw new Error('Invalid OTP code. Please check the 6-digit code and try again.');
    }
    const verifiedMember: CampaignMember = { ...target, verified: true };
    this.saveLocalMembers(members.map((m) => (m.id === memberId ? verifiedMember : m)));
    this.setActiveMemberId(verifiedMember.id);
    const network = await this.getMemberNetwork(verifiedMember.referralCode);
    return { member: verifiedMember, network };
  }

  public async resendMemberOtp(memberId: string): Promise<string> {
    try {
      const res = await fetch('/api/joinus/resend-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ memberId }),
      });
      const contentType = res.headers.get('content-type') || '';
      if (contentType.includes('application/json') && res.ok) {
        const data = await res.json();
        const members = this.getLocalMembers();
        this.saveLocalMembers(
          members.map((m) => (m.id === memberId ? { ...m, otpCode: data.otpPreview } : m))
        );
        return String(data.otpPreview || '');
      }
    } catch {
      // fallback
    }
    const rand = new Uint32Array(1);
    crypto.getRandomValues(rand);
    const otpCode = String(100000 + (rand[0] % 900000));
    const members = this.getLocalMembers();
    this.saveLocalMembers(members.map((m) => (m.id === memberId ? { ...m, otpCode } : m)));
    return otpCode;
  }

  public async loginExistingMember(identifier: string): Promise<{
    memberId: string;
    firstName: string;
    phoneMasked: string;
    emailMasked: string;
    otpPreview: string;
  }> {
    try {
      const res = await fetch('/api/joinus/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier }),
      });
      const contentType = res.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Account not found');
        return data;
      }
    } catch (err: any) {
      if (err?.message && !err.message.includes('Failed to fetch') && !err.message.includes('Unexpected token')) {
        throw err;
      }
    }

    const trimmed = identifier.trim();
    const digits = trimmed.replace(/^\+?234/, '').replace(/^0+/, '').replace(/\D/g, '');
    const normalizedPhone = digits ? `+234${digits}` : '';
    const members = this.getLocalMembers();
    const found = members.find(
      (m) =>
        (m.email && m.email.toLowerCase() === trimmed.toLowerCase()) ||
        m.phone === trimmed ||
        (normalizedPhone && m.phone === normalizedPhone)
    );
    if (!found) {
      throw new Error('No supporter account found matching that phone number or email.');
    }

    const rand = new Uint32Array(1);
    crypto.getRandomValues(rand);
    const otpCode = String(100000 + (rand[0] % 900000));
    this.saveLocalMembers(members.map((m) => (m.id === found.id ? { ...m, otpCode } : m)));
    return {
      memberId: found.id,
      firstName: found.firstName,
      phoneMasked: `${found.phone.slice(0, 6)}****${found.phone.slice(-3)}`,
      emailMasked: found.email ? `${found.email.slice(0, 3)}***@${found.email.split('@')[1] || ''}` : '',
      otpPreview: otpCode,
    };
  }

  public async getMemberNetwork(referralCode: string): Promise<NetworkMemberSummary[]> {
    const code = referralCode.trim().toUpperCase();
    if (!code) return [];
    try {
      const res = await fetch(`/api/joinus/network?code=${encodeURIComponent(code)}`);
      const contentType = res.headers.get('content-type') || '';
      if (res.ok && contentType.includes('application/json')) {
        const data = await res.json();
        if (Array.isArray(data.network)) return data.network;
      }
    } catch {
      // fallback
    }

    return this.getLocalMembers()
      .filter((m) => (m.referredBy || '').toUpperCase() === code)
      .map((m) => ({
        id: m.id,
        initials: `${m.firstName[0] || 'M'}${m.lastName[0] || 'P'}`.toUpperCase(),
        displayName: `${m.firstName} ${m.lastName.slice(0, 1)}.`,
        votingLga: m.votingLga,
        ward: m.ward || '',
        whyJoining: m.whyJoining,
        verified: m.verified,
        createdAt: m.createdAt,
      }));
  }

  public getCampaignMembersSync(): CampaignMember[] {
    return this.getLocalMembers();
  }

  public async fetchSupabaseMembers(): Promise<{
    connected: boolean;
    source: string;
    message: string;
    members: CampaignMember[];
  }> {
    try {
      const res = await fetch('/api/admin/supabase-members', {
        headers: this.getAuthHeaders(),
      });
      const contentType = res.headers.get('content-type') || '';
      if (res.ok && contentType.includes('application/json')) {
        const data = await res.json();
        const serverMembers = Array.isArray(data.members) ? (data.members as CampaignMember[]) : [];
        if (data.connected) {
          this.saveLocalMembers(serverMembers);
          return {
            connected: true,
            source: String(data.source || 'supabase'),
            message: String(data.message || ''),
            members: serverMembers,
          };
        }
        // When Supabase isn't configured yet, merge server D1 rows with local preview submissions
        const serverIds = new Set(serverMembers.map((m) => m.id));
        const localOnly = this.getLocalMembers().filter((m) => !serverIds.has(m.id));
        const combined = [...localOnly, ...serverMembers];
        return {
          connected: false,
          source: String(data.source || 'unconfigured'),
          message: String(data.message || 'Supabase is not configured yet.'),
          members: combined,
        };
      }
    } catch {
      // Offline / network fallback
    }
    return {
      connected: false,
      source: 'local',
      message: 'Showing local preview records. Configure Supabase server credentials to load live rows.',
      members: this.getLocalMembers(),
    };
  }

  public async fetchAllCampaignMembers(): Promise<CampaignMember[]> {
    try {
      const res = await fetch('/api/joinus/members', {
        headers: this.getAuthHeaders(),
      });
      const contentType = res.headers.get('content-type') || '';
      if (res.ok && contentType.includes('application/json')) {
        const rows = await res.json();
        if (Array.isArray(rows)) {
          const mapped: CampaignMember[] = rows.map((r: any) => ({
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
            whyJoining: typeof r.why_joining === 'string' ? JSON.parse(r.why_joining || '["Vote"]') : (r.why_joining || ['Vote']),
            acceptedTerms: Boolean(r.accepted_terms),
            referralCode: r.referral_code,
            referredBy: r.referred_by || '',
            verified: Boolean(r.verified),
            sheetSynced: Boolean(r.sheet_synced),
            sheetSyncedAt: r.sheet_synced_at || '',
            createdAt: r.created_at,
          }));
          // Merge with any unsynced local-only records
          const serverIds = new Set(mapped.map((m) => m.id));
          const localOnly = this.getLocalMembers().filter((m) => !serverIds.has(m.id));
          const combined = [...localOnly, ...mapped];
          this.saveLocalMembers(combined);
          return combined;
        }
      }
    } catch {
      // fallback
    }
    return this.getLocalMembers();
  }

  public async fetchSupabaseMembers(): Promise<{
    connected: boolean;
    source: string;
    message: string;
    members: CampaignMember[];
  }> {
    try {
      const res = await fetch('/api/admin/supabase-members', {
        headers: this.getAuthHeaders(),
      });
      const contentType = res.headers.get('content-type') || '';
      if (res.ok && contentType.includes('application/json')) {
        const data = await res.json();
        const serverMembers = Array.isArray(data.members) ? (data.members as CampaignMember[]) : [];
        if (data.connected) {
          this.saveLocalMembers(serverMembers);
          return {
            connected: true,
            source: String(data.source || 'supabase'),
            message: String(data.message || ''),
            members: serverMembers,
          };
        }
        // When Supabase isn't configured yet, merge server D1 rows with local preview submissions
        const serverIds = new Set(serverMembers.map((m) => m.id));
        const localOnly = this.getLocalMembers().filter((m) => !serverIds.has(m.id));
        const combined = [...localOnly, ...serverMembers];
        return {
          connected: false,
          source: String(data.source || 'unconfigured'),
          message: String(data.message || 'Supabase is not configured yet.'),
          members: combined,
        };
      }
    } catch {
      // Offline / network fallback
    }
    return {
      connected: false,
      source: 'local',
      message: 'Showing local preview records. Configure Supabase server credentials to load live rows.',
      members: this.getLocalMembers(),
    };
  }

  public async markMembersSyncedToSheet(ids: string[]): Promise<void> {
    if (ids.length === 0) return;
    const syncedAt = new Date().toISOString();
    const idSet = new Set(ids);
    const updated = this.getLocalMembers().map((m) =>
      idSet.has(m.id) ? { ...m, sheetSynced: true, sheetSyncedAt: syncedAt } : m
    );
    this.saveLocalMembers(updated);

    try {
      await fetch('/api/joinus/mark-synced', {
        method: 'POST',
        headers: this.getAuthHeaders(),
        body: JSON.stringify({ ids }),
      });
    } catch {
      // offline fallback already saved
    }
  }

  public async deleteCampaignMember(id: string): Promise<void> {
    const filtered = this.getLocalMembers().filter((m) => m.id !== id);
    this.saveLocalMembers(filtered);
    try {
      await fetch(`/api/joinus/members/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: this.getAuthHeaders(),
      });
    } catch {
      // offline fallback already saved
    }
  }
}

export const store = new StoreService();
