# Bot de WhatsApp + Ollama (Baileys)

Bot mínimo que enlaza tu WhatsApp por QR (dispositivo vinculado) y responde
usando un modelo **local** de Ollama. Pensado para aprender: puedes ver toda la
tubería en `index.js` (socket de WhatsApp -> historial -> llamada HTTP a Ollama).

## Requisitos
- Ollama corriendo: `ollama serve` (modelo por defecto: `qwen3:8b`)
- Node.js (ya provisto por el devenv)

## Uso
```bash
cd bot
npm install     # solo la primera vez
npm start
```
La primera vez aparece un **QR** en la terminal: escanéalo desde
WhatsApp -> **Dispositivos vinculados**. La sesión se guarda en `./auth/`.
Después, escríbele al número vinculado desde otro teléfono y el bot responderá.

## Configuración (variables de entorno)
| Variable | Por defecto | Descripción |
|---|---|---|
| `OLLAMA_URL` | `http://127.0.0.1:11434` | URL de Ollama |
| `OLLAMA_MODEL` | `qwen3:8b` | Modelo (p.ej. `gemma3:1b` para más velocidad) |
| `BOT_SYSTEM_PROMPT` | *(ver `index.js`)* | Personalidad/instrucciones del bot |
| `BOT_MAX_TURNS` | `8` | Turnos recordados por chat |

Ejemplo:
```bash
OLLAMA_MODEL=gemma3:1b npm start
```

## ⚠️ Aviso
Baileys automatiza WhatsApp Web (vía no oficial): va contra los ToS de WhatsApp
y podrían banear el número, así que úsalo con una cuenta de pruebas. La carpeta
`auth/` contiene credenciales de sesión: trátala como una contraseña (por eso
está en `.gitignore`).
