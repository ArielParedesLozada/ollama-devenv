'use strict'

const {
  default: makeWASocket,
  useMultiFileAuthState,
  DisconnectReason,
  fetchLatestBaileysVersion,
} = require('@whiskeysockets/baileys')
const qrcode = require('qrcode-terminal')

// ---------------------------------------------------------------------------
// Configuración (todo overrideable por variables de entorno)
// ---------------------------------------------------------------------------
const OLLAMA_URL = process.env.OLLAMA_URL || 'http://127.0.0.1:11434'
const OLLAMA_MODEL = process.env.OLLAMA_MODEL || 'qwen3:8b'
const SYSTEM_PROMPT =
  process.env.BOT_SYSTEM_PROMPT ||
  'Eres un asistente conciso y amable que responde por WhatsApp en español. Responde en pocas frases.'
const MAX_TURNS = Number(process.env.BOT_MAX_TURNS || 8) // turnos (usuario+bot) recordados por chat

// Historial en memoria por chat (jid -> [{ role, content }, ...])
const histories = new Map()

// ---------------------------------------------------------------------------
// Cliente de Ollama
// ---------------------------------------------------------------------------
async function askOllama(jid, userText) {
  const history = histories.get(jid) || []
  const messages = [
    { role: 'system', content: SYSTEM_PROMPT },
    ...history,
    { role: 'user', content: userText },
  ]

  const res = await fetch(`${OLLAMA_URL}/api/chat`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      model: OLLAMA_MODEL,
      messages,
      stream: false,
      think: false, // desactiva el "razonamiento" de qwen3 -> respuestas más rápidas
    }),
  })

  if (!res.ok) {
    throw new Error(`Ollama respondió HTTP ${res.status}: ${await res.text()}`)
  }

  const data = await res.json()
  // Quita cualquier bloque <think>...</think> por si el modelo lo incluye igualmente.
  const reply =
    ((data.message && data.message.content) || '')
      .replace(/<think>[\s\S]*?<\/think>/g, '')
      .trim() || '(sin respuesta)'

  // Guarda el turno y recorta el historial a los últimos MAX_TURNS.
  const updated = [
    ...history,
    { role: 'user', content: userText },
    { role: 'assistant', content: reply },
  ].slice(-MAX_TURNS * 2)
  histories.set(jid, updated)

  return reply
}

// ---------------------------------------------------------------------------
// Bot de WhatsApp
// ---------------------------------------------------------------------------
async function startBot() {
  // La sesión se guarda en ./auth (NO subir a git: son tus credenciales).
  const { state, saveCreds } = await useMultiFileAuthState('auth')
  const { version } = await fetchLatestBaileysVersion()

  const sock = makeWASocket({ version, auth: state })
  sock.ev.on('creds.update', saveCreds)

  sock.ev.on('connection.update', (update) => {
    const { connection, lastDisconnect, qr } = update

    if (qr) {
      console.log('\n📱 Escanea este QR en WhatsApp -> Dispositivos vinculados:\n')
      qrcode.generate(qr, { small: true })
    }

    if (connection === 'open') {
      console.log('✅ Conectado a WhatsApp. Esperando mensajes...')
    } else if (connection === 'close') {
      const code =
        lastDisconnect &&
        lastDisconnect.error &&
        lastDisconnect.error.output &&
        lastDisconnect.error.output.statusCode
      if (code === DisconnectReason.loggedOut) {
        console.log('⚠️  Sesión cerrada. Borra ./auth y vuelve a escanear el QR.')
      } else {
        console.log(`⚠️  Conexión cerrada (code=${code}). Reconectando...`)
        startBot()
      }
    }
  })

  sock.ev.on('messages.upsert', async ({ messages, type }) => {
    if (type !== 'notify') return

    for (const msg of messages) {
      const jid = msg.key.remoteJid
      // Ignora: mensajes propios, estados, grupos y mensajes sin remitente.
      if (msg.key.fromMe || !jid || jid === 'status@broadcast' || jid.endsWith('@g.us')) {
        continue
      }

      const text =
        (msg.message && msg.message.conversation) ||
        (msg.message &&
          msg.message.extendedTextMessage &&
          msg.message.extendedTextMessage.text) ||
        ''
      if (!text.trim()) continue

      console.log(`← ${jid}: ${text}`)
      try {
        await sock.sendPresenceUpdate('composing', jid) // muestra "escribiendo..."
        const reply = await askOllama(jid, text)
        await sock.sendMessage(jid, { text: reply })
        console.log(`→ ${jid}: ${reply}`)
      } catch (err) {
        console.error('Error generando respuesta:', err.message)
        await sock.sendMessage(jid, {
          text: '⚠️ No pude generar respuesta. ¿Está corriendo Ollama? (ollama serve)',
        })
      }
    }
  })
}

startBot().catch((err) => {
  console.error('Fallo al iniciar el bot:', err)
  process.exit(1)
})
