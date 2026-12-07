# FluentAI — Tutor Personal de Inglés con IA Adaptativa

Aplicación web interactiva de aprendizaje de inglés construida con **Next.js (App Router)**, **TypeScript**, **Tailwind CSS** y **Google Gemini (`@google/generative-ai`)**, con síntesis y reconocimiento de voz nativos (**Web Speech API** + **Speech-to-Text**), modo oscuro/claro, notificaciones de XP y persistencia en `localStorage`.

- **URL Pública (GitHub Pages):** https://j0rg304.github.io/Ingles/ *(puedes activar la IA en vivo pegando tu clave en **Ajustes → Tu API Key de Google Gemini**).*
- **Despliegue SSR completo (Vercel):** [![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2FJ0rg304%2FIngles&env=AI_API_KEY&envDescription=API%20Key%20de%20Google%20Gemini%20(Google%20AI%20Studio)&project-name=fluent-ai)

## Funcionalidades principales

- **Test de Nivel Inicial Adaptativo (A1–C1):** 12 preguntas que ajustan su dificultad en tiempo real en gramática, vocabulario y comprensión.
- **Generación Dinámica por Tema Libre:** Escribe cualquier tema (ej. *Inteligencia Artificial*, *Viaje a Tokio*, *Fútbol*) o pulsa **Sorpréndeme** en todos los módulos.
- **Reading Adaptativo:** Textos calibrados a tu nivel MCER, audio por párrafo y texto completo, vocabulario clave guardable y 4 preguntas explicadas.
- **Listening Interactivo:** Diálogos y monólogos con **Web Speech API** (acento US/UK, velocidad `0.8x` / `1.0x` / `1.15x`, transcripción sincronizada).
- **Writing con Corrección IA:** Nota sobre 10, texto corregido con cambios resaltados en verde/rojo, análisis de errores y versión reescrita nativa.
- **Vocabulario, Pronunciación STT & Banco CSV:** Flashcards 3D con audio, micrófono para evaluar tu pronunciación, ejercicios de huecos y exportación del banco a CSV (Anki).
- **Roleplay en Vivo + Dictado de Voz:** Escenarios clásicos o personalizados por tema libre con panel *Feedback del Profesor* debajo de cada mensaje.
- **Dashboard con Racha Semanal e Historial:** Calendario de últimos 7 días, estadísticas por módulo e historial filtrable.
- **Chat Flotante *"Pregúntale al Profe"*:** Tutor permanente consciente de tu nivel y lección activa.

## Desarrollo Local

```bash
npm install
```

Configura `.env.local`:

```env
AI_API_KEY=tu_api_key_de_gemini
AI_MODEL=gemini-2.5-flash
```

Arranca el servidor:

```powershell
npm.cmd run dev
```

Abre `http://localhost:3000`.
