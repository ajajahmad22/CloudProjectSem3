import {
  IaasVmSize,
  RATE_CARD,
  SYSTEM_PARAMETERS,
} from "@/config/cloudwise.config";
import {
  BreakEvenAnalysis,
  BreakEvenPoint,
  CostBreakdown,
  ElasticityHour,
  ElasticitySimulation,
  EstimateResult,
  MixedPlanResult,
  Recommendation,
  WorkloadInput,
} from "@/lib/types";

export function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function validateWorkloadInput(raw: unknown): {
  valid: boolean;
  error?: string;
  data?: WorkloadInput;
} {
  if (!raw || typeof raw !== "object") {
    return { valid: false, error: "Request body must be a JSON object." };
  }

  const body = raw as Record<string, unknown>;

  const users = Number(body.users);
  if (!Number.isFinite(users) || users < 1 || users > 1_000_000) {
    return { valid: false, error: "users must be a number between 1 and 1,000,000." };
  }

  if (!Array.isArray(body.trafficCurve) || body.trafficCurve.length !== 24) {
    return {
      valid: false,
      error: "trafficCurve must be an array of exactly 24 numbers (hours 0 to 23).",
    };
  }

  const trafficCurve = body.trafficCurve.map((v) => Number(v));
  if (trafficCurve.some((v) => !Number.isFinite(v) || v < 0 || v > 1_000_000)) {
    return {
      valid: false,
      error: "Every value in trafficCurve must be a non-negative number <= 1,000,000.",
    };
  }

  const storageGb = Number(body.storageGb);
  if (!Number.isFinite(storageGb) || storageGb < 0 || storageGb > 1_000_000) {
    return { valid: false, error: "storageGb must be between 0 and 1,000,000." };
  }

  const dataOutGb = Number(body.dataOutGb);
  if (!Number.isFinite(dataOutGb) || dataOutGb < 0 || dataOutGb > 1_000_000) {
    return { valid: false, error: "dataOutGb must be between 0 and 1,000,000." };
  }

  const osControlNeeded = Boolean(body.osControlNeeded);
  const dataMustStayOnCampus = Boolean(body.dataMustStayOnCampus);

  const vmSizeRaw = body.iaasVmSize;
  let iaasVmSize: IaasVmSize = "medium";
  if (vmSizeRaw !== undefined) {
    if (vmSizeRaw !== "small" && vmSizeRaw !== "medium" && vmSizeRaw !== "large") {
      return {
        valid: false,
        error: 'iaasVmSize must be one of "small", "medium", or "large".',
      };
    }
    iaasVmSize = vmSizeRaw;
  }

  const name =
    typeof body.name === "string" && body.name.trim().length > 0
      ? body.name.trim().slice(0, 80)
      : undefined;

  return {
    valid: true,
    data: {
      name,
      users: Math.round(users),
      trafficCurve,
      storageGb,
      dataOutGb,
      osControlNeeded,
      dataMustStayOnCampus,
      iaasVmSize,
    },
  };
}

/**
 * Formula from Page 1:
 * Instances needed in an hour = ceiling(requests per second ÷ (instance capacity × target utilisation)),
 * never below the minimum.
 */
export function calcInstancesNeeded(rps: number, capacityRps: number): number {
  const effectivePerInstance = capacityRps * SYSTEM_PARAMETERS.targetUtilisation;
  const raw = Math.ceil(rps / effectivePerInstance);
  return Math.max(SYSTEM_PARAMETERS.minInstances, raw);
}

export function simulateElasticity(
  trafficCurve: number[],
  vmSize: IaasVmSize
): ElasticitySimulation {
  const vm = RATE_CARD.iaas[vmSize];
  const needed = trafficCurve.map((rps) =>
    calcInstancesNeeded(rps, vm.capacityRps)
  );
  const peakInstances = Math.max(...needed);

  const hourly: ElasticityHour[] = [];
  const slaBreachHours: number[] = [];

  for (let h = 0; h < SYSTEM_PARAMETERS.hoursPerDay; h++) {
    // 1-hour scale-up delay: a new instance requested at h-1 serves traffic from h.
    // At hour 0, we assume steady-state from hour 23.
    const availableFromPreviousHour =
      h === 0
        ? needed[SYSTEM_PARAMETERS.hoursPerDay - 1]
        : needed[h - SYSTEM_PARAMETERS.scaleUpDelayHours];

    const activeInstances = Math.max(
      SYSTEM_PARAMETERS.minInstances,
      Math.min(needed[h], availableFromPreviousHour)
    );

    const slaBreach = activeInstances < needed[h];
    if (slaBreach) {
      slaBreachHours.push(h);
    }

    hourly.push({
      hour: h,
      hourLabel: `${String(h).padStart(2, "0")}:00`,
      rps: trafficCurve[h],
      neededInstances: needed[h],
      activeInstances,
      fixedPeakInstances: peakInstances,
      slaBreach,
      effectiveCapacityRps: round2(
        activeInstances * vm.capacityRps * SYSTEM_PARAMETERS.targetUtilisation
      ),
    });
  }

  const totalElasticInstanceHoursPerDay = needed.reduce((acc, v) => acc + v, 0);
  const totalFixedInstanceHoursPerDay =
    peakInstances * SYSTEM_PARAMETERS.hoursPerDay;

  const overProvisioningWastePct =
    totalFixedInstanceHoursPerDay > 0
      ? round2(
          ((totalFixedInstanceHoursPerDay - totalElasticInstanceHoursPerDay) /
            totalFixedInstanceHoursPerDay) *
            100
        )
      : 0;

  const moneySavedMonthly = round2(
    (totalFixedInstanceHoursPerDay - totalElasticInstanceHoursPerDay) *
      SYSTEM_PARAMETERS.daysPerMonth *
      vm.pricePerHour
  );

  return {
    vmSize,
    vmLabel: vm.name,
    capacityPerInstance: vm.capacityRps,
    hourlyRate: vm.pricePerHour,
    hourly,
    peakInstances,
    totalElasticInstanceHoursPerDay,
    totalFixedInstanceHoursPerDay,
    overProvisioningWastePct,
    moneySavedMonthly,
    slaBreachHours,
  };
}

export function calculateCosts(input: WorkloadInput): {
  costs: CostBreakdown[];
  selectedVmSize: IaasVmSize;
} {
  const vmSize: IaasVmSize = input.iaasVmSize ?? "medium";
  const vm = RATE_CARD.iaas[vmSize];

  const storageCost = round2(input.storageGb * RATE_CARD.storagePerGbMonth);
  const transferCost = round2(input.dataOutGb * RATE_CARD.dataTransferOutPerGb);

  // 1. On-Demand IaaS
  const iaasNeeded = input.trafficCurve.map((rps) =>
    calcInstancesNeeded(rps, vm.capacityRps)
  );
  const iaasInstanceHoursMonth =
    iaasNeeded.reduce((a, b) => a + b, 0) * SYSTEM_PARAMETERS.daysPerMonth;
  const iaasOnDemandCompute = round2(iaasInstanceHoursMonth * vm.pricePerHour);

  // 2. Reserved IaaS (40% off, charged for all 720 hours at peak capacity)
  const iaasPeak = Math.max(...iaasNeeded);
  const reservedHourlyRate = vm.pricePerHour * (1 - RATE_CARD.reservedDiscount);
  const iaasReservedCompute = round2(
    iaasPeak * SYSTEM_PARAMETERS.hoursPerMonth * reservedHourlyRate
  );

  // 3. PaaS App Instance
  const paasNeeded = input.trafficCurve.map((rps) =>
    calcInstancesNeeded(rps, RATE_CARD.paas.capacityRps)
  );
  const paasInstanceHoursMonth =
    paasNeeded.reduce((a, b) => a + b, 0) * SYSTEM_PARAMETERS.daysPerMonth;
  const paasCompute = round2(
    paasInstanceHoursMonth * RATE_CARD.paas.pricePerHour
  );

  // 4. SaaS Subscription (₹150/user/month, unlimited capacity, infra bundled)
  const saasCompute = round2(
    input.users * RATE_CARD.saas.pricePerUserPerMonth
  );

  // 5. On-Premise Server (= VM Large, amortized over 36 months + ₹3,000/month upkeep)
  const peakRps = Math.max(...input.trafficCurve);
  const onPremServers = calcInstancesNeeded(
    peakRps,
    RATE_CARD.onPremise.capacityRps
  );
  const onPremMonthlyHardware =
    RATE_CARD.onPremise.oneTimeCost / RATE_CARD.onPremise.amortizationMonths;
  const onPremCompute = round2(
    onPremServers * (onPremMonthlyHardware + RATE_CARD.onPremise.monthlyUpkeep)
  );

  const costs: CostBreakdown[] = [
    {
      optionId: "iaas-ondemand",
      label: `On-Demand IaaS (${vm.shortName})`,
      serviceModel: "IaaS",
      computeCost: iaasOnDemandCompute,
      storageCost,
      transferCost,
      totalMonthlyCost: round2(iaasOnDemandCompute + storageCost + transferCost),
      notes: `${iaasInstanceHoursMonth} instance-hrs/mo @ ₹${vm.pricePerHour}/hr`,
    },
    {
      optionId: "iaas-reserved",
      label: `Reserved IaaS (${vm.shortName})`,
      serviceModel: "IaaS",
      computeCost: iaasReservedCompute,
      storageCost,
      transferCost,
      totalMonthlyCost: round2(iaasReservedCompute + storageCost + transferCost),
      notes: `${iaasPeak} peak instances × 720 hrs @ ₹${round2(reservedHourlyRate)}/hr (40% off)`,
    },
    {
      optionId: "paas",
      label: "PaaS App Instance",
      serviceModel: "PaaS",
      computeCost: paasCompute,
      storageCost,
      transferCost,
      totalMonthlyCost: round2(paasCompute + storageCost + transferCost),
      notes: `${paasInstanceHoursMonth} instance-hrs/mo @ ₹${RATE_CARD.paas.pricePerHour}/hr (150 req/s)`,
    },
    {
      optionId: "saas",
      label: "SaaS Subscription",
      serviceModel: "SaaS",
      computeCost: saasCompute,
      storageCost: 0,
      transferCost: 0,
      totalMonthlyCost: saasCompute,
      notes: `${input.users} users × ₹${RATE_CARD.saas.pricePerUserPerMonth}/mo (storage & transfer bundled)`,
    },
    {
      optionId: "on-premise",
      label: `On-Premise (${onPremServers} server${onPremServers > 1 ? "s" : ""})`,
      serviceModel: "On-Premise",
      computeCost: onPremCompute,
      storageCost: 0,
      transferCost: 0,
      totalMonthlyCost: onPremCompute,
      notes: `₹2,40,000/36 mo + ₹3,000/mo upkeep per server (400 req/s each)`,
    },
  ];

  return { costs, selectedVmSize: vmSize };
}

export function calculateMixedPlan(
  trafficCurve: number[],
  vmSize: IaasVmSize,
  storageGb: number,
  dataOutGb: number,
  onDemandTotal: number,
  reservedTotal: number
): MixedPlanResult {
  const vm = RATE_CARD.iaas[vmSize];
  const needed = trafficCurve.map((rps) =>
    calcInstancesNeeded(rps, vm.capacityRps)
  );
  const peak = Math.max(...needed);
  const reservedRate = vm.pricePerHour * (1 - RATE_CARD.reservedDiscount);
  const storageCost = round2(storageGb * RATE_CARD.storagePerGbMonth);
  const transferCost = round2(dataOutGb * RATE_CARD.dataTransferOutPerGb);

  let bestBase = 0;
  let bestReservedCompute = 0;
  let bestOnDemandCompute = Infinity;
  let bestTotalCompute = Infinity;

  for (let b = 0; b <= peak; b++) {
    const resCost = b * SYSTEM_PARAMETERS.hoursPerMonth * reservedRate;
    const odHoursPerDay = needed.reduce(
      (sum, n) => sum + Math.max(0, n - b),
      0
    );
    const odCost =
      odHoursPerDay * SYSTEM_PARAMETERS.daysPerMonth * vm.pricePerHour;
    const totalCompute = resCost + odCost;
    if (totalCompute < bestTotalCompute) {
      bestTotalCompute = totalCompute;
      bestBase = b;
      bestReservedCompute = round2(resCost);
      bestOnDemandCompute = round2(odCost);
    }
  }

  const totalMonthlyCost = round2(
    bestReservedCompute + bestOnDemandCompute + storageCost + transferCost
  );

  return {
    vmSize,
    vmLabel: vm.name,
    baseReservedInstances: bestBase,
    reservedComputeCost: bestReservedCompute,
    onDemandPeakComputeCost: bestOnDemandCompute,
    storageCost,
    transferCost,
    totalMonthlyCost,
    savingsVsOnDemand: round2(onDemandTotal - totalMonthlyCost),
    savingsVsAllReserved: round2(reservedTotal - totalMonthlyCost),
  };
}

export function calculateBreakEven(
  peakRps: number,
  cheapestCloud: CostBreakdown
): BreakEvenAnalysis {
  const onPremServersNeeded = calcInstancesNeeded(
    peakRps,
    RATE_CARD.onPremise.capacityRps
  );
  const upfront = onPremServersNeeded * RATE_CARD.onPremise.oneTimeCost;
  const monthlyUpkeep =
    onPremServersNeeded * RATE_CARD.onPremise.monthlyUpkeep;

  const points: BreakEvenPoint[] = [];
  let breakEvenMonth: number | null = null;

  for (let month = 1; month <= 48; month++) {
    const onPremiseCumulative = round2(upfront + month * monthlyUpkeep);
    const cloudCumulative = round2(month * cheapestCloud.totalMonthlyCost);
    if (breakEvenMonth === null && onPremiseCumulative <= cloudCumulative) {
      breakEvenMonth = month;
    }
    points.push({
      month,
      onPremiseCumulative,
      cloudCumulative,
    });
  }

  return {
    comparedCloudOption: cheapestCloud.label,
    cloudMonthlyCost: cheapestCloud.totalMonthlyCost,
    onPremiseServersNeeded: onPremServersNeeded,
    breakEvenMonth,
    points,
  };
}

export function recommendArchitecture(
  input: WorkloadInput,
  costs: CostBreakdown[]
): Recommendation {
  const peakRps = Math.max(...input.trafficCurve);
  const matchedRules: string[] = [];
  const reasons: string[] = [];

  // Deployment model rules
  let deploymentModel: Recommendation["deploymentModel"] = "Public";
  if (input.dataMustStayOnCampus) {
    if (peakRps > RATE_CARD.onPremise.capacityRps * SYSTEM_PARAMETERS.targetUtilisation) {
      deploymentModel = "Hybrid";
      matchedRules.push("R1: Data must stay on campus + Peak RPS > 280 req/s → Hybrid");
      reasons.push(
        "Data must stay on campus, while peak traffic exceeds a single on-premise server's 70% target capacity, so a Hybrid deployment keeps sensitive data on campus and bursts stateless compute to the cloud."
      );
    } else {
      deploymentModel = "Private";
      matchedRules.push("R2: Data must stay on campus + Peak fits on-campus server → Private");
      reasons.push(
        "All data must remain on campus and peak traffic fits within campus hardware, making a Private deployment the compliant choice."
      );
    }
  } else {
    deploymentModel = "Public";
    matchedRules.push("R3: No campus data residency constraint → Public");
    reasons.push(
      "Without a campus data residency constraint, a Public cloud deployment provides instant elasticity and zero upfront hardware cost."
    );
  }

  // Service model rules
  const saasCost = costs.find((c) => c.optionId === "saas")!.totalMonthlyCost;
  const paasCost = costs.find((c) => c.optionId === "paas")!.totalMonthlyCost;
  const iaasOdCost = costs.find((c) => c.optionId === "iaas-ondemand")!.totalMonthlyCost;

  let serviceModel: Recommendation["serviceModel"] = "PaaS";

  if (input.dataMustStayOnCampus && deploymentModel === "Private" && input.osControlNeeded) {
    serviceModel = "On-Premise";
    matchedRules.push("R4: Private campus deployment + OS control needed → On-Premise");
    reasons.push(
      "Because you need OS-level control on campus-resident data, running on an On-Premise server (VM Large equivalent) satisfies both control and residency."
    );
  } else if (input.osControlNeeded) {
    serviceModel = "IaaS";
    matchedRules.push("R5: OS-level control needed → IaaS");
    reasons.push(
      "OS-level control is required, which rules out PaaS and SaaS; IaaS gives full VM, kernel, and runtime control."
    );
  } else if (saasCost <= paasCost && saasCost <= iaasOdCost && peakRps <= 120) {
    serviceModel = "SaaS";
    matchedRules.push("R6: No OS control + SaaS cheapest & low peak RPS → SaaS");
    reasons.push(
      `With ${input.users} users and no OS control needed, SaaS (₹${saasCost.toLocaleString("en-IN")}/mo) is cheaper than managing PaaS or IaaS infrastructure.`
    );
  } else {
    serviceModel = "PaaS";
    matchedRules.push("R7: No OS control + custom/elastic traffic → PaaS");
    reasons.push(
      "No OS-level control is needed, so PaaS lets your team deploy code directly with automatic scaling and lower operational overhead."
    );
  }

  return {
    serviceModel,
    deploymentModel,
    reason: reasons.join(" "),
    matchedRules,
  };
}

export function runEstimate(input: WorkloadInput): EstimateResult {
  const { costs, selectedVmSize } = calculateCosts(input);
  const peakRps = Math.max(...input.trafficCurve);
  const avgRps = round2(
    input.trafficCurve.reduce((a, b) => a + b, 0) / input.trafficCurve.length
  );

  const cloudOptions = costs.filter((c) => c.serviceModel !== "On-Premise");
  const cheapestCloudOption = cloudOptions.reduce((best, curr) =>
    curr.totalMonthlyCost < best.totalMonthlyCost ? curr : best
  );

  const elasticity = simulateElasticity(input.trafficCurve, selectedVmSize);

  const onDemandTotal = costs.find(
    (c) => c.optionId === "iaas-ondemand"
  )!.totalMonthlyCost;
  const reservedTotal = costs.find(
    (c) => c.optionId === "iaas-reserved"
  )!.totalMonthlyCost;

  const mixedPlan = calculateMixedPlan(
    input.trafficCurve,
    selectedVmSize,
    input.storageGb,
    input.dataOutGb,
    onDemandTotal,
    reservedTotal
  );

  const recommendation = recommendArchitecture(input, costs);
  const breakEven = calculateBreakEven(peakRps, cheapestCloudOption);

  return {
    input,
    peakRps,
    avgRps,
    recommendation,
    costs,
    cheapestCloudOption,
    elasticity,
    mixedPlan,
    breakEven,
  };
}
