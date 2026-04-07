/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export enum DefectSeverity {
  MINOR = "Minor",
  MAJOR = "Major",
  CRITICAL = "Critical",
}

export interface Defect {
  type: string;
  description: string;
  severity: DefectSeverity;
  location: string;
  confidence: number; // 0-100
  needsHumanReview: boolean;
}

export interface InspectionResult {
  assetId: string;
  timestamp: string;
  defects: Defect[];
  summary: string;
  isActionRequired: boolean;
  overallConfidence: number;
  inspectionMode: "Single" | "Multi-Angle" | "Before-After";
}

export interface Vendor {
  name: string;
  rating: number;
  distance: string;
  availability: string;
  contact: string;
  address: string;
  mapsUrl?: string;
}

export interface WorkOrder {
  id: string;
  vendorName: string;
  description: string;
  priority: "Low" | "Medium" | "High" | "Urgent";
  estimatedCost: string;
  status: "Draft" | "Sent" | "Confirmed";
}
