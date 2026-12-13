import { ClientMessage, ServerMessage } from '@nauilabs/contracts/constellation/boards/live'
import { Option, Schema } from 'effect'

/**
 * A board's live connection: one WebSocket that is kept open, and reopened
 * when it drops.
 *
 * The browser can't see why a WebSocket failed to open (an expired cookie and
 * a server that is down look the same), so before every attempt after the
 * first it calls `resync`. That loads the board again over HTTP, which renews
 * the session if it needs renewing, catches up on anything missed, and says
 * whether the board is still there to connect to.
 */
export type LiveStatus = 'connecting' | 'live' | 'reconnecting'

export interface LiveOptions {
  readonly url: string
  readonly onMessage: (message: ServerMessage) => void
  readonly onStatus: (status: LiveStatus) => void
  /** Runs before each reconnect. Answer false to stop for good (the board is gone, or the session is). */
  readonly resync: () => Promise<boolean>
}

export interface LiveConnection {
  readonly send: (message: ClientMessage) => void
  readonly close: () => void
}

const decode = Schema.decodeUnknownOption(Schema.fromJsonString(ServerMessage))

/** How often to say "still here". Idle connections are otherwise dropped by proxies and by the server. */
const PING_EVERY = 25_000

/**
 * How long to wait before reconnect attempt `attempt` (0 for the first):
 * 0.5s, 1s, 2s, … up to 15s, each stretched by up to a quarter at random so a
 * server coming back isn't met by everyone at the same instant.
 */
export function backoffDelay(attempt: number, random: () => number = Math.random): number {
  const base = Math.min(15_000, 500 * 2 ** Math.max(0, attempt))
  return Math.round(base * (1 + random() * 0.25))
}

export function liveUrl(boardId: string, location: { readonly protocol: string; readonly host: string }): string {
  const scheme = location.protocol === 'https:' ? 'wss:' : 'ws:'
  return `${scheme}//${location.host}/api/constellation/v1/boards/${encodeURIComponent(boardId)}/live`
}

export function connectLive(options: LiveOptions): LiveConnection {
  let socket: WebSocket | null = null
  let closed = false
  let attempt = 0
  let retry: ReturnType<typeof setTimeout> | undefined
  let ping: ReturnType<typeof setInterval> | undefined

  const open = () => {
    if (closed) return
    const current = new WebSocket(options.url)
    socket = current

    current.addEventListener('open', () => {
      attempt = 0
      ping = setInterval(() => current.readyState === WebSocket.OPEN && current.send(JSON.stringify({ type: 'ping' })), PING_EVERY)
    })
    current.addEventListener('message', (event) => {
      if (typeof event.data !== 'string') return
      const message = decode(event.data)
      if (Option.isNone(message)) return
      // "live" only once the server has said hello: until then nothing has been heard.
      if (message.value.type === 'hello') options.onStatus('live')
      options.onMessage(message.value)
    })
    current.addEventListener('close', () => {
      clearInterval(ping)
      if (closed || socket !== current) return
      socket = null
      options.onStatus('reconnecting')
      retry = setTimeout(() => {
        void options.resync().then(
          (carryOn) => (carryOn ? open() : undefined),
          // Couldn't even load the board: offline, most likely. Keep trying.
          () => open(),
        )
      }, backoffDelay(attempt++))
    })
  }

  options.onStatus('connecting')
  open()

  return {
    send: (message) => {
      if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify(message))
    },
    close: () => {
      closed = true
      clearTimeout(retry)
      clearInterval(ping)
      socket?.close()
      socket = null
    },
  }
}
