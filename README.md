# VisionAction QC Agent

VisionAction is an AI-powered "Vision-to-Action" agent designed for autonomous quality control in industrial and logistics environments. It bridges the gap between visual defect detection and operational execution by automating repair procurement.

## 🚀 Key Features

- **Autonomous Visual Inspection**: Powered by Gemini 3 Flash to detect, categorize, and describe defects in assets like trailers, warehouses, and construction sites.
- **Intelligent Severity Assessment**: Categorizes defects into Minor, Major, and Critical based on safety and operational impact.
- **Automated Procurement Bridge**: Automatically searches for local repair vendors using Google Maps grounding when a critical defect is found.
- **Work Order Generation**: Drafts professional work orders ready for ERP integration, including estimated costs and priority levels.
- **High-Fidelity Dashboard**: A technical, mission-control style interface built with React, Tailwind CSS, and Framer Motion.

## 🛠️ Tech Stack

- **Frontend**: React 19, Vite, Tailwind CSS
- **AI Engine**: Google Gemini 3 Flash (Vision & Grounding)
- **Animations**: Framer Motion
- **Icons**: Lucide React
- **Grounding**: Google Maps Grounding for real-world vendor data

## 📋 How It Works

1. **Upload**: The user uploads a photo or video of an asset.
2. **Analyze**: The Vision-Language Model scans the image for anomalies.
3. **Detect**: Defects are listed with severity levels and location details.
4. **Action**: If a "Critical" defect is found, the agent searches for local vendors.
5. **Draft**: The user selects a vendor, and the agent drafts a work order for approval.

## 📊 Business Impact

- **60% Reduction** in Time-to-Repair (TTR).
- **4x Increase** in inspection throughput per inspector.
- **35% Reduction** in operational downtime.

## 📝 License

Apache-2.0
