import React, { useState, useEffect, useMemo } from 'react';
import {
  CheckCircle2,
  Copy,
  Check,
  ShieldCheck,
  ArrowRight,
  MapPin,
  X,
  ExternalLink,
  AlertCircle,
  MessageCircle,
  UserPlus,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import {
  CampaignMember,
  JoinReason,
  SiteSettings,
} from '../types';
import { store } from '../services/store';
import {
  NIGERIAN_STATES,
  STATE_LGAS,
  LGA_WARDS,
  WARD_POLLING_UNITS,
} from '../data/nigeriaLocations';
import { getSheetsAccessToken } from '../services/firebase';
import { appendMemberToSheet } from '../services/googleSheets';

interface Props {
  settings: SiteSettings;
  onNavigate: (path: string) => void;
}

const SHERIFF_BANNER_URL =
  'https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEgHhqDs4VLHx1ACulFLyqpEJB6krpRbvDxHHnMyk7VPLcSIhUA9CaugzehXJe7NfTRTNWe_bhnOM7L0gG14PerP_OhZW4AK4pq2Qcz7LrylYgeP57zJ91cCTm6P-oLpg_DG2NvaUWIAKzw5SlY_R3YfIdDOBt027O5rNtswaKDiW48bu0_AMP2eMCeztNQ/s800/Sherrif-Oborevwori.jpeg';

const MPM_LOGO_URL =
  'https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEhivdhR9gjy9BVc6y-NrHzQB-XuqVn1dqv7sghel61dDno5v4YxEwmggJhMIG1Hz-K2q9OulfsEhMqhBFkaAvVQWJbIl8586nJylYuITE9Pbxtcmyd8biJpZIx_3XBwhmxJ5qBDjl71_zXMTLlhrGmzq6PZdfv5hxpyhujtREGkncOdOh2blBgAh1YgtG4/s1080/White%20And%20Green%20Merry%20Christmas%20Instagram%20Post.png';

function formatDobInput(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 8);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
}

function isValidMmDdYyyy(dateStr: string): boolean {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(dateStr.trim());
  if (!match) return false;
  const month = Number(match[1]);
  const day = Number(match[2]);
  const year = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;
  const currentYear = new Date().getFullYear();
  if (year < 1900 || year > currentYear - 16) return false;
  const dateObj = new Date(year, month - 1, day);
  return (
    dateObj.getFullYear() === year &&
    dateObj.getMonth() === month - 1 &&
    dateObj.getDate() === day
  );
}

export const JoinUsPage: React.FC<Props> = ({ settings, onNavigate }) => {
  // Optional referral parameter in URL (?ref=MPM-XXXX)
  const [referredByCode, setReferredByCode] = useState<string>(() => {
    if (typeof window === 'undefined') return '';
    const params = new URLSearchParams(window.location.search);
    return (params.get('ref') || '').trim().toUpperCase();
  });

  // Registration Form State
  const [firstName, setFirstName] = useState('');
  const [middleName, setMiddleName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [gender, setGender] = useState('');

  const [countryOfResidence, setCountryOfResidence] = useState<'Nigeria' | 'Other'>('Nigeria');
  const [otherCountry, setOtherCountry] = useState('');
  const [votingState, setVotingState] = useState('Delta');
  const [votingLga, setVotingLga] = useState('Ughelli North');
  const [ward, setWard] = useState('Ughelli III');
  const [pollingUnit, setPollingUnit] = useState('');
  const [customPollingUnit, setCustomPollingUnit] = useState('');
  const [hasVotersCard, setHasVotersCard] = useState('');
  const [whyJoining, setWhyJoining] = useState<JoinReason[]>(['Vote', 'Support']);
  const [acceptedTerms, setAcceptedTerms] = useState(false);

  // Submission State
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [submittedMember, setSubmittedMember] = useState<CampaignMember | null>(null);
  const [copiedWhatsapp, setCopiedWhatsapp] = useState(false);

  // Legal Modal
  const [legalModal, setLegalModal] = useState<'terms' | 'privacy' | null>(null);

  // Banner fallback state
  const [bannerImgFailed, setBannerImgFailed] = useState(false);

  // Dynamic Location Options
  const availableLgas = useMemo(() => STATE_LGAS[votingState] || [], [votingState]);
  const availableWards = useMemo(() => LGA_WARDS[votingLga] || [], [votingLga]);
  const availablePollingUnits = useMemo(() => WARD_POLLING_UNITS[ward] || [], [ward]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const ref = (params.get('ref') || '').trim().toUpperCase();
      if (ref) setReferredByCode(ref);
    }
  }, []);

  const handleStateChange = (newState: string) => {
    setVotingState(newState);
    const lgas = STATE_LGAS[newState] || [];
    if (lgas.length > 0) {
      const nextLga = lgas.includes('Ughelli North') ? 'Ughelli North' : lgas[0];
      setVotingLga(nextLga);
      const wards = LGA_WARDS[nextLga] || [];
      setWard(wards.includes('Ughelli III') ? 'Ughelli III' : wards[0] || '');
    } else {
      setVotingLga('');
      setWard('');
    }
    setPollingUnit('');
  };

  const handleLgaChange = (newLga: string) => {
    setVotingLga(newLga);
    const wards = LGA_WARDS[newLga] || [];
    setWard(wards.includes('Ughelli III') ? 'Ughelli III' : wards[0] || '');
    setPollingUnit('');
  };

  const toggleJoinReason = (reason: JoinReason) => {
    setWhyJoining((prev) =>
      prev.includes(reason) ? prev.filter((r) => r !== reason) : [...prev, reason]
    );
  };

  const handleRegistrationSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!firstName.trim() || !lastName.trim()) {
      setFormError('First Name and Last Name are mandatory.');
      return;
    }
    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setFormError('Please enter a valid email address or leave it blank.');
      return;
    }
    const phoneDigits = phone.replace(/\D/g, '');
    if (phoneDigits.length < 7 || phoneDigits.length > 15) {
      setFormError('Please enter a valid phone number (e.g. 7061234567).');
      return;
    }
    if (!isValidMmDdYyyy(dateOfBirth)) {
      setFormError('Please enter a valid Date of Birth in MM/DD/YYYY format (must be at least 16 years old).');
      return;
    }
    if (!gender) {
      setFormError('Please select your gender.');
      return;
    }
    if (!votingState.trim() || !votingLga.trim()) {
      setFormError('Voting State and Voting LGA are mandatory.');
      return;
    }
    if (whyJoining.length === 0) {
      setFormError('Please select at least one option under "Why are you joining?".');
      return;
    }
    if (!acceptedTerms) {
      setFormError('You must accept the Terms and Conditions and Privacy Policy to continue.');
      return;
    }

    setIsSubmitting(true);
    try {
      const resolvedPollingUnit =
        pollingUnit === '__OTHER__' ? customPollingUnit.trim() : pollingUnit;

      const { member } = await store.registerCampaignMember({
        firstName: firstName.trim(),
        middleName: middleName.trim(),
        lastName: lastName.trim(),
        email: email.trim(),
        phone: `+234${phoneDigits.replace(/^0+/, '').replace(/^234/, '')}`,
        dateOfBirth: dateOfBirth.trim(),
        gender,
        countryOfResidence,
        otherCountry: countryOfResidence === 'Other' ? otherCountry.trim() : '',
        votingState: votingState.trim(),
        votingLga: votingLga.trim(),
        ward: ward.trim(),
        pollingUnit: resolvedPollingUnit,
        hasVotersCard: hasVotersCard.trim(),
        whyJoining,
        acceptedTerms,
        referredBy: referredByCode,
      });

      // Automatically sync to Google Sheet if an authorized session token is active in memory
      let finalMember = member;
      const token = getSheetsAccessToken();
      if (token) {
        try {
          await appendMemberToSheet(token, member);
          await store.markMembersSyncedToSheet([member.id]);
          finalMember = {
            ...member,
            sheetSynced: true,
            sheetSyncedAt: new Date().toISOString(),
          };
        } catch {
          // Saved cleanly in registry; admin sync handles retry if needed
        }
      }

      setSubmittedMember(finalMember);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err: any) {
      setFormError(err?.message || 'Unable to submit registration. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCopyWhatsapp = async () => {
    try {
      await navigator.clipboard.writeText(settings.whatsappGroupUrl);
      setCopiedWhatsapp(true);
      setTimeout(() => setCopiedWhatsapp(false), 2500);
    } catch {
      setCopiedWhatsapp(true);
      setTimeout(() => setCopiedWhatsapp(false), 2500);
    }
  };

  const handleSubmitAnother = () => {
    setSubmittedMember(null);
    setFirstName('');
    setMiddleName('');
    setLastName('');
    setEmail('');
    setPhone('');
    setDateOfBirth('');
    setGender('');
    setPollingUnit('');
    setCustomPollingUnit('');
    setHasVotersCard('');
    setAcceptedTerms(false);
    setFormError('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-[#f4f7f6] pb-20">
      {/* 1. Sheriff Oborevwori (Hon.) Banner & MPM Identity */}
      <section className="relative bg-[#073b1d] text-white overflow-hidden border-b border-emerald-900">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            {/* Left Identity & Headline */}
            <div className="lg:col-span-7 space-y-5">
              <div className="flex items-center gap-4">
                <img
                  src={MPM_LOGO_URL}
                  alt="Mimikay Political Movement Logo"
                  referrerPolicy="no-referrer"
                  className="w-16 h-16 rounded-full bg-white p-1 object-contain shadow-md border border-white/25 flex-shrink-0"
                />
                <div>
                  <p className="text-xs font-semibold uppercase tracking-widest text-emerald-300">
                    Support Group
                  </p>
                  <p className="text-sm font-medium text-white/90">
                    Mimikay Political Movement (MPM)
                  </p>
                </div>
              </div>

              <h1
                className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-white leading-[1.12]"
                style={{ textWrap: 'balance' }}
              >
                Join Mimikay Political Movement
              </h1>

              <p className="text-base sm:text-lg text-emerald-100 font-medium">
                Vote · Support · Volunteer for{' '}
                <span className="text-amber-300 font-bold">Sheriff Oborevwori (Hon.)</span>
              </p>

              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => onNavigate('/')}
                  className="px-4 py-2 text-sm font-medium rounded-lg bg-white/10 text-emerald-100 hover:bg-white/20 transition-colors whitespace-nowrap"
                >
                  ← Return to Home
                </button>
              </div>
            </div>

            {/* Right Sheriff Oborevwori (Hon.) Visual Banner */}
            <div className="lg:col-span-5">
              <div className="relative aspect-[16/10] rounded-2xl overflow-hidden border border-white/20 shadow-2xl bg-gradient-to-br from-[#0a5d2c] to-[#042411]">
                {!bannerImgFailed ? (
                  <img
                    src={SHERIFF_BANNER_URL}
                    alt="Sheriff Oborevwori (Hon.) Banner"
                    referrerPolicy="no-referrer"
                    onError={() => setBannerImgFailed(true)}
                    className="w-full h-full object-cover object-top"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-emerald-900 to-emerald-950">
                    <ShieldCheck className="w-10 h-10 text-amber-300 mb-2" />
                    <span className="text-lg font-bold text-white">Sheriff Oborevwori (Hon.)</span>
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent" />
                <div className="absolute bottom-0 left-0 right-0 p-4 sm:p-5">
                  <p className="text-xs font-semibold text-amber-300 tracking-wide">
                    Delta State Grassroots Coalition
                  </p>
                  <p className="text-base sm:text-lg font-bold text-white leading-snug">
                    Sheriff Oborevwori (Hon.)
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content Container */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 space-y-8">
        {/* Optional Referral Attribution Banner */}
        {referredByCode && !submittedMember && (
          <div className="bg-emerald-50 border border-emerald-200 rounded-xl px-5 py-3.5 flex items-center gap-2.5 text-sm text-emerald-950">
            <UserPlus className="w-4 h-4 text-[#008037] flex-shrink-0" />
            <span>
              Invited via campaign reference{' '}
              <strong className="font-mono font-bold text-[#008037]">{referredByCode}</strong>.
              Complete the registration form below to submit your entry.
            </span>
          </div>
        )}

        <AnimatePresence mode="wait">
          {/* ================= SUBMISSION CONFIRMATION VIEW ================= */}
          {submittedMember ? (
            <motion.section
              key="confirmation-view"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.25 }}
              className="bg-white rounded-2xl border border-gray-200 p-6 sm:p-10 shadow-xs space-y-8"
            >
              <div className="text-center max-w-2xl mx-auto space-y-4">
                <div className="w-16 h-16 rounded-full bg-emerald-100 text-[#008037] flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-9 h-9" />
                </div>

                <h2 className="text-2xl sm:text-3xl font-extrabold text-gray-900">
                  Your Entry Has Been Received
                </h2>

                <p className="text-base text-gray-600 leading-relaxed">
                  Thank you, <strong className="text-gray-900">{submittedMember.firstName} {submittedMember.lastName}</strong>. Your registration to support <strong className="text-gray-900">Sheriff Oborevwori (Hon.)</strong> with the Mimikay Political Movement has been received and recorded.
                </p>

                <div className="flex flex-wrap items-center justify-center gap-3 text-xs text-gray-500 pt-1">
                  <span>
                    Reference: <strong className="font-mono text-gray-800">{submittedMember.referralCode}</strong>
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-[#008037]" />
                    <span>
                      {submittedMember.votingState} · {submittedMember.votingLga}
                      {submittedMember.ward ? ` · ${submittedMember.ward}` : ''}
                    </span>
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{(submittedMember.whyJoining || []).join(', ')}</span>
                </div>
              </div>

              {/* WhatsApp Group Link Box */}
              <div className="max-w-2xl mx-auto bg-emerald-50 border border-emerald-200 rounded-2xl p-6 sm:p-8 space-y-5">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#008037] text-white flex items-center justify-center flex-shrink-0">
                    <MessageCircle className="w-5 h-5" />
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-lg font-bold text-gray-900">
                      Join Our Official WhatsApp Group
                    </h3>
                    <p className="text-sm text-gray-700 leading-relaxed">
                      Connect with ward organizers and fellow MPM supporters for grassroots updates and coordination.
                    </p>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-2.5">
                  <input
                    type="text"
                    readOnly
                    value={settings.whatsappGroupUrl}
                    aria-label="MPM WhatsApp Group Link"
                    className="flex-1 px-3.5 py-2.5 text-sm font-mono bg-white border border-emerald-200 rounded-xl text-gray-800 select-all"
                  />
                  <button
                    type="button"
                    onClick={handleCopyWhatsapp}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-white hover:bg-gray-50 text-[#008037] border border-emerald-300 font-semibold text-sm rounded-xl transition-colors whitespace-nowrap"
                  >
                    {copiedWhatsapp ? (
                      <>
                        <Check className="w-4 h-4" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4" />
                        <span>Copy Link</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="flex flex-col sm:flex-row items-center gap-3 pt-1">
                  <a
                    href={settings.whatsappGroupUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-7 py-3.5 bg-[#008037] hover:bg-[#0a5d2c] text-white font-bold text-sm rounded-xl shadow-sm transition-colors whitespace-nowrap"
                  >
                    <span>Open WhatsApp Group Now</span>
                    <ExternalLink className="w-4 h-4" />
                  </a>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-4 pt-2 border-t border-gray-100">
                <button
                  type="button"
                  onClick={handleSubmitAnother}
                  className="px-5 py-2.5 text-sm font-semibold text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-xl transition-colors"
                >
                  Submit Another Entry
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('/')}
                  className="px-5 py-2.5 text-sm font-semibold text-[#008037] hover:underline"
                >
                  Return to Home Page
                </button>
              </div>
            </motion.section>
          ) : (
            /* ================= REGISTRATION FORM VIEW ================= */
            <motion.section
              key="register-form"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.25 }}
              className="bg-white rounded-2xl border border-gray-200 p-6 sm:p-10 shadow-xs"
            >
              <div className="border-b border-gray-100 pb-6 mb-8">
                <h2 className="text-2xl font-bold text-gray-900">
                  Join My Campaign — Registration Form
                </h2>
                <p className="text-sm text-gray-500 mt-1">
                  Fields marked <span className="text-red-600 font-semibold">*</span> are mandatory.
                </p>
              </div>

              {formError && (
                <div className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800 flex items-start gap-2.5">
                  <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                  <span>{formError}</span>
                </div>
              )}

              <form onSubmit={handleRegistrationSubmit} className="space-y-10" noValidate>
                {/* Section A: Personal Details */}
                <div className="space-y-5">
                  <div className="border-b border-gray-100 pb-2">
                    <h3 className="text-lg font-bold text-gray-900">Personal Details</h3>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                        First Name <span className="text-red-600">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={100}
                        value={firstName}
                        onChange={(e) => setFirstName(e.target.value)}
                        placeholder="First Name"
                        className="w-full px-3.5 py-2.5 text-sm bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#008037]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                        Middle Name (Optional)
                      </label>
                      <input
                        type="text"
                        maxLength={100}
                        value={middleName}
                        onChange={(e) => setMiddleName(e.target.value)}
                        placeholder="Middle Name"
                        className="w-full px-3.5 py-2.5 text-sm bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#008037]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                        Last Name <span className="text-red-600">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={100}
                        value={lastName}
                        onChange={(e) => setLastName(e.target.value)}
                        placeholder="Last Name"
                        className="w-full px-3.5 py-2.5 text-sm bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#008037]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                        Email (optional)
                      </label>
                      <input
                        type="email"
                        maxLength={160}
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="Email (optional)"
                        className="w-full px-3.5 py-2.5 text-sm bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#008037]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                        Phone Number <span className="text-red-600">*</span>
                      </label>
                      <div className="flex">
                        <span className="inline-flex items-center px-3.5 text-sm font-semibold text-gray-700 bg-gray-100 border border-r-0 border-gray-200 rounded-l-xl select-none tabular-nums">
                          +234
                        </span>
                        <input
                          type="tel"
                          required
                          maxLength={16}
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="7061234567"
                          className="flex-1 px-3.5 py-2.5 text-sm bg-gray-50 border border-gray-200 rounded-r-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#008037] tabular-nums"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                        Date of Birth <span className="text-red-600">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        inputMode="numeric"
                        maxLength={10}
                        value={dateOfBirth}
                        onChange={(e) => setDateOfBirth(formatDobInput(e.target.value))}
                        placeholder="MM/DD/YYYY"
                        className="w-full px-3.5 py-2.5 text-sm bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#008037] tabular-nums"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                        Gender <span className="text-red-600">*</span>
                      </label>
                      <select
                        required
                        value={gender}
                        onChange={(e) => setGender(e.target.value)}
                        className="w-full px-3.5 py-2.5 text-sm bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#008037]"
                      >
                        <option value="">--Select--</option>
                        <option value="Male">Male</option>
                        <option value="Female">Female</option>
                        <option value="Prefer not to say">Prefer not to say</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* Section B: Voting Location */}
                <div className="space-y-5">
                  <div className="border-b border-gray-100 pb-2">
                    <h3 className="text-lg font-bold text-gray-900">Voting Location</h3>
                  </div>

                  {/* Current Country of Residence */}
                  <div className="space-y-2">
                    <label className="block text-xs font-semibold text-gray-700">
                      Current country of residence <span className="text-red-600">*</span>
                    </label>
                    <div className="inline-flex p-1 bg-gray-100 rounded-xl border border-gray-200">
                      <button
                        type="button"
                        onClick={() => setCountryOfResidence('Nigeria')}
                        className={`px-5 py-2 text-sm font-semibold rounded-lg transition-colors ${
                          countryOfResidence === 'Nigeria'
                            ? 'bg-[#008037] text-white shadow-xs'
                            : 'text-gray-700 hover:text-gray-900'
                        }`}
                      >
                        Nigeria
                      </button>
                      <button
                        type="button"
                        onClick={() => setCountryOfResidence('Other')}
                        className={`px-5 py-2 text-sm font-semibold rounded-lg transition-colors ${
                          countryOfResidence === 'Other'
                            ? 'bg-[#008037] text-white shadow-xs'
                            : 'text-gray-700 hover:text-gray-900'
                        }`}
                      >
                        Other
                      </button>
                    </div>

                    {countryOfResidence === 'Other' && (
                      <div className="pt-2 max-w-sm">
                        <input
                          type="text"
                          maxLength={100}
                          value={otherCountry}
                          onChange={(e) => setOtherCountry(e.target.value)}
                          placeholder="Specify country of residence"
                          className="w-full px-3.5 py-2.5 text-sm bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#008037]"
                        />
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    {/* Voting State */}
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                        Voting State <span className="text-red-600">*</span>
                      </label>
                      <select
                        required
                        value={votingState}
                        onChange={(e) => handleStateChange(e.target.value)}
                        className="w-full px-3.5 py-2.5 text-sm bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#008037]"
                      >
                        <option value="">--Select State--</option>
                        {NIGERIAN_STATES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Voting LGA */}
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                        Voting LGA <span className="text-red-600">*</span>
                      </label>
                      {availableLgas.length > 0 ? (
                        <select
                          required
                          value={votingLga}
                          onChange={(e) => handleLgaChange(e.target.value)}
                          className="w-full px-3.5 py-2.5 text-sm bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#008037]"
                        >
                          <option value="">--Select LGA--</option>
                          {availableLgas.map((lga) => (
                            <option key={lga} value={lga}>
                              {lga}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <input
                          type="text"
                          required
                          maxLength={100}
                          value={votingLga}
                          onChange={(e) => setVotingLga(e.target.value)}
                          placeholder="Enter Voting LGA"
                          className="w-full px-3.5 py-2.5 text-sm bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#008037]"
                        />
                      )}
                    </div>

                    {/* Ward (Optional) */}
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                        Ward (Optional)
                      </label>
                      {availableWards.length > 0 ? (
                        <select
                          value={ward}
                          onChange={(e) => {
                            setWard(e.target.value);
                            setPollingUnit('');
                          }}
                          className="w-full px-3.5 py-2.5 text-sm bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#008037]"
                        >
                          <option value="">--Select Ward--</option>
                          {availableWards.map((w) => (
                            <option key={w} value={w}>
                              {w}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <input
                          type="text"
                          maxLength={100}
                          value={ward}
                          onChange={(e) => setWard(e.target.value)}
                          placeholder="Enter Ward (Optional)"
                          className="w-full px-3.5 py-2.5 text-sm bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#008037]"
                        />
                      )}
                    </div>

                    {/* Polling Unit (Optional) */}
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                        Polling Unit (Optional)
                      </label>
                      <select
                        value={pollingUnit}
                        onChange={(e) => setPollingUnit(e.target.value)}
                        className="w-full px-3.5 py-2.5 text-sm bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#008037]"
                      >
                        <option value="">--Select--</option>
                        {availablePollingUnits.map((pu) => (
                          <option key={pu} value={pu}>
                            {pu}
                          </option>
                        ))}
                        <option value="__OTHER__">Other / Specify manually</option>
                      </select>

                      {pollingUnit === '__OTHER__' && (
                        <input
                          type="text"
                          maxLength={200}
                          value={customPollingUnit}
                          onChange={(e) => setCustomPollingUnit(e.target.value)}
                          placeholder="Enter Polling Unit name or code"
                          className="mt-2 w-full px-3.5 py-2.5 text-sm bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#008037]"
                        />
                      )}
                    </div>

                    {/* Voter's Card */}
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                        Do you have a Voter&apos;s Card? (Optional)
                      </label>
                      <select
                        value={hasVotersCard}
                        onChange={(e) => setHasVotersCard(e.target.value)}
                        className="w-full px-3.5 py-2.5 text-sm bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#008037]"
                      >
                        <option value="">--Select--</option>
                        <option value="Yes, I have my PVC">Yes, I have my PVC</option>
                        <option value="Registered, awaiting collection">Registered, awaiting collection</option>
                        <option value="No, not yet">No, not yet</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* Why are you joining? */}
                <div className="space-y-3">
                  <label className="block text-sm font-bold text-gray-900">
                    Why are you joining?
                  </label>
                  <div className="flex flex-wrap gap-3">
                    {(['Vote', 'Volunteer', 'Support'] as JoinReason[]).map((reason) => {
                      const active = whyJoining.includes(reason);
                      return (
                        <button
                          key={reason}
                          type="button"
                          onClick={() => toggleJoinReason(reason)}
                          aria-pressed={active}
                          className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold border transition-all whitespace-nowrap ${
                            active
                              ? 'bg-[#008037] text-white border-[#008037] shadow-xs'
                              : 'bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100'
                          }`}
                        >
                          <span
                            className={`w-4 h-4 rounded flex items-center justify-center border ${
                              active
                                ? 'bg-white border-white text-[#008037]'
                                : 'border-gray-400 bg-white'
                            }`}
                          >
                            {active && <Check className="w-3 h-3 stroke-[3]" />}
                          </span>
                          <span>{reason}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Terms and Privacy Acceptance + Submit */}
                <div className="pt-2 border-t border-gray-100 space-y-5">
                  <label className="flex items-start gap-3 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={acceptedTerms}
                      onChange={(e) => setAcceptedTerms(e.target.checked)}
                      className="mt-1 w-4 h-4 accent-[#008037] rounded border-gray-300"
                    />
                    <span className="text-sm text-gray-700 leading-relaxed">
                      I accept the{' '}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          setLegalModal('terms');
                        }}
                        className="text-[#008037] font-semibold underline hover:no-underline"
                      >
                        Terms and Conditions
                      </button>{' '}
                      and{' '}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          setLegalModal('privacy');
                        }}
                        className="text-[#008037] font-semibold underline hover:no-underline"
                      >
                        Privacy Policy
                      </button>
                      .
                    </span>
                  </label>

                  <div className="pt-2">
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-8 py-3.5 bg-[#008037] hover:bg-[#0a5d2c] text-white font-bold text-base rounded-xl shadow-md transition-colors disabled:opacity-60 whitespace-nowrap"
                    >
                      <span>{isSubmitting ? 'Submitting Entry...' : 'Submit Registration'}</span>
                      <ArrowRight className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              </form>
            </motion.section>
          )}
        </AnimatePresence>
      </div>

      {/* Terms & Privacy Policy Modal */}
      {legalModal && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-gray-200 space-y-4">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <h3 className="text-lg font-bold text-gray-900">
                {legalModal === 'terms' ? 'Terms and Conditions' : 'Privacy Policy'}
              </h3>
              <button
                type="button"
                onClick={() => setLegalModal(null)}
                className="p-1.5 rounded-lg text-gray-500 hover:bg-gray-100"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {legalModal === 'terms' ? (
              <div className="text-sm text-gray-600 space-y-3 leading-relaxed">
                <p>
                  By registering with the Mimikay Political Movement (MPM) Support Group for Sheriff Oborevwori (Hon.), you confirm that the registration details you submit are accurate and voluntary.
                </p>
                <p>
                  Participants agree to uphold peaceful, lawful civic engagement and respectful grassroots mobilization across wards and communities.
                </p>
              </div>
            ) : (
              <div className="text-sm text-gray-600 space-y-3 leading-relaxed">
                <p>
                  Your personal contact details and voting location information are collected solely for MPM grassroots coordination, ward mobilization updates, and campaign records.
                </p>
                <p>
                  Your details remain protected in the MPM registry and official campaign Google Sheet.
                </p>
              </div>
            )}
            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setLegalModal(null)}
                className="px-5 py-2 bg-[#008037] text-white text-sm font-semibold rounded-xl hover:bg-[#0a5d2c]"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
