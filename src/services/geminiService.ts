/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { GoogleGenAI, Type } from "@google/genai";
import { DefectSeverity, InspectionResult, Vendor, WorkOrder } from "../types.ts";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function analyzeImages(base64Images: string[], mode: "Single" | "Multi-Angle" | "Before-After" = "Single"): Promise<InspectionResult> {
  const imageParts = base64Images.map(data => ({
    inlineData: {
      mimeType: "image/jpeg",
      data,
    },
  }));

  const prompt = mode === "Before-After" 
    ? "Compare these two images (Before vs After). Detect if defects have been repaired or if new ones appeared. Provide confidence scores."
    : mode === "Multi-Angle"
    ? "Analyze these multiple angles of the same asset. Cross-reference defects seen from different perspectives. Provide confidence scores."
    : "Analyze this image for defects. Provide confidence scores and flag if human review is needed due to uncertainty.";

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: [
      {
        parts: [
          {
            text: `You are an expert industrial quality control inspector. 
            ${prompt}
            Categorize severity (Minor, Major, Critical).
            A "Critical" defect is one that poses an immediate safety risk.
            For each defect, provide a confidence score (0-100).
            If confidence is below 80% or the defect is ambiguous, set needsHumanReview to true.
            Return the result in JSON format.`,
          },
          ...imageParts,
        ],
      },
    ],
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          assetId: { type: Type.STRING },
          timestamp: { type: Type.STRING },
          summary: { type: Type.STRING },
          isActionRequired: { type: Type.BOOLEAN },
          overallConfidence: { type: Type.NUMBER },
          inspectionMode: { type: Type.STRING, enum: ["Single", "Multi-Angle", "Before-After"] },
          defects: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                type: { type: Type.STRING },
                description: { type: Type.STRING },
                severity: { 
                  type: Type.STRING,
                  enum: [DefectSeverity.MINOR, DefectSeverity.MAJOR, DefectSeverity.CRITICAL]
                },
                location: { type: Type.STRING },
                confidence: { type: Type.NUMBER },
                needsHumanReview: { type: Type.BOOLEAN },
              },
              required: ["type", "description", "severity", "location", "confidence", "needsHumanReview"],
            },
          },
        },
        required: ["assetId", "timestamp", "summary", "isActionRequired", "defects", "overallConfidence", "inspectionMode"],
      },
    },
  });

  return JSON.parse(response.text || "{}");
}

export async function findVendors(defectDescription: string): Promise<Vendor[]> {
  // Using Google Maps grounding for local vendors
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `Find 3 local repair vendors for this defect: ${defectDescription}. 
    Provide their name, rating, address, and contact info. 
    Return as a JSON array of objects.`,
    config: {
      tools: [{ googleMaps: {} }],
    },
  });

  const text = response.text || "";
  const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
  
  // Extracting URLs from grounding chunks as required
  const mapsData = groundingChunks
    .filter(chunk => chunk.maps?.uri)
    .map(chunk => ({
      uri: chunk.maps!.uri!,
      title: chunk.maps!.title!
    }));

  // Second call to format as JSON and merge grounding info
  const formatResponse = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `Extract the vendor information from this text and return it as a JSON array of objects.
    Match each vendor with its corresponding Google Maps URL from the grounding data if possible.
    
    Text: ${text}
    Grounding Data: ${JSON.stringify(mapsData)}`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            name: { type: Type.STRING },
            rating: { type: Type.NUMBER },
            address: { type: Type.STRING },
            contact: { type: Type.STRING },
            distance: { type: Type.STRING },
            availability: { type: Type.STRING },
            mapsUrl: { type: Type.STRING },
          },
          required: ["name", "address"],
        }
      }
    }
  });

  return JSON.parse(formatResponse.text || "[]");
}

export async function generateWorkOrder(vendor: Vendor, defect: any): Promise<WorkOrder> {
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `Draft a professional work order for ${vendor.name} to repair a ${defect.severity} defect: ${defect.description}.
    Return JSON with fields: id, vendorName, description, priority, estimatedCost, status.`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          vendorName: { type: Type.STRING },
          description: { type: Type.STRING },
          priority: { type: Type.STRING, enum: ["Low", "Medium", "High", "Urgent"] },
          estimatedCost: { type: Type.STRING },
          status: { type: Type.STRING, enum: ["Draft", "Sent", "Confirmed"] },
        },
        required: ["id", "vendorName", "description", "priority", "estimatedCost", "status"],
      }
    }
  });

  return JSON.parse(response.text || "{}");
}
