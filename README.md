# FluentAI — Tutor Personal de Inglés con IA Adaptativa

Aplicación web interactiva de aprendizaje de inglés construida con **Next.js (App Router)**, **TypeScript** y **Tailwind CSS**, con **IA generativa integrada lista para usar sin configurar ninguna API Key** por parte del usuario, síntesis y reconocimiento de voz nativos (**Web Speech API** + **Speech-to-Text**), modo oscuro/claro, notificaciones de XP y persistencia en `localStorage`.

- **URL Pública:** https://j0rg304.github.io/Ingles/ *(100% funcional sin pedir claves a los visitantes).*
- **Despliegue SSR completo (Vercel):** [![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2FJ0rg304%2FIngles&project-name=fluent-ai)

## Arquitectura de IA Sin Fricción

- **Visitantes:** cero formularios de API Keys, cero bloqueos y cero pantallas de configuración.
- **Backend Proxy (`/api/*` + Rate Limiting 30 req/min por IP):**
  1. Usa automáticamente un proveedor gratuito integrado sin clave (`https://text.pollinations.ai/openai`) para que la app funcione siempre desde el primer segundo.
  2. Si el administrador configura opcionalmente `AI_API_KEY` (Google Gemini) o `GROQ_API_KEY` (Groq Free Tier) en el servidor, el proxy los prioriza automáticamente.

## Funcionalidades principales

- **Test de Nivel Inicial Adaptativo (A1–C1):** 12 preguntas que ajustan su dificultad en tiempo real.
- **Generación Dinámica por Tema Libre:** Escribe cualquier tema o pulsa **Sorpréndeme** en todos los módulos.
- **Reading Adaptativo:** Textos por tema libre, audio por párrafo y completo, vocabulario guardable y 4 preguntas explicadas.
- **Listening Interactivo:** Diálogos y monólogos con **Web Speech API** (US/UK, `0.8x` / `1.0x` / `1.15x` y transcripción).
- **Writing con Corrección IA:** Nota sobre 10, texto corregido con cambios resaltados, análisis de errores y versión nativa.
- **Vocabulario, Pronunciación STT & Banco CSV:** Flashcards 3D con audio, micrófono para evaluar pronunciación y exportación CSV (Anki).
- **Roleplay en Vivo + Dictado de Voz:** Escenarios clásicos o libres con *Feedback del Profesor*.
- **Dashboard con Racha de 7 días e Historial:** Estadísticas por módulo e historial filtrable.
- **Chat Flotante *"Pregúntale al Profe"*:** Tutor permanente consciente de tu nivel y lección activa.

## Desarrollo Local

```bash
npm install
```

Arranca el servidor:

```powershell
node.exe --use-system-ca node_modules/next/dist/bin/next dev
```

*(O `npm.cmd run dev` si tu entorno ya confía en los certificados del sistema).* Abre `http://localhost:3000`.
