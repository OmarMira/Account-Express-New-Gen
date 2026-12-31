# Configure and test an AI provider

Choose a provider and a model in Settings → AI. Credentials, model permissions,
billing and available quota belong to that provider; a Chat UI subscription is
not proof of API access. No API key is interchangeable between providers.

## Quick path

1. Choose OpenRouter, DeepSeek, Anthropic, OpenAI or Google, or **Account Express AI (E5 local)** if available in the installation.
2. For an external provider, enter its own API key. Switching providers clears the previous key. Local E5 needs no API key.
3. For an external provider, select a model your account can access. Local E5 uses the installed experimental model.
4. Select **Verify connection**. The external provider must produce a usable response; the local option checks its installed model without an external provider quota.
5. Select **Save and activate**. Verify again after changing the provider, key or model. The active provider/model appears in the assistant header.

A stored masked key can be verified for the same provider without exposing it to
the browser. It cannot be reused to switch providers. Loading settings preserves
a saved model, including an old one: **Use recommended model** is an explicit
choice, not a silent rewrite of stored configuration.

Requests containing credentials, prompts or other request data must remain on
the configured origin. A redirect to another host, port or protocol is refused.
The configured provider still receives the context needed for the requested analysis;
this safeguard does not make external AI processing local.

## Defaults and protocol

| Provider | Recommended model | API behavior |
| --- | --- | --- |
| OpenRouter | `openrouter/free` | OpenAI-compatible; free capacity varies |
| DeepSeek | `deepseek-flash` | OpenAI-compatible; thinking disabled for bounded structured responses |
| Anthropic | `claude-sonnet-4-6` | OpenAI compatibility for chat; existing native Messages path for import |
| OpenAI | `gpt-5.4-mini` | Chat Completions with modern completion-token field |
| Google | `gemini-3.6-flash` | OpenAI compatibility, minimal reasoning effort |
| E5 local (experimental, when enabled and available) | Installed local model | No external API key or provider quota; existing system services and permissions; not all natural-language queries are guaranteed. |

Defaults follow documentation checked during this change, not a guarantee that a
model will remain available forever. The model field is editable for this reason.
A custom model may have additional parameter or capability restrictions.

## Read failures accurately

- **401:** key was not accepted.
- **402:** credits or billing are required.
- **403:** the account lacks permission.
- **404:** model or endpoint is unavailable; do not assume the key is invalid.
- **429:** rate/quota limit; not a successful verification.
- **Empty response / timeout / provider failure:** retry later or choose another
  available model; the configuration is not verified.

Verification does not save credentials. No failed verification permits the UI to
save a new configuration. Server-side save keeps its existing privileged,
encrypted-key and masked-key protections. Browser devtools may still show the
correct non-2xx HTTP status on a failed request.

## Official references

- [OpenRouter API](https://openrouter.ai/docs/api/reference/overview)
- [DeepSeek models](https://api-docs.deepseek.com/) and [thinking](https://api-docs.deepseek.com/guides/thinking_mode)
- [Claude compatibility](https://platform.claude.com/docs/en/cli-sdks-libraries/libraries/openai-sdk)
- [OpenAI model](https://developers.openai.com/api/docs/models/gpt-5.4-mini)
- [Gemini model](https://ai.google.dev/gemini-api/docs/models/gemini-3.6-flash) and [compatibility](https://ai.google.dev/gemini-api/docs/openai)

## Local usage governance

- `AI_DISABLED=1` prevents provider calls, including connection verification. Manual accounting remains available.
- When `AI_DAILY_TOKEN_BUDGET` is configured, each company has a daily UTC token budget. The installation-only connection diagnostic uses a separate budget under the same configured limit.
- Each outbound request (including retries) reserves before dispatch, and settles against actual complete provider-reported token usage, even on an error response. Unreported or incomplete usage retains the reservation conservatively; an explicit, complete zero-token report releases it.
- An unset budget retains uncapped legacy behavior. This is token accounting, not a monetary guarantee: the provider controls billing and may report usage above the remaining allocation. Configure the provider's own spend limit if a monetary cap is required.

## Verification limits

Automated checks mock external provider responses and persistence. A later live test must use an authorized account with the right key, model access and quota. No test of paid provider requests is implied by the offline suite. The local option is an experimental development feature: it requires an available local model, and verification is not a guarantee of perfect interpretation or general installation compatibility. Bank-rule reanalysis and pre-posting safeguards are deterministic and do not require a model.
