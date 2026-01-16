"use server";

import {
  ensureQrScannability,
  type EnsureQrScannabilityInput,
  type EnsureQrScannabilityOutput,
} from "@/ai/flows/ensure-qr-scannability";

export async function checkScannability(
  input: EnsureQrScannabilityInput
): Promise<EnsureQrScannabilityOutput> {
  try {
    if (!input.qrCodeDataUri.startsWith('data:image/')) {
        throw new Error("Invalid QR Code data URI format.");
    }
    const result = await ensureQrScannability(input);
    return result;
  } catch (error) {
    console.error("Error in checkScannability action:", error);
    const errorMessage = error instanceof Error ? error.message : "An unknown error occurred.";
    return {
      isScannable: false,
      reasoning: `An unexpected error occurred while analyzing the QR code: ${errorMessage}`,
      suggestedAdjustments:
        "Please try again. If the problem persists, try simplifying the customization (e.g., remove logo, use higher contrast colors).",
    };
  }
}
