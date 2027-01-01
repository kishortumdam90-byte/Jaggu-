import type { DeviceActionKind } from '../types/world';

export interface NativeAndroidBridge {
  openApp?: (appName: string) => boolean | string | void;
  makeCall?: (phoneNumber: string) => boolean | string | void;
  callContact?: (contactName: string) => string | boolean | void;
  openWhatsApp?: () => boolean | string | void;
  openUrl?: (url: string) => boolean | string | void;
  speakText?: (text: string, speaker: string, rate: number, pitch: number) => boolean | void;
  stopSpeaking?: () => void;
  startVoiceInput?: (lang: string) => boolean | void;
}

declare global {
  interface Window {
    AndroidBridge?: NativeAndroidBridge;
    ChocoAndroidBridge?: NativeAndroidBridge;
    __motkaNativeTtsDone?: () => void;
    __motkaNativeVoiceResult?: (transcript: string) => void;
  }
}

export interface DeviceActionResult {
  executed: boolean;
  platform: 'android_native' | 'web_fallback' | 'unsupported';
  status: 'ok' | 'ambiguous' | 'not_found' | 'unsupported' | 'invalid';
  message: string;
  matches?: Array<{ name: string; phone: string }>;
}

function getBridge(): NativeAndroidBridge | null {
  if (typeof window === 'undefined') return null;
  return window.AndroidBridge || window.ChocoAndroidBridge || null;
}

export function isAndroidBridgeAvailable(): boolean {
  const b = getBridge();
  return Boolean(b && (b.openApp || b.openWhatsApp || b.makeCall || b.callContact || b.openUrl));
}

function sanitizePhoneNumber(raw: string): string {
  const trimmed = raw.trim();
  const hasPlus = trimmed.startsWith('+');
  const digits = trimmed.replace(/\D/g, '');
  if (digits.length < 3 || digits.length > 16) return '';
  return hasPlus ? `+${digits}` : digits;
}

function validateSafeUrl(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

function triggerHiddenAnchor(href: string, targetBlank = false): boolean {
  if (typeof document === 'undefined') return false;
  try {
    const a = document.createElement('a');
    a.href = href;
    if (targetBlank) {
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
    }
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    return true;
  } catch {
    return false;
  }
}

export function openWhatsApp(): DeviceActionResult {
  const bridge = getBridge();
  if (bridge?.openWhatsApp) {
    try {
      const res = bridge.openWhatsApp();
      if (res === false) {
        return {
          executed: false,
          platform: 'android_native',
          status: 'not_found',
          message: 'WhatsApp is not installed on this Android device.',
        };
      }
      return {
        executed: true,
        platform: 'android_native',
        status: 'ok',
        message: 'Opened WhatsApp via Android bridge.',
      };
    } catch {
      return {
        executed: false,
        platform: 'android_native',
        status: 'unsupported',
        message: 'Failed to invoke Android WhatsApp bridge.',
      };
    }
  }
  const ok = triggerHiddenAnchor('https://wa.me/', true);
  return ok
    ? {
        executed: true,
        platform: 'web_fallback',
        status: 'ok',
        message: 'Opened WhatsApp deep link (https://wa.me/).',
      }
    : {
        executed: false,
        platform: 'unsupported',
        status: 'unsupported',
        message: 'Could not launch WhatsApp from this browser context.',
      };
}

const KNOWN_WEB_APPS: Record<string, string> = {
  youtube: 'https://www.youtube.com/',
  instagram: 'https://www.instagram.com/',
  chrome: 'https://www.google.com/',
  maps: 'https://maps.google.com/',
  gmail: 'https://mail.google.com/',
  spotify: 'https://open.spotify.com/',
  whatsapp: 'https://wa.me/',
};

export function openApp(appName: string): DeviceActionResult {
  const cleanName = appName.trim();
  if (!cleanName) {
    return {
      executed: false,
      platform: 'unsupported',
      status: 'invalid',
      message: 'No app name was provided.',
    };
  }
  if (/whatsapp/i.test(cleanName)) {
    return openWhatsApp();
  }

  const bridge = getBridge();
  if (bridge?.openApp) {
    try {
      const res = bridge.openApp(cleanName);
      if (res === false) {
        return {
          executed: false,
          platform: 'android_native',
          status: 'not_found',
          message: `${cleanName} is not installed or blocked by Android.`,
        };
      }
      return {
        executed: true,
        platform: 'android_native',
        status: 'ok',
        message: `Opened ${cleanName} on Android.`,
      };
    } catch {
      return {
        executed: false,
        platform: 'android_native',
        status: 'unsupported',
        message: `Android bridge could not open ${cleanName}.`,
      };
    }
  }

  const key = cleanName.toLowerCase().replace(/\s+/g, '');
  const webUrl = KNOWN_WEB_APPS[key];
  if (webUrl) {
    const ok = triggerHiddenAnchor(webUrl, true);
    return {
      executed: ok,
      platform: ok ? 'web_fallback' : 'unsupported',
      status: ok ? 'ok' : 'unsupported',
      message: ok ? `Opened ${cleanName} via web link.` : `Browser blocked opening ${cleanName}.`,
    };
  }

  return {
    executed: false,
    platform: 'unsupported',
    status: 'unsupported',
    message: `Opening installed Android app "${cleanName}" requires the native Android APK bridge.`,
  };
}

export function openUrl(url: string): DeviceActionResult {
  const safeUrl = validateSafeUrl(url);
  if (!safeUrl) {
    return {
      executed: false,
      platform: 'unsupported',
      status: 'invalid',
      message: 'Invalid or unsafe URL rejected.',
    };
  }
  const bridge = getBridge();
  if (bridge?.openUrl) {
    try {
      const res = bridge.openUrl(safeUrl);
      if (res !== false) {
        return {
          executed: true,
          platform: 'android_native',
          status: 'ok',
          message: `Opened ${safeUrl} via Android bridge.`,
        };
      }
    } catch {
      // fall through to browser link
    }
  }
  const ok = triggerHiddenAnchor(safeUrl, true);
  return {
    executed: ok,
    platform: ok ? 'web_fallback' : 'unsupported',
    status: ok ? 'ok' : 'unsupported',
    message: ok ? `Opened ${safeUrl}.` : `Could not open ${safeUrl}.`,
  };
}

export function makeCall(phoneNumber: string): DeviceActionResult {
  const cleanPhone = sanitizePhoneNumber(phoneNumber);
  if (!cleanPhone) {
    return {
      executed: false,
      platform: 'unsupported',
      status: 'invalid',
      message: 'Please provide a valid phone number.',
    };
  }
  const bridge = getBridge();
  if (bridge?.makeCall) {
    try {
      const res = bridge.makeCall(cleanPhone);
      if (res === false) {
        return {
          executed: false,
          platform: 'android_native',
          status: 'unsupported',
          message: `Android dialer permission denied for ${cleanPhone}.`,
        };
      }
      return {
        executed: true,
        platform: 'android_native',
        status: 'ok',
        message: `Initiated call to ${cleanPhone} via Android.`,
      };
    } catch {
      // fall through to tel:
    }
  }
  const ok = triggerHiddenAnchor(`tel:${cleanPhone}`, false);
  return {
    executed: ok,
    platform: ok ? 'web_fallback' : 'unsupported',
    status: ok ? 'ok' : 'unsupported',
    message: ok
      ? `Opened phone dialer for ${cleanPhone}.`
      : `Could not launch tel: dialer in this browser.`,
  };
}

export function callContact(contactName: string): DeviceActionResult {
  const cleanContact = contactName.trim();
  if (!cleanContact) {
    return {
      executed: false,
      platform: 'unsupported',
      status: 'invalid',
      message: 'Contact name is required.',
    };
  }
  const bridge = getBridge();
  if (!bridge?.callContact) {
    return {
      executed: false,
      platform: 'unsupported',
      status: 'unsupported',
      message: `Searching Contacts to call "${cleanContact}" requires the Android APK contacts bridge. You can also speak the phone number directly.`,
    };
  }

  try {
    const rawResult = bridge.callContact(cleanContact);
    if (typeof rawResult === 'string') {
      try {
        const parsed = JSON.parse(rawResult) as {
          status?: 'ok' | 'ambiguous' | 'not_found' | 'denied';
          matches?: Array<{ name: string; phone: string }>;
          message?: string;
        };
        if (parsed.status === 'ambiguous' && Array.isArray(parsed.matches) && parsed.matches.length > 1) {
          return {
            executed: false,
            platform: 'android_native',
            status: 'ambiguous',
            matches: parsed.matches,
            message:
              parsed.message ||
              `Found ${parsed.matches.length} contacts matching ${cleanContact}. Please choose which one to call.`,
          };
        }
        if (parsed.status === 'not_found') {
          return {
            executed: false,
            platform: 'android_native',
            status: 'not_found',
            message: parsed.message || `No contact named "${cleanContact}" was found.`,
          };
        }
        if (parsed.status === 'denied') {
          return {
            executed: false,
            platform: 'android_native',
            status: 'unsupported',
            message: parsed.message || 'Contacts permission is required on Android to search contacts.',
          };
        }
        return {
          executed: true,
          platform: 'android_native',
          status: 'ok',
          message: parsed.message || `Calling ${cleanContact} via Android contacts.`,
        };
      } catch {
        // non-JSON string means native handled or returned label
      }
    }
    if (rawResult === false) {
      return {
        executed: false,
        platform: 'android_native',
        status: 'not_found',
        message: `Contact "${cleanContact}" was not found on this device.`,
      };
    }
    return {
      executed: true,
      platform: 'android_native',
      status: 'ok',
      message: `Calling ${cleanContact} via Android bridge.`,
    };
  } catch {
    return {
      executed: false,
      platform: 'android_native',
      status: 'unsupported',
      message: `Android contact bridge failed while looking up "${cleanContact}".`,
    };
  }
}

export function executeSafeDeviceAction(action: {
  kind: DeviceActionKind;
  appName?: string;
  phoneNumber?: string;
  contactName?: string;
  url?: string;
}): DeviceActionResult {
  switch (action.kind) {
    case 'open_whatsapp':
      return openWhatsApp();
    case 'open_app':
      return openApp(action.appName || '');
    case 'open_url':
      return openUrl(action.url || '');
    case 'make_call':
      return makeCall(action.phoneNumber || '');
    case 'call_contact':
      return callContact(action.contactName || '');
    default:
      return {
        executed: false,
        platform: 'unsupported',
        status: 'unsupported',
        message: 'Unsupported device action.',
      };
  }
}
