const YOUTUBE_HOSTS = new Set(['youtube.com', 'www.youtube.com', 'youtu.be']);
const TWITCH_HOSTS = new Set(['twitch.tv', 'www.twitch.tv']);
const KICK_HOSTS = new Set(['kick.com', 'www.kick.com']);

export function normalizeStreamUrl(input: string, parentUrl: string): string {
  const url = new URL(input);
  const host = url.hostname.toLowerCase();

  if (YOUTUBE_HOSTS.has(host)) {
    const videoId = extractYouTubeId(url);
    if (!videoId) {
      throw new Error('INVALID_YOUTUBE_URL');
    }
    return `https://www.youtube.com/embed/${videoId}`;
  }

  if (TWITCH_HOSTS.has(host)) {
    const channel = extractTwitchChannel(url);
    if (!channel) {
      throw new Error('INVALID_TWITCH_URL');
    }
    const parentHost = new URL(parentUrl).hostname;
    return `https://player.twitch.tv/?channel=${channel}&parent=${parentHost}`;
  }

  if (KICK_HOSTS.has(host)) {
    const channel = extractKickChannel(url);
    if (!channel) {
      throw new Error('INVALID_KICK_URL');
    }
    return `https://player.kick.com/${channel}`;
  }

  throw new Error('STREAM_PROVIDER_NOT_ALLOWED');
}

function extractYouTubeId(url: URL): string | null {
  if (url.hostname === 'youtu.be') {
    return url.pathname.replace('/', '') || null;
  }

  const v = url.searchParams.get('v');
  if (v) {
    return v;
  }

  const parts = url.pathname.split('/').filter(Boolean);
  if (parts[0] === 'live' && parts[1]) {
    return parts[1];
  }
  if (parts[0] === 'embed' && parts[1]) {
    return parts[1];
  }

  return null;
}

function extractTwitchChannel(url: URL): string | null {
  const parts = url.pathname.split('/').filter(Boolean);
  if (parts.length === 0) {
    return null;
  }

  return parts[0];
}

function extractKickChannel(url: URL): string | null {
  const parts = url.pathname.split('/').filter(Boolean);
  if (parts.length === 0) {
    return null;
  }

  return parts[0];
}
