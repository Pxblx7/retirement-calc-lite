# Mi Retiro MX

**Mira cuánto podría ser tu pensión en México, en pesos de hoy.**

[Abrir la app](https://miretiromx.pxblx.com) · [Portafolio](https://www.pxblx.com) · [Read in English](README.md)

![Resultados de un plan que suma un PPR a la AFORE](docs/images/results-es.png)

## El problema

Con la Ley 97, la pensión en México depende de lo que cada persona ahorra en su AFORE, la cuenta individual de retiro. Es difícil imaginar ese número con años de anticipación, y más si sumas un PPR (plan personal de retiro) o ahorro privado.

Mi Retiro MX junta los tres. Escribes tu edad, tu sueldo y tus ahorros, y ves un solo monto mensual en pesos de hoy.

## Qué hace

- **Proyecta tu pensión** con tu AFORE, hasta tres cuentas de PPR y tu ahorro privado, año por año.
- **Calcula desde una meta.** Dices cuánto quieres al mes y te dice cuánto más ahorrar.
- **Sugiere cambios** con Google Gemini, a partir de tu propio plan.
- **Compara hasta tres escenarios** lado a lado. Se guardan en el navegador, o en la nube si inicias sesión.
- **Funciona en español e inglés**, y exporta el resultado a PDF.

## Decisiones que vale la pena leer

**La IA nunca escribe un número.** Antes, Gemini calculaba los montos de sus propias recomendaciones. En un plan dijo que retirarse a los 65 en lugar de los 60 suma unos $900 al mes, cuando el simulador dice $330. Ahora el servidor corre el simulador para cada recomendación, y Gemini escribe el texto con marcadores como `{aumento}`. Si un texto trae un número propio, la app muestra un texto preparado. Ver [`lib/tips.ts`](lib/tips.ts).

**La regla de pensión sigue la ley correcta.** La app reducía la pensión hasta 25% a quien se retiraba entre los 60 y los 64. Esa tabla es de la Ley 73, como muestra un [procedimiento del IMSS](https://www.imss.gob.mx/sites/all/statics/pdf/procedimientos/9220-003-330.pdf), y esta app es sobre la Ley 97. La reducción ya no existe, y ahora hay pruebas para esas edades. Ver [`lib/simulation.ts`](lib/simulation.ts).

**Puedes usarla sin cuenta.** Los escenarios se guardan en el navegador. Cuando alguien inicia sesión por primera vez, la app los pasa a la nube. Se entra con un enlace por correo, así que no hay contraseña que robar.

**El servicio de IA está protegido.** Los datos se validan con Zod, hay un límite de solicitudes por IP y las respuestas se guardan siete días.

El [registro de cambios](BUGFIXES_AND_FEATURES.md) (en inglés) explica cada error, su causa y su solución.

## Cómo está hecha

```mermaid
flowchart LR
  A[Tu plan] --> B[Simulador]
  B --> C[Pensión en pesos de hoy]
  A --> D[API de recomendaciones: revisa los datos]
  D --> E[Simulador: calcula cada monto]
  D --> F[Gemini: escribe el texto]
  E --> G[Recomendaciones]
  F --> G
  C --> H[Escenarios guardados: navegador o Supabase]
```

| Parte | Tecnología |
|---|---|
| App | Next.js 16, React 19, TypeScript |
| Interfaz | Tailwind CSS 4, shadcn/ui, Recharts |
| IA | Google Gemini |
| Base de datos y acceso | Supabase (PostgreSQL con seguridad por fila) |
| Pruebas | Vitest |
| Hosting | Vercel |

Construyo con herramientas de IA para programar, y reviso el resultado con pruebas y fuentes oficiales.

## Cómo correrla

Necesitas Node.js, un proyecto de [Supabase](https://supabase.com) y una [clave de la API de Gemini](https://aistudio.google.com).

```bash
git clone https://github.com/Pxblx7/retirement-calc-lite.git
cd retirement-calc-lite
npm install
```

Crea un archivo llamado `.env.local`:

```bash
NEXT_PUBLIC_SUPABASE_URL=url-de-tu-proyecto
NEXT_PUBLIC_SUPABASE_ANON_KEY=tu-clave-anon
GEMINI_API_KEY=tu-clave
```

Después, iníciala:

```bash
npm run dev
```

Sin clave de Gemini, las recomendaciones usan los textos preparados con los mismos montos calculados. Para guardar en la nube también necesitas una tabla `scenarios` en Supabase. Su configuración no está en este repositorio.

## Pruebas

```bash
npm run test:unit
```

33 pruebas unitarias cubren la pensión en cada edad de 60 a 64, los saldos que llegan a cero al final del plan, el cálculo de la meta y los montos de las recomendaciones de IA.

## Límites

- Es una estimación para planear, no asesoría financiera.
- Solo cubre la Ley 97.
- No revisa las semanas cotizadas que pide el IMSS ni la pensión mínima garantizada.
- Si te retiras antes de los 60, empieza a pagar la AFORE a los 65.
- Avisa sobre el ISR de un PPR, pero no lo resta.

## Sobre mí

Soy Pablo Arroyo, Forward Deployed / Solutions Engineer. Trabajo en remoto desde México.

[Portafolio](https://www.pxblx.com) · [pab.arroyo@outlook.com](mailto:pab.arroyo@outlook.com)
