// Links Firefly opens in the browser. Change them here.

/**
 * Your Discord invite, e.g. "https://discord.gg/abc123".
 * Leave it empty and the sidebar's "Join our Discord" button shows but does nothing yet.
 */
export const DISCORD_INVITE = 'https://discord.gg/hGuCJ9QhgV'

/** Only ever opens real Discord invite links. */
export function isDiscordInvite(url: string): boolean {
  try {
    const { protocol, hostname } = new URL(url)
    return (
      protocol === 'https:' && ['discord.gg', 'discord.com', 'www.discord.com'].includes(hostname)
    )
  } catch {
    return false
  }
}
