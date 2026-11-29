import type { SpeechLocale, TabId } from '../types';
import { getLocaleMessages } from './i18n';

export function getTabGuidePrompt(
  tab: TabId,
  locale: SpeechLocale = 'hi-IN',
): { shortHint: string; spokenGuide: string } {
  return getLocaleMessages(locale).tabGuides[tab];
}

export const LOGIN_GUIDE_PROMPTS = {
  askMobile:
    'Namaste! ArthaVoice mein swagat hai. Kripya apna 10-digit mobile number bolein.',
  repeatMobile:
    'Maaf kijiye, samajh nahi aaya. Kripya apna 10-digit mobile number dobara bolein.',
  askPin:
    'Mobile number darj ho gaya. Ab kripya apna 4-digit PIN bolein.',
  repeatPin:
    'Maaf kijiye, samajh nahi aaya. Kripya apna 4-digit PIN dobara bolein.',
  wrongPin:
    'Galat PIN hai. Kripya apna sahi 4-digit PIN dobara bolein.',
  askName:
    'PIN darj ho gaya. Ab kripya apna naam bolein.',
  repeatName:
    'Maaf kijiye, samajh nahi aaya. Kripya apna naam dobara bolein.',
  askEmail:
    'Naam darj ho gaya. Ab OTP paane ke liye apna email address bolein.',
  repeatEmail:
    'Maaf kijiye, samajh nahi aaya. Kripya apna sahi email address dobara bolein.',
  repeatOtp:
    'Maaf kijiye, samajh nahi aaya. Kripya email mein aaya 6-digit OTP dobara bolein.',
  wrongOtp:
    'Galat OTP hai. Kripya email mein aaya sahi 6-digit OTP dobara bolein.',
  askForgotMobile:
    'PIN reset karne ke liye apna registered 10-digit mobile number bolein.',
  askForgotEmail:
    'Ab PIN reset OTP paane ke liye apna registered email address bolein.',
  askForgotOtp:
    'Kripya email mein aaya 6-digit OTP bolein.',
  askNewPin:
    'OTP darj ho gaya. Ab apna naya 4-digit PIN bolein.',
  repeatNewPin:
    'Maaf kijiye, samajh nahi aaya. Kripya apna naya 4-digit PIN dobara bolein.',
  pinResetSuccess:
    'Aapka PIN safalta se badal gaya hai! Ab aap naye PIN se login kar sakte hain.',
} as const;

export function buildOtpSentSpeech(name: string, email: string): string {
  return `${name} ji, aapke email ${email} par 6-digit OTP bheja gaya hai. Kripya email mein aaya 6-digit OTP bolein.`;
}
