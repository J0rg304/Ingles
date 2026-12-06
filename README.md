# FluentAI — Tutor Personal de Inglés con IA Adaptativa

Aplicación web interactiva de aprendizaje de inglés construida con **Next.js (App Router)**, **TypeScript**, **Tailwind CSS** y **Google Gemini (`@google/generative-ai`)**, con síntesis y reconocimiento de voz nativos (**Web Speech API** + **Speech-to-Text**), modo oscuro/claro y persistencia en `localStorage`.

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2FJ0rg304%2FIngles&env=AI_API_KEY&envDescription=API%20Key%20de%20Google%20Gemini%20(Google%20AI%20Studio)&project-name=fluent-ai)

## Funcionalidades principales

- **Test de Nivel Inicial Adaptativo (A1–C1):** 12 preguntas que ajustan su dificultad en tiempo real en gramática, vocabulario y comprensión, con diagnóstico visual de fortalezas y áreas a mejorar.
- **Generación Dinámica por Tema Libre:** Escribe cualquier tema (ej. *Inteligencia Artificial*, *Viaje a Tokio*, *Fútbol*) o pulsa **Sorpréndeme** en todos los módulos.
- **Reading Adaptativo:** Textos calibrados a tu nivel MCER, vocabulario clave guardable con audio y 4 preguntas explicadas.
- **Listening Interactivo:** Diálogos y monólogos reproducidos con **Web Speech API** (acento US/UK, velocidad `0.8x`/`1.0x`, transcripción sincronizada).
- **Writing con Corrección IA:** Redacta sobre cualquier tema y recibe nota sobre 10, texto corregido con cambios resaltados en verde/rojo, análisis de errores y versión reescrita nativa.
- **Vocabulario, Pronunciación STT & Banco CSV:** Flashcards 3D con audio, micrófono para evaluar tu pronunciación, ejercicios de huecos y exportación del banco a CSV (compatible con Anki).
- **Roleplay en Vivo + Dictado de Voz:** Escenarios clásicos o personalizados por tema libre con panel *Feedback del Profesor* debajo de cada mensaje.
- **Chat Flotante *"Pregúntale al Profe"*:** Tutor permanente consciente de tu nivel y lección activa.
- **Modo Oscuro / Claro & Efectos de Sonido:** Interruptor en la barra superior con soporte automático de preferencias del sistema.

## Desarrollo Local

```bash
npm install
```

Crea o edita `.env.local`:

```env
AI_API_KEY=tu_api_key_de_gemini
AI_MODEL=gemini-2.5-flash
```

Arranca el servidor:

```bash
npm run dev
```

*(En PowerShell en Windows usa `npm.cmd run dev` si la política de ejecución bloquea `npm.ps1`.)*

## CI/CD con GitHub Actions + Vercel

El workflow [`.github/workflows/ci-cd.yml`](.github/workflows/ci-cd.yml) ejecuta `npm run lint` y `npm run build` en cada push a `main`.

Para activar el despliegue automático a **Vercel** desde GitHub Actions, configura estos secretos en **Settings → Secrets and variables → Actions**:

- `AI_API_KEY` — Tu clave de Google Gemini (y añádela también en Environment Variables de tu proyecto en Vercel).
- `VERCEL_TOKEN` — Token personal de Vercel.
- `VERCEL_ORG_ID` — ID de tu cuenta u organización en Vercel.
- `VERCEL_PROJECT_ID` — ID del proyecto en Vercel.
