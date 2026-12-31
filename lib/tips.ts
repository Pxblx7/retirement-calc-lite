import { z } from "zod"
import { simulatePlan, type SimConfig } from "./simulation"

// The app calculates every amount and the model only writes the text. The model
// puts {placeholders} where the numbers go, and never sees or writes a number.

export type TipKind = "ppr" | "private" | "age"

export interface TipFacts {
  kind: TipKind
  /** Value of each placeholder, ready to show */
  values: Record<string, string>
  impact: "Alto" | "Medio" | "Bajo"
}

export interface TipText {
  tip_es: string
  tip_en: string
  icon: string
}

export interface Tip extends TipText {
  impact: string
}

export const PLACEHOLDERS: Record<TipKind, string[]> = {
  ppr: ["aporte", "aumento", "total"],
  private: ["aporte", "aumento", "total"],
  age: ["edad", "aumento", "total"],
}

// ─── Amounts ─────────────────────────────────────────────────────────────────

const money = (value: number) => `$${value.toLocaleString("en-US")}`

const monthlyPension = (config: SimConfig) => Math.round(simulatePlan(config).total.vpnMonthly)

/** 5% of the gross salary, in steps of $100, between $100 and $10,000 */
function extraContribution(grossSalary: number): number {
  return Math.min(10_000, Math.max(100, Math.round((grossSalary * 0.05) / 100) * 100))
}

function laterRetirementAge(age: number): number {
  if (age < 60) return age + 5
  return age < 65 ? 65 : age + 2
}

/**
 * Runs the simulator again with one change at a time. A change that does not
 * raise the pension is left out.
 */
export function calculateTipFacts(config: SimConfig): TipFacts[] {
  const current = monthlyPension(config)
  const extra = extraContribution(config.afore.grossSalary)
  const laterAge = laterRetirementAge(config.retirementAge)

  const withExtra = (bucket: "ppr" | "private"): SimConfig => ({
    ...config,
    [bucket]: { ...config[bucket], monthlyContribution: config[bucket].monthlyContribution + extra },
  })

  const changes: { kind: TipKind; config: SimConfig; values: Record<string, string> }[] = [
    { kind: "ppr", config: withExtra("ppr"), values: { aporte: money(extra) } },
    { kind: "private", config: withExtra("private"), values: { aporte: money(extra) } },
  ]
  if (laterAge < config.planningHorizonAge) {
    changes.push({ kind: "age", config: { ...config, retirementAge: laterAge }, values: { edad: String(laterAge) } })
  }

  return changes.flatMap(({ kind, config: changed, values }) => {
    const total = monthlyPension(changed)
    const increase = total - current
    if (increase <= 0) return []
    const share = current > 0 ? increase / current : 1
    return [{
      kind,
      values: { ...values, aumento: money(increase), total: money(total) },
      impact: share >= 0.2 ? "Alto" as const : share >= 0.05 ? "Medio" as const : "Bajo" as const,
    }]
  })
}

// ─── Text ────────────────────────────────────────────────────────────────────

/** Used when the model fails or writes a number of its own */
export function getFallbackTexts(hasArt151: boolean): Record<TipKind, TipText> {
  return {
    ppr: {
      tip_es: "Si aportas {aporte} más al mes a tu PPR, tu pensión sube {aumento}, a {total} al mes en pesos de hoy." +
        (hasArt151 ? " Con el Art. 151 también podrías recibir una devolución del SAT, que no está incluida en este cálculo." : ""),
      tip_en: "If you add {aporte} a month to your PPR, your pension goes up by {aumento}, to {total} a month in today's pesos." +
        (hasArt151 ? " With Art. 151 you could also get a SAT refund, which is not included in this estimate." : ""),
      icon: "💰",
    },
    private: {
      tip_es: "Revisa tus gastos hormiga. Si ahorras {aporte} más al mes por tu cuenta, tu pensión sube {aumento}, a {total} al mes en pesos de hoy.",
      tip_en: "Look at your small daily expenses. If you save {aporte} more a month on your own, your pension goes up by {aumento}, to {total} a month in today's pesos.",
      icon: "☕",
    },
    age: {
      tip_es: "Si te retiras a los {edad}, tu pensión sube {aumento}, a {total} al mes en pesos de hoy. Ahorras más años y el saldo debe durar menos.",
      tip_en: "If you retire at {edad}, your pension goes up by {aumento}, to {total} a month in today's pesos. You save for more years and the money has to last fewer.",
      icon: "⏳",
    },
  }
}

const LEGAL_NAMES = /\b(?:Art(?:\.|ículo|icle)?\s*(?:151|93)|(?:Ley|Law)\s*(?:19)?97)\b/gi
const OWN_AMOUNT = /[\d$%{}]|\b(?:mil|miles|millón|millones|cien|cientos|doble|duplica\w*|triple|triplica\w*|mitad|thousands?|millions?|hundreds?|doubl\w+|tripl\w+|half)\b/i

/** True when the text has every placeholder and no amount of its own */
export function isValidTipText(kind: TipKind, text: string): boolean {
  const names = PLACEHOLDERS[kind]
  if (!names.every((name) => text.includes(`{${name}}`))) return false
  const rest = names.reduce((s, name) => s.replaceAll(`{${name}}`, " "), text)
  return !OWN_AMOUNT.test(rest.replace(LEGAL_NAMES, " "))
}

const TextSchema = z.object({ tip_es: z.string(), tip_en: z.string(), icon: z.string().min(1).max(16) })

/**
 * Keeps the valid tips of the model's answer. Throws when there is none, so a
 * bad answer is never cached.
 */
export function parseTipTexts(answer: string): Partial<Record<TipKind, TipText>> {
  const json = answer.match(/\{[\s\S]*\}/)
  const data = z.record(z.unknown()).parse(JSON.parse(json ? json[0] : answer))
  const texts: Partial<Record<TipKind, TipText>> = {}
  for (const kind of Object.keys(PLACEHOLDERS) as TipKind[]) {
    const text = TextSchema.safeParse(data[kind])
    if (text.success && isValidTipText(kind, text.data.tip_es) && isValidTipText(kind, text.data.tip_en)) {
      texts[kind] = text.data
    }
  }
  if (Object.keys(texts).length === 0) throw new Error("The model's answer has no valid tip")
  return texts
}

/** Puts the calculated amounts into the texts */
export function buildTips(
  facts: TipFacts[],
  texts: Partial<Record<TipKind, TipText>>,
  hasArt151: boolean,
): Tip[] {
  const fallback = getFallbackTexts(hasArt151)
  return facts.map(({ kind, values, impact }) => {
    const { tip_es, tip_en, icon } = texts[kind] ?? fallback[kind]
    const fill = (text: string) => text.replace(/\{(\w+)\}/g, (_match, name: string) => values[name])
    return { tip_es: fill(tip_es), tip_en: fill(tip_en), icon, impact }
  })
}
