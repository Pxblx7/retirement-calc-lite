import { z } from "zod"

const TipsSchema = z
  .array(
    z.object({
      tip_es: z.string().min(1),
      tip_en: z.string().min(1),
      icon: z.string(),
      impact: z.string(),
    }),
  )
  .min(1)

/**
 * Reads the list of tips out of the model's text. Throws when the text is not a
 * valid list, so a bad answer is never shown or cached.
 */
export function parseTips(text: string): z.infer<typeof TipsSchema> {
  const json = text.match(/\[[\s\S]*\]/)
  return TipsSchema.parse(JSON.parse(json ? json[0] : text))
}
