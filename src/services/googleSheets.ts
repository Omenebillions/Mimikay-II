import { CampaignMember } from '../types';

export const CAMPAIGN_SPREADSHEET_ID = '1kD2MwK1hhYaQzLnDCPfq81REGhB6aggtmOMTybo0j7E';
export const CAMPAIGN_SPREADSHEET_URL =
  'https://docs.google.com/spreadsheets/d/1kD2MwK1hhYaQzLnDCPfq81REGhB6aggtmOMTybo0j7E/edit?usp=drivesdk';

export interface SheetMetadata {
  spreadsheetTitle: string;
  sheets: Array<{
    sheetId: number;
    title: string;
    index: number;
  }>;
}

const SHEET_HEADERS = [
  'Member ID',
  'Submitted At',
  'Account Verified',
  'First Name',
  'Middle Name',
  'Last Name',
  'Email',
  'Phone Number',
  'Date of Birth',
  'Gender',
  'Country of Residence',
  'Voting State',
  'Voting LGA',
  'Ward',
  'Polling Unit',
  'Has Voters Card',
  'Why Joining',
  'Accepted Terms',
  'Referral Code',
  'Referred By',
];

function escapeRangeSheetName(sheetTitle: string): string {
  return `'${sheetTitle.replace(/'/g, "''")}'`;
}

function memberToRow(m: CampaignMember): string[] {
  const country =
    m.countryOfResidence === 'Other' && m.otherCountry
      ? `Other (${m.otherCountry})`
      : m.countryOfResidence;

  return [
    m.id,
    m.createdAt,
    m.verified ? 'Verified' : 'Pending OTP',
    m.firstName,
    m.middleName || '',
    m.lastName,
    m.email || '',
    m.phone,
    m.dateOfBirth,
    m.gender,
    country,
    m.votingState,
    m.votingLga,
    m.ward || '',
    m.pollingUnit || '',
    m.hasVotersCard || '',
    (m.whyJoining || []).join(', '),
    m.acceptedTerms ? 'Yes' : 'No',
    m.referralCode,
    m.referredBy || '',
  ];
}

/**
 * Fetch spreadsheet title and dynamic sheet tab names (never hardcoding 'Sheet1').
 */
export async function fetchSpreadsheetMetadata(accessToken: string): Promise<SheetMetadata> {
  const res = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${CAMPAIGN_SPREADSHEET_ID}?fields=properties.title,sheets.properties(sheetId,title,index)`,
    {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    }
  );

  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    throw new Error(
      errBody?.error?.message || `Unable to access Google Sheet (${res.status}). Ensure your Google account has edit permission.`
    );
  }

  const data = await res.json();
  return {
    spreadsheetTitle: data.properties?.title || 'MPM Campaign Registrations',
    sheets: (data.sheets || []).map((s: any) => ({
      sheetId: s.properties.sheetId,
      title: s.properties.title,
      index: s.properties.index,
    })),
  };
}

/**
 * Ensure Row 1 contains the column headers if the sheet tab is empty.
 */
export async function ensureHeaderRow(accessToken: string, sheetTitle: string): Promise<void> {
  const safeSheet = escapeRangeSheetName(sheetTitle);
  const checkRes = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${CAMPAIGN_SPREADSHEET_ID}/values/${encodeURIComponent(`${safeSheet}!A1:T1`)}`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );

  if (!checkRes.ok) {
    const errBody = await checkRes.json().catch(() => ({}));
    throw new Error(errBody?.error?.message || 'Failed to inspect sheet header row.');
  }

  const checkData = await checkRes.json();
  const hasHeader = Array.isArray(checkData.values) && checkData.values.length > 0 && checkData.values[0].length > 0;

  if (!hasHeader) {
    const putRes = await fetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${CAMPAIGN_SPREADSHEET_ID}/values/${encodeURIComponent(`${safeSheet}!A1:T1`)}?valueInputOption=USER_ENTERED`,
      {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          range: `${safeSheet}!A1:T1`,
          majorDimension: 'ROWS',
          values: [SHEET_HEADERS],
        }),
      }
    );

    if (!putRes.ok) {
      const errBody = await putRes.json().catch(() => ({}));
      throw new Error(errBody?.error?.message || 'Failed to write header row to Google Sheet.');
    }
  }
}

/**
 * Fetch existing Member IDs from column A to avoid duplicate appends.
 */
async function fetchExistingMemberIds(accessToken: string, sheetTitle: string): Promise<Set<string>> {
  const safeSheet = escapeRangeSheetName(sheetTitle);
  const res = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${CAMPAIGN_SPREADSHEET_ID}/values/${encodeURIComponent(`${safeSheet}!A:A`)}`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );
  if (!res.ok) return new Set();
  const data = await res.json();
  const ids = new Set<string>();
  for (const row of data.values || []) {
    if (row?.[0]) ids.add(String(row[0]));
  }
  return ids;
}

/**
 * Append a single verified/submitted registration directly to the target Google Sheet.
 */
export async function appendMemberToSheet(
  accessToken: string,
  member: CampaignMember,
  preferredSheetTitle?: string
): Promise<{ sheetTitle: string }> {
  let sheetTitle = preferredSheetTitle;
  if (!sheetTitle) {
    const meta = await fetchSpreadsheetMetadata(accessToken);
    sheetTitle = meta.sheets[0]?.title;
    if (!sheetTitle) {
      throw new Error('No sheet tabs found in the target Google Spreadsheet.');
    }
  }

  await ensureHeaderRow(accessToken, sheetTitle);
  const existingIds = await fetchExistingMemberIds(accessToken, sheetTitle);
  if (existingIds.has(member.id)) {
    return { sheetTitle };
  }

  const safeSheet = escapeRangeSheetName(sheetTitle);
  const res = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${CAMPAIGN_SPREADSHEET_ID}/values/${encodeURIComponent(`${safeSheet}!A1`)}:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        majorDimension: 'ROWS',
        values: [memberToRow(member)],
      }),
    }
  );

  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    throw new Error(errBody?.error?.message || `Failed to append row to Google Sheet (${res.status}).`);
  }

  return { sheetTitle };
}

/**
 * Batch-sync multiple pending CampaignMembers to the Google Sheet cleanly without duplicates.
 */
export async function syncMembersToSheet(
  accessToken: string,
  members: CampaignMember[],
  preferredSheetTitle?: string
): Promise<{ syncedIds: string[]; sheetTitle: string; skippedCount: number }> {
  let sheetTitle = preferredSheetTitle;
  if (!sheetTitle) {
    const meta = await fetchSpreadsheetMetadata(accessToken);
    sheetTitle = meta.sheets[0]?.title;
    if (!sheetTitle) {
      throw new Error('No sheet tabs found in the target Google Spreadsheet.');
    }
  }

  await ensureHeaderRow(accessToken, sheetTitle);
  const existingIds = await fetchExistingMemberIds(accessToken, sheetTitle);

  const toAppend = members.filter((m) => !existingIds.has(m.id));
  const alreadyPresentIds = members.filter((m) => existingIds.has(m.id)).map((m) => m.id);

  if (toAppend.length > 0) {
    const safeSheet = escapeRangeSheetName(sheetTitle);
    const res = await fetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${CAMPAIGN_SPREADSHEET_ID}/values/${encodeURIComponent(`${safeSheet}!A1`)}:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          majorDimension: 'ROWS',
          values: toAppend.map(memberToRow),
        }),
      }
    );

    if (!res.ok) {
      const errBody = await res.json().catch(() => ({}));
      throw new Error(errBody?.error?.message || `Batch Google Sheet append failed (${res.status}).`);
    }
  }

  return {
    syncedIds: [...toAppend.map((m) => m.id), ...alreadyPresentIds],
    sheetTitle,
    skippedCount: alreadyPresentIds.length,
  };
}
