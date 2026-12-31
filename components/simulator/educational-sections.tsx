"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { useI18n } from "@/lib/i18n"
import { ShieldCheck, Clock, Receipt, Coffee, ExternalLink } from "lucide-react"
import Link from "next/link"

export function PortfolioTips() {
  const { t, locale } = useI18n()

  const tips = [
    {
      title: locale === "es" ? "Diversificación" : "Diversification",
      body: locale === "es"
        ? <>No pongas todos tus huevos en una sola canasta. Combina <Link href="/glosario/afore" className="underline decoration-primary/50 underline-offset-2 hover:text-primary font-medium">AFORE</Link>, <Link href="/glosario/ppr" className="underline decoration-primary/50 underline-offset-2 hover:text-primary font-medium">PPR</Link> y ahorro privado.</>
        : <>Don't put all your eggs in one basket. Combine <Link href="/glosario/afore" className="underline decoration-primary/50 underline-offset-2 hover:text-primary font-medium">AFORE</Link>, <Link href="/glosario/ppr" className="underline decoration-primary/50 underline-offset-2 hover:text-primary font-medium">PPR</Link>, and private savings.</>,
      icon: <ShieldCheck className="size-5 text-blue-500" />,
    },
    {
      title: locale === "es" ? "Interés Compuesto" : "Compound Interest",
      body: locale === "es"
        ? <>El tiempo es tu mejor aliado. Entre más joven empieces, tu dinero crecerá más rápido gracias al <Link href="/glosario/interes-compuesto" className="underline decoration-primary/50 underline-offset-2 hover:text-primary font-medium">Interés Compuesto</Link>.</>
        : <>Time is your best ally. The younger you start, your money will grow faster thanks to <Link href="/glosario/interes-compuesto" className="underline decoration-primary/50 underline-offset-2 hover:text-primary font-medium">Compound Interest</Link>.</>,
      icon: <Clock className="size-5 text-green-500" />,
    },
    {
      title: locale === "es" ? "Beneficios Fiscales" : "Tax Benefits",
      body: locale === "es"
        ? <>Aprovecha el <Link href="/glosario/articulo-151" className="underline decoration-primary/50 underline-offset-2 hover:text-primary font-medium">Artículo 151</Link> del PPR. El SAT puede devolverte dinero cada año por ahorrar.</>
        : <>Take advantage of <Link href="/glosario/articulo-151" className="underline decoration-primary/50 underline-offset-2 hover:text-primary font-medium">Article 151</Link> for PPRs. The SAT can refund you money every year for saving.</>,
      icon: <Receipt className="size-5 text-purple-500" />,
    },
    {
      title: locale === "es" ? "Gasto Hormiga" : "Latte Factor",
      body: locale === "es"
        ? "Pequeños ahorros diarios en cafés o suscripciones pueden convertirse en millones a largo plazo."
        : "Small daily savings on coffee or subscriptions can turn into millions in the long run.",
      icon: <Coffee className="size-5 text-amber-500" />,
    },
  ]


return (
  <div className="flex flex-col gap-4">
    <h2 className="text-lg font-bold flex items-center gap-2">
      {t("section.portfolio")}
    </h2>
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {tips.map((tip, index) => (
        <Card key={index} className="border-none shadow-sm bg-card/50">
          <CardHeader className="pb-2 flex flex-row items-center gap-3">
            <div className="bg-background p-2 rounded-lg shadow-sm">
              {tip.icon}
            </div>
            <CardTitle className="text-sm font-bold">{tip.title}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground leading-relaxed">
              {tip.body}
            </p>
          </CardContent>
        </Card>
      ))}
    </div>
  </div>
)
}

export function PPRFundGuide() {
  const { t, locale } = useI18n()

  const bullets = [
    locale === "es" ? "Rendimiento neto ≥ 7% a 10 años" : "Net return ≥ 7% over 10 years",
    locale === "es" ? "Comisiones ≤ 1.5% anual" : "Fees ≤ 1.5% per year",
    locale === "es" ? "Perfil de riesgo acorde a tu horizonte de tiempo" : "Risk profile aligned with your time horizon",
  ]

  return (
    <div className="flex flex-col gap-4">
      <h2 className="text-lg font-bold flex items-center gap-2">
        💡 {t("tips.fundTitle")}
      </h2>
      <div className="rounded-2xl border border-primary/20 bg-primary/5 p-6 flex flex-col gap-4">
        <ul className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {bullets.map((b, i) => (
            <li key={i} className="flex items-start gap-2 text-sm text-muted-foreground">
              <span className="text-primary font-bold mt-0.5">•</span>
              {b}
            </li>
          ))}
        </ul>
        <div className="flex flex-wrap gap-4 border-t border-border/40 pt-4">
          <a
            href="https://www.rankia.mx/planes-de-pensiones/mejores"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 text-sm text-primary hover:underline"
          >
            <ExternalLink className="size-3.5" /> Rankia MX — {t("tips.fundRankia")}
          </a>
          <a
            href="https://fintual.mx/r/pabloa7q"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 text-sm text-primary hover:underline"
          >
            <ExternalLink className="size-3.5" /> Fintual — {t("tips.fundFintual")}
          </a>
        </div>
        <p className="text-[11px] text-muted-foreground/60 italic">{t("tips.fundDisclaimer")}</p>
      </div>
    </div>
  )
}

export function RetirementExplainer() {
  const { locale } = useI18n()

  const cards = [
    {
      title: locale === "es" ? "Jubilación por Vejez (65 años)" : "Old-age Retirement (65 years)",
      body: locale === "es"
        ? "Con 65 años y las semanas cotizadas requeridas, te pensionas con el saldo de tu AFORE."
        : "At age 65 with the required contribution weeks, your pension is paid from your AFORE balance.",
      color: "border-green-500/20 bg-green-500/5",
    },
    {
      title: locale === "es" ? "Cesantía en Edad Avanzada (60 a 64 años)" : "Early Retirement (60 to 64 years)",
      body: locale === "es"
        ? "Necesitas las semanas cotizadas requeridas y no tener trabajo remunerado. Con la Ley 97 no hay un porcentaje de reducción por edad: la pensión es menor porque ahorras menos años."
        : "You need the required contribution weeks and no paid job. Under Ley 97 there is no percentage reduction by age: the pension is lower because you save for fewer years.",
      color: "border-amber-500/20 bg-amber-500/5",
    },
  ]

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {cards.map((card, index) => (
          <Card key={index} className={`border ${card.color}`}>
            <CardContent className="p-4">
              <h3 className="text-sm font-bold mb-2">{card.title}</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                {card.body}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>
      <p className="text-[10px] text-muted-foreground italic text-center">
        {locale === "es"
          ? "Este simulador simplifica las reglas del IMSS para fines educativos."
          : "This simulator simplifies IMSS rules for educational purposes."}
      </p>
    </div>
  )
}
