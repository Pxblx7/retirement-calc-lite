import { describe, expect, it } from "vitest"
import { getDefaultConfig, simulatePlan, type SimConfig } from "../../lib/simulation"
import { buildTips, calculateTipFacts, getFallbackTexts, isValidTipText, parseTipTexts, type TipKind } from "../../lib/tips"

const plan = (changes: Partial<SimConfig> = {}): SimConfig => ({ ...getDefaultConfig(), yearBase: 2026, ...changes })
const pension = (config: SimConfig) => Math.round(simulatePlan(config).total.vpnMonthly)
const amount = (text: string) => Number(text.replace(/[$,]/g, ""))
const fact = (config: SimConfig, kind: TipKind) => calculateTipFacts(config).find((f) => f.kind === kind)!

const good = {
  tip_es: "Aporta {aporte} más y tu pensión sube {aumento}, a {total}.",
  tip_en: "Add {aporte} more and your pension goes up {aumento}, to {total}.",
  icon: "💰",
}

describe("tip amounts", () => {
  it("say what the simulator says when retiring at 65 instead of 60", () => {
    expect(fact(plan({ retirementAge: 60 }), "age").values).toEqual({ edad: "65", aumento: "$330", total: "$1,859" })
  })

  it.each(["ppr", "private"] as const)("match simulating the extra %s savings", (kind) => {
    const config = plan({ retirementAge: 62 })
    const { values } = fact(config, kind)
    const changed = pension({ ...config, [kind]: { ...config[kind], monthlyContribution: amount(values.aporte) } })
    expect(amount(values.total)).toBe(changed)
    expect(amount(values.aumento)).toBe(changed - pension(config))
  })

  it("leave out a later retirement that does not help or does not fit", () => {
    expect(fact(plan({ inflation: 0.2 }), "age")).toBeUndefined()
    expect(fact(plan({ retirementAge: 89 }), "age")).toBeUndefined()
  })
})

describe("tip texts", () => {
  it("reads the valid tips even with text around them", () => {
    const answer = "```json\n" + JSON.stringify({ ppr: good, private: { ...good, tip_en: "Save $500 more" } }) + "\n```"
    expect(parseTipTexts(answer)).toEqual({ ppr: good })
  })

  it.each([
    ["plain text", "Lo siento, no puedo ayudar."],
    ["a cut answer", '{"ppr": {"tip_es": "Ahorra'],
    ["no valid tip", JSON.stringify({ ppr: { ...good, tip_en: undefined } })],
  ])("rejects %s", (_name, answer) => {
    expect(() => parseTipTexts(answer)).toThrow()
  })

  it.each(["Gana $900.", "Gana un 20%.", "Son mil pesos.", "Son 5 años.", "It will double.", "Usa {otro}."])(
    "rejects a number of its own: %s",
    (extra) => expect(isValidTipText("ppr", `${good.tip_es} ${extra}`)).toBe(false),
  )

  it("allows the names of the laws", () => {
    expect(isValidTipText("ppr", `${good.tip_es} Usa el Art. 151 de la Ley 97.`)).toBe(true)
  })

  it.each([true, false])("has valid fallback texts (Art. 151: %s)", (hasArt151) => {
    for (const [kind, text] of Object.entries(getFallbackTexts(hasArt151))) {
      expect(isValidTipText(kind as TipKind, text.tip_es)).toBe(true)
      expect(isValidTipText(kind as TipKind, text.tip_en)).toBe(true)
      expect(/SAT/.test(text.tip_es)).toBe(hasArt151 && kind === "ppr")
    }
  })
})

describe("buildTips", () => {
  it("fills the model's text, and the fallback where it is missing", () => {
    const tips = buildTips(calculateTipFacts(plan({ retirementAge: 60 })), { ppr: good }, true)
    expect(tips).toHaveLength(3)
    expect(tips[0].tip_es).toMatch(/^Aporta \$500 más y tu pensión sube \$[\d,]+, a \$[\d,]+\.$/)
    expect(tips[2].tip_en).toContain("If you retire at 65, your pension goes up by $330, to $1,859 a month")
    expect(JSON.stringify(tips)).not.toMatch(/[{]\w+[}]|undefined/)
  })
})
