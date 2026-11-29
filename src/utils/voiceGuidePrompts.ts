import type { TabId } from '../types';

export function getTabGuidePrompt(tab: TabId): { shortHint: string; spokenGuide: string } {
  switch (tab) {
    case 'home':
      return {
        shortHint:
          'Say an expense ("Sabzi 120 aur auto 60"), ask cashflow ("Last week cashflow"), or say "Madad".',
        spokenGuide:
          'Aap Voice Home par hain. Kharch likhne ke liye bolein jaise, Sabzi pe 120 diya. Ya hisab poochne ke liye bolein, Last week cashflow dikhao.',
      };
    case 'history':
      return {
        shortHint:
          'Say "Last 10 days cashflow", "Sirf Food dikhao", "Sab dikhao", or "Aakhri kharch delete karo".',
        spokenGuide:
          'History khul gayi hai. Aap Last week cashflow, Last 10 days cashflow, Sirf Food dikhao, ya Aakhri kharch delete karo bol sakte hain.',
      };
    case 'budgets':
      return {
        shortHint:
          'Say "Food budget 5000 karo", "Doodh log karo", "Rent log karo", or "Home kholo".',
        spokenGuide:
          'Budgets aur Recurring khul gaye hain. Aap Food budget 5000 karo, ya Doodh log karo bol sakte hain.',
      };
    case 'reports':
      return {
        shortHint: 'Say "Report suna do" to hear the breakdown, "Roko" to stop, or "Home kholo".',
        spokenGuide:
          'Reports khul gayi hai. Poori report sunne ke liye Report suna do bolein, ya Home kholo bolein.',
      };
    case 'settings':
      return {
        shortHint: 'Edit your name, email, mobile number, change 4-digit PIN, or adjust voice settings.',
        spokenGuide:
          'Settings khul gayi hai. Yahan aap apna naam, email, mobile number aur 4-digit PIN badal sakte hain.',
      };
  }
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
