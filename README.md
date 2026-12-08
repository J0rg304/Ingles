# FluentAI — Tutor Personal de Inglés con IA Adaptativa

Aplicación web interactiva de aprendizaje de inglés construida con **Next.js (App Router)**, **TypeScript** y **Tailwind CSS**, con **IA generativa en tiempo real lista para usar sin configurar ninguna API Key** por parte del usuario, exámenes de dos partes corregidos por IA, síntesis y reconocimiento de voz nativos (**Web Speech API** + **Speech-to-Text**), modo oscuro/claro y persistencia en `localStorage`.

- **URL Pública:** https://j0rg304.github.io/Ingles/ *(100% funcional sin pedir claves a los visitantes).*
- **Despliegue SSR completo (Vercel):** [![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2FJ0rg304%2FIngles&project-name=fluent-ai)

## Arquitectura de IA en Tiempo Real

- **Visitantes:** cero formularios de API Keys, cero bloqueos y cero pantallas de configuración.
- **Generación 100% real (sin respuestas estáticas falsas):** cada petición a IA usa `cache: "no-store"`, alta aleatoriedad y nonce único para crear ejercicios desde cero centrados en el tema elegido; si un proveedor gratuito alcanza su límite temporal, muestra un aviso claro con botón **Reintentar**.
- **Backend Proxy (`/api/*` + Rate Limiting 30 req/min por IP):**
  1. Usa automáticamente proveedores gratuitos integrados sin clave (`Kilo AI Gateway`, `Pollinations AI`, `AI Horde`) con reintento automático para que la app funcione sin configuración previa.
  2. Si el administrador configura opcionalmente `AI_API_KEY` (Google Gemini), `GROQ_API_KEY` o `OPENROUTER_API_KEY` en el servidor, el proxy los prioriza automáticamente.

## Funcionalidades principales

- **Test de Nivel Inicial Adaptativo (A1–C1):** 12 preguntas que ajustan su dificultad en tiempo real.
- **Generación Dinámica por Tema Libre:** Escribe cualquier tema o pulsa **Sorpréndeme** en todos los módulos.
- **Reading Adaptativo (Examen Completo):** Textos generados al instante sobre tu tema, audio por párrafo, vocabulario guardable, **Parte 1 (test)** y **Parte 2 (preguntas escritas corregidas por IA)**.
- **Listening Interactivo (Examen Completo):** Audio generado **Web Speech API** (US/UK, `0.8x` / `1.0x` / `1.15x`), transcripción, **Parte 1 (test)** y **Parte 2 (preguntas escritas corregidas por IA)**.
- **Writing con Corrección IA:** Redacción sobre tema libre con nota `/10`, corrección frase por frase, cambios resaltados y versión nativa.
- **Gramática Aplicada (Nuevo):** Elige regla gramatical y tema libre → explicación + fórmula + ejemplos con audio + 4 preguntas tipo test + 3 ejercicios de escritura corregidos por la IA.
- **Vocabulario, Pronunciación STT & Frases IA:** Flashcards 3D con audio, micrófono STT, huecos, creación de frases evaluadas por IA y exportación CSV (Anki).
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
