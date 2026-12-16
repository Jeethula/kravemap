import { serverEnv } from "@/lib/env";

export interface VoiceTranscriptionProvider {
  isConfigured(): boolean;
  transcribe(audioUrl: string, language?: string): Promise<string | null>;
}

class DisabledVoiceProvider implements VoiceTranscriptionProvider {
  isConfigured(): boolean {
    return false;
  }
  async transcribe(): Promise<string | null> {
    // Original audio playback is always available without paid AI transcription.
    return null;
  }
}

export function getVoiceTranscriptionProvider(): VoiceTranscriptionProvider {
  if (serverEnv.VOICE_AI_PROVIDER === "none") {
    return new DisabledVoiceProvider();
  }
  return new DisabledVoiceProvider();
}
