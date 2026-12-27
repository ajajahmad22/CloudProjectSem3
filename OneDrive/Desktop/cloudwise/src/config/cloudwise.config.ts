/**
 * CloudWise System Parameters & ABES Cloud Rate Card
 * All parameters from Problem 2 (CloudWise) Page 1 are centralized here
 * so any value can be modified in one place.
 */

export const SYSTEM_PARAMETERS = {
  targetUtilisation: 0.7, // 70% per instance
  minInstances: 1, // Minimum 1 instance at every hour
  scaleUpDelayHours: 1, // 1 hour: a new instance serves traffic only from the next hour
  daysPerMonth: 30,
  hoursPerDay: 24,
  hoursPerMonth: 720, // 30 * 24
} as const;

export type IaasVmSize = "small" | "medium" | "large";

export const RATE_CARD = {
  iaas: {
    small: {
      id: "small" as IaasVmSize,
      name: "IaaS VM Small (2 vCPU, 4 GB)",
      shortName: "VM Small",
      pricePerHour: 4,
      capacityRps: 100,
    },
    medium: {
      id: "medium" as IaasVmSize,
      name: "IaaS VM Medium (4 vCPU, 8 GB)",
      shortName: "VM Medium",
      pricePerHour: 8,
      capacityRps: 200,
    },
    large: {
      id: "large" as IaasVmSize,
      name: "IaaS VM Large (8 vCPU, 16 GB)",
      shortName: "VM Large",
      pricePerHour: 16,
      capacityRps: 400,
    },
  },
  reservedDiscount: 0.4, // 40% off, charged for all 720 hours
  paas: {
    name: "PaaS App Instance",
    pricePerHour: 6,
    capacityRps: 150,
  },
  saas: {
    name: "SaaS Subscription",
    pricePerUserPerMonth: 150,
    capacityRps: Infinity,
  },
  onPremise: {
    name: "On-Premise Server (= VM Large)",
    oneTimeCost: 240000,
    amortizationMonths: 36,
    monthlyUpkeep: 3000,
    capacityRps: 400,
  },
  storagePerGbMonth: 2, // ₹2 per GB-month
  dataTransferOutPerGb: 5, // ₹5 per GB
} as const;

export interface WorkloadTemplate {
  id: string;
  label: string;
  description: string;
  users: number;
  storageGb: number;
  dataOutGb: number;
  osControlNeeded: boolean;
  dataMustStayOnCampus: boolean;
  trafficCurve: number[];
}

export const WORKLOAD_TEMPLATES: WorkloadTemplate[] = [
  {
    id: "college-erp",
    label: "College ERP (ABES Campus)",
    description: "Academic hours spike (9 AM–5 PM), quiet overnight, campus data.",
    users: 1200,
    storageGb: 250,
    dataOutGb: 180,
    osControlNeeded: false,
    dataMustStayOnCampus: true,
    trafficCurve: [
      15, 10, 8, 8, 10, 18, 45, 110, 240, 320, 350, 340,
      290, 310, 330, 300, 240, 160, 95, 65, 45, 35, 25, 18,
    ],
  },
  {
    id: "food-delivery",
    label: "Campus Food Delivery",
    description: "Sharp lunch (12–2 PM) and dinner (7–10 PM) ordering peaks.",
    users: 450,
    storageGb: 120,
    dataOutGb: 320,
    osControlNeeded: false,
    dataMustStayOnCampus: false,
    trafficCurve: [
      20, 12, 8, 5, 5, 8, 15, 35, 65, 80, 120, 260,
      420, 380, 190, 95, 85, 130, 240, 480, 520, 390, 180, 60,
    ],
  },
  {
    id: "hackathon-portal",
    label: "Hackathon Submission Portal",
    description: "Steady daytime traffic with a massive midnight deadline surge.",
    users: 800,
    storageGb: 400,
    dataOutGb: 500,
    osControlNeeded: true,
    dataMustStayOnCampus: false,
    trafficCurve: [
      180, 90, 50, 30, 25, 30, 45, 80, 140, 190, 210, 230,
      220, 240, 260, 250, 270, 290, 320, 360, 410, 490, 620, 750,
    ],
  },
  {
    id: "startup-crm",
    label: "Incubation Startup CRM",
    description: "Small team, steady 9-to-6 office load, low peak RPS.",
    users: 45,
    storageGb: 50,
    dataOutGb: 40,
    osControlNeeded: false,
    dataMustStayOnCampus: false,
    trafficCurve: [
      5, 5, 5, 5, 5, 5, 10, 20, 45, 70, 85, 90,
      75, 80, 85, 80, 70, 50, 25, 15, 10, 8, 5, 5,
    ],
  },
];
