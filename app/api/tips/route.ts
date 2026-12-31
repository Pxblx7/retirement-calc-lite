import { GoogleGenerativeAI } from "@google/generative-ai";
import { createHash } from "crypto";
import { unstable_cache } from "next/cache";
import { z } from "zod";
import type { SimConfig } from "@/lib/simulation";
import { buildTips, calculateTipFacts, parseTipTexts, type TipFacts } from "@/lib/tips";

// ─── M2: Input validation schema ─────────────────────────────────────────────
// The simulation inputs. The server runs the simulator with them, so every
// amount in a tip matches what the app shows. All fields are checked for type
// and realistic range.

const bucket = {
  initialBalance:              z.number().min(0).max(100_000_000),
  monthlyContribution:         z.number().min(0).max(500_000),
  annualReturn:                z.number().min(-0.5).max(1),
  annualContributionIncrement: z.number().min(0).max(1).optional(),
};

const TipsBodySchema = z.object({
  // Bounds match the simulator's UI validation in simulator-core.tsx (real-time
  // validateAgesRealtime). Keep them aligned so any age the UI accepts also
  // passes the API — early-retirement / FIRE scenarios included.
  currentAge:          z.number().int().min(1).max(120),
  retirementAge:       z.number().int().min(1).max(120),
  planningHorizonAge:  z.number().int().min(1).max(110),
  inflation:           z.number().min(0).max(0.5),
  afore:               z.object({ ...bucket, grossSalary: z.number().min(0).max(100_000_000) }),
  ppr:                 z.object({ ...bucket, satRefund: z.number().min(0).max(100_000_000) }),
  private:             z.object(bucket),
  pprTaxArticles:      z.array(z.enum(["art151", "art93"])).default([]),
}).refine((b) => b.currentAge < b.retirementAge && b.retirementAge < b.planningHorizonAge, {
  message: "Ages must go in order",
  path: ["retirementAge"],
});

// ─── M2: In-memory rate limiter ───────────────────────────────────────────────
// Provides best-effort protection against quota abuse within a single warm
// serverless instance. For production-grade limiting, configure Vercel Firewall:
//   Dashboard → Security → Firewall → Rule: /api/tips, max 10 req/min/IP.

const ipMap = new Map<string, { count: number; resetAt: number }>();
const RATE_LIMIT_MAX = 10;        // requests
const RATE_LIMIT_WINDOW = 60_000; // milliseconds

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const entry = ipMap.get(ip);

  if (!entry || now > entry.resetAt) {
    ipMap.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW });
    return false; // first request in window — allow
  }

  if (entry.count >= RATE_LIMIT_MAX) return true; // over limit

  entry.count++;
  return false;
}

// ─── Gemini setup ─────────────────────────────────────────────────────────────

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);

// gemini-3.1-flash-lite (GA): 500 RPD free, fast and lightweight.
// The -preview alias retires 2026-05-25; GA uses the same architecture.
const model = genAI.getGenerativeModel({
  model: "gemini-3.1-flash-lite",
});

// ─── Cached Gemini call ───────────────────────────────────────────────────────
// The prompt has no amounts, so people with the same ages and accounts share an
// entry. revalidate: 604800 = 7 days.

function getCachedTexts(prompt: string) {
  const hash = createHash("sha256").update(prompt).digest("hex").slice(0, 24);
  return unstable_cache(
    async () => {
      const result = await model.generateContent(prompt);
      // Throws when no tip is valid: nothing is cached and the route uses the
      // fallback texts.
      return parseTipTexts(result.response.text());
    },
    ["gemini-ai-tips-v3", hash],
    { revalidate: 604800, tags: [`ai-tips-${hash}`] }
  )();
}

// ─── Prompt builder ───────────────────────────────────────────────────────────

const TIP_TOPICS: Record<TipFacts["kind"], string> = {
  ppr: "aportar {aporte} más al mes al PPR",
  private: "ahorrar {aporte} más al mes por su cuenta, por ejemplo recortando gastos hormiga",
  age: "retirarse a los {edad} años en lugar de la edad actual de retiro",
};

function buildPrompt(config: SimConfig, facts: TipFacts[], hasPPRArt151: boolean): string {
  const saves = (b: { initialBalance: number; monthlyContribution: number }) =>
    b.initialBalance > 0 || b.monthlyContribution > 0 ? "sí" : "todavía no";

  return `Eres un asesor financiero experto en retiro en México (Ley 97). Escribes recomendaciones cortas para una persona.

Perfil:
- Tiene ${config.currentAge} años y planea retirarse a los ${config.retirementAge}.
- Ahorra en AFORE: ${saves(config.afore)}. Ahorra en un PPR: ${saves(config.ppr)}. Tiene ahorro privado: ${saves(config.private)}.
- Artículo fiscal del PPR: ${hasPPRArt151 ? "Art. 151 (deducible)" : "Art. 93 (sin devolución del SAT)"}.

La app ya calculó cada cambio. Escribe una recomendación para cada clave:
${facts.map((f) => `- "${f.kind}": ${TIP_TOPICS[f.kind]}. La pensión total sube {aumento} al mes y llega a {total} al mes.`).join("\n")}

REGLAS CRÍTICAS:
1) No escribas NINGÚN número, monto, porcentaje ni edad, tampoco con palabras ("mil", "el doble", "half"). La app pondrá los valores donde escribas {aporte}, {edad}, {aumento} y {total}.
2) Usa todos los marcadores de cada recomendación, escritos igual en español y en inglés, sin "$" ni "MXN" al lado.
3) Di que los montos están en pesos de hoy ("in today's pesos").
4) Únicas excepciones con cifras: "Art. 151", "Art. 93" y "Ley 97".
5) ${hasPPRArt151
    ? 'En "ppr" di que también podría recibir una devolución del SAT, y que no está incluida en el cálculo.'
    : "NO menciones devoluciones del SAT."}
6) No menciones reducciones por edad: son de la Ley 73. Retirarse más tarde ayuda porque se ahorran más años y el saldo debe durar menos.
7) Máximo dos oraciones por idioma. Háblale de tú. Evita frases genéricas.

Responde ÚNICAMENTE con este JSON:
{
${facts.map((f) => `  "${f.kind}": { "tip_es": "texto en español", "tip_en": "text in English", "icon": "emoji" }`).join(",\n")}
}`;
}

// ─── Route handler ────────────────────────────────────────────────────────────

export async function POST(req: Request) {
  // M2: Rate limiting — checked before any compute
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "0.0.0.0";
  if (isRateLimited(ip)) {
    return new Response(
      JSON.stringify({ error: "Too many requests. Please wait a minute." }),
      { status: 429, headers: { "Content-Type": "application/json", "Retry-After": "60" } }
    );
  }

  let rawBody: unknown = null;
  try {
    rawBody = await req.json();
  } catch {
    // Not JSON: the schema below rejects it
  }

  // M2: Schema validation — reject malformed or out-of-range payloads
  const parsed = TipsBodySchema.safeParse(rawBody);
  if (!parsed.success) {
    return new Response(
      JSON.stringify({ error: "Invalid input", details: parsed.error.flatten().fieldErrors }),
      { status: 400, headers: { "Content-Type": "application/json" } }
    );
  }

  const { pprTaxArticles, ...inputs } = parsed.data;
  const config: SimConfig = { ...inputs, isIndependent: false, yearBase: new Date().getFullYear() };
  const hasPPRArt151 = pprTaxArticles.length === 0 || pprTaxArticles.includes("art151");
  const facts = calculateTipFacts(config);

  let texts: Awaited<ReturnType<typeof getCachedTexts>> = {};
  if (facts.length > 0) {
    try {
      texts = await getCachedTexts(buildPrompt(config, facts, hasPPRArt151));
    } catch (error: unknown) {
      console.error("❌ AI Tips Error:", error);
    }
  }

  return new Response(JSON.stringify(buildTips(facts, texts, hasPPRArt151)), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
}
