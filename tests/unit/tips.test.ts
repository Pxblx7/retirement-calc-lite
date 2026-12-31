import { describe, expect, it } from "vitest"
import { parseTips } from "../../lib/tips"

const tip = { tip_es: "Ahorra más", tip_en: "Save more", icon: "💰", impact: "Alto" }

describe("parseTips", () => {
  it("reads the list even with text around it", () => {
    expect(parseTips("```json\n" + JSON.stringify([tip]) + "\n```")).toEqual([tip])
  })

  it.each([
    ["plain text", "Lo siento, no puedo ayudar."],
    ["a cut answer", '[{"tip_es": "Ahorra'],
    ["an empty list", "[]"],
    ["a tip without English", JSON.stringify([{ ...tip, tip_en: undefined }])],
  ])("rejects %s", (_name, text) => {
    expect(() => parseTips(text)).toThrow()
  })
})
