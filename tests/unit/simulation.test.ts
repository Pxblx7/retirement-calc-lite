import { describe, expect, it } from "vitest"
import { getDefaultConfig, simulatePlan, type SimConfig } from "../../lib/simulation"
import { computeGoalThreshold } from "../../lib/goal-tracker"
import { computePPRDetailByYear, createDefaultPPR } from "../../lib/ppr-helpers"

function plan(retirementAge: number): SimConfig {
  const base = getDefaultConfig()
  return {
    ...base,
    yearBase: 2026,
    retirementAge,
    afore: { ...base.afore, initialBalance: 100_000, annualContributionIncrement: 0.02 },
    ppr: { ...base.ppr, monthlyContribution: 1_000 },
    private: { ...base.private, monthlyContribution: 1_000 },
  }
}

describe("AFORE under Ley 97", () => {
  it.each([60, 61, 62, 63, 64])("pays the full annuity of the balance at %i", (age) => {
    const config = plan(age)
    const result = simulatePlan(config)
    const balance = result.years.find((y) => y.age === age)!.aforeBalance
    const months = (config.planningHorizonAge - age) * 12
    const r = config.afore.annualReturn / 12
    expect(result.afore.futureMonthly).toBeCloseTo((balance * r) / (1 - (1 + r) ** -months), 4)
  })

  it("still pays less the earlier you retire", () => {
    const pensions = [60, 61, 62, 63, 64, 65].map((age) => simulatePlan(plan(age)).afore.vpnMonthly)
    expect(pensions).toEqual([...pensions].sort((a, b) => a - b))
  })
})

describe("yearly balances", () => {
  it.each([50, 60, 65])("reach zero at the planning horizon when retiring at %i", (age) => {
    const last = simulatePlan(plan(age)).years.at(-1)!
    expect(last.totalBalance).toBeCloseTo(0, 2)
  })

  it("match the detail of each PPR account", () => {
    const config = plan(62)
    const { years } = simulatePlan(config)
    const [detail] = computePPRDetailByYear(
      [{ ...createDefaultPPR(), monthlyContribution: 1_000 }], years, 62, config.planningHorizonAge,
    )
    years.forEach((y, i) => expect(detail[i]).toBeCloseTo(y.pprBalance, 2))
  })
})

describe("goal tracker", () => {
  it.each([50, 60, 63, 65, 68])("uses the simulator's AFORE pension at %i", (age) => {
    const config = plan(age)
    const goal = computeGoalThreshold(50_000, config, [createDefaultPPR()])
    expect(goal.aforeNPV).toBeCloseTo(simulatePlan(config).afore.vpnMonthly, 4)
  })
})
