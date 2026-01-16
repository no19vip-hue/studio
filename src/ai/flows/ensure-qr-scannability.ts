'use server';

/**
 * @fileOverview Ensures QR code scannability after customization.
 *
 * - ensureQrScannability - A function that checks if QR code customizations affect scannability.
 * - EnsureQrScannabilityInput - The input type for the ensureQrScannability function.
 * - EnsureQrScannabilityOutput - The return type for the ensureQrScannability function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const EnsureQrScannabilityInputSchema = z.object({
  qrCodeDataUri: z
    .string()
    .describe(
      'The QR code as a data URI that must include a MIME type and use Base64 encoding. Expected format: \'data:<mimetype>;base64,<encoded_data>\'.' + 
      'This should be the QR code with the applied customizations (e.g., embedded logo).'    
    ),
  originalData: z.string().describe('The original data encoded in the QR code.'),
  customizations: z
    .string()
    .describe(
      'A description of the customizations applied to the QR code, including embedded logos, colors, and styles.'
    ),
});

export type EnsureQrScannabilityInput = z.infer<typeof EnsureQrScannabilityInputSchema>;

const EnsureQrScannabilityOutputSchema = z.object({
  isScannable: z
    .boolean()
    .describe(
      'Whether the QR code is still scannable after applying the specified customizations.'
    ),
  reasoning:
    z.string().describe('The AI agent reasoning for its determination'),
  suggestedAdjustments: z
    .string()
    .optional()
    .describe(
      'Optional suggestions for adjustments to the customizations to improve scannability, if applicable.'
    ),
});

export type EnsureQrScannabilityOutput = z.infer<typeof EnsureQrScannabilityOutputSchema>;

export async function ensureQrScannability(
  input: EnsureQrScannabilityInput
): Promise<EnsureQrScannabilityOutput> {
  return ensureQrScannabilityFlow(input);
}

const ensureQrScannabilityPrompt = ai.definePrompt({
  name: 'ensureQrScannabilityPrompt',
  input: {schema: EnsureQrScannabilityInputSchema},
  output: {schema: EnsureQrScannabilityOutputSchema},
  prompt: `You are an expert QR code quality assurance agent. Your task is to determine if a QR code is scannable, given the original data, customizations applied, and the QR code image.

  Here are the details:
  Original Data: {{{originalData}}}
  Customizations: {{{customizations}}}
  QR Code Image: {{media url=qrCodeDataUri}}

  Determine if the QR code is scannable, taking into account the provided customizations.
  Explain your reasoning in the "reasoning" field. If the QR code is not scannable, provide suggestions for adjustments to the customizations in the "suggestedAdjustments" field to improve scannability.
  If the QR code is scannable, the "suggestedAdjustments" field should be null.
  Set the "isScannable" field to true or false based on your determination.
  Remember that large embedded logos or excessive color changes can reduce scannability.
  Ensure you provide clear and actionable feedback.
  Follow the schema and provide all fields.
  `,
});

const ensureQrScannabilityFlow = ai.defineFlow(
  {
    name: 'ensureQrScannabilityFlow',
    inputSchema: EnsureQrScannabilityInputSchema,
    outputSchema: EnsureQrScannabilityOutputSchema,
  },
  async input => {
    const {output} = await ensureQrScannabilityPrompt(input);
    return output!;
  }
);
