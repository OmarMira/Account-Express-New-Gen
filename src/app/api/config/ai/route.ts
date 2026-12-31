import { NextRequest, NextResponse } from 'next/server';
import { apiHandler, type RouteContext } from '@/lib/api-handler';
import { requireCurrentUserId } from '@/lib/context-storage';
import { requireGlobalAdminRole } from '@/lib/rbac';
import { activateAiProviderProfile, getAiConfig, listSavedAiProviders, isMaskedKeyPayload, maskAiApiKey, e5LabAvailable, isLocalE5Selected, activateLocalE5 } from '@/lib/ai-config';
import { e5LabPreview } from '@/lib/services/e5-lab-preview';
import {
  AI_CONFIG,
  AiProviderReconfigurationError,
  isCanonicalAiBaseUrl,
  providerIdForCanonicalBaseUrl,
  resolveProviderBaseUrl,
} from '@/lib/constants/ai-config';
import { logger } from '@/lib/logger';

export const GET = apiHandler(
  async (request: NextRequest, context: RouteContext) => {
    const userId = requireCurrentUserId();
    await requireGlobalAdminRole(userId);

    const lab = process.env.AE_E5_LAB === '1';
    const localAvailable = lab && e5LabAvailable();
    const localActive = lab && await isLocalE5Selected();
    if(localActive){
      // Local selection requires no remote key. Saved remote profiles remain available to switch back.
      const profiles=await listSavedAiProviders();
      return NextResponse.json({isSaved:true,providerId:'e5-local',model:'Account Express E5 local',profiles,localAvailable,localActive:true});
    }
    try {
      const config = await getAiConfig(localActive);
      const maskedKey = maskAiApiKey(config.apiKey);
      const profiles = await listSavedAiProviders();

      logger.info('[AI CONFIG GET]', { model: config.model, baseUrl: config.baseUrl, providerId: config.providerId });

      return NextResponse.json({
        isSaved: true,
        apiKey: maskedKey,
        model: config.model,
        baseUrl: config.baseUrl,
        providerId: config.providerId,
        profiles,
        ...(lab ? { localAvailable, localActive } : {}),
      });
    } catch (err) {
      if (err instanceof AiProviderReconfigurationError) {
        logger.warn('[AI CONFIG GET] Legacy provider requires reconfiguration');
        return NextResponse.json({
          isSaved: true,
          needsReconfiguration: true,
          code: 'AI_PROVIDER_RECONFIGURATION_REQUIRED',
        });
      }
      logger.error('[AI CONFIG GET] Failed to load config', { error: err instanceof Error ? err.message : String(err) });
      return NextResponse.json({ isSaved: localActive, ...(lab ? { localAvailable, localActive } : {}) });
    }
  },
  { requireMembership: false },
);

export const POST = apiHandler(
  async (request: NextRequest, context: RouteContext) => {
    const userId = requireCurrentUserId();
    await requireGlobalAdminRole(userId);

    try {
      const { apiKey, model, baseUrl, providerId } = await request.json();
      if (providerId === 'e5-local') {
        if (process.env.AE_E5_LAB !== '1' || !e5LabAvailable() || apiKey || baseUrl) return NextResponse.json({code:'AI_NOT_CONFIGURED'}, {status:400});
        const health=await e5LabPreview(['Bank debit for installment on financed equipment, principal and interest.'],'out','en');
        if (!health.includes('loan principal') || !health.includes('loan interest') || !await activateLocalE5()) return NextResponse.json({code:'AI_PROVIDER_UNAVAILABLE'}, {status:502});
        return NextResponse.json({success:true,providerId:'e5-local'});
      }
      if (!apiKey) {
        return NextResponse.json({ error: 'La clave no puede estar vacía' }, { status: 400 });
      }

      // Fail closed: a baseUrl supplied by the client must be canonical.
      // An arbitrary baseUrl is never persisted as the network destination.
      if (typeof baseUrl === 'string' && baseUrl.trim() && !isCanonicalAiBaseUrl(baseUrl.trim())) {
        return NextResponse.json(
          {
            error: 'URL de IA no permitida. El servidor solo acepta los endpoints canónicos de los proveedores soportados.',
            code: 'AI_PROVIDER_RECONFIGURATION_REQUIRED',
          },
          { status: 400 },
        );
      }

      let resolvedBaseUrl: string;
      if (typeof providerId === 'string' && providerId.trim()) {
        try {
          resolvedBaseUrl = resolveProviderBaseUrl(providerId.trim());
        } catch (err) {
          if (err instanceof AiProviderReconfigurationError) {
            return NextResponse.json(
              { error: 'Proveedor de IA no permitido. Seleccioná uno de los proveedores soportados.', code: err.code },
              { status: 400 },
            );
          }
          throw err;
        }
      } else if (typeof baseUrl === 'string' && baseUrl.trim()) {
        resolvedBaseUrl = baseUrl.trim();
      } else {
        resolvedBaseUrl = AI_CONFIG.BASE_URL;
      }

      const selected = providerIdForCanonicalBaseUrl(resolvedBaseUrl);
      if (!selected) throw new AiProviderReconfigurationError();
      const keyUnchanged = isMaskedKeyPayload(apiKey);
      if (typeof apiKey !== 'string' || (!keyUnchanged && apiKey.trim().length < 8)) {
        return NextResponse.json({ code: 'AI_NOT_CONFIGURED' }, { status: 400 });
      }
      const saved = await activateAiProviderProfile(
        selected, typeof model === 'string' ? model : undefined, keyUnchanged ? undefined : apiKey,
      );
      if (!saved) {
        return NextResponse.json({ code: 'AI_KEY_REQUIRED_FOR_PROVIDER_CHANGE', error: 'No hay una clave de API válida guardada para este proveedor.' }, { status: 400 });
      }
      return NextResponse.json({ success: true, providerId: selected, ...(keyUnchanged ? { keyUnchanged: true } : {}) });
    } catch (error) {
      const errMsg = error instanceof Error ? error.message : String(error);
      logger.error('[AI CONFIG] Failed to save configuration', { error: errMsg });
      return NextResponse.json(
        { error: 'Fallo al guardar la configuración' },
        { status: 500 },
      );
    }
  },
  { requireMembership: false },
);
