import { IaasVmSize } from "@/config/cloudwise.config";

export interface WorkloadInput {
  name?: string;
  users: number;
  trafficCurve: number[]; // 24 hourly values (req/s)
  storageGb: number;
  dataOutGb: number;
  osControlNeeded: boolean;
  dataMustStayOnCampus: boolean;
  iaasVmSize?: IaasVmSize;
}

export interface CostBreakdown {
  optionId: string;
  label: string;
  serviceModel: "IaaS" | "PaaS" | "SaaS" | "On-Premise";
  computeCost: number;
  storageCost: number;
  transferCost: number;
  totalMonthlyCost: number;
  notes: string;
}

export interface Recommendation {
  serviceModel: "IaaS" | "PaaS" | "SaaS" | "On-Premise";
  deploymentModel: "Public" | "Private" | "Hybrid" | "Community";
  reason: string;
  matchedRules: string[];
}

export interface ElasticityHour {
  hour: number;
  hourLabel: string;
  rps: number;
  neededInstances: number;
  activeInstances: number;
  fixedPeakInstances: number;
  slaBreach: boolean;
  effectiveCapacityRps: number;
}

export interface ElasticitySimulation {
  vmSize: IaasVmSize;
  vmLabel: string;
  capacityPerInstance: number;
  hourlyRate: number;
  hourly: ElasticityHour[];
  peakInstances: number;
  totalElasticInstanceHoursPerDay: number;
  totalFixedInstanceHoursPerDay: number;
  overProvisioningWastePct: number;
  moneySavedMonthly: number;
  slaBreachHours: number[];
}

export interface MixedPlanResult {
  vmSize: IaasVmSize;
  vmLabel: string;
  baseReservedInstances: number;
  reservedComputeCost: number;
  onDemandPeakComputeCost: number;
  storageCost: number;
  transferCost: number;
  totalMonthlyCost: number;
  savingsVsOnDemand: number;
  savingsVsAllReserved: number;
}

export interface BreakEvenPoint {
  month: number;
  onPremiseCumulative: number;
  cloudCumulative: number;
}

export interface BreakEvenAnalysis {
  comparedCloudOption: string;
  cloudMonthlyCost: number;
  onPremiseServersNeeded: number;
  breakEvenMonth: number | null;
  points: BreakEvenPoint[];
}

export interface EstimateResult {
  input: WorkloadInput;
  peakRps: number;
  avgRps: number;
  recommendation: Recommendation;
  costs: CostBreakdown[];
  cheapestCloudOption: CostBreakdown;
  elasticity: ElasticitySimulation;
  mixedPlan: MixedPlanResult;
  breakEven: BreakEvenAnalysis;
}
